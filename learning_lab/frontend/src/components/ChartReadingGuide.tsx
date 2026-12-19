import { useState } from "react";
import { ChevronDown, ChevronUp, Eye, Sparkles, Target } from "lucide-react";

export interface ChartGuide {
  howToRead: string;
  whatToLookFor: string;
  takeaway: string;
  scientificAudit?: {
    metric: string;
    xAxis: string;
    yAxis: string;
    betterDirection: string;
    source: string;
    canConclude: string;
    cannotConclude: string;
    biasRisk: string;
  };
}

export function ChartReadingGuide({ guide, defaultOpen = true }: { guide: ChartGuide; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [auditOpen, setAuditOpen] = useState(false);

  return (
    <div className="@container mt-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/55 text-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/50 rounded-xl transition-colors"
      >
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
          <Eye className="h-3.5 w-3.5 text-[#0f4c81] dark:text-sky-400 shrink-0" />
          <span>Cách đọc đồ thị</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
          {open ? (
            <>
              <span>Thu gọn</span>
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <span>Mở hướng dẫn</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </span>
      </button>

      {open && (
        <div className="px-3.5 pb-3 pt-1 border-t border-slate-200/70 dark:border-slate-800/70 space-y-2.5">
          <div className="grid gap-2.5 grid-cols-1 @2xl:grid-cols-3">
            <div className="rounded-lg bg-white/85 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800/60 p-2.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">
                <Eye className="h-3 w-3 shrink-0" />
                <span>Trục và ký hiệu</span>
              </div>
              <p className="text-[12px] leading-relaxed text-slate-700 dark:text-slate-300">{guide.howToRead}</p>
            </div>

            <div className="rounded-lg bg-white/85 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800/60 p-2.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                <Target className="h-3 w-3 shrink-0" />
                <span>Thử quan sát</span>
              </div>
              <p className="text-[12px] leading-relaxed text-slate-700 dark:text-slate-300">{guide.whatToLookFor}</p>
            </div>

            <div className="rounded-lg bg-white/85 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800/60 p-2.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>Ý nghĩa</span>
              </div>
              <p className="text-[12px] leading-relaxed text-slate-700 dark:text-slate-300">{guide.takeaway}</p>
            </div>
          </div>

          {guide.scientificAudit && (
            <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white/75 dark:bg-slate-950/50 p-2.5">
              <button
                type="button"
                onClick={() => setAuditOpen((v) => !v)}
                className="text-[11px] font-semibold text-[#0f4c81] dark:text-sky-300 hover:underline"
              >
                {auditOpen ? "Ẩn bảng 8 câu kiểm chứng biểu đồ ▲" : "Mở bảng 8 câu kiểm chứng khoa học biểu đồ ▼"}
              </button>
              {auditOpen && (
                <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4 pt-2 text-[11px] text-slate-700 dark:text-slate-300">
                  <div><strong>1. Đại lượng đo:</strong> {guide.scientificAudit.metric}</div>
                  <div><strong>2. Trục X:</strong> {guide.scientificAudit.xAxis}</div>
                  <div><strong>3. Trục Y:</strong> {guide.scientificAudit.yAxis}</div>
                  <div><strong>4. Hướng tốt:</strong> {guide.scientificAudit.betterDirection}</div>
                  <div><strong>5. Nguồn:</strong> {guide.scientificAudit.source}</div>
                  <div><strong>6. Kết luận được:</strong> {guide.scientificAudit.canConclude}</div>
                  <div><strong>7. Chưa kết luận được:</strong> {guide.scientificAudit.cannotConclude}</div>
                  <div><strong>8. Yếu tố lệch:</strong> {guide.scientificAudit.biasRisk}</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
