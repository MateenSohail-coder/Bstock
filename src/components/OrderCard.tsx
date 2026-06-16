import { DollarSign, TrendingUp, Gift } from "lucide-react";

interface OrderCardProps {
  product: { name: string; image: string };
  value: number;
  profit: number;
  isMystery: boolean;
  processing: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function OrderCard({ product, value, profit, isMystery, processing, onConfirm, onCancel }: OrderCardProps) {
  return (
    <div className={`glass-card p-6 space-y-5 animate-in fade-in-0 slide-in-from-bottom-4 duration-500 ${isMystery ? "border-2 border-gold/40" : ""}`}>
      <div className="text-center">
        <div className={`text-6xl mb-3 ${isMystery ? "animate-bounce" : ""}`}>{product.image}</div>
        <h3 className={`text-lg font-bold ${isMystery ? "text-gold glow-text-gold" : "text-foreground"}`}>{product.name}</h3>
        {isMystery && (
          <p className="text-xs text-gold mt-1">🔥 High-Value Merchant Task — Mandatory Completion</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card p-4 text-center">
          <DollarSign className="w-5 h-5 text-primary mx-auto mb-1" />
          <p className="text-xs text-muted-foreground">Order Value</p>
          <p className="text-xl font-bold text-foreground">${value}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <TrendingUp className="w-5 h-5 text-success mx-auto mb-1" />
          <p className="text-xs text-muted-foreground">Commission</p>
          <p className="text-xl font-bold text-success">+${profit}</p>
        </div>
      </div>
      <div className="flex gap-3">
        {onCancel && !isMystery && (
          <button onClick={onCancel} className="flex-1 py-3 rounded-lg bg-secondary text-muted-foreground font-semibold hover:bg-secondary/80 transition-colors">
            Skip
          </button>
        )}
        <button onClick={onConfirm} disabled={processing} className={`flex-1 ${isMystery ? "neon-btn-gold" : "neon-btn"} text-center disabled:opacity-50`}>
          {processing ? "Processing..." : isMystery ? "✨ Complete Task" : "Confirm Order"}
        </button>
      </div>
      {isMystery && (
        <p className="text-xs text-center text-warning">⚠️ This task is mandatory. You cannot skip or proceed without completing it.</p>
      )}
    </div>
  );
}
