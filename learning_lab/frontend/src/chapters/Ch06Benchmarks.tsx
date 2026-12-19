import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useState } from "react";
import type { LabBundle } from "../types";
import { ChapterHeader, ChapterSummaryCard, CodeAccordion, KpiTile, SectionCard } from "../components/SharedUI";
import { PlotlyChart } from "../components/PlotlyChart";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";

export function Ch06Benchmarks({ bundle, dark }: { bundle: LabBundle; dark: boolean }) {
  const bler = bundle.bler_benchmark;
  const fx = bundle.fixture_evaluation;
  const [mimoMode, setMimoMode] = useState<"2x1" | "2x2">("2x2");

  return (
    <div className="space-y-7">
      <ChapterHeader
        objective="Đọc hiểu đường cong BLER vs SNR (thang log), ONNX MSE trên 3 fixture (-2 / 8 / 14 dB), giải thích trực quan vật lý MIMO 2×2 (giới hạn khi chỉ có 1 anten thu) và đối chiếu p99 CPU với ngân sách slot 5G NR (1 / 0.5 / 0.25 ms)."
        dataSourceNote="BLER, MIMO 2×2, CPU compression & Realtime p50/p95/p99 lấy từ kết quả đo đã xác minh trong README; bảng MSE tính live từ ONNX Runtime."
        source="HISTORICAL_BENCHMARK"
        firstSectionId="ch06-bler"
      />

      <SectionCard
        id="ch06-bler"
        title="01 · Đường cong BLER vs SNR & So sánh MSE trên 3 Fixture ONNX"
        subtitle="Đo trên kênh CDL-C, 512 codewords mỗi điểm SNR (càng thấp càng tốt)"
        source="HISTORICAL_BENCHMARK"
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <PlotlyChart
            dark={dark}
            height={340}
            data={[
              { type: "scatter", mode: "lines+markers", name: "Baseline (LS+LMMSE)", x: bler.map((r) => r.snr_db), y: bler.map((r) => r.baseline_ls), line: { color: "#ef4444", width: 2.5 } },
              { type: "scatter", mode: "lines+markers", name: "CNN Refiner", x: bler.map((r) => r.snr_db), y: bler.map((r) => r.cnn), line: { color: "#10b981", width: 3 } },
              { type: "scatter", mode: "lines+markers", name: "Transformer Refiner", x: bler.map((r) => r.snr_db), y: bler.map((r) => r.transformer), line: { color: "#2563eb", width: 2.5, dash: "dot" } },
            ]}
            layout={{
              title: "BLER vs SNR (Kênh CDL-C — Thang Logarit)",
              xaxis: { title: "SNR (dB)" },
              yaxis: { title: "Block Error Rate (BLER)", type: "log" },
              shapes: [{ type: "line", x0: 7, x1: 10, y0: 0.1, y1: 0.1, line: { color: "#f59e0b", dash: "dash" } }],
            }}
            guide={{
              howToRead: "Trục ngang là cường độ tín hiệu SNR (dB); trục dọc là tỷ lệ lỗi khối BLER theo thang logarit (càng xuống thấp càng ít lỗi). Vạch đứt ngang màu cam là mốc 10% BLER (0.1) tiêu chuẩn của mạng 5G.",
              whatToLookFor: "Nhìn chỗ các đường cắt vạch đứt cam 10%: đường CNN (xanh lá) cắt ở ~7.99 dB, trong khi Baseline (đỏ) cần ~8.64 dB — đạt trước ~0.6 dB. Ở vùng 10 dB+, đường neural có xu hướng đi ngang (sàn lỗi dư).",
              takeaway: "CNN đem lại lợi ích rõ rệt nhất ở vùng tín hiệu yếu-trung bình (7.5–9.0 dB), đúng nơi người dùng ở rìa phủ sóng hay bị rớt gói.",
            }}
          />

          <PlotlyChart
            dark={dark}
            height={340}
            data={[
              { type: "bar", name: "Raw LS", x: fx.map((r) => `${r.snr_db} dB`), y: fx.map((r) => r.raw_ls_mse), marker: { color: "#ef4444" } },
              { type: "bar", name: "CNN (ONNX)", x: fx.map((r) => `${r.snr_db} dB`), y: fx.map((r) => r.cnn_mse), marker: { color: "#10b981" } },
              { type: "bar", name: "Transformer (ONNX)", x: fx.map((r) => `${r.snr_db} dB`), y: fx.map((r) => r.transformer_mse), marker: { color: "#2563eb" } },
            ]}
            layout={{
              barmode: "group",
              title: "MSE Trực tiếp trên 3 Fixture (-2 / 8 / 14 dB, Batch=8)",
              xaxis: { title: "Fixture SNR" },
              yaxis: { title: "Mean Squared Error (Thấp = Tốt)", type: "log" },
            }}
            guide={{
              howToRead: "So sánh sai số bình phương trung bình (MSE) giữa 3 phương pháp trên cùng bộ dữ liệu Sionna batch 8 tại 3 mức SNR. Trục dọc dùng thang log để thấy rõ mức chênh.",
              whatToLookFor: "Tại -2 dB, cả CNN và Transformer đều giảm mạnh MSE (Transformer thấp nhất 0.0365). Tại 8 dB và 14 dB, CNN giữ ưu thế rõ rệt (0.0062 và 0.0037), còn Transformer ở 14 dB lại tăng lên 0.0130 (cao hơn cả Raw LS 0.0048!).",
              takeaway: "Kết quả trung thực: không phải mạng nào cũng thắng ở mọi SNR — ở kênh rất sạch (14 dB), Transformer có thể làm nhiễu thêm cho LS.",
            }}
          />
        </div>
      </SectionCard>

      <SectionCard
        id="ch06-mimo"
        title="02 · Trực quan hóa Vật lý MIMO 2-Layer: Khi nào tách được hai luồng?"
        subtitle="Chuyển qua lại giữa cấu hình sai (2 TX → 1 RX) và cấu hình đúng (2 TX → 2 RX) để hiểu bản chất đại số tuyến tính"
        source="HISTORICAL_BENCHMARK"
      >
        <div className="flex flex-wrap gap-2 mb-4 text-xs">
          <button
            type="button"
            onClick={() => setMimoMode("2x1")}
            className={`rounded-lg border px-3 py-1.5 font-semibold ${mimoMode === "2x1" ? "bg-rose-600 text-white border-rose-600" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"}`}
          >
            Lần thử lỗi: 2 luồng phát → 1 Anten thu (BLER = 100%)
          </button>
          <button
            type="button"
            onClick={() => setMimoMode("2x2")}
            className={`rounded-lg border px-3 py-1.5 font-semibold ${mimoMode === "2x2" ? "bg-emerald-600 text-white border-emerald-600" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"}`}
          >
            Sau khi sửa: MIMO 2×2 (CNN giảm BLER 0.172 → 0.109 @ 14 dB)
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-2 items-center text-xs">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4">
            <svg viewBox="0 0 420 150" className="w-full h-auto">
              {/* TX antennas */}
              <rect x="20" y="25" width="95" height="36" rx="8" fill="#0f4c81" />
              <text x="67" y="47" textAnchor="middle" fill="white" fontSize="11" fontWeight="700">TX 1 (Luồng x₁)</text>
              <rect x="20" y="90" width="95" height="36" rx="8" fill="#0284c7" />
              <text x="67" y="112" textAnchor="middle" fill="white" fontSize="11" fontWeight="700">TX 2 (Luồng x₂)</text>

              {mimoMode === "2x1" ? (
                <>
                  <line x1="115" y1="43" x2="295" y2="75" stroke="#ef4444" strokeWidth="2.5" />
                  <line x1="115" y1="108" x2="295" y2="75" stroke="#ef4444" strokeWidth="2.5" />
                  <rect x="295" y="55" width="105" height="40" rx="8" fill="#dc2626" />
                  <text x="347" y="79" textAnchor="middle" fill="white" fontSize="11" fontWeight="700">1 RX (Chỉ y₁)</text>
                </>
              ) : (
                <>
                  <line x1="115" y1="43" x2="295" y2="43" stroke="#10b981" strokeWidth="2.5" />
                  <line x1="115" y1="43" x2="295" y2="108" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 3" />
                  <line x1="115" y1="108" x2="295" y2="43" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 3" />
                  <line x1="115" y1="108" x2="295" y2="108" stroke="#10b981" strokeWidth="2.5" />
                  <rect x="295" y="25" width="105" height="36" rx="8" fill="#059669" />
                  <text x="347" y="47" textAnchor="middle" fill="white" fontSize="11" fontWeight="700">RX 1 (Thu y₁)</text>
                  <rect x="295" y="90" width="105" height="36" rx="8" fill="#059669" />
                  <text x="347" y="112" textAnchor="middle" fill="white" fontSize="11" fontWeight="700">RX 2 (Thu y₂)</text>
                </>
              )}
            </svg>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-2.5">
            {mimoMode === "2x1" ? (
              <>
                <div className="text-sm font-bold text-rose-700 dark:text-rose-400">1 phương trình, 2 ẩn số → Vô số nghiệm!</div>
                <KaTeXFormula
                  block
                  label="Hệ thiếu xác định (2 TX → 1 RX)"
                  latex={String.raw`y_1 = h_{11} x_1 + h_{12} x_2 + w_1 \qquad \big(\operatorname{rank}(\mathbf{H}) = 1 < 2\big)`}
                />
                <p className="text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  Một hàng của H có hạng tối đa bằng 1. Phép nghịch đảo tuyến tính không thể khôi phục duy nhất hai ẩn phức tùy ý. BLER 100% là kết quả của lần thử này, còn tỷ lệ lỗi thực tế phụ thuộc vào điều chế, mã hóa, nhiễu và bộ thu.
                </p>
              </>
            ) : (
              <>
                <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">Hệ 2 phương trình, 2 ẩn số → Tách luồng thành công!</div>
                <KaTeXFormula
                  block
                  variant="highlight"
                  label="Hệ MIMO 2×2 (2 TX → 2 RX)"
                  latex={String.raw`\begin{aligned}
\begin{bmatrix} y_1 \\ y_2 \end{bmatrix} &= \begin{bmatrix} h_{11} & h_{12} \\ h_{21} & h_{22} \end{bmatrix}\begin{bmatrix} x_1 \\ x_2 \end{bmatrix} + \begin{bmatrix} w_1 \\ w_2 \end{bmatrix} \\
&\quad \operatorname{rank}(\mathbf{H}) \leq 2
\end{aligned}`}
                />
                <p className="text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  Với kênh đủ hạng cột, khi tăng <code>bs_array.num_cols = num_layers = 2</code>, cùng nguyên kiến trúc CNN không sửa 1 dòng nào (xử lý độc lập từng cặp RX–stream trong trục batch) đã giảm BLER ở 14 dB từ <strong>0.172 → 0.109 (~37%)</strong>!
                </p>
              </>
            )}
          </div>
        </div>
        <ChartReadingGuide guide={{
          howToRead: `Đọc từ anten phát sang anten thu. Mỗi đường nối là một hệ số kênh. Mỗi anten thu cho một phương trình quan sát.`,
          whatToLookFor: `Đổi từ 2×1 sang 2×2 và đếm số hàng của H. Sang bài 06B để thử cho hai hàng trùng nhau.`,
          takeaway: `Để tách tuyến tính hai luồng độc lập, H cần đủ hai cột độc lập. Số anten thu chỉ là điều kiện đầu tiên.`,
        }} />
      </SectionCard>

      <SectionCard
        id="ch06-cpu"
        title="03 · Kiểm tra Thực tế CPU: Nén Model & Ngân sách Slot 5G NR"
        subtitle="Đo thật bằng src/benchmark.py và src/realtime_benchmark.py — so sánh trực quan p50/p99 với slot 1 ms / 0.5 ms / 0.25 ms"
        source="HISTORICAL_BENCHMARK"
      >
        <PlotlyChart
          dark={dark}
          height={290}
          data={[
            { type: "bar", orientation: "h", name: "p50 (Trung vị)", y: ["Transformer", "CNN"], x: [3.05, 1.78], marker: { color: "#0284c7" } },
            { type: "bar", orientation: "h", name: "p95", y: ["Transformer", "CNN"], x: [6.20, 5.38], marker: { color: "#f59e0b" } },
            { type: "bar", orientation: "h", name: "p99 (Đuôi trễ)", y: ["Transformer", "CNN"], x: [8.52, 11.58], marker: { color: "#dc2626" } },
          ]}
          layout={{
            barmode: "group",
            title: "Độ trễ Single-Sample (Batch=1, CPU) so với Ngân sách 1 Slot 5G NR",
            xaxis: { title: "Độ trễ (ms) — Vạch đứt xanh = 1.0 ms (15 kHz SCS)" },
            shapes: [
              { type: "line", x0: 1.0, x1: 1.0, y0: -0.5, y1: 1.5, line: { color: "#10b981", width: 2.5, dash: "dash" } },
              { type: "line", x0: 0.25, x1: 0.25, y0: -0.5, y1: 1.5, line: { color: "#7c3aed", width: 2, dash: "dot" } },
            ],
          }}
          guide={{
            howToRead: "Mỗi cụm thanh ngang là độ trễ (ms) ở phân vị p50 (xanh), p95 (cam), p99 (đỏ) đo trên 500 lượt batch=1 CPU. Vạch đứt xanh lá là ngân sách 1 slot 1.0 ms (15 kHz); vạch chấm tím là 0.25 ms (60 kHz).",
            whatToLookFor: "Tất cả các thanh — ngay cả p50 lẫn p99 (8.52 ms và 11.58 ms) — đều vượt xa vạch đứt 1.0 ms về bên phải tới ~10 lần!",
            takeaway: "Kết luận kỹ thuật thẳng thắn: chạy Python/CPU không thể đáp ứng yêu cầu real-time inline PHY của 5G NR; cần GPU/TensorRT/ASIC (có sẵn colab_gpu_benchmark.ipynb để đo GPU thật).",
          }}
        />

        <div className="mt-5 grid gap-5 lg:grid-cols-2 text-xs">
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full divide-y divide-slate-200 dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-900">
                <tr>
                  <th className="px-3 py-2 text-left">Batch</th>
                  <th className="px-3 py-2 text-left">Model</th>
                  <th className="px-3 py-2 text-left">Kỹ thuật nén</th>
                  <th className="px-3 py-2 text-right">FP32</th>
                  <th className="px-3 py-2 text-right">Sau nén</th>
                  <th className="px-3 py-2 text-right">Tốc độ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono">
                {bundle.cpu_compression.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2">{r.batch_size}</td>
                    <td className="px-3 py-2 font-sans font-semibold">{r.model}</td>
                    <td className="px-3 py-2 font-sans">{r.technique}</td>
                    <td className="px-3 py-2 text-right">{r.fp32_ms} ms</td>
                    <td className="px-3 py-2 text-right">{r.opt_ms} ms</td>
                    <td className={`px-3 py-2 text-right font-bold ${r.speedup.startsWith("1.") ? "text-emerald-600" : "text-rose-600"}`}>{r.speedup}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 content-start">
            <KpiTile label="Batch 8 · CNN TorchScript" value="0.94× (Chậm hơn)" hint="3.02 ms → 3.22 ms (overhead > lợi ích)" tone="warn" />
            <KpiTile label="Batch 256 · CNN TorchScript" value="1.06× (Nhanh hơn)" hint="158.1 ms → 149.9 ms (đủ lớn để khấu hao)" tone="good" />
            <KpiTile label="Transformer INT8 (Batch 8 / 256)" value="0.63× / 0.74×" hint="Dynamic quant đổi kiểu float↔int8 tốn overhead" tone="bad" />
          </div>
        </div>

        <div className="mt-4">
          <CodeAccordion path="src/realtime_benchmark.py" start={1} end={73} />
        </div>
      </SectionCard>

      <SectionCard title="Độ bất định của BLER" source="THEORETICAL_CALCULATION">
        <p className="text-sm">Ở 8 dB, BLER của CNN được báo cáo là 0,094 trên 512 block. Nếu các block độc lập,
          sai số chuẩn xấp xỉ √(p(1−p)/512) ≈ 0,013. Khoảng 95% theo xấp xỉ chuẩn là 0,069–0,119.
          Khoảng này chứa ngưỡng 10%. Muốn so sánh hai bộ thu, hãy chạy chúng trên cùng từng block và lưu các cặp kết quả giải mã.</p>
      </SectionCard>
      <SectionCard id="ch06-pedagogy" title="04 · Giải thích Chuyên sâu & Tự kiểm tra Chương 06" source="HISTORICAL_BENCHMARK">
        <LessonFlow5G
          spec={{
            intuition:
              "Trong kỹ thuật hệ thống thực tế, độ chính xác (BLER) chỉ là một nửa bức tranh; nửa còn lại là độ trễ đuôi p99. Một trạm phát sóng 5G xử lý mỗi slot chỉ trong 0.25–1 ms — nếu chỉ 1% số slot bị trễ 11 ms (p99), kết nối thời gian thực sẽ bị gián đoạn ngay.",
            analogy:
              "Giống dây chuyền đóng gói chai nước chạy 1,000 chai/giây (1 ms/chai). Dù robot kiểm tra chất lượng chính xác hơn mắt thường, nhưng nếu thỉnh thoảng nó khựng lại 11 ms để suy nghĩ thì cả dây chuyền phía sau bị ùn ứ.",
            formulaLatex: String.raw`\begin{aligned}
T_{\mathrm{slot}} &= \frac{1\ \mathrm{ms}}{2^{\mu}} \\
\mu=0\ (15\ \mathrm{kHz}) &\to 1\ \mathrm{ms}, \quad \mu=1\ (30\ \mathrm{kHz}) \to 0.5\ \mathrm{ms} \\
\mu=2\ (60\ \mathrm{kHz}) &\to 0.25\ \mathrm{ms}
\end{aligned}`,
            symbols: [
              { sym: String.raw`\mu`, desc: "Chỉ số numerology của 5G NR (quyết định khoảng cách sóng mang SCS = 15 × 2^μ kHz)." },
              { sym: String.raw`p_{99}`, desc: "Phân vị 99% — 99% số lượt chạy nhanh hơn mức này, 1% chậm hơn." },
              { sym: String.raw`\mathrm{Speedup}`, desc: "Tỷ số FP32_ms / Opt_ms (> 1.0 là nhanh hơn, < 1.0 là chậm đi)." },
            ],
            manualSteps: [
              "MIMO 2×2 tại 14 dB: Baseline LS BLER = 0.172, CNN BLER = 0.109.",
              "Mức giảm tương đối = (0.172 − 0.109) / 0.172 = 0.063 / 0.172 = 36.63% (~37%).",
              "CNN TorchScript ở batch 256: 158.1 / 149.9 = 1.055× (~1.06×).",
              "Transformer INT8 ở batch 8: 12.56 / 19.83 = 0.633× (chậm hơn ~37%!).",
            ],
            repoEvidence:
              "Các bảng trên đọc nguyên trạng từ src/benchmark.py, src/realtime_benchmark.py và README.vi.md (có sẵn colab_gpu_benchmark.ipynb để đo lại trên CUDA).",
            pitfalls: [
              "Chỉ báo cáo p50 (1.78 ms) mà giấu p99 (11.58 ms): hệ điều hành đa nhiệm CPU tạo độ trễ đuôi cực lớn do context switch và garbage collection.",
              "Nghĩ rằng INT8 dynamic quantization luôn tăng tốc: trên Transformer nhỏ với chỉ in_proj/out_proj được lượng tử hóa, chi phí quantize/dequantize làm chậm hơn FP32.",
            ],
            quiz: {
              question: "Trong bảng benchmark của repo, khi nào kỹ thuật nén model thực sự tạo ra speedup > 1.0x trên CPU?",
              options: [
                "INT8 dynamic quantization trên Transformer ở batch 8",
                "TorchScript trace+freeze trên CNN ở batch 8",
                "TorchScript trace+freeze trên CNN ở batch lớn (batch = 256 → 1.06x)",
                "Cả 4 cấu hình đều nhanh hơn FP32",
              ],
              correctIndex: 2,
              explanation: "Chỉ CNN TorchScript trace+freeze ở batch 256 đạt 1.06x (158.1 → 149.9 ms); ở batch nhỏ overhead còn lớn hơn lợi ích op fusion.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "CNN đạt 10% BLER sớm hơn ~0.6 dB và vượt trội ở vùng biên 7.5–9.0 dB; trên MIMO 2×2 ở 14 dB giảm BLER từ 0.172 xuống 0.109 (~37%).",
          "Nén model không tự động nhanh hơn: INT8 chậm hơn FP32 trên CPU (0.63x / 0.74x); TorchScript chỉ lãi ở batch 256 (1.06x).",
          "p99 batch=1 trên CPU (11.58 ms CNN / 8.52 ms Transformer) đều vượt xa ngân sách slot 5G (0.25–1 ms) → cần GPU/accelerator cho triển khai thật.",
        ]}
        teachBack="Đo thực tế trên CPU cho thấy hai bài học kỹ thuật đắt giá: thứ nhất, lượng tử hóa INT8 trên batch nhỏ còn chậm hơn FP32 do chi phí đổi kiểu dữ liệu; thứ hai, dù model chỉ nặng 115 KiB, p99 trên CPU vẫn tới 8.5–11.6 ms — vượt khung 1 ms của 1 slot 5G nên thực tế bắt buộc dùng GPU hoặc phần cứng tăng tốc chuyên dụng."
        codeRefs={[
          { path: "src/evaluate.py:L48-L111", role: "bler_curve(): chạy link Sionna và xuất results/bler_results.csv" },
          { path: "src/benchmark.py:L64-L108", role: "So sánh FP32 vs TorchScript & INT8 dynamic quantization" },
          { path: "src/realtime_benchmark.py:L10-L65", role: "Đo p50/p95/p99 batch=1 so với slot 15/30/60 kHz" },
        ]}
        nextStep="Chương 07: Thử nghiệm trực tiếp REST API /v1/estimate, mô phỏng từng gói tin O-RAN E2/RIC và 5 Giới hạn Trung thực."
      />
    </div>
  );
}
