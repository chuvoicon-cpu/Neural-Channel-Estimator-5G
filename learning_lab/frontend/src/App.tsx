import { LessonNav } from "./components/LessonNav";
import { useCallback, useEffect, useState } from "react";
import { BookOpen, CheckCircle2, Focus, Menu, Moon, PanelLeftClose, PanelLeftOpen, Radio, Search, Sun, X } from "lucide-react";
import { fetchBundle } from "./api";
import type { LabBundle } from "./types";
import { ConceptGlossaryModal } from "./components/ConceptGlossaryModal";
import { ChapterGlossaryStrip } from "./components/ChapterGlossaryStrip";
import { DeepLessonGuide } from "./components/DeepLessonGuide";
import { Ch01Overview } from "./chapters/Ch01Overview";
import { Ch02OfdmGrid } from "./chapters/Ch02OfdmGrid";
import { Ch03LsResidual } from "./chapters/Ch03LsResidual";
import { Ch04Architectures } from "./chapters/Ch04Architectures";
import { Ch05TrainOnnx } from "./chapters/Ch05TrainOnnx";
import { Ch06Benchmarks } from "./chapters/Ch06Benchmarks";
import { Ch07OranGovernance } from "./chapters/Ch07OranGovernance";
import { Ch08Capstone } from "./chapters/Ch08Capstone";
import { Ch09Glossary } from "./chapters/Ch09Glossary";

import { CHAPTERS, LEVEL_LABELS } from "./data/curriculum";
import type { LearningDepth } from "./types";
import { lazy, Suspense } from "react";

const Ch00aWaves = lazy(() => import("./chapters/Ch00aWaves").then(m => ({ default: m.Ch00aWaves })));
const Ch00bComplexIQ = lazy(() => import("./chapters/Ch00bComplexIQ").then(m => ({ default: m.Ch00bComplexIQ })));
const Ch00cDbSnrNoise = lazy(() => import("./chapters/Ch00cDbSnrNoise").then(m => ({ default: m.Ch00cDbSnrNoise })));
const Ch00dTensorAlgebra = lazy(() => import("./chapters/Ch00dTensorAlgebra").then(m => ({ default: m.Ch00dTensorAlgebra })));
const Ch02aModulation = lazy(() => import("./chapters/Ch02aModulation").then(m => ({ default: m.Ch02aModulation })));
const Ch02bOfdm = lazy(() => import("./chapters/Ch02bOfdm").then(m => ({ default: m.Ch02bOfdm })));
const Ch02cMultipath = lazy(() => import("./chapters/Ch02cMultipath").then(m => ({ default: m.Ch02cMultipath })));
const Ch03bEqualization = lazy(() => import("./chapters/Ch03bEqualization").then(m => ({ default: m.Ch03bEqualization })));
const Ch04aNeuralBasics = lazy(() => import("./chapters/Ch04aNeuralBasics").then(m => ({ default: m.Ch04aNeuralBasics })));
const Ch04cTransformer = lazy(() => import("./chapters/Ch04cTransformer").then(m => ({ default: m.Ch04cTransformer })));
const Ch05bOnnxDeploy = lazy(() => import("./chapters/Ch05bOnnxDeploy").then(m => ({ default: m.Ch05bOnnxDeploy })));
const Mimo = lazy(() => import("./chapters/Mimo"));
const Experiment = lazy(() => import("./chapters/Experiment"));

function chapterFromUrl() {
  const id = new URLSearchParams(location.search).get("ch");
  return CHAPTERS.find(c => c.id === id)?.id ?? CHAPTERS[0].id;
}

export function App() {
  const [bundle, setBundle] = useState<LabBundle | null>(null);
  const [error, setError] = useState(false);
  const [activeId, setActiveId] = useState(() => {
    if (location.search) return chapterFromUrl();
    try {
      const last = localStorage.getItem("5g_last");
      return CHAPTERS.find(c => c.id === last)?.id ?? chapterFromUrl();
    } catch {return chapterFromUrl();}
  });
  useEffect(() => {
    try {localStorage.setItem("5g_last", activeId);} catch { /* Private browsing */ }
    if (!location.search) history.replaceState(null, "", "?ch=" + activeId);
  }, [activeId]);
  const [depth, setDepth] = useState<LearningDepth>("basic");
  const depthProps = {depth, onDepthChange: setDepth};
  useEffect(() => {
    const back = () => setActiveId(chapterFromUrl());
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const [dark, setDark] = useState(() => {
    try {return localStorage.getItem("5g_dark") === "true";} catch {return false;}
  });
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("5g_compact_nav") === "true"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem("5g_compact_nav", String(collapsed)); } catch { /* Private browsing */ }
  }, [collapsed]);
  const [focusMode, setFocusMode] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const closeGlossary = useCallback(() => setGlossaryOpen(false), []);
  const [doneIds, setDoneIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("5g_lab_done_v1") || "[]"); } catch { return []; }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {localStorage.setItem("5g_dark", String(dark));} catch { /* Private browsing */ }
  }, [dark]);

  useEffect(() => {
    try { localStorage.setItem("5g_lab_done_v1", JSON.stringify(doneIds)); } catch { /* ignore */ }
  }, [doneIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setGlossaryOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    fetchBundle()
      .then(setBundle)
      .catch(() => setError(true));
  }, []);

  const navigate = (id: string) => {
    setActiveId(id);
    setMobileMenu(false);
    const url = new URL(window.location.href);
    url.searchParams.set("ch", id);
    if (id !== activeId) window.history.pushState(null, "", url);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleDone = (id: string) => {
    setDoneIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const active = CHAPTERS.find((c) => c.id === activeId) ?? CHAPTERS[0];
  const activeIdx = CHAPTERS.findIndex((c) => c.id === active.id);

  const renderChapter = () => {
    if (active.id === "ch09") return <Ch09Glossary onNavigate={navigate} />;
    if (error) return <div className="p-6 text-rose-600 text-sm">Không tải được dữ liệu từ /api/bundle.</div>;
    if (!bundle) return <div className="p-10 text-center font-mono text-xs text-slate-500">Đang nạp ONNX &amp; Sionna fixtures...</div>;

    switch (active.id) {
      case "ch00a": return <Ch00aWaves {...depthProps} />;
      case "ch00b": return <Ch00bComplexIQ {...depthProps} />;
      case "ch00c": return <Ch00cDbSnrNoise {...depthProps} />;
      case "ch00d": return <Ch00dTensorAlgebra {...depthProps} />;
      case "ch02a": return <Ch02aModulation {...depthProps} />;
      case "ch02b": return <Ch02bOfdm {...depthProps} />;
      case "ch02c": return <Ch02cMultipath {...depthProps} dark={dark} />;
      case "ch03b": return <Ch03bEqualization {...depthProps} />;
      case "ch04a": return <Ch04aNeuralBasics {...depthProps} />;
      case "ch04c": return <Ch04cTransformer {...depthProps} dark={dark} />;
      case "ch05b": return <Ch05bOnnxDeploy {...depthProps} bundle={bundle} />;
      case "ch06b": return <Mimo />;
      case "lab": return <Experiment dark={dark} />;
      case "ch01": return <Ch01Overview bundle={bundle} onNavigate={navigate} />;
      case "ch02": return <Ch02OfdmGrid dark={dark} />;
      case "ch03": return <Ch03LsResidual dark={dark} />;
      case "ch04": return <Ch04Architectures {...depthProps} dark={dark} />;
      case "ch05": return <Ch05TrainOnnx {...depthProps} bundle={bundle} dark={dark} />;
      case "ch06": return <Ch06Benchmarks bundle={bundle} dark={dark} />;
      case "ch07": return <Ch07OranGovernance bundle={bundle} />;
      case "ch08": return <Ch08Capstone />;
      default: return <Ch01Overview bundle={bundle} onNavigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50/70 text-slate-900 dark:bg-[#070b14] dark:text-slate-100">
      {!focusMode && (
        <aside
          className={`hidden lg:flex sticky z-30 top-0 h-dvh flex-col shrink-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/90 ${
            collapsed ? "w-20" : "w-72"
          }`}
        >
          <div className="h-14 px-4 flex shrink-0 items-center justify-center gap-2.5 border-b border-slate-200/80 dark:border-slate-800">
            <div className="h-8 w-8 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0">
              <Radio className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate">5G Channel Estimator</div>
                <div className="text-[11px] text-slate-500 truncate">Interactive Learning Lab</div>
              </div>
            )}
          </div>
          <LessonNav activeId={active.id} completed={doneIds} compact={collapsed} navigate={navigate} />
          {collapsed && <div className="border-t border-slate-200 py-3 text-center text-xs font-mono text-slate-500 dark:border-slate-800 dark:text-slate-400" title="Số bài đã hoàn thành">
            {doneIds.length}/{CHAPTERS.length}
          </div>}
          {!collapsed && (
            <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 space-y-1.5">
              <div className="flex justify-between font-mono">
                <span>Tiến độ</span>
                <span>{doneIds.length}/{CHAPTERS.length} ({Math.round((doneIds.length / CHAPTERS.length) * 100)}%)</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-[#0f4c81] dark:bg-sky-400" style={{ width: `${(doneIds.length / CHAPTERS.length) * 100}%` }} />
              </div>
            </div>
          )}
        </aside>
      )}

      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[90vw] flex flex-col bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="font-bold text-sm">5G Learning Lab</span>
              <button type="button" onClick={() => setMobileMenu(false)} aria-label="Đóng menu"><X className="h-4 w-4" /></button>
            </div>
            <LessonNav activeId={active.id} completed={doneIds} navigate={navigate} />
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileMenu(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 flex items-center justify-between gap-2 sm:gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-[#090d16]/90 backdrop-blur-md px-3 sm:px-7">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <button type="button" onClick={() => setMobileMenu(true)} className="lg:hidden rounded-md border border-slate-200 dark:border-slate-700 p-1.5 shrink-0" aria-label="Mở menu">
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => { setFocusMode(false); setCollapsed((v) => !v); }}
              className="hidden lg:inline-flex rounded-md border border-slate-200 dark:border-slate-700 p-1.5 shrink-0"
              aria-label={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
              aria-expanded={!collapsed}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setGlossaryOpen(true)}
              className="flex-1 min-w-0 max-w-sm inline-flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/70 px-2.5 sm:px-3 py-1.5 text-xs text-slate-500 hover:border-sky-400 transition overflow-hidden"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Tra thuật ngữ 5G, công thức…</span>
              </span>
              <kbd className="hidden sm:inline shrink-0 rounded bg-white dark:bg-slate-800 px-1.5 py-0.5 text-[10px] border border-slate-200 dark:border-slate-700">Ctrl K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setGlossaryOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#0f4c81] dark:text-sky-400" />
              <span className="hidden md:inline">Từ điển 5G</span>
            </button>
            <button
              type="button"
              onClick={() => setFocusMode((v) => !v)}
              className={`hidden lg:inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                focusMode ? "bg-[#0f4c81] text-white border-[#0f4c81]" : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <Focus className="h-3.5 w-3.5" />
              {focusMode ? "Thoát tập trung" : "Tập trung"}
            </button>
            <button
              type="button"
              onClick={() => toggleDone(active.id)}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                doneIds.includes(active.id)
                  ? "border-emerald-400 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{doneIds.includes(active.id) ? "Đã hoàn thành" : "Hoàn thành chương"}</span>
            </button>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label="Đổi giao diện Sáng/Tối"
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5"
            >
              {dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-600" />}
            </button>
          </div>
        </header>

        <main className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 ${focusMode ? "max-w-none" : "max-w-[1680px]"}`}>
          <div className="pb-4 border-b border-slate-200/80 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <nav aria-label="Breadcrumb" className="inline-flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#0f4c81] dark:text-sky-400">
                <span>{LEVEL_LABELS[active.level].title}</span>
                <span className="text-slate-400 dark:text-slate-600">/</span>
                <span className="font-mono">Bài {active.num} ({activeIdx + 1}/{CHAPTERS.length})</span>
              </nav>
              <span className="rounded-full bg-slate-200/70 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                {LEVEL_LABELS[active.level].badge}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {active.title}
            </h1>
            <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 max-w-5xl leading-relaxed">
              {active.subtitle}
            </p>
          </div>

          {active.prerequisites.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500 dark:text-slate-400">Kiến thức tiên quyết:</span>
              {CHAPTERS.filter((c) => active.prerequisites.includes(c.id)).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigate(c.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 hover:border-sky-400 hover:text-[#0f4c81] dark:hover:text-sky-300 transition"
                >
                  <span className="font-mono text-[11px] text-[#0f4c81] dark:text-sky-400">{c.num}</span>
                  <span>{c.title}</span>
                </button>
              ))}
            </div>
          )}
          {active.id !== "ch09" && (
            <ChapterGlossaryStrip chapterId={active.id} onOpenFullGlossary={() => navigate("ch09")} />
          )}
          {active.id !== "ch08" && active.id !== "ch09" && (
            <DeepLessonGuide key={active.id} chapterId={active.id} chapterNum={active.num} />
          )}

          <Suspense fallback={<p>Đang tải bài học…</p>}>{renderChapter()}</Suspense>

          <div className="grid gap-4 sm:grid-cols-2 pt-6 border-t border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              disabled={activeIdx <= 0}
              onClick={() => navigate(CHAPTERS[activeIdx - 1].id)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 text-left disabled:opacity-40 hover:border-sky-400 transition"
            >
              <div className="text-[11px] text-slate-500">← Chương trước</div>
              <div className="text-sm font-bold mt-0.5">{activeIdx > 0 ? CHAPTERS[activeIdx - 1].title : "Đầu giáo trình"}</div>
            </button>
            <button
              type="button"
              disabled={activeIdx >= CHAPTERS.length - 1}
              onClick={() => navigate(CHAPTERS[activeIdx + 1].id)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 text-right disabled:opacity-40 hover:border-sky-400 transition"
            >
              <div className="text-[11px] text-slate-500">Chương tiếp theo →</div>
              <div className="text-sm font-bold mt-0.5">{activeIdx < CHAPTERS.length - 1 ? CHAPTERS[activeIdx + 1].title : "Hoàn tất"}</div>
            </button>
          </div>
        </main>
      </div>

      <ConceptGlossaryModal open={glossaryOpen} onClose={closeGlossary} onNavigate={navigate} />
    </div>
  );
}

export default App;
