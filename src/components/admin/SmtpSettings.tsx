import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Save, Send, Eye, EyeOff } from "lucide-react";

interface SmtpRow {
  id?: string;
  host: string;
  port: number;
  username: string;
  password: string;
  encryption: "ssl" | "tls" | "none";
  from_email: string;
  from_name: string;
  reply_to: string;
  enabled: boolean;
}

const empty: SmtpRow = {
  host: "", port: 587, username: "", password: "",
  encryption: "tls", from_email: "", from_name: "", reply_to: "", enabled: false,
};

export function SmtpSettings() {
  const [row, setRow] = useState<SmtpRow>(empty);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testTo, setTestTo] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await (supabase as any).from("smtp_settings").select("*").limit(1).maybeSingle();
      if (data) setRow({ ...empty, ...data, password: "" });
      setLoading(false);
    })();
  }, []);

  const save = async () => {
    if (!row.host || !row.from_email) { toast.error("Host and sender email are required"); return; }
    setSaving(true);
    const patch: any = {
      host: row.host, port: Number(row.port) || 587,
      username: row.username,
      encryption: row.encryption, from_email: row.from_email,
      from_name: row.from_name, reply_to: row.reply_to, enabled: row.enabled,
    };
    if (row.password && row.password.length > 0) patch.password = row.password;
    const { error } = await (supabase as any).from("smtp_settings").update(patch).eq("id", row.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("SMTP settings saved");
    setRow((r) => ({ ...r, password: "" }));
  };

  const sendTest = async () => {
    if (!testTo) { toast.error("Enter a recipient"); return; }
    setTesting(true);
    const { data, error } = await supabase.functions.invoke("send-test-email", {
      body: { recipient: testTo },
    });
    setTesting(false);
    if (error || (data as any)?.error) {
      toast.error((data as any)?.error || error?.message || "Test failed");
      return;
    }
    toast.success("Test email sent");
  };

  if (loading) return <div className="glass-card p-6 text-sm text-muted-foreground">Loading…</div>;

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="SMTP Host" value={row.host} onChange={(v) => setRow({ ...row, host: v })} placeholder="smtp.gmail.com" />
        <Field label="SMTP Port" value={String(row.port)} onChange={(v) => setRow({ ...row, port: Number(v) || 0 })} placeholder="587" />
        <Field label="SMTP Username" value={row.username} onChange={(v) => setRow({ ...row, username: v })} />
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">SMTP Password</label>
          <div className="relative">
            <Input type={showPw ? "text" : "password"} value={row.password} onChange={(e) => setRow({ ...row, password: e.target.value })} placeholder="•••••••• (leave blank to keep current)" />
            <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-2 top-2 text-muted-foreground">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Encryption</label>
          <select value={row.encryption} onChange={(e) => setRow({ ...row, encryption: e.target.value as any })}
            className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
            <option value="tls">STARTTLS</option>
            <option value="ssl">SSL</option>
            <option value="none">None</option>
          </select>
        </div>
        <Field label="Sender Email" value={row.from_email} onChange={(v) => setRow({ ...row, from_email: v })} placeholder="no-reply@yourdomain.com" />
        <Field label="Sender Name" value={row.from_name} onChange={(v) => setRow({ ...row, from_name: v })} placeholder="Aura" />
        <Field label="Reply-To Email" value={row.reply_to} onChange={(v) => setRow({ ...row, reply_to: v })} placeholder="support@yourdomain.com" />
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" checked={row.enabled} onChange={(e) => setRow({ ...row, enabled: e.target.checked })} />
        Enable email notifications
      </label>

      <div className="flex flex-wrap gap-3 pt-2">
        <Button onClick={save} disabled={saving} className="gap-2"><Save className="w-4 h-4" />{saving ? "Saving…" : "Save Settings"}</Button>
      </div>

      <div className="border-t border-border pt-4 space-y-2">
        <p className="text-sm font-semibold text-foreground">Send Test Email</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input type="email" placeholder="recipient@example.com" value={testTo} onChange={(e) => setTestTo(e.target.value)} />
          <Button onClick={sendTest} disabled={testing} variant="secondary" className="gap-2">
            <Send className="w-4 h-4" />{testing ? "Sending…" : "Send Test"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Uses currently saved settings. Save first if you've changed anything.</p>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-muted-foreground">{label}</label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}