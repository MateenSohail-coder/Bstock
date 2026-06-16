import { useState } from "react";
import { GlowProgress } from "@/components/GlowProgress";
import { ShoppingCart, Package, DollarSign, TrendingUp, Gift, Clock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useBalance, useActiveCycle, useTiers } from "@/hooks/useData";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { MysteryBoxModal } from "@/components/MysteryBoxModal";
import { OrderCard } from "@/components/OrderCard";
import { CycleCompleteModal } from "@/components/CycleCompleteModal";
import { MysteryBoxRewardModal } from "@/components/MysteryBoxRewardModal";
import { TierGrid } from "@/components/TierGrid";

const PRODUCTS = [
  { name: "Wireless Bluetooth Earbuds Pro", image: "🎧" },
  { name: "Smart Watch Series X", image: "⌚" },
  { name: "Portable Power Bank 20000mAh", image: "🔋" },
  { name: "LED Ring Light Kit", image: "💡" },
  { name: "Mechanical Gaming Keyboard", image: "⌨️" },
  { name: "Wireless Charging Pad", image: "📱" },
  { name: "Noise Cancelling Headphones", image: "🎵" },
  { name: "USB-C Hub Multiport Adapter", image: "🔌" },
  { name: "Smart Home Speaker", image: "🔊" },
  { name: "Fitness Tracker Band", image: "💪" },
  { name: "4K Action Camera Pro", image: "📷" },
  { name: "Foldable Drone with HD Camera", image: "🛸" },
  { name: "Smart LED Strip Lights 10m", image: "🌈" },
  { name: "Espresso Coffee Machine", image: "☕" },
  { name: "Air Fryer XL 6QT", image: "🍟" },
  { name: "Robot Vacuum Cleaner", image: "🤖" },
  { name: "Electric Toothbrush Set", image: "🪥" },
  { name: "Wireless Gaming Mouse RGB", image: "🖱️" },
  { name: "Portable Bluetooth Projector", image: "📽️" },
  { name: "Stainless Steel Cookware Set", image: "🍳" },
  { name: "Memory Foam Pillow Pack", image: "🛏️" },
  { name: "Premium Yoga Mat", image: "🧘" },
  { name: "Designer Sunglasses UV400", image: "🕶️" },
  { name: "Leather Travel Backpack", image: "🎒" },
  { name: "Smart Door Lock with Fingerprint", image: "🔐" },
  { name: "Wireless Security Camera 1080p", image: "📹" },
  { name: "Massage Gun Deep Tissue", image: "💆" },
  { name: "Electric Standing Desk", image: "🖥️" },
  { name: "Cordless Hair Dryer Pro", image: "💇" },
  { name: "Smart Scale Body Composition", image: "⚖️" },
];

export default function GetOrders() {
  const { user } = useAuth();
  const { balance, refetch: refetchBalance } = useBalance();
  const { cycle, refetch: refetchCycle } = useActiveCycle();
  const { tiers } = useTiers();
  const navigate = useNavigate();
  const [currentOrder, setCurrentOrder] = useState<null | { product: typeof PRODUCTS[0]; value: number; profit: number; isMystery: boolean }>(null);
  const [showMystery, setShowMystery] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [insufficientAmount, setInsufficientAmount] = useState(0);
  const [mysteryReward, setMysteryReward] = useState<number | null>(null);

  const activeTier = tiers.find((t) => t.id === cycle?.tier_id);

  const getNextProfit = (): number => {
    if (!cycle || !cycle.profit_distribution || cycle.profit_distribution.length === 0) return 0;
    const index = cycle.orders_completed;
    return cycle.profit_distribution[index] ?? 0;
  };

  const isNextOrderMysteryBox = (): boolean => {
    if (!cycle || !cycle.mystery_box_positions) return false;
    const nextOrder = cycle.orders_completed + 1; // 1-indexed order number
    return (cycle.mystery_box_positions as number[]).includes(nextOrder);
  };

  // Snapshot the mystery box requirement the first time it's encountered, so the
  // required amount doesn't keep growing after the user deposits.
  const getMysterySnapshotKey = (): string | null => {
    if (!cycle) return null;
    return `mb_${cycle.id}_${cycle.orders_completed + 1}`;
  };

  const getOrCreateMysterySnapshot = (): { taskValue: number; deposit: number } | null => {
    if (!cycle) return null;
    const key = getMysterySnapshotKey();
    if (!key) return null;
    const existing = sessionStorage.getItem(key);
    if (existing) {
      try { return JSON.parse(existing); } catch { /* ignore */ }
    }
    // Required deposit = 50% of subscribed tier (investment) + 50% of current balance (profit so far).
    const investment = Number(cycle.investment_amount);
    const currentBalance = Number(balance);
    const deposit = Math.round((investment * 0.5 + currentBalance * 0.5) * 100) / 100;
    const taskValue = Math.round((currentBalance + deposit) * 100) / 100;
    const snapshot = { taskValue, deposit };
    sessionStorage.setItem(key, JSON.stringify(snapshot));
    return snapshot;
  };

  const getMysteryBoxDeposit = (): number => getOrCreateMysterySnapshot()?.deposit ?? 0;
  const getMysteryBoxPrice = (): number => getOrCreateMysterySnapshot()?.taskValue ?? 0;

  const getMysteryBoxProfit = (): number => {
    if (!activeTier || !cycle) return 0;
    const mysteryPrice = getMysteryBoxPrice();
    return Math.round(mysteryPrice * activeTier.profit_percent / 100 * 100) / 100;
  };

  const getNewOrder = async () => {
    if (!cycle || !activeTier) {
      toast.error("Activate a tier first!");
      return;
    }
    if (cycle.status === "pending") {
      toast.error("Your cycle is pending admin approval.");
      return;
    }
    if (cycle.orders_completed >= cycle.total_orders) {
      setShowComplete(true);
      return;
    }

    // Check if next order is a mystery box
    if (isNextOrderMysteryBox()) {
      const snapshot = getOrCreateMysterySnapshot();
      const requiredPrice = snapshot?.taskValue ?? 0;
      const requiredDeposit = snapshot?.deposit ?? 0;
      const currentBalance = Number(balance);
      // If balance still hasn't reached the snapshot task value, ask for the remaining deposit.
      if (currentBalance + 0.0001 < requiredPrice) {
        const remaining = Math.max(0, Math.round((requiredPrice - currentBalance) * 100) / 100);
        setInsufficientAmount(remaining || requiredDeposit);
        setShowMystery(true);
        return;
      }
      // Balance is now sufficient — show the Complete Task card.
      const product = { name: "🎁 High-Value Merchant Task", image: "🎁" };
      const profit = getMysteryBoxProfit();
      setCurrentOrder({
        product,
        value: requiredPrice,
        profit,
        isMystery: true,
      });
      return;
    }

    // Normal order
    const product = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
    const profit = getNextProfit();
    const orderValue = Number(cycle.investment_amount) * (0.4 + Math.random() * 0.4);

    setCurrentOrder({
      product,
      value: Math.round(orderValue * 100) / 100,
      profit: Math.round(profit * 100) / 100,
      isMystery: false,
    });
  };

  const confirmOrder = async () => {
    if (!currentOrder || !cycle || !user) return;
    setProcessing(true);
    const newCount = cycle.orders_completed + 1;
    const isComplete = newCount >= cycle.total_orders;

    const { error } = await (supabase as any).rpc("confirm_cycle_order", {
      _cycle_id: cycle.id,
      _product_name: currentOrder.product.name,
      _order_value: currentOrder.value,
      _commission: currentOrder.profit,
      _is_mystery_box: currentOrder.isMystery,
    });

    if (error) {
      toast.error(error.message);
      setProcessing(false);
      return;
    }

    const wasMystery = currentOrder.isMystery;
    const earnedProfit = currentOrder.profit;
    setCurrentOrder(null);
    setProcessing(false);

    await Promise.all([refetchCycle(), refetchBalance()]);

    if (wasMystery) {
      const key = `mb_${cycle.id}_${newCount}`;
      sessionStorage.removeItem(key);
      setMysteryReward(earnedProfit);
    } else if (isComplete) {
      setShowComplete(true);
    } else {
      toast.success(`Order ${newCount}/${cycle.total_orders} confirmed! +$${earnedProfit}`);
    }
  };

  const totalProfit = cycle?.profit_distribution
    ? (cycle.profit_distribution as number[]).reduce((a, b) => a + b, 0)
    : 0;

  // Calculate mystery profit separately (mystery boxes triggered * tier profit % * estimated mystery value)
  // For display purposes, we note that mystery profit is tracked per-order in the orders table

  // Pending state
  if (cycle?.status === "pending") {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="glass-card p-8 text-center">
          <Clock className="w-16 h-16 text-warning mx-auto mb-4 animate-pulse" />
          <h3 className="text-lg font-bold text-foreground mb-2">Request Pending</h3>
          <p className="text-sm text-muted-foreground">Your tier activation is waiting for admin approval. You'll be able to start grabbing orders once approved.</p>
        </div>
      </div>
    );
  }

  if (!cycle) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="glass-card p-8 text-center max-w-2xl mx-auto">
          <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-bold text-foreground mb-2">No Active Cycle</h3>
          <p className="text-sm text-muted-foreground">Activate a tier below to start grabbing orders.</p>
        </div>
        <TierGrid />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" />
            Get Orders
          </h2>
          <span className="text-sm text-muted-foreground">{cycle.orders_completed}/{cycle.total_orders} completed</span>
        </div>
        <GlowProgress value={cycle.orders_completed} max={cycle.total_orders} />
        <div className="flex justify-between text-xs text-muted-foreground mt-2">
          <span>Investment: ${Number(cycle.investment_amount).toLocaleString()}</span>
          <span>Target Profit: ${totalProfit.toFixed(2)}</span>
        </div>
      </div>

      {/* Get Order Button - only show when no current order and not showing modals */}
      {!currentOrder && !showMystery && !showComplete && (
        <div className="flex justify-center">
          <button onClick={getNewOrder} className="neon-btn text-lg px-10 py-4 flex items-center gap-3">
            <Package className="w-6 h-6" />
            Get Order
          </button>
        </div>
      )}

      {/* Order Card */}
      {currentOrder && (
        <OrderCard
          product={currentOrder.product}
          value={currentOrder.value}
          profit={currentOrder.profit}
          isMystery={currentOrder.isMystery}
          processing={processing}
          onConfirm={confirmOrder}
          onCancel={currentOrder.isMystery ? undefined : () => setCurrentOrder(null)}
        />
      )}

      {/* Mystery Box Insufficient Balance Modal */}
      {showMystery && (
        <MysteryBoxModal
          insufficientAmount={insufficientAmount}
          requiredAmount={getMysteryBoxPrice()}
          expectedProfit={getMysteryBoxProfit()}
          onDeposit={() => { setShowMystery(false); navigate("/deposit"); }}
          onDismiss={() => setShowMystery(false)}
        />
      )}

      {/* Mystery Box Reward Modal */}
      {mysteryReward !== null && (
        <MysteryBoxRewardModal
          profit={mysteryReward}
          onContinue={() => {
            setMysteryReward(null);
            // Check if cycle is now complete after dismissing reward
            if (cycle && cycle.orders_completed >= cycle.total_orders) {
              setShowComplete(true);
            }
          }}
        />
      )}

      {/* Cycle Complete Modal */}
      {showComplete && (
        <CycleCompleteModal
          totalProfit={totalProfit}
          onContinue={() => setShowComplete(false)}
        />
      )}
    </div>
  );
}
