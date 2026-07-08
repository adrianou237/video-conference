import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { VideoStage } from "@/components/VideoStage";
import { LocalVideoPiP } from "@/components/LocalVideoPiP";
import { ControlBar } from "@/components/ControlBar";
import { ChatPanel } from "@/components/ChatPanel";
import { ConnectionBadge } from "@/components/ConnectionBadge";
import { ConnectPanel } from "@/components/ConnectPanel";
import { SettingsDialog } from "@/components/SettingsDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatDuration } from "@/utils/format";
import type { useMediaDevices } from "@/hooks/useMediaDevices";
import type { useWebRTC } from "@/hooks/useWebRTC";

export function Call({
  media,
  webrtc,
}: {
  media: ReturnType<typeof useMediaDevices>;
  webrtc: ReturnType<typeof useWebRTC>;
}) {
  const navigate = useNavigate();
  const stageRef = useRef<HTMLDivElement>(null);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (webrtc.status !== "connected") return;
    setElapsed(0);
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [webrtc.status]);

  function handleEndCall() {
    webrtc.endCall();
    navigate("/");
  }

  return (
    <div className="flex h-full w-full">
      <div className="relative flex min-w-0 flex-1 flex-col p-4">
        <div className="mb-3 flex items-center justify-between">
          <ConnectionBadge status={webrtc.status} quality={webrtc.quality} />
          {webrtc.status === "connected" && (
            <span className="rounded-full glass px-3 py-1 font-mono text-xs text-mist/70">
              {formatDuration(elapsed)}
            </span>
          )}
        </div>

        <div ref={stageRef} className="relative min-h-0 flex-1">
          <VideoStage stream={webrtc.remoteStream} status={webrtc.status} isRemoteScreenShare={false} />
          <LocalVideoPiP
            stream={media.stream}
            isCameraOn={webrtc.isCameraOn}
            isMicOn={webrtc.isMicOn}
            dragConstraintsRef={stageRef}
          />
        </div>

        <div className="mt-4 flex justify-center">
          <ControlBar
            isMicOn={webrtc.isMicOn}
            isCameraOn={webrtc.isCameraOn}
            isScreenSharing={webrtc.isScreenSharing}
            isChatOpen={isChatOpen}
            onToggleMic={webrtc.toggleMic}
            onToggleCamera={webrtc.toggleCamera}
            onToggleScreenShare={webrtc.toggleScreenShare}
            onToggleChat={() => setIsChatOpen((v) => !v)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenConnect={() => setIsConnectOpen(true)}
            onEndCall={handleEndCall}
          />
        </div>
      </div>

      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 340, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 overflow-hidden border-l border-white/[0.06] bg-void-soft/60"
          >
            <div className="w-[340px]">
              <ChatPanel messages={webrtc.messages} onSend={webrtc.sendMessage} disabled={webrtc.status !== "connected"} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog open={isConnectOpen} onOpenChange={setIsConnectOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Connection codes</DialogTitle>
            <DialogDescription>Reconnect or share a new code without leaving the call.</DialogDescription>
          </DialogHeader>
          <ConnectPanel
            localSignal={webrtc.localSignal}
            isGatheringIce={webrtc.isGatheringIce}
            onCreateOffer={webrtc.createOffer}
            onCreateAnswer={webrtc.createAnswer}
            onAcceptAnswer={webrtc.acceptAnswer}
            onDone={() => setIsConnectOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <SettingsDialog
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        cameras={media.cameras}
        microphones={media.microphones}
        speakers={media.speakers}
        cameraId={media.preferences.cameraId}
        microphoneId={media.preferences.microphoneId}
        speakerId={media.preferences.speakerId}
        onCameraChange={media.setCameraId}
        onMicrophoneChange={media.setMicrophoneId}
        onSpeakerChange={media.setSpeakerId}
      />
    </div>
  );
}
