import { createClient } from "npm:@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { email, redirect_origin } = await req.json();
    if (!email || typeof email !== "string") {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Find user by email (admin API)
    const lower = email.trim().toLowerCase();
    let userId: string | null = null;
    let page = 1;
    while (page <= 20 && !userId) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) break;
      const match = data.users.find((u) => (u.email || "").toLowerCase() === lower);
      if (match) userId = match.id;
      if (!data.users.length || data.users.length < 200) break;
      page++;
    }

    // Always respond ok to avoid enumeration
    if (userId) {
      // Generate raw token
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      const raw = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
      const hash = await sha256Hex(raw);
      const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      await admin.from("password_reset_tokens").insert({
        user_id: userId, email: lower, token_hash: hash, expires_at: expires,
      });
      const origin = (redirect_origin && typeof redirect_origin === "string") ? redirect_origin : "";
      const link = `${origin}/reset-password?token=${raw}`;
      await admin.from("email_outbox").insert({
        recipient: lower,
        template_key: "password_reset",
        subject: "Reset your password",
        payload: { email: lower, reset_url: link },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ ok: true, _err: String(err?.message || err) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});