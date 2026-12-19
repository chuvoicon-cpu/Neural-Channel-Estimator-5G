import { useState } from "react";
import {
  AlertCircle,
  BookOpenText,
  ChevronDown,
  ChevronUp,
  Code2,
  Compass,
  HelpCircle,
  Layers,
  ListChecks,
} from "lucide-react";
import { getDeepGuide } from "../data/deepGuides";
import { KaTeXFormula } from "./KaTeXFormula";

export function DeepLessonGuide({
  chapterId,
  chapterNum,
}: {
  chapterId: string;
  chapterNum: string;
}) {
  const [open, setOpen] = useState(true);
  const guide = getDeepGuide(chapterId);
  if (!guide) return null;

  return (
    <section
      aria-label={`Bài giảng chi tiết chương ${chapterNum}`}
      className="scroll-mt-20 rounded-2xl border border-sky-200/80 dark:border-sky-900/70 bg-white dark:bg-slate-900/85 shadow-[0_1px_4px_rgba(15,23,42,0.05)] overflow-hidden"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 px-5 py-4 bg-gradient-to-r from-sky-50/90 via-white to-emerald-50/50 dark:from-sky-950/35 dark:via-slate-900 dark:to-emerald-950/20 border-b border-slate-200/80 dark:border-slate-800">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0f4c81] dark:text-sky-300">
            <BookOpenText className="h-3.5 w-3.5 shrink-0" />
            <span>Bài giảng Chi tiết · Chương {chapterNum}</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900 dark:text-slate-50">
            {guide.headline}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-400 transition"
        >
          {open ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Thu gọn bài giảng
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Mở bài giảng chi tiết
            </>
          )}
        </button>
      </div>

      {open && (
        <div className="p-5 sm:p-6 space-y-6 text-sm">
          {/* 1. Problem & Consequence */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0f4c81] dark:text-sky-300">
                <Compass className="h-3.5 w-3.5" />
                1. Chúng ta đang giải quyết vấn đề gì?
              </div>
              <p className="text-[13.5px] sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {guide.problem}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/65 bg-amber-50/45 dark:bg-amber-950/20 p-4 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                <AlertCircle className="h-3.5 w-3.5" />
                Điều gì xảy ra nếu bỏ qua bước này?
              </div>
              <p className="text-[13.5px] sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {guide.withoutIt}
              </p>
            </div>
          </div>

          {/* 2. 4-step Mechanism */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0f4c81] dark:text-sky-300">
              <Layers className="h-3.5 w-3.5" />
              2. Cơ chế hoạt động 4 bước (Đầu vào → Phép biến đổi → Đầu ra)
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {guide.mechanism.map((m, idx) => (
                <div
                  key={m.title}
                  className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/65 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="shrink-0 inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 font-mono text-[11px] font-bold">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {m.title}
                      </span>
                    </div>
                  </div>
                  <p className="text-[13px] sm:text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-300">
                    {m.detail}
                  </p>
                  <div className="inline-block rounded-md border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-[#0f4c81] dark:text-sky-300">
                    {m.ioTag}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Full Worked Calculation */}
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                3. Ví dụ Tính tay Đầy đủ Từng Bước
              </div>
              <p className="text-[13px] sm:text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                {guide.workedScenario}
              </p>
            </div>
            <div className="space-y-3">
              {guide.workedSteps.map((step, idx) => (
                <KaTeXFormula
                  key={step.label}
                  block
                  variant={idx === guide.workedSteps.length - 1 ? "highlight" : "default"}
                  label={step.label}
                  latex={step.latex}
                  caption={step.meaning}
                />
              ))}
            </div>
          </div>

          {/* 4. Explore Tasks & Deep FAQs */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/55 p-4 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0f4c81] dark:text-sky-300">
                <ListChecks className="h-3.5 w-3.5" />
                4A. Tự kiểm chứng trên mô phỏng bên dưới
              </div>
              <ol className="space-y-2.5 text-[13px] sm:text-[13.5px]">
                {guide.exploreTasks.map((task, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-relaxed text-slate-700 dark:text-slate-200">
                    <span className="shrink-0 inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-100 dark:bg-sky-900/60 text-[#0f4c81] dark:text-sky-300 font-mono text-[10px] font-bold mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{task}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/55 p-4 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0f4c81] dark:text-sky-300">
                <HelpCircle className="h-3.5 w-3.5" />
                4B. Giải đáp thắc mắc sâu ("Tại sao?")
              </div>
              <div className="space-y-2">
                {guide.faqs.map((faq, idx) => (
                  <details
                    key={faq.q}
                    open={idx === 0}
                    className="group rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 px-3.5 py-2.5"
                  >
                    <summary className="cursor-pointer list-none font-semibold text-[13px] text-slate-900 dark:text-slate-100 flex items-start justify-between gap-2">
                      <span>{faq.q}</span>
                      <span className="shrink-0 text-slate-400 group-open:rotate-180 transition-transform text-[10px] mt-1">
                        ▼
                      </span>
                    </summary>
                    <p className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>

          {/* 5. Repo Bridge */}
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 px-4 py-3 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
            <Code2 className="h-4 w-4 shrink-0 text-[#0f4c81] dark:text-sky-400 mt-0.5" />
            <div>
              <strong className="text-slate-900 dark:text-slate-100">Liên kết mã nguồn &amp; Bước tiếp theo: </strong>
              {guide.repoBridge}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
