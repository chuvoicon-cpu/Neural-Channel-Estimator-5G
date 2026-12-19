import { useEffect, useState } from "react";
import { postLsTrace } from "../api";
import type { LsTraceResponse } from "../types";
import { ChapterHeader, ChapterSummaryCard, CodeAccordion, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { PlaybackControls } from "../components/PlaybackControls";
import { PlotlyChart } from "../components/PlotlyChart";
import { LessonFlow5G } from "../components/LessonFlow5G";
import { complexAdd, complexDiv, complexMul } from "../utils/phyMath";

export function Ch03LsResidual({ dark = false }: { dark?: boolean }) {
  const [bucket, setBucket] = useState<"low" | "mid" | "high">("mid");
  const [sym, setSym] = useState(2);
  const [sc, setSc] = useState(12);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1300);
  const [trace, setTrace] = useState<LsTraceResponse | null>(null);

  // Interactive hand-calculation sandbox: user edits X, H, W and sees Y = H*X + W and H_LS = Y*X*/|X|^2
  const [xRe, setXRe] = useState(0.707);
  const [xIm, setXIm] = useState(0.707);
  const [hRe, setHRe] = useState(0.8);
  const [hIm, setHIm] = useState(-0.4);
  const [wRe, setWRe] = useState(0.12);
  const [wIm, setWIm] = useState(-0.08);

  const yHand = complexAdd(complexMul({ re: hRe, im: hIm }, { re: xRe, im: xIm }), { re: wRe, im: wIm });
  const hLsHand = complexDiv(yHand, { re: xRe, im: xIm });
  const xMag2 = xRe * xRe + xIm * xIm;
  const lsErrHand = 0.5 * ((hLsHand.re - hRe) ** 2 + (hLsHand.im - hIm) ** 2);

  useEffect(() => {
    let active = true;
    postLsTrace({ bucket, sample_idx: 0, symbol_idx: sym, subcarrier_idx: sc })
      .then((res) => { if (active) setTrace(res); })
      .catch(() => {});
    return () => { active = false; };
  }, [bucket, sym, sc]);

  const step = trace?.steps[stepIdx] ?? trace?.steps[0];

  return (
    <div className="space-y-7">
      <ChapterHeader
        objective="Hiểu trọn vẹn 7 bước từ ký tự hoa tiêu DM-RS → phép chia số phức LS = (Y·X*)/|X|² → chênh lệch nội suy Nearest (nn) vs Linear (lin) → cộng phần dư h_hat = h_LS + Δh và đối chiếu MSE giữa LS, CNN và Transformer."
        dataSourceNote="Truy xuất giá trị thật tại từng ô (Symbol, Subcarrier) từ fixture Sionna và đầu ra ONNX CNN + Transformer."
        source="SIONNA_FIXTURE"
        firstSectionId="ch03-math"
      />

      <SectionCard
        id="ch03-math"
        title="01 · Công thức Least Squares (LS), Phép chia Số phức & Học Phần dư"
        subtitle="Đọc công thức trước khi chạy animation 7 bước bên dưới"
        source="THEORETICAL_CALCULATION"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <KaTeXFormula
            block
            label="Bước A · Ước lượng LS tại hoa tiêu DM-RS"
            latex={String.raw`\hat{H}_{\mathrm{LS}} = \frac{Y}{X} = \frac{Y \cdot X^*}{|X|^2} = H + \frac{W \cdot X^*}{|X|^2}`}
            caption="Nhân tử số và mẫu số với số phức liên hợp X* = a − bj biến phép chia thành phép nhân gọn, nhưng toàn bộ nhiễu W lọt thẳng vào ước lượng kênh."
          />
          <KaTeXFormula
            block
            variant="highlight"
            label="Bước B · Residual Refiner & Hàm mất mát MSE"
            latex={String.raw`\begin{aligned}
              \hat{h}_{\mathrm{Re}} &= h_{\mathrm{LS,Re}} + \Delta h_{\mathrm{Re}} \\
              \hat{h}_{\mathrm{Im}} &= h_{\mathrm{LS,Im}} + \Delta h_{\mathrm{Im}} \\
              \mathrm{MSE} &= \frac{1}{2N}\sum \Big[(\hat{h}_{\mathrm{Re}} - h_{\mathrm{Re}})^2 + (\hat{h}_{\mathrm{Im}} - h_{\mathrm{Im}})^2\Big]
            \end{aligned}`}
            caption="Mạng chỉ học phần bù Δh quanh 0 để kéo h_LS lại gần kênh thật h."
          />
        </div>
      </SectionCard>

      <SectionCard
        id="ch03-stepper"
        title="02 · Trình phát 7 Bước Biến đổi Số liệu tại Ô (Symbol, Subcarrier)"
        subtitle="Các bước 2 và 4 dựng lại pilot, tín hiệu thu và nội suy để minh họa. LS và CSI lấy từ fixture, phần dư do ONNX tính."
        source="ILLUSTRATIVE_EXAMPLE"
      >
        <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 text-xs mb-4">
          <label className="block">
            <span className="font-semibold">Mức SNR</span>
            <select value={bucket} onChange={(e) => setBucket(e.target.value as "low" | "mid" | "high")} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5">
              <option value="low">Low (-2 dB)</option>
              <option value="mid">Mid (8 dB)</option>
              <option value="high">High (14 dB)</option>
            </select>
          </label>
          <label className="block">
            <span className="font-semibold">OFDM Symbol s = {sym}</span>
            <input type="range" min={0} max={13} value={sym} onChange={(e) => setSym(Number(e.target.value))} className="w-full mt-2.5" />
          </label>
          <label className="block">
            <span className="font-semibold">Subcarrier f = {sc}</span>
            <input type="range" min={0} max={47} value={sc} onChange={(e) => setSc(Number(e.target.value))} className="w-full mt-2.5" />
          </label>
        </div>

        {trace && step && (
          <div className="space-y-4">
            <PlaybackControls
              step={stepIdx}
              total={trace.steps.length}
              playing={playing}
              speedMs={speedMs}
              onStep={setStepIdx}
              onTogglePlay={() => setPlaying((p) => !p)}
              onSpeedChange={setSpeedMs}
              stepLabel={`Ô (s=${sym}, f=${sc})`}
            />

            <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-7">
              {trace.steps.map((s, idx) => (
                <button
                  key={s.step_index}
                  type="button"
                  onClick={() => { setPlaying(false); setStepIdx(idx); }}
                  className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                    stepIdx === idx
                      ? "bg-[#0f4c81] text-white border-[#0f4c81] dark:bg-sky-500 dark:text-slate-950"
                      : idx < stepIdx
                      ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  }`}
                >
                  {s.title}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 text-xs">
              <strong>Minh bạch cấu trúc Fixture:</strong> {trace.reconstruction_note}{" "}
              <span className="font-mono text-slate-600 dark:text-slate-300">(Xem thêm script <code className="font-semibold">service/fixtures/gen_extended_fixtures.py</code> để sinh cả lưới x, y, err_var khi máy có Sionna).</span>
            </div>

            <div className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/40 dark:bg-sky-950/20 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">{step.title}</h3>
                <span className="font-mono text-xs text-slate-500">{step.code_ref}</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{step.explanation}</p>
              <KaTeXFormula block label={`Phép tính tại bước ${step.step_index + 1}/7`} latex={step.formula_latex} />
              <div className="flex flex-wrap gap-2 text-xs font-mono">
                {Object.entries(step.values).map(([k, v]) => (
                  <span key={k} className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1">
                    {k} = <strong>{v}</strong>
                  </span>
                ))}
              </div>
            </div>

            <PlotlyChart
              dark={dark}
              height={300}
              data={[
                { type: "scatter", mode: "lines", name: "Kênh thật h_perfect", x: trace.interpolation_demo.subcarriers, y: trace.interpolation_demo.perfect, line: { color: "#10b981", width: 3 } },
                { type: "scatter", mode: "markers", name: "Điểm đo Pilot DM-RS", x: trace.interpolation_demo.pilot_indices, y: trace.interpolation_demo.pilot_values, marker: { color: "#0f4c81", size: 9 } },
                { type: "scatter", mode: "lines", name: "Nội suy Láng giềng gần nhất (nn — bậc thang)", x: trace.interpolation_demo.subcarriers, y: trace.interpolation_demo.nearest, line: { color: "#ef4444", width: 2, shape: "hv" } },
                { type: "scatter", mode: "lines", name: "Nội suy Tuyến tính (lin — nối thẳng)", x: trace.interpolation_demo.subcarriers, y: trace.interpolation_demo.linear, line: { color: "#f59e0b", width: 2, dash: "dash" } },
              ]}
              layout={{
                title: `Minh họa Chênh lệch Nội suy: Nearest-Neighbor (nn) vs Linear (lin) — 16 Subcarriers đầu`,
                xaxis: { title: "Subcarrier (0 → 15)" },
                yaxis: { title: "Phần thực h_Re" },
              }}
              guide={{
                howToRead: "Các chấm xanh dương lớn là vị trí có hoa tiêu DM-RS đo trực tiếp; giữa chúng là các ô dữ liệu phải đoán lại bằng nội suy. Đường đỏ bậc thang là kiểu 'nn' (mặc định của PUSCHLSChannelEstimator), đường đứt cam là kiểu 'lin' (mặc định của PUSCHReceiver).",
                whatToLookFor: "Để ý các bước bậc thang của đường đỏ (nn) tạo ra góc vuông gãy khúc so với đường cong mượt màu xanh lá — mạng CNN phải sửa cả nhiễu AWGN lẫn vết bậc thang nội suy này.",
                takeaway: "Theo docs/repo-analysis.vi.md:L20, vì baseline dùng 'lin' còn nhánh neural dùng 'nn', muốn so sánh công bằng tuyệt đối trong nghiên cứu tiếp theo cần đối chứng đủ 3 nhánh: LS-lin, LS-nn và LS-nn + Refiner.",
              }}
            />
          </div>
        )}

        <div className="mt-4">
          <CodeAccordion path="src/models.py" start={6} end={34} />
        </div>
      </SectionCard>

      <SectionCard
        id="ch03-hand-calc"
        title="03 · Tự Thay Số Tính Tay: Y = H·X + W và H_LS = (Y·X*) / |X|²"
        subtitle="Chỉnh giá trị hoa tiêu X, kênh thật H và nhiễu W để tự kiểm chứng phép chia số phức của LS"
        source="THEORETICAL_CALCULATION"
      >
        <div className="grid gap-3 sm:grid-cols-3 text-xs mb-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3 space-y-2">
            <div className="font-bold text-[#0f4c81] dark:text-sky-300">1. Ký tự hoa tiêu X</div>
            <label className="block"><span>Re(X) = {xRe.toFixed(3)}</span><input type="range" min={-1} max={1} step={0.05} value={xRe} onChange={(e) => setXRe(Number(e.target.value))} className="w-full" /></label>
            <label className="block"><span>Im(X) = {xIm.toFixed(3)}</span><input type="range" min={-1} max={1} step={0.05} value={xIm} onChange={(e) => setXIm(Number(e.target.value))} className="w-full" /></label>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3 space-y-2">
            <div className="font-bold text-emerald-700 dark:text-emerald-400">2. Kênh thật H</div>
            <label className="block"><span>Re(H) = {hRe.toFixed(2)}</span><input type="range" min={-1.5} max={1.5} step={0.05} value={hRe} onChange={(e) => setHRe(Number(e.target.value))} className="w-full" /></label>
            <label className="block"><span>Im(H) = {hIm.toFixed(2)}</span><input type="range" min={-1.5} max={1.5} step={0.05} value={hIm} onChange={(e) => setHIm(Number(e.target.value))} className="w-full" /></label>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3 space-y-2">
            <div className="font-bold text-rose-700 dark:text-rose-400">3. Nhiễu AWGN W</div>
            <label className="block"><span>Re(W) = {wRe.toFixed(2)}</span><input type="range" min={-0.6} max={0.6} step={0.02} value={wRe} onChange={(e) => setWRe(Number(e.target.value))} className="w-full" /></label>
            <label className="block"><span>Im(W) = {wIm.toFixed(2)}</span><input type="range" min={-0.6} max={0.6} step={0.02} value={wIm} onChange={(e) => setWIm(Number(e.target.value))} className="w-full" /></label>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <KpiTile label="Tín hiệu thu Y = H·X + W" value={`${yHand.re.toFixed(3)} ${yHand.im >= 0 ? "+" : ""}${yHand.im.toFixed(3)}j`} hint={`|X|² = ${xMag2.toFixed(3)}`} />
          <KpiTile label="Ước lượng H_LS = Y·X*/|X|²" value={`${hLsHand.re.toFixed(3)} ${hLsHand.im >= 0 ? "+" : ""}${hLsHand.im.toFixed(3)}j`} hint={`So với H thật: ${hRe.toFixed(2)} ${hIm >= 0 ? "+" : ""}${hIm.toFixed(2)}j`} tone="accent" />
          <KpiTile label="Bình phương sai số SE_LS" value={lsErrHand.toFixed(5)} hint="Khi W=0 thì SE_LS = 0 tuyệt đối!" tone={lsErrHand > 0.02 ? "bad" : "good"} />
        </div>
      </SectionCard>

      <SectionCard id="ch03-pedagogy" title="03 · Giải thích Chuyên sâu & Tự kiểm tra Chương 03" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition:
              "Nếu biết bên phát gửi chữ 'A' (pilot DM-RS) mà bên thu nhận được '0.8A + nhiễu', ta chỉ việc lấy tín hiệu thu chia cho 'A' là ra ngay độ méo của kênh (Least Squares). Sau đó mạng neural học phần bù Δh để trừ đi phần nhiễu còn sót lại.",
            analogy:
              "Giống như chỉnh sửa một bức ảnh đã chụp rõ khung cảnh nhưng bị nhiễu hạt trong đêm tối: bạn không vẽ lại bức ảnh từ giấy trắng, mà chỉ tạo lớp 'mặt nạ khử hạt' (Δh) cộng đè lên ảnh gốc.",
            formulaLatex: String.raw`\hat{H}_{\mathrm{LS}} = \frac{Y}{X} = H + \frac{W}{X}, \qquad \hat{H} = \hat{H}_{\mathrm{LS}} + f_\theta(\hat{H}_{\mathrm{LS}})`,
            symbols: [
              { sym: "X", desc: "Tín hiệu hoa tiêu DM-RS đã biết trước cả hai đầu phát/thu." },
              { sym: "X^*", desc: "Số phức liên hợp của X (đổi dấu phần ảo)." },
              { sym: String.raw`\Delta h`, desc: "Phần hiệu chỉnh (residual) do CNN hoặc Transformer xuất ra." },
              { sym: String.raw`\mathrm{err\_var}`, desc: "Phương sai sai số ước lượng truyền tiếp sang bộ dò LMMSE (repo giữ nguyên từ LS)." },
            ],
            manualSteps: [
              "Giả sử tại 1 ô pilot, h_LS = +0.5200 − 0.3100j trong khi kênh thật h = +0.4800 − 0.2900j.",
              "Sai số ban đầu: e_Re = +0.0400, e_Im = −0.0200 → SE_LS = 0.5 × (0.04² + 0.02²) = 0.00100.",
              "CNN dự đoán phần bù Δh = −0.0350 + 0.0180j → h_hat = +0.4850 − 0.2920j.",
              "Sai số sau CNN: e_Re = +0.0050, e_Im = −0.0020 → SE_CNN = 0.5 × (0.005² + 0.002²) = 0.0000145 (giảm 98.5%!).",
            ],
            repoEvidence:
              "Hàm _BaseNeuralEstimator.forward() tại src/models.py:L27-L32 trả về (h_hat, err_var), trong đó h_hat = _from_grid(grid + delta, shape) còn err_var giữ nguyên của self.ls_estimator.",
            pitfalls: [
              "Quên rằng err_var vẫn là phương sai của LS thô: bộ dò LMMSE phía sau có thể hơi 'thận trọng' quá mức vì không biết kênh h_hat đã sạch hơn nhiều.",
              "Quên sự khác biệt nội suy 'lin' (baseline) vs 'nn' (neural wrapper) khi giải thích mức tăng BLER.",
            ],
            quiz: {
              question: "Trong _BaseNeuralEstimator.forward() (src/models.py), đại lượng err_var đưa sang bộ dò LMMSE được lấy từ đâu?",
              options: [
                "Mạng CNN dự đoán thêm kênh thứ 3 cho err_var",
                "Tính trực tiếp từ kênh thật h_perfect",
                "Giữ nguyên err_var trả về từ self.ls_estimator(y, no)",
                "Gán cố định bằng 0.0",
              ],
              correctIndex: 2,
              explanation: "Dòng 28 và 32 của src/models.py lấy err_var trực tiếp từ self.ls_estimator(y, no) và trả nguyên trạng về cho PUSCHReceiver.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "LS chia tín hiệu thu cho hoa tiêu DM-RS bằng nhân số phức liên hợp (Y·X*)/|X|² nên giữ nguyên nhiễu trắng ở SNR thấp.",
          "Cả CNN và Transformer đều là Residual Refiner: h_hat = h_LS + Δh, chỉ cần học phần bù nhỏ thay vì học lại toàn bộ kênh.",
          "Minh bạch 2 chi tiết kỹ thuật quan trọng từ mã nguồn: chênh lệch nội suy lin vs nn và giữ nguyên err_var của LS cho LMMSE.",
        ]}
        teachBack="Thay vì bắt AI tự đoán lại kênh vô tuyến từ con số 0, ta cho AI xem bản nháp thô của thuật toán cổ điển LS (vốn đúng khung sườn nhưng đầy nhiễu và bậc thang nội suy), rồi bảo AI chỉ cần dự đoán phần bù Δh để cộng vào. Cách học phần dư này giúp mô hình chỉ cần ~115 KiB là khử nhiễu hiệu quả."
        codeRefs={[
          { path: "src/models.py:L6-L32", role: "_BaseNeuralEstimator: gọi LS estimator, chuyển Re/Im, cộng grid + delta" },
          { path: "docs/repo-analysis.vi.md:L20-L21", role: "Phân tích chênh lệch nội suy lin vs nn và giữ nguyên err_var" },
        ]}
        nextStep="Chương 04: Mở hộp đen bên trong CNN (tích chập 3×3 từng ô, 28,930 tham số) và Transformer (Self-Attention 6 bước, 25,570 tham số)."
      />
    </div>
  );
}
