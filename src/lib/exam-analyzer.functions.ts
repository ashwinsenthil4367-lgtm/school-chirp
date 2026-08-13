import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const AnalyzeInput = z.object({
  text: z.string().min(20, "PDF text is too short to analyze"),
  subject: z.string().min(1),
  className: z.string().min(1),
});

export type ExamAnalysis = {
  overall_quality_score: number; // 0-100
  difficulty_level: "Easy" | "Medium" | "Hard";
  estimated_exam_quality: string;
  balanced_questions: boolean;
  balance_comment: string;
  learning_outcomes_covered: boolean;
  learning_outcomes_comment: string;
  blooms_taxonomy: Array<{ level: string; percentage: number; notes?: string }>;
  topics_covered: string[];
  strengths: string[];
  weaknesses: string[];
  missing_concepts: string[];
  suggestions: string[];
  repeated_questions: string[];
  summary: string;
};

const SYSTEM_PROMPT = `You are an expert academic examiner and curriculum specialist. You analyze exam question papers and return STRICT JSON matching the provided schema. Be concise but specific. Percentages in blooms_taxonomy must sum to ~100.`;

// Rate limits for the AI Exam Analyzer.
// Per-user: bounded daily quota to cap AI credit burn from a compromised shared admin session.
// Per-IP: short-window burst limit to blunt automated abuse from a single origin.
const USER_DAILY_LIMIT = 20;
const USER_WINDOW_SECONDS = 24 * 60 * 60;
const IP_HOURLY_LIMIT = 30;
const IP_WINDOW_SECONDS = 60 * 60;

async function enforceRateLimit(
  admin: Awaited<ReturnType<typeof getAdmin>>,
  bucket: string,
  windowSeconds: number,
  maxCount: number,
): Promise<void> {
  const now = new Date();
  const { data: row } = await admin
    .from("ai_rate_limits")
    .select("bucket, window_start, count")
    .eq("bucket", bucket)
    .maybeSingle();

  if (!row) {
    await admin.from("ai_rate_limits").insert({ bucket, window_start: now.toISOString(), count: 1 });
    return;
  }
  const windowStart = new Date(row.window_start).getTime();
  if (windowStart < now.getTime() - windowSeconds * 1000) {
    await admin.from("ai_rate_limits").update({ window_start: now.toISOString(), count: 1, updated_at: now.toISOString() }).eq("bucket", bucket);
    return;
  }
  if (row.count >= maxCount) {
    throw new Error(`Rate limit exceeded for ${bucket.split(":")[0]}. Please try again later.`);
  }
  await admin.from("ai_rate_limits").update({ count: row.count + 1, updated_at: now.toISOString() }).eq("bucket", bucket);
}

async function getAdmin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

function getClientIp(): string {
  try {
    const req = getRequest();
    const h = req?.headers;
    if (!h) return "unknown";
    const cf = h.get("cf-connecting-ip");
    if (cf) return cf;
    const xff = h.get("x-forwarded-for");
    if (xff) return xff.split(",")[0]!.trim();
    const real = h.get("x-real-ip");
    if (real) return real;
    return "unknown";
  } catch {
    return "unknown";
  }
}

export const analyzeExamPaper = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => AnalyzeInput.parse(input))
  .handler(async ({ data, context }) => {
    // Admin check
    const { data: isAdmin, error: roleErr } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleErr) throw new Error(`Role check failed: ${roleErr.message}`);
    if (!isAdmin) throw new Error("Forbidden: admin only");

    // Enforce per-user and per-IP rate limits before touching the AI gateway.
    const admin = await getAdmin();
    const ip = getClientIp();
    await enforceRateLimit(admin, `user:${context.userId}`, USER_WINDOW_SECONDS, USER_DAILY_LIMIT);
    await enforceRateLimit(admin, `ip:${ip}`, IP_WINDOW_SECONDS, IP_HOURLY_LIMIT);

    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI service is not configured (missing LOVABLE_API_KEY)");

    // Truncate very long text to stay within token limits
    const text = data.text.length > 40000 ? data.text.slice(0, 40000) + "\n...[truncated]" : data.text;

    const userPrompt = `Subject: ${data.subject}
Class: ${data.className}

Analyze the following exam question paper and produce a rigorous quality report.

--- PAPER TEXT START ---
${text}
--- PAPER TEXT END ---

Return ONLY valid JSON with this exact shape:
{
  "overall_quality_score": number (0-100),
  "difficulty_level": "Easy" | "Medium" | "Hard",
  "estimated_exam_quality": short sentence,
  "balanced_questions": boolean,
  "balance_comment": string,
  "learning_outcomes_covered": boolean,
  "learning_outcomes_comment": string,
  "blooms_taxonomy": [{ "level": "Remember"|"Understand"|"Apply"|"Analyze"|"Evaluate"|"Create", "percentage": number, "notes": string }],
  "topics_covered": string[],
  "strengths": string[],
  "weaknesses": string[],
  "missing_concepts": string[],
  "suggestions": string[],
  "repeated_questions": string[],
  "summary": string
}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-5-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      if (res.status === 429) throw new Error("AI rate limit reached. Please try again in a moment.");
      if (res.status === 402) throw new Error("AI credits exhausted. Please add credits in Lovable workspace billing.");
      throw new Error(`AI request failed (${res.status}): ${errText.slice(0, 300)}`);
    }

    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new Error("AI returned an empty response");

    let parsed: ExamAnalysis;
    try {
      parsed = JSON.parse(content) as ExamAnalysis;
    } catch {
      throw new Error("AI returned malformed JSON");
    }

    return parsed;
  });
