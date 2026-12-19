import { useEffect, useState } from "react";
import { postTransformerAttn } from "../api";
import type { LearningDepth, TransformerAttnResponse } from "../types";
import { ChapterHeader, ChapterSummaryCard, CodeAccordion, DepthNotice, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { PlotlyChart } from "../components/PlotlyChart";
import { LessonFlow5G } from "../components/LessonFlow5G";

export function Ch04cTransformer({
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
  const [headIdx, setHeadIdx] = useState(0);
  const [trStep, setTrStep] = useState(0);
  const [tr, setTr] = useState<TransformerAttnResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    postTransformerAttn(
      {
        bucket,
        sample_idx: 0,
        symbol_idx: sym,
        subcarrier_idx: sc,
        mode,
        layer_idx: layerIdx,
        head_idx: headIdx,
      },
      controller.signal
    )
      .then(setTr)
      .catch(() => {});
    return () => controller.abort();
  }, [bucket, sym, sc, mode, layerIdx, headIdx]);

  return (
    <div className="space-y-7">
      <ChapterHeader
        objective="Hiểu trọn vẹn TransformerChannelEstimator trong src/models.py: Token, Embedding, Q/K/V, Dot Product, √d_k Scaling, Softmax, Multi-Head Attention (4 heads), FFN, LayerNorm, Residual, trích xuất ma trận Attention 48×48 THẬT từ transformer_refiner.onnx và phân tích lý do thiếu Positional Encoding làm mô hình kém CNN."
        dataSourceNote={tr?.attention_note ?? "Trích ma trận Attention 48×48 từ transformer_refiner.onnx (25,570 params, parity ≈ 1.64e-7)."}
        source={mode === "real_onnx_weights" ? "REAL_ONNX_INFERENCE" : "ILLUSTRATIVE_EXAMPLE"}
        firstSectionId="ch04c-attn"
        prerequisites={["ch04a", "ch04"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Trong Transformer, mỗi sóng mang (1..48) tự hỏi: 'Trong cùng hàng thời gian này, những sóng mang nào giống mình để mình tham khảo bớt nhiễu?' Nhưng vì không nhìn sang các hàng thời gian khác và không đánh số vị trí, nó kém ổn định hơn CNN!"
        technicalText="Cấu hình thật: d_model=32, nhead=4 (d_k=8/head), 2 Encoder layers, FFN=128, reshape [N, 2, 14, 48] → [N·14, 48, 2] → tổng chính xác 25,570 tham số."
        researchText="Chế độ 'Model Thật' giải mã toàn bộ trọng số trong transformer_refiner.onnx + .onnx.data (LayerNorm + MHA + FFN) với parity ≈ 1.64×10⁻⁷ so với onnxruntime, giúp kiểm chứng ma trận Attention 48×48 thực tế thay vì bịa bằng trọng số tay!"
      />

      <SectionCard
        id="ch04c-attn"
        title="01 · TransformerChannelEstimator: Attention 48×48 ONNX Thật vs Minh họa Từng Bước"
        subtitle="Đổi chế độ để xem ma trận Attention 48×48 trích từ trọng số ONNX thật (Layer 1–2, Head 1–4) hoặc xem phép tính Q, K, V minh họa trên 8 token"
        source={tr?.data_source ?? "REAL_ONNX_INFERENCE"}
        provenanceNote={tr?.attention_note}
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
                Chế độ 1 · Attention ONNX Thật (48×48 · 4 Heads)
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
                Chế độ 2 · Học nguyên lý (8 Token minh họa)
              </button>
            </div>
            {tr && (
              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                Parity NumPy vs ORT = {tr.parity_max_diff.toExponential(2)}
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="block">
              <span className="font-semibold">Mức SNR</span>
              <select value={bucket} onChange={(e) => setBucket(e.target.value as "low" | "mid" | "high")} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5">
                <option value="low">Low (-2 dB)</option>
                <option value="mid">Mid (8 dB)</option>
                <option value="high">High (14 dB)</option>
              </select>
            </label>
            <label className="block">
              <span className="font-semibold">Encoder Layer</span>
              <select value={layerIdx} onChange={(e) => setLayerIdx(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono">
                <option value={0}>Layer 1 / 2</option>
                <option value={1}>Layer 2 / 2</option>
              </select>
            </label>
            <label className="block">
              <span className="font-semibold">Attention Head</span>
              <select value={headIdx} onChange={(e) => setHeadIdx(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono">
                {[0, 1, 2, 3].map((h) => (
                  <option key={h} value={h}>Head #{h + 1} (d_k = 8)</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-semibold">OFDM Symbol s = {sym}</span>
              <input type="range" min={0} max={13} value={sym} onChange={(e) => setSym(Number(e.target.value))} className="w-full mt-2" />
            </label>
            <label className="block">
              <span className="font-semibold">Query SC f = {sc}</span>
              <input type="range" min={0} max={47} value={sc} onChange={(e) => setSc(Number(e.target.value))} className="w-full mt-2" />
            </label>
          </div>
        </div>

        <div className="mb-4 space-y-3 text-sm">
          <KaTeXFormula
            block
            label="Scaled Dot-Product Attention & Biến đổi chuỗi dọc tần số"
            latex={String.raw`\begin{aligned}
              \mathrm{Attention}(Q, K, V) &= \mathrm{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V \qquad (d_k = 32 / 4 = 8) \\
              [N, 2, 14, 48] &\xrightarrow{\text{permute + reshape}} [N\cdot 14,\; 48,\; 2]
            \end{aligned}`}
            caption="Mỗi OFDM symbol trở thành một chuỗi 48 token riêng biệt — Transformer không nhìn xuyên qua trục thời gian và không có Positional Encoding."
          />
          <div className="flex flex-wrap gap-1.5">
            {[
              "1. Reshape [N·14, 48, 2]",
              "2. in_proj (2→32)",
              "3. Tính Q, K, V (4 heads)",
              "4. QKᵀ / √d_k",
              "5. Softmax → Trọng số",
              "6. LayerNorm + FFN(128) + out_proj",
            ].map((lbl, i) => (
              <button
                key={lbl}
                type="button"
                onClick={() => setTrStep(i)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  trStep === i ? "bg-[#0f4c81] text-white border-[#0f4c81] dark:bg-sky-500 dark:text-slate-950" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          {tr && (
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-900 p-3 text-slate-700 dark:text-slate-200 space-y-1">
              {trStep === 0 && <p>Gộp 14 symbol vào trục batch: mỗi symbol thành chuỗi 48 token riêng biệt (<strong>không nhìn sang các symbol bên cạnh</strong>). Token SC #{tr.query_subcarrier} đang có [Re, Im] = <code>[{tr.tokens_re_im[tr.query_local_idx]?.join(", ")}]</code>.</p>}
              {trStep === 1 && <p><code>in_proj: Linear(2 → 32)</code> (96 tham số) chiếu 2 chiều phức lên embedding 32 chiều. Trong repo <strong>không cộng Positional Encoding</strong> vào bước này!</p>}
              {trStep === 2 && <p>Chia 32 chiều thành <code>4 heads × 8 chiều (d_k = 8)</code>. (Ví dụ Query minh họa 8-token của SC #{tr.query_subcarrier}: <code>[{tr.query_vec.join(", ")}]</code>).</p>}
              {trStep === 3 && <p>Nhân vô hướng Q·Kᵀ rồi chia √d_k để tránh softmax bão hòa khi chiều d_k lớn. (Điểm thô minh họa: <code>[{tr.raw_scores_row.join(", ")}]</code>).</p>}
              {trStep === 4 && <p>Hàm <code>softmax</code> chuẩn hóa thành phân bố xác suất cộng bằng 1.0. Chú ý trọng số của SC #{tr.query_subcarrier} phân bổ ra các sóng mang khác trên biểu đồ bên dưới!</p>}
              {trStep === 5 && <p>Cộng Residual + LayerNorm → Mạng Feed-Forward <code>32 → 128 → 32</code> → Residual + LayerNorm → Lặp Layer 2 → <code>out_proj (32 → 2)</code> trả phần bù <code>Δh</code>.</p>}
            </div>
          )}
        </div>

        {tr && (
          <div className="space-y-4">
            <PlotlyChart
              dark={dark}
              height={360}
              data={[
                {
                  type: "heatmap",
                  z: tr.attention_matrix,
                  x: tr.subcarrier_range.map((s) => `SC ${s}`),
                  y: tr.subcarrier_range.map((s) => `Q ${s}`),
                  colorscale: "Blues",
                },
              ]}
              layout={{
                title:
                  mode === "real_onnx_weights"
                    ? `Ma trận Self-Attention THẬT 48×48 (Layer ${layerIdx + 1}, Head ${headIdx + 1}, Symbol #${tr.symbol_idx})`
                    : `Ma trận Attention MINH HỌA 8×8 quanh SC #${tr.query_subcarrier}`,
                xaxis: { title: "Key Subcarrier (Nguồn tham chiếu)" },
                yaxis: { title: "Query Subcarrier (Đang khử nhiễu)" },
              }}
              guide={{
                howToRead: "Mỗi hàng là một sóng mang Query; màu xanh càng đậm thì Head này càng dồn nhiều trọng số chú ý tới sóng mang Key ở cột tương ứng.",
                whatToLookFor: "Ở chế độ Model Thật, thử đổi Head 1 → Head 4: nếu không có đường chéo đậm rõ nét (do thiếu Positional Encoding!), Attention dựa hoàn toàn vào độ giống giá trị [Re, Im] nên dễ lẫn nhiễu ở 14 dB!",
                takeaway: "Phân tích thực chứng này giải thích vì sao Transformer (25,570 params) thua CNN ở 8 dB (BLER 0.229 vs 0.094) và tăng lỗi ở 14 dB (MSE 0.0130 > Raw LS 0.0048).",
              }}
            />

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <table className="w-full divide-y divide-slate-200 dark:divide-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th className="px-3 py-2 text-left">Thành phần trong TransformerChannelEstimator</th>
                    <th className="px-3 py-2 text-left">Shape hoạt động</th>
                    <th className="px-3 py-2 text-right">Số tham số</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono">
                  {tr.layer_breakdown.map((l) => (
                    <tr key={l.layer}>
                      <td className="px-3 py-2 font-sans font-semibold">{l.layer}</td>
                      <td className="px-3 py-2">{l.shape}</td>
                      <td className="px-3 py-2 text-right">{l.params.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50/80 dark:bg-slate-900/70 font-bold">
                    <td className="px-3 py-2 font-sans" colSpan={2}>Tổng tham số Transformer (99.88 KiB FP32 + 17.19 KiB ONNX graph = 117.07 KiB)</td>
                    <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400">{tr.total_params.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-4">
          <CodeAccordion path="src/models.py" start={45} end={66} />
        </div>
      </SectionCard>

      <SectionCard id="ch04c-pedagogy" title="02 · Giải thích Hạn chế Thiết kế & Tự kiểm tra 04C" source="HISTORICAL_BENCHMARK">
        <LessonFlow5G
          spec={{
            intuition: "Thiếu Positional Encoding giống như đọc giá trị kênh của 48 sóng mang mà bịt mắt không cho biết sóng mang nào đang đứng cạnh nhau; lại thêm cắt rời 14 OFDM symbol độc lập khiến Transformer bỏ phí toàn bộ tương quan thời gian mà CNN tận dụng rất tốt.",
            analogy: "Nếu một lớp học ngồi rải rác mà cô giáo không biết vị trí bàn nào cạnh bàn nào (thiếu PE), lại không cho các tiết học (symbol) liên lạc với nhau, cô giáo khó nhận ra những vết nhiễu cục bộ.",
            formulaLatex: String.raw`\text{Params} = \underbrace{96}_{\text{in\_proj}} + 2\times \underbrace{12{,}704}_{\text{MHA + FFN128 + 2LN}} + \underbrace{66}_{\text{out\_proj}} = \mathbf{25{,}570}`,
            symbols: [
              { sym: "d_k = 8", desc: "Chiều mỗi Attention Head (= d_model / nhead = 32 / 4)." },
              { sym: String.raw`12{,}704`, desc: "Tham số 1 Encoder layer: 4×(32²+32) MHA + (32×128+128 + 128×32+32) FFN + 4×32 LN." },
            ],
            manualSteps: [
              "in_proj (2→32): 2×32 + 32 = 96; out_proj (32→2): 32×2 + 2 = 66.",
              "Mỗi EncoderLayer: MHA (4,224) + FFN (8,352) + 2×LayerNorm (128) = 12,704.",
              "Tổng 2 EncoderLayers + in/out = 96 + 2×12,704 + 66 = 25,570 tham số.",
            ],
            repoEvidence: "Dòng 58 src/models.py (`grid.permute(0, 2, 3, 1).reshape(n * s, f, c)`) chứng minh Transformer chạy 1D dọc trục tần số F.",
            pitfalls: [
              "Ngộ nhận rằng ít tham số hơn (25,570 < 28,930) thì chạy nhanh hơn — trên thực tế Multi-Head Attention có độ phức tạp O(F²) và nhiều phép Transpose/Softmax khiến p50 CPU (3.05 ms) chậm hơn CNN (1.78 ms).",
            ],
            quiz: {
              question: "Hai lý do kiến trúc chính trong src/models.py giải thích tại sao Transformer kém CNN cả về BLER lẫn p50 CPU là gì?",
              options: [
                "Transformer bị giới hạn batch size = 1",
                "Transformer chỉ chạy 1D Attention độc lập từng symbol, không có positional encoding và có chi phí tính Attention O(F²) đắt hơn Conv2d 3×3",
                "Transformer chỉ dùng được cho MIMO",
                "Transformer bị đặt ReLU ở out_proj",
              ],
              correctIndex: 1,
              explanation: "Mất tương quan trục thời gian, thiếu vị trí tần số (PE) và đồ thị MHA phức tạp hơn làm Transformer vừa mất lợi thế 2D vừa chậm hơn trên CPU.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "TransformerChannelEstimator (25,570 params) có 2 Encoder layers, 4 heads (d_k=8), d_model=32, FFN=128, xử lý độc lập từng symbol theo 48 sóng mang.",
          "Khám phá ma trận Attention 48×48 trích thẳng từ ONNX thật (parity 1.64e-7) cho thấy rõ tác động của việc thiếu Positional Encoding.",
        ]}
        teachBack="Trong repo này, Transformer xử lý từng hàng thời gian riêng rẽ dọc 48 sóng mang mà không gắn mã vị trí, nên tuy ít tham số hơn CNN (25,570 vs 28,930) nhưng bỏ lỡ tương quan 2D và chịu độ trễ cao hơn trên CPU."
        codeRefs={[{ path: "src/models.py:L45-L62", role: "TransformerChannelEstimator & reshape [N·S, F, C]" }]}
        nextStep="Chương 05A: Tự chạy huấn luyện trực tiếp trên dữ liệu Sionna và kiểm chứng Thống kê Quét SNR (−4..+20 dB)!"
      />
    </div>
  );
}
