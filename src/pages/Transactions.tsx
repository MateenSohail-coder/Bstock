import { useEffect, useState } from "react";
import { History, ArrowDownToLine, ArrowUpFromLine, ShoppingCart, Wrench } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

interface Tx {
  id: string;
  type: "deposit" | "withdrawal" | "order" | "admin_credit" | "admin_debit";
  amount: number;
  status: string;
  date: string;
  note?: string;
}

const typeIcons = { deposit: ArrowDownToLine, withdrawal: ArrowUpFromLine, order: ShoppingCart, admin_credit: Wrench, admin_debit: Wrench };
const typeLabels: Record<string, string> = { deposit: "Deposit", withdrawal: "Withdrawal", order: "Order", admin_credit: "Admin Credit", admin_debit: "Admin Debit" };
const statusColors: Record<string, string> = { approved: "text-success", completed: "text-success", pending: "text-warning", rejected: "text-danger" };

export default function Transactions() {
  const { user } = useAuth();
  const [txs, setTxs] = useState<Tx[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: deps }, { data: wds }, { data: ords }, { data: adjs }] = await Promise.all([
        supabase.from("deposits").select("id, amount, status, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("withdrawals").select("id, amount, status, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("orders").select("id, commission, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("balance_adjustments").select("id, amount, type, note, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);

      const all: Tx[] = [
        ...(deps || []).map((d: any) => ({ id: d.id, type: "deposit" as const, amount: d.amount, status: d.status, date: new Date(d.created_at).toLocaleString() })),
        ...(wds || []).map((w: any) => ({ id: w.id, type: "withdrawal" as const, amount: w.amount, status: w.status, date: new Date(w.created_at).toLocaleString() })),
        ...(ords || []).map((o: any) => ({ id: o.id, type: "order" as const, amount: o.commission, status: "completed", date: new Date(o.created_at).toLocaleString() })),
        ...(adjs || []).map((a: any) => ({
          id: a.id,
          type: (a.type === "credit" ? "admin_credit" : "admin_debit") as Tx["type"],
          amount: a.amount,
          status: "completed",
          date: new Date(a.created_at).toLocaleString(),
          note: a.note,
        })),
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      setTxs(all);
    };
    load();
  }, [user]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <History className="w-5 h-5 text-primary" />
        Transaction History
      </h2>

      <div className="glass-card overflow-hidden">
        {txs.length === 0 ? (
          <p className="p-6 text-center text-muted-foreground">No transactions yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {txs.map((tx) => {
              const Icon = typeIcons[tx.type];
              return (
                <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-secondary/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{typeLabels[tx.type] || tx.type}</p>
                      <p className="text-xs text-muted-foreground">{tx.date}</p>
                      {tx.note && <p className="text-[11px] text-muted-foreground italic">{tx.note}</p>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${tx.type === "withdrawal" || tx.type === "admin_debit" ? "text-danger" : "text-success"}`}>
                      {tx.type === "withdrawal" || tx.type === "admin_debit" ? "-" : "+"}${Number(tx.amount).toFixed(2)}
                    </p>
                    <p className={`text-xs capitalize ${statusColors[tx.status] || "text-muted-foreground"}`}>{tx.status}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
