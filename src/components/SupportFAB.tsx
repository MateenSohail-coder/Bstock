import { MessageCircle } from "lucide-react";
import { useLocation } from "react-router-dom";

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

export function SupportFAB() {
  const location = useLocation();
  if (location.pathname === "/support") return null;
  return (
    <button
      onClick={() => {
        if (window.Tawk_API?.isChatMaximized?.()) {
          window.Tawk_API.minimize();
        } else {
          window.Tawk_API?.maximize();
        }
      }}
      aria-label="Live Support"
      className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/40 hover:scale-110 active:scale-95 transition-all flex items-center justify-center animate-pulse"
    >
      <MessageCircle className="w-6 h-6" />
      <span className="absolute -top-1 -right-1 w-3 h-3 bg-success rounded-full ring-2 ring-background" />
    </button>
  );
}
