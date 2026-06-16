interface MysteryBoxRewardModalProps {
  profit: number;
  onContinue: () => void;
}

export function MysteryBoxRewardModal({ profit, onContinue }: MysteryBoxRewardModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="glass-card p-8 max-w-md w-full mx-4 text-center animate-in zoom-in-95 duration-500 border-2 border-gold/40">
        <div className="text-7xl mb-4 animate-bounce">🎁</div>
        <h3 className="text-2xl font-bold text-gold glow-text-gold mb-2">Bonus Commission Earned!</h3>
        <p className="text-sm text-muted-foreground mb-4">
          🎉 Congratulations! You earned a bonus commission from a high-value merchant task.
        </p>
        <p className="text-3xl font-bold text-success mb-2">
          +${profit.toFixed(2)}
        </p>
        <p className="text-xs text-muted-foreground mb-6">This is extra profit — separate from your normal order commissions.</p>
        <button onClick={onContinue} className="neon-btn-gold w-full text-center">Continue</button>
      </div>
    </div>
  );
}
