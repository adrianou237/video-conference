import { useCallback, useEffect, useRef, useState } from "react";
import { WebRTCService } from "@/services/webrtcService";
import { mediaService } from "@/services/mediaService";
import type { ChatMessage, ConnectionQuality, ConnectionStatus, SignalPayload } from "@/types";

interface UseWebRTCOptions {
  localStream: MediaStream | null;
  onToast?: (event: { title: string; description?: string; variant?: "default" | "success" | "danger" }) => void;
}

export function useWebRTC({ localStream, onToast }: UseWebRTCOptions) {
  const serviceRef = useRef<WebRTCService | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [quality, setQuality] = useState<ConnectionQuality>("unknown");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [localSignal, setLocalSignal] = useState<SignalPayload | null>(null);
  const [isGatheringIce, setIsGatheringIce] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const ensureService = useCallback(() => {
    if (serviceRef.current) return serviceRef.current;
    const service = new WebRTCService({
      onRemoteStream: setRemoteStream,
      onStatusChange: (next) => {
        setStatus(next);
        if (next === "connected") {
          onToast?.({ title: "Connected", description: "Peer-to-peer link established.", variant: "success" });
        } else if (next === "disconnected") {
          onToast?.({ title: "Peer disconnected", description: "The other participant left the call." });
        } else if (next === "failed") {
          onToast?.({
            title: "Connection failed",
            description: "Check that both computers are on the same network and try again.",
            variant: "danger",
          });
        }
      },
      onQualityChange: setQuality,
      onMessage: (message) => setMessages((prev) => [...prev, message]),
      onLocalSignalReady: (payload) => {
        setLocalSignal(payload);
        setIsGatheringIce(false);
      },
      onDataChannelOpen: () => {
        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), author: "system", text: "Chat connected.", timestamp: Date.now() },
        ]);
      },
    });
    serviceRef.current = service;
    return service;
  }, [onToast]);

  // Attach the local preview stream to the peer connection as soon as both exist.
  useEffect(() => {
    if (localStream) {
      const service = ensureService();
      service.attachLocalStream(localStream);
    }
  }, [localStream, ensureService]);

  const createOffer = useCallback(async () => {
    const service = ensureService();
    setIsGatheringIce(true);
    setStatus("awaiting-answer");
    await service.createOffer();
  }, [ensureService]);

  const createAnswer = useCallback(
    async (remoteOffer: SignalPayload) => {
      const service = ensureService();
      setIsGatheringIce(true);
      setStatus("connecting");
      await service.createAnswer(remoteOffer);
    },
    [ensureService]
  );

  const acceptAnswer = useCallback(
    async (remoteAnswer: SignalPayload) => {
      const service = ensureService();
      setStatus("connecting");
      await service.acceptAnswer(remoteAnswer);
    },
    [ensureService]
  );

  const sendMessage = useCallback((text: string) => {
    const service = serviceRef.current;
    if (!service) return;
    const message = service.sendMessage(text);
    if (message) setMessages((prev) => [...prev, message]);
  }, []);

  const toggleMic = useCallback(() => {
    const service = serviceRef.current;
    if (!service) return;
    setIsMicOn(service.toggleAudio());
  }, []);

  const toggleCamera = useCallback(() => {
    const service = serviceRef.current;
    if (!service) return;
    setIsCameraOn(service.toggleVideo());
  }, []);

  const toggleScreenShare = useCallback(async () => {
    const service = serviceRef.current;
    if (!service) return;
    if (isScreenSharing) {
      await service.stopScreenShare();
      setIsScreenSharing(false);
      onToast?.({ title: "Screen sharing stopped" });
      return;
    }
    try {
      const screenStream = await mediaService.getDisplayMedia();
      await service.startScreenShare(screenStream);
      setIsScreenSharing(true);
      onToast?.({ title: "Screen sharing started", variant: "success" });
    } catch (err) {
      onToast?.({
        title: "Screen share cancelled",
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }, [isScreenSharing, onToast]);

  const endCall = useCallback(() => {
    serviceRef.current?.close();
    serviceRef.current = null;
    setRemoteStream(null);
    setStatus("idle");
    setQuality("unknown");
    setLocalSignal(null);
    setIsScreenSharing(false);
  }, []);

  useEffect(() => () => serviceRef.current?.close(), []);

  return {
    remoteStream,
    status,
    quality,
    messages,
    localSignal,
    isGatheringIce,
    isMicOn,
    isCameraOn,
    isScreenSharing,
    createOffer,
    createAnswer,
    acceptAnswer,
    sendMessage,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    endCall,
  };
}
