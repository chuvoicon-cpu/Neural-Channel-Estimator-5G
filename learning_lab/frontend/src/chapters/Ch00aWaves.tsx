import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useMemo, useState } from "react";
import { ChapterHeader, ChapterSummaryCard, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import type { LearningDepth } from "../types";

export function Ch00aWaves({ depth, onDepthChange }: { depth: LearningDepth; onDepthChange: (d: LearningDepth) => void }) {
  const [amp, setAmp] = useState(1.0);
  const [freq, setFreq] = useState(2.0);
  const [phaseDeg, setPhaseDeg] = useState(0);
  const [noiseAmp, setNoiseAmp] = useState(0.15);
  const [timeScale, setTimeScale] = useState(1.0);
  const [mode, setMode] = useState<"analog" | "digital">("analog");

  const samples = useMemo(() => {
    const nPts = 120;
    const phaseRad = (phaseDeg * Math.PI) / 180;
    const pts: { t: number; clean: number; noisy: number }[] = [];
    for (let i = 0; i < nPts; i++) {
      const t = (i / (nPts - 1)) * timeScale;
      const clean = amp * Math.sin(2 * Math.PI * freq * t + phaseRad);
      // Deterministic pseudo-noise for smooth slider interaction
      const n = noiseAmp * (Math.sin(i * 19.7 + freq) * 0.6 + Math.cos(i * 31.3) * 0.4);
      pts.push({ t, clean, noisy: clean + n });
    }
    return pts;
  }, [amp, freq, phaseDeg, noiseAmp, timeScale]);

  const toPolyline = (arr: { clean: number; noisy: number }[], key: "clean" | "noisy") =>
    arr
      .map((p, i) => {
        const x = 35 + (i / (arr.length - 1)) * 740;
        const y = 125 - Math.max(-2.2, Math.min(2.2, p[key])) * 48;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  const period = freq > 0 ? 1 / freq : Infinity;
  // c = 3e8 m/s; map normalized slider f -> illustrative GHz band for intuition
  const wavelengthCm = (3e8 / (freq * 1.75e9)) * 100;

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu sóng điện từ từ con số 0: Biên độ (A), Tần số (f), Chu kỳ (T), Pha (φ), Bước sóng (λ), tín hiệu Analog vs Digital, Sóng mang & Nhiễu — nền tảng trực giác cho toàn bộ công nghệ 5G."
        dataSourceNote="Bộ mô phỏng sóng tương tác thời gian thực theo phương trình lượng giác chuẩn x(t) = A·sin(2πft + φ)."
        source="EDUCATIONAL_SIMULATION"
        firstSectionId="ch00a-sim"
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Bạn chỉ cần nhớ 3 nút điều chỉnh của một con sóng: kéo A làm sóng cao/thấp (độ to), kéo f làm sóng mau/thưa (tần số), kéo φ làm sóng trượt trái/phải (độ trễ pha)."
        technicalText="Sóng 5G băng n78 trong repo có tần số sóng mang f_c = 3.5 GHz (λ ≈ 8.57 cm), điều chế tin nhắn gốc lên sóng mang cao tần trong băng thông 720 kHz (48 subcarriers × 15 kHz)."
        researchText="Khi truyền trong kênh đa đường CDL-C, mỗi tia phản xạ trải qua suy hao biên độ a_l và dịch pha Δφ_l = −2πf_c·τ_l khác nhau — đây chính là gốc rễ tạo ra kênh phức H[s, f]."
      />

      <SectionCard
        id="ch00a-sim"
        title="01 · Interactive Wave Simulator: Tự tay điều khiển một con sóng"
        subtitle="Thử tăng Biên độ, Tần số, Pha và Nhiễu để xem đồ thị sóng thay đổi trực tiếp"
        source="EDUCATIONAL_SIMULATION"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3.5 text-xs mb-4">
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Biên độ (A):</span><span>{amp.toFixed(2)}</span></div>
            <input type="range" min={0.2} max={1.8} step={0.05} value={amp} onChange={(e) => setAmp(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Tần số (f):</span><span>{freq.toFixed(1)} Hz</span></div>
            <input type="range" min={0.5} max={6.0} step={0.5} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Pha ban đầu (φ):</span><span>{phaseDeg}°</span></div>
            <input type="range" min={-180} max={180} step={15} value={phaseDeg} onChange={(e) => setPhaseDeg(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Nhiễu nền (W):</span><span>{noiseAmp.toFixed(2)}</span></div>
            <input type="range" min={0} max={0.7} step={0.05} value={noiseAmp} onChange={(e) => setNoiseAmp(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Cửa sổ t:</span><span>{timeScale.toFixed(1)} s</span></div>
            <input type="range" min={0.5} max={2.0} step={0.5} value={timeScale} onChange={(e) => setTimeScale(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
        </div>

        <div className="flex flex-wrap gap-2 mb-3 text-xs">
          <button
            type="button"
            onClick={() => setMode("analog")}
            className={`rounded-lg border px-3 py-1.5 font-semibold ${mode === "analog" ? "bg-[#0f4c81] text-white border-[#0f4c81]" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}
          >
            Chế độ Analog (Sóng liên tục)
          </button>
          <button
            type="button"
            onClick={() => setMode("digital")}
            className={`rounded-lg border px-3 py-1.5 font-semibold ${mode === "digital" ? "bg-[#0f4c81] text-white border-[#0f4c81]" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}
          >
            Chế độ Digital (Lấy mẫu &amp; Chuỗi bit 0/1)
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 overflow-x-auto">
          <svg viewBox="0 0 800 250" className="w-full min-w-[560px] h-auto">
            <line x1="35" y1="125" x2="775" y2="125" className="stroke-slate-300 dark:stroke-slate-700" strokeDasharray="4 4" />
            <line x1="35" y1="20" x2="35" y2="230" className="stroke-slate-400 dark:stroke-slate-600" />
            <text x="12" y="129" className="fill-slate-500 text-[10px] font-mono">0</text>
            <text x="8" y="34" className="fill-slate-500 text-[10px] font-mono">+2</text>
            <text x="8" y="224" className="fill-slate-500 text-[10px] font-mono">-2</text>

            {/* Clean wave */}
            <polyline points={toPolyline(samples, "clean")} fill="none" className="stroke-emerald-500" strokeWidth="2.5" strokeDasharray={noiseAmp > 0 ? "5 3" : "none"} />

            {/* Noisy or sampled */}
            {mode === "analog" && noiseAmp > 0 && (
              <polyline points={toPolyline(samples, "noisy")} fill="none" className="stroke-[#0f4c81] dark:stroke-sky-400" strokeWidth="2" />
            )}

            {mode === "digital" &&
              samples.filter((_, idx) => idx % 6 === 0).map((p, idx) => {
                const x = 35 + ((idx * 6) / (samples.length - 1)) * 740;
                const y = 125 - Math.max(-2.2, Math.min(2.2, p.noisy)) * 48;
                const bit = p.noisy >= 0 ? "1" : "0";
                return (
                  <g key={idx}>
                    <line x1={x} y1="125" x2={x} y2={y} className="stroke-amber-500" strokeWidth="1.5" />
                    <circle cx={x} cy={y} r="4" className={bit === "1" ? "fill-sky-600" : "fill-rose-500"} />
                    <text x={x} y={y - 8} textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[9px] font-mono font-bold">{bit}</text>
                  </g>
                );
              })}

            <text x="45" y="22" className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-bold">--- Sóng sạch gốc x(t)</text>
            <text x="200" y="22" className="fill-[#0f4c81] dark:fill-sky-400 text-[10px] font-bold">
              {mode === "analog" ? "— Sóng thực tế có nhiễu x(t) + W(t)" : "● Các điểm lấy mẫu rời rạc thành bit 0 / 1"}
            </text>
          </svg>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mt-4">
          <KpiTile label="Chu kỳ T = 1/f" value={`${period.toFixed(3)} s`} hint="Thời gian hoàn thành 1 vòng sóng" />
          <KpiTile label="Bước sóng minh họa" value={`${wavelengthCm.toFixed(2)} cm`} hint="Tại 5G thật f=3.5 GHz → λ ≈ 8.57 cm" tone="accent" />
          <KpiTile label="Góc pha φ" value={`${((phaseDeg * Math.PI) / 180).toFixed(2)} rad`} hint={`${phaseDeg}° dịch trái/phải`} />
          <KpiTile label="Phương trình hiện tại" value={`${amp.toFixed(1)}·sin(${(2 * freq).toFixed(1)}πt)`} hint={`Nhiễu W = ±${noiseAmp.toFixed(2)}`} tone="good" />
        </div>

        <div className="mt-4 space-y-3">
          <KaTeXFormula
            block
            variant="highlight"
            label="Phương trình sóng sin & Thông số đang chỉnh"
            latex={String.raw`\begin{aligned}
              x(t) &= A \sin(2\pi f t + \varphi) + W(t) \\
              x(t) &= ${amp.toFixed(2)} \sin\!\big(${(2 * freq).toFixed(1)}\pi t ${phaseDeg >= 0 ? "+" : "-"} ${Math.abs((phaseDeg * Math.PI) / 180).toFixed(2)}\big) + W(t)
            \end{aligned}`}
            symbols={[
              { sym: "A", desc: "Biên độ (độ cao / độ mạnh sóng)." },
              { sym: "f", desc: "Tần số (số dao động mỗi giây, đơn vị Hz)." },
              { sym: String.raw`\varphi`, desc: "Pha ban đầu (độ trễ ngang của sóng, rad)." },
              { sym: "W(t)", desc: "Nhiễu nền cộng thêm tại thời điểm t." },
            ]}
            caption="Băng thông (Bandwidth): 5G ghép nhiều sóng mang liền nhau (48 sóng mang × 15 kHz = 720 kHz). Sóng mang (Carrier): 3.5 GHz đóng vai trò 'xe chở hàng' đưa tin nhắn bay qua không khí."
          />
        </div>
        <ChartReadingGuide guide={{
          howToRead: `Trục ngang là thời gian từ 0 đến ${timeScale} giây. Trục dọc là biên độ tức thời. Nét đứt xanh lá là sóng gốc, đường ngang giữa hình là mức 0. ${mode === "analog" ? "Nét liền là tín hiệu có nhiễu." : "Mẫu từ mức 0 trở lên được gán bit 1, mẫu âm được gán bit 0."}`,
          whatToLookFor: `Giữ nguyên thời gian, tăng tần số rồi đếm số đỉnh. Sau đó đổi pha và theo dõi vị trí đỉnh đầu tiên.`,
          takeaway: `Hai đỉnh liên tiếp cách nhau ${period.toFixed(3)} giây ở tần số ${freq} Hz. Tăng biên độ làm đỉnh cao hơn, còn đổi pha dịch sóng theo chiều ngang.`,
        }} />
      </SectionCard>

      <SectionCard id="ch00a-pedagogy" title="02 · Giải thích Đơn giản & Tự kiểm tra 00A" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Mọi cuộc gọi, tin nhắn 5G cuối cùng đều biến thành một con sóng vô tuyến dao động trong không khí với 3 thuộc tính: độ cao (Biên độ A), độ dày mau (Tần số f) và điểm xuất phát (Pha φ).",
            analogy: "Giống hai người cầm hai đầu sợi dây thừng rung lên xuống: rung mạnh là Biên độ lớn, rung nhanh là Tần số cao, và việc bạn bắt đầu nhấc dây lên sớm hay trễ 1 tích tắc so với đồng hồ là Góc pha.",
            formulaLatex: String.raw`x(t) = A \sin(2\pi f t + \varphi), \qquad \lambda = \frac{c}{f}`,
            symbols: [
              { sym: "A", desc: "Biên độ (Amplitude) — sóng càng cao công suất phát càng mạnh." },
              { sym: "f", desc: "Tần số (Frequency, Hz) — số chu kỳ lặp lại trong 1 giây." },
              { sym: String.raw`\varphi`, desc: "Pha ban đầu (Phase, rad hoặc độ) — vị trí dịch chuyển theo thời gian." },
              { sym: String.raw`\lambda`, desc: "Bước sóng = tốc độ ánh sáng c (3×10⁸ m/s) chia cho tần số f." },
            ],
            manualSteps: [
              "Sóng 5G trong repo dùng tần số sóng mang CARRIER_FREQUENCY = 3.5 × 10⁹ Hz (3.5 GHz).",
              "Bước sóng λ = 3×10⁸ / (3.5×10⁹) = 0.0857 m ≈ 8.57 cm.",
              "Nếu khoảng cách tới tòa nhà thay đổi chỉ nửa bước sóng (4.3 cm), góc pha sóng phản xạ xoay 180° — cộng triệt tiêu làm tụt sóng mạnh!",
            ],
            repoEvidence: "CARRIER_FREQUENCY = 3.5e9 được định nghĩa ở dòng 7 src/baseline.py cho toàn bộ mô phỏng anten & kênh CDL-C.",
            pitfalls: [
              "Nghĩ tần số cao hơn sẽ truyền xa hơn: thực tế sóng tần số càng cao (3.5 GHz so với 700 MHz) thì suy hao qua tường càng lớn nhưng cho băng thông rộng hơn.",
            ],
            quiz: {
              question: "Với tần số sóng mang 3.5 GHz của repo (c = 3×10⁸ m/s), bước sóng λ xấp xỉ bằng bao nhiêu?",
              options: ["8.57 mét", "8.57 cm", "0.85 mm", "3.5 mét"],
              correctIndex: 1,
              explanation: "λ = 3×10⁸ / 3.5×10⁹ ≈ 0.0857 m = 8.57 cm — đó là lý do anten 5G chỉ nhỏ bằng vài cm.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Một con sóng được mô tả trọn vẹn bằng Biên độ A, Tần số f (chu kỳ T=1/f) và Góc pha φ.",
          "Dữ liệu số (0/1) được ghép lên sóng mang cao tần (3.5 GHz trong repo) và thu lấy mẫu lại ở đầu kia.",
        ]}
        teachBack="Sóng vô tuyến 5G như chiếc xe chở bit 0 và 1 qua không trung: độ lớn của sóng là biên độ, nhịp rung là tần số, còn thời điểm tới sớm hay trễ là góc pha. Khi sóng dội tường, cả biên độ và pha bị thay đổi nên đầu thu cần đo lại chúng."
        codeRefs={[{ path: "src/baseline.py:L7", role: "CARRIER_FREQUENCY = 3.5e9 (băng tần 5G n78 3.5 GHz)" }]}
        nextStep="Chương 00B: Học cách toán học gói cả Biên độ và Pha vào đúng 1 con số gọi là Số phức & Mặt phẳng I/Q."
      />
    </div>
  );
}
