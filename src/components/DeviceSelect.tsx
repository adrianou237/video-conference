import { Camera, Mic, Volume2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { MediaDeviceOption } from "@/types";

const ICONS = { camera: Camera, microphone: Mic, speaker: Volume2 } as const;

export function DeviceSelect({
  kind,
  label,
  options,
  value,
  onChange,
}: {
  kind: keyof typeof ICONS;
  label: string;
  options: MediaDeviceOption[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const Icon = ICONS[kind];

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs font-medium text-mist/70">
        <Icon className="h-3.5 w-3.5" /> {label}
      </label>
      <Select value={value ?? undefined} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue placeholder={`Select ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent>
          {options.length === 0 && (
            <SelectItem value="none" disabled>
              No devices found
            </SelectItem>
          )}
          {options.map((option) => (
            <SelectItem key={option.deviceId} value={option.deviceId}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
