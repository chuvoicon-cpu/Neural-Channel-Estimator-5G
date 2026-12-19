import { CHAPTERS } from "../data/curriculum";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, BookOpen, Code2, Lightbulb, Search, Sparkles } from "lucide-react";
import { GLOSSARY_CATEGORIES, GLOSSARY_ENTRIES, type GlossaryCategory } from "../data/glossary";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { KpiTile, SectionCard } from "../components/SharedUI";

const CATEGORY_LABEL_MAP: Record<GlossaryCategory, string> = {
  radio_5g: "Vật lý 5G NR & OFDM",
  channel_complex: "Kênh truyền & Số phức",
  classical_est: "Ước lượng Cổ điển",
  neural_arch: "Mạng Neural",
  eval_mimo_cpu: "BLER, MIMO & CPU",
  serving_oran: "ONNX, API & O-RAN",
};

export function Ch09Glossary({ onNavigate }: { onNavigate: (ch: string) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GlossaryCategory | "all">("all");
  const [compact, setCompact] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (category !== "all" && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.viTitle.toLowerCase().includes(q) ||
        entry.plain.toLowerCase().includes(q) ||
        entry.analogy.toLowerCase().includes(q) ||
        entry.inThisRepo.toLowerCase().includes(q) ||
        entry.commonMistake.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const withFormulaCount = useMemo(
    () => GLOSSARY_ENTRIES.filter((e) => Boolean(e.formulaLatex)).length,
    []
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          label="Tổng thuật ngữ chuyên ngành"
          value={`${GLOSSARY_ENTRIES.length} mục`}
          hint="Tra cứu theo tên hoặc theo chủ đề"
          tone="accent"
        />
        <KpiTile
          label="Số nhóm chủ đề"
          value="6 nhóm"
          hint="Từ vật lý sóng 5G đến ONNX & O-RAN"
        />
        <KpiTile
          label="Thuật ngữ kèm công thức KaTeX"
          value={`${withFormulaCount} mục`}
          hint="Kèm ví dụ đời thường & lỗi hay nhầm"
          tone="good"
        />
        <KpiTile
          label="Độ sâu mỗi mục"
          value="14 trường"
          hint="Lời thường → Ví dụ → Toán → Repo → Cạm bẫy → Chương"
        />
      </div>

      <SectionCard
        title="Sơ đồ Tri thức Tương tác (Knowledge Graph)"
        subtitle="Bấm vào bất kỳ ô kiến thức nào để mở thẳng bài học tương ứng — mạch học đi từ trái sang phải theo đúng thứ tự phụ thuộc."
        source="THEORETICAL_CALCULATION"
      >
        <div className="space-y-4">
          {/* High-level flow ribbon */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3 text-xs font-medium">
            {[
              { id: "ch00a", label: "Sóng" },
              { id: "ch00b", label: "Số phức I/Q" },
              { id: "ch02a", label: "QPSK" },
              { id: "ch02b", label: "OFDM" },
              { id: "ch02", label: "DM-RS" },
              { id: "ch03", label: "LS & Δh" },
              { id: "ch04", label: "CNN / Trans." },
              { id: "ch05", label: "MSE & SNR" },
              { id: "ch06", label: "BLER & MIMO" },
              { id: "ch07", label: "ONNX & O-RAN" },
            ].map((node, i, arr) => (
              <div key={node.id} className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate(node.id)}
                  className="rounded-lg border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[#0f4c81] dark:text-sky-300 font-semibold hover:bg-[#0f4c81] hover:text-white dark:hover:bg-sky-500 dark:hover:text-slate-950 transition"
                >
                  {node.label}
                </button>
                {i < arr.length - 1 && <span className="text-slate-400 font-mono" aria-hidden="true">→</span>}
              </div>
            ))}
          </div>

          {/* Prerequisite cards */}
          <div className="max-h-72 overflow-y-auto grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs pr-1">
            {CHAPTERS.filter((c) => c.prerequisites.length > 0).map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3 flex flex-col justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-1">
                  {CHAPTERS.filter((prev) => c.prerequisites.includes(prev.id)).map((prev) => (
                    <button
                      type="button"
                      key={prev.id}
                      onClick={() => onNavigate(prev.id)}
                      className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-700 dark:text-slate-300 hover:bg-sky-100 dark:hover:bg-sky-900 transition"
                    >
                      {prev.num}
                    </button>
                  ))}
                  <span className="text-slate-400 font-mono text-[11px]">→</span>
                  <button
                    type="button"
                    onClick={() => onNavigate(c.id)}
                    className="rounded-md bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 px-2 py-0.5 font-mono text-[10px] font-bold"
                  >
                    {c.num}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(c.id)}
                  className="text-left font-semibold text-slate-900 dark:text-slate-100 hover:text-[#0f4c81] dark:hover:text-sky-300 transition leading-snug"
                >
                  {c.title}
                </button>
              </div>
            ))}
          </div>
        </div>
      </SectionCard>
      <SectionCard
        title="Bách khoa Thuật ngữ 5G NR & Deep Learning"
        subtitle="Mỗi thuật ngữ được giải thích cho người hoàn toàn mới: không cần biết trước viễn thông hay lập trình vẫn hiểu rõ bản chất, phép toán, vị trí trong code và cạm bẫy khi đi phỏng vấn."
        source="THEORETICAL_CALCULATION"
      >
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm kiếm thuật ngữ (VD: OFDM, DM-RS, LS, Residual, Conv2d, BLER, MIMO, Rank, p99, ONNX, RIC...)"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-sky-500"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCompact((v) => !v)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium hover:border-sky-400 transition"
              >
                {compact ? "Mở đủ 6 lớp" : "Xem dạng thẻ gọn"}
              </button>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {filtered.length}/{GLOSSARY_ENTRIES.length}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GLOSSARY_CATEGORIES.map((cat) => {
              const count =
                cat.id === "all"
                  ? GLOSSARY_ENTRIES.length
                  : GLOSSARY_ENTRIES.filter((g) => g.category === cat.id).length;
              const isAct = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                    isAct
                      ? "bg-[#0f4c81] text-white border-[#0f4c81] dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500"
                      : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-400"
                  }`}
                >
                  {cat.label} <span className="font-mono opacity-80">({count})</span>
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
              Không tìm thấy thuật ngữ khớp với "{query}". Hãy thử từ khóa khác như OFDM, DM-RS, CNN, BLER, MIMO, ONNX...
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {filtered.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <span className="inline-block rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                          {CATEGORY_LABEL_MAP[entry.category]}
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-[#0f4c81] dark:text-sky-300 pt-0.5">
                          {entry.term}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{entry.viTitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(entry.chapter)}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-50 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0f4c81] dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900 transition shrink-0"
                      >
                        Học tại {entry.chapter.toUpperCase()}
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="text-xs leading-relaxed text-slate-800 dark:text-slate-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                        <Sparkles className="h-3.5 w-3.5 text-[#0f4c81] dark:text-sky-400" />
                        Giải thích đời thường
                      </div>
                      <p>{entry.plain}</p>
                    </div>

                    {!compact && (
                      <>
                        <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 p-3 text-xs leading-relaxed space-y-1">
                          <div className="inline-flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                            <Lightbulb className="h-3.5 w-3.5" />
                            Ví dụ so sánh thực tế
                          </div>
                          <p className="text-slate-700 dark:text-slate-300">{entry.analogy}</p>
                        </div>

                        <div className="text-xs space-y-2 leading-relaxed">
                          <p><strong>{entry.abbr}</strong> · {entry.technical}</p>
                          <p>Đơn vị · {entry.unit}</p>
                          <p>Ví dụ · {entry.numericExample}</p>
                          {entry.prerequisites.length > 0 && <p>Kiến thức cần có · {entry.prerequisites.join(", ")}</p>}
                          <p>Liên quan · {entry.related.join(", ")}</p>
                        </div>
                        {entry.formulaLatex && (
                          <KaTeXFormula label="Công thức chuẩn" latex={entry.formulaLatex} block />
                        )}

                        <div className="rounded-xl border border-sky-200/70 dark:border-sky-900/50 bg-sky-50/50 dark:bg-sky-950/20 p-3 text-xs leading-relaxed space-y-1">
                          <div className="inline-flex items-center gap-1.5 font-bold text-[#0f4c81] dark:text-sky-300">
                            <Code2 className="h-3.5 w-3.5" />
                            Áp dụng trong repository này
                          </div>
                          <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300">{entry.inThisRepo}</p>
                        </div>

                        <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-3 text-xs leading-relaxed space-y-1">
                          <div className="inline-flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Cạm bẫy / Lỗi người mới dễ nhầm
                          </div>
                          <p className="text-slate-700 dark:text-slate-300">{entry.commonMistake}</p>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </SectionCard>

      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <BookOpen className="h-4 w-4 text-[#0f4c81] dark:text-sky-400 shrink-0" />
          <span>Mẹo học nhanh: ở bất kỳ chương nào, bạn có thể nhấn <kbd className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px]">Ctrl+K</kbd> để tra cứu ngay {GLOSSARY_ENTRIES.length} thuật ngữ này mà không rời trang đang đọc.</span>
        </div>
      </div>
    </div>
  );
}
