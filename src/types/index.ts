/** Overall lifecycle status of the peer-to-peer connection. */
export type ConnectionStatus =
  | "idle" // no connection attempted yet
  | "awaiting-answer" // caller created an offer, waiting to paste the answer
  | "connecting" // ICE/DTLS handshake in progress
  | "connected" // media flowing
  | "disconnected" // peer left / connection dropped
  | "failed"; // ICE failed / could not establish

/** Coarse connection quality bucket, derived from WebRTC stats. */
export type ConnectionQuality = "excellent" | "good" | "poor" | "unknown";

export type CallRole = "caller" | "callee" | null;

export interface ChatMessage {
  id: string;
  author: "me" | "peer" | "system";
  text: string;
  timestamp: number;
}

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
  kind: MediaDeviceKind;
}

export interface DevicePreferences {
  cameraId: string | null;
  microphoneId: string | null;
  speakerId: string | null;
}

/** Serialized local session description, shown to the user for manual copy/paste. */
export interface SignalPayload {
  type: "offer" | "answer";
  sdp: string;
  candidates: RTCIceCandidateInit[];
}

export interface ToastEvent {
  title: string;
  description?: string;
  variant?: "default" | "success" | "danger";
}
