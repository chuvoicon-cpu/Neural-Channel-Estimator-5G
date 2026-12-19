import katex from "katex";

export interface FormulaSymbol {
  sym: string;
  desc: string;
}

export interface KaTeXFormulaProps {
  latex: string;
  block?: boolean;
  label?: string;
  caption?: string;
  symbols?: FormulaSymbol[];
  variant?: "default" | "highlight" | "bare";
}

export function KaTeXFormula({
  latex,
  block = false,
  label,
  caption,
  symbols,
  variant = "default",
}: KaTeXFormulaProps) {
  const html = katex.renderToString(latex, {
    displayMode: block,
    throwOnError: false,
    strict: false,
  });

  if (!block) {
    return (
      <span
        className="katex-inline inline-block align-baseline px-0.5 text-slate-900 dark:text-slate-100"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  if (variant === "bare") {
    return (
      <div className="katex-block-frame katex-scroll py-1.5 text-center">
        <div dangerouslySetInnerHTML={{ __html: html }} />
        {caption && (
          <p className="mt-1.5 text-center text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {caption}
          </p>
        )}
      </div>
    );
  }

  const isHighlight = variant === "highlight";

  return (
    <figure
      className={`katex-block-frame rounded-xl border border-l-4 overflow-hidden transition-colors ${
        isHighlight
          ? "border-sky-200/90 border-l-emerald-600 bg-gradient-to-br from-emerald-50/50 via-white to-sky-50/40 dark:border-sky-900/70 dark:border-l-emerald-400 dark:from-emerald-950/25 dark:via-slate-950/90 dark:to-sky-950/20"
          : "border-slate-200/90 border-l-[#0f4c81] bg-slate-50/90 dark:border-slate-800 dark:border-l-sky-400 dark:bg-slate-950/85"
      }`}
    >
      {label && (
        <div
          className={`flex items-center justify-between gap-2 px-4 py-1.5 border-b text-[11px] font-semibold tracking-wide uppercase ${
            isHighlight
              ? "border-emerald-200/70 bg-emerald-50/60 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-300"
              : "border-slate-200/80 bg-white/70 text-[#0f4c81] dark:border-slate-800 dark:bg-slate-900/70 dark:text-sky-300"
          }`}
        >
          <span>{label}</span>
          <span className="shrink-0 whitespace-nowrap font-mono text-[10px] font-medium normal-case opacity-65">KaTeX</span>
        </div>
      )}

      <div className="katex-scroll px-4 py-3.5 text-center">
        <div className="inline-block min-w-0" dangerouslySetInnerHTML={{ __html: html }} />
      </div>

      {(caption || (symbols && symbols.length > 0)) && (
        <figcaption className="border-t border-slate-200/75 dark:border-slate-800/80 bg-white/75 dark:bg-slate-900/50 px-4 py-2.5 space-y-2.5 text-left">
          {caption && (
            <p className="text-[12.5px] leading-relaxed text-slate-700 dark:text-slate-300">{caption}</p>
          )}
          {symbols && symbols.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {symbols.map((s) => (
                <div
                  key={s.sym}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/65 px-2.5 py-2 text-[12.5px]"
                >
                  <span className="shrink-0 rounded bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 px-1.5 py-0.5 font-semibold text-[#0f4c81] dark:text-sky-300">
                    <KaTeXFormula latex={s.sym} />
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 leading-snug pt-0.5">{s.desc}</span>
                </div>
              ))}
            </div>
          )}
        </figcaption>
      )}
    </figure>
  );
}
