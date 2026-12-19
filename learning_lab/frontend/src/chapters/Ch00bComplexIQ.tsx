import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useState } from "react";
import { ChapterHeader, ChapterSummaryCard, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import { complexDiv, complexMag, complexMul, complexPhaseDeg } from "../utils/phyMath";
import type { LearningDepth } from "../types";

export function Ch00bComplexIQ({ depth, onDepthChange }: { depth: LearningDepth; onDepthChange: (d: LearningDepth) => void }) {
  const [hRe, setHRe] = useState(0.6);
  const [hIm, setHIm] = useState(0.8);
  const [xRe, setXRe] = useState(0.707);
  const [xIm, setXIm] = useState(0.707);
  const [op, setOp] = useState<"mul" | "div">("mul");

  const h = { re: hRe, im: hIm };
  const x = { re: xRe, im: xIm };
  const res = op === "mul" ? complexMul(h, x) : complexDiv(h, x);

  const toSvg = (re: number, im: number) => ({
    cx: 180 + Math.max(-1.6, Math.min(1.6, re)) * 90,
    cy: 165 - Math.max(-1.6, Math.min(1.6, im)) * 90,
  });

  const pH = toSvg(hRe, hIm);
  const pX = toSvg(xRe, xIm);
  const pR = toSvg(res.re, res.im);

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu số phức z = Re + j·Im bằng hình học trực giác: vì sao mỗi ô kênh 5G cần 2 trục I/Q, công thức Euler e^(jθ), số phức liên hợp z* và tác động của phép nhân/chia lên biên độ & pha."
        dataSourceNote="Tính toán số phức thời gian thực (dùng đúng hàm complexMul / complexDiv dùng chung với toàn bộ Lab)."
        source="THEORETICAL_CALCULATION"
        firstSectionId="ch00b-plane"
        prerequisites={["ch00a"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Đừng sợ chữ 'số ảo j'! Hãy coi z = (I, Q) đơn giản là một mũi tên trên mặt phẳng: chiều ngang là I (thực), chiều dọc là Q (ảo). Nhân hai số phức chỉ là: nhân độ dài + cộng góc quay!"
        technicalText="Mọi ô trên lưới OFDM mang hệ số phức H = h_Re + j·h_Im. Tại bộ thu, phép giải điều chế LS chia số phức Y/X = (Y·X*)/|X|² thực chất là xoay ngược góc pha của X về 0."
        researchText="Trong src/models.py, PyTorch ONNX opset 17 dùng float32 nên _to_grid() tách phần thực và phần ảo thành tensor 2 kênh [N, 2, 14, 48] trước khi đưa vào Conv2d/Transformer."
      />

      <SectionCard
        id="ch00b-plane"
        title="01 · Mặt phẳng Số phức I/Q Tương tác & Phép Nhân / Chia Quay Pha"
        subtitle="Chỉnh tọa độ kênh H và tín hiệu X (hoặc nhấp trực tiếp lên mặt phẳng) để xem kết quả Y = H·X hoặc H_LS = Y/X"
        source="THEORETICAL_CALCULATION"
      >
        <div className="grid gap-5 lg:grid-cols-2 items-center">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 flex flex-col items-center">
            <svg
              viewBox="0 0 360 330"
              className="w-full max-w-[360px] h-auto cursor-crosshair select-none"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = ((e.clientX - rect.left) / rect.width) * 360;
                const sy = ((e.clientY - rect.top) / rect.height) * 330;
                setHRe(Number(((sx - 180) / 90).toFixed(2)));
                setHIm(Number(((165 - sy) / 90).toFixed(2)));
              }}
            >
              {/* Unit circle */}
              <circle cx="180" cy="165" r="90" fill="none" className="stroke-slate-200 dark:stroke-slate-800" strokeDasharray="4 4" />
              {/* Axes */}
              <line x1="20" y1="165" x2="340" y2="165" className="stroke-slate-300 dark:stroke-slate-700" />
              <line x1="180" y1="15" x2="180" y2="315" className="stroke-slate-300 dark:stroke-slate-700" />
              <text x="305" y="158" className="fill-slate-500 text-[10px] font-mono">Re (I)</text>
              <text x="186" y="26" className="fill-slate-500 text-[10px] font-mono">Im (Q)</text>

              {/* Vector H */}
              <line x1="180" y1="165" x2={pH.cx} y2={pH.cy} className="stroke-[#0f4c81] dark:stroke-sky-400" strokeWidth="2.5" />
              <circle cx={pH.cx} cy={pH.cy} r="6" className="fill-[#0f4c81] dark:fill-sky-400" />
              <text x={pH.cx + 8} y={pH.cy - 6} className="fill-[#0f4c81] dark:fill-sky-300 text-[11px] font-bold">z₁ (H)</text>

              {/* Vector X */}
              <line x1="180" y1="165" x2={pX.cx} y2={pX.cy} className="stroke-amber-500" strokeWidth="2" strokeDasharray="4 2" />
              <circle cx={pX.cx} cy={pX.cy} r="5" className="fill-amber-500" />
              <text x={pX.cx + 8} y={pX.cy + 12} className="fill-amber-600 dark:fill-amber-300 text-[11px] font-bold">z₂ (X)</text>

              {/* Result Vector */}
              <line x1="180" y1="165" x2={pR.cx} y2={pR.cy} className="stroke-emerald-500" strokeWidth="3" />
              <circle cx={pR.cx} cy={pR.cy} r="6" className="fill-emerald-500" />
              <text x={pR.cx + 8} y={pR.cy - 6} className="fill-emerald-700 dark:fill-emerald-400 text-[11px] font-bold">
                {op === "mul" ? "z₁·z₂" : "z₁/z₂"}
              </text>
            </svg>
            <div className="text-[11px] text-slate-500 mt-1">Nhấp trực tiếp lên mặt phẳng để di chuyển mũi tên xanh z₁ (H)</div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex gap-2">
              <button type="button" onClick={() => setOp("mul")} className={`flex-1 rounded-lg border py-2 font-semibold ${op === "mul" ? "bg-[#0f4c81] text-white border-[#0f4c81]" : "border-slate-200 dark:border-slate-700"}`}>
                Phép nhân z₁ × z₂ (Cộng góc pha)
              </button>
              <button type="button" onClick={() => setOp("div")} className={`flex-1 rounded-lg border py-2 font-semibold ${op === "div" ? "bg-[#0f4c81] text-white border-[#0f4c81]" : "border-slate-200 dark:border-slate-700"}`}>
                Phép chia z₁ ÷ z₂ (Trừ góc pha)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/50 p-3">
              <label>
                <span className="font-mono">Re(z₁) = {hRe.toFixed(2)}</span>
                <input type="range" min={-1.4} max={1.4} step={0.05} value={hRe} onChange={(e) => setHRe(Number(e.target.value))} className="w-full mt-1" />
              </label>
              <label>
                <span className="font-mono">Im(z₁) = {hIm.toFixed(2)}</span>
                <input type="range" min={-1.4} max={1.4} step={0.05} value={hIm} onChange={(e) => setHIm(Number(e.target.value))} className="w-full mt-1" />
              </label>
              <label>
                <span className="font-mono">Re(z₂) = {xRe.toFixed(2)}</span>
                <input type="range" min={-1.4} max={1.4} step={0.05} value={xRe} onChange={(e) => setXRe(Number(e.target.value))} className="w-full mt-1" />
              </label>
              <label>
                <span className="font-mono">Im(z₂) = {xIm.toFixed(2)}</span>
                <input type="range" min={-1.4} max={1.4} step={0.05} value={xIm} onChange={(e) => setXIm(Number(e.target.value))} className="w-full mt-1" />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <KpiTile label="z₁ (Dạng cực Polar)" value={`|${complexMag(h).toFixed(2)}| ∠ ${complexPhaseDeg(h).toFixed(1)}°`} hint={`Liên hợp z₁* = ${hRe.toFixed(2)} ${(-hIm).toFixed(2)}j`} tone="accent" />
              <KpiTile label={op === "mul" ? "Kết quả z₁ × z₂" : "Kết quả z₁ ÷ z₂"} value={`${res.re.toFixed(3)} ${res.im >= 0 ? "+" : ""}${res.im.toFixed(3)}j`} hint={`|${complexMag(res).toFixed(2)}| ∠ ${complexPhaseDeg(res).toFixed(1)}°`} tone="good" />
            </div>

            <div className="space-y-3">
              <KaTeXFormula
                block
                label="Dạng Descartes ↔ Dạng Cực (Euler)"
                latex={String.raw`z = a + jb = |z|\,e^{j\theta} = |z|(\cos\theta + j\sin\theta)`}
              />
              <KaTeXFormula
                block
                variant="highlight"
                label={op === "mul" ? "Phép nhân số phức & Thay số trực tiếp" : "Phép chia số phức & Thay số trực tiếp"}
                latex={String.raw`\begin{aligned}
                  ${
                    op === "mul"
                      ? String.raw`z_1 \cdot z_2 &= |z_1||z_2|\,e^{j(\theta_1+\theta_2)} \\
                  \angle(z_1 z_2) &= \angle z_1 + \angle z_2`
                      : String.raw`\frac{z_1}{z_2} &= \frac{z_1 \cdot z_2^*}{|z_2|^2} \\
                  \angle(z_1 / z_2) &= \angle z_1 - \angle z_2`
                  } \\
                  z_1 ${op === "mul" ? "\\cdot" : "\\div"} z_2 &= \mathbf{${res.re.toFixed(3)} ${res.im >= 0 ? "+" : "-"} ${Math.abs(res.im).toFixed(3)}j} \\
                  &= |${complexMag(res).toFixed(2)}|\angle ${complexPhaseDeg(res).toFixed(1)}^\circ
                \end{aligned}`}
              />
            </div>
          </div>
        </div>
        <ChartReadingGuide guide={{
          howToRead: `Đọc phần thực trên trục ngang và phần ảo trên trục dọc. Độ dài từ gốc tới đầu mũi tên là môđun. Góc tính từ chiều dương trục thực là pha.`,
          whatToLookFor: `Đặt X = 1 + 0j rồi quan sát kết quả trùng với H. Thử X = 0 + 1j và so sánh hai chế độ nhân, chia.`,
          takeaway: `Nhân với j quay vector 90° ngược chiều kim đồng hồ. Chia cho j quay 90° theo chiều ngược lại. Cả hai giữ nguyên độ dài.`,
        }} />
      </SectionCard>

      <SectionCard id="ch00b-pedagogy" title="02 · Giải thích & Tự kiểm tra 00B" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Khi sóng đi qua tòa nhà, nó bị giảm độ mạnh (nhân biên độ) và bị trễ pha (xoay góc). Số phức sinh ra đúng để làm cả hai phép đó bằng 1 phép nhân duy nhất!",
            analogy: "Trên đồng hồ, nhân với số phức có độ dài 0.8 và góc 30° giống như bóp ngắn kim đồng hồ còn 80% và vặn kim tiến thêm 30°.",
            formulaLatex: String.raw`(a+jb)(c+jd) = (ac-bd) + j(ad+bc), \qquad z^* = a - jb`,
            symbols: [
              { sym: String.raw`j`, desc: "Đơn vị ảo với quy ước j² = −1 (ứng với góc xoay +90° ngược chiều kim đồng hồ)." },
              { sym: String.raw`z^*`, desc: "Số phức liên hợp (đổi dấu phần ảo) — góc pha xoay ngược lại −θ." },
            ],
            manualSteps: [
              "Cho z₁ = 0.6 + 0.8j → biên độ |z₁| = √(0.6² + 0.8²) = √1 = 1.0, pha ∠z₁ = 53.1°.",
              "Nếu phát tín hiệu hoa tiêu X = 0.707 + 0.707j (góc 45°, |X|=1), sóng nhận được H·X có góc 53.1° + 45° = 98.1°.",
              "Để khôi phục H = Y/X, bộ thu nhân Y với liên hợp X* (góc −45°) → góc quay về đúng 53.1°!",
            ],
            repoEvidence: "Toàn bộ tensor kênh của Sionna là số phức, được src/models.py tách thành cặp [Re, Im] bằng torch.stack([flat.real, flat.imag], dim=1).",
            pitfalls: [
              "Quên đổi dấu − khi nhân phần ảo với phần ảo: (jb)(jd) = j²bd = −bd.",
            ],
            quiz: {
              question: "Nếu hệ số kênh là H = 0.6 + 0.8j, giá trị biên độ |H| và số phức liên hợp H* lần lượt là:",
              options: ["|H| = 1.4 và H* = −0.6 + 0.8j", "|H| = 1.0 và H* = 0.6 − 0.8j", "|H| = 0.2 và H* = 0.8 + 0.6j", "|H| = 1.0 và H* = 0.6 + 0.8j"],
              correctIndex: 1,
              explanation: "|H| = √(0.36 + 0.64) = 1.0; liên hợp đổi dấu phần ảo thành 0.6 − 0.8j.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Số phức gói trọn Biên độ |z| (trục dài) và Pha ∠z (góc quay) vào cặp số thực (Re, Im).",
          "Phép chia số phức Y/X trong ước lượng LS dùng số phức liên hợp X* để xoay ngược góc pha của hoa tiêu X về 0.",
        ]}
        teachBack="Viễn thông dùng số phức vì sóng không chỉ mạnh hay yếu mà còn có độ lệch pha. Nhờ công thức Euler, sự méo của kênh vô tuyến biến thành phép nhân phức giản đơn, và mạng AI chỉ cần xử lý 2 lớp số thực (Re, Im) là đủ giữ trọn thông tin sóng."
        codeRefs={[{ path: "src/models.py:L16-L25", role: "_to_grid() & _from_grid(): tách/ghép số phức thành 2 kênh float32" }]}
        nextStep="Chương 00C: Tại sao kỹ sư 5G lúc nào cũng nói '8 dB', '-2 dB' và công thức biến nó thành phương sai nhiễu No."
      />
    </div>
  );
}
