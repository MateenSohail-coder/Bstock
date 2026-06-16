import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RefreshCw, RotateCw } from "lucide-react";

interface LogRow {
  id: string;
  outbox_id: string | null;
  recipient: string;
  template_key: string;
  subject: string;
  status: string;
  error: string | null;
  created_at: string;
}

export function EmailLogs() {
  const [rows, setRows] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from("email_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    setRows((data || []) as LogRow[]);
  };

  useEffect(() => { load(); }, []);

  const retry = async (outbox_id: string | null) => {
    if (!outbox_id) { toast.error("No outbox entry to retry"); return; }
    const { error } = await supabase.functions.invoke("retry-email", { body: { outbox_id } });
    if (error) { toast.error(error.message); return; }
    toast.success("Queued for retry");
    load();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Last 200 email events</p>
        <Button variant="secondary" size="sm" onClick={load} className="gap-2"><RefreshCw className="w-3 h-3" />Refresh</Button>
      </div>
      <div className="glass-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="text-left p-3">When</th>
              <th className="text-left p-3">Recipient</th>
              <th className="text-left p-3">Type</th>
              <th className="text-left p-3">Subject</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Error</th>
              <th className="text-left p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td className="p-4 text-muted-foreground" colSpan={7}>Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td className="p-4 text-muted-foreground" colSpan={7}>No email activity yet.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id}>
                <td className="p-3 whitespace-nowrap text-muted-foreground">{new Date(r.created_at).toLocaleString()}</td>
                <td className="p-3">{r.recipient}</td>
                <td className="p-3 text-muted-foreground">{r.template_key}</td>
                <td className="p-3">{r.subject}</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${r.status === "sent" ? "bg-success/20 text-success" : "bg-danger/20 text-danger"}`}>
                    {r.status}
                  </span>
                </td>
                <td className="p-3 text-xs text-danger max-w-[260px] truncate" title={r.error || ""}>{r.error || ""}</td>
                <td className="p-3">
                  {r.status === "failed" && (
                    <Button variant="secondary" size="sm" onClick={() => retry(r.outbox_id)} className="gap-1"><RotateCw className="w-3 h-3" />Retry</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}