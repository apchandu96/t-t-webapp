import { useState, useRef, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetBusinessClaims, useRedeemClaim, getGetBusinessClaimsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, XCircle } from "lucide-react";

function TextCodeTab() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const queryClient = useQueryClient();
  const redeem = useRedeemClaim();

  const handleRedeem = () => {
    if (!code.trim()) return;
    redeem.mutate(
      { data: { claimCode: code.toUpperCase() } },
      {
        onSuccess: (data) => {
          setResult({ success: true, message: `Redeemed: ${data.listingTitle}` });
          setCode("");
          queryClient.invalidateQueries({ queryKey: getGetBusinessClaimsQueryKey() });
        },
        onError: (err) => {
          setResult({ success: false, message: (err as { message?: string }).message ?? "Failed to redeem" });
        },
      }
    );
  };

  return (
    <div className="max-w-sm mx-auto py-8 space-y-4">
      <p className="text-[var(--color-tt-ink-soft)] text-sm text-center">Enter the 6-character claim code from the consumer's screen</p>
      <div className="flex gap-2">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
          placeholder="ABCD12"
          className="font-mono text-2xl text-center tracking-widest bg-white"
          maxLength={6}
          onKeyDown={(e) => e.key === "Enter" && handleRedeem()}
        />
        <Button
          onClick={handleRedeem}
          disabled={redeem.isPending || code.length < 6}
          className="bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-xl px-6"
        >
          {redeem.isPending ? "..." : "Redeem"}
        </Button>
      </div>
      {result && (
        <div className={`flex items-center gap-3 p-4 rounded-xl ${result.success ? "bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)]" : "bg-[var(--color-tt-strawberry)]/10 text-[var(--color-tt-strawberry)]"}`}>
          {result.success ? <CheckCircle size={20} /> : <XCircle size={20} />}
          <span className="font-medium">{result.message}</span>
        </div>
      )}
    </div>
  );
}

function QrScannerTab() {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const queryClient = useQueryClient();
  const redeem = useRedeemClaim();
  const scannerRef = useRef<unknown>(null);
  const divId = "qr-scanner-container";

  const startScanner = async () => {
    setScanning(true);
    setResult(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode(divId);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText: string) => {
          scanner.stop().then(() => {
            setScanning(false);
            redeem.mutate(
              { data: { claimCode: decodedText.toUpperCase() } },
              {
                onSuccess: (data) => {
                  setResult({ success: true, message: `Redeemed: ${data.listingTitle}` });
                  queryClient.invalidateQueries({ queryKey: getGetBusinessClaimsQueryKey() });
                },
                onError: (err) => {
                  setResult({ success: false, message: (err as { message?: string }).message ?? "Invalid QR code" });
                },
              }
            );
          });
        },
        () => {}
      );
    } catch {
      setScanning(false);
      setResult({ success: false, message: "Camera access denied or not available" });
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await (scannerRef.current as { stop: () => Promise<void> }).stop();
      } catch {}
    }
    setScanning(false);
  };

  useEffect(() => () => { stopScanner(); }, []);

  return (
    <div className="max-w-sm mx-auto py-8 space-y-4">
      <p className="text-[var(--color-tt-ink-soft)] text-sm text-center">Scan the consumer's QR code to redeem their sample</p>
      <div id={divId} className={`rounded-2xl overflow-hidden border-2 border-[var(--color-tt-border)] bg-black ${scanning ? "h-72" : "h-0"}`} />
      {!scanning ? (
        <Button onClick={startScanner} className="w-full bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white rounded-full py-6">
          Start Camera
        </Button>
      ) : (
        <Button onClick={stopScanner} variant="outline" className="w-full rounded-full py-6">
          Stop Camera
        </Button>
      )}
      {result && (
        <div className={`flex items-center gap-3 p-4 rounded-xl ${result.success ? "bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)]" : "bg-[var(--color-tt-strawberry)]/10 text-[var(--color-tt-strawberry)]"}`}>
          {result.success ? <CheckCircle size={20} /> : <XCircle size={20} />}
          <span className="font-medium">{result.message}</span>
        </div>
      )}
    </div>
  );
}

const STATUS_BADGE: Record<string, string> = {
  redeemed: "bg-[var(--color-tt-leaf)]/10 text-[var(--color-tt-leaf)]",
  pending: "bg-[var(--color-tt-mango)]/20 text-[#9B6A00]",
};

export default function BusinessClaims() {
  const { data: claims, isLoading } = useGetBusinessClaims();

  return (
    <DashboardLayout>
      <h1 className="font-serif text-3xl font-bold mb-2">Claims & Redemptions</h1>
      <p className="text-[var(--color-tt-ink-soft)] mb-8">Redeem consumer codes and view claim history</p>

      <Tabs defaultValue="code" className="w-full">
        <TabsList className="mb-6 bg-[var(--color-tt-surface-2)] rounded-xl p-1">
          <TabsTrigger value="code" className="rounded-lg data-[state=active]:bg-white">Enter Code</TabsTrigger>
          <TabsTrigger value="qr" className="rounded-lg data-[state=active]:bg-white">Scan QR</TabsTrigger>
          <TabsTrigger value="history" className="rounded-lg data-[state=active]:bg-white">History</TabsTrigger>
        </TabsList>

        <TabsContent value="code"><TextCodeTab /></TabsContent>
        <TabsContent value="qr"><QrScannerTab /></TabsContent>

        <TabsContent value="history">
          {isLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
          ) : claims?.length === 0 ? (
            <div className="text-center py-16 text-[var(--color-tt-ink-soft)]">No claims yet</div>
          ) : (
            <div className="space-y-3">
              {claims?.map((claim) => (
                <div key={claim.id} className="bg-[var(--color-tt-surface)] border border-[var(--color-tt-border)] rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-bold text-sm">{claim.listingTitle}</div>
                    <div className="text-xs text-[var(--color-tt-ink-soft)] mt-0.5">{claim.consumerName} · Code: <span className="font-mono font-bold">{claim.claimCode}</span></div>
                    <div className="text-xs text-[var(--color-tt-ink-soft)]">{new Date(claim.claimedAt).toLocaleDateString()}</div>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${claim.redeemed ? STATUS_BADGE.redeemed : STATUS_BADGE.pending}`}>
                    {claim.redeemed ? "Redeemed" : "Pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
