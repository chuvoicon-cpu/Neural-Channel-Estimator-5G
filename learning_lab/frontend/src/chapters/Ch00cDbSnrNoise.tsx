import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useMemo, useState } from "react";
import { ChapterHeader, ChapterSummaryCard, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import { dbToLinear, ebnoToNo, linearToDb } from "../utils/phyMath";
import type { LearningDepth } from "../types";

export function Ch00cDbSnrNoise({ depth, onDepthChange }: { depth: LearningDepth; onDepthChange: (d: LearningDepth) => void }) {
  const [snrDb, setSnrDb] = useState(8.0);
  const [mBits, setMBits] = useState(2);
  const [codeRate, setCodeRate] = useState(0.5);
  const [linPower, setLinPower] = useState(10.0);

  const ebnoLin = dbToLinear(snrDb);
  const esnoLin = ebnoLin * mBits * codeRate;
  const esnoDb = linearToDb(esnoLin);
  const no = ebnoToNo(snrDb, mBits, codeRate);
  const sigma = Math.sqrt(no / 2);

  // Sample QPSK noisy points around (±0.707, ±0.707) with deterministic Box-Muller pattern
  const qpskPoints = useMemo(() => {
    const pts: { x: number; y: number; q: number }[] = [];
    const centers = [
      { x: 0.707, y: 0.707 },
      { x: -0.707, y: 0.707 },
      { x: -0.707, y: -0.707 },
      { x: 0.707, y: -0.707 },
    ];
    for (let i = 0; i < 64; i++) {
      const c = centers[i % 4];
      const u1 = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const u2 = ((Math.sin((i + 7) * 78.233) * 19341.123) % 1 + 1) % 1;
      const r = Math.sqrt(-2 * Math.log(Math.max(u1, 0.01)));
      const nx = sigma * r * Math.cos(2 * Math.PI * u2);
      const ny = sigma * r * Math.sin(2 * Math.PI * u2);
      pts.push({ x: c.x + nx, y: c.y + ny, q: i % 4 });
    }
    return pts;
  }, [sigma]);

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu bản chất thang đo Decibel (dB / dBm), phân biệt rành mạch SNR, Eb/N0, Es/N0, công suất nhiễu No và nhìn tận mắt tác động của nhiễu AWGN lên 4 điểm QPSK."
        dataSourceNote="Toàn bộ công thức bám sát ebno_to_no() tại src/baseline.py:L43-L45."
        source="THEORETICAL_CALCULATION"
        firstSectionId="ch00c-calc"
        prerequisites={["ch00a", "ch00b"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Trong vô tuyến, tín hiệu mạnh có thể gấp 1 tỷ lần tín hiệu yếu. Dùng thang dB biến phép nhân tỷ lần thành phép cộng +90 dB cho gọn mắt. Cứ tăng +3 dB là công suất tăng gấp đôi; −3 dB là giảm một nửa."
        technicalText="Trong repo dùng m=2 (QPSK) và R=0.5 → tích m·R = 1 nên Es/N0 = Eb/N0 và phương sai nhiễu No = 1 / 10^(SNR/10). Khi tăng lên 16-QAM (m=4) với cùng Eb/N0, Es/N0 cao hơn +3 dB và No nhỏ hơn 2 lần."
        researchText="Phát hiện từ docs/repo-analysis.vi.md:L38: CLI của src/evaluate.py gọi tham số là snr_db nhưng truyền thẳng vào ebno_to_no() mặc định (QPSK, R=0.5). Nếu đổi MCS sau này cần cập nhật tham số tương ứng."
      />

      <SectionCard
        id="ch00c-calc"
        title="01 · Máy tính Linear ↔ dB & Khác biệt giữa Eb/N0, Es/N0, No"
        subtitle="Thử thay đổi tỷ số công suất, mức SNR và kiểu điều chế để quan sát độ tán xạ nhiễu AWGN"
        source="THEORETICAL_CALCULATION"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-4 text-xs">
            <div className="font-bold text-[#0f4c81] dark:text-sky-300">Bảng quy đổi nhanh Linear ↔ dB &amp; dBm</div>
            <label className="block">
              <span className="font-mono font-semibold">Thử tỷ số công suất P / P_ref = {linPower.toFixed(2)} lần</span>
              <input type="range" min={0.1} max={100} step={0.1} value={linPower} onChange={(e) => setLinPower(Number(e.target.value))} className="w-full mt-1" />
            </label>
            <KaTeXFormula
              block
              label="Quy đổi tỷ số tuyến tính ↔ Decibel (dB & dBm)"
              latex={String.raw`\begin{aligned}
                \mathrm{dB} &= 10 \log_{10}(${linPower.toFixed(2)}) = \mathbf{${linearToDb(linPower).toFixed(2)}\text{ dB}} \\
                P_{\mathrm{dBm}} &= 10\log_{10}\!\left(\frac{P_{\mathrm{mW}}}{1\text{ mW}}\right)
              \end{aligned}`}
            />
            <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-center">
              <div className="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2"><strong>+3 dB</strong><br />×2 công suất</div>
              <div className="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2"><strong>+10 dB</strong><br />×10 công suất</div>
              <div className="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2"><strong>0 dB</strong><br />1:1 bằng nhau</div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-bold text-emerald-700 dark:text-emerald-400">Quan hệ Eb/N0 → Es/N0 → No trong src/baseline.py</div>
              <div className="grid grid-cols-3 gap-2">
                <label>
                  <span className="font-mono">Eb/N0: {snrDb} dB</span>
                  <input type="range" min={-4} max={18} step={0.5} value={snrDb} onChange={(e) => setSnrDb(Number(e.target.value))} className="w-full mt-1" />
                </label>
                <label>
                  <span>Điều chế (m)</span>
                  <select value={mBits} onChange={(e) => setMBits(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1">
                    <option value={2}>QPSK (2 — Repo)</option>
                    <option value={4}>16-QAM (4)</option>
                    <option value={6}>64-QAM (6)</option>
                  </select>
                </label>
                <label>
                  <span>Code rate R</span>
                  <select value={codeRate} onChange={(e) => setCodeRate(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1">
                    <option value={0.5}>0.5 (Repo)</option>
                    <option value={0.33}>0.33</option>
                    <option value={0.75}>0.75</option>
                  </select>
                </label>
              </div>
              <KaTeXFormula
                block
                variant="highlight"
                label="Liên hệ Eb/N0 → Es/N0 → Phương sai nhiễu No"
                latex={String.raw`\begin{aligned}
                  \frac{E_s}{N_0} &= \frac{E_b}{N_0}\cdot m\cdot R = ${esnoLin.toFixed(2)}\;\big(${esnoDb.toFixed(2)}\text{ dB}\big) \\
                  N_0 &= \frac{1}{10^{${snrDb}/10}\cdot ${mBits}\cdot ${codeRate}} = \mathbf{${no.toFixed(4)}}
                \end{aligned}`}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 flex flex-col items-center">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 mb-1">
                Tác động của AWGN (σ = √(No/2) = {sigma.toFixed(3)}) lên 4 điểm QPSK
              </div>
              <svg viewBox="0 0 280 280" className="w-full max-w-[280px] h-auto">
                <line x1="15" y1="140" x2="265" y2="140" className="stroke-slate-300 dark:stroke-slate-700" strokeDasharray="3 3" />
                <line x1="140" y1="15" x2="140" y2="265" className="stroke-slate-300 dark:stroke-slate-700" strokeDasharray="3 3" />
                {qpskPoints.map((p, idx) => {
                  const cx = 140 + Math.max(-1.6, Math.min(1.6, p.x)) * 75;
                  const cy = 140 - Math.max(-1.6, Math.min(1.6, p.y)) * 75;
                  const crossed = (p.q === 0 && (p.x < 0 || p.y < 0)) || (p.q === 1 && (p.x > 0 || p.y < 0)) || (p.q === 2 && (p.x > 0 || p.y > 0)) || (p.q === 3 && (p.x < 0 || p.y > 0));
                  return <circle key={idx} cx={cx} cy={cy} r="3.2" className={crossed ? "fill-rose-500" : "fill-sky-500/80"} />;
                })}
                {[
                  [0.707, 0.707],
                  [-0.707, 0.707],
                  [-0.707, -0.707],
                  [0.707, -0.707],
                ].map(([cx0, cy0], i) => (
                  <circle key={i} cx={140 + cx0 * 75} cy={140 - cy0 * 75} r="5.5" fill="none" className="stroke-emerald-500" strokeWidth="2" />
                ))}
              </svg>
              <div className="text-[11px] text-slate-500 text-center">
                Vòng xanh = 4 điểm phát gốc; chấm xanh = thu đúng góc phần tư; <span className="text-rose-500 font-semibold">chấm đỏ = nhiễu làm lọt sang góc sai!</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <KpiTile label="No (Công suất nhiễu)" value={no.toFixed(4)} hint={`Tại ${snrDb} dB`} tone="bad" />
              <KpiTile label="σ mỗi trục Re/Im" value={sigma.toFixed(4)} hint="√(No / 2)" tone="accent" />
            </div>
          </div>
        </div>
        <ChartReadingGuide guide={{
          howToRead: `Đọc I theo chiều ngang và Q theo chiều dọc. Mỗi vòng tròn là một symbol QPSK lý tưởng. Hai trục chia hình thành bốn vùng quyết định.`,
          whatToLookFor: `Hạ SNR và tìm các điểm đỏ vượt qua một trục. Tăng lại SNR để xem các cụm thu hẹp quanh tâm phát.`,
          takeaway: `Một điểm lệch tâm vẫn có thể được quyết định đúng. Điểm sang góc phần tư khác biểu thị lỗi symbol trong mô phỏng này.`,
        }} />
      </SectionCard>

      <SectionCard id="ch00c-pedagogy" title="02 · Giải thích & Tự kiểm tra 00C" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Khi số SNR bằng 0 dB nghĩa là tín hiệu và nhiễu mạnh ngang nhau (1:1). Khi SNR âm (−2 dB), tiếng ồn thậm chí to hơn cả tín hiệu! Nhiệm vụ của bộ ước lượng kênh + mã sửa lỗi là nhặt lại thông tin từ đống nhiễu đó.",
            analogy: "dB giống thước đo âm thanh decibel: thì thầm là 30 dB, nói chuyện bình thường là 60 dB, động cơ phản lực 120 dB — chỉ chênh vài chục đơn vị nhưng năng lượng thực tế gấp hàng triệu lần.",
            formulaLatex: String.raw`\mathrm{SNR}_{\mathrm{dB}} = 10\log_{10}\!\left(\frac{P_{\text{signal}}}{P_{\text{noise}}}\right), \qquad N_0 = \frac{1}{10^{\mathrm{Eb/N_0}/10}\cdot m\cdot R}`,
            symbols: [
              { sym: String.raw`E_b/N_0`, desc: "Năng lượng trên mỗi bit thông tin chia cho mật độ phổ công suất nhiễu." },
              { sym: String.raw`E_s/N_0`, desc: "Năng lượng trên mỗi ký tự OFDM (= Eb/N0 × m × R)." },
              { sym: String.raw`N_0`, desc: "Phương sai nhiễu phức AWGN; mỗi trục thực/ảo mang một nửa là No/2." },
            ],
            manualSteps: [
              "Ở 10 dB, QPSK (m=2), R=0.5: 10^(10/10) = 10 → No = 1 / (10 × 2 × 0.5) = 0.1000.",
              "Ở −2 dB: 10^(−0.2) = 0.6310 → No = 1 / 0.6310 = 1.5849 (nhiễu gấp ~1.58 lần tín hiệu!).",
            ],
            repoEvidence: "src/baseline.py:L43-L45 định nghĩa đúng `def ebno_to_no(ebno_db, num_bits_per_symbol=2, coderate=0.5):`.",
            pitfalls: [
              "Cộng trừ số dB theo tuyến tính (nghĩ 16 dB gấp đôi 8 dB — thực tế 16 dB mạnh gấp 10^(0.8) = 6.31 lần 8 dB!).",
            ],
            quiz: {
              question: "Nếu giữ nguyên công suất phát nhưng nhiễu tăng gấp 2 lần, thì SNR tính theo dB thay đổi thế nào?",
              options: ["Giảm 2 dB", "Giảm khoảng 3 dB (≈ 10·log10(0.5))", "Giảm một nửa", "Không đổi"],
              correctIndex: 1,
              explanation: "10·log10(1/2) ≈ −3.01 dB. Quy tắc nhớ nhanh: chia đôi công suất tương ứng giảm ~3 dB.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Thang dB đổi phép nhân/chia công suất khổng lồ thành phép cộng/trừ đơn giản (+3 dB = ×2, +10 dB = ×10).",
          "Trong repo (QPSK m=2, code rate R=0.5), tích m·R = 1 nên Eb/N0, Es/N0 và −10·log10(No) trùng nhau về số học.",
        ]}
        teachBack="Kỹ sư viễn thông dùng dB vì tín hiệu sóng thực tế thay đổi hàng tỷ lần. Ở -2 dB nhiễu mạnh hơn cả tín hiệu; ở 8 dB tín hiệu gấp 6.3 lần nhiễu — đây đúng là vùng rìa phủ sóng mà AI CNN cứu nhiều gói tin nhất."
        codeRefs={[{ path: "src/baseline.py:L43-L45", role: "ebno_to_no(): quy đổi SNR dB sang phương sai nhiễu No" }]}
        nextStep="Chương 00D: Hiểu Scalar, Vector, Matrix, Rank và cách repo biến tensor 7 chiều của Sionna thành [N, 2, 14, 48]."
      />
    </div>
  );
}
