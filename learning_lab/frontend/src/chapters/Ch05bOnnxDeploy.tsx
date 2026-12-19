import type { LabBundle, LearningDepth } from "../types";
import { ChapterHeader, ChapterSummaryCard, CodeAccordion, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";

export function Ch05bOnnxDeploy({
  bundle,
  depth = "basic",
  onDepthChange,
}: {
  bundle: LabBundle;
  depth?: LearningDepth;
  onDepthChange?: (d: LearningDepth) => void;
}) {
  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu trọn vẹn hành trình đóng gói từ PyTorch Research sang Production Service: PyTorch state_dict → Checkpoint .pt → ONNX Graph (opset 17) + External Data (.onnx.data) → Numerical Parity → SHA-256 Provenance → FP32 vs TorchScript vs INT8 Dynamic Quantization."
        dataSourceNote="Toàn bộ thông số kích thước, parity, final_loss, SHA-256 đọc từ service/artifacts/{cnn,transformer}_manifest.json; số liệu speedup CPU đọc từ bảng README (src/benchmark.py)."
        source="REAL_ONNX_INFERENCE"
        firstSectionId="ch05b-artifacts"
        prerequisites={["ch05"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Lúc huấn luyện cần cả bộ công cụ đồ sộ (PyTorch + Sionna nặng hàng GB), nhưng khi đem chạy phục vụ ta rút gọn chỉ giữ bộ khung phép toán (ONNX) nặng ~115 KB và đóng dấu vân tay SHA-256 để chống nhầm lẫn phiên bản."
        technicalText="service/export_model.py xuất riêng phần refiner với trục batch động {'grid': {0: 'batch'}} và ngưỡng kiểm định parity max(|PyTorch − ONNX|) < 10⁻⁴. Trọng số lớn đặt trong file sidecar `.onnx.data`."
        researchText="Lưu ý hai chi tiết kiểm toán từ docs/repo-analysis.vi.md: (1) Nếu export ONNX lỗi, exporter ghi fallback TorchScript `.pt.ts` trong khi `service/inference.py` chỉ nạp `.onnx`; (2) Trong `src/benchmark.py`, INT8 chỉ áp cho `in_proj` & `out_proj` của Transformer, khiến batch nhỏ chậm hơn FP32 (0.63×)."
      />

      <SectionCard
        id="ch05b-artifacts"
        title="01 · Bảng Provenance Thật của 2 Artifact ONNX Đang Chạy Trên Server"
        subtitle="Mọi trường bên dưới được đọc sống từ service/artifacts/*_manifest.json qua API /api/bundle"
        source="REAL_ONNX_INFERENCE"
      >
        <div className="grid gap-4 md:grid-cols-2 mb-4">
          {bundle.meta.models.map((m) => (
            <div key={m.name} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold uppercase text-[#0f4c81] dark:text-sky-300">{m.name}_refiner.onnx</span>
                <span className="rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 font-mono text-emerald-700 dark:text-emerald-300">
                  {m.artifact_size_kb} KiB (gồm .onnx + .onnx.data)
                </span>
              </div>
              {m.provenance && (
                <div className="grid grid-cols-2 gap-2">
                  <KpiTile label="Final Minibatch Loss" value={m.provenance.training_run.final_loss.toFixed(6)} tone="accent" />
                  <KpiTile label="PyTorch ↔ ONNX Parity" value={m.provenance.parity_max_diff.toExponential(2)} hint="Đạt chuẩn (< 1e-4)" tone="good" />
                  <div className="col-span-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2.5 font-mono text-[11px] space-y-1 break-all">
                    <div><strong>Định dạng:</strong> {m.provenance.export_format.toUpperCase()} opset {m.provenance.onnx_opset} (dynamic batch)</div>
                    <div><strong>Train config:</strong> steps={m.provenance.training_run.steps}, batch={m.provenance.training_run.batch_size}, lr={m.provenance.training_run.lr}, seed={m.provenance.training_run.seed}, SNR [{m.provenance.training_run.snr_min_db}, {m.provenance.training_run.snr_max_db}] dB</div>
                    <div><strong>Checkpoint gốc:</strong> {m.provenance.checkpoint_file}</div>
                    <div className="text-slate-500"><strong>SHA-256:</strong> {m.provenance.checkpoint_sha256}</div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-3 text-xs mb-4">
          <KaTeXFormula
            block
            label="Luồng xuất & kiểm định trong service/export_model.py"
            latex={String.raw`\begin{aligned}
              &\texttt{state\_dict (.pt)} \xrightarrow{\text{ONNX opset 17}} \texttt{refiner.onnx + .onnx.data} \\
              &\xrightarrow{\text{check\_parity}} \max|\Delta| < 10^{-4} \xrightarrow{\text{SHA-256}} \texttt{manifest.json}
            \end{aligned}`}
          />
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-[12.5px]">
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5"><strong>FP32 (Chuẩn):</strong> 32-bit dấu phẩy động, độ chính xác đầy đủ.</div>
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5"><strong>FP16 (GPU):</strong> Nửa độ chính xác — cắt 2× băng thông trên Tensor Core GPU.</div>
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5"><strong>TorchScript:</strong> Gộp op đồ thị (CNN batch 256 đạt 1.06×).</div>
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5"><strong>Dynamic INT8:</strong> Đổi float↔int8 lúc chạy → Transformer nhỏ bị chậm (0.63×).</div>
          </div>
        </div>

        <CodeAccordion path="service/export_model.py" start={1} end={113} />
      </SectionCard>

      <SectionCard id="ch05b-pedagogy" title="02 · Giải thích & Tự kiểm tra Đóng gói 05B" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Khi deploy lên server/cloud, bạn bắt buộc phải giữ lại hai file: `*_refiner.onnx` (cấu trúc đồ thị) và `*_refiner.onnx.data` (chứa trọng số lớn), kèm `*_manifest.json` để truy vết nguồn gốc.",
            analogy: "`.onnx` giống mục lục và bản thiết kế đường đi của nhà máy, còn `.onnx.data` là kho nguyên liệu nặng nằm cạnh. Thiếu một trong hai file thì dây chuyền không chạy được.",
            formulaLatex: String.raw`2{,}794\text{ B (.onnx)} + 115{,}200\text{ B (.onnx.data)} = 117{,}994\text{ B} = \mathbf{115.23\text{ KiB}}`,
            symbols: [
              { sym: String.raw`\text{dynamic\_axes}`, desc: "Cho phép 1 file ONNX nhận mọi kích thước batch B=1, B=8, hay MIMO N=32." },
              { sym: String.raw`\text{Parity}`, desc: "Chứng minh quá trình chuyển đồ thị không làm sai phép tính của mô hình." },
            ],
            manualSteps: [
              "Đọc service/artifacts/cnn_refiner.onnx (2,794 bytes) + cnn_refiner.onnx.data (115,200 bytes) = 117,994 bytes / 1,024 = 115.23 KiB.",
              "Đọc transformer_refiner.onnx (19,779 bytes) + .data (100,096 bytes) = 119,875 bytes / 1,024 = 117.07 KiB.",
            ],
            repoEvidence: "service/inference.py:L25-L31 cộng `os.path.getsize(path) + os.path.getsize(data_path)` để báo dung lượng thực.",
            pitfalls: [
              "Quên mang theo file `.onnx.data` khi đóng gói Docker hoặc chép artifact sang máy khác.",
            ],
            quiz: {
              question: "Vì sao kích thước ONNX của CNN (115.23 KiB) nhỏ hơn Transformer (117.07 KiB) dù CNN có nhiều tham số hơn (28,930 > 25,570)?",
              options: [
                "Vì CNN bị nén INT8",
                "Vì đồ thị Multi-Head Attention + LayerNorm của Transformer sinh ra phần metadata `.onnx` cồng kềnh hơn nhiều (19.3 KiB vs 2.7 KiB)",
                "Vì Transformer chứa cả Sionna",
                "Vì CNN bỏ bias",
              ],
              correctIndex: 1,
              explanation: "Trọng số `.onnx.data` của Transformer nhỏ hơn (100 KB vs 115 KB), nhưng file đồ thị `.onnx` chứa các toán tử Attention lớn gấp 7 lần CNN!",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "PyTorch state_dict được xuất sang ONNX opset 17 với dynamic batch, kiểm định parity < 10⁻⁴ và băm SHA-256 vào manifest.",
          "File trọng số `.onnx.data` phải luôn đi cùng `.onnx`; độ lệch parity đạt ~3.58e-7 (CNN) và ~5.96e-7 (Transformer).",
        ]}
        teachBack="Để triển khai gọn nhẹ không phụ thuộc PyTorch/Sionna, repo xuất mạng ra chuẩn ONNX opset 17 nhận batch động, kiểm tra sai lệch số học xuống dưới 1 phần triệu so với PyTorch rồi gắn mã băm SHA-256 để truy vết đầy đủ."
        codeRefs={[{ path: "service/export_model.py:L21-L75", role: "export_onnx, check_parity & write_manifest" }]}
        nextStep="Level 4 — Chương 06A: Phân tích toàn bộ Benchmark (BLER, MSE, NMSE, Relative Gain, Latency) & Monte Carlo Uncertainty!"
      />
    </div>
  );
}
