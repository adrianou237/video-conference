const BAR_COUNT = 12;

export function MicLevelMeter({ level }: { level: number }) {
  return (
    <div className="flex h-6 items-end gap-[3px]" aria-hidden>
      {Array.from({ length: BAR_COUNT }).map((_, i) => {
        const threshold = (i + 1) / BAR_COUNT;
        const active = level >= threshold * 0.9;
        return (
          <span
            key={i}
            className="w-1 rounded-full transition-all duration-100"
            style={{
              height: `${20 + i * 4}%`,
              backgroundColor: active
                ? i > BAR_COUNT - 3
                  ? "#FB7185"
                  : i > BAR_COUNT - 6
                  ? "#FBBF24"
                  : "#22D3EE"
                : "rgba(255,255,255,0.08)",
            }}
          />
        );
      })}
    </div>
  );
}
