import { useEffect } from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";

export function PlaybackControls({
  step,
  total,
  playing,
  speedMs,
  onStep,
  onTogglePlay,
  onSpeedChange,
  stepLabel,
}: {
  step: number;
  total: number;
  playing: boolean;
  speedMs: number;
  onStep: (next: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (ms: number) => void;
  stepLabel?: string;
}) {
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      onStep((step + 1) % total);
    }, speedMs);
    return () => window.clearInterval(id);
  }, [playing, step, total, speedMs, onStep]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => { if (playing) onTogglePlay(); onStep(0); }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 hover:border-sky-400"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Từ đầu
        </button>
        <button
          type="button"
          disabled={step <= 0}
          onClick={() => { if (playing) onTogglePlay(); onStep(Math.max(0, step - 1)); }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 disabled:opacity-40 hover:border-sky-400"
        >
          <SkipBack className="h-3.5 w-3.5" /> Trước
        </button>
        <button
          type="button"
          onClick={onTogglePlay}
          className="inline-flex items-center gap-1 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 px-3 py-1 font-semibold"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {playing ? "Tạm dừng" : "Tự chạy"}
        </button>
        <button
          type="button"
          disabled={step >= total - 1}
          onClick={() => { if (playing) onTogglePlay(); onStep(Math.min(total - 1, step + 1)); }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 disabled:opacity-40 hover:border-sky-400"
        >
          Tiếp <SkipForward className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        {stepLabel && <span className="font-mono font-semibold text-[#0f4c81] dark:text-sky-300">{stepLabel}</span>}
        <span className="font-mono text-slate-500">{step + 1} / {total}</span>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5 font-mono text-[11px]">
          {[
            { label: "0.5x", ms: 2400 },
            { label: "1x", ms: 1300 },
            { label: "2x", ms: 650 },
          ].map((sp) => (
            <button
              key={sp.label}
              type="button"
              onClick={() => onSpeedChange(sp.ms)}
              className={`rounded px-1.5 py-0.5 ${
                speedMs === sp.ms ? "bg-[#0f4c81] text-white dark:bg-sky-500 dark:text-slate-950 font-bold" : "text-slate-500"
              }`}
            >
              {sp.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
