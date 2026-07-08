import type { MediaDeviceOption } from "@/types";

/**
 * Thin wrapper around the MediaDevices API. Keeps all getUserMedia /
 * getDisplayMedia / enumerateDevices calls (and their error handling) in
 * one place so components and hooks stay declarative.
 */
class MediaService {
  /** Ask for camera + microphone permission and return the live stream. */
  async getUserMedia(constraints: {
    cameraId?: string | null;
    microphoneId?: string | null;
  }): Promise<MediaStream> {
    const video: MediaTrackConstraints | boolean = constraints.cameraId
      ? { deviceId: { exact: constraints.cameraId }, width: { ideal: 1280 }, height: { ideal: 720 } }
      : { width: { ideal: 1280 }, height: { ideal: 720 } };

    const audio: MediaTrackConstraints | boolean = constraints.microphoneId
      ? {
          deviceId: { exact: constraints.microphoneId },
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      : { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

    try {
      return await navigator.mediaDevices.getUserMedia({ video, audio });
    } catch (err) {
      throw this.explainError(err);
    }
  }

  /** Capture the screen / a window / a tab for screen sharing. */
  async getDisplayMedia(): Promise<MediaStream> {
    try {
      return await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 60 } },
        audio: false,
      });
    } catch (err) {
      throw this.explainError(err);
    }
  }

  /** List available cameras, microphones and speakers (labels require prior permission). */
  async listDevices(): Promise<{
    cameras: MediaDeviceOption[];
    microphones: MediaDeviceOption[];
    speakers: MediaDeviceOption[];
  }> {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const toOption = (d: MediaDeviceInfo, index: number, prefix: string): MediaDeviceOption => ({
      deviceId: d.deviceId,
      label: d.label || `${prefix} ${index + 1}`,
      kind: d.kind,
    });

    const cameras = devices
      .filter((d) => d.kind === "videoinput")
      .map((d, i) => toOption(d, i, "Camera"));
    const microphones = devices
      .filter((d) => d.kind === "audioinput")
      .map((d, i) => toOption(d, i, "Microphone"));
    const speakers = devices
      .filter((d) => d.kind === "audiooutput")
      .map((d, i) => toOption(d, i, "Speaker"));

    return { cameras, microphones, speakers };
  }

  /** Stop every track on a stream and release the underlying hardware. */
  stopStream(stream: MediaStream | null | undefined) {
    stream?.getTracks().forEach((track) => track.stop());
  }

  /** Turn raw DOMExceptions into friendly, actionable copy for the UI. */
  private explainError(err: unknown): Error {
    if (err instanceof DOMException) {
      switch (err.name) {
        case "NotAllowedError":
          return new Error(
            "Permission denied. Allow camera/microphone access in Windows privacy settings and try again."
          );
        case "NotFoundError":
          return new Error("No camera or microphone was found on this device.");
        case "NotReadableError":
          return new Error("The camera or microphone is already in use by another application.");
        default:
          return new Error(`Could not access media devices (${err.name}).`);
      }
    }
    return err instanceof Error ? err : new Error("Unknown media error.");
  }
}

export const mediaService = new MediaService();
