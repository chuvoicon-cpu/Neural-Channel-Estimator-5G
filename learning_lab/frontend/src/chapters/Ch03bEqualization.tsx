import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useMemo, useState } from "react";
import { ChapterHeader, ChapterSummaryCard, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import type { LearningDepth } from "../types";

export function Ch03bEqualization({ depth, onDepthChange }: { depth: LearningDepth; onDepthChange: (d: LearningDepth) => void }) {
  const [hMag, setHMag] = useState(0.4);
  const [snrDb, setSnrDb] = useState(8.0);
  const [csiErrVar, setCsiErrVar] = useState(0.02);

  const no = 1 / 10 ** (snrDb / 10);
  const wZf = hMag > 0.02 ? 1 / hMag : 50;
  const wLmmse = hMag / (hMag * hMag + no + csiErrVar);

  const zfNoiseAmp = wZf * wZf;
  const lmmseNoiseAmp = wLmmse * wLmmse;

  // Illustrative post-equalization QPSK scatter around (±0.707, ±0.707)
  const scatter = useMemo(() => {
    const centers = [
      { x: 0.707, y: 0.707 },
      { x: -0.707, y: 0.707 },
      { x: -0.707, y: -0.707 },
      { x: 0.707, y: -0.707 },
    ];
    const sigPre = Math.sqrt(no / 2);
    const sigZf = sigPre * wZf;
    const sigLmmse = sigPre * wLmmse;
    const pts: { preX: number; preY: number; zfX: number; zfY: number; lmX: number; lmY: number }[] = [];
    for (let i = 0; i < 40; i++) {
      const c = centers[i % 4];
      const u1 = ((Math.sin(i * 15.13 + hMag * 9) * 43758.5) % 1 + 1) % 1;
      const u2 = ((Math.sin((i + 5) * 47.7 + snrDb) * 19341.3) % 1 + 1) % 1;
      const r = Math.sqrt(-2 * Math.log(Math.max(u1, 0.01)));
      const gx = r * Math.cos(2 * Math.PI * u2);
      const gy = r * Math.sin(2 * Math.PI * u2);
      // Channel attenuates by hMag & rotates by 40 deg before equalization
      const rot = (40 * Math.PI) / 180;
      const attX = hMag * (c.x * Math.cos(rot) - c.y * Math.sin(rot)) + sigPre * gx;
      const attY = hMag * (c.x * Math.sin(rot) + c.y * Math.cos(rot)) + sigPre * gy;
      // Equalizer brings phase back to center:
      const shrink = (hMag * hMag) / (hMag * hMag + no + csiErrVar);
      pts.push({
        preX: attX,
        preY: attY,
        zfX: c.x + sigZf * gx,
        zfY: c.y + sigZf * gy,
        lmX: shrink * c.x + sigLmmse * gx,
        lmY: shrink * c.y + sigLmmse * gy,
      });
    }
    return pts;
  }, [hMag, no, wZf, wLmmse, csiErrVar, snrDb]);

  // Illustrative soft LLR calculation for a sample received x_hat_re
  const sampleRe = 0.45;
  const llrExample = (4 * sampleRe) / Math.max(no + csiErrVar, 1e-4);

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu chuyện gì xảy ra SAU khi có kênh ước lượng h_hat: cân bằng kênh Zero Forcing (ZF) vs LMMSE, hiện tượng khuếch đại nhiễu ở hõm sâu, độ bất định err_var, xác suất mềm LLR cho bộ giải mã LDPC/CRC và lý do MSE kênh giảm chưa chắc BLER giảm tương ứng."
        dataSourceNote="Tính toán lý thuyết chuẩn hóa theo mô hình bộ dò LMMSE của Sionna PUSCHReceiver & src/models.py."
        source="THEORETICAL_CALCULATION"
        firstSectionId="ch03b-eq"
        prerequisites={["ch02a", "ch03"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Biết đường bị lún sâu (|H|=0.2) rồi sửa bằng cách nhân bù lên 5 lần (Zero Forcing) sẽ vô tình khuếch đại cả ổ gà nhiễu lên 25 lần! LMMSE thông minh hơn: biết cộng thêm mức nhiễu No + err_var vào mẫu số để cân bằng êm ái nhất."
        technicalText="Trọng số LMMSE dùng cả kênh ước lượng h_hat lẫn phương sai sai số err_var. Sau khi dò ra ký tự cân bằng, bộ tách mềm tính LLR (Log-Likelihood Ratio) đẩy vào bộ giải mã LDPC và kiểm tra CRC để tính BLER."
        researchText="Phát hiện từ docs/repo-analysis.vi.md:L21: _BaseNeuralEstimator trả lại nguyên err_var của LS thô cho PUSCHReceiver, dù sai số kênh thật của h_CNN đã giảm tới 67%! Việc lệch err_var này lý giải một phần tại sao tỉ lệ giảm MSE không đổi thẳng thành cùng tỉ lệ giảm BLER."
      />

      <SectionCard
        id="ch03b-eq"
        title="01 · Chòm sao Trước & Sau Cân bằng ZF vs LMMSE + Phóng đại Nhiễu ở Hõm sâu"
        subtitle="Thử kéo biên độ kênh |H| xuống nhỏ (hõm sâu 0.2) để tận mắt thấy Zero Forcing nổ nhiễu còn LMMSE vẫn kiểm soát được"
        source="THEORETICAL_CALCULATION"
      >
        <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3.5 text-xs mb-4">
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Biên độ kênh |H|:</span><span>{hMag.toFixed(2)}</span></div>
            <input type="range" min={0.15} max={1.2} step={0.05} value={hMag} onChange={(e) => setHMag(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>SNR (dB):</span><span>{snrDb.toFixed(1)} dB</span></div>
            <input type="range" min={0} max={16} step={0.5} value={snrDb} onChange={(e) => setSnrDb(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>err_var truyền cho LMMSE:</span><span>{csiErrVar.toFixed(3)}</span></div>
            <input type="range" min={0} max={0.2} step={0.005} value={csiErrVar} onChange={(e) => setCsiErrVar(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { title: "1. Trước cân bằng (Thu thô Y)", keyX: "preX" as const, keyY: "preY" as const, cls: "fill-amber-500/80", desc: "Xoay pha 40° và thu nhỏ theo |H|." },
            { title: "2. Zero Forcing (1 / h_hat)", keyX: "zfX" as const, keyY: "zfY" as const, cls: "fill-rose-500/80", desc: `Khuếch đại công suất nhiễu ${zfNoiseAmp.toFixed(1)}×!` },
            { title: "3. LMMSE (Repo PUSCHReceiver)", keyX: "lmX" as const, keyY: "lmY" as const, cls: "fill-emerald-500/85", desc: `Hệ số khuếch đại nhiễu chỉ ${lmmseNoiseAmp.toFixed(2)}×.` },
          ].map((box) => (
            <div key={box.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 flex flex-col items-center">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{box.title}</div>
              <svg viewBox="0 0 220 220" className="w-full max-w-[220px] h-auto">
                <line x1="10" y1="110" x2="210" y2="110" className="stroke-slate-200 dark:stroke-slate-800" />
                <line x1="110" y1="10" x2="110" y2="210" className="stroke-slate-200 dark:stroke-slate-800" />
                {scatter.map((p, idx) => (
                  <circle key={idx} cx={110 + Math.max(-1.6, Math.min(1.6, p[box.keyX])) * 60} cy={110 - Math.max(-1.6, Math.min(1.6, p[box.keyY])) * 60} r="2.8" className={box.cls} />
                ))}
                {[[0.707, 0.707], [-0.707, 0.707], [-0.707, -0.707], [0.707, -0.707]].map(([x0, y0], i) => (
                  <circle key={i} cx={110 + x0 * 60} cy={110 - y0 * 60} r="4.5" fill="none" className="stroke-[#0f4c81] dark:stroke-sky-400" strokeWidth="1.5" />
                ))}
              </svg>
              <div className="text-[11px] text-slate-500 text-center">{box.desc}</div>
            </div>
          ))}
        </div>
        <ChartReadingGuide guide={{
          howToRead: `Ba hình dùng cùng hệ trục I/Q. Vòng tròn đánh dấu điểm QPSK lý tưởng. Đọc từ trái sang phải để so tín hiệu thu, ZF và LMMSE.`,
          whatToLookFor: `Giảm |H| rồi quan sát độ phân tán và khoảng cách từ mỗi cụm đến gốc tọa độ. Các điểm vượt khung được ghim ở mép.`,
          takeaway: `ZF có thể khuếch đại nhiễu khi kênh yếu. LMMSE có thể kéo cụm về gốc. Cần xem thêm lỗi quyết định để đánh giá hiệu quả giải mã.`,
        }} />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mt-4">
          <KpiTile label="Trọng số ZF (1/|H|)" value={wZf.toFixed(2)} hint={`Công suất nhiễu ×${zfNoiseAmp.toFixed(1)}`} tone={zfNoiseAmp > 5 ? "bad" : "neutral"} />
          <KpiTile label="Trọng số LMMSE" value={wLmmse.toFixed(3)} hint={`Công suất nhiễu ×${lmmseNoiseAmp.toFixed(2)}`} tone="good" />
          <KpiTile label="LLR mềm ví dụ (x̂_Re=0.45)" value={llrExample.toFixed(2)} hint="Độ tin cậy gửi sang bộ giải mã LDPC" tone="accent" />
          <KpiTile label="Bước cuối Transport Block" value="LDPC → CRC → BLER" hint="CRC sai ≥ 1 bit → cả block tính lỗi" />
        </div>

        <div className="mt-4">
          <KaTeXFormula
            block
            variant="highlight"
            label="Trọng số bộ dò LMMSE & Tỷ số Log-Likelihood mềm (LLR)"
            latex={String.raw`\begin{aligned}
              W_{\mathrm{LMMSE}} &= \frac{\hat{h}^*}{|\hat{h}|^2 + N_0 + \mathrm{err\_var}} = \mathbf{${wLmmse.toFixed(3)}} \\[6pt]
              \mathrm{LLR}(b) &= \ln\frac{P(b=0\mid \hat{x})}{P(b=1\mid \hat{x})}
            \end{aligned}`}
            caption="Vì sao MSE giảm 70% nhưng BLER chưa chắc giảm 70%? Do đường BLER của LDPC dốc kiểu 'thác đổ' và do repo giữ nguyên err_var lớn của LS thô."
          />
        </div>
      </SectionCard>

      <SectionCard id="ch03b-pedagogy" title="02 · Giải thích & Tự kiểm tra 03B" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Ước lượng kênh h_hat mới là một nửa trận chiến: bộ thu còn phải dùng h_hat để đảo ngược méo sóng (Equalization) và tính xem từng bit tin cậy cỡ nào (Soft Bits / LLR) trước khi bộ giải mã LDPC kết luận Transport Block đúng hay lỗi CRC.",
            analogy: "Thay vì trả lời cộc lốc 'Có' hoặc 'Không' (Hard bit 0/1), Soft LLR giống việc nói 'Tôi chắc 95% đó là số 1' hoặc 'Tôi chỉ đoán 52% thôi' — giúp bộ giải mã LDPC biết bit nào nên tin và bit nào cần sửa nhờ kiểm tra chẵn lẻ.",
            formulaLatex: String.raw`\mathrm{SNR}_{\mathrm{eff}} = \frac{|\hat{h}|^2}{N_0 + \mathrm{err\_var}}`,
            symbols: [
              { sym: String.raw`W_{\mathrm{ZF}}`, desc: "Cân bằng đảo nghịch trực tiếp 1/h_hat — nổ nhiễu khi |h| → 0." },
              { sym: String.raw`\mathrm{LLR}`, desc: "Log-Likelihood Ratio — số dương càng lớn càng chắc bit = 0 (hoặc 1 tùy quy ước)." },
              { sym: String.raw`\mathrm{CRC}`, desc: "Mã kiểm tra vòng cuối Transport Block — sót 1 bit lỗi là CRC fail → tăng BLER." },
            ],
            manualSteps: [
              "Ở hõm sâu |H| = 0.25 và No = 0.1585 (8 dB), err_var = 0.02.",
              "Hệ số ZF = 1 / 0.25 = 4.0 → công suất nhiễu bị phóng đại 4² = 16 lần!",
              "Hệ số LMMSE = 0.25 / (0.0625 + 0.1585 + 0.02) = 0.25 / 0.241 = 1.04 → chỉ khuếch đại 1.08×!",
            ],
            repoEvidence: "Sionna PUSCHReceiver kết hợp Channel Estimator → LMMSE Detector → Mapper/Demapper Soft LLR → LDPC5GDecoder để tính (b_hat != b).any(-1).",
            pitfalls: [
              "Đồng nhất hóa trực tiếp % giảm MSE với % giảm BLER mà bỏ qua tính phi tuyến của bộ giải mã LDPC và tham số err_var.",
            ],
            quiz: {
              question: "Tại sao bộ dò LMMSE ít bị khuếch đại nhiễu hơn Zero Forcing ở các sóng mang rơi vào hõm sâu |H| nhỏ?",
              options: [
                "Vì LMMSE bỏ qua toàn bộ sóng mang yếu",
                "Vì LMMSE cộng thêm (No + err_var) ở mẫu số nên trọng số không tiến ra vô cực khi |H| → 0",
                "Vì LMMSE không dùng số phức",
                "Vì LMMSE chạy trước bước DM-RS",
              ],
              correctIndex: 1,
              explanation: "Mẫu số |H|² + No + err_var giúp trọng số luôn bị chặn trên ngay cả khi kênh truyền tụt sâu.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "LMMSE chặn đứng thảm họa phóng đại nhiễu của Zero Forcing tại các hõm suy hao sâu bằng cách điều chuẩn theo (No + err_var).",
          "Soft LLR kết hợp giải mã LDPC tạo ra đường cong BLER dốc kiểu thác đổ; vì vậy giảm MSE kênh không tự động chuyển thành cùng tỷ lệ giảm BLER.",
        ]}
        teachBack="Sau khi AI làm sạch bản đồ kênh h_hat, bộ dò LMMSE mới thực sự đảo méo để khôi phục tin nhắn, nhưng giữ thêm ngưỡng an toàn No + err_var để không khuếch đại nhiễu ở hõm sâu rồi xuất xác suất mềm LLR cho bộ sửa lỗi LDPC."
        codeRefs={[{ path: "src/models.py:L27-L32", role: "Truyền (h_hat, err_var) về cho Sionna PUSCHReceiver LMMSE" }]}
        nextStep="Level 3 — Chương 04A: Bước vào Deep Learning từ con số 0 với Mini Neural Network Playground!"
      />
    </div>
  );
}
