import { useRef, useState } from "react";
import { ArrowDownToLine, Copy, Upload, CheckCircle, Loader2, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useSystemWallet } from "@/hooks/useSystemWallet";

const MAX_FILE_SIZE = 500 * 1024; // 500 KB
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export default function Deposit() {
  const { user } = useAuth();
  const { wallet, loading: walletLoading } = useSystemWallet();
  const [amount, setAmount] = useState("");
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!ALLOWED_TYPES.includes(f.type)) {
      toast.error("Only JPG, PNG, or WEBP images are allowed.");
      return;
    }
    if (f.size > MAX_FILE_SIZE) {
      toast.error("File too large. Max 500 KB.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const clearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const submitDeposit = async () => {
    if (!user || !amount) return;
    if (!file) { toast.error("Please upload a payment screenshot."); return; }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("deposit-screenshots")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;

      const { error } = await supabase.from("deposits").insert({
        user_id: user.id,
        amount: parseFloat(amount),
        screenshot_url: path,
      });
      if (error) throw error;

      setStep(4);
      toast.success("Deposit submitted for approval!");
      clearFile();
    } catch (err: any) {
      toast.error(err.message || "Failed to submit deposit.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <ArrowDownToLine className="w-5 h-5 text-primary" />
        Deposit Funds
      </h2>

      {step === 1 && (
        <div className="glass-card p-6 space-y-4">
          <label className="text-sm text-muted-foreground">Enter Amount (USD)</label>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="100.00"
            className="w-full bg-secondary border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
          <button onClick={() => amount && setStep(2)} className="neon-btn w-full text-center" disabled={!amount}>Continue</button>
        </div>
      )}

      {step === 2 && (
        <div className="glass-card p-6 space-y-4">
          <p className="text-sm text-muted-foreground">Send <span className="text-foreground font-bold">${amount}</span> to:</p>
          {walletLoading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : wallet ? (
            <>
              <div className="bg-secondary rounded-lg p-4 flex items-center justify-between">
                <code className="text-xs text-foreground break-all">{wallet.address}</code>
                <button onClick={() => { navigator.clipboard.writeText(wallet.address); toast.success("Copied!"); }} className="text-primary hover:text-primary/80 ml-2 shrink-0">
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 space-y-2">
                <p className="text-xs font-bold text-warning">Deposit Instructions</p>
                <p className="text-xs text-foreground/80 leading-relaxed">
                  Copy the address above and transfer USDT strictly via the <span className="font-bold">BEP-20 (BSC)</span> network.
                  Ensure your wallet/exchange matches this network, as using any other network (such as TRC-20 or ERC-20) will result in
                  a <span className="font-bold text-danger">permanent loss of funds</span>. Once transferred, click "I've Sent the Payment" to finalize your deposit.
                </p>
              </div>
            </>
          ) : (
            <div className="bg-secondary rounded-lg p-4 text-center">
              <p className="text-sm text-danger">Wallet address not configured. Please contact support.</p>
            </div>
          )}
          <button onClick={() => setStep(3)} className="neon-btn w-full text-center" disabled={!wallet}>I've Sent the Payment</button>
        </div>
      )}

      {step === 3 && (
        <div className="glass-card p-6 space-y-4">
          <div className="bg-primary/10 border border-primary/30 rounded-lg p-3">
            <p className="text-xs text-foreground/80 leading-relaxed">
              Transfer USDT strictly via the <span className="font-bold">BEP-20</span> network to the address provided on the previous page.
              To complete your request, you must upload a clear screenshot of your successful payment. Once submitted, our team will verify
              the proof and credit your balance.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          {!previewUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer block"
            >
              <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Click to upload screenshot</p>
              <p className="text-xs text-muted-foreground mt-1">JPG, PNG, WEBP • Max 500 KB</p>
            </button>
          ) : (
            <div className="relative rounded-lg overflow-hidden border border-border">
              <img src={previewUrl} alt="Payment screenshot preview" className="w-full max-h-80 object-contain bg-secondary" />
              <button
                type="button"
                onClick={clearFile}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-background/80 hover:bg-background text-foreground"
                aria-label="Remove screenshot"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="p-2 text-xs text-muted-foreground bg-secondary/50 truncate">{file?.name}</div>
            </div>
          )}
          <button
            onClick={submitDeposit}
            disabled={!file || uploading}
            className="neon-btn w-full text-center disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
            {uploading ? "Submitting..." : "Submit for Approval"}
          </button>
        </div>
      )}

      {step === 4 && (
        <div className="glass-card p-6 text-center space-y-4">
          <CheckCircle className="w-16 h-16 text-success mx-auto" />
          <h3 className="text-lg font-bold text-foreground">Deposit Submitted</h3>
          <p className="text-sm text-muted-foreground">Your deposit of ${amount} is pending admin approval.</p>
          <button onClick={() => { setStep(1); setAmount(""); }} className="neon-btn w-full text-center">New Deposit</button>
        </div>
      )}
    </div>
  );
}
