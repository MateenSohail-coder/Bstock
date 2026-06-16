import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface SystemWallet {
  address: string;
  network: string;
}

export function useSystemWallet() {
  const [wallet, setWallet] = useState<SystemWallet | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchWallet = useCallback(async () => {
    const { data } = await supabase
      .from("system_settings")
      .select("value, network")
      .eq("key", "wallet_address")
      .maybeSingle();
    if (data) {
      setWallet({ address: data.value, network: data.network || "BEP-20" });
    } else {
      setWallet(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchWallet();

    // Realtime subscription
    const channel = supabase
      .channel("system_settings_wallet")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "system_settings", filter: "key=eq.wallet_address" },
        (payload: any) => {
          const row = payload.new;
          if (row?.value) {
            setWallet({ address: row.value, network: row.network || "BEP-20" });
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchWallet]);

  return { wallet, loading, refetch: fetchWallet };
}
