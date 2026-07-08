import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConnectPanel } from "@/components/ConnectPanel";
import type { useWebRTC } from "@/hooks/useWebRTC";

export function Connect({ webrtc }: { webrtc: ReturnType<typeof useWebRTC> }) {
  const navigate = useNavigate();

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-aurora-gradient bg-noise" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-lg glass-strong rounded-2xl p-6"
      >
        <div className="mb-5 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="font-display text-lg font-semibold text-white">Connect to the other computer</h1>
            <p className="text-xs text-mist/60">Exchange one connection code each way — no server required.</p>
          </div>
        </div>

        <ConnectPanel
          localSignal={webrtc.localSignal}
          isGatheringIce={webrtc.isGatheringIce}
          onCreateOffer={webrtc.createOffer}
          onCreateAnswer={webrtc.createAnswer}
          onAcceptAnswer={webrtc.acceptAnswer}
          onDone={() => navigate("/call")}
        />
      </motion.div>
    </div>
  );
}
