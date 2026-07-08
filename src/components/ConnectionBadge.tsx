import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { ConnectionQuality, ConnectionStatus } from "@/types";

const STATUS_COPY: Record<ConnectionStatus, string> = {
  idle: "Not connected",
  "awaiting-answer": "Waiting for peer",
  connecting: "Connecting…",
  connected: "Connected",
  disconnected: "Disconnected",
  failed: "Connection failed",
};

const QUALITY_DOT: Record<ConnectionQuality, string> = {
  excellent: "bg-success",
  good: "bg-aurora-cyan",
  poor: "bg-warning",
  unknown: "bg-mist/40",
};

export function ConnectionBadge({
  status,
  quality,
}: {
  status: ConnectionStatus;
  quality: ConnectionQuality;
}) {
  const isLive = status === "connected";
  const isBusy = status === "connecting" || status === "awaiting-answer";

  return (
    <div className="flex items-center gap-2 rounded-full glass px-3 py-1.5 text-xs font-medium text-mist">
      <span className="relative flex h-2 w-2">
        {(isLive || isBusy) && (
          <motion.span
            className={cn("absolute inline-flex h-full w-full rounded-full", QUALITY_DOT[quality])}
            animate={{ scale: [1, 2.2], opacity: [0.7, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <span
          className={cn(
            "relative inline-flex h-2 w-2 rounded-full",
            isLive ? QUALITY_DOT[quality] : status === "failed" ? "bg-danger" : "bg-mist/40"
          )}
        />
      </span>
      <span className="text-white/80">{STATUS_COPY[status]}</span>
      {isLive && quality !== "unknown" && (
        <span className="text-mist/50">· {quality[0].toUpperCase() + quality.slice(1)}</span>
      )}
    </div>
  );
}
