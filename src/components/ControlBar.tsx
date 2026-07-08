import { motion } from "framer-motion";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ScreenShare,
  ScreenShareOff,
  PhoneOff,
  MessageSquare,
  Settings,
  Link2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

function ControlButton({
  label,
  active,
  danger,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={danger ? "control-active" : "control"}
          size="icon-lg"
          onClick={onClick}
          className={cn(active && !danger && "bg-white/[0.16]")}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function ControlBar({
  isMicOn,
  isCameraOn,
  isScreenSharing,
  isChatOpen,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
  onToggleChat,
  onOpenSettings,
  onOpenConnect,
  onEndCall,
}: {
  isMicOn: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  isChatOpen: boolean;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
  onToggleChat: () => void;
  onOpenSettings: () => void;
  onOpenConnect: () => void;
  onEndCall: () => void;
}) {
  return (
    <motion.div
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
      className="flex items-center gap-2.5 rounded-2xl glass-strong px-3 py-2.5"
    >
      <ControlButton label={isMicOn ? "Mute microphone" : "Unmute microphone"} danger={!isMicOn} onClick={onToggleMic}>
        {isMicOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
      </ControlButton>

      <ControlButton label={isCameraOn ? "Turn off camera" : "Turn on camera"} danger={!isCameraOn} onClick={onToggleCamera}>
        {isCameraOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
      </ControlButton>

      <ControlButton
        label={isScreenSharing ? "Stop sharing screen" : "Share screen"}
        active={isScreenSharing}
        onClick={onToggleScreenShare}
      >
        {isScreenSharing ? <ScreenShareOff className="h-5 w-5" /> : <ScreenShare className="h-5 w-5" />}
      </ControlButton>

      <div className="mx-1 h-8 w-px bg-white/10" />

      <ControlButton label="Connection codes" onClick={onOpenConnect}>
        <Link2 className="h-5 w-5" />
      </ControlButton>

      <ControlButton label={isChatOpen ? "Hide chat" : "Show chat"} active={isChatOpen} onClick={onToggleChat}>
        <MessageSquare className="h-5 w-5" />
      </ControlButton>

      <ControlButton label="Settings" onClick={onOpenSettings}>
        <Settings className="h-5 w-5" />
      </ControlButton>

      <div className="mx-1 h-8 w-px bg-white/10" />

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="danger" size="icon-lg" onClick={onEndCall} aria-label="End call">
            <PhoneOff className="h-5 w-5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>End call</TooltipContent>
      </Tooltip>
    </motion.div>
  );
}
