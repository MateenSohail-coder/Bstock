import { useState } from "react";
import { useTiers, useBalance, useActiveCycle } from "@/hooks/useData";
import { useAuth } from "@/hooks/useAuth";
import { TrendingUp, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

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

export function TierGrid() {
  const { user } = useAuth();
  const { balance, refetch: refetchBalance } = useBalance();
  const { tiers } = useTiers();
  const { cycle, refetch: refetchCycle } = useActiveCycle();

  const [selectedTier, setSelectedTier] = useState<typeof tiers[0] | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isPending = cycle?.status === "pending";

  const openInvestmentDialog = (tier: typeof tiers[0]) => {
    if (!user) return;
    if (cycle) {
      toast.error(isPending ? "You have a pending request. Wait for admin approval." : "Complete your current cycle first!");
      return;
    }
    if (balance < tier.min_capital) {
      toast.error("Insufficient balance for this tier.");
      return;
    }
    if (balance > tier.max_capital) {
      toast.error("Your balance exceeds this tier's maximum. Choose a higher tier.");
      return;
    }
    setSelectedTier(tier);
    setDialogOpen(true);
  };

  const handleActivate = async () => {
    if (!user || !selectedTier) return;
    const amount = Math.round(Number(balance) * 100) / 100;
    if (amount < selectedTier.min_capital || amount > selectedTier.max_capital) {
      toast.error(`Your balance ($${amount.toLocaleString()}) is outside this tier's range.`);
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.rpc("request_tier_activation", {
      _tier_id: selectedTier.id,
    });

    if (error) {
      toast.error(error.message);
      setSubmitting(false);
    } else {
      toast.success("Tier activation request submitted! Waiting for admin approval.");
      setDialogOpen(false);
      setSubmitting(false);
      refetchCycle();
      refetchBalance();
    }
  };

  return (
    <div>
      <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-primary" />
        Merchant Tiers
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tiers.map((tier) => {
          const tooLow = balance < tier.min_capital;
          const tooHigh = balance > tier.max_capital;
          const locked = tooLow || tooHigh;
          return (
            <div key={tier.id} className={`glass-card-hover p-5 relative overflow-hidden ${locked ? "tier-locked" : ""}`}>
              {locked && <div className="absolute top-3 right-3"><Lock className="w-5 h-5 text-muted-foreground" /></div>}
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ background: TIER_GRADIENTS[tier.id] }}>
                  {TIER_ICONS[tier.id]}
                </div>
                <div>
                  <h4 className="font-bold text-foreground">{tier.name}</h4>
                  <p className="text-xs text-muted-foreground">{tier.brand}</p>
                </div>
              </div>
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Capital</span>
                  <span className="text-foreground font-medium">${tier.min_capital.toLocaleString()} – ${tier.max_capital.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Profit</span>
                  <span className="text-success font-bold">{tier.profit_percent}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Orders</span>
                  <span className="text-foreground">{tier.total_orders}</span>
                </div>
              </div>
              <button
                onClick={() => openInvestmentDialog(tier)}
                className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  locked ? "bg-secondary text-muted-foreground cursor-not-allowed" : "neon-btn text-center"
                }`}
                disabled={locked}
              >
                {tooLow ? "🔒 Insufficient Balance" : tooHigh ? "🔒 Balance Exceeds Range" : "ACTIVATE NOW"}
              </button>
            </div>
          );
        })}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedTier && <span className="text-2xl">{TIER_ICONS[selectedTier.id]}</span>}
              Confirm Tier Activation
            </DialogTitle>
            <DialogDescription>
              {selectedTier && (
                <>
                  <span className="font-semibold text-foreground">{selectedTier.name}</span> — your full wallet balance will be auto-invested.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="glass-card p-3 flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Investment Amount</span>
              <span className="text-xl font-bold text-foreground">${Number(balance).toFixed(2)}</span>
            </div>
            {selectedTier && (
              <div className="glass-card p-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Profit Rate</span>
                  <span className="text-success font-bold">{selectedTier.profit_percent}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Expected Profit</span>
                  <span className="text-success font-bold">
                    +${(Number(balance) * selectedTier.profit_percent / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Return</span>
                  <span className="text-foreground font-bold">
                    ${(Number(balance) * (1 + selectedTier.profit_percent / 100)).toFixed(2)}
                  </span>
                </div>
              </div>
            )}
            <Button onClick={handleActivate} className="w-full" disabled={submitting}>
              {submitting ? "Submitting..." : "Confirm & Submit Request"}
            </Button>
            <p className="text-xs text-center text-muted-foreground">Your request will be reviewed by an admin before activation.</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
