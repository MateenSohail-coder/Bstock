import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { UserCircle, Save, KeyRound, Hash } from "lucide-react";

export default function Account() {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [userCode, setUserCode] = useState<string>("");
  const [savingName, setSavingName] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("display_name, user_code").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => {
        if (data) {
          setDisplayName(data.display_name || "");
          setUserCode((data as any).user_code || "");
        }
      });
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    setSavingName(true);
    const { error } = await supabase.from("profiles").update({ display_name: displayName }).eq("user_id", user.id);
    setSavingName(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Profile updated");
  };

  const changePassword = async () => {
    if (!user?.email) return;
    if (newPw.length < 8) { toast.error("New password must be 8+ characters"); return; }
    if (newPw !== confirmPw) { toast.error("Passwords do not match"); return; }
    setSavingPw(true);
    const { error: vErr } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPw });
    if (vErr) { toast.error("Current password incorrect"); setSavingPw(false); return; }
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setSavingPw(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated");
    setCurrentPw(""); setNewPw(""); setConfirmPw("");
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <UserCircle className="w-5 h-5 text-primary" /> Account Settings
      </h2>

      <div className="glass-card p-6 space-y-4">
        <h3 className="font-bold text-foreground">Profile</h3>
        <div className="bg-secondary rounded-lg p-3 flex items-center gap-2">
          <Hash className="w-4 h-4 text-primary" />
          <span className="text-xs text-muted-foreground">User ID:</span>
          <code className="text-sm font-mono text-foreground">{userCode || "—"}</code>
        </div>
        <div>
          <label className="text-sm text-muted-foreground">Email</label>
          <input type="email" value={user?.email || ""} disabled
            className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-2.5 text-muted-foreground mt-1" />
        </div>
        <div>
          <label className="text-sm text-muted-foreground">Display Name</label>
          <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)}
            className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-foreground mt-1 focus:outline-none focus:ring-2 focus:ring-primary/50" />
        </div>
        <button onClick={saveProfile} disabled={savingName} className="neon-btn w-full text-center flex items-center justify-center gap-2">
          <Save className="w-4 h-4" /> {savingName ? "Saving..." : "Save Profile"}
        </button>
      </div>

      <div className="glass-card p-6 space-y-4">
        <h3 className="font-bold text-foreground flex items-center gap-2"><KeyRound className="w-4 h-4" /> Change Password</h3>
        <input type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} placeholder="Current password"
          className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
        <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New password (min 8 chars)" minLength={8}
          className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
        <input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="Confirm new password" minLength={8}
          className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
        <button onClick={changePassword} disabled={savingPw || !currentPw || !newPw} className="neon-btn w-full text-center">
          {savingPw ? "Updating..." : "Update Password"}
        </button>
      </div>
    </div>
  );
}
