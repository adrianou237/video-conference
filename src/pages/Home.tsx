import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, Mic, MicOff, Settings, Video, VideoOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MicLevelMeter } from "@/components/MicLevelMeter";
import { SettingsDialog } from "@/components/SettingsDialog";
import type { useMediaDevices } from "@/hooks/useMediaDevices";

export function Home({ media }: { media: ReturnType<typeof useMediaDevices> }) {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [previewMicOn, setPreviewMicOn] = useState(true);
  const [previewCameraOn, setPreviewCameraOn] = useState(true);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = media.stream;
  }, [media.stream]);

  useEffect(() => {
    media.stream?.getAudioTracks().forEach((t) => (t.enabled = previewMicOn));
  }, [previewMicOn, media.stream]);

  useEffect(() => {
    media.stream?.getVideoTracks().forEach((t) => (t.enabled = previewCameraOn));
  }, [previewCameraOn, media.stream]);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-aurora-gradient bg-noise" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 grid w-full max-w-4xl grid-cols-1 gap-8 px-6 md:grid-cols-2 md:items-center"
      >
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs font-medium text-mist/70">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-aurora-pulse" /> LAN peer-to-peer · no account needed
          </div>
          <h1 className="font-display text-4xl font-bold leading-[1.1] text-white">
            Meet, face to face,
            <br />
            <span className="bg-gradient-to-r from-aurora-violet via-aurora-cyan to-aurora-magenta bg-clip-text text-transparent">
              across the room.
            </span>
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-mist/70">
            Aurora Meet connects two computers directly over your local network — live video, audio, chat and
            screen sharing, no server in between. Check your camera and microphone below, then continue.
          </p>

          {media.error && (
            <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {media.error}
            </div>
          )}

          <Button
            variant="primary"
            size="lg"
            className="gap-2"
            disabled={!media.stream}
            onClick={() => navigate("/connect")}
          >
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-3">
          <div className="aspect-video overflow-hidden rounded-2xl border border-white/10 bg-void-soft shadow-glass">
            {previewCameraOn && media.stream ? (
              <video ref={videoRef} autoPlay playsInline muted className="h-full w-full scale-x-[-1] object-cover" />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-mist/40">
                {media.isLoading ? (
                  <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-aurora-cyan" />
                ) : (
                  <>
                    <VideoOff className="h-8 w-8" />
                    <span className="text-xs">Camera preview off</span>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl glass px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Button
                variant={previewMicOn ? "control" : "control-active"}
                size="icon"
                onClick={() => setPreviewMicOn((v) => !v)}
                aria-label="Toggle microphone preview"
              >
                {previewMicOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              </Button>
              <Button
                variant={previewCameraOn ? "control" : "control-active"}
                size="icon"
                onClick={() => setPreviewCameraOn((v) => !v)}
                aria-label="Toggle camera preview"
              >
                {previewCameraOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
              </Button>
              <Button variant="control" size="icon" onClick={() => setSettingsOpen(true)} aria-label="Open settings">
                <Settings className="h-4 w-4" />
              </Button>
            </div>
            <MicLevelMeter level={previewMicOn ? media.micLevel : 0} />
          </div>
        </div>
      </motion.div>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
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
