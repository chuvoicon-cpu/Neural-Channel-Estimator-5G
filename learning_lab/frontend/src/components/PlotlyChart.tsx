import { useEffect, useRef, useState } from "react";
import { Maximize2, X } from "lucide-react";
import { ChartReadingGuide, type ChartGuide } from "./ChartReadingGuide";

export function PlotlyChart({
  data,
  layout = {},
  dark = false,
  height = 330,
  title,
  guide,
}: {
  data: any[];
  layout?: Record<string, any>;
  dark?: boolean;
  height?: number;
  title?: string;
  guide: ChartGuide;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    let mounted = true;
    let ro: ResizeObserver | null = null;
    import("plotly.js-dist-min").then((mod) => {
      const Plotly = mod.default || mod;
      if (!mounted || !ref.current) return;
      const rawTitle = title ?? layout.title;
      const normTitle =
        typeof rawTitle === "string"
          ? { text: rawTitle, x: 0.01, xanchor: "left", y: 0.97, font: { size: 13 } }
          : rawTitle;
      Plotly.react(
        ref.current,
        data,
        {
          paper_bgcolor: "rgba(0,0,0,0)",
          plot_bgcolor: dark ? "rgba(15,23,42,0.45)" : "rgba(248,250,252,0.85)",
          font: { family: "system-ui, sans-serif", color: dark ? "#cbd5e1" : "#1e293b", size: 12 },
          ...layout,
          margin: { t: 46, r: 24, b: 46, l: 54, ...(layout.margin ?? {}) },
          xaxis: {
            gridcolor: dark ? "rgba(148,163,184,0.14)" : "rgba(148,163,184,0.28)",
            ...(layout.xaxis ?? {}),
          },
          yaxis: {
            gridcolor: dark ? "rgba(148,163,184,0.14)" : "rgba(148,163,184,0.28)",
            ...(layout.yaxis ?? {}),
          },
          title: normTitle,
        },
        { responsive: true, displayModeBar: false, displaylogo: false }
      );
      ro = new ResizeObserver(() => {
        if (ref.current) Plotly.Plots.resize(ref.current);
      });
      ro.observe(ref.current);
    });
    return () => {
      mounted = false;
      ro?.disconnect();
    };
  }, [data, layout, dark, title, full]);

  const el = (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => setFull((v) => !v)}
        title={full ? "Thu nhỏ biểu đồ" : "Phóng to biểu đồ"}
        className="absolute right-2 top-2 z-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-1 text-slate-600 dark:text-slate-300"
      >
        {full ? <X className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
      </button>
      <div ref={ref} style={{ width: "100%", height: full ? "75vh" : `${height}px` }} />
      <ChartReadingGuide guide={guide} />
    </div>
  );

  if (full) {
    return (
      <div className="fixed inset-0 z-50 bg-white dark:bg-slate-950 p-6 flex flex-col overflow-auto">
        {el}
      </div>
    );
  }
  return el;
}
