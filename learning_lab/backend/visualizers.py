"""Interactive visualizers, real ONNX weight inspection, educational training & experiment runner."""

from __future__ import annotations

import time
from pathlib import Path
from typing import Any

import numpy as np
from fastapi.testclient import TestClient

from learning_lab.backend.cache_builder import BLER_TABLE, REPO_ROOT, detect_environment
from learning_lab.backend.onnx_weights import (
    run_cnn_with_intermediates,
    run_transformer_with_attention,
)
from service import app as standalone_service_app
from service import inference

ALLOWED_PREFIXES = (
    "src/",
    "service/",
    "oran-stub/",
    "tests/",
    "docs/",
    "learning_lab/backend/",
    "learning_lab/frontend/src/",
)
ALLOWED_ROOT_FILES = {
    "README.md",
    "README.vi.md",
    "Makefile",
    "pyproject.toml",
    "requirements.txt",
    "render.yaml",
}
ALLOWED_EXTS = {".py", ".ts", ".tsx", ".md", ".json", ".txt", ".yaml", ".yml", ".toml", ".html"}


def _magnitude(grid_2x14x48: np.ndarray) -> np.ndarray:
    return np.sqrt(grid_2x14x48[0] ** 2 + grid_2x14x48[1] ** 2)


def _squared_error(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    diff = a - b
    return 0.5 * (diff[0] ** 2 + diff[1] ** 2)


def _nmse(pred: np.ndarray, target: np.ndarray) -> float:
    denom = float(np.mean(target**2))
    return float(np.mean((pred - target) ** 2)) / max(denom, 1e-12)


def _stats_summary(values: list[float]) -> dict[str, float]:
    arr = np.asarray(values, dtype=np.float64)
    n = len(arr)
    mean = float(np.mean(arr))
    median = float(np.median(arr))
    std = float(np.std(arr, ddof=1)) if n > 1 else 0.0
    half_ci = 1.96 * std / float(np.sqrt(n)) if n > 1 else 0.0
    return {
        "n": int(n),
        "mean": round(mean, 6),
        "median": round(median, 6),
        "std": round(std, 6),
        "ci95_low": round(max(0.0, mean - half_ci), 6),
        "ci95_high": round(mean + half_ci, 6),
    }


def visualize_ofdm_grid(
    *,
    bucket: str,
    sample_idx: int,
    symbol_idx: int,
    fixtures: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    if bucket not in fixtures:
        raise ValueError(f"Unknown fixture bucket '{bucket}'")
    fx = fixtures[bucket]
    noisy_all: np.ndarray = fx["noisy"]
    perfect_all: np.ndarray = fx["perfect"]
    n_samples = int(noisy_all.shape[0])
    s_idx = max(0, min(sample_idx, n_samples - 1))
    sym = max(0, min(symbol_idx, 13))

    x_sample = noisy_all[s_idx : s_idx + 1]
    h_ls = x_sample[0]
    h_perf = perfect_all[s_idx]

    delta_cnn, lat_cnn = inference.run("cnn", x_sample)
    h_cnn = h_ls + delta_cnn[0]

    delta_tr, lat_tr = inference.run("transformer", x_sample)
    h_tr = h_ls + delta_tr[0]

    mse_ls = float(np.mean((h_ls - h_perf) ** 2))
    mse_cnn = float(np.mean((h_cnn - h_perf) ** 2))
    mse_tr = float(np.mean((h_tr - h_perf) ** 2))

    return {
        "data_source": "REAL_ONNX_INFERENCE",
        "bucket": bucket,
        "snr_db": fx["snr_db"],
        "sample_idx": s_idx,
        "n_samples": n_samples,
        "symbol_idx": sym,
        "metrics": {
            "ls_mse": round(mse_ls, 6),
            "cnn_mse": round(mse_cnn, 6),
            "transformer_mse": round(mse_tr, 6),
            "ls_nmse": round(_nmse(h_ls, h_perf), 6),
            "cnn_nmse": round(_nmse(h_cnn, h_perf), 6),
            "transformer_nmse": round(_nmse(h_tr, h_perf), 6),
            "cnn_gain_pct": round((mse_ls - mse_cnn) / max(mse_ls, 1e-12) * 100.0, 2),
            "transformer_gain_pct": round((mse_ls - mse_tr) / max(mse_ls, 1e-12) * 100.0, 2),
            "cnn_latency_ms": round(lat_cnn, 3),
            "transformer_latency_ms": round(lat_tr, 3),
        },
        "heatmaps_mag": {
            "h_perfect": np.round(_magnitude(h_perf), 4).tolist(),
            "h_ls": np.round(_magnitude(h_ls), 4).tolist(),
            "h_cnn": np.round(_magnitude(h_cnn), 4).tolist(),
            "h_transformer": np.round(_magnitude(h_tr), 4).tolist(),
            "delta_cnn": np.round(_magnitude(delta_cnn[0]), 4).tolist(),
            "delta_transformer": np.round(_magnitude(delta_tr[0]), 4).tolist(),
            "err_ls": np.round(_squared_error(h_ls, h_perf), 5).tolist(),
            "err_cnn": np.round(_squared_error(h_cnn, h_perf), 5).tolist(),
            "err_transformer": np.round(_squared_error(h_tr, h_perf), 5).tolist(),
        },
        "subcarrier_slice": {
            "subcarriers": list(range(48)),
            "perfect_real": np.round(h_perf[0, sym], 4).tolist(),
            "ls_real": np.round(h_ls[0, sym], 4).tolist(),
            "cnn_real": np.round(h_cnn[0, sym], 4).tolist(),
            "transformer_real": np.round(h_tr[0, sym], 4).tolist(),
            "perfect_imag": np.round(h_perf[1, sym], 4).tolist(),
            "ls_imag": np.round(h_ls[1, sym], 4).tolist(),
            "cnn_imag": np.round(h_cnn[1, sym], 4).tolist(),
            "transformer_imag": np.round(h_tr[1, sym], 4).tolist(),
        },
    }


def visualize_ls_and_residual_trace(
    *,
    bucket: str,
    sample_idx: int,
    symbol_idx: int,
    subcarrier_idx: int,
    fixtures: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    if bucket not in fixtures:
        raise ValueError(f"Unknown fixture bucket '{bucket}'")
    fx = fixtures[bucket]
    s_idx = max(0, min(sample_idx, int(fx["noisy"].shape[0]) - 1))
    sym = max(0, min(symbol_idx, 13))
    sc = max(0, min(subcarrier_idx, 47))

    x_sample = fx["noisy"][s_idx : s_idx + 1]
    h_ls = x_sample[0]
    h_perf = fx["perfect"][s_idx]
    delta_cnn, _ = inference.run("cnn", x_sample)
    delta_tr, _ = inference.run("transformer", x_sample)
    h_cnn = h_ls + delta_cnn[0]
    h_tr = h_ls + delta_tr[0]

    ls_re, ls_im = float(h_ls[0, sym, sc]), float(h_ls[1, sym, sc])
    d_re, d_im = float(delta_cnn[0, 0, sym, sc]), float(delta_cnn[0, 1, sym, sc])
    dt_re, dt_im = float(delta_tr[0, 0, sym, sc]), float(delta_tr[0, 1, sym, sc])
    hat_re, hat_im = float(h_cnn[0, sym, sc]), float(h_cnn[1, sym, sc])
    tr_re, tr_im = float(h_tr[0, sym, sc]), float(h_tr[1, sym, sc])
    perf_re, perf_im = float(h_perf[0, sym, sc]), float(h_perf[1, sym, sc])

    err_ls = 0.5 * ((ls_re - perf_re) ** 2 + (ls_im - perf_im) ** 2)
    err_cnn = 0.5 * ((hat_re - perf_re) ** 2 + (hat_im - perf_im) ** 2)
    err_tr = 0.5 * ((tr_re - perf_re) ** 2 + (tr_im - perf_im) ** 2)

    ebno = 10.0 ** (fx["snr_db"] / 10.0)
    no_val = 1.0 / (ebno * 2.0 * 0.5)

    # Reconstructed illustrative pilot X = (1 + 1j)/sqrt(2) because raw .npz stores only (noisy, perfect, snr_db)
    x_re, x_im = 0.7071, 0.7071
    noise_h_re, noise_h_im = ls_re - perf_re, ls_im - perf_im
    y_re = (perf_re + noise_h_re) * x_re - (perf_im + noise_h_im) * x_im
    y_im = (perf_re + noise_h_re) * x_im + (perf_im + noise_h_im) * x_re

    # Illustrative 1D Nearest vs Linear interpolation along first 16 subcarriers from fixture values
    sc_window = list(range(0, 16))
    perf_1d = h_perf[0, sym, :16]
    ls_1d = h_ls[0, sym, :16]
    pilot_idx = np.arange(0, 16, 2)
    pilot_vals = ls_1d[pilot_idx]
    nearest_1d = np.repeat(pilot_vals, 2)[:16]
    linear_1d = np.interp(sc_window, pilot_idx, pilot_vals)

    steps = [
        {
            "step_index": 0,
            "title": "Bước 1 · Tính phương sai nhiễu No từ SNR",
            "explanation": f"Từ SNR = {fx['snr_db']} dB với QPSK (2 bit/symbol) và code rate 0.5, ta tính công suất nhiễu trắng No theo hàm ebno_to_no().",
            "formula_latex": rf"\mathrm{{Eb/No}} = 10^{{{fx['snr_db']}/10}} = {ebno:.4f}, \qquad N_0 = \frac{{1}}{{\mathrm{{Eb/No}} \cdot 2 \cdot 0.5}} = {no_val:.4f}",
            "values": {"snr_db": fx["snr_db"], "ebno_linear": round(ebno, 4), "no": round(no_val, 4)},
            "code_ref": "src/baseline.py:L43-L45",
        },
        {
            "step_index": 1,
            "title": "Bước 2 · Dựng lại ký tự phát minh họa X & tín hiệu thu Y",
            "explanation": f"Lưu ý: file {bucket}.npz chỉ lưu h_LS và h_perfect thật. Để thấy rõ phép chia số phức, hệ thống dựng lại X = 0.7071+0.7071j (|X|²=1) và nhiễu tương đương w_eff = (h_LS − h_perfect)·X.",
            "formula_latex": rf"h({sym},{sc}) = {perf_re:+.4f} {perf_im:+.4f}j \implies Y_{{\text{{dựng}}}} = (h_{{\mathrm{{LS}}}}\cdot X) = {y_re:+.4f} {y_im:+.4f}j",
            "values": {"perf_re": round(perf_re, 4), "perf_im": round(perf_im, 4), "y_re": round(y_re, 4), "y_im": round(y_im, 4)},
            "code_ref": "service/fixtures/gen_fixtures.py:L36-L44",
        },
        {
            "step_index": 2,
            "title": "Bước 3 · Phép chia số phức LS: Y / X = (Y · X*) / |X|²",
            "explanation": "Tại bộ thu, LS nhân Y với số phức liên hợp X* rồi chia |X|² để khử X. Hệ quả là phần sai số W·X*/|X|² lọt thẳng vào h_LS.",
            "formula_latex": rf"h_{{\mathrm{{LS}}}} = \frac{{Y \cdot X^*}}{{|X|^2}} = ({y_re:+.4f}{y_im:+.4f}j)(0.7071 - 0.7071j) = {ls_re:+.4f} {ls_im:+.4f}j",
            "values": {"ls_re": round(ls_re, 4), "ls_im": round(ls_im, 4), "noise_re": round(noise_h_re, 4), "noise_im": round(noise_h_im, 4)},
            "code_ref": "src/models.py:L9-L14",
        },
        {
            "step_index": 3,
            "title": "Bước 4 · Nội suy 1D minh họa: Nearest (nn) vs Linear (lin)",
            "explanation": "Biểu đồ dưới minh họa 1D trên dải con 16 sóng mang (lấy mẫu mỗi 2 sóng mang): 'nn' lặp bậc thang (mặc định của PUSCHLSChannelEstimator trong Sionna) còn 'lin' nối thẳng (mặc định của PUSCHReceiver).",
            "formula_latex": rf"\hat{{h}}_{{\mathrm{{nn}}}}(f) = \hat{{h}}(f_{{\text{{pilot gần}}}}), \qquad \hat{{h}}_{{\mathrm{{lin}}}}(f) = (1-\alpha)\hat{{h}}(f_1) + \alpha\hat{{h}}(f_2)",
            "values": {"nearest_mse_strip": round(float(np.mean((nearest_1d - perf_1d) ** 2)), 5), "linear_mse_strip": round(float(np.mean((linear_1d - perf_1d) ** 2)), 5)},
            "code_ref": "docs/repo-analysis.vi.md:L20",
        },
        {
            "step_index": 4,
            "title": "Bước 5 · Tách Real/Imag thành Tensor [N, 2, 14, 48]",
            "explanation": "PyTorch/ONNX thao tác trên số thực float32. Hàm _to_grid() tách kênh phức thật từ fixture thành 2 kênh: kênh 0 = Real, kênh 1 = Imag.",
            "formula_latex": rf"\text{{grid}}[0, :, {sym}, {sc}] = \begin{{bmatrix}} \mathrm{{Re}}(h_{{\mathrm{{LS}}}}) \\ \mathrm{{Im}}(h_{{\mathrm{{LS}}}}) \end{{bmatrix}} = \begin{{bmatrix}} {ls_re:+.4f} \\ {ls_im:+.4f} \end{{bmatrix}}",
            "values": {"ch0_re": round(ls_re, 4), "ch1_im": round(ls_im, 4)},
            "code_ref": "src/models.py:L16-L21",
        },
        {
            "step_index": 5,
            "title": "Bước 6 · Mạng ONNX Thật dự đoán Phần hiệu chỉnh Δh",
            "explanation": "Chạy trực tiếp onnxruntime với cnn_refiner.onnx và transformer_refiner.onnx để lấy phần bù Δh thật tại ô đang chọn.",
            "formula_latex": rf"\Delta h_{{\mathrm{{CNN}}}} = {d_re:+.4f} {d_im:+.4f}j, \qquad \Delta h_{{\mathrm{{Tr}}}} = {dt_re:+.4f} {dt_im:+.4f}j",
            "values": {"cnn_d_re": round(d_re, 4), "cnn_d_im": round(d_im, 4), "tr_d_re": round(dt_re, 4), "tr_d_im": round(dt_im, 4)},
            "code_ref": "src/models.py:L30",
        },
        {
            "step_index": 6,
            "title": "Bước 7 · Cộng phần dư h_hat = h_LS + Δh & So sánh Sai số",
            "explanation": "Cộng h_LS với Δh rồi ghép lại số phức qua _from_grid(). Đối chiếu bình phương sai số thực tế tại ô này.",
            "formula_latex": rf"\hat{{h}}_{{\mathrm{{CNN}}}} = {hat_re:+.4f} {hat_im:+.4f}j \;\;(\mathrm{{SE}}={err_cnn:.5f}\text{{ vs LS }} {err_ls:.5f}), \qquad \hat{{h}}_{{\mathrm{{Tr}}}}: \mathrm{{SE}}={err_tr:.5f}",
            "values": {"hat_re": round(hat_re, 4), "hat_im": round(hat_im, 4), "se_ls": round(err_ls, 5), "se_cnn": round(err_cnn, 5), "se_tr": round(err_tr, 5)},
            "code_ref": "src/models.py:L23-L32",
        },
    ]

    return {
        "data_source": "SIONNA_FIXTURE",
        "reconstruction_note": (
            f"h_LS, h_perfect và SNR đọc trực tiếp từ {bucket}.npz; Δh chạy trực tiếp trên ONNX thật. "
            "Riêng X, Y_dựng (bước 2) và phép nội suy 1D (bước 4) là minh họa dựng lại từ fixture vì file .npz gốc không lưu lưới phát x, lưới thu y và pilot_mask."
        ),
        "bucket": bucket,
        "snr_db": fx["snr_db"],
        "sample_idx": s_idx,
        "symbol_idx": sym,
        "subcarrier_idx": sc,
        "steps": steps,
        "interpolation_demo": {
            "subcarriers": sc_window,
            "perfect": np.round(perf_1d, 4).tolist(),
            "nearest": np.round(nearest_1d, 4).tolist(),
            "linear": np.round(linear_1d, 4).tolist(),
            "pilot_indices": pilot_idx.tolist(),
            "pilot_values": np.round(pilot_vals, 4).tolist(),
        },
    }


def visualize_cnn_patch(
    *,
    bucket: str,
    sample_idx: int,
    symbol_idx: int,
    subcarrier_idx: int,
    mode: str = "real_onnx_weights",
    layer_idx: int = 0,
    in_ch: int = 0,
    out_ch: int = 0,
    fixtures: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    """Dual-mode CNN visualizer: real trained 5-layer ONNX kernels + feature maps OR illustrative 3x3 toy kernel."""
    fx = fixtures[bucket]
    s_idx = max(0, min(sample_idx, int(fx["noisy"].shape[0]) - 1))
    sym = max(1, min(symbol_idx, 12))
    sc = max(1, min(subcarrier_idx, 46))
    l_idx = max(0, min(layer_idx, 4))

    x_sample = fx["noisy"][s_idx : s_idx + 1]
    real_trace = run_cnn_with_intermediates(x_sample)
    stage = real_trace["stages"][l_idx]

    c_in_max = int(stage["weight"].shape[1]) - 1
    c_out_max = int(stage["weight"].shape[0]) - 1
    ci = max(0, min(in_ch, c_in_max))
    co = max(0, min(out_ch, c_out_max))

    # Source feature map going into layer `l_idx` (for MAC demonstration on real data)
    prev_map = x_sample[0] if l_idx == 0 else real_trace["stages"][l_idx - 1]["post_relu"]
    patch = prev_map[ci, sym - 1 : sym + 2, sc - 1 : sc + 2]

    if mode == "illustrative":
        kernel = np.array([[0.05, 0.10, 0.05], [0.10, 0.40, 0.10], [0.05, 0.10, 0.05]], dtype=np.float32)
        bias_val = 0.0
        conv_sum = float(np.sum(patch * kernel))
        relu_out = max(0.0, conv_sum)
        data_source = "ILLUSTRATIVE_EXAMPLE"
        note = "Chế độ Học nguyên lý: dùng kernel làm mượt minh họa (tổng = 1.0, bias = 0) trên dữ liệu fixture thật."
    else:
        kernel = stage["weight"][co, ci].astype(np.float32)
        bias_val = float(stage["bias"][co])
        # Single in-channel contribution at (sym, sc) vs full channel-summed pre-ReLU activation
        conv_sum = float(stage["pre_relu"][co, sym, sc])
        relu_out = float(stage["post_relu"][co, sym, sc])
        data_source = "REAL_ONNX_INFERENCE"
        note = (
            f"Chế độ Model Thật: trọng số {kernel.shape} và feature map trích trực tiếp từ cnn_refiner.onnx "
            f"(sai lệch parity với onnxruntime = {real_trace['parity_max_diff']:.2e})."
        )

    products = patch * kernel
    mac_steps = []
    running = 0.0
    for r in range(3):
        for c in range(3):
            x_val = float(patch[r, c])
            w_val = float(kernel[r, c])
            prod = x_val * w_val
            running += prod
            mac_steps.append(
                {
                    "idx": r * 3 + c,
                    "row": r,
                    "col": c,
                    "symbol": sym + r - 1,
                    "subcarrier": sc + c - 1,
                    "x_val": round(x_val, 5),
                    "w_val": round(w_val, 5),
                    "product": round(prod, 5),
                    "running_sum": round(running, 5),
                }
            )

    layer_breakdown = [
        {"layer": "Conv1 (Input)", "in_ch": 2, "out_ch": 32, "kernel": "3×3", "params": 608, "receptive_field": "3×3"},
        {"layer": "Block 1 Conv", "in_ch": 32, "out_ch": 32, "kernel": "3×3", "params": 9248, "receptive_field": "5×5"},
        {"layer": "Block 2 Conv", "in_ch": 32, "out_ch": 32, "kernel": "3×3", "params": 9248, "receptive_field": "7×7"},
        {"layer": "Block 3 Conv", "in_ch": 32, "out_ch": 32, "kernel": "3×3", "params": 9248, "receptive_field": "9×9"},
        {"layer": "Conv Out (Δh)", "in_ch": 32, "out_ch": 2, "kernel": "3×3", "params": 578, "receptive_field": "11×11"},
    ]

    return {
        "data_source": data_source,
        "mode": mode,
        "weight_note": note,
        "parity_max_diff": real_trace["parity_max_diff"],
        "layer_idx": l_idx,
        "layer_name": stage["name"],
        "has_relu": bool(stage["has_relu"]),
        "in_ch": ci,
        "out_ch": co,
        "max_in_ch": c_in_max,
        "max_out_ch": c_out_max,
        "bias_val": round(bias_val, 5),
        "center": {"symbol": sym, "subcarrier": sc},
        "patch_3x3": np.round(patch, 4).tolist(),
        "kernel_3x3": np.round(kernel, 5).tolist(),
        "products_3x3": np.round(products, 5).tolist(),
        "mac_steps": mac_steps,
        "single_channel_dot": round(running, 5),
        "conv_sum": round(conv_sum, 5),
        "relu_out": round(relu_out, 5),
        "feature_map_pre_relu": np.round(stage["pre_relu"][co], 4).tolist(),
        "feature_map_post_relu": np.round(stage["post_relu"][co], 4).tolist(),
        "layer_breakdown": layer_breakdown,
        "total_params": real_trace["total_params"],
        "architecture": {
            "layers": "5 lớp Conv2d(3×3, padding=1) + 4 ReLU",
            "hidden_channels": 32,
            "receptive_field": "11×11 ô (symbol × subcarrier) sau 5 lớp",
            "onnx_size_kb": 115.23,
        },
    }


def visualize_transformer_attention(
    *,
    bucket: str,
    sample_idx: int,
    symbol_idx: int,
    query_sc: int,
    mode: str = "real_onnx_weights",
    layer_idx: int = 0,
    head_idx: int = 0,
    fixtures: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    """Dual-mode Transformer visualizer: real 4-head ONNX Attention (48x48) OR illustrative 8-token QKV toy demo."""
    fx = fixtures[bucket]
    s_idx = max(0, min(sample_idx, int(fx["noisy"].shape[0]) - 1))
    sym = max(0, min(symbol_idx, 13))
    q_sc = max(0, min(query_sc, 47))
    l_idx = max(0, min(layer_idx, 1))
    h_idx = max(0, min(head_idx, 3))

    x_sample = fx["noisy"][s_idx : s_idx + 1]
    real_tr = run_transformer_with_attention(x_sample, symbol_idx=sym)
    real_attn_48 = real_tr["attn_layers"][l_idx][h_idx]  # (48, 48)

    # Illustrative 8-token educational calculation (keeps pedagogical step trace ultra clear)
    start_sc = min(40, (q_sc // 8) * 8)
    q_local = max(0, min(q_sc - start_sc, 7))
    tokens = fx["noisy"][s_idx, :, sym, start_sc : start_sc + 8].T  # (8, 2)
    w_q = np.array([[1.2, -0.5, 0.8, 0.3], [0.4, 1.1, -0.6, 0.9]], dtype=np.float32)
    w_k = np.array([[1.1, -0.4, 0.7, 0.2], [0.5, 1.0, -0.5, 0.8]], dtype=np.float32)
    w_v = np.array([[0.9, 0.2], [-0.2, 0.9]], dtype=np.float32)
    q = tokens @ w_q
    k = tokens @ w_k
    v = tokens @ w_v
    raw_scores = (q @ k.T) / np.sqrt(4.0)
    scores_shifted = raw_scores - np.max(raw_scores, axis=-1, keepdims=True)
    toy_attn = np.exp(scores_shifted) / np.sum(np.exp(scores_shifted), axis=-1, keepdims=True)
    context = toy_attn @ v

    layer_breakdown = [
        {"layer": "in_proj (Linear 2 → 32)", "shape": "[N·14, 48, 32]", "params": 96},
        {"layer": "Encoder Layer 1 (MHA 4h + FFN 128 + 2×LN)", "shape": "[N·14, 48, 32]", "params": 12704},
        {"layer": "Encoder Layer 2 (MHA 4h + FFN 128 + 2×LN)", "shape": "[N·14, 48, 32]", "params": 12704},
        {"layer": "out_proj (Linear 32 → 2)", "shape": "[N·14, 48, 2]", "params": 66},
    ]

    if mode == "illustrative":
        attn_matrix = np.round(toy_attn, 4).tolist()
        sc_range = list(range(start_sc, start_sc + 8))
        q_weights = np.round(toy_attn[q_local], 4).tolist()
        data_source = "ILLUSTRATIVE_EXAMPLE"
        note = "Chế độ Học nguyên lý: dùng ma trận W_Q, W_K, W_V minh họa kích thước nhỏ trên 8 sóng mang để dễ nhẩm tay softmax(QKᵀ/√d_k)."
    else:
        attn_matrix = np.round(real_attn_48, 4).tolist()
        sc_range = list(range(48))
        q_weights = np.round(real_attn_48[q_sc], 4).tolist()
        data_source = "REAL_ONNX_INFERENCE"
        note = (
            f"Chế độ Model Thật: ma trận Attention 48×48 trích trực tiếp từ transformer_refiner.onnx "
            f"(Layer {l_idx + 1}/2, Head {h_idx + 1}/4, parity = {real_tr['parity_max_diff']:.2e})."
        )

    return {
        "data_source": data_source,
        "mode": mode,
        "attention_note": note,
        "parity_max_diff": real_tr["parity_max_diff"],
        "layer_idx": l_idx,
        "head_idx": h_idx,
        "symbol_idx": sym,
        "subcarrier_range": sc_range,
        "query_local_idx": q_local,
        "query_subcarrier": q_sc,
        "tokens_re_im": np.round(tokens, 4).tolist(),
        "query_vec": np.round(q[q_local], 4).tolist(),
        "raw_scores_row": np.round(raw_scores[q_local], 4).tolist(),
        "attention_matrix": attn_matrix,
        "query_weights": q_weights,
        "context_out_re_im": np.round(context[q_local], 4).tolist(),
        "layer_breakdown": layer_breakdown,
        "total_params": 25570,
        "architecture": {
            "sequence_axis": "48 subcarriers (mỗi OFDM symbol chạy độc lập: batch = N × 14)",
            "d_model": 32,
            "nhead": 4,
            "dim_feedforward": 128,
            "num_layers": 2,
            "positional_encoding": "Không dùng trong src/models.py:L45-L62",
            "onnx_size_kb": 117.07,
        },
    }


def simulate_snr_sweep(
    *,
    custom_snr_db: float,
    sample_idx: int,
    fixtures: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    """Run ONNX CNN & Transformer over ALL 8 h_perfect samples in mid.npz across [-4..20 dB] (CSI-domain AWGN)."""
    h_perf_all = fixtures["mid"]["perfect"]  # (8, 2, 14, 48)
    n_samples = int(h_perf_all.shape[0])
    s_idx = max(0, min(sample_idx, n_samples - 1))

    rng = np.random.default_rng(42)
    unit_noise_all = rng.standard_normal(h_perf_all.shape).astype(np.float32)

    snr_grid = sorted(set([-4.0, 0.0, 4.0, 8.0, 12.0, 16.0, 20.0, round(float(custom_snr_db), 1)]))
    curve = []
    selected_point = None

    for snr in snr_grid:
        ebno = 10.0 ** (snr / 10.0)
        no = 1.0 / ebno
        sigma = float(np.sqrt(no / 2.0))
        noisy_batch = (h_perf_all + sigma * unit_noise_all).astype(np.float32)

        d_cnn_all, _ = inference.run("cnn", noisy_batch)
        d_tr_all, _ = inference.run("transformer", noisy_batch)

        ls_mses = [float(np.mean((noisy_batch[i] - h_perf_all[i]) ** 2)) for i in range(n_samples)]
        cnn_mses = [float(np.mean((noisy_batch[i] + d_cnn_all[i] - h_perf_all[i]) ** 2)) for i in range(n_samples)]
        tr_mses = [float(np.mean((noisy_batch[i] + d_tr_all[i] - h_perf_all[i]) ** 2)) for i in range(n_samples)]

        cnn_improved = sum(1 for c, l in zip(cnn_mses, ls_mses) if c < l)
        tr_improved = sum(1 for t, l in zip(tr_mses, ls_mses) if t < l)

        pt = {
            "snr_db": snr,
            "no": round(no, 5),
            "ls_mse": round(ls_mses[s_idx], 6),
            "cnn_mse": round(cnn_mses[s_idx], 6),
            "transformer_mse": round(tr_mses[s_idx], 6),
            "cnn_beats_ls": cnn_mses[s_idx] < ls_mses[s_idx],
            "transformer_beats_ls": tr_mses[s_idx] < ls_mses[s_idx],
            "batch_stats": {
                "ls": _stats_summary(ls_mses),
                "cnn": _stats_summary(cnn_mses),
                "transformer": _stats_summary(tr_mses),
                "cnn_improved_count": cnn_improved,
                "cnn_degraded_count": n_samples - cnn_improved,
                "transformer_improved_count": tr_improved,
                "transformer_degraded_count": n_samples - tr_improved,
            },
        }
        curve.append(pt)
        if abs(snr - round(float(custom_snr_db), 1)) < 1e-6:
            selected_point = pt

    return {
        "data_source": "EDUCATIONAL_SIMULATION",
        "method_disclaimer": (
            "Thí nghiệm này bơm nhiễu AWGN trực tiếp lên lưới kênh thật h_perfect (miền CSI) trên toàn bộ 8 mẫu của mid.npz, "
            "khác với AWGN cộng lên tín hiệu thu y = Hx + W rồi ước lượng LS từ pilot DM-RS (và không chạy giải mã LDPC/BLER). "
            "Mức chạm sàn lỗi ở SNR cao có thể khác nhau tùy từng mẫu."
        ),
        "sample_idx": s_idx,
        "n_samples": n_samples,
        "custom_snr_db": round(float(custom_snr_db), 1),
        "selected": selected_point,
        "curve": curve,
    }


def live_api_estimate(
    *,
    bucket: str,
    sample_idx: int,
    model_name: str,
    execution_mode: str = "internal_onnx",
    fixtures: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    """Compare direct internal ONNX call vs real HTTP ASGI call to standalone `service/app.py` (`POST /v1/estimate`)."""
    if model_name not in inference.available_models():
        raise ValueError(f"Unknown model '{model_name}'")
    if bucket not in fixtures:
        raise ValueError(f"Unknown bucket '{bucket}'")
    fx = fixtures[bucket]
    s_idx = max(0, min(sample_idx, int(fx["noisy"].shape[0]) - 1))
    x = fx["noisy"][s_idx : s_idx + 1]
    perf = fx["perfect"][s_idx : s_idx + 1]
    mse_before = float(np.mean((x - perf) ** 2))

    if execution_mode == "service_http_asgi":
        with TestClient(standalone_service_app.app) as client:
            t0 = time.perf_counter()
            resp = client.post("/v1/estimate", json={"model": model_name, "grid": x.tolist()})
            http_total_ms = (time.perf_counter() - t0) * 1000.0
        body = resp.json()
        refined = np.asarray(body["refined"], dtype=np.float32)
        delta = refined - x
        lat_ms = float(body.get("latency_ms", http_total_ms))
        mse_after = float(np.mean((refined - perf) ** 2))
        http_status = resp.status_code
        mode_note = "Đã gửi HTTP POST /v1/estimate thật qua TestClient vào service/app.py (đo cả JSON serialize + validation + ONNX)."
        data_source = "REAL_ONNX_INFERENCE"
    else:
        delta, lat_ms = inference.run(model_name, x)
        refined = x + delta
        mse_after = float(np.mean((refined - perf) ** 2))
        http_total_ms = lat_ms
        http_status = 200
        mode_note = "Gọi trực tiếp hàm inference.run() trong process (chỉ đo session.run của ONNX Runtime, bỏ qua JSON parse & mạng HTTP)."
        data_source = "REAL_ONNX_INFERENCE"

    return {
        "data_source": data_source,
        "execution_mode": execution_mode,
        "mode_note": mode_note,
        "endpoint": "POST /v1/estimate",
        "http_status": http_status,
        "http_roundtrip_ms": round(http_total_ms, 3),
        "request_preview": {
            "model": model_name,
            "grid_shape": list(x.shape),
            "dtype": "float32",
            "sample_corner_2x2_real": np.round(x[0, 0, :2, :2], 4).tolist(),
        },
        "response_preview": {
            "model": model_name,
            "refined_shape": list(refined.shape),
            "latency_ms": round(lat_ms, 3),
            "delta_l2_norm": round(float(np.linalg.norm(delta)), 4),
            "mse_before": round(mse_before, 6),
            "mse_after": round(mse_after, 6),
            "refined_corner_2x2_real": np.round(refined[0, 0, :2, :2], 4).tolist(),
        },
    }


def simulate_oran_ric(bler_threshold: float = 0.15) -> dict[str, Any]:
    """Compare existing oran-stub absolute threshold against proposed safer policies."""
    events = []
    hist_window: list[tuple[float, float]] = []
    prev_hyst_target = "cnn"
    cooldown_left = 0

    for row in BLER_TABLE:
        snr = float(row["snr_db"])
        cnn_bler = float(row["cnn"])
        ls_bler = float(row["baseline_ls"])

        # 1. Repo existing policy (oran-stub/ric_server.py): absolute BLER > threshold
        abs_rollback = cnn_bler > bler_threshold

        # 2. Proposed Relative policy: fallback only if LS is better by 0.005 margin
        rel_rollback = cnn_bler > (ls_bler + 0.005)

        # 3. Proposed Hysteresis: switch to LS at > threshold + 0.05, recover to CNN below threshold - 0.03
        if prev_hyst_target == "cnn" and cnn_bler > min(1.0, bler_threshold + 0.05):
            hyst_target = "classical_ls"
        elif prev_hyst_target == "classical_ls" and cnn_bler <= max(0.0, bler_threshold - 0.03):
            hyst_target = "cnn"
        else:
            hyst_target = prev_hyst_target
        prev_hyst_target = hyst_target

        # 4. Proposed Sliding Window (window=3): compare 3-step avg CNN vs LS
        hist_window.append((cnn_bler, ls_bler))
        if len(hist_window) > 3:
            hist_window.pop(0)
        avg_cnn = sum(p[0] for p in hist_window) / len(hist_window)
        avg_ls = sum(p[1] for p in hist_window) / len(hist_window)
        win_target = "classical_ls" if avg_cnn > avg_ls else "cnn"

        # 5. Cooldown demo: after any switch, freeze 2 intervals
        if cooldown_left > 0:
            cd_target = "hold_previous"
            cooldown_left -= 1
        elif abs_rollback:
            cd_target = "classical_ls (cooldown 2)"
            cooldown_left = 2
        else:
            cd_target = "cnn"

        events.append(
            {
                "snr_db": snr,
                "reported_estimator": "cnn",
                "bler_measured": cnn_bler,
                "baseline_ls_bler": ls_bler,
                "threshold": bler_threshold,
                "action": "switch_estimator" if abs_rollback else "keep",
                "target": "classical_ls" if abs_rollback else "cnn",
                "ironic_rollback": abs_rollback and ls_bler > cnn_bler,
                "policy_comparison": {
                    "repo_absolute": "classical_ls" if abs_rollback else "cnn",
                    "proposed_relative": "classical_ls" if rel_rollback else "cnn",
                    "proposed_hysteresis": hyst_target,
                    "proposed_sliding_win3": win_target,
                    "proposed_cooldown": cd_target,
                },
                "report_json": {
                    "type": "REPORT",
                    "cell_id": "cell-1",
                    "estimator": "cnn",
                    "bler_measured": cnn_bler,
                    "snr_db": snr,
                },
                "control_json": {
                    "type": "CONTROL",
                    "action": "switch_estimator" if abs_rollback else "keep",
                    "target": "classical_ls" if abs_rollback else "cnn",
                },
                "reason": (
                    f"BLER {cnn_bler:.3f} > ngưỡng {bler_threshold:.2f} → fallback classical_ls"
                    if abs_rollback
                    else f"BLER {cnn_bler:.3f} ≤ ngưỡng {bler_threshold:.2f} → giữ CNN"
                ),
            }
        )
    return {
        "data_source": "HISTORICAL_BENCHMARK",
        "threshold": bler_threshold,
        "policy_note": "Chỉ 'repo_absolute' (BLER > threshold) tồn tại trong oran-stub/ric_server.py; 4 chính sách còn lại là đề xuất mô phỏng mở rộng.",
        "events": events,
    }


def run_educational_training(
    *,
    bucket: str = "mid",
    lr: float = 0.03,
    steps: int = 35,
    seed: int = 0,
    fixtures: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    """Fast real gradient-descent training of a 3x3 linear residual filter over Sionna fixture patches."""
    if bucket not in fixtures:
        raise ValueError(f"Unknown bucket '{bucket}'")
    steps = max(5, min(int(steps), 80))
    lr = max(1e-4, min(float(lr), 0.2))

    fx = fixtures[bucket]
    train_noisy = fx["noisy"][:6, 0]  # (6, 14, 48) Real channel train split
    train_perf = fx["perfect"][:6, 0]
    val_noisy = fx["noisy"][6:, 0]  # (2, 14, 48) held-out val split
    val_perf = fx["perfect"][6:, 0]

    rng = np.random.default_rng(int(seed))
    w = rng.normal(0.0, 0.05, size=(3, 3)).astype(np.float64)
    b = 0.0

    # Adam state
    m_w, v_w = np.zeros_like(w), np.zeros_like(w)
    m_b, v_b = 0.0, 0.0
    beta1, beta2, eps = 0.9, 0.999, 1e-8

    def forward_3x3(inp: np.ndarray, kernel: np.ndarray, bias: float) -> tuple[np.ndarray, np.ndarray]:
        pad = np.pad(inp, ((0, 0), (1, 1), (1, 1)), mode="constant")
        win = np.lib.stride_tricks.sliding_window_view(pad, (3, 3), axis=(1, 2))  # (B, 14, 48, 3, 3)
        delta = np.einsum("bhwkl,kl->bhw", win, kernel) + bias
        return inp + delta, win

    raw_train_mse = float(np.mean((train_noisy - train_perf) ** 2))
    raw_val_mse = float(np.mean((val_noisy - val_perf) ** 2))

    history = []
    for step in range(1, steps + 1):
        pred, win = forward_3x3(train_noisy, w, b)
        diff = pred - train_perf
        loss = float(np.mean(diff**2))
        n_el = float(diff.size)
        d_out = (2.0 / n_el) * diff
        grad_w = np.einsum("bhw,bhwkl->kl", d_out, win)
        grad_b = float(np.sum(d_out))
        grad_norm = float(np.sqrt(np.sum(grad_w**2) + grad_b**2))

        m_w = beta1 * m_w + (1 - beta1) * grad_w
        v_w = beta2 * v_w + (1 - beta2) * (grad_w**2)
        m_b = beta1 * m_b + (1 - beta1) * grad_b
        v_b = beta2 * v_b + (1 - beta2) * (grad_b**2)

        mw_hat = m_w / (1 - beta1**step)
        vw_hat = v_w / (1 - beta2**step)
        mb_hat = m_b / (1 - beta1**step)
        vb_hat = v_b / (1 - beta2**step)

        w -= lr * mw_hat / (np.sqrt(vw_hat) + eps)
        b -= lr * mb_hat / (np.sqrt(vb_hat) + eps)

        val_pred, _ = forward_3x3(val_noisy, w, b)
        val_loss = float(np.mean((val_pred - val_perf) ** 2))
        history.append(
            {
                "step": step,
                "train_mse": round(loss, 6),
                "val_mse": round(val_loss, 6),
                "grad_norm": round(grad_norm, 6),
            }
        )

    final_val_pred, _ = forward_3x3(val_noisy, w, b)
    return {
        "data_source": "EDUCATIONAL_SIMULATION",
        "model_desc": "Bộ lọc phần dư Conv 3×3 (1 kênh đơn, 10 tham số) huấn luyện thật bằng Adam trên 6 mẫu train & kiểm thử trên 2 mẫu val của Sionna.",
        "environment": detect_environment(),
        "bucket": bucket,
        "snr_db": fx["snr_db"],
        "raw_train_mse": round(raw_train_mse, 6),
        "raw_val_mse": round(raw_val_mse, 6),
        "final_train_mse": history[-1]["train_mse"],
        "final_val_mse": history[-1]["val_mse"],
        "learned_kernel_3x3": np.round(w, 4).tolist(),
        "learned_bias": round(b, 5),
        "history": history,
        "val_sample_preview": {
            "h_perfect": np.round(val_perf[0], 4).tolist(),
            "h_ls": np.round(val_noisy[0], 4).tolist(),
            "h_pred": np.round(final_val_pred[0], 4).tolist(),
            "residual": np.round(final_val_pred[0] - val_noisy[0], 4).tolist(),
        },
    }


def run_experiment_workspace(
    *,
    mode: str,
    bucket: str,
    snr_db: float,
    delay_spread_ns: float,
    n_samples: int,
    seed: int,
    fixtures: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    """Run paired estimator comparison in Fixture Mode or Educational Simulation Mode."""
    n = max(2, min(int(n_samples), 8 if mode == "fixture" else 16))
    t_start = time.perf_counter()

    if mode == "fixture":
        if bucket not in fixtures:
            raise ValueError(f"Unknown fixture bucket '{bucket}'")
        fx = fixtures[bucket]
        noisy = fx["noisy"][:n]
        perfect = fx["perfect"][:n]
        used_snr = fx["snr_db"]
        data_source = "REAL_ONNX_INFERENCE"
        assumptions = [
            f"Sử dụng {n} mẫu giống nhau từ service/fixtures/{bucket}.npz (Sionna CDL-C, LS-nearest).",
            "So sánh công bằng tuyệt đối vì cùng realization h_perfect và h_LS giữa Raw LS, CNN và Transformer.",
            "Chưa có bit phát/lưới nhận thô trong .npz nên chỉ đo MSE & NMSE (không đo BLER).",
        ]
        ls_lin_mses = None
    else:
        rng = np.random.default_rng(int(seed))
        used_snr = float(snr_db)
        data_source = "EDUCATIONAL_SIMULATION"
        # Paired synthetic frequency-selective + slow time fading channel on [n, 2, 14, 48]
        t_ax = np.linspace(0, 1, 14, dtype=np.float32)[None, :, None]
        f_ax = np.linspace(0, 1, 48, dtype=np.float32)[None, None, :]
        bw_cycles = max(0.4, delay_spread_ns / 100.0 * 1.6)

        perfect = np.zeros((n, 2, 14, 48), dtype=np.float32)
        for i in range(n):
            p1, p2 = rng.uniform(0, 2 * np.pi, size=2)
            a1, a2 = rng.normal(0.75, 0.15), rng.normal(0.45, 0.15)
            perfect[i, 0] = a1 * np.cos(2 * np.pi * bw_cycles * f_ax + 0.5 * t_ax + p1) + a2 * np.sin(2 * np.pi * 0.4 * bw_cycles * f_ax + p2)
            perfect[i, 1] = a1 * np.sin(2 * np.pi * bw_cycles * f_ax + 0.5 * t_ax + p1) - a2 * np.cos(2 * np.pi * 0.4 * bw_cycles * f_ax + p2)
        # Normalize channel power to ~1.0 per complex RE (2 channels -> 0.5 per Re/Im axis)
        scale = float(np.sqrt(np.mean(perfect[:, 0] ** 2 + perfect[:, 1] ** 2)))
        perfect = perfect / max(scale, 1e-6)

        ebno = 10.0 ** (used_snr / 10.0)
        no = 1.0 / (ebno * 2.0 * 0.5)
        sigma = float(np.sqrt(no / 2.0))

        # Paired pilot sampling every 2 subcarriers -> LS-nearest vs LS-linear
        pilot_idx = np.arange(0, 48, 2)
        noise = rng.normal(0.0, sigma, size=(n, 2, 14, len(pilot_idx))).astype(np.float32)
        pilot_obs = perfect[:, :, :, pilot_idx] + noise

        # Nearest neighbor interpolation
        noisy = np.repeat(pilot_obs, 2, axis=3)[:, :, :, :48].astype(np.float32)
        # Linear interpolation across subcarriers
        ls_lin = np.zeros_like(noisy)
        sc_all = np.arange(48)
        for i in range(n):
            for ch in range(2):
                for s in range(14):
                    ls_lin[i, ch, s] = np.interp(sc_all, pilot_idx, pilot_obs[i, ch, s])

        ls_lin_mses = [float(np.mean((ls_lin[i] - perfect[i]) ** 2)) for i in range(n)]
        assumptions = [
            f"Mô phỏng Sư phạm NumPy (seed={seed}, delay_spread={delay_spread_ns} ns, SNR={used_snr} dB) — KHÔNG phải kênh 3GPP CDL-C đầy đủ của Sionna.",
            "Cả LS-nearest, LS-linear, CNN (ONNX) và Transformer (ONNX) chạy trên ĐÚNG CÙNG 1 tập kênh & nhiễu AWGN (paired).",
            "Pilot được lấy mẫu cách 2 sóng mang; phần đầu vào cho ONNX là LS-nearest theo đúng wrapper trong src/models.py.",
        ]

    d_cnn, lat_cnn = inference.run("cnn", noisy)
    d_tr, lat_tr = inference.run("transformer", noisy)
    h_cnn = noisy + d_cnn
    h_tr = noisy + d_tr

    ls_mses = [float(np.mean((noisy[i] - perfect[i]) ** 2)) for i in range(n)]
    cnn_mses = [float(np.mean((h_cnn[i] - perfect[i]) ** 2)) for i in range(n)]
    tr_mses = [float(np.mean((h_tr[i] - perfect[i]) ** 2)) for i in range(n)]

    rows = [
        {
            "estimator": "LS-nearest (Input)",
            "mse": _stats_summary(ls_mses),
            "nmse_mean": round(float(np.mean([_nmse(noisy[i], perfect[i]) for i in range(n)])), 6),
            "gain_vs_ls_pct": 0.0,
            "latency_ms": None,
        }
    ]
    if ls_lin_mses is not None:
        mean_ls = float(np.mean(ls_mses))
        mean_lin = float(np.mean(ls_lin_mses))
        rows.append(
            {
                "estimator": "LS-linear (Baseline style)",
                "mse": _stats_summary(ls_lin_mses),
                "nmse_mean": round(float(np.mean([_nmse(ls_lin[i], perfect[i]) for i in range(n)])), 6),
                "gain_vs_ls_pct": round((mean_ls - mean_lin) / max(mean_ls, 1e-12) * 100.0, 2),
                "latency_ms": None,
            }
        )

    mean_ls_all = float(np.mean(ls_mses))
    mean_cnn = float(np.mean(cnn_mses))
    mean_tr = float(np.mean(tr_mses))
    rows.extend(
        [
            {
                "estimator": "CNN Refiner (ONNX 28,930 params)",
                "mse": _stats_summary(cnn_mses),
                "nmse_mean": round(float(np.mean([_nmse(h_cnn[i], perfect[i]) for i in range(n)])), 6),
                "gain_vs_ls_pct": round((mean_ls_all - mean_cnn) / max(mean_ls_all, 1e-12) * 100.0, 2),
                "latency_ms": round(lat_cnn, 3),
            },
            {
                "estimator": "Transformer Refiner (ONNX 25,570 params)",
                "mse": _stats_summary(tr_mses),
                "nmse_mean": round(float(np.mean([_nmse(h_tr[i], perfect[i]) for i in range(n)])), 6),
                "gain_vs_ls_pct": round((mean_ls_all - mean_tr) / max(mean_ls_all, 1e-12) * 100.0, 2),
                "latency_ms": round(lat_tr, 3),
            },
        ]
    )

    # Reuse the paired simulation so exported runs use exactly the same noise and pilots.
    arguments = dict(mode=mode, bucket=bucket, snr_db=used_snr, delay_spread_ns=delay_spread_ns,
                     n_samples=n, seed=seed)
    repro_python = f"""from learning_lab.backend.cache_builder import load_fixtures
from learning_lab.backend.visualizers import run_experiment_workspace
from service import inference

inference.load_sessions()
result = run_experiment_workspace(fixtures=load_fixtures(), **{arguments!r})
for row in result["results"]:
    print(row["estimator"], row["mse"]["mean"], row["nmse_mean"])
"""

    return {
        "data_source": data_source,
        "mode": mode,
        "config": {
            "bucket": bucket,
            "snr_db": used_snr,
            "delay_spread_ns": delay_spread_ns,
            "n_samples": n,
            "seed": seed,
        },
        "total_runtime_ms": round((time.perf_counter() - t_start) * 1000.0, 2),
        "assumptions": assumptions,
        "environment": detect_environment(),
        "results": rows,
        "preview_sample_0": {
            "h_perfect_mag": np.round(_magnitude(perfect[0]), 4).tolist(),
            "h_ls_mag": np.round(_magnitude(noisy[0]), 4).tolist(),
            "h_cnn_mag": np.round(_magnitude(h_cnn[0]), 4).tolist(),
            "err_ls": np.round(_squared_error(noisy[0], perfect[0]), 5).tolist(),
            "err_cnn": np.round(_squared_error(h_cnn[0], perfect[0]), 5).tolist(),
        },
        "repro_python": repro_python,
    }


def get_source_snippet(rel_path: str, start: int = 1, end: int = 120) -> dict[str, Any]:
    """Safely read an allowlisted repository source file inside REPO_ROOT with line & byte caps."""
    clean = rel_path.strip().replace("\\", "/").lstrip("/")
    if not (clean in ALLOWED_ROOT_FILES or any(clean.startswith(p) for p in ALLOWED_PREFIXES)):
        raise FileNotFoundError(f"Path not allowlisted: {rel_path}")
    target = (REPO_ROOT / clean).resolve()
    try:
        rel_resolved = target.relative_to(REPO_ROOT.resolve())
    except ValueError as exc:
        raise FileNotFoundError(f"Path escapes repository root: {rel_path}") from exc
    if target.suffix.lower() not in ALLOWED_EXTS or not target.is_file():
        raise FileNotFoundError(f"File unreadable or disallowed extension: {rel_path}")

    lines = target.read_text(encoding="utf-8", errors="replace").splitlines()
    s = max(1, int(start))
    e = min(len(lines), s + 220, max(s, int(end)))
    content = "\n".join(lines[s - 1 : e])[:20000]
    return {
        "path": str(rel_resolved),
        "start_line": s,
        "end_line": e,
        "total_lines": len(lines),
        "content": content,
    }
