import type { LabBundle, ProvenanceInfo } from "../types";

export type LevelId = "level1" | "level2" | "level3" | "level4" | "capstone";

export interface ChapterMeta {
  id: string;
  num: string;
  level: LevelId;
  title: string;
  subtitle: string;
  prerequisites: string[];
}

export const LEVEL_LABELS: Record<LevelId, { title: string; badge: string }> = {
  level1: { title: "Level 1 · Nền tảng Toán & Tín hiệu", badge: "Từ con số 0" },
  level2: { title: "Level 2 · Viễn thông & 5G NR PHY", badge: "OFDM · LS · LMMSE" },
  level3: { title: "Level 3 · Deep Learning Channel Est.", badge: "CNN · Transformer · ONNX" },
  level4: { title: "Level 4 · Thực nghiệm, MIMO & O-RAN", badge: "Benchmark & Lab" },
  capstone: { title: "Kiểm tra, Từ điển & Knowledge Graph", badge: "Phỏng vấn & Tra cứu" },
};

export const CHAPTERS: ChapterMeta[] = [
  // LEVEL 1
  {
    id: "ch00a",
    num: "00A",
    level: "level1",
    title: "Sóng, Tần số & Nhiễu là gì?",
    subtitle: "Hiểu sóng điện từ từ số 0 với Interactive Wave Simulator: Biên độ A, Tần số f, Pha φ, Chu kỳ, Bước sóng và Nhiễu.",
    prerequisites: [],
  },
  {
    id: "ch00b",
    num: "00B",
    level: "level1",
    title: "Số phức & Mặt phẳng I/Q",
    subtitle: "Kéo điểm trên mặt phẳng phức z = Re + j·Im để hiểu biên độ |z|, pha ∠z, số phức liên hợp và phép nhân/chia quay pha.",
    prerequisites: ["ch00a"],
  },
  {
    id: "ch00c",
    num: "00C",
    level: "level1",
    title: "dB, SNR, Eb/N0 & AWGN",
    subtitle: "Vì sao viễn thông dùng decibel? Máy tính đổi dB ↔ tuyến tính, phân biệt SNR / Eb/N0 / Es/N0 và phương sai nhiễu No.",
    prerequisites: ["ch00a", "ch00b"],
  },
  {
    id: "ch00d",
    num: "00D",
    level: "level1",
    title: "Đại số Tuyến tính & Tensor Repo",
    subtitle: "Từ Scalar → Vector → Matrix → Tensor 7 chiều [B,RX,RX_ant,TX,streams,T,F] → [N,2,14,48] của src/models.py.",
    prerequisites: ["ch00b"],
  },

  // LEVEL 2
  {
    id: "ch01",
    num: "01",
    level: "level2",
    title: "Hành trình 11 bước Gói tin 5G",
    subtitle: "Từ dữ liệu người dùng → LDPC → QPSK → Sóng CDL-C → LS → Neural Refiner → LMMSE → BLER & lưới 100 gói tin thật.",
    prerequisites: ["ch00a", "ch00c"],
  },
  {
    id: "ch02a",
    num: "02A",
    level: "level2",
    title: "Điều chế BPSK, QPSK & QAM",
    subtitle: "Interactive Constellation Diagram (BPSK, QPSK, 16-QAM, 64-QAM), Gray coding, ranh giới quyết định và SER/BER theo SNR.",
    prerequisites: ["ch00b", "ch00c"],
  },
  {
    id: "ch02b",
    num: "02B",
    level: "level2",
    title: "OFDM, IFFT/FFT & Cyclic Prefix",
    subtitle: "Bật tắt nhiều sóng mang con trực giao đồng bộ miền thời gian ↔ tần số, vì sao OFDM miễn nhiễm nhiễu xuyên ký tự.",
    prerequisites: ["ch00a", "ch00b"],
  },
  {
    id: "ch02c",
    num: "02C",
    level: "level2",
    title: "Kênh Đa đường, Doppler & Fading",
    subtitle: "Interactive Multipath Simulator: thêm bớt tia dội tường, độ trễ, tốc độ (0–3 m/s = 10.8 km/h) vs kênh chuẩn 3GPP CDL-C.",
    prerequisites: ["ch02b"],
  },
  {
    id: "ch02",
    num: "02D",
    level: "level2",
    title: "Lưới PUSCH 14×48 và vị trí DM-RS minh họa",
    subtitle: "Khám phá từng ô Data RE vs Pilot DM-RS trên 3 fixture Sionna (-2 / 8 / 14 dB) và bản đồ số phức ONNX thật.",
    prerequisites: ["ch02b", "ch02c"],
  },
  {
    id: "ch03",
    num: "03",
    level: "level2",
    title: "Ước lượng Kênh LS & Phần dư Δh",
    subtitle: "Tự thay số X, H, W → Y và H_LS = YX*/|X|²; so sánh nội suy nn vs lin; theo dõi trace 7 bước có ghi chú dựng lại.",
    prerequisites: ["ch00b", "ch02"],
  },
  {
    id: "ch03b",
    num: "03B",
    level: "level2",
    title: "Cân bằng ZF/LMMSE & Giải mã LDPC",
    subtitle: "Chòm sao trước & sau cân bằng kênh, khuếch đại nhiễu ở ZF, soft LLR, lỗi err_var và vì sao MSE giảm ≠ BLER giảm cùng tỷ lệ.",
    prerequisites: ["ch02a", "ch03"],
  },

  // LEVEL 3
  {
    id: "ch04a",
    num: "04A",
    level: "level3",
    title: "Mạng Neural từ Con số 0",
    subtitle: "Mini NN Playground: Neuron, Trọng số, Bias, ReLU, MSE Loss, Backprop và animation Gradient Descent + Adam từng bước.",
    prerequisites: ["ch00d"],
  },
  {
    id: "ch04",
    num: "04B",
    level: "level3",
    title: "Kiến trúc CNN 5 lớp (28,930 params)",
    subtitle: "Hai chế độ: Học nguyên lý (kernel minh họa) vs Trọng số ONNX thật (Conv1..5, feature map, trước/sau ReLU, parity 2.38e-7).",
    prerequisites: ["ch04a", "ch03"],
  },
  {
    id: "ch04c",
    num: "04C",
    level: "level3",
    title: "Kiến trúc Transformer (25,570 params)",
    subtitle: "Ma trận Self-Attention 48×48 (2 Layers × 4 Heads) trích trực tiếp từ ONNX thật + phân tích ảnh hưởng thiếu Positional Encoding.",
    prerequisites: ["ch04a", "ch04"],
  },
  {
    id: "ch05",
    num: "05A",
    level: "level3",
    title: "Huấn luyện & Quét SNR (−4..+20 dB)",
    subtitle: "Live Training Playground bằng Adam trên Sionna patches + Quét SNR 8 mẫu kèm Mean, Median, Std, 95% CI & cải thiện/suy giảm.",
    prerequisites: ["ch04", "ch04c"],
  },
  {
    id: "ch05b",
    num: "05B",
    level: "level3",
    title: "Đóng gói ONNX, SHA-256 & Quantization",
    subtitle: "State_dict → ONNX opset 17 + external .onnx.data, parity < 1e-4, SHA-256 provenance, FP32 vs TorchScript vs INT8.",
    prerequisites: ["ch05"],
  },

  // LEVEL 4
  {
    id: "ch06",
    num: "06A",
    level: "level4",
    title: "Đánh giá BLER, Monte Carlo & CPU",
    subtitle: "BLER/MSE/NMSE/Relative Gain/Latency kèm Hướng dẫn 8 câu đọc biểu đồ, Monte Carlo CI và thực tế p99 CPU vs slot 5G.",
    prerequisites: ["ch03b", "ch05b"],
  },
  {
    id: "ch06b",
    num: "06B",
    level: "level4",
    title: "Mô phỏng MIMO (1×1, 1×2, 2×1, 2×2)",
    subtitle: "Chỉnh ma trận kênh H trực tiếp: Rank, Định thức, Singular Values, Condition Number, suy biến hạng vs tách luồng tuyến tính.",
    prerequisites: ["ch00d", "ch06"],
  },
  {
    id: "ch07",
    num: "07",
    level: "level4",
    title: "Service API, O-RAN & 5 Chính sách Rollback",
    subtitle: "So sánh gọi ONNX nội bộ vs HTTP ASGI thật tới service/app.py, 5 chiến lược E2/RIC rollback và 5 giới hạn trung thực.",
    prerequisites: ["ch05b", "ch06"],
  },
  {
    id: "lab",
    num: "LAB",
    level: "level4",
    title: "Experiment Playground (Phòng Thí nghiệm)",
    subtitle: "Tự cấu hình & chạy thí nghiệm công bằng (Fixture / NumPy), lưu & so sánh 2 thí nghiệm, xuất CSV/JSON/Python.",
    prerequisites: ["ch05", "ch06"],
  },

  // CAPSTONE & GLOSSARY
  {
    id: "ch08",
    num: "08",
    level: "capstone",
    title: "Kiểm tra, Bảo vệ & Phỏng vấn 5G AI",
    subtitle: "Kiểm tra đầu vào và cuối khóa, tính tay, luyện bảo vệ từ 30 giây đến 15 phút và phỏng vấn kỹ thuật.",
    prerequisites: ["ch06", "ch07"],
  },
  {
    id: "ch09",
    num: "09",
    level: "capstone",
    title: "Từ điển và sơ đồ kiến thức",
    subtitle: "Bách khoa thuật ngữ 14 trường (ví dụ số, đơn vị, mã nguồn, tiên quyết) + Sơ đồ tri thức tương tác Sóng → Deployment.",
    prerequisites: [],
  },
];

export const DEFAULT_PROVENANCE_CATALOG: Record<string, ProvenanceInfo> = {
  REAL_ONNX_INFERENCE: {
    label: "ONNX Thực tế",
    origin: "Chạy trực tiếp cnn_refiner.onnx / transformer_refiner.onnx trên onnxruntime.",
    model: "CNN (28,930 params) / Transformer (25,570 params)",
    formula: "h_hat = h_LS + Refiner_ONNX(h_LS)",
    files: ["service/inference.py", "service/artifacts/"],
    reproducible: true,
  },
  SIONNA_FIXTURE: {
    label: "Fixture Sionna",
    origin: "Dữ liệu đọc trực tiếp từ service/fixtures/{low,mid,high}.npz.",
    model: "3GPP TR 38.901 CDL-C (3.5 GHz, 100 ns, 0–3 m/s)",
    formula: "noisy = _to_grid(h_LS_nn), perfect = _to_grid(h_perfect)",
    files: ["service/fixtures/gen_fixtures.py"],
    reproducible: true,
  },
  HISTORICAL_BENCHMARK: {
    label: "Benchmark Lịch sử",
    origin: "Kết quả BLER, MIMO 2×2 và CPU p99 được tác giả repo đo trước và lưu trong README / docs.",
    model: "PyTorch + Sionna 2.0.1",
    formula: "BLER = failed_blocks / total_blocks",
    files: ["README.md", "docs/repo-analysis.vi.md", "src/evaluate.py"],
    reproducible: false,
  },
  LIVE_PHY_SIMULATION: {
    label: "Mô phỏng Vật lý Trực tiếp",
    origin: "Bơm nhiễu AWGN có kiểm soát lên kênh Sionna thật và chạy ONNX live.",
    model: "ONNX Runtime + CSI AWGN",
    formula: "h_noisy = h_perfect + sqrt(No/2)·N(0,1)",
    files: ["learning_lab/backend/visualizers.py"],
    reproducible: true,
  },
  EDUCATIONAL_SIMULATION: {
    label: "Mô phỏng Sư phạm",
    origin: "Mô phỏng nhanh bằng NumPy / TypeScript giúp hiểu cơ chế mà không cần Sionna/GPU.",
    model: "Mô hình sư phạm tối giản",
    formula: "y(t) = A sin(2πft + φ) + w(t); Y = HX + W",
    files: ["learning_lab/backend/visualizers.py"],
    reproducible: true,
  },
  ILLUSTRATIVE_EXAMPLE: {
    label: "Ví dụ Minh họa",
    origin: "Trọng số mẫu đơn giản hóa giúp nhẩm tay trước khi xem trọng số ONNX thật.",
    model: "Illustrative toy weights",
    formula: "z = sum(W * x) + b",
    files: ["learning_lab/backend/visualizers.py"],
    reproducible: true,
  },
  THEORETICAL_CALCULATION: {
    label: "Công thức Lý thuyết",
    origin: "Biến đổi toán học giải tích chính xác.",
    model: "Analytical formula",
    formula: "No = 1 / (10^(SNR/10) * m * R)",
    files: ["src/baseline.py", "src/models.py"],
    reproducible: true,
  },
};

export function resolveProvenance(
  tag: string,
  bundle?: LabBundle | null
): ProvenanceInfo {
  const aliasMap: Record<string, string> = {
    real_experiment: "HISTORICAL_BENCHMARK",
    toy_demo: "EDUCATIONAL_SIMULATION",
    live_simulation: "LIVE_PHY_SIMULATION",
  };
  const key = aliasMap[tag] ?? tag;
  return (
    bundle?.provenance_catalog?.[key] ??
    DEFAULT_PROVENANCE_CATALOG[key] ??
    DEFAULT_PROVENANCE_CATALOG.THEORETICAL_CALCULATION
  );
}
