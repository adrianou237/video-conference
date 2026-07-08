import { useCallback } from "react";
import { Route, Routes } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { useToast } from "@/hooks/useToast";
import { TitleBar } from "@/components/TitleBar";
import { Home } from "@/pages/Home";
import { Connect } from "@/pages/Connect";
import { Call } from "@/pages/Call";
import { useMediaDevices } from "@/hooks/useMediaDevices";
import { useWebRTC } from "@/hooks/useWebRTC";

export default function App() {
  const media = useMediaDevices();
  const { toast } = useToast();

  const onToast = useCallback(
    (event: { title: string; description?: string; variant?: "default" | "success" | "danger" }) => {
      toast(event);
    },
    [toast]
  );

  const webrtc = useWebRTC({ localStream: media.stream, onToast });

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-void">
        <TitleBar />
        <main className="min-h-0 flex-1">
          <Routes>
            <Route path="/" element={<Home media={media} />} />
            <Route path="/connect" element={<Connect webrtc={webrtc} />} />
            <Route path="/call" element={<Call media={media} webrtc={webrtc} />} />
          </Routes>
        </main>
      </div>
      <Toaster />
    </TooltipProvider>
  );
}
