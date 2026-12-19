import { useState, type ReactNode } from "react";
import { ArrowDown, Code2, Info, MessageSquareQuote, ShieldAlert, Sparkles, X } from "lucide-react";
import type { DataSourceTag, LearningDepth } from "../types";
import { fetchCode } from "../api";
import { DEFAULT_PROVENANCE_CATALOG } from "../data/curriculum";

const SOURCE_STYLE_MAP: Record<string, { label: string; symbol: string; cls: string }> = {
  REAL_ONNX_INFERENCE: {
    label: "ONNX Thực tế",
    symbol: "●",
    cls: "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  SIONNA_FIXTURE: {
    label: "Fixture Sionna",
    symbol: "◆",
    cls: "bg-teal-50 text-teal-800 border-teal-300 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800",
  },
  HISTORICAL_BENCHMARK: {
    label: "Benchmark Lịch sử",
    symbol: "▣",
    cls: "bg-indigo-50 text-indigo-800 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
  },
  LIVE_PHY_SIMULATION: {
    label: "Mô phỏng Vật lý Trực tiếp",
    symbol: "▲",
    cls: "bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
  },
  EDUCATIONAL_SIMULATION: {
    label: "Mô phỏng Sư phạm",
    symbol: "◇",
    cls: "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
  ILLUSTRATIVE_EXAMPLE: {
    label: "Ví dụ Minh họa",
    symbol: "○",
    cls: "bg-orange-50 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800",
  },
  THEORETICAL_CALCULATION: {
    label: "Công thức Lý thuyết",
    symbol: "∑",
    cls: "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
  },
};

function normalizeTag(source: DataSourceTag): string {
  if (source === "real_experiment") return "HISTORICAL_BENCHMARK";
  if (source === "toy_demo") return "EDUCATIONAL_SIMULATION";
  if (source === "live_simulation") return "LIVE_PHY_SIMULATION";
  return source;
}

export function SourceBadge({
  source,
  detailOverride,
}: {
  source: DataSourceTag;
  detailOverride?: string;
}) {
  const [open, setOpen] = useState(false);
  const key = normalizeTag(source);
  const cfg = SOURCE_STYLE_MAP[key] ?? SOURCE_STYLE_MAP.THEORETICAL_CALCULATION;
  const prov = DEFAULT_PROVENANCE_CATALOG[key] ?? DEFAULT_PROVENANCE_CATALOG.THEORETICAL_CALCULATION;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Bấm để xem nguồn gốc dữ liệu, công thức, giới hạn & khả năng tái lập"
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold hover:opacity-90 transition ${cfg.cls}`}
      >
        <span aria-hidden="true">{cfg.symbol}</span>
        <span>{cfg.label}</span>
        <Info className="h-3 w-3 opacity-75" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Nguồn dữ liệu: ${cfg.label}`}
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-3 text-[13px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="font-mono text-[10px] text-slate-500 uppercase">Phân loại nguồn dữ liệu</div>
                <div className="text-base font-bold text-[#0f4c81] dark:text-sky-300 mt-0.5">
                  {cfg.symbol} {cfg.label} ({key})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng"
                className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 leading-relaxed text-slate-700 dark:text-slate-300">
              <div><strong>Nguồn gốc:</strong> {detailOverride ?? prov.origin}</div>
              <div><strong>Mô hình áp dụng:</strong> <span className="font-mono text-xs">{prov.model}</span></div>
              <div><strong>Công thức:</strong> <span className="font-mono text-xs">{prov.formula}</span></div>
              <div><strong>File liên quan:</strong> <span className="font-mono text-xs text-[#0f4c81] dark:text-sky-300">{prov.files.join(", ")}</span></div>
              <div>
                <strong>Khả năng tái lập trong Lab:</strong>{" "}
                {prov.reproducible
                  ? "Chạy lại được trực tiếp ngay trên máy qua API / NumPy / ONNX Runtime."
                  : "Số liệu lịch sử đo trên Sionna + PyTorch trước khi export; cần cài PyTorch + Sionna để chạy lại."}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function SectionCard({
  id,
  title,
  subtitle,
  source,
  provenanceNote,
  actions,
  children,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  source?: DataSourceTag;
  provenanceNote?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-20 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-[0_1px_3px_rgba(15,23,42,0.05)] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg sm:text-[21px] font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {title}
            </h2>
            {source && <SourceBadge source={source} detailOverride={provenanceNote} />}
          </div>
          {subtitle && (
            <p className="mt-1.5 text-[13.5px] sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-5xl">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
}

export function KpiTile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "neutral" | "good" | "bad" | "warn" | "accent";
}) {
  const toneCls = {
    neutral: "text-slate-900 dark:text-slate-100 border-l-slate-300 dark:border-l-slate-600",
    good: "text-emerald-700 dark:text-emerald-400 border-l-emerald-500",
    bad: "text-rose-700 dark:text-rose-400 border-l-rose-500",
    warn: "text-amber-700 dark:text-amber-400 border-l-amber-500",
    accent: "text-[#0f4c81] dark:text-sky-400 border-l-[#0f4c81] dark:border-l-sky-400",
  }[tone];

  return (
    <div
      className={`min-w-0 rounded-xl border border-slate-200/85 dark:border-slate-800 border-l-4 bg-white dark:bg-slate-900/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] px-4 py-3.5 ${toneCls}`}
    >
      <div className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-lg sm:text-[21px] font-bold font-mono tabular-nums break-words leading-tight">
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-snug">{hint}</div>}
    </div>
  );
}

export function ChapterHeader({
  objective,
  dataSourceNote,
  source = "HISTORICAL_BENCHMARK",
  firstSectionId,
  prerequisites,
  depth,
  onDepthChange,
}: {
  objective: string;
  dataSourceNote: string;
  source?: DataSourceTag;
  firstSectionId: string;
  prerequisites?: string[];
  depth?: LearningDepth;
  onDepthChange?: (d: LearningDepth) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/75 shadow-[0_1px_2px_rgba(15,23,42,0.04)] px-5 py-4 space-y-2.5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 flex-1 min-w-[240px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0f4c81] dark:text-sky-400">
              <Sparkles className="h-3.5 w-3.5" />
              Mục tiêu học tập
            </span>
            <SourceBadge source={source} detailOverride={dataSourceNote} />
            {prerequisites && prerequisites.length > 0 && (
              <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                Tiên quyết: {prerequisites.join(", ").toUpperCase()}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed max-w-4xl">
            {objective}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <strong className="text-slate-800 dark:text-slate-200">Nguồn dữ liệu:</strong> {dataSourceNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {depth && onDepthChange && (
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-xs">
              {[
                { id: "basic" as const, label: "Cơ bản" },
                { id: "technical" as const, label: "Kỹ thuật" },
                { id: "research" as const, label: "Nghiên cứu" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onDepthChange(opt.id)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    depth === opt.id
                      ? "bg-[#0f4c81] text-white dark:bg-sky-500 dark:text-slate-950 shadow-xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => document.getElementById(firstSectionId)?.scrollIntoView({ behavior: "smooth" })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c81] hover:bg-[#0c3d68] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-semibold shrink-0 transition"
          >
            Bắt đầu học
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function CodeAccordion({ path, start = 1, end = 80, label }: { path: string; start?: number; end?: number; label?: string }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState<string | null>(null);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && code === null) {
      fetchCode(path, start, end)
        .then((r) => setCode(r.content))
        .catch(() => setCode("# Không đọc được file mã nguồn hoặc đường dẫn bị giới hạn."));
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/50 text-xs">
      <button
        type="button"
        onClick={toggle}
        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/50 rounded-xl transition"
      >
        <span className="inline-flex items-center gap-2">
          <Code2 className="h-4 w-4 text-[#0f4c81] dark:text-sky-400" />
          <span>{label ?? `Xem mã nguồn thực tế (${path}:L${start}–L${end})`}</span>
        </span>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {open ? "Thu gọn" : "Mở code (Chế độ nâng cao)"}
        </span>
      </button>
      {open && (
        <pre className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 font-mono text-[12px] leading-relaxed overflow-x-auto rounded-b-xl">
          {code ?? "Đang tải mã nguồn..."}
        </pre>
      )}
    </div>
  );
}

export function DepthNotice({
  depth,
  basicText,
  technicalText,
  researchText,
}: {
  depth: LearningDepth;
  basicText: string;
  technicalText?: string;
  researchText?: string;
}) {
  if (depth === "basic") {
    return (
      <div className="rounded-xl border border-sky-200/85 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/25 px-4 py-3 text-[13.5px] leading-relaxed text-slate-800 dark:text-slate-200">
        <strong className="text-[#0f4c81] dark:text-sky-300">Chế độ Cơ bản:</strong> {basicText}
      </div>
    );
  }
  if (depth === "technical" && technicalText) {
    return (
      <div className="rounded-xl border border-indigo-200/85 dark:border-indigo-900/60 bg-indigo-50/65 dark:bg-indigo-950/25 px-4 py-3 text-[13.5px] leading-relaxed text-slate-800 dark:text-slate-200">
        <strong className="text-indigo-800 dark:text-indigo-300">Góc nhìn Kỹ thuật:</strong> {technicalText}
      </div>
    );
  }
  if (depth === "research" && researchText) {
    return (
      <div className="rounded-xl border border-amber-200/85 dark:border-amber-900/60 bg-amber-50/65 dark:bg-amber-950/25 px-4 py-3 text-[13.5px] leading-relaxed text-slate-800 dark:text-slate-200 flex gap-2.5">
        <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-1" />
        <span><strong className="text-amber-900 dark:text-amber-300">Góc nhìn Nghiên cứu:</strong> {researchText}</span>
      </div>
    );
  }
  return null;
}

export function ChapterSummaryCard({
  takeaways,
  teachBack,
  codeRefs,
  nextStep,
}: {
  takeaways: string[];
  teachBack: string;
  codeRefs: { path: string; role: string }[];
  nextStep?: string;
}) {
  return (
    <div className="rounded-2xl border border-emerald-200/85 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-emerald-950/20 p-5 sm:p-6 space-y-4 text-[13.5px]">
      <div className="text-base font-bold text-emerald-900 dark:text-emerald-300">
        Tóm tắt cuối chương &amp; Cách giảng lại cho người khác
      </div>
      <ul className="list-disc pl-5 space-y-1.5 text-slate-800 dark:text-slate-200 leading-relaxed">
        {takeaways.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
      <div className="rounded-xl bg-sky-50/85 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-900/60 p-4 space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0f4c81] dark:text-sky-300">
          <MessageSquareQuote className="h-4 w-4 shrink-0" />
          <span>Kịch bản giảng lại cho người khác (30–45 giây)</span>
        </div>
        <p className="text-slate-800 dark:text-slate-200 leading-relaxed italic">“{teachBack}”</p>
      </div>
      <div className="rounded-xl bg-white/85 dark:bg-slate-950/65 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
          <Code2 className="h-4 w-4 text-slate-500 shrink-0" />
          <span>Bản đồ đối chiếu Source Code thực tế</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {codeRefs.map((ref) => (
            <div key={ref.path} className="rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/55 px-3 py-2">
              <div className="font-mono text-xs font-semibold text-[#0f4c81] dark:text-sky-300 break-all">{ref.path}</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">{ref.role}</div>
            </div>
          ))}
        </div>
      </div>
      {nextStep && (
        <div className="rounded-xl bg-white/80 dark:bg-slate-950/55 border border-slate-200/70 dark:border-slate-800 px-4 py-2.5 text-[13px] text-slate-700 dark:text-slate-300">
          <strong className="text-[#0f4c81] dark:text-sky-400">Bước tiếp theo:</strong> {nextStep}
        </div>
      )}
    </div>
  );
}
