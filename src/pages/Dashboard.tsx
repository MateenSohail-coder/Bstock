import { useTiers, useBalance, useActiveCycle } from "@/hooks/useData";
import { useAuth } from "@/hooks/useAuth";
import { CountdownTimer } from "@/components/CountdownTimer";
import { GlowProgress } from "@/components/GlowProgress";
import { Zap, DollarSign, Shield, Star, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { TierGrid } from "@/components/TierGrid";

const TIER_ICONS: Record<string, string> = {
  bronze: "🥉", silver: "🥈", gold: "🥇", platinum: "💎", diamond: "💠", black: "🖤",
};
const TIER_GRADIENTS: Record<string, string> = {
  bronze: "linear-gradient(135deg, hsl(25 70% 50%), hsl(25 60% 35%))",
  silver: "linear-gradient(135deg, hsl(220 10% 70%), hsl(220 10% 50%))",
  gold: "linear-gradient(135deg, hsl(43 96% 56%), hsl(35 100% 40%))",
  platinum: "linear-gradient(135deg, hsl(270 50% 65%), hsl(270 40% 45%))",
  diamond: "linear-gradient(135deg, hsl(200 100% 60%), hsl(200 80% 40%))",
  black: "linear-gradient(135deg, hsl(0 0% 25%), hsl(0 0% 8%))",
};

export default function Dashboard() {
  useAuth();
  const { balance } = useBalance();
  const { tiers } = useTiers();
  const { cycle } = useActiveCycle();
  const navigate = useNavigate();

  const isPending = cycle?.status === "pending";
  const activeTier = tiers.find((t) => t.id === cycle?.tier_id);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Available Balance</p>
              <p className="text-2xl font-bold text-foreground">${Number(balance).toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gold/20 flex items-center justify-center">
              <Star className="w-5 h-5 text-gold" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Active Tier</p>
              <p className="text-2xl font-bold text-foreground">{activeTier?.name || "None"}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-danger/20 flex items-center justify-center">
              <Shield className="w-5 h-5 text-danger" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Time Remaining</p>
              {cycle && cycle.status === "active" ? (
                <CountdownTimer targetTime={new Date(cycle.timer_end).getTime()} />
              ) : (
                <p className="text-sm text-muted-foreground">No active cycle</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pending approval card */}
      {isPending && activeTier && (
        <div className="glass-card p-6 border-2 border-warning/30">
          <div className="flex flex-col items-center text-center gap-3">
            <Clock className="w-12 h-12 text-warning animate-pulse" />
            <h2 className="text-xl font-bold text-foreground">Request Pending</h2>
            <p className="text-sm text-muted-foreground">
              Your <span className="text-foreground font-semibold">{activeTier.name}</span> tier activation with{" "}
              <span className="text-foreground font-semibold">${Number(cycle.investment_amount).toLocaleString()}</span> investment is waiting for admin approval.
            </p>
            <p className="text-xs text-warning">⏳ Waiting for Admin Approval</p>
          </div>
        </div>
      )}

      {/* Active cycle card */}
      {cycle && cycle.status === "active" && activeTier && (
        <div className="glass-card p-6 animate-pulse-glow">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl">{TIER_ICONS[activeTier.id]}</span>
                <h2 className="text-xl font-bold text-foreground">{activeTier.name}</h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary font-medium">
                  {activeTier.profit_percent}% Profit
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-1">
                Investment: <span className="text-foreground font-semibold">${Number(cycle.investment_amount).toLocaleString()}</span>
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                {cycle.orders_completed} / {cycle.total_orders} Orders Completed
              </p>
              <GlowProgress value={cycle.orders_completed} max={cycle.total_orders} />
            </div>
            <div className="flex flex-col items-end gap-2">
              <button onClick={() => navigate("/orders")} className="neon-btn flex items-center gap-2 text-sm">
                <Zap className="w-4 h-4" />
                Resume Grabbing ({cycle.orders_completed}/{cycle.total_orders})
              </button>
              <p className="text-xs text-danger">⚠️ Fail to complete within 72 hrs — Account Status Reset</p>
            </div>
          </div>
        </div>
      )}

      {/* Tier cards */}
      <TierGrid />
    </div>
  );
}
