import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useMemo, useState } from "react";
import { ChapterHeader, ChapterSummaryCard, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import type { LearningDepth } from "../types";

type ModScheme = "BPSK" | "QPSK" | "16QAM" | "64QAM";

function makeGrayConstellation(scheme: ModScheme): { re: number; im: number; bits: string }[] {
  if (scheme === "BPSK") {
    return [
      { re: -1, im: 0, bits: "0" },
      { re: 1, im: 0, bits: "1" },
    ];
  }
  if (scheme === "QPSK") {
    const s = 1 / Math.sqrt(2);
    return [
      { re: s, im: s, bits: "00" },
      { re: -s, im: s, bits: "01" },
      { re: -s, im: -s, bits: "11" },
      { re: s, im: -s, bits: "10" },
    ];
  }
  if (scheme === "16QAM") {
    const levels = [-3, -1, 1, 3];
    const g2 = ["00", "01", "11", "10"];
    const norm = 1 / Math.sqrt(10);
    const pts: { re: number; im: number; bits: string }[] = [];
    for (let xi = 0; xi < 4; xi++) {
      for (let yi = 0; yi < 4; yi++) {
        pts.push({ re: levels[xi] * norm, im: levels[yi] * norm, bits: g2[xi] + g2[yi] });
      }
    }
    return pts;
  }
  const levels = [-7, -5, -3, -1, 1, 3, 5, 7];
  const g3 = ["000", "001", "011", "010", "110", "111", "101", "100"];
  const norm = 1 / Math.sqrt(42);
  const pts: { re: number; im: number; bits: string }[] = [];
  for (let xi = 0; xi < 8; xi++) {
    for (let yi = 0; yi < 8; yi++) {
      pts.push({ re: levels[xi] * norm, im: levels[yi] * norm, bits: g3[xi] + g3[yi] });
    }
  }
  return pts;
}

export function Ch02aModulation({ depth, onDepthChange }: { depth: LearningDepth; onDepthChange: (d: LearningDepth) => void }) {
  const [scheme, setScheme] = useState<ModScheme>("QPSK");
  const [snrDb, setSnrDb] = useState(8.0);
  const [gainError, setGainError] = useState(0.0); // 0 = equalized

  const ideal = useMemo(() => makeGrayConstellation(scheme), [scheme]);
  const mBits = scheme === "BPSK" ? 1 : scheme === "QPSK" ? 2 : scheme === "16QAM" ? 4 : 6;

  const sim = useMemo(() => {
    const esno = 10 ** (snrDb / 10);
    const no = 1 / esno;
    const sigma = Math.sqrt(no / 2);
    const nTrials = 128;
    let symErr = 0;
    let bitErr = 0;
    const dots: { re: number; im: number; err: boolean }[] = [];

    for (let i = 0; i < nTrials; i++) {
      const tx = ideal[i % ideal.length];
      // Apply residual phase rotation from imperfect channel estimation + AWGN
      const phaseRad = (gainError * Math.PI) / 180;
      const rxCleanRe = tx.re * Math.cos(phaseRad) - tx.im * Math.sin(phaseRad);
      const rxCleanIm = tx.re * Math.sin(phaseRad) + tx.im * Math.cos(phaseRad);

      const u1 = ((Math.sin(i * 17.31 + snrDb) * 43758.54) % 1 + 1) % 1;
      const u2 = ((Math.sin((i + 3) * 91.7 + mBits) * 21341.91) % 1 + 1) % 1;
      const r = Math.sqrt(-2 * Math.log(Math.max(u1, 0.005)));
      const rxRe = rxCleanRe + sigma * r * Math.cos(2 * Math.PI * u2);
      const rxIm = rxCleanIm + sigma * r * Math.sin(2 * Math.PI * u2);

      // Nearest neighbor hard decision
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let k = 0; k < ideal.length; k++) {
        const d = (rxRe - ideal[k].re) ** 2 + (rxIm - ideal[k].im) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestIdx = k;
        }
      }
      const rxBits = ideal[bestIdx].bits;
      const isErr = bestIdx !== i % ideal.length;
      if (isErr) {
        symErr++;
        for (let b = 0; b < mBits; b++) {
          if (rxBits[b] !== tx.bits[b]) bitErr++;
        }
      }
      dots.push({ re: rxRe, im: rxIm, err: isErr });
    }
    return {
      dots,
      ser: symErr / nTrials,
      ber: bitErr / (nTrials * mBits),
      sigma,
    };
  }, [ideal, snrDb, gainError, mBits]);

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu cách biến bit 0/1 thành các điểm trên mặt phẳng I/Q (BPSK, QPSK, 16-QAM, 64-QAM), mã Gray, ranh giới quyết định, và vì sao chỉ lệch pha kênh nhỏ đã làm 16-QAM/64-QAM lỗi hàng loạt."
        dataSourceNote="Mô phỏng sư phạm 128 ký tự chuẩn hóa năng lượng Es=1 có mã Gray và nhiễu AWGN."
        source="EDUCATIONAL_SIMULATION"
        firstSectionId="ch02a-constellation"
        prerequisites={["ch00b", "ch00c"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="QPSK xếp 4 'ngôi nhà' rộng rãi ở 4 góc mặt phẳng (mỗi nhà chứa 2 bit 00/01/11/10). Còn 64-QAM nhét 64 ngôi nhà san sát nhau — nhanh gấp 3 lần nhưng hễ nhiễu nhẹ hoặc đo sai kênh là rơi nhầm sang nhà hàng xóm!"
        technicalText="Repo mặc định PUSCHConfig() dùng QPSK (m=2) với Gray coding (2 điểm kề nhau chỉ khác đúng 1 bit để giảm BER khi nhầm ô lân cận)."
        researchText="Khi chỉnh slider 'Độ lệch pha do ước lượng kênh sai' > 15°, bạn sẽ thấy QPSK vẫn chịu tốt ở 8 dB nhưng 16-QAM & 64-QAM vỡ ngay — minh họa vai trò sống còn của Channel Estimation chính xác."
      />

      <SectionCard
        id="ch02a-constellation"
        title="01 · Interactive Constellation Diagram (BPSK · QPSK · 16-QAM · 64-QAM)"
        subtitle="Chọn sơ đồ điều chế, kéo SNR (Es/N0) và thử gây lệch pha ước lượng kênh để xem Symbol Error Rate & BER"
        source="EDUCATIONAL_SIMULATION"
      >
        <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3.5 text-xs mb-4">
          <label className="block">
            <span className="font-semibold">Chuẩn điều chế</span>
            <select value={scheme} onChange={(e) => setScheme(e.target.value as ModScheme)} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono">
              <option value="BPSK">BPSK (1 bit/sym)</option>
              <option value="QPSK">QPSK (2 bit/sym — Repo mặc định)</option>
              <option value="16QAM">16-QAM (4 bit/sym)</option>
              <option value="64QAM">64-QAM (6 bit/sym)</option>
            </select>
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Es/N0 (SNR):</span><span>{snrDb.toFixed(1)} dB</span></div>
            <input type="range" min={-2} max={24} step={0.5} value={snrDb} onChange={(e) => setSnrDb(Number(e.target.value))} className="w-full mt-2" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Lệch pha do sai CSI:</span><span>{gainError}°</span></div>
            <input type="range" min={0} max={35} step={1} value={gainError} onChange={(e) => setGainError(Number(e.target.value))} className="w-full mt-2" />
          </label>
        </div>

        <div className="grid gap-5 lg:grid-cols-2 items-center">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 flex justify-center">
            <svg viewBox="0 0 320 320" className="w-full max-w-[320px] h-auto">
              {/* Decision grid lines */}
              <line x1="160" y1="15" x2="160" y2="305" className="stroke-slate-300 dark:stroke-slate-700" strokeDasharray="4 4" />
              <line x1="15" y1="160" x2="305" y2="160" className="stroke-slate-300 dark:stroke-slate-700" strokeDasharray="4 4" />
              {/* Received noisy points */}
              {sim.dots.map((d, idx) => {
                const cx = 160 + Math.max(-1.6, Math.min(1.6, d.re)) * 88;
                const cy = 160 - Math.max(-1.6, Math.min(1.6, d.im)) * 88;
                return <circle key={idx} cx={cx} cy={cy} r="2.7" className={d.err ? "fill-rose-500/85" : "fill-sky-500/70"} />;
              })}
              {/* Ideal constellation */}
              {ideal.map((pt, i) => {
                const cx = 160 + pt.re * 88;
                const cy = 160 - pt.im * 88;
                return (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r={scheme === "64QAM" ? 3.5 : 5.5} className="fill-emerald-500 stroke-white dark:stroke-slate-950" strokeWidth="1.2" />
                    {scheme !== "64QAM" && (
                      <text x={cx} y={cy - 9} textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[9px] font-mono font-bold">
                        {pt.bits}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <KpiTile label="Tốc độ phổ (bits/symbol)" value={`${mBits} bit`} hint={scheme === "QPSK" ? "Mặc định trong repo" : `${2 ** mBits} điểm chòm sao`} tone="accent" />
              <KpiTile label="Symbol Error Rate (SER)" value={`${(sim.ser * 100).toFixed(1)}%`} hint="Tỷ lệ điểm thu rơi sai ô" tone={sim.ser > 0.15 ? "bad" : "good"} />
              <KpiTile label="Bit Error Rate (BER thô)" value={`${(sim.ber * 100).toFixed(2)}%`} hint="Trước khi giải mã LDPC" tone={sim.ber > 0.08 ? "warn" : "good"} />
              <KpiTile label="Mã Gray" value="Sai kề = 1 bit" hint="Giảm lỗi bit khi nhảy nhầm ô bên cạnh" />
            </div>
            <KaTeXFormula
              block
              label="Chuẩn hóa năng lượng & Khoảng cách tối thiểu giữa 2 tâm"
              latex={String.raw`\begin{aligned}
                \mathbb{E}[|X|^2] &= 1 \\
                d_{\min,\mathrm{QPSK}} &= \sqrt{2} \approx 1.414 \\
                d_{\min,\mathrm{64QAM}} &= \frac{2}{\sqrt{42}} \approx 0.309
              \end{aligned}`}
              caption="Khi cùng chuẩn hóa năng lượng trung bình mỗi ký tự bằng 1, khoảng cách giữa các tâm QPSK lớn gấp ~4.6 lần 64-QAM nên chịu nhiễu tốt hơn hẳn ở vùng rìa phủ sóng."
            />
          </div>
        </div>
        <ChartReadingGuide guide={{
          howToRead: `Trục ngang là I, trục dọc là Q. Chấm xanh lá là vị trí lý tưởng. Mỗi chấm nhỏ là một lần thu. Chấm đỏ biểu thị quyết định sai symbol.`,
          whatToLookFor: `Giữ SNR cố định rồi chuyển từ QPSK sang 64-QAM. So sánh khoảng cách giữa các tâm và tỷ lệ lỗi symbol (SER).`,
          takeaway: `Bộ thu chọn tâm gần nhất. Với QAM, ranh giới nằm giữa các tâm lân cận. Hai đường trục chỉ giúp định hướng trên mặt phẳng I/Q.`,
        }} />
      </SectionCard>

      <SectionCard id="ch02a-pedagogy" title="02 · Giải thích Sâu & Tự kiểm tra 02A" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Điều chế quyết định mỗi lần phát sóng mang bao nhiêu bit: QPSK chọn 4 điểm rộng rãi để chống nhiễu ở vùng sóng yếu, còn 64-QAM xếp 64 điểm san sát để tăng tốc độ gấp 3 lần nhưng rất dễ nhầm khi nhiễu hoặc sai pha.",
            analogy: "Giống chia một sân tennis thành 4 ô lớn (QPSK) so với 64 ô nhỏ (64-QAM): đứng từ xa ném bóng (SNR thấp), ném trúng 1 trong 4 ô dễ hơn nhiều so với ném đúng 1 trong 64 ô bé xíu.",
            formulaLatex: String.raw`\begin{aligned}
d_{\min,\mathrm{QPSK}} &= \sqrt{2} \approx 1.414 \\
d_{\min,\mathrm{64QAM}} &= \frac{2}{\sqrt{42}} \approx 0.309
\end{aligned}`,
            symbols: [
              { sym: String.raw`d_{\min}`, desc: "Khoảng cách nhỏ nhất giữa 2 tâm chòm sao chuẩn liền kề khi chuẩn hóa năng lượng E[|X|²] = 1." },
              { sym: "m", desc: "Số bit chở trong 1 ký tự (BPSK=1, QPSK=2, 16-QAM=4, 64-QAM=6)." },
            ],
            manualSteps: [
              "QPSK đặt 4 tâm tại (±1±j)/√2 → khoảng cách hai tâm kề là 2/√2 = √2 ≈ 1.414.",
              "64-QAM đặt 64 tâm đều trên lưới 8×8 có năng lượng trung bình 42c² = 1 → khoảng cách 2c = 2/√42 ≈ 0.309.",
              "Tỷ số 1.414 / 0.309 ≈ 4.58 lần (~13.2 dB biên độ an toàn hơn cho QPSK!).",
            ],
            repoEvidence: "PUSCHConfig() mặc định tại src/baseline.py:L11 dùng QPSK (m=2 bit/symbol) kèm Gray coding và mã sửa lỗi LDPC R=0.5.",
            pitfalls: [
              "Nhầm SER (tỷ lệ sai cả ký tự) với BER (tỷ lệ sai từng bit): nhờ Gray coding, hai ô kề nhau chỉ khác 1 bit nên ở SNR vừa/cao, BER của QPSK ≈ SER / 2.",
            ],
            quiz: {
              question: "Tại sao ở cùng công suất phát (E[|X|²]=1), 64-QAM nhạy cảm với sai lệch pha CSI hơn hẳn QPSK?",
              options: [
                "Vì 64-QAM không dùng số phức",
                "Vì khoảng cách d_min giữa các tâm 64-QAM nhỏ hơn ~4.6 lần so với QPSK nên chỉ lệch pha nhỏ đã vọt qua ranh giới ô kế bên",
                "Vì 64-QAM không hỗ trợ Gray coding",
                "Vì 64-QAM chỉ phát trên 1 sóng mang",
              ],
              correctIndex: 1,
              explanation: "64 điểm dồn vào cùng vòng năng lượng trung bình 1 khiến các ô quyết định rất chật (d_min ≈ 0.309 vs 1.414 của QPSK).",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Điều chế bậc cao (16-QAM, 64-QAM) truyền nhiều bit mỗi ký tự hơn nhưng khoảng cách giữa các điểm thu hẹp, rất nhạy cảm với nhiễu và sai số ước lượng kênh.",
          "Gray coding gán nhãn sao cho 2 điểm hàng xóm chỉ khác nhau đúng 1 bit, giảm thiệt hại khi điểm thu lọt qua ranh giới.",
        ]}
        teachBack="QPSK chọn an toàn với 4 điểm cách xa nhau cho vùng sóng yếu, còn 64-QAM nhồi 64 điểm sát nhau cho nơi sóng khỏe. Repo chọn QPSK (2 bit/symbol) làm mặc định để tập trung đánh giá hiệu quả ước lượng kênh tại vùng rìa phủ sóng 7–10 dB."
        codeRefs={[{ path: "src/baseline.py:L11-L16", role: "PUSCHConfig() mặc định dùng QPSK (2 bit/symbol) + LDPC R=0.5" }]}
        nextStep="Chương 02B: Ghép 48 sóng mang con trực giao thành tín hiệu OFDM và hiểu Cyclic Prefix."
      />
    </div>
  );
}
