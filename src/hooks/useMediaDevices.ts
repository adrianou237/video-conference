import { useCallback, useEffect, useRef, useState } from "react";
import { mediaService } from "@/services/mediaService";
import type { DevicePreferences, MediaDeviceOption } from "@/types";

interface UseMediaDevicesResult {
  stream: MediaStream | null;
  cameras: MediaDeviceOption[];
  microphones: MediaDeviceOption[];
  speakers: MediaDeviceOption[];
  preferences: DevicePreferences;
  setCameraId: (id: string) => void;
  setMicrophoneId: (id: string) => void;
  setSpeakerId: (id: string) => void;
  isLoading: boolean;
  error: string | null;
  micLevel: number; // 0-1, live microphone amplitude for a level meter
  refreshDevices: () => Promise<void>;
}

/**
 * Owns the local preview stream (camera + mic) before and during a call,
 * plus the list of available devices for the settings picker. Recreates
 * the stream whenever the selected camera/microphone changes.
 */
export function useMediaDevices(): UseMediaDevicesResult {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceOption[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceOption[]>([]);
  const [speakers, setSpeakers] = useState<MediaDeviceOption[]>([]);
  const [preferences, setPreferences] = useState<DevicePreferences>({
    cameraId: null,
    microphoneId: null,
    speakerId: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const refreshDevices = useCallback(async () => {
    const { cameras, microphones, speakers } = await mediaService.listDevices();
    setCameras(cameras);
    setMicrophones(microphones);
    setSpeakers(speakers);
  }, []);

  // (Re)acquire the stream whenever the chosen device changes.
  useEffect(() => {
    let cancelled = false;
    let activeStream: MediaStream | null = null;

    async function start() {
      setIsLoading(true);
      setError(null);
      try {
        const newStream = await mediaService.getUserMedia({
          cameraId: preferences.cameraId,
          microphoneId: preferences.microphoneId,
        });
        if (cancelled) {
          mediaService.stopStream(newStream);
          return;
        }
        activeStream = newStream;
        setStream(newStream);
        await refreshDevices(); // labels are only populated after permission is granted
        attachLevelMeter(newStream);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not access media devices.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    start();

    return () => {
      cancelled = true;
      mediaService.stopStream(activeStream);
      teardownLevelMeter();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferences.cameraId, preferences.microphoneId]);

  useEffect(() => {
    navigator.mediaDevices.addEventListener("devicechange", refreshDevices);
    return () => navigator.mediaDevices.removeEventListener("devicechange", refreshDevices);
  }, [refreshDevices]);

  function attachLevelMeter(mediaStream: MediaStream) {
    teardownLevelMeter();
    const audioTrack = mediaStream.getAudioTracks()[0];
    if (!audioTrack) return;

    const audioCtx = new AudioContext();
    audioCtxRef.current = audioCtx;
    const source = audioCtx.createMediaStreamSource(new MediaStream([audioTrack]));
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sumSquares = 0;
      for (const value of data) {
        const normalized = (value - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / data.length);
      setMicLevel(Math.min(1, rms * 4));
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }

  function teardownLevelMeter() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    audioCtxRef.current?.close().catch(() => void 0);
    audioCtxRef.current = null;
    setMicLevel(0);
  }

  return {
    stream,
    cameras,
    microphones,
    speakers,
    preferences,
    setCameraId: (id) => setPreferences((p) => ({ ...p, cameraId: id })),
    setMicrophoneId: (id) => setPreferences((p) => ({ ...p, microphoneId: id })),
    setSpeakerId: (id) => setPreferences((p) => ({ ...p, speakerId: id })),
    isLoading,
    error,
    micLevel,
    refreshDevices,
  };
}
