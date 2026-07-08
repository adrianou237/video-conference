import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DeviceSelect } from "@/components/DeviceSelect";
import type { MediaDeviceOption } from "@/types";

export function SettingsDialog({
  open,
  onOpenChange,
  cameras,
  microphones,
  speakers,
  cameraId,
  microphoneId,
  speakerId,
  onCameraChange,
  onMicrophoneChange,
  onSpeakerChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cameras: MediaDeviceOption[];
  microphones: MediaDeviceOption[];
  speakers: MediaDeviceOption[];
  cameraId: string | null;
  microphoneId: string | null;
  speakerId: string | null;
  onCameraChange: (id: string) => void;
  onMicrophoneChange: (id: string) => void;
  onSpeakerChange: (id: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Device settings</DialogTitle>
          <DialogDescription>Choose which camera, microphone and speaker Aurora Meet uses.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <DeviceSelect kind="camera" label="Camera" options={cameras} value={cameraId} onChange={onCameraChange} />
          <DeviceSelect
            kind="microphone"
            label="Microphone"
            options={microphones}
            value={microphoneId}
            onChange={onMicrophoneChange}
          />
          <DeviceSelect kind="speaker" label="Speaker" options={speakers} value={speakerId} onChange={onSpeakerChange} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
