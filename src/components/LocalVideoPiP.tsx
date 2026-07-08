import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { MicOff, Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { width: 180, height: 112 },
  lg: { width: 280, height: 174 },
};

export function LocalVideoPiP({
  stream,
  isCameraOn,
  isMicOn,
  dragConstraintsRef,
}: {
  stream: MediaStream | null;
  isCameraOn: boolean;
  isMicOn: boolean;
  dragConstraintsRef: React.RefObject<HTMLElement>;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [size, setSize] = useState<"sm" | "lg">("sm");

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  const dims = SIZES[size];

  return (
    <motion.div
      drag
      dragConstraints={dragConstraintsRef}
      dragMomentum={false}
      dragElastic={0.08}
      whileDrag={{ cursor: "grabbing", scale: 1.02 }}
      style={{ width: dims.width, height: dims.height }}
      className="group absolute bottom-6 right-6 z-20 cursor-grab overflow-hidden rounded-xl border border-white/10 bg-void-raised shadow-glass"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {isCameraOn ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full scale-x-[-1] object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-void-soft">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 font-display text-sm font-semibold text-white/70">
            You
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent p-2">
        <span className="text-[11px] font-medium text-white/80">You</span>
        {!isMicOn && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-danger/90">
            <MicOff className="h-3 w-3 text-white" />
          </span>
        )}
      </div>

      <button
        onClick={() => setSize((s) => (s === "sm" ? "lg" : "sm"))}
        className={cn(
          "pointer-events-auto absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md bg-black/40 text-white/70 opacity-0 transition-opacity hover:bg-black/60 hover:text-white group-hover:opacity-100"
        )}
        aria-label={size === "sm" ? "Enlarge preview" : "Shrink preview"}
      >
        {size === "sm" ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
      </button>
    </motion.div>
  );
}
