import { useState, useEffect } from "react";
import { ArrowUpFromLine, AlertTriangle, CheckCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useBalance, useActiveCycle } from "@/hooks/useData";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function Withdraw() {
  const { user } = useAuth();
  const { balance } = useBalance();
  const { cycle } = useActiveCycle();
  const [amount, setAmount] = useState("");
  const [password, setPassword] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const cycleComplete = !cycle || cycle.status === "completed";

  useEffect(() => {
    if (!user) return;
    supabase.from("wallets").select("address").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => { if (data) setWalletAddress(data.address); });
  }, [user]);

  const handleWithdraw = async () => {
    if (!user || !user.email || !amount || !walletAddress || !password) {
      toast.error("Fill all fields including your account password");
      return;
    }
    const withdrawAmount = parseFloat(amount);
    if (withdrawAmount <= 0 || withdrawAmount > balance) {
      toast.error("Invalid amount or insufficient balance");
      return;
    }
    setSubmitting(true);
    // Verify withdrawal password = login password
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password,
    });
    if (authErr) {
      toast.error("Incorrect account password");
      setSubmitting(false);
      return;
    }

    const { data: balData } = await supabase
      .from("user_balances").select("balance").eq("user_id", user.id).maybeSingle();
    const currentBalance = Number(balData?.balance ?? 0);
    if (withdrawAmount > currentBalance) {
      toast.error("Insufficient balance");
      setSubmitting(false);
      return;
    }
    const { error } = await supabase.from("withdrawals").insert({
      user_id: user.id,
      amount: withdrawAmount,
      wallet_address: walletAddress,
    });
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    setSubmitted(true);
    setPassword("");
    toast.success("Withdrawal request submitted!");
  };

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <div className="glass-card p-6 text-center space-y-4">
          <CheckCircle className="w-16 h-16 text-success mx-auto" />
          <h3 className="text-lg font-bold text-foreground">Withdrawal Submitted</h3>
          <p className="text-sm text-muted-foreground">Your withdrawal of ${amount} is pending admin approval.</p>
          <button onClick={() => { setSubmitted(false); setAmount(""); setPassword(""); }} className="neon-btn w-full text-center">New Withdrawal</button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <ArrowUpFromLine className="w-5 h-5 text-primary" />
        Withdraw Funds
      </h2>

      {!cycleComplete ? (
        <div className="glass-card p-6 text-center space-y-4">
          <AlertTriangle className="w-16 h-16 text-warning mx-auto" />
          <h3 className="text-lg font-bold text-foreground">Cycle Incomplete</h3>
          <p className="text-sm text-muted-foreground">Complete your current order cycle before withdrawing.</p>
          <div className="text-sm text-muted-foreground">
            Progress: <span className="text-foreground font-bold">{cycle?.orders_completed}/{cycle?.total_orders}</span>
          </div>
        </div>
      ) : (
        <div className="glass-card p-6 space-y-4">
          <div className="text-sm text-muted-foreground">Available: <span className="text-foreground font-bold">${Number(balance).toFixed(2)}</span></div>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount"
            className="w-full bg-secondary border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your Account Password"
            className="w-full bg-secondary border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
          <p className="text-xs text-muted-foreground">For security, withdrawals require your account login password.</p>
          <div className="bg-secondary rounded-lg p-3">
            <p className="text-xs text-muted-foreground">Wallet Address</p>
            <p className="text-sm text-foreground break-all">{walletAddress || "No wallet set — go to Wallet Management"}</p>
          </div>
          <button onClick={handleWithdraw} className="neon-btn w-full text-center" disabled={!amount || !walletAddress || !password || submitting}>
            {submitting ? "Verifying..." : "Submit Withdrawal"}
          </button>
        </div>
      )}
    </div>
  );
}
