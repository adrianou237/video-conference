import type { ChatMessage, ConnectionQuality, ConnectionStatus, SignalPayload } from "@/types";
import { shortId } from "@/utils/format";

export interface WebRTCCallbacks {
  onRemoteStream: (stream: MediaStream | null) => void;
  onStatusChange: (status: ConnectionStatus) => void;
  onQualityChange: (quality: ConnectionQuality) => void;
  onMessage: (message: ChatMessage) => void;
  onLocalSignalReady: (payload: SignalPayload) => void;
  onDataChannelOpen?: () => void;
}

// Public STUN server so ICE can resolve host candidates even without a
// dedicated TURN server. Since both peers are expected to be on the same
// LAN, host/srflx candidates from STUN are normally sufficient.
const ICE_SERVERS: RTCIceServer[] = [{ urls: ["stun:stun.l.google.com:19302"] }];

/**
 * Wraps a single RTCPeerConnection for the lifetime of one call.
 *
 * Signaling is fully manual: instead of a WebSocket server, the caller
 * generates an SDP offer, waits for ICE gathering to finish, and bundles
 * the final SDP + all ICE candidates into one JSON blob the user copies
 * to the other computer. The callee pastes it, generates an answer the
 * same way, and the caller pastes that back. Two paste operations total.
 */
export class WebRTCService {
  private pc: RTCPeerConnection;
  private dataChannel: RTCDataChannel | null = null;
  private localStream: MediaStream | null = null;
  private screenTrack: MediaStreamTrack | null = null;
  private cameraSender: RTCRtpSender | null = null;
  private statsInterval: ReturnType<typeof setInterval> | null = null;
  private gatheredCandidates: RTCIceCandidateInit[] = [];
  private callbacks: WebRTCCallbacks;
  private role: "caller" | "callee" | null = null;

  constructor(callbacks: WebRTCCallbacks) {
    this.callbacks = callbacks;
    this.pc = this.createPeerConnection();
  }

  private createPeerConnection(): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.gatheredCandidates.push(event.candidate.toJSON());
      }
    };

    pc.onicegatheringstatechange = () => {
      if (pc.iceGatheringState === "complete" && pc.localDescription) {
        this.callbacks.onLocalSignalReady({
          type: pc.localDescription.type === "offer" ? "offer" : "answer",
          sdp: pc.localDescription.sdp,
          candidates: this.gatheredCandidates,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      const map: Record<RTCPeerConnectionState, ConnectionStatus> = {
        new: "idle",
        connecting: "connecting",
        connected: "connected",
        disconnected: "disconnected",
        failed: "failed",
        closed: "disconnected",
      };
      this.callbacks.onStatusChange(map[pc.connectionState]);
      if (pc.connectionState === "connected") this.startStatsLoop();
      if (["disconnected", "failed", "closed"].includes(pc.connectionState)) this.stopStatsLoop();
    };

    pc.ontrack = (event) => {
      this.callbacks.onRemoteStream(event.streams[0] ?? null);
    };

    pc.ondatachannel = (event) => {
      this.attachDataChannel(event.channel);
    };

    return pc;
  }

  private attachDataChannel(channel: RTCDataChannel) {
    this.dataChannel = channel;
    channel.onopen = () => this.callbacks.onDataChannelOpen?.();
    channel.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as { text: string; timestamp: number };
        this.callbacks.onMessage({
          id: shortId(),
          author: "peer",
          text: parsed.text,
          timestamp: parsed.timestamp,
        });
      } catch {
        // Ignore malformed payloads rather than crashing the call.
      }
    };
  }

  /** Attach the local camera/mic stream and add its tracks to the connection. */
  attachLocalStream(stream: MediaStream) {
    this.localStream = stream;
    stream.getTracks().forEach((track) => {
      const sender = this.pc.addTrack(track, stream);
      if (track.kind === "video") this.cameraSender = sender;
    });
  }

  /** Caller flow: create the data channel, build an offer, start ICE gathering. */
  async createOffer(): Promise<void> {
    this.role = "caller";
    this.gatheredCandidates = [];
    this.attachDataChannel(this.pc.createDataChannel("chat"));
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    // onicegatheringstatechange fires onLocalSignalReady once gathering completes.
  }

  /** Callee flow: consume the caller's offer, build an answer, start ICE gathering. */
  async createAnswer(remote: SignalPayload): Promise<void> {
    this.role = "callee";
    this.gatheredCandidates = [];
    await this.pc.setRemoteDescription({ type: "offer", sdp: remote.sdp });
    for (const candidate of remote.candidates) {
      await this.pc.addIceCandidate(candidate).catch(() => void 0);
    }
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
  }

  /** Caller flow: apply the callee's answer once pasted back in. */
  async acceptAnswer(remote: SignalPayload): Promise<void> {
    await this.pc.setRemoteDescription({ type: "answer", sdp: remote.sdp });
    for (const candidate of remote.candidates) {
      await this.pc.addIceCandidate(candidate).catch(() => void 0);
    }
  }

  /** Send a chat message over the WebRTC data channel. */
  sendMessage(text: string): ChatMessage | null {
    if (!this.dataChannel || this.dataChannel.readyState !== "open") return null;
    const timestamp = Date.now();
    this.dataChannel.send(JSON.stringify({ text, timestamp }));
    return { id: shortId(), author: "me", text, timestamp };
  }

  /** Mute/unmute the local microphone track. Returns the new enabled state. */
  toggleAudio(): boolean {
    const track = this.localStream?.getAudioTracks()[0];
    if (!track) return false;
    track.enabled = !track.enabled;
    return track.enabled;
  }

  /** Enable/disable the local camera track. Returns the new enabled state. */
  toggleVideo(): boolean {
    const track = this.localStream?.getVideoTracks()[0];
    if (!track) return false;
    track.enabled = !track.enabled;
    return track.enabled;
  }

  /** Replace the outgoing video track with a screen-share track. */
  async startScreenShare(screenStream: MediaStream): Promise<void> {
    const [track] = screenStream.getVideoTracks();
    this.screenTrack = track;
    if (this.cameraSender) await this.cameraSender.replaceTrack(track);
    track.onended = () => {
      // User clicked the browser/OS "Stop sharing" control directly.
      void this.stopScreenShare();
    };
  }

  /** Restore the camera track after screen sharing ends. */
  async stopScreenShare(): Promise<void> {
    const cameraTrack = this.localStream?.getVideoTracks()[0];
    if (this.cameraSender && cameraTrack) await this.cameraSender.replaceTrack(cameraTrack);
    this.screenTrack?.stop();
    this.screenTrack = null;
  }

  private startStatsLoop() {
    this.stopStatsLoop();
    this.statsInterval = setInterval(async () => {
      const quality = await this.computeQuality();
      this.callbacks.onQualityChange(quality);
    }, 2500);
  }

  private stopStatsLoop() {
    if (this.statsInterval) clearInterval(this.statsInterval);
    this.statsInterval = null;
  }

  private async computeQuality(): Promise<ConnectionQuality> {
    try {
      const stats = await this.pc.getStats();
      let rtt: number | undefined;
      let packetsLost = 0;
      let packetsReceived = 0;

      stats.forEach((report) => {
        if (
          report.type === "candidate-pair" &&
          report.state === "succeeded" &&
          report.currentRoundTripTime !== undefined
        ) {
          rtt = report.currentRoundTripTime as number;
        }
        if (report.type === "inbound-rtp" && !report.isRemote) {
          packetsLost += (report.packetsLost as number) ?? 0;
          packetsReceived += (report.packetsReceived as number) ?? 0;
        }
      });

      const lossRatio = packetsReceived > 0 ? packetsLost / (packetsLost + packetsReceived) : 0;

      if (rtt === undefined) return "unknown";
      if (rtt < 0.15 && lossRatio < 0.02) return "excellent";
      if (rtt < 0.4 && lossRatio < 0.08) return "good";
      return "poor";
    } catch {
      return "unknown";
    }
  }

  /** Tear down the connection and release every local track. */
  close() {
    this.stopStatsLoop();
    this.dataChannel?.close();
    this.pc.getSenders().forEach((sender) => sender.track?.stop());
    this.localStream?.getTracks().forEach((track) => track.stop());
    this.screenTrack?.stop();
    this.pc.close();
  }

  get connectionRole() {
    return this.role;
  }
}
