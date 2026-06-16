import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";
import { renderTemplate } from "../_shared/email-templates.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Load SMTP settings
  const { data: smtp } = await supabase.from("smtp_settings").select("*").limit(1).maybeSingle();
  if (!smtp || !smtp.enabled || !smtp.host) {
    return new Response(JSON.stringify({ ok: false, reason: "smtp_disabled_or_unconfigured" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Fetch a small batch of pending emails
  const { data: batch, error: batchErr } = await supabase
    .from("email_outbox")
    .select("*")
    .eq("status", "pending")
    .lte("next_attempt_at", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(10);

  if (batchErr) {
    return new Response(JSON.stringify({ ok: false, error: batchErr.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!batch || batch.length === 0) {
    return new Response(JSON.stringify({ ok: true, processed: 0 }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const client = new SMTPClient({
    connection: {
      hostname: smtp.host,
      port: Number(smtp.port) || 587,
      tls: smtp.encryption === "ssl",
      auth: smtp.username
        ? { username: smtp.username, password: smtp.password }
        : undefined,
    },
  });

  let processed = 0;
  for (const job of batch) {
    // Claim the job
    const { data: claimed } = await supabase
      .from("email_outbox")
      .update({ status: "processing", attempts: job.attempts + 1 })
      .eq("id", job.id)
      .eq("status", "pending")
      .select()
      .maybeSingle();
    if (!claimed) continue;

    try {
      const html = renderTemplate(job.template_key, job.subject, job.payload || {}, {
        from_name: smtp.from_name,
      });
      await client.send({
        from: smtp.from_name ? `${smtp.from_name} <${smtp.from_email}>` : smtp.from_email,
        to: job.recipient,
        replyTo: smtp.reply_to || undefined,
        subject: job.subject,
        content: "auto",
        html,
      });
      await supabase.from("email_outbox").update({ status: "sent" }).eq("id", job.id);
      await supabase.from("email_logs").insert({
        outbox_id: job.id,
        recipient: job.recipient,
        template_key: job.template_key,
        subject: job.subject,
        status: "sent",
        payload: job.payload,
      });
      processed++;
    } catch (err: any) {
      const msg = String(err?.message || err);
      const giveUp = (job.attempts + 1) >= 5;
      await supabase.from("email_outbox").update({
        status: giveUp ? "failed" : "pending",
        last_error: msg,
        next_attempt_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      }).eq("id", job.id);
      await supabase.from("email_logs").insert({
        outbox_id: job.id,
        recipient: job.recipient,
        template_key: job.template_key,
        subject: job.subject,
        status: "failed",
        error: msg,
        payload: job.payload,
      });
    }
  }

  try { await client.close(); } catch {}

  return new Response(JSON.stringify({ ok: true, processed }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});