import { useEffect, useState } from "react";
import { postSnrSweep, postTrainEducational } from "../api";
import type { LabBundle, LearningDepth, SnrSweepResponse, TrainEduResponse } from "../types";
import { ChapterHeader, ChapterSummaryCard, CodeAccordion, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { PlotlyChart } from "../components/PlotlyChart";
import { LessonFlow5G } from "../components/LessonFlow5G";

export function Ch05TrainOnnx({
  bundle,
  dark = false,
  depth = "basic",
  onDepthChange,
}: {
  bundle: LabBundle;
  dark?: boolean;
  depth?: LearningDepth;
  onDepthChange?: (d: LearningDepth) => void;
}) {
  // Educational Training Playground state
  const [trBucket, setTrBucket] = useState<"low" | "mid" | "high">("mid");
  const [trLr, setTrLr] = useState(0.03);
  const [trSteps, setTrSteps] = useState(35);
  const [trSeed, setTrSeed] = useState(0);
  const [trRes, setTrRes] = useState<TrainEduResponse | null>(null);
  const [trLoading, setTrLoading] = useState(false);

  // SNR Sweep state
  const [customSnr, setCustomSnr] = useState(16.0);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [sweep, setSweep] = useState<SnrSweepResponse | null>(null);

  const runTrain = () => {
    setTrLoading(true);
    postTrainEducational({ bucket: trBucket, lr: trLr, steps: trSteps, seed: trSeed })
      .then(setTrRes)
      .catch(() => {})
      .finally(() => setTrLoading(false));
  };

  useEffect(() => {
    runTrain();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const id = window.setTimeout(() => {
      postSnrSweep({ custom_snr_db: customSnr, sample_idx: sampleIdx }, controller.signal)
        .then(setSweep)
        .catch(() => {});
    }, 120);
    return () => {
      window.clearTimeout(id);
      controller.abort();
    };
  }, [customSnr, sampleIdx]);

  const env = bundle.meta.environment;

  return (
    <div className="space-y-7">
      <ChapterHeader
        objective="Thực hành hai mảng trọng tâm của quy trình huấn luyện: (1) Training Playground chạy Adam thật trên dữ liệu Sionna để thấy đường cong Train/Val & gradient norm (phân biệt Educational mode vs PyTorch Research mode); (2) Quét SNR −4 → +20 dB trên cả 8 mẫu với Mean, Median, Std, 95% CI và số mẫu cải thiện/suy giảm."
        dataSourceNote="Training Playground chạy Adam trên NumPy (EDUCATIONAL_SIMULATION); SNR Sweep chạy ONNX thật trên 8 mẫu mid.npz với AWGN miền CSI (EDUCATIONAL_SIMULATION)."
        source="EDUCATIONAL_SIMULATION"
        firstSectionId="ch05-playground"
        prerequisites={["ch04", "ch04c"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Trong bài toán ước lượng kênh, ta dùng chính trình giả lập tạo đáp án hoàn hảo h_perfect làm thầy giáo chấm điểm (Supervised Learning) mà không cần phải ngồi gán nhãn bằng tay!"
        technicalText={"Môi trường hiện tại: ONNX Runtime = Sẵn sàng, PyTorch/Sionna Research Training = " + (env?.full_phy_ready ? "Sẵn sàng" : "Chưa cài trong .venv dịch vụ (dùng Chế độ Sư phạm NumPy tốc độ cao)") + "."}
        researchText="Phát hiện quan trọng ở SNR Sweep: bơm AWGN trực tiếp lên h_perfect (CSI-domain) nhẹ hơn nhiều so với chạy đủ chuỗi OFDM + pilot DM-RS + nội suy LS + LMMSE/LDPC. Đồng thời hãy xem thống kê 8 mẫu: ở SNR cao 16–20 dB, số mẫu suy giảm tăng vọt chứ không đồng nhất 100% trên mọi mẫu!"
      />

      {/* SECTION 01: EDUCATIONAL TRAINING PLAYGROUND */}
      <SectionCard
        id="ch05-playground"
        title="01 · Training Playground: Chạy Huấn luyện Thật (Adam + Train/Val Curve) trên Fixture Sionna"
        subtitle="Chế độ Sư phạm chạy bộ tối ưu Adam (6 mẫu Train, 2 mẫu Validation từ Sionna) — không bao giờ vẽ loss curve giả"
        source="EDUCATIONAL_SIMULATION"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/50 p-3.5 text-xs mb-4">
          <label className="block">
            <span className="font-semibold">Tập Fixture Sionna</span>
            <select value={trBucket} onChange={(e) => setTrBucket(e.target.value as "low" | "mid" | "high")} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5">
              <option value="low">low (-2 dB)</option>
              <option value="mid">mid (8 dB)</option>
              <option value="high">high (14 dB)</option>
            </select>
          </label>
          <label className="block">
            <span className="font-mono font-semibold">Learning rate = {trLr}</span>
            <input type="range" min={0.005} max={0.12} step={0.005} value={trLr} onChange={(e) => setTrLr(Number(e.target.value))} className="w-full mt-2" />
          </label>
          <label className="block">
            <span className="font-mono font-semibold">Training steps = {trSteps}</span>
            <input type="range" min={10} max={80} step={5} value={trSteps} onChange={(e) => setTrSteps(Number(e.target.value))} className="w-full mt-2" />
          </label>
          <label className="block">
            <span className="font-mono font-semibold">Random seed = {trSeed}</span>
            <input type="number" min={0} max={999} value={trSeed} onChange={(e) => setTrSeed(Number(e.target.value) || 0)} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono" />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={runTrain}
              disabled={trLoading}
              className="w-full rounded-lg bg-[#0f4c81] hover:bg-[#0c3d68] dark:bg-sky-500 text-white dark:text-slate-950 py-2 font-semibold disabled:opacity-50"
            >
              {trLoading ? "Đang train..." : "Chạy Huấn luyện"}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 text-xs mb-4 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Trạng thái Research Training (PyTorch + Sionna):</strong>{" "}
            {env?.full_phy_ready ? (
              <span className="text-emerald-600 font-semibold">Sẵn sàng — có thể chạy <code className="font-mono">python -m src.train --model cnn --steps 1500</code></span>
            ) : (
              <span className="text-amber-700 dark:text-amber-300">Môi trường Web hiện dùng <code className="font-mono">service/requirements.txt</code> (không cài PyTorch/Sionna) → đang chạy Chế độ Sư phạm NumPy thật. Cài <code className="font-mono">pip install -r requirements.txt</code> để bật Research mode đầy đủ.</span>
            )}
          </span>
        </div>

        {trRes && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiTile label="Raw LS Validation MSE" value={trRes.raw_val_mse.toFixed(6)} tone="bad" />
              <KpiTile label="Sau Train Val MSE" value={trRes.final_val_mse.toFixed(6)} hint={`Train MSE: ${trRes.final_train_mse.toFixed(6)}`} tone={trRes.final_val_mse < trRes.raw_val_mse ? "good" : "warn"} />
              <KpiTile label="Trọng số 3×3 học được" value={`Center = ${trRes.learned_kernel_3x3[1][1].toFixed(3)}`} hint={`Bias = ${trRes.learned_bias.toFixed(4)}`} tone="accent" />
              <KpiTile label="Gradient Norm bước cuối" value={trRes.history[trRes.history.length - 1].grad_norm.toFixed(5)} hint="Tiến về 0 khi hội tụ" />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <PlotlyChart
                dark={dark}
                height={300}
                data={[
                  { type: "scatter", mode: "lines+markers", name: "Train MSE (6 mẫu)", x: trRes.history.map((h) => h.step), y: trRes.history.map((h) => h.train_mse), line: { color: "#0f4c81", width: 2.5 } },
                  { type: "scatter", mode: "lines+markers", name: "Validation MSE (2 mẫu)", x: trRes.history.map((h) => h.step), y: trRes.history.map((h) => h.val_mse), line: { color: "#10b981", width: 2.5, dash: "dot" } },
                ]}
                layout={{
                  title: "Đường cong Train & Validation Loss Thực tế (Adam Step-by-Step)",
                  xaxis: { title: "Training Step" },
                  yaxis: { title: "MSE Loss" },
                }}
                guide={{
                  howToRead: "Trục ngang là số bước cập nhật Adam; trục dọc là sai số MSE trên 6 mẫu train (xanh đậm) và 2 mẫu validation kiểm chứng chéo (xanh lá).",
                  whatToLookFor: "Nếu đặt Learning Rate quá lớn (0.12) tại steps=80, bạn có thể thấy đường loss rung lắc hoặc phân kỳ; ở 0.03 cả Train và Val cùng hạ êm ái!",
                  takeaway: "Mỗi bước chạy đúng thuật toán Adam trên dữ liệu Sionna thật — giúp bạn hiểu cơ chế train của src/train.py.",
                }}
              />

              <PlotlyChart
                dark={dark}
                height={300}
                data={[{ type: "heatmap", z: trRes.val_sample_preview.residual, colorscale: "RdBu", zmid: 0 }]}
                layout={{
                  title: "Phần hiệu chỉnh Δh đã học được trên mẫu Validation #0",
                  xaxis: { title: "Subcarrier (0 → 47)" },
                  yaxis: { title: "Symbol (0 → 13)" },
                }}
                guide={{
                  howToRead: "Màu xanh/đỏ là phần bù Δh mà bộ lọc 3×3 vừa tự học ra để cộng vào h_LS của mẫu validation chưa từng thấy.",
                  whatToLookFor: "Bộ lọc tự phát hiện các điểm gai bất thường trên lưới để bù ngược dấu lại!",
                  takeaway: "Minh họa gọn quy trình Input h_LS → Residual Δh → Ground Truth h_perfect.",
                }}
              />
            </div>
          </div>
        )}
      </SectionCard>

      {/* SECTION 02: MULTI-SAMPLE SNR SWEEP & STATISTICAL AUDIT */}
      <SectionCard
        id="ch05-floor"
        title="02 · Thí nghiệm Quét SNR Liên tục (−4 → +20 dB) trên Cả 8 Mẫu & Phân phối Sai số"
        subtitle="Hiển thị rõ Mean, Median, Std, Khoảng tin cậy 95% (95% CI) và đếm bao nhiêu mẫu cải thiện / suy giảm"
        source="EDUCATIONAL_SIMULATION"
        provenanceNote={sweep?.method_disclaimer}
      >
        {sweep && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/25 p-3.5 text-xs text-amber-900 dark:text-amber-200 mb-4 space-y-1.5">
            <strong>Phân biệt 4 kiểu thí nghiệm nhiễu (Tránh hiểu sai khoa học):</strong>
            <div>{sweep.method_disclaimer}</div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 text-xs mb-4">
          <label className="block">
            <div className="flex justify-between font-mono font-semibold">
              <span>Kéo thử SNR bơm AWGN miền CSI:</span>
              <span className="text-[#0f4c81] dark:text-sky-300">{customSnr.toFixed(1)} dB</span>
            </div>
            <input type="range" min={-4} max={20} step={0.5} value={customSnr} onChange={(e) => setCustomSnr(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold">
              <span>Mẫu nổi bật trên biểu đồ đơn lẻ:</span>
              <span>Mẫu #{sampleIdx} (trong 8 mẫu)</span>
            </div>
            <input type="range" min={0} max={7} step={1} value={sampleIdx} onChange={(e) => setSampleIdx(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
        </div>

        {sweep && sweep.selected && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiTile
                label={`AWGN Input Mean @ ${sweep.selected.snr_db} dB`}
                value={sweep.selected.batch_stats.ls.mean.toFixed(6)}
                hint={`Median ${sweep.selected.batch_stats.ls.median.toFixed(5)} · Std ${sweep.selected.batch_stats.ls.std.toFixed(5)}`}
              />
              <KpiTile
                label="CNN Mean ± 95% CI (n=8)"
                value={sweep.selected.batch_stats.cnn.mean.toFixed(6)}
                hint={`CI: [${sweep.selected.batch_stats.cnn.ci95_low.toFixed(5)}, ${sweep.selected.batch_stats.cnn.ci95_high.toFixed(5)}]`}
                tone={sweep.selected.batch_stats.cnn_improved_count >= 5 ? "good" : "warn"}
              />
              <KpiTile
                label="Mẫu CNN thắng / thua LS"
                value={`${sweep.selected.batch_stats.cnn_improved_count} thắng / ${sweep.selected.batch_stats.cnn_degraded_count} suy giảm`}
                hint={`Trên 8 mẫu thực tế của mid.npz`}
                tone={sweep.selected.batch_stats.cnn_degraded_count > 0 ? "warn" : "good"}
              />
              <KpiTile
                label="Mẫu Transformer thắng / thua LS"
                value={`${sweep.selected.batch_stats.transformer_improved_count} thắng / ${sweep.selected.batch_stats.transformer_degraded_count} suy giảm`}
                hint={`Mean MSE = ${sweep.selected.batch_stats.transformer.mean.toFixed(6)}`}
                tone={sweep.selected.batch_stats.transformer_degraded_count > 0 ? "bad" : "accent"}
              />
            </div>

            <PlotlyChart
              dark={dark}
              height={340}
              data={[
                { type: "scatter", mode: "lines+markers", name: "Noisy Input Mean (8 mẫu)", x: sweep.curve.map((p) => p.snr_db), y: sweep.curve.map((p) => p.batch_stats.ls.mean), line: { color: "#ef4444", width: 2.5 } },
                { type: "scatter", mode: "lines+markers", name: "CNN Refiner Mean (8 mẫu)", x: sweep.curve.map((p) => p.snr_db), y: sweep.curve.map((p) => p.batch_stats.cnn.mean), line: { color: "#10b981", width: 3 } },
                { type: "scatter", mode: "lines+markers", name: "Transformer Refiner Mean (8 mẫu)", x: sweep.curve.map((p) => p.snr_db), y: sweep.curve.map((p) => p.batch_stats.transformer.mean), line: { color: "#2563eb", width: 2.5, dash: "dot" } },
              ]}
              layout={{
                title: `Quét MSE Trung bình trên Cả 8 Mẫu (−4 dB → +20 dB · Thang Log)`,
                xaxis: { title: "SNR (dB)" },
                yaxis: { title: "Mean MSE (Thấp = Tốt)", type: "log" },
                shapes: [
                  { type: "line", x0: 14, x1: 14, y0: 0, y1: 1, yref: "paper", line: { color: "#f59e0b", dash: "dash" } },
                  { type: "line", x0: customSnr, x1: customSnr, y0: 0, y1: 1, yref: "paper", line: { color: "#0f4c81", width: 2 } },
                ],
              }}
              guide={{
                howToRead: "Trục ngang là SNR (dB), trục dọc là MSE trung bình trên 8 mẫu. Đường thấp hơn có sai số nhỏ hơn. Vạch đứt cam 14 dB là biên trên của dải huấn luyện.",
                whatToLookFor: "Kéo SNR lên 16 hoặc 20 dB và nhìn KPI phía trên: thay vì phán 'tất cả đều hỏng', bạn sẽ đếm chính xác bao nhiêu trong 8 mẫu bị suy giảm so với LS thô!",
                takeaway: "Một đường vượt đường đầu vào cho thấy MSE trung bình tăng ở mức SNR đó. Kết quả đo trên CSI có nhiễu, chưa đo BLER.",
              }}
            />
          </div>
        )}

        <div className="mt-4">
          <CodeAccordion path="src/train.py" start={45} end={115} />
        </div>
      </SectionCard>

      <SectionCard id="ch05-pedagogy" title="03 · Tự kiểm tra Huấn luyện & Sàn lỗi 05A" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Việc huấn luyện mạng neural trên dải SNR rộng [−4, 14] dB khiến mạng học mức làm mịn trung dung mà không biết đầu vào đang sạch hay nhiễu.",
            analogy: "Giống kính chống chói không tự đổi độ tối: rất hữu ích dưới nắng trưa gắt (SNR thấp) nhưng khi bước vào phòng sáng dịu (SNR rất cao) lại hơi làm tối cảnh vật đi một chút.",
            formulaLatex: String.raw`\mathrm{CI}_{95\%} = \bar{x} \pm 1.96\frac{s}{\sqrt{n}}, \qquad \mathrm{SNR}_{\mathrm{train}} \sim \mathcal{U}(-4,\, 14)\text{ dB}`,
            symbols: [
              { sym: String.raw`\bar{x}, s`, desc: "Trung bình mẫu (Mean) và Độ lệch chuẩn (Std) qua 8 mẫu kênh." },
              { sym: String.raw`n=8`, desc: "Kích thước batch trong mỗi file fixture {low,mid,high}.npz." },
            ],
            manualSteps: [
              "Trên high.npz (14 dB) đã lưu, LS MSE = 0.004767, CNN = 0.003718 (vẫn thắng), Transformer = 0.012956 (kém hơn LS 2.7 lần).",
              "Khi quét tới 18–20 dB trên mid.npz với AWGN CSI, số mẫu suy giảm của Transformer và CNN tăng lên — báo hiệu ranh giới áp dụng của mô hình không có SNR conditioning.",
            ],
            repoEvidence: "src/train.py:L56 lấy mẫu uniform snr_db giữa snr_min=-4.0 và snr_max=14.0.",
            pitfalls: [
              "Đánh đồng AWGN bơm thẳng lên h_perfect (nhanh trên Web) với đầy đủ chuỗi OFDM + DM-RS + nội suy LS trong Sionna.",
            ],
            quiz: {
              question: "Tại sao thống kê trên 8 mẫu (Mean, Median, Std, improved/degraded count) lại đáng tin hơn nhìn 1 mẫu đơn lẻ?",
              options: [
                "Vì làm cho file ONNX nhỏ hơn",
                "Vì phản ánh độ phân tán thống kê giữa các hiện thực kênh fading khác nhau thay vì suy diễn quá mức từ 1 trường hợp may mắn hoặc xui xẻo",
                "Vì Mean lúc nào cũng bằng Median",
                "Vì giảm thời gian chạy về 0 ms",
              ],
              correctIndex: 1,
              explanation: "Mỗi mẫu kênh CDL-C có mức fading khác nhau; báo cáo cả Mean, Median, Std, 95% CI và số mẫu thắng/thua giúp kết luận khách quan hơn hẳn.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Training Playground chạy Adam thật trên dữ liệu Sionna (tách Train 6 mẫu / Validation 2 mẫu) để quan sát hội tụ không ảo giác.",
          "Quét SNR trên cả 8 mẫu bổ sung đầy đủ Mean, Median, Std, 95% CI và đếm mẫu thắng/thua, kèm phân biệt rõ CSI-AWGN vs Full PUSCH.",
        ]}
        teachBack="Thay vì giả vờ rằng AI lúc nào cũng thắng, thí nghiệm quét tới 20 dB thống kê trên cả 8 mẫu cho thấy chính xác biên giới hoạt động của mô hình train dải rộng và giải thích tại sao hệ thống thực cần cơ chế tắt AI ở vùng kênh quá sạch."
        codeRefs={[{ path: "src/train.py:L45-L115", role: "train() sinh kênh Sionna + Adam MSE + metadata JSON" }]}
        nextStep="Chương 05B: Theo dõi quá trình biến PyTorch state_dict thành ONNX opset 17, external .onnx.data, SHA-256 và so sánh FP32/TorchScript/INT8!"
      />
    </div>
  );
}
