import { Gift } from "lucide-react";

interface MysteryBoxModalProps {
  insufficientAmount: number;
  requiredAmount: number;
  expectedProfit: number;
  onDeposit: () => void;
  onDismiss: () => void;
}

export function MysteryBoxModal({ insufficientAmount, requiredAmount, expectedProfit, onDeposit, onDismiss }: MysteryBoxModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="glass-card p-8 max-w-md w-full mx-4 text-center relative animate-in zoom-in-95 duration-500 border-2 border-gold/40">
        <div className="text-7xl mb-4 animate-bounce">🎁</div>
        <h3 className="text-xl font-bold text-gold glow-text-gold mb-2">High-Value Merchant Task!</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Congratulations! You've been selected for a High-Value Merchant Task. Unlock now to earn instant bonus commission!
        </p>
        <div className="glass-card p-4 mb-4 space-y-2">
          <p className="text-sm text-foreground">
            Task Value: <span className="text-gold font-bold">${requiredAmount.toFixed(2)}</span>
          </p>
          <p className="text-sm text-foreground">
            Bonus Profit on Completion: <span className="text-success font-bold">+${expectedProfit.toFixed(2)}</span>
          </p>
          <p className="text-sm text-danger font-semibold">
            ⚠️ Insufficient Balance. Please deposit <span className="text-gold">${insufficientAmount.toFixed(2)}</span> to unlock.
          </p>
        </div>
        <p className="text-xs text-warning mb-4">⏳ Timer continues running. Complete this task to proceed.</p>
        <div className="flex gap-3">
          <button onClick={onDismiss} className="flex-1 py-3 rounded-lg bg-secondary text-muted-foreground font-semibold">
            Close
          </button>
          <button onClick={onDeposit} className="flex-1 neon-btn-gold text-center">
            <Gift className="w-4 h-4 inline mr-1" />Deposit Now
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-3">🔒 You cannot skip this task. Complete it to continue your order cycle.</p>
      </div>
    </div>
  );
}
