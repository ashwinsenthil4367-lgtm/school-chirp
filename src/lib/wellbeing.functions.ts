import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const submitSchema = z.object({
  student_name: z.string().trim().min(1).max(100),
  grade: z.string().trim().min(1).max(20),
  section: z.string().trim().min(1).max(20),
  description: z.string().trim().min(1).max(1000),
});

export const submitSupportRequest = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => submitSchema.parse(data))
  .handler(async ({ data }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { error } = await supabase.from("support_requests").insert(data);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });
