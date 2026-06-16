import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface Balance {
  balance: number;
}

export interface Tier {
  id: string;
  name: string;
  brand: string;
  profit_percent: number;
  min_capital: number;
  max_capital: number;
  total_orders: number;
  sort_order: number;
}

export interface Cycle {
  id: string;
  tier_id: string;
  orders_completed: number;
  total_orders: number;
  balance_at_start: number;
  investment_amount: number;
  profit_distribution: number[];
  status: string;
  timer_end: string;
  mystery_boxes_assigned: number;
  mystery_boxes_triggered: number;
  mystery_box_positions: number[];
}

export function useBalance() {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchBalance = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_balances")
      .select("balance")
      .eq("user_id", user.id)
      .maybeSingle();
    setBalance(data?.balance ?? 0);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchBalance(); }, [fetchBalance]);

  return { balance, loading, refetch: fetchBalance };
}

export function useTiers() {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("tiers")
      .select("*")
      .order("sort_order")
      .then(({ data }) => {
        setTiers((data as Tier[]) || []);
        setLoading(false);
      });
  }, []);

  return { tiers, loading };
}

export function useActiveCycle() {
  const { user } = useAuth();
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchCycle = useCallback(async () => {
    if (!user) return;
    // Check for active cycle first, then pending
    const { data: activeData } = await supabase
      .from("user_cycles")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();
    if (activeData) {
      setCycle(activeData as unknown as Cycle);
      setLoading(false);
      return;
    }
    const { data: pendingData } = await supabase
      .from("user_cycles")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .maybeSingle();
    setCycle(pendingData as unknown as Cycle | null);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchCycle(); }, [fetchCycle]);

  return { cycle, loading, refetch: fetchCycle };
}
