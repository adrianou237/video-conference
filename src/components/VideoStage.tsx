import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, ScreenShare } from "lucide-react";
import type { ConnectionStatus } from "@/types";

export function VideoStage({
  stream,
  status,
  isRemoteScreenShare,
}: {
  stream: MediaStream | null;
  status: ConnectionStatus;
  isRemoteScreenShare?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-void-soft">
      {/* Ambient aurora backdrop, visible whenever there's no remote video yet */}
      <div className="absolute inset-0 bg-aurora-gradient bg-noise" />

      <AnimatePresence mode="wait">
        {stream ? (
          <motion.video
            key="remote-video"
            ref={videoRef}
            autoPlay
            playsInline
            className="relative h-full w-full object-contain bg-black"
            initial={{ opacity: 0, scale: 1.01 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          />
        ) : (
          <motion.div
            key="empty-state"
            className="relative flex h-full w-full flex-col items-center justify-center gap-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="aurora-ring flex h-20 w-20 items-center justify-center rounded-full bg-void-raised/80">
              {status === "connecting" || status === "awaiting-answer" ? (
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-aurora-cyan" />
              ) : (
                <Users className="h-8 w-8 text-mist/60" />
              )}
            </div>
            <div className="text-center">
              <p className="font-display text-sm font-medium text-white/80">
                {status === "connecting" && "Establishing connection…"}
                {status === "awaiting-answer" && "Waiting for the other participant to join"}
                {status === "idle" && "No one else has joined yet"}
                {status === "disconnected" && "The other participant left"}
                {status === "failed" && "Couldn't establish a connection"}
              </p>
              <p className="mt-1 text-xs text-mist/50">
                Use the Connect panel to exchange connection codes.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isRemoteScreenShare && stream && (
        <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full glass-strong px-3 py-1 text-xs font-medium text-white/85">
          <ScreenShare className="h-3.5 w-3.5 text-aurora-cyan" />
          Presenting screen
        </div>
      )}
    </div>
  );
}
