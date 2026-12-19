import { useEffect, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { CHAPTERS, LEVEL_LABELS } from "../data/curriculum";

interface Props {
  activeId: string;
  completed: string[];
  compact?: boolean;
  navigate: (id: string) => void;
}

export function LessonNav({ activeId, completed, compact = false, navigate }: Props) {
  const nav = useRef<HTMLElement>(null);
  const [tip, setTip] = useState<{ title: string; top: number } | null>(null);

  useEffect(() => {
    setTip(null);
    const list = nav.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current) return;
    const row = current.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    if (row.top < bounds.top || row.bottom > bounds.bottom) {
      list.scrollTop += row.top - bounds.top - (bounds.height - row.height) / 2;
    }
  }, [activeId, compact]);

  function showTitle(button: HTMLButtonElement, title: string) {
    if (!compact) return;
    const row = button.getBoundingClientRect();
    setTip({ title, top: Math.max(36, Math.min(innerHeight - 36, row.top + row.height / 2)) });
  }

  return <>
    <nav ref={nav} aria-label="Lộ trình học" onScroll={() => setTip(null)}
      className="lesson-nav flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-2">
      {Object.entries(LEVEL_LABELS).map(([level, label]) => (
        <div key={level} role="group" aria-label={label.title}
          className="space-y-1 border-t border-slate-200 py-2 first:border-0 first:pt-0 dark:border-slate-800">
          {!compact && <div className="px-2 pt-2 pb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label.title}</div>}
          {CHAPTERS.filter(c => c.level === level).map(chapter => {
            const active = chapter.id === activeId;
            const done = completed.includes(chapter.id);
            const title = chapter.title + (done ? " · Đã học" : "");
            return <button key={chapter.id} type="button" aria-current={active ? "page" : undefined}
              aria-label={chapter.num + " · " + title}
              onClick={() => navigate(chapter.id)}
              onMouseEnter={e => showTitle(e.currentTarget, title)} onMouseLeave={() => setTip(null)}
              onFocus={e => showTitle(e.currentTarget, title)} onBlur={() => setTip(null)}
              onKeyDown={e => { if (e.key === "Escape") setTip(null); }}
              className={`relative flex min-h-9 w-full items-center gap-2 rounded-lg text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-500
                ${compact ? "justify-center" : "px-2 py-2"}
                ${active ? "bg-[#0f4c81] font-semibold text-white dark:bg-sky-400 dark:text-slate-950" :
                  "text-slate-700 hover:bg-sky-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}>
              <span className="shrink-0 text-center font-mono w-7 tabular-nums">{chapter.num}</span>
              {!compact && <span className="flex-1 leading-snug">{chapter.title}</span>}
              {done && <CheckCircle2 aria-hidden className={`shrink-0 ${compact ? "absolute top-0.5 right-0.5 size-2.5" : "size-3.5"} ${active ? "" : "text-emerald-600 dark:text-emerald-400"}`} />}
            </button>;
          })}
        </div>
      ))}
    </nav>
    {compact && tip && <div aria-hidden style={{top: tip.top}}
      className="pointer-events-none fixed left-[5.25rem] z-50 max-w-64 -translate-y-1/2 rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
      {tip.title}
    </div>}
  </>;
}
