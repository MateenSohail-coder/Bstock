import { HeadphonesIcon, MessageCircle, Mail } from "lucide-react";

declare global {
  interface Window {
    Tawk_API?: {
      maximize: () => void;
      minimize: () => void;
      toggle: () => void;
      isChatMaximized: () => boolean;
    };
  }
}

export default function Support() {
  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <HeadphonesIcon className="w-5 h-5 text-primary" />
        Customer Support
      </h2>

      <div className="glass-card p-6 space-y-4">
        <p className="text-sm text-muted-foreground">
          Need help? Our support team is available 24/7.
        </p>

        <button
          onClick={() => window.Tawk_API?.maximize()}
          className="neon-btn w-full flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-5 h-5" />
          Live Chat
        </button>

        <button className="w-full py-3 rounded-lg bg-secondary text-foreground font-semibold hover:bg-secondary/80 transition-colors flex items-center justify-center gap-2">
          <Mail className="w-5 h-5" />
          Email Support
        </button>
      </div>

      <div className="glass-card p-6">
        <h3 className="text-sm font-bold text-foreground mb-3">FAQ</h3>
        <div className="space-y-3">
          {[
            ["How long do deposits take?", "Deposits are reviewed within 1-24 hours."],
            ["Can I change my wallet?", "Contact support to request a wallet reset."],
            ["What happens if timer expires?", "Your balance resets and account is temporarily blocked."],
          ].map(([q, a]) => (
            <div key={q} className="border-b border-border pb-3 last:border-0">
              <p className="text-sm font-medium text-foreground">{q}</p>
              <p className="text-xs text-muted-foreground mt-1">{a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
