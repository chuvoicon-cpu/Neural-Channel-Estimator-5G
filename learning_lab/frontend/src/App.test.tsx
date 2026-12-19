import { validateNumericAnswer } from "./utils/phyMath";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { ChartReadingGuide } from "./components/ChartReadingGuide";
import { ChapterGlossaryStrip } from "./components/ChapterGlossaryStrip";
import { Ch08Capstone } from "./chapters/Ch08Capstone";
import { Ch09Glossary } from "./chapters/Ch09Glossary";
import Mimo from "./chapters/Mimo";
import { DeepLessonGuide } from "./components/DeepLessonGuide";
import { KaTeXFormula } from "./components/KaTeXFormula";
import { LessonFlow5G } from "./components/LessonFlow5G";
import { Story5GVisualizer } from "./components/Story5GVisualizer";
import { DEEP_GUIDES } from "./data/deepGuides";
import { CHAPTERS } from "./data/curriculum";
import { GLOSSARY_ENTRIES, getTermsByChapter } from "./data/glossary";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("./components/PlotlyChart", () => ({ PlotlyChart: () => null }));

describe("5G Neural Channel Estimator Learning Lab UI", () => {
  it("renders 5G chart reading guide and Ch08 interview/calc lab", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <div>
          <ChartReadingGuide
            guide={{
              howToRead: "Trục ngang là SNR (dB).",
              whatToLookFor: "Đường CNN cắt mốc 10% BLER sớm hơn.",
              takeaway: "Đạt ~0.6 dB margin gain.",
            }}
          />
          <Ch08Capstone />
        </div>
      );
    });

    expect(container.textContent).toContain("Trục ngang là SNR");
    expect(container.textContent).toContain("01 · Bài tập Tính tay Công thức 5G");
    expect(container.querySelectorAll(".katex-error").length).toBe(0);
    await act(async () => root.unmount());
    container.remove();
  });

  it("provides comprehensive 6-layer glossary coverage across all core chapters", () => {
    expect(GLOSSARY_ENTRIES.length).toBeGreaterThanOrEqual(29);
    for (const ch of ["ch01", "ch02", "ch03", "ch04", "ch05", "ch06", "ch07"]) {
      expect(getTermsByChapter(ch).length).toBeGreaterThanOrEqual(2);
    }
    for (const entry of GLOSSARY_ENTRIES) {
      expect(entry.plain.length).toBeGreaterThan(20);
      expect(entry.analogy.length).toBeGreaterThan(20);
      expect(entry.inThisRepo.length).toBeGreaterThan(10);
      expect(entry.commonMistake.length).toBeGreaterThan(15);
    }
  });

  it("expands inline ChapterGlossaryStrip details on term click", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onOpen = vi.fn();

    await act(async () => {
      root.render(<ChapterGlossaryStrip chapterId="ch02" onOpenFullGlossary={onOpen} />);
    });

    expect(container.textContent).toContain("Thuật ngữ trọng tâm chương này");
    const termBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("OFDM")
    );
    expect(termBtn).toBeTruthy();

    await act(async () => {
      termBtn?.click();
    });

    expect(container.textContent).toContain("1. Hiểu nhanh bằng lời thường");
    expect(container.textContent).toContain("2. Ví dụ đời thường dễ nhớ");
    expect(container.textContent).toContain("src/baseline.py");
    await act(async () => root.unmount());
    container.remove();
  });

  it("renders Ch09Glossary encyclopedia with category filters and navigation", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onNavigate = vi.fn();

    await act(async () => {
      root.render(<Ch09Glossary onNavigate={onNavigate} />);
    });

    expect(container.textContent).toContain("Bách khoa Thuật ngữ 5G NR & Deep Learning");
    expect(container.textContent).toContain("PUSCH");
    expect(container.textContent).toContain("O-RAN E2 Node");

    const filterBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("6. ONNX, REST API & O-RAN")
    );
    expect(filterBtn).toBeTruthy();
    await act(async () => {
      filterBtn?.click();
    });

    expect(container.textContent).toContain("ONNX Opset 17");
    expect(container.textContent).not.toContain("Clustered Delay Line");
    await act(async () => root.unmount());
    container.remove();
  });

  it("steps through Story5GVisualizer beginner walkthrough and switches signal presets", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<Story5GVisualizer />);
    });

    expect(container.textContent).toContain("Bước 1 · Bạn bấm gửi tin nhắn");
    const step4Btn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("4. AI lau nhiễu")
    );
    expect(step4Btn).toBeTruthy();
    await act(async () => {
      step4Btn?.click();
    });
    expect(container.textContent).toContain("Bước 4 · AI (~115 KiB ONNX)");
    await act(async () => root.unmount());
    container.remove();
  });
});

it("renders KaTeXFormula frame metadata and Mimo live matrices without katex errors", async () => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  await act(async () => {
    root.render(
      <div>
        <KaTeXFormula
          block
          variant="highlight"
          label="Hệ phương trình vô tuyến"
          latex={String.raw`\mathbf{y} = \mathbf{H}\mathbf{x} + \mathbf{w}`}
          caption="Mô hình tuyến tính trong băng gốc"
          symbols={[
            { sym: String.raw`\mathbf{y}`, desc: "Vector tín hiệu thu" },
            { sym: String.raw`\mathbf{H}`, desc: "Ma trận kênh truyền" },
          ]}
        />
        <Mimo />
      </div>
    );
  });

  expect(container.textContent).toContain("Hệ phương trình vô tuyến");
  expect(container.textContent).toContain("Mô hình tuyến tính trong băng gốc");
  expect(container.textContent).toContain("Vector tín hiệu thu");
  expect(container.querySelectorAll(".katex").length).toBeGreaterThanOrEqual(4);
  expect(container.querySelectorAll(".katex-error").length).toBe(0);

  await act(async () => root.unmount());
  container.remove();
});

it("provides complete DEEP_GUIDES coverage for all 20 instructional chapters and renders DeepLessonGuide + LessonFlow5G expanded by default", async () => {
  const instructionalIds = CHAPTERS.filter((c) => c.id !== "ch08" && c.id !== "ch09").map((c) => c.id);
  expect(instructionalIds.length).toBe(20);
  for (const id of instructionalIds) {
    const g = DEEP_GUIDES[id];
    expect(g, `missing DEEP_GUIDES entry for ${id}`).toBeTruthy();
    expect(g.mechanism.length).toBe(4);
    expect(g.workedSteps.length).toBeGreaterThanOrEqual(2);
    expect(g.exploreTasks.length).toBeGreaterThanOrEqual(2);
    expect(g.faqs.length).toBeGreaterThanOrEqual(2);
  }

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  await act(async () => {
    root.render(
      <div>
        <DeepLessonGuide chapterId="ch03" chapterNum="03" />
        <LessonFlow5G
          spec={{
            intuition: "Trực giác kiểm thử",
            analogy: "Ví dụ đời thường kiểm thử",
            formulaLatex: String.raw`\hat{H}_{\mathrm{LS}} = \frac{Y}{X}`,
            symbols: [{ sym: "Y", desc: "Tín hiệu thu" }],
            manualSteps: ["Bước tính tay kiểm thử 1"],
            repoEvidence: "src/models.py",
            pitfalls: ["Bẫy kiểm thử"],
            quiz: {
              question: "Câu hỏi kiểm thử?",
              options: ["A", "B"],
              correctIndex: 0,
              explanation: "Giải thích kiểm thử",
            },
          }}
        />
      </div>
    );
  });

  expect(container.textContent).toContain("Bài giảng Chi tiết");
  expect(container.textContent).toContain("Ví dụ Tính tay");
  expect(container.textContent).toContain("Giải đáp");
  expect(container.textContent).toContain("Trực giác kiểm thử");
  expect(container.textContent).toContain("Bước tính tay kiểm thử 1");
  expect(container.textContent).toContain("Câu hỏi kiểm thử?");
  expect(container.querySelectorAll(".katex-error").length).toBe(0);

  await act(async () => root.unmount());
  container.remove();
});

it("grades integer counts exactly and accepts Vietnamese decimals", () => {
  for (const answer of ["28930", "28.930", "28,930"]) {
    expect(validateNumericAnswer(answer, 28930, {exactInteger: true}).correct).toBe(true);
  }
  for (const answer of ["28925", "28935", "28930.5"]) {
    expect(validateNumericAnswer(answer, 28930, {exactInteger: true}).correct).toBe(false);
  }
  expect(validateNumericAnswer("0,094", 0.094, {tol: 0}).correct).toBe(true);
});
