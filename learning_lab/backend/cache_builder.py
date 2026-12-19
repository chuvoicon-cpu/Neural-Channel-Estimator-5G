"""Bundle builder, 7-tier provenance registry & ONNX/fixture analytics for 5G Learning Lab."""

from __future__ import annotations

import importlib.util
import time
from pathlib import Path
from typing import Any

import numpy as np

from service import inference

REPO_ROOT = Path(__file__).resolve().parents[2]
FIXTURES_DIR = REPO_ROOT / "service" / "fixtures"
ARTIFACTS_DIR = REPO_ROOT / "service" / "artifacts"

# Verified benchmark figures from README.md / README.vi.md & docs/repo-analysis.vi.md
BLER_TABLE = [
    {"snr_db": 7.0, "baseline_ls": 1.000, "cnn": 0.953, "transformer": 0.955},
    {"snr_db": 7.5, "baseline_ls": 0.865, "cnn": 0.418, "transformer": 0.529},
    {"snr_db": 8.0, "baseline_ls": 0.338, "cnn": 0.094, "transformer": 0.229},
    {"snr_db": 8.5, "baseline_ls": 0.113, "cnn": 0.064, "transformer": 0.123},
    {"snr_db": 9.0, "baseline_ls": 0.066, "cnn": 0.035, "transformer": 0.123},
    {"snr_db": 9.5, "baseline_ls": 0.033, "cnn": 0.023, "transformer": 0.074},
    {"snr_db": 10.0, "baseline_ls": 0.027, "cnn": 0.023, "transformer": 0.055},
]

CPU_COMPRESSION_BENCHMARK = [
    {"batch_size": 8, "model": "CNN", "technique": "TorchScript trace+freeze", "fp32_ms": 3.02, "opt_ms": 3.22, "speedup": "0.94x"},
    {"batch_size": 8, "model": "Transformer", "technique": "INT8 dynamic quant (proj)", "fp32_ms": 12.56, "opt_ms": 19.83, "speedup": "0.63x"},
    {"batch_size": 256, "model": "CNN", "technique": "TorchScript trace+freeze", "fp32_ms": 158.1, "opt_ms": 149.9, "speedup": "1.06x"},
    {"batch_size": 256, "model": "Transformer", "technique": "INT8 dynamic quant (proj)", "fp32_ms": 788.7, "opt_ms": 1071.3, "speedup": "0.74x"},
]

REALTIME_SLOT_BENCHMARK = [
    {"model": "CNN", "p50_ms": 1.78, "p95_ms": 5.38, "p99_ms": 11.58, "fits_1ms_15khz": "Không", "fits_05ms_30khz": "Không", "fits_025ms_60khz": "Không"},
    {"model": "Transformer", "p50_ms": 3.05, "p95_ms": 6.20, "p99_ms": 8.52, "fits_1ms_15khz": "Không", "fits_05ms_30khz": "Không", "fits_025ms_60khz": "Không"},
]

MIMO_2X2_VERIFIED = [
    {
        "snr_db": 14.0,
        "baseline_ls": 0.172,
        "cnn": 0.109,
        "relative_reduction_pct": 36.6,
        "note": "Yêu cầu 2 anten thu cho bộ dò tuyến tính 2-layer (1 anten thu khiến ma trận H hạng 1 < 2, thiếu bậc tự do tuyến tính → BLER 100%).",
    }
]

HONEST_LIMITATIONS = [
    {
        "area": "Dữ liệu mô phỏng Sionna (không phải log mạng thật)",
        "reality": "Sinh từ kênh chuẩn 3GPP TR 38.901 CDL-C (3.5 GHz, delay spread 100 ns, tốc độ 0–3 m/s tức tối đa 10.8 km/h).",
        "impact": "Vật lý OFDM/LDPC là thật, nhưng nhiễu phi tuyến phần cứng RF (PA, phase noise) và lưu lượng thương mại chưa có.",
    },
    {
        "area": "Chênh lệch nội suy LS giữa baseline (lin) và neural (nn)",
        "reality": "PUSCHReceiver baseline dùng LS nội suy tuyến tính (lin), còn wrapper neural & fixture dùng PUSCHLSChannelEstimator mặc định (nn) và giữ nguyên err_var của LS.",
        "impact": "Chênh lệch BLER trong bảng lịch sử gộp cả ảnh hưởng nội suy và mạng hiệu chỉnh; muốn tách bạch hoàn toàn cần so đủ LS-lin vs LS-nn vs LS-nn+Refiner.",
    },
    {
        "area": "Ngân sách Real-time CPU vượt deadline 5G NR",
        "reality": "Trên CPU batch=1, p99 của CNN (11.58 ms) và Transformer (8.52 ms) vượt xa slot 1.0 ms (15 kHz), 0.5 ms (30 kHz), 0.25 ms (60 kHz).",
        "impact": "Không thể chạy Python/CPU inline PHY; triển khai thật cần GPU/TensorRT/ASIC và runtime thời gian thực cứng.",
    },
    {
        "area": "Sàn lỗi ở SNR cao & Thiếu SNR conditioning",
        "reality": "Model huấn luyện trên SNR ∈ [−4, 14] dB mà không đưa SNR vào đầu vào. Ở SNR sạch (14–20 dB), một số mẫu có MSE sau refiner cao hơn LS thô.",
        "impact": "Phù hợp cho vùng biên phủ sóng (7.5–9.0 dB), cần gating/tắt AI khi kênh đã rất sạch.",
    },
    {
        "area": "O-RAN Stub & Vắng checkpoint .pt gốc",
        "reality": "oran-stub/ là TCP JSON loopback (không phải E2AP ASN.1). Checkpoint checkpoints/*.pt và CSV gốc không commit trong repo (chỉ còn 2 ONNX + manifest + fixtures).",
        "impact": "Mọi BLER cũ là HISTORICAL_BENCHMARK cần train lại (khi có PyTorch/Sionna) để tái tạo; ONNX inference & fixtures chạy live 100%.",
    },
]

PROVENANCE_CATALOG = {
    "REAL_ONNX_INFERENCE": {
        "label": "ONNX Thực tế",
        "origin": "Chạy trực tiếp cnn_refiner.onnx (115.23 KiB) & transformer_refiner.onnx (117.07 KiB) trên onnxruntime CPU.",
        "model": "CNNChannelEstimator (28,930 params) / TransformerChannelEstimator (25,570 params)",
        "formula": "h_hat = h_LS + Refiner_ONNX(h_LS)",
        "files": ["service/inference.py", "service/artifacts/cnn_refiner.onnx", "service/artifacts/transformer_refiner.onnx"],
        "reproducible": True,
    },
    "SIONNA_FIXTURE": {
        "label": "Fixture Sionna",
        "origin": "Đọc từ service/fixtures/{low,mid,high}.npz (8 mẫu/mức, 2×14×48) đã sinh từ NVIDIA Sionna CDL-C.",
        "model": "3GPP TR 38.901 CDL-C (3.5 GHz, 100 ns, 0–3 m/s = 10.8 km/h)",
        "formula": "noisy = _to_grid(h_LS_nn), perfect = _to_grid(h_perfect)",
        "files": ["service/fixtures/gen_fixtures.py", "service/fixtures/mid.npz"],
        "reproducible": True,
    },
    "HISTORICAL_BENCHMARK": {
        "label": "Benchmark Lịch sử",
        "origin": "Số liệu BLER (512 codewords/điểm), MIMO 2×2, TorchScript/INT8 và CPU p99 được tác giả repo đo và ghi nhận trong README & docs/repo-analysis.vi.md.",
        "model": "PyTorch + Sionna 2.0.1 PUSCHReceiver (LMMSE + LDPC)",
        "formula": "BLER = failed_transport_blocks / total_transport_blocks",
        "files": ["README.md", "README.vi.md", "docs/repo-analysis.vi.md", "src/evaluate.py", "src/benchmark.py"],
        "reproducible": False,
    },
    "LIVE_PHY_SIMULATION": {
        "label": "Mô phỏng Vật lý Trực tiếp",
        "origin": "Tính toán động phía backend trên kênh Sionna thật + nhiễu AWGN có kiểm soát (ví dụ SNR Sweep).",
        "model": "ONNX Runtime trên kênh h_perfect từ Sionna",
        "formula": "h_noisy = h_perfect + sqrt(No/2)·N(0,1)",
        "files": ["learning_lab/backend/visualizers.py", "src/baseline.py"],
        "reproducible": True,
    },
    "EDUCATIONAL_SIMULATION": {
        "label": "Mô phỏng Sư phạm",
        "origin": "Mô phỏng đơn giản bằng NumPy/TypeScript (sóng sin, multipath tổng hợp, gradient descent mini, QPSK BER) để hiểu bản chất mà không cần GPU/Sionna.",
        "model": "Sóng đa đường tổng hợp / Bộ lọc tuyến tính-CNN mini",
        "formula": "y(t) = A·sin(2πft + φ) + w(t); Y = HX + W",
        "files": ["learning_lab/backend/visualizers.py"],
        "reproducible": True,
    },
    "ILLUSTRATIVE_EXAMPLE": {
        "label": "Ví dụ Minh họa",
        "origin": "Trọng số mẫu hoặc sơ đồ đơn giản hóa (ví dụ kernel làm mượt 3×3, Q/K/V 8-token) để minh họa phép tính tay trước khi mở trọng số thật.",
        "model": "Toy illustrative parameters",
        "formula": "z[s,f] = sum(W * x) + b",
        "files": ["learning_lab/backend/visualizers.py"],
        "reproducible": True,
    },
    "THEORETICAL_CALCULATION": {
        "label": "Công thức Lý thuyết",
        "origin": "Biến đổi đại số & lý thuyết thông tin chuẩn (dB ↔ tuyến tính, ebno_to_no, đếm tham số, tính hạng ma trận MIMO).",
        "model": "Exact analytical math",
        "formula": "No = 1 / (10^(SNR/10) * m * R)",
        "files": ["src/baseline.py", "src/models.py"],
        "reproducible": True,
    },
}


def detect_environment() -> dict[str, Any]:
    return {
        "numpy": importlib.util.find_spec("numpy") is not None,
        "onnxruntime": importlib.util.find_spec("onnxruntime") is not None,
        "torch": importlib.util.find_spec("torch") is not None,
        "sionna": importlib.util.find_spec("sionna") is not None,
        "full_phy_ready": (
            importlib.util.find_spec("torch") is not None
            and importlib.util.find_spec("sionna") is not None
        ),
    }


def load_fixtures() -> dict[str, dict[str, Any]]:
    fixtures: dict[str, dict[str, Any]] = {}
    for bucket in ("low", "mid", "high"):
        path = FIXTURES_DIR / f"{bucket}.npz"
        if path.exists():
            with np.load(path) as data:
                fixtures[bucket] = {
                    "noisy": np.array(data["noisy"], dtype=np.float32),
                    "perfect": np.array(data["perfect"], dtype=np.float32),
                    "snr_db": float(data["snr_db"]),
                }
    return fixtures


def build_lab_bundle(fixtures: dict[str, dict[str, Any]]) -> dict[str, Any]:
    inference.load_sessions()
    models_meta = []
    for name in inference.available_models():
        models_meta.append(
            {
                "name": name,
                "artifact_size_kb": round(inference.artifact_size_kb(name), 2),
                "provenance": inference.provenance(name),
            }
        )

    fixture_eval = []
    for bucket in ("low", "mid", "high"):
        if bucket not in fixtures:
            continue
        fx = fixtures[bucket]
        noisy, perfect = fx["noisy"], fx["perfect"]
        t0 = time.perf_counter()
        raw_mse = float(np.mean((noisy - perfect) ** 2))
        ls_ms = (time.perf_counter() - t0) * 1000.0

        row: dict[str, Any] = {
            "bucket": bucket,
            "snr_db": fx["snr_db"],
            "batch_shape": list(noisy.shape),
            "raw_ls_mse": round(raw_mse, 6),
            "ls_eval_ms": round(ls_ms, 4),
        }
        for name in inference.available_models():
            delta, lat_ms = inference.run(name, noisy)
            refined = noisy + delta
            mse = float(np.mean((refined - perfect) ** 2))
            gain_pct = (raw_mse - mse) / raw_mse * 100.0 if raw_mse > 0 else 0.0
            row[f"{name}_mse"] = round(mse, 6)
            row[f"{name}_latency_ms"] = round(lat_ms, 3)
            row[f"{name}_mse_reduction_pct"] = round(gain_pct, 2)
        fixture_eval.append(row)

    return {
        "meta": {
            "project": "Neural-Channel-Estimator-5G",
            "carrier_freq_ghz": 3.5,
            "cdl_model": "CDL-C (3GPP TR 38.901)",
            "delay_spread_ns": 100,
            "speed_ms": "0.0 - 3.0 m/s (tối đa 10.8 km/h)",
            "grid_shape": [2, 14, 48],
            "n_symbols": 14,
            "n_subcarriers": 48,
            "n_samples_per_fixture": 8,
            "models": models_meta,
            "environment": detect_environment(),
        },
        "provenance_catalog": PROVENANCE_CATALOG,
        "fixture_evaluation": fixture_eval,
        "bler_benchmark": BLER_TABLE,
        "cpu_compression": CPU_COMPRESSION_BENCHMARK,
        "realtime_slots": REALTIME_SLOT_BENCHMARK,
        "mimo_2x2": MIMO_2X2_VERIFIED,
        "honest_limitations": HONEST_LIMITATIONS,
        "pipeline_nodes": [
            {
                "id": "tx",
                "step": "01",
                "title": "PUSCH Transmitter",
                "input": "Transport Block bits",
                "output": "OFDM Grid [B, 1, 1, 14, 48] + DM-RS",
                "shape": "14 symbols × 48 subcarriers",
                "detail": "Mã hóa LDPC, điều chế QPSK (2 bit/symbol, code rate 0.5), chèn tín hiệu hoa tiêu DM-RS vào lưới tài nguyên 5G NR.",
                "code": "src/baseline.py:L10-L16",
            },
            {
                "id": "channel",
                "step": "02",
                "title": "Kênh vô tuyến CDL-C",
                "input": "Tín hiệu phát x + No(SNR)",
                "output": "Lưới thu nhiễu y & Kênh thật h_perfect",
                "shape": "3.5 GHz · 100 ns · 0–3 m/s (10.8 km/h)",
                "detail": "Mô phỏng đa đường 3GPP CDL-C qua Sionna OFDMChannel, cộng nhiễu trắng AWGN theo công thức No = 1 / (EbNo · 2 · 0.5).",
                "code": "src/baseline.py:L28-L45",
            },
            {
                "id": "ls",
                "step": "03",
                "title": "Ước lượng cổ điển LS",
                "input": "Lưới thu y tại các vị trí DM-RS",
                "output": "h_LS thô (nhiễu) + err_var",
                "shape": "[N, 2, 14, 48] (Re/Im)",
                "detail": "Chia tín hiệu thu cho pilot đã biết (Y/X) rồi nội suy ra toàn bộ 14×48 ô. Bị nhiễu mạnh khi SNR thấp.",
                "code": "src/models.py:L9-L22",
            },
            {
                "id": "neural",
                "step": "04",
                "title": "Neural Residual Refiner",
                "input": "Grid [N, 2, 14, 48] (h_LS Re/Im)",
                "output": "Phần hiệu chỉnh Δh → h_hat = h_LS + Δh",
                "shape": "CNN (115.23 KiB) / Transformer (117.07 KiB)",
                "detail": "Mạng không dự đoán từ con số 0 mà học phần bù sai số Δh để khử nhiễu trên lưới 2D (CNN 3×3) hoặc chuỗi 48 sóng mang (Transformer).",
                "code": "src/models.py:L27-L62",
            },
            {
                "id": "rx",
                "step": "05",
                "title": "LMMSE Detector & LDPC",
                "input": "Lưới thu y + h_hat + err_var (của LS)",
                "output": "Decoded bits b_hat → BLER",
                "shape": "512 codewords / điểm SNR",
                "detail": "Khử ảnh hưởng kênh truyền bằng LMMSE và giải mã LDPC để đo tỷ lệ lỗi khối (BLER). CNN đạt 10% BLER sớm hơn ~0.6 dB.",
                "code": "src/evaluate.py:L48-L88",
            },
            {
                "id": "serve",
                "step": "06",
                "title": "ONNX Service & O-RAN Stub",
                "input": "onnxruntime CPU + FastAPI",
                "output": "/v1/estimate, /metrics, E2/RIC Control",
                "shape": "Rollback nếu BLER > 0.15",
                "detail": "Đóng gói thành REST API không cần PyTorch/Sionna, ghi log & Prometheus, kèm vòng lặp E2/RIC chuyển về LS khi BLER vượt 0.15.",
                "code": "service/app.py & oran-stub/ric_server.py",
            },
        ],
    }
