import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { z } from "zod";

type PrincipalSession = { authed?: boolean; loggedInAt?: number };

function sessionConfig() {
  const password = process.env.PRINCIPAL_SESSION_SECRET;
  if (!password || password.length < 32) {
    throw new Error("PRINCIPAL_SESSION_SECRET is not configured");
  }
  return {
    password,
    name: "principal-session",
    maxAge: 60 * 60 * 8, // 8 hours
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

async function requirePrincipal() {
  const session = await useSession<PrincipalSession>(sessionConfig());
  if (!session.data.authed) {
    throw new Error("Unauthorized");
  }
  return session;
}

export const principalLogin = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ password: z.string().min(1).max(200) }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ok, error } = await supabaseAdmin.rpc("verify_principal_password", { _pw: data.password });
    if (error) throw new Error(error.message);
    if (!ok) return { ok: false as const };
    const session = await useSession<PrincipalSession>(sessionConfig());
    await session.update({ authed: true, loggedInAt: Date.now() });
    return { ok: true as const };
  });

export const principalLogout = createServerFn({ method: "POST" }).handler(async () => {
  const session = await useSession<PrincipalSession>(sessionConfig());
  await session.clear();
  return { ok: true as const };
});

export const principalStatus = createServerFn({ method: "GET" }).handler(async () => {
  const session = await useSession<PrincipalSession>(sessionConfig());
  return { authed: !!session.data.authed };
});

export const listSupportRequests = createServerFn({ method: "GET" }).handler(async () => {
  await requirePrincipal();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("support_requests")
    .select("id, student_name, grade, section, description, status, resolved_at, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const resolveSupportRequest = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requirePrincipal();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("support_requests")
      .update({ status: "resolved", resolved_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const deleteSupportRequest = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requirePrincipal();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("support_requests").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const changePrincipalPassword = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({
      current_password: z.string().min(1).max(200),
      new_password: z.string().min(8, "New password must be at least 8 characters").max(200),
    }).parse(data),
  )
  .handler(async ({ data }) => {
    await requirePrincipal();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ok, error: vErr } = await supabaseAdmin.rpc("verify_principal_password", {
      _pw: data.current_password,
    });
    if (vErr) throw new Error(vErr.message);
    if (!ok) return { ok: false as const, message: "Current password is incorrect" };
    const { error } = await supabaseAdmin.rpc("set_principal_password", { _pw: data.new_password });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });
