import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Shield, Users, DollarSign, CheckCircle, XCircle, ArrowDownToLine, ArrowUpFromLine, Wallet, Plus, Minus, Save, History, Package, Search, Eye, Hash, Image as ImageIcon, Mail, FileText } from "lucide-react";
import { SmtpSettings } from "@/components/admin/SmtpSettings";
import { EmailLogs } from "@/components/admin/EmailLogs";
import { useSystemWallet } from "@/hooks/useSystemWallet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { generateProfitDistribution } from "@/lib/profitDistribution";

interface UserRow {
  user_id: string;
  display_name: string | null;
  user_code: string | null;
  balance: number;
}

interface DepositRow { id: string; user_id: string; amount: number; status: string; created_at: string; screenshot_url: string | null; }
interface WithdrawalRow { id: string; user_id: string; amount: number; wallet_address: string; status: string; created_at: string; }
interface AuditRow { id: string; old_address: string | null; new_address: string; network: string; admin_id: string; created_at: string; }
interface PendingCycleRow {
  id: string;
  user_id: string;
  tier_id: string;
  investment_amount: number;
  total_orders: number;
  created_at: string;
  display_name?: string;
  tier_name?: string;
  profit_percent?: number;
}

const MODULES = [
  { label: "Module 1", boxes: 0 },
  { label: "Module 2", boxes: 1 },
  { label: "Module 3", boxes: 2 },
  { label: "Module 4", boxes: 3 },
  { label: "Module 5", boxes: 4 },
  { label: "Module 6", boxes: 5 },
];

function generateMysteryBoxPositions(totalOrders: number, boxCount: number): number[] {
  if (boxCount <= 0) return [];
  // Place mystery boxes at random positions (1-indexed), avoiding first and last
  const available = Array.from({ length: totalOrders - 2 }, (_, i) => i + 2); // positions 2 to totalOrders-1
  const positions: number[] = [];
  for (let i = 0; i < Math.min(boxCount, available.length); i++) {
    const idx = Math.floor(Math.random() * available.length);
    positions.push(available[idx]);
    available.splice(idx, 1);
  }
  return positions.sort((a, b) => a - b);
}

export default function AdminPanel() {
  const { isAdmin, user } = useAuth();
  const [tab, setTab] = useState<"deposits" | "withdrawals" | "users" | "wallet" | "orders" | "smtp" | "email_logs">("orders");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [deposits, setDeposits] = useState<DepositRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [adjustUserId, setAdjustUserId] = useState("");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [pendingCycles, setPendingCycles] = useState<PendingCycleRow[]>([]);
  const [selectedModules, setSelectedModules] = useState<Record<string, number>>({});
  const [userSearch, setUserSearch] = useState("");
  const [historyUser, setHistoryUser] = useState<UserRow | null>(null);
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const { wallet, refetch: refetchWallet } = useSystemWallet();
  const [walletInput, setWalletInput] = useState("");
  const [networkInput, setNetworkInput] = useState("BEP-20");
  const [auditLog, setAuditLog] = useState<AuditRow[]>([]);
  const [savingWallet, setSavingWallet] = useState(false);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [screenshotLoading, setScreenshotLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    loadData();
  }, [isAdmin]);

  useEffect(() => {
    if (wallet) {
      setWalletInput(wallet.address);
      setNetworkInput(wallet.network);
    }
  }, [wallet]);

  useEffect(() => {
    if (tab === "wallet" && isAdmin) loadAuditLog();
    if (tab === "orders" && isAdmin) loadPendingCycles();
  }, [tab, isAdmin]);

  const loadData = async () => {
    const [{ data: profiles }, { data: balances }, { data: deps }, { data: wds }] = await Promise.all([
      supabase.from("profiles").select("user_id, display_name, user_code"),
      supabase.from("user_balances").select("user_id, balance"),
      supabase.from("deposits").select("id, user_id, amount, status, created_at, screenshot_url").order("created_at", { ascending: false }),
      supabase.from("withdrawals").select("*").order("created_at", { ascending: false }),
    ]);

    const balMap = new Map((balances || []).map((b: any) => [b.user_id, b.balance]));
    setUsers((profiles || []).map((p: any) => ({
      user_id: p.user_id,
      display_name: p.display_name,
      user_code: p.user_code ?? null,
      balance: Number(balMap.get(p.user_id) || 0),
    })));
    setDeposits((deps || []) as DepositRow[]);
    setWithdrawals((wds || []) as WithdrawalRow[]);
  };

  const viewScreenshot = async (path: string | null) => {
    if (!path) { toast.error("No screenshot attached."); return; }
    setScreenshotLoading(true);
    setScreenshotPreview("loading");
    const { data, error } = await supabase.storage
      .from("deposit-screenshots")
      .createSignedUrl(path, 60 * 10);
    setScreenshotLoading(false);
    if (error || !data) {
      setScreenshotPreview(null);
      toast.error(error?.message || "Could not load screenshot.");
      return;
    }
    setScreenshotPreview(data.signedUrl);
  };

  const loadPendingCycles = async () => {
    const { data: cycles } = await supabase
      .from("user_cycles")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (!cycles || cycles.length === 0) {
      setPendingCycles([]);
      return;
    }

    // Fetch profiles and tiers for display
    const userIds = [...new Set(cycles.map((c: any) => c.user_id))];
    const tierIds = [...new Set(cycles.map((c: any) => c.tier_id))];
    const [{ data: profiles }, { data: tiers }] = await Promise.all([
      supabase.from("profiles").select("user_id, display_name").in("user_id", userIds),
      supabase.from("tiers").select("id, name, profit_percent").in("id", tierIds),
    ]);

    const profileMap = new Map((profiles || []).map((p: any) => [p.user_id, p.display_name]));
    const tierMap = new Map((tiers || []).map((t: any) => [t.id, { name: t.name, profit_percent: t.profit_percent }]));

    setPendingCycles(cycles.map((c: any) => ({
      ...c,
      display_name: profileMap.get(c.user_id) || c.user_id.slice(0, 8),
      tier_name: tierMap.get(c.tier_id)?.name || c.tier_id,
      profit_percent: tierMap.get(c.tier_id)?.profit_percent || 0,
    })));
  };

  const approveCycle = async (cycle: PendingCycleRow) => {
    const moduleIndex = selectedModules[cycle.id] ?? 0;
    const boxCount = MODULES[moduleIndex].boxes;
    const totalOrders = cycle.total_orders;

    // Generate profit distribution for normal orders only (totalOrders - boxCount)
    const normalOrders = totalOrders - boxCount;
    const totalProfit = Math.round(Number(cycle.investment_amount) * (cycle.profit_percent || 0)) / 100;
    const distribution = generateProfitDistribution(totalProfit, normalOrders);

    // Insert zero-profit placeholders for mystery box positions
    const positions = generateMysteryBoxPositions(totalOrders, boxCount);
    // Build full distribution: insert 0 at mystery box positions
    const fullDistribution = [...distribution];
    positions.forEach((pos, i) => {
      fullDistribution.splice(pos - 1, 0, 0); // insert 0 at the mystery box position
    });

    // Ensure we have exactly totalOrders entries
    while (fullDistribution.length < totalOrders) fullDistribution.push(0);
    if (fullDistribution.length > totalOrders) fullDistribution.length = totalOrders;

    const { error } = await (supabase as any).rpc("approve_user_cycle", {
      _cycle_id: cycle.id,
      _box_count: boxCount,
      _positions: positions,
      _profit_distribution: fullDistribution,
      _timer_end: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    });

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(`Cycle approved with ${boxCount} mystery box(es)!`);
      loadPendingCycles();
      loadData();
    }
  };

  const rejectCycle = async (cycle: PendingCycleRow) => {
    await supabase.from("user_cycles").update({ status: "rejected" }).eq("id", cycle.id);
    toast.success("Cycle rejected.");
    loadPendingCycles();
  };

  const loadAuditLog = async () => {
    const { data } = await supabase
      .from("wallet_audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    setAuditLog((data || []) as AuditRow[]);
  };

  const handleSaveWallet = async () => {
    if (!user || !walletInput.trim()) {
      toast.error("Please enter a wallet address.");
      return;
    }
    setSavingWallet(true);
    const oldAddress = wallet?.address || null;
    const { error } = await supabase
      .from("system_settings")
      .upsert(
        { key: "wallet_address", value: walletInput.trim(), network: networkInput },
        { onConflict: "key" }
      );
    if (error) { toast.error(error.message); setSavingWallet(false); return; }
    await supabase.from("wallet_audit_log").insert({
      old_address: oldAddress,
      new_address: walletInput.trim(),
      network: networkInput,
      admin_id: user.id,
    });
    toast.success("Wallet address updated!");
    await Promise.all([refetchWallet(), loadAuditLog()]);
    setSavingWallet(false);
  };

  const handleDeposit = async (id: string, userId: string, amount: number, approve: boolean) => {
    const status = approve ? "approved" : "rejected";
    await supabase.from("deposits").update({ status }).eq("id", id);
    if (approve) {
      const { data: balData } = await supabase.from("user_balances").select("balance").eq("user_id", userId).maybeSingle();
      const currentBal = Number(balData?.balance ?? 0);
      const newBal = currentBal + Number(amount);
      await supabase.from("user_balances").update({ balance: newBal }).eq("user_id", userId);
    }
    toast.success(`Deposit ${status}`);
    loadData();
  };

  const handleWithdrawal = async (id: string, userId: string, amount: number, approve: boolean) => {
    const status = approve ? "approved" : "rejected";
    await supabase.from("withdrawals").update({ status }).eq("id", id);
    if (approve) {
      // Deduct balance on approval
      const { data: balData } = await supabase.from("user_balances").select("balance").eq("user_id", userId).maybeSingle();
      const currentBal = Number(balData?.balance ?? 0);
      const newBal = Math.max(0, currentBal - Number(amount));
      await supabase.from("user_balances").update({ balance: newBal }).eq("user_id", userId);
    }
    toast.success(`Withdrawal ${status}`);
    loadData();
  };

  const adjustBalance = async (add: boolean) => {
    if (!adjustUserId || !adjustAmount) return;
    const { data: balData } = await supabase.from("user_balances").select("balance").eq("user_id", adjustUserId).maybeSingle();
    if (!balData) { toast.error("User not found"); return; }
    const currentBal = Number(balData.balance ?? 0);
    const delta = parseFloat(adjustAmount);
    const newBal = add ? currentBal + delta : Math.max(0, currentBal - delta);
    await supabase.from("user_balances").update({ balance: newBal }).eq("user_id", adjustUserId);
    // Log the adjustment so it appears in the user's transaction history
    if (user) {
      await supabase.from("balance_adjustments").insert({
        user_id: adjustUserId,
        admin_id: user.id,
        amount: delta,
        type: add ? "credit" : "debit",
        note: add ? "Admin credit" : "Admin debit",
      });
    }
    toast.success(`Balance ${add ? "added" : "deducted"}: $${delta.toFixed(2)}`);
    setAdjustAmount("");
    loadData();
  };

  const viewHistory = async (u: UserRow) => {
    setHistoryUser(u);
    setHistoryLoading(true);
    setHistoryData([]);
    const [{ data: deps }, { data: wds }, { data: ords }, { data: adjs }, { data: cycles }] = await Promise.all([
      supabase.from("deposits").select("id, amount, status, created_at").eq("user_id", u.user_id).order("created_at", { ascending: false }),
      supabase.from("withdrawals").select("id, amount, status, wallet_address, created_at").eq("user_id", u.user_id).order("created_at", { ascending: false }),
      supabase.from("orders").select("id, commission, product_name, order_value, is_mystery_box, order_number, created_at").eq("user_id", u.user_id).order("created_at", { ascending: false }),
      supabase.from("balance_adjustments").select("id, amount, type, note, created_at").eq("user_id", u.user_id).order("created_at", { ascending: false }),
      supabase.from("user_cycles").select("id, tier_id, investment_amount, status, orders_completed, total_orders, created_at, expired_at, expired_reason").eq("user_id", u.user_id).order("created_at", { ascending: false }),
    ]);
    const events: any[] = [
      ...(deps || []).map((d: any) => ({ kind: "Deposit", amount: d.amount, info: d.status, date: d.created_at })),
      ...(wds || []).map((w: any) => ({ kind: "Withdrawal", amount: w.amount, info: `${w.status} → ${w.wallet_address.slice(0, 14)}...`, date: w.created_at })),
      ...(ords || []).map((o: any) => ({ kind: o.is_mystery_box ? "Mystery Box" : "Order", amount: o.commission, info: `#${o.order_number} ${o.product_name} ($${Number(o.order_value).toFixed(2)})`, date: o.created_at })),
      ...(adjs || []).map((a: any) => ({ kind: a.type === "credit" ? "Admin Credit" : "Admin Debit", amount: a.amount, info: a.note || "", date: a.created_at })),
      ...(cycles || []).map((c: any) => ({
        kind: c.status === "expired" ? "Cycle Expired" : "Cycle",
        amount: c.investment_amount,
        info: `${c.tier_id} • ${c.status} • ${c.orders_completed}/${c.total_orders}${c.expired_reason ? ` — ${c.expired_reason}` : ""}`,
        date: c.expired_at || c.created_at,
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setHistoryData(events);
    setHistoryLoading(false);
  };

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto glass-card p-8 text-center">
        <Shield className="w-16 h-16 text-danger mx-auto mb-4" />
        <h3 className="text-lg font-bold text-foreground">Access Denied</h3>
        <p className="text-sm text-muted-foreground">Admin privileges required.</p>
      </div>
    );
  }

  const tabs = [
    { id: "orders" as const, label: "Order Requests", icon: Package },
    { id: "deposits" as const, label: "Deposits", icon: ArrowDownToLine },
    { id: "withdrawals" as const, label: "Withdrawals", icon: ArrowUpFromLine },
    { id: "users" as const, label: "Users", icon: Users },
    { id: "wallet" as const, label: "Wallet Settings", icon: Wallet },
    { id: "smtp" as const, label: "SMTP Settings", icon: Mail },
    { id: "email_logs" as const, label: "Email Logs", icon: FileText },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <Shield className="w-5 h-5 text-primary" />
        Admin Panel
      </h2>

      <div className="flex gap-2 flex-wrap">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === t.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
            {t.id === "orders" && pendingCycles.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-danger text-danger-foreground rounded-full">{pendingCycles.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Order Requests Tab */}
      {tab === "orders" && (
        <div className="space-y-4">
          {pendingCycles.length === 0 ? (
            <div className="glass-card p-6 text-center text-muted-foreground">No pending cycle requests</div>
          ) : (
            pendingCycles.map((c) => (
              <div key={c.id} className="glass-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-foreground">{c.display_name}</p>
                    <p className="text-xs text-muted-foreground">{c.user_id.slice(0, 16)}...</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground">{c.tier_name}</p>
                    <p className="text-xs text-muted-foreground">${Number(c.investment_amount).toLocaleString()} • {c.profit_percent}% profit</p>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-2 block">Select Module (Mystery Boxes)</label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {MODULES.map((m, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedModules(prev => ({ ...prev, [c.id]: idx }))}
                        className={`px-2 py-2 rounded-lg text-xs font-medium transition-all border ${
                          (selectedModules[c.id] ?? 0) === idx
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-secondary text-muted-foreground border-border hover:border-primary/50"
                        }`}
                      >
                        <div>{m.label}</div>
                        <div className="text-[10px] opacity-75">{m.boxes} 🎁</div>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {c.total_orders - MODULES[selectedModules[c.id] ?? 0].boxes} orders + {MODULES[selectedModules[c.id] ?? 0].boxes} mystery boxes = {c.total_orders} total steps
                  </p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => rejectCycle(c)} className="flex-1 py-2.5 rounded-lg bg-danger/20 text-danger font-semibold hover:bg-danger/30 flex items-center justify-center gap-2">
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                  <button onClick={() => approveCycle(c)} className="flex-1 neon-btn text-center flex items-center justify-center gap-2">
                    <CheckCircle className="w-4 h-4" /> Approve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "deposits" && (
        <div className="glass-card overflow-hidden">
          <div className="divide-y divide-border">
            {deposits.map((d) => {
              const u = users.find((x) => x.user_id === d.user_id);
              return (
              <div key={d.id} className="flex items-center justify-between p-4 gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">${Number(d.amount).toFixed(2)}</p>
                  <p className="text-xs font-mono text-primary flex items-center gap-1">
                    <Hash className="w-3 h-3" />{u?.user_code || d.user_id.slice(0, 8)}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{u?.display_name || "—"} • {new Date(d.created_at).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  {d.screenshot_url ? (
                    <button
                      onClick={() => viewScreenshot(d.screenshot_url)}
                      className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20"
                      aria-label="View screenshot"
                      title="View payment screenshot"
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">No proof</span>
                  )}
                  {d.status === "pending" ? (
                    <>
                      <button onClick={() => handleDeposit(d.id, d.user_id, d.amount, true)} className="p-2 rounded-lg bg-success/20 text-success hover:bg-success/30">
                        <CheckCircle className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeposit(d.id, d.user_id, d.amount, false)} className="p-2 rounded-lg bg-danger/20 text-danger hover:bg-danger/30">
                        <XCircle className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <span className={`text-xs font-medium capitalize ${d.status === "approved" ? "text-success" : "text-danger"}`}>{d.status}</span>
                  )}
                </div>
              </div>
              );
            })}
            {deposits.length === 0 && <p className="p-6 text-center text-muted-foreground">No deposits</p>}
          </div>
        </div>
      )}

      <Dialog open={!!screenshotPreview} onOpenChange={(o) => !o && setScreenshotPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4" /> Payment Screenshot
            </DialogTitle>
          </DialogHeader>
          {screenshotLoading || screenshotPreview === "loading" ? (
            <p className="text-sm text-muted-foreground text-center py-10">Loading...</p>
          ) : screenshotPreview ? (
            <div className="space-y-3">
              <img src={screenshotPreview} alt="Payment proof" className="w-full max-h-[70vh] object-contain rounded-lg bg-secondary" />
              <a
                href={screenshotPreview}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline block text-center"
              >
                Open full size in new tab
              </a>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {tab === "withdrawals" && (
        <div className="glass-card overflow-hidden">
          <div className="divide-y divide-border">
            {withdrawals.map((w) => {
              const u = users.find((x) => x.user_id === w.user_id);
              return (
              <div key={w.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-foreground">${Number(w.amount).toFixed(2)}</p>
                    <span className="text-xs font-mono text-primary flex items-center gap-1">
                      <Hash className="w-3 h-3" />{u?.user_code || w.user_id.slice(0, 8)}
                    </span>
                    <span className="text-xs text-muted-foreground">{u?.display_name || "—"}</span>
                  </div>
                  <div className="bg-secondary/50 rounded p-2">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Send to wallet</p>
                    <p className="text-xs font-mono text-foreground break-all select-all">{w.wallet_address}</p>
                  </div>
                  <p className="text-[10px] text-muted-foreground">{new Date(w.created_at).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {w.status === "pending" ? (
                    <>
                      <button
                        onClick={() => { navigator.clipboard.writeText(w.wallet_address); toast.success("Wallet address copied"); }}
                        className="px-3 py-2 rounded-lg bg-secondary text-foreground text-xs hover:bg-secondary/70"
                      >
                        Copy
                      </button>
                      <button onClick={() => handleWithdrawal(w.id, w.user_id, w.amount, true)} className="p-2 rounded-lg bg-success/20 text-success hover:bg-success/30">
                        <CheckCircle className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleWithdrawal(w.id, w.user_id, w.amount, false)} className="p-2 rounded-lg bg-danger/20 text-danger hover:bg-danger/30">
                        <XCircle className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <span className={`text-xs font-medium capitalize ${w.status === "approved" ? "text-success" : "text-danger"}`}>{w.status}</span>
                  )}
                </div>
              </div>
              );
            })}
            {withdrawals.length === 0 && <p className="p-6 text-center text-muted-foreground">No withdrawals</p>}
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <div className="glass-card p-4">
            <h4 className="text-sm font-bold text-foreground mb-3">Adjust Balance</h4>
            <div className="flex gap-2 flex-wrap">
              <select
                value={adjustUserId}
                onChange={(e) => setAdjustUserId(e.target.value)}
                className="flex-1 min-w-[200px] bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground"
              >
                <option value="">Select user</option>
                {users.map((u) => (
                  <option key={u.user_id} value={u.user_id}>{u.user_code || u.user_id.slice(0, 8)} — {u.display_name}</option>
                ))}
              </select>
              <input type="number" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} placeholder="Amount"
                className="w-32 bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground" />
              <button onClick={() => adjustBalance(true)} className="p-2 rounded-lg bg-success/20 text-success hover:bg-success/30"><Plus className="w-4 h-4" /></button>
              <button onClick={() => adjustBalance(false)} className="p-2 rounded-lg bg-danger/20 text-danger hover:bg-danger/30"><Minus className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="glass-card p-3 flex items-center gap-2">
            <Search className="w-4 h-4 text-muted-foreground ml-1" />
            <input
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search by User ID, name, or email/UID..."
              className="flex-1 bg-transparent border-0 outline-none text-sm text-foreground placeholder:text-muted-foreground"
            />
          </div>
          <div className="glass-card overflow-hidden">
            <div className="divide-y divide-border">
              {users
                .filter((u) => {
                  const q = userSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    (u.user_code || "").toLowerCase().includes(q) ||
                    (u.display_name || "").toLowerCase().includes(q) ||
                    u.user_id.toLowerCase().includes(q)
                  );
                })
                .map((u) => (
                  <div key={u.user_id} className="flex items-center justify-between p-4 gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-mono font-bold text-primary flex items-center gap-1">
                        <Hash className="w-3 h-3" />{u.user_code || u.user_id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{u.display_name || "—"}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <p className="text-sm font-bold text-foreground">${u.balance.toFixed(2)}</p>
                      <button
                        onClick={() => viewHistory(u)}
                        className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20"
                        aria-label="View history"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              {users.length === 0 && <p className="p-6 text-center text-muted-foreground">No users</p>}
            </div>
          </div>

          <Dialog open={!!historyUser} onOpenChange={(o) => !o && setHistoryUser(null)}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <History className="w-4 h-4" />
                  Activity — {historyUser?.user_code || historyUser?.user_id.slice(0, 8)} ({historyUser?.display_name})
                </DialogTitle>
              </DialogHeader>
              {historyLoading ? (
                <p className="text-sm text-muted-foreground text-center py-6">Loading...</p>
              ) : historyData.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No activity yet.</p>
              ) : (
                <div className="divide-y divide-border">
                  {historyData.map((e, i) => (
                    <div key={i} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{e.kind}</p>
                        <p className="text-xs text-muted-foreground truncate">{e.info}</p>
                        <p className="text-[10px] text-muted-foreground">{new Date(e.date).toLocaleString()}</p>
                      </div>
                      <p className="text-sm font-bold text-foreground shrink-0">${Number(e.amount).toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      )}

      {tab === "wallet" && (
        <div className="space-y-6">
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Wallet className="w-5 h-5 text-primary" />
              Main Wallet Address
            </h3>
            <p className="text-xs text-muted-foreground">
              This wallet address is shown to all users on the Deposit page. Updating it will instantly replace the old address everywhere.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Wallet Address (USDT)</label>
                <Input value={walletInput} onChange={(e) => setWalletInput(e.target.value)} placeholder="0x..." className="font-mono text-sm" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Network Type</label>
                <select value={networkInput} onChange={(e) => setNetworkInput(e.target.value)} className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground">
                  <option value="BEP-20">BEP-20 (BSC)</option>
                  <option value="ERC-20">ERC-20 (Ethereum)</option>
                  <option value="TRC-20">TRC-20 (Tron)</option>
                </select>
              </div>
              <Button onClick={handleSaveWallet} disabled={savingWallet || !walletInput.trim()} className="w-full">
                <Save className="w-4 h-4 mr-2" />
                {savingWallet ? "Saving..." : "UPDATE WALLET"}
              </Button>
            </div>
            {wallet && (
              <div className="bg-secondary/50 rounded-lg p-3 mt-2">
                <p className="text-xs text-muted-foreground">Current active wallet:</p>
                <p className="text-sm font-mono text-foreground break-all">{wallet.address}</p>
                <p className="text-xs text-muted-foreground mt-1">Network: {wallet.network}</p>
              </div>
            )}
          </div>
          <div className="glass-card p-6">
            <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              <History className="w-4 h-4 text-muted-foreground" />
              Wallet Change History
            </h4>
            <div className="divide-y divide-border">
              {auditLog.map((log) => (
                <div key={log.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleString()}</p>
                    <span className="text-xs text-muted-foreground">{log.network}</span>
                  </div>
                  {log.old_address && <p className="text-xs text-danger font-mono">- {log.old_address}</p>}
                  <p className="text-xs text-success font-mono">+ {log.new_address}</p>
                </div>
              ))}
              {auditLog.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">No changes yet</p>}
            </div>
          </div>
        </div>
      )}

      {tab === "smtp" && <SmtpSettings />}
      {tab === "email_logs" && <EmailLogs />}
    </div>
  );
}
