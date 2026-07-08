import { useEffect, useState } from "react";
import { Minus, Square, Copy, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Frameless-window title bar. The center region is a drag handle (so the
 * user can move the window), while the traffic-light buttons on the right
 * are marked `no-drag` and talk to the Electron main process over the
 * `window.electron` bridge exposed by preload.cts.
 */
export function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false);
  const hasElectron = typeof window !== "undefined" && !!window.electron;

  useEffect(() => {
    if (!hasElectron) return;
    window.electron!.isMaximized().then(setIsMaximized);
    return window.electron!.onMaximizedChange(setIsMaximized);
  }, [hasElectron]);

  return (
    <div className="drag-region relative z-40 flex h-9 shrink-0 items-center justify-between border-b border-white/[0.06] bg-void/80 px-3 backdrop-blur-xl">
      <div className="flex items-center gap-2">
        <div className="h-2 w-2 rounded-full bg-gradient-to-br from-aurora-violet to-aurora-cyan animate-aurora-pulse" />
        <span className="font-display text-[12.5px] font-semibold tracking-wide text-white/80">
          Aurora Meet
        </span>
      </div>

      {hasElectron && (
        <div className="no-drag flex items-center">
          <button
            aria-label="Minimize"
            onClick={() => window.electron!.minimize()}
            className="flex h-9 w-11 items-center justify-center text-mist/70 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            aria-label={isMaximized ? "Restore" : "Maximize"}
            onClick={() => window.electron!.maximizeToggle()}
            className="flex h-9 w-11 items-center justify-center text-mist/70 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            {isMaximized ? <Copy className="h-3 w-3 rotate-90" /> : <Square className="h-3 w-3" />}
          </button>
          <button
            aria-label="Close"
            onClick={() => window.electron!.close()}
            className={cn(
              "flex h-9 w-11 items-center justify-center text-mist/70 transition-colors hover:bg-danger hover:text-white"
            )}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
