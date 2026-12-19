import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useMemo, useState } from "react";
import { ChapterHeader, ChapterSummaryCard, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import type { LearningDepth } from "../types";

export function Ch02bOfdm({ depth, onDepthChange }: { depth: LearningDepth; onDepthChange: (d: LearningDepth) => void }) {
  const [activeScs, setActiveScs] = useState<boolean[]>([true, true, false, true, false, false, false, false]);
  const [numerology, setNumerology] = useState<0 | 1 | 2>(0);
  const [cpRatio, setCpRatio] = useState(0.07); // ~7% normal cyclic prefix in 5G NR

  const scsKhz = 15 * 2 ** numerology;
  const slotMs = 1 / 2 ** numerology;
  const activeCount = activeScs.filter(Boolean).length;

  const waveform = useMemo(() => {
    const nPts = 96;
    const cpPts = Math.round(nPts * cpRatio);
    const total: number[] = [];
    for (let i = -cpPts; i < nPts; i++) {
      const idx = (i + nPts) % nPts;
      const t = idx / nPts;
      let sum = 0;
      activeScs.forEach((on, k) => {
        if (on) {
          const sign = k % 2 === 0 ? 1 : -1;
          sum += sign * Math.cos(2 * Math.PI * (k + 1) * t);
        }
      });
      total.push(sum);
    }
    return { total, cpPts, nPts };
  }, [activeScs, cpRatio]);

  const toPoly = (vals: number[]) => {
    const maxAbs = Math.max(1, ...vals.map(Math.abs));
    return vals
      .map((v, i) => {
        const x = 30 + (i / Math.max(1, vals.length - 1)) * 730;
        const y = 95 - (v / maxAbs) * 65;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  };

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu vì sao 5G chọn OFDM đa sóng mang trực giao thay vì 1 sóng mang đơn: bật tắt từng subcarrier để xem tín hiệu tổng miền thời gian ↔ phổ tần số đồng bộ, IFFT/FFT, Cyclic Prefix, RE/PRB và Numerology μ."
        dataSourceNote="Mô phỏng tổng hợp sóng đa sóng mang trực giao & cấu trúc 5G NR TS 38.211."
        source="EDUCATIONAL_SIMULATION"
        firstSectionId="ch02b-ofdm"
        prerequisites={["ch00a", "ch00b"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Nếu phát 1 luồng cực nhanh (Single Carrier), tia dội tường từ ký tự trước sẽ đè nhòe lên ký tự sau. OFDM giải quyết bằng cách phát 48 luồng chậm song song, lại chép một đoạn đuôi lên đầu (Cyclic Prefix) làm 'vùng đệm chống va chạm'."
        technicalText="Trong miền tần số, mỗi sóng mang con k thỏa tích phân trực giao ⟨e^{j2πk₁t/T}, e^{j2πk₂t/T}⟩ = 0. Phép IFFT gộp 48 ký tự tần số thành 1 mẫu sóng thời gian ở bên phát, và FFT tách lại gọn thành Y = H·X + W ở bên thu."
        researchText="Khi delay spread (100 ns) nhỏ hơn độ dài Cyclic Prefix (~4.7 μs ở 15 kHz hoặc ~2.3 μs ở 30 kHz), kênh đa đường phức tạp trong thời gian biến thành phép nhân vô hướng đơn giản tại từng ô Resource Element!"
      />

      <SectionCard
        id="ch02b-ofdm"
        title="01 · Bật/tắt Sóng mang Con (Subcarriers) ↔ Biến đổi Thời gian / Tần số & Cyclic Prefix"
        subtitle="Bấm vào từng sóng mang k = 1..8 để thấy cách IFFT cộng chúng thành tín hiệu tổng kèm vùng đệm Cyclic Prefix"
        source="EDUCATIONAL_SIMULATION"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {activeScs.map((on, k) => (
              <button
                key={k}
                type="button"
                onClick={() => setActiveScs((prev) => prev.map((v, idx) => (idx === k ? !v : v)))}
                className={`rounded-lg border px-2.5 py-1.5 font-mono font-semibold transition ${
                  on
                    ? "bg-[#0f4c81] text-white border-[#0f4c81] dark:bg-sky-500 dark:text-slate-950"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500"
                }`}
              >
                SC #{k + 1} ({on ? "BẬT" : "TẮT"})
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5">
              <span className="font-semibold">Numerology:</span>
              <select value={numerology} onChange={(e) => setNumerology(Number(e.target.value) as 0 | 1 | 2)} className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono">
                <option value={0}>μ=0 (15 kHz · 1.0 ms)</option>
                <option value={1}>μ=1 (30 kHz · 0.5 ms)</option>
                <option value={2}>μ=2 (60 kHz · 0.25 ms)</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span className="font-mono">CP: {Math.round(cpRatio * 100)}%</span>
              <input type="range" min={0} max={0.25} step={0.07} value={cpRatio} onChange={(e) => setCpRatio(Number(e.target.value))} />
            </label>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Time domain */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              Miền Thời gian (Sau IFFT + Chèn Cyclic Prefix ở đầu)
            </div>
            <svg viewBox="0 0 790 190" className="w-full h-auto">
              {waveform.cpPts > 0 && (
                <rect
                  x="30"
                  y="15"
                  width={(waveform.cpPts / Math.max(1, waveform.total.length - 1)) * 730}
                  height="160"
                  className="fill-amber-100/80 dark:fill-amber-950/50"
                />
              )}
              <line x1="30" y1="95" x2="760" y2="95" className="stroke-slate-300 dark:stroke-slate-700" strokeDasharray="3 3" />
              <polyline points={toPoly(waveform.total)} fill="none" className="stroke-[#0f4c81] dark:stroke-sky-400" strokeWidth="2.4" />
              {waveform.cpPts > 0 && (
                <text x="36" y="28" className="fill-amber-700 dark:fill-amber-300 text-[10px] font-bold">
                  Cyclic Prefix (Chép từ đuôi → chống dội tường ISI)
                </text>
              )}
            </svg>
          </div>

          {/* Frequency domain */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              Miền Tần số (8 Sóng mang trực giao — Ở repo thật là 48 Sóng mang)
            </div>
            <svg viewBox="0 0 420 190" className="w-full h-auto">
              <line x1="20" y1="155" x2="400" y2="155" className="stroke-slate-300 dark:stroke-slate-700" />
              {activeScs.map((on, k) => {
                const x = 42 + k * 44;
                const hBar = on ? 95 : 8;
                return (
                  <g key={k}>
                    <rect x={x} y={155 - hBar} width="26" height={hBar} rx="4" className={on ? "fill-emerald-500" : "fill-slate-200 dark:fill-slate-800"} />
                    <text x={x + 13} y="172" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[10px] font-mono">
                      f{k + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
        <ChartReadingGuide guide={{
          howToRead: `Ở hình thời gian, đọc từ trái sang phải theo mẫu tín hiệu. Độ cao là biên độ tổng. Vùng vàng đánh dấu tiền tố lặp CP. Ở hình tần số, mỗi cột là một sóng mang.`,
          whatToLookFor: `Chỉ bật một sóng mang rồi bật thêm từng cột. Quan sát đỉnh và đáy của đường tổng. Tăng CP và so đoạn vàng với phần cuối symbol.`,
          takeaway: `Cột cao biểu thị sóng mang đang bật. Sóng thành phần có thể cộng hoặc triệt tiêu tại mỗi thời điểm, nên đỉnh tín hiệu tổng thay đổi.`,
        }} />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mt-4">
          <KpiTile label="Số sóng mang đang bật" value={`${activeCount} / 8`} hint="Trên lưới repo là 48 subcarriers (4 PRB)" tone="accent" />
          <KpiTile label="Khoảng cách sóng mang (SCS)" value={`${scsKhz} kHz`} hint={`Numerology μ = ${numerology}`} />
          <KpiTile label="Ngân sách thời gian 1 Slot" value={`${slotMs} ms`} hint="Luôn chứa đúng 14 OFDM symbols" tone={slotMs <= 0.5 ? "warn" : "good"} />
          <KpiTile label="1 Slot trong Repo" value="672 REs" hint="14 symbols × 48 subcarriers" />
        </div>

        <div className="mt-4">
          <KaTeXFormula
            block
            label="Biến đổi IFFT (phát) → Kênh CDL-C + CP → FFT (thu)"
            latex={String.raw`\begin{aligned}
              \text{Phát (IFFT):}\quad x[n] &= \frac{1}{\sqrt{N}}\sum_{k=0}^{N-1} X[k]\,e^{j2\pi kn/N} \\[6pt]
              \text{Thu (FFT):}\quad Y[s, f] &= H[s, f]\cdot X[s, f] + W[s, f]
            \end{aligned}`}
            caption="Nhờ Cyclic Prefix hấp thụ trễ đa đường, mỗi ô (s, f) trên lưới 14×48 tuân theo phép nhân từng điểm gọn gàng."
          />
        </div>
      </SectionCard>

      <SectionCard id="ch02b-pedagogy" title="02 · Giải thích & Tự kiểm tra 02B" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Sóng dội tường đến trễ có thể làm ký tự trước tràn sang ký tự sau (gây ISI). OFDM vừa chia nhỏ tốc độ thành 48 làn song song, vừa thêm vùng đệm Cyclic Prefix sao cho mọi vết dội tường nằm gọn trong vùng đệm.",
            analogy: "Thay vì nói một lèo 480 từ/phút ở phòng dội vang, bạn thuê 48 người đứng 48 góc đọc cùng lúc mỗi người 10 từ/phút và nghỉ 1 nhịp ngắn (Cyclic Prefix) giữa các câu để tiếng vang kịp tan.",
            formulaLatex: String.raw`T_{\mathrm{slot}} = \frac{1\text{ ms}}{2^\mu}, \qquad 1\text{ PRB} = 12\text{ subcarriers}`,
            symbols: [
              { sym: String.raw`\mathrm{IFFT/FFT}`, desc: "Thuật toán biến đổi nhanh giữa 48 giá trị tần số và sóng thời gian." },
              { sym: String.raw`\mathrm{CP}`, desc: "Cyclic Prefix — chép phần cuối của symbol dán lên đầu để biến tích chập thẳng thành tích chập vòng." },
              { sym: String.raw`\mu`, desc: "Chỉ số numerology (0→15 kHz, 1→30 kHz, 2→60 kHz)." },
            ],
            manualSteps: [
              "Lưới repo có F = 48 subcarriers → 48 / 12 = 4 Physical Resource Blocks (PRBs).",
              "Mỗi PRB có 14 symbols × 12 subcarriers = 168 REs → 4 PRBs = 672 REs.",
              "Nếu dùng SCS = 30 kHz (μ=1), tổng thời lượng 1 slot chỉ là 0.5 ms — nhanh gấp 23 lần độ trễ p99 của CPU (11.58 ms)!",
            ],
            repoEvidence: "src/baseline.py:L35 dùng sionna.phy.channel.OFDMChannel trực tiếp trên transmitter.resource_grid.",
            pitfalls: [
              "Tưởng PAPR (đỉnh sóng cao khi cộng nhiều sóng mang — có thể thấy ngay trên đồ thị thời gian khi bật cả 8 sóng mang cùng lúc!) không ảnh hưởng gì tới điện thoại.",
            ],
            quiz: {
              question: "Mục đích chính của việc chèn Cyclic Prefix (CP) vào đầu mỗi ký tự OFDM là gì?",
              options: [
                "Tăng gấp đôi số bit truyền",
                "Ngăn nhiễu xuyên ký tự (ISI) do sóng dội đa đường và biến tích chập thành phép nhân từng điểm Y = H·X + W",
                "Mã hóa bảo mật dữ liệu",
                "Giảm kích thước file ONNX",
              ],
              correctIndex: 1,
              explanation: "CP hấp thụ phần trễ đa đường và bảo toàn tính trực giao giữa các sóng mang khi thực hiện FFT ở bộ thu.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "OFDM biến bài toán méo kênh đa đường phức tạp thành phép nhân từng ô đơn giản Y[s,f] = H[s,f]·X[s,f] + W[s,f] nhờ IFFT/FFT và Cyclic Prefix.",
          "Numerology μ=0, 1, 2 quy định ngân sách thời gian slot khắt khe 1.0 ms / 0.5 ms / 0.25 ms.",
        ]}
        teachBack="OFDM chia một đường cao tốc dễ kẹt xe thành 48 làn nhỏ trực giao cộng thêm khoảng đệm Cyclic Prefix ở đầu mỗi nhịp để tiếng vang đa đường không đè nhòe ký tự sau — giúp cột sóng xử lý từng ô 14×48 cực gọn."
        codeRefs={[{ path: "src/baseline.py:L35-L38", role: "OFDMChannel gắn với lưới 14×48 của PUSCHTransmitter" }]}
        nextStep="Chương 02C: Mô phỏng nguyên nhân tạo ra độ cong của kênh H — Hiện tượng Đa đường & Fading (Multipath, Doppler vs CDL-C)."
      />
    </div>
  );
}
