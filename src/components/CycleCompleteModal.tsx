interface CycleCompleteModalProps {
  totalProfit: number;
  onContinue: () => void;
}

export function CycleCompleteModal({ totalProfit, onContinue }: CycleCompleteModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="glass-card p-8 max-w-md w-full mx-4 text-center animate-in zoom-in-95 duration-500">
        <div className="text-7xl mb-4">🎉</div>
        <h3 className="text-2xl font-bold text-foreground mb-2">Cycle Completed!</h3>
        <p className="text-sm text-muted-foreground mb-4">All orders completed. Your investment + profit has been returned.</p>
        <p className="text-3xl font-bold text-success mb-6">
          +${totalProfit.toFixed(2)} profit
        </p>
        <button onClick={onContinue} className="neon-btn w-full text-center">Continue</button>
      </div>
    </div>
  );
}
