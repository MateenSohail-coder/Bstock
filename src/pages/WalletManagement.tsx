import { useState, useEffect } from "react";
import { Wallet, Lock, CheckCircle, Pencil } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const EDIT_WINDOW_HOURS = 72;

export default function WalletManagement() {
  const { user } = useAuth();
  const [address, setAddress] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase
      .from("wallets")
      .select("address, updated_at")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setAddress(data.address);
          setSaved(true);
          setUpdatedAt(data.updated_at);
        }
        setLoading(false);
      });
  }, [user]);

  const hoursSinceUpdate = updatedAt
    ? (Date.now() - new Date(updatedAt).getTime()) / 3_600_000
    : Infinity;
  const canEdit = hoursSinceUpdate >= EDIT_WINDOW_HOURS;
  const hoursLeft = Math.max(
    0,
    Math.ceil(EDIT_WINDOW_HOURS - hoursSinceUpdate),
  );

  const handleSave = async () => {
    if (!user || !address.trim()) return;
    const { error } = await supabase.from("wallets").insert({
      user_id: user.id,
      address: address.trim(),
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setSaved(true);
    setUpdatedAt(new Date().toISOString());
    toast.success("Wallet address saved!");
  };

  const handleUpdate = async () => {
    if (!user || !draft.trim()) return;
    if (!canEdit) {
      toast.error(`You can update again in ${hoursLeft}h.`);
      return;
    }
    const { error } = await supabase
      .from("wallets")
      .update({ address: draft.trim(), updated_at: new Date().toISOString() })
      .eq("user_id", user.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setAddress(draft.trim());
    setUpdatedAt(new Date().toISOString());
    setEditing(false);
    toast.success("Wallet address updated!");
  };

  if (loading) return null;

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <Wallet className="w-5 h-5 text-primary" />
        Wallet Management
      </h2>

      <div className="glass-card p-6 space-y-4">
        {!saved ? (
          <>
            <p className="text-sm text-muted-foreground">
              Set your BEP-20 wallet address. After saving, you can update it
              once every {EDIT_WINDOW_HOURS} hours.
            </p>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="0x... (BEP-20 Wallet Address)"
              className="w-full bg-secondary border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <button
              onClick={handleSave}
              className="neon-btn w-full text-center"
              disabled={!address.trim()}
            >
              Save Wallet Address
            </button>
          </>
        ) : editing ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Enter your new BEP-20 wallet address.
            </p>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="0x..."
              className="w-full bg-secondary border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setEditing(false);
                  setDraft("");
                }}
                className="flex-1 py-2.5 rounded-lg bg-secondary text-muted-foreground font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                className="flex-1 neon-btn text-center"
                disabled={!draft.trim()}
              >
                Save New Address
              </button>
            </div>
            <p className="text-xs text-warning">
              ⚠️ You can only change this once every {EDIT_WINDOW_HOURS} hours.
            </p>
          </div>
        ) : (
          <div className="text-center space-y-4">
            <CheckCircle className="w-16 h-16 text-success mx-auto" />
            <h3 className="text-lg font-bold text-foreground">Wallet Saved</h3>
            <div className="bg-secondary rounded-lg p-4 flex items-center justify-between">
              <code className="text-sm text-foreground break-all">
                {address}
              </code>
              {canEdit ? (
                <Pencil className="w-4 h-4 text-primary ml-2 shrink-0" />
              ) : (
                <Lock className="w-4 h-4 text-muted-foreground ml-2 shrink-0" />
              )}
            </div>
            {canEdit ? (
              <button
                onClick={() => {
                  setDraft(address);
                  setEditing(true);
                }}
                className="neon-btn w-full text-center"
              >
                Edit Wallet Address
              </button>
            ) : (
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-2">
                <Lock className="w-4 h-4 text-green-600" /> Wallet address can
                be changed again in{" "}
                <span className="text-foreground font-semibold">
                  {hoursLeft}h
                </span>
                .
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
