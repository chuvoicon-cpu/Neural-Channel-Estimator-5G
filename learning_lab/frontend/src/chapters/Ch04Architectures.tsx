import { useEffect, useState } from "react";
import { postCnnConv } from "../api";
import type { CnnPatchResponse } from "../types";
import { ChapterHeader, ChapterSummaryCard, CodeAccordion, DepthNotice, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { PlotlyChart } from "../components/PlotlyChart";
import { PlaybackControls } from "../components/PlaybackControls";
import { LessonFlow5G } from "../components/LessonFlow5G";
import type { LearningDepth } from "../types";

export function Ch04Architectures({
  dark,
  depth = "basic",
  onDepthChange,
}: {
  dark: boolean;
  depth?: LearningDepth;
  onDepthChange?: (d: LearningDepth) => void;
}) {
  const [bucket, setBucket] = useState<"low" | "mid" | "high">("mid");
  const [sym, setSym] = useState(2);
  const [sc, setSc] = useState(12);
  const [mode, setMode] = useState<"real_onnx_weights" | "illustrative">("real_onnx_weights");
  const [layerIdx, setLayerIdx] = useState(0);
  const [inCh, setInCh] = useState(0);
  const [outCh, setOutCh] = useState(0);
  const [cnn, setCnn] = useState<CnnPatchResponse | null>(null);

  const [macIdx, setMacIdx] = useState(0);
  const [macPlaying, setMacPlaying] = useState(false);
  const [macSpeed, setMacSpeed] = useState(1300);

  useEffect(() => {
    const controller = new AbortController();
    postCnnConv(
      {
        bucket,
        sample_idx: 0,
        symbol_idx: sym,
        subcarrier_idx: sc,
        mode,
        layer_idx: layerIdx,
        in_ch: inCh,
        out_ch: outCh,
      },
      controller.signal
    )
      .then((c) => {
        setCnn(c);
        // Clamp selectors if switched to Conv5 out (2 out channels) or Conv1 in (2 in channels)
        if (inCh > c.max_in_ch) setInCh(0);
        if (outCh > c.max_out_ch) setOutCh(0);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [bucket, sym, sc, mode, layerIdx, inCh, outCh]);

  const activeMac = cnn?.mac_steps[macIdx] ?? cnn?.mac_steps[0];

  return (
    <div className="space-y-7">
      <ChapterHeader
        objective="Phân tích trọn vẹn CNNChannelEstimator (28,930 tham số, 5 lớp Conv2d 3×3, vùng nhìn 11×11): chuyển đổi minh bạch giữa 'Học nguyên lý' (kernel mẫu 3×3) và 'Khám phá Model ONNX Thật' (trích xuất trọng số & feature map trước/sau ReLU từng lớp)."
        dataSourceNote={cnn?.weight_note ?? "Trọng số trích từ cnn_refiner.onnx (28,930 params) & đối chứng parity với onnxruntime."}
        source={mode === "real_onnx_weights" ? "REAL_ONNX_INFERENCE" : "ILLUSTRATIVE_EXAMPLE"}
        firstSectionId="ch04-cnn"
        prerequisites={["ch04a", "ch03"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="CNN trượt một cửa sổ nhỏ 3×3 ô qua toàn bộ bàn cờ 14×48. Ở lớp đầu tiên nó chỉ thấy 9 ô lân cận; xếp 5 lớp liên tiếp giúp mỗi ô tổng hợp thông tin cả khu vực 11×11 ô!"
        technicalText="5 lớp Conv2d(3×3, padding=1): 2→32 (608) + 3×[32→32] (27,744) + 32→2 (578) = 28,930 tham số float32 (113.01 KiB + 2.22 KiB ONNX graph = 115.23 KiB)."
        researchText="Khi chuyển sang chế độ 'Trọng số ONNX Thật', toàn bộ 5 lớp Conv2d được chạy lại bằng NumPy và kiểm tra sai số parity tối đa với onnxruntime (≈ 2.38×10⁻⁷), cho phép soi chính xác kernel đã học và feature map trước/sau ReLU!"
      />

      <SectionCard
        id="ch04-cnn"
        title="01 · CNNChannelEstimator: Tích chập 3×3, Trọng số ONNX Thật & Feature Map Trước/Sau ReLU"
        subtitle="Chuyển đổi giữa 'Trọng số ONNX Thật' và 'Kernel Minh họa', chọn lớp Conv 1→5, kênh vào/ra và bấm Tự chạy 9 bước nhân cộng"
        source={cnn?.data_source ?? "REAL_ONNX_INFERENCE"}
        provenanceNote={cnn?.weight_note}
      >
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/50 p-3.5 space-y-3 text-xs mb-4">
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMode("real_onnx_weights")}
                className={`rounded-lg border px-3 py-1.5 font-semibold ${
                  mode === "real_onnx_weights"
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700"
                }`}
              >
                Chế độ 1 · Trọng số ONNX Thật (cnn_refiner.onnx)
              </button>
              <button
                type="button"
                onClick={() => setMode("illustrative")}
                className={`rounded-lg border px-3 py-1.5 font-semibold ${
                  mode === "illustrative"
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700"
                }`}
              >
                Chế độ 2 · Học nguyên lý (Kernel làm mượt minh họa)
              </button>
            </div>
            {cnn && (
              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                Parity NumPy vs ORT = {cnn.parity_max_diff.toExponential(2)}
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <label className="block">
              <span className="font-semibold">Mức SNR</span>
              <select value={bucket} onChange={(e) => setBucket(e.target.value as "low" | "mid" | "high")} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5">
                <option value="low">Low (-2 dB)</option>
                <option value="mid">Mid (8 dB)</option>
                <option value="high">High (14 dB)</option>
              </select>
            </label>
            <label className="block">
              <span className="font-semibold">Lớp Conv</span>
              <select value={layerIdx} onChange={(e) => { setLayerIdx(Number(e.target.value)); setInCh(0); setOutCh(0); }} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono">
                <option value={0}>Conv1 (2→32)</option>
                <option value={1}>Conv2 (32→32)</option>
                <option value={2}>Conv3 (32→32)</option>
                <option value={3}>Conv4 (32→32)</option>
                <option value={4}>Conv5 Out (32→2)</option>
              </select>
            </label>
            <label className="block">
              <span className="font-semibold font-mono">in_ch #{inCh} (0..{cnn?.max_in_ch ?? 1})</span>
              <input type="range" min={0} max={cnn?.max_in_ch ?? 1} value={inCh} onChange={(e) => setInCh(Number(e.target.value))} className="w-full mt-2" />
            </label>
            <label className="block">
              <span className="font-semibold font-mono">out_ch #{outCh} (0..{cnn?.max_out_ch ?? 31})</span>
              <input type="range" min={0} max={cnn?.max_out_ch ?? 31} value={outCh} onChange={(e) => setOutCh(Number(e.target.value))} className="w-full mt-2" />
            </label>
            <label className="block">
              <span className="font-semibold">Symbol s = {sym}</span>
              <input type="range" min={1} max={12} value={sym} onChange={(e) => setSym(Number(e.target.value))} className="w-full mt-2" />
            </label>
            <label className="block">
              <span className="font-semibold">Subcarrier f = {sc}</span>
              <input type="range" min={1} max={46} value={sc} onChange={(e) => setSc(Number(e.target.value))} className="w-full mt-2" />
            </label>
          </div>
        </div>

        <div className="mb-4 space-y-3">
          <KaTeXFormula
            block
            label="Công thức tích chập 2D (padding = 1, stride = 1)"
            latex={String.raw`z_{\mathrm{out}}[s, f] = \sum_{c=0}^{C_{\mathrm{in}}-1}\sum_{u=-1}^{1}\sum_{v=-1}^{1} W[\mathrm{out}, c, u, v]\cdot x[c, s+u, f+v] + b_{\mathrm{out}}`}
          />
          {activeMac && (
            <KaTeXFormula
              block
              variant="highlight"
              label={`Phép nhân tích lũy tại ô #${activeMac.idx + 1}/9 (kênh vào c = ${inCh})`}
              latex={String.raw`\begin{aligned}
                &x[c=${inCh},\, s=${activeMac.symbol},\, f=${activeMac.subcarrier}] \cdot W = (${activeMac.x_val.toFixed(4)}) \times (${activeMac.w_val.toFixed(4)}) = \mathbf{${activeMac.product >= 0 ? "+" : ""}${activeMac.product.toFixed(5)}} \\
                &\text{Tổng tích lũy (ô } 1 \to ${activeMac.idx + 1}\text{)} = \mathbf{${activeMac.running_sum.toFixed(5)}}
              \end{aligned}`}
            />
          )}
        </div>

        {cnn && (
          <div className="space-y-5">
            <PlaybackControls
              step={macIdx}
              total={cnn.mac_steps.length}
              playing={macPlaying}
              speedMs={macSpeed}
              onStep={setMacIdx}
              onTogglePlay={() => setMacPlaying((p) => !p)}
              onSpeedChange={setMacSpeed}
              stepLabel={`Tích chập ô ${macIdx + 1}/9 (${cnn.layer_name})`}
            />

            <div className="grid gap-4 lg:grid-cols-3 text-xs font-mono">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-slate-950">
                <div className="font-sans font-semibold mb-2">1. Vùng 3×3 đầu vào (Kênh c={cnn.in_ch})</div>
                <table className="w-full text-center border-collapse">
                  <tbody>
                    {cnn.patch_3x3.map((row, r) => (
                      <tr key={r}>
                        {row.map((val, c) => {
                          const isCurr = activeMac && activeMac.row === r && activeMac.col === c;
                          return (
                            <td
                              key={c}
                              onClick={() => { setMacPlaying(false); setMacIdx(r * 3 + c); }}
                              className={`cursor-pointer border border-slate-200 dark:border-slate-800 py-2 transition ${
                                isCurr ? "bg-[#0f4c81] text-white font-bold dark:bg-sky-500 dark:text-slate-950" : "hover:bg-sky-50 dark:hover:bg-slate-800"
                              }`}
                            >
                              {val.toFixed(3)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-slate-950">
                <div className="font-sans font-semibold mb-2">
                  2. Kernel 3×3 ({mode === "real_onnx_weights" ? `W thật [out=${cnn.out_ch}, in=${cnn.in_ch}]` : "Kernel minh họa"})
                </div>
                <table className="w-full text-center border-collapse">
                  <tbody>
                    {cnn.kernel_3x3.map((row, r) => (
                      <tr key={r}>
                        {row.map((val, c) => {
                          const isCurr = activeMac && activeMac.row === r && activeMac.col === c;
                          return (
                            <td
                              key={c}
                              onClick={() => { setMacPlaying(false); setMacIdx(r * 3 + c); }}
                              className={`cursor-pointer border border-slate-200 dark:border-slate-800 py-2 transition ${
                                isCurr ? "bg-amber-500 text-white font-bold" : "text-[#0f4c81] dark:text-sky-300"
                              }`}
                            >
                              {val >= 0 ? "+" : ""}{val.toFixed(4)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 p-3 bg-emerald-50/40 dark:bg-emerald-950/20 flex flex-col justify-between space-y-2 font-sans">
                <div className="font-semibold text-emerald-900 dark:text-emerald-300">3. Cộng đủ {cnn.max_in_ch + 1} kênh + Bias &amp; ReLU</div>
                <div className="space-y-1 text-xs">
                  <div>Đóng góp riêng kênh in={cnn.in_ch}: <strong className="font-mono">{cnn.single_channel_dot.toFixed(4)}</strong></div>
                  <div>Bias kênh out={cnn.out_ch}: <strong className="font-mono">{cnn.bias_val.toFixed(4)}</strong></div>
                  <div>Pre-ReLU (gộp cả {cnn.max_in_ch + 1} kênh): <strong className="font-mono">{cnn.conv_sum.toFixed(4)}</strong></div>
                  <div>
                    {cnn.has_relu ? "Sau ReLU max(0, z):" : "Đầu ra Tuyến tính (Không ReLU!):"}{" "}
                    <strong className="font-mono text-emerald-700 dark:text-emerald-400">{cnn.relu_out.toFixed(4)}</strong>
                  </div>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 border-t border-emerald-200/70 dark:border-emerald-900 pt-2">
                  Vùng nhìn tích lũy: <strong>3×3 → 5×5 → 7×7 → 9×9 → 11×11 ô</strong>.
                </div>
              </div>
            </div>

            {/* Pre-ReLU vs Post-ReLU real feature map heatmaps */}
            <div className="grid gap-5 lg:grid-cols-2">
              <PlotlyChart
                dark={dark}
                height={290}
                data={[{ type: "heatmap", z: cnn.feature_map_pre_relu, colorscale: "RdBu", zmid: 0 }]}
                layout={{
                  title: `Feature Map Trước ReLU — ${cnn.layer_name} (Kênh ra #${cnn.out_ch})`,
                  xaxis: { title: "Subcarrier (0 → 47)" },
                  yaxis: { title: "Symbol (0 → 13)" },
                }}
                guide={{
                  howToRead: "Màu xanh là giá trị dương, màu đỏ là giá trị âm trực tiếp ngay sau phép Conv2d (lớp thật của ONNX).",
                  whatToLookFor: "Nếu chọn lớp Conv5 Out (32→2), bạn sẽ thấy kênh 0 là phần bù Δh_Re, kênh 1 là phần bù Δh_Im mang đủ cả âm lẫn dương!",
                  takeaway: "Feature map thật tiết lộ cách CNN phản ứng với sóng mang mang pilot DM-RS và độ nhiễu ở vùng biên.",
                }}
              />
              <PlotlyChart
                dark={dark}
                height={290}
                data={[{ type: "heatmap", z: cnn.feature_map_post_relu, colorscale: cnn.has_relu ? "Viridis" : "RdBu", ...(cnn.has_relu ? {} : { zmid: 0 }) }]}
                layout={{
                  title: cnn.has_relu
                    ? `Feature Map Sau ReLU max(0, z) — ${cnn.layer_name} (#${cnn.out_ch})`
                    : `Đầu ra Cuối Δh (Không ReLU) — ${cnn.layer_name} (#${cnn.out_ch})`,
                  xaxis: { title: "Subcarrier (0 → 47)" },
                  yaxis: { title: "Symbol (0 → 13)" },
                }}
                guide={{
                  howToRead: "Với Conv1..4, toàn bộ vùng giá trị âm bên biểu đồ trái đã bị ReLU cắt thành 0. Với Conv5 Out, hai biểu đồ giống hệt nhau vì không có ReLU.",
                  whatToLookFor: "So sánh với biểu đồ Pre-ReLU bên trái để thấy tính phi tuyến 'chọn lọc đặc trưng' của ReLU.",
                  takeaway: "Đầu vào [N,2,14,48] đi qua đúng 5 tầng này để tạo Δh cộng vào h_LS.",
                }}
              />
            </div>

            {/* Exact 28,930 param breakdown table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <table className="w-full divide-y divide-slate-200 dark:divide-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th className="px-3 py-2 text-left">Lớp trong CNNChannelEstimator</th>
                    <th className="px-3 py-2 text-right">Kênh vào → ra</th>
                    <th className="px-3 py-2 text-center">Kernel</th>
                    <th className="px-3 py-2 text-center">Vùng nhìn tích lũy</th>
                    <th className="px-3 py-2 text-right">Số tham số chính xác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono">
                  {cnn.layer_breakdown.map((l) => (
                    <tr key={l.layer}>
                      <td className="px-3 py-2 font-sans font-semibold">{l.layer}</td>
                      <td className="px-3 py-2 text-right">{l.in_ch} → {l.out_ch}</td>
                      <td className="px-3 py-2 text-center">{l.kernel}</td>
                      <td className="px-3 py-2 text-center text-[#0f4c81] dark:text-sky-300 font-bold">{l.receptive_field}</td>
                      <td className="px-3 py-2 text-right">{l.params.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50/80 dark:bg-slate-900/70 font-bold">
                    <td className="px-3 py-2 font-sans" colSpan={4}>Tổng tham số CNN (113.01 KiB FP32 + 2.22 KiB đồ thị ONNX = 115.23 KiB)</td>
                    <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400">{cnn.total_params.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-4">
          <CodeAccordion path="src/models.py" start={35} end={44} />
        </div>
      </SectionCard>

      <SectionCard id="ch04-pedagogy" title="02 · Tự kiểm tra Kiến trúc CNN 04B" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "CNN tận dụng thiên kiến quy nạp 2 chiều: một ô (s, f) có độ méo sóng tương đồng rất chặt với cả hàng xóm theo Thời gian (s±1) lẫn theo Tần số (f±1). Chồng 5 tầng tích chập 3×3 mở rộng tầm nhìn lên 11×11 ô mà chỉ tốn đúng 28,930 tham số!",
            analogy: "Giống bác sĩ chẩn đoán từ một tấm ảnh 2D (14×48) qua 5 lớp kính lúp: lớp đầu soi chi tiết cạnh nhỏ 3×3, lớp cuối tổng hợp cả mảng lớn 11×11 để xóa nhiễu hạt một cách mượt mà.",
            formulaLatex: String.raw`608 + 3\times 9{,}248 + 578 = \mathbf{28{,}930}\text{ tham số}`,
            symbols: [
              { sym: String.raw`\text{padding}=1`, desc: "Viền thêm 1 hàng/cột số 0 bao quanh để đầu ra giữ nguyên kích thước 14×48." },
              { sym: String.raw`11\times 11`, desc: "Receptive field tích lũy sau 5 lớp Conv2d(3×3): RF_k = RF_{k-1} + 2." },
            ],
            manualSteps: [
              "Conv1 (2→32, kernel 3×3): 2×32×9 + 32 = 608.",
              "Conv2, Conv3, Conv4 (mỗi lớp 32→32): 32×32×9 + 32 = 9,248 → 3 lớp = 27,744.",
              "Conv5 Out (32→2, không ReLU): 32×2×9 + 2 = 578 → Tổng chính xác = 28,930.",
            ],
            repoEvidence: "cnn_refiner.onnx + cnn_refiner.onnx.data được đọc trực tiếp tại learning_lab/backend/onnx_weights.py với parity 2.38e-7.",
            pitfalls: [
              "Nhầm lẫn đóng góp của 1 cặp (in_ch, out_ch) với toàn bộ giá trị pre-ReLU (vốn là tổng của cả 32 kênh vào cộng bias).",
            ],
            quiz: {
              question: "Sau 5 lớp Conv2d(3×3, stride=1, padding=1), vùng tiếp nhận (Receptive Field) của mỗi ô đầu ra Δh mở rộng ra kích thước nào?",
              options: ["3×3", "5×5", "11×11", "14×48"],
              correctIndex: 2,
              explanation: "Mỗi lớp 3×3 tăng bán kính thêm 1 ô mỗi phía (+2 mỗi chiều): 3 → 5 → 7 → 9 → 11 (tức 11×11 ô).",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "CNNChannelEstimator gồm đúng 5 lớp Conv2d(3×3, padding=1) với 4 ReLU ở giữa và tổng đúng 28,930 tham số (115.23 KiB ONNX).",
          "Có thể soi trực tiếp trọng số thật, kernel từng kênh và feature map trước/sau ReLU với parity 2.38×10⁻⁷ so với onnxruntime.",
        ]}
        teachBack="CNN coi lưới kênh truyền 14×48 như bức ảnh 2 lớp Thực/Ảo và dùng 5 tầng lọc 3×3 (28,930 tham số) nhìn cả Thời gian lẫn Tần số để xuất ra lớp bút tẩy Δh — cực nhẹ mà khử nhiễu hiệu quả."
        codeRefs={[{ path: "src/models.py:L35-L42", role: "CNNChannelEstimator 5 lớp Conv2d" }]}
        nextStep="Chương 04C: Mở hộp đen TransformerChannelEstimator (25,570 params) với ma trận Attention 48×48 trích trực tiếp từ ONNX thật!"
      />
    </div>
  );
}
