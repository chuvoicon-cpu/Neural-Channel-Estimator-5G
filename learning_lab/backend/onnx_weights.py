"""Pure-Python ONNX protobuf weight extractor & verified NumPy forward passes.

Reads the committed ONNX graphs and external `.onnx.data` tensors directly using
stdlib + NumPy (no `torch` or `onnx` runtime dependency required for weight inspection),
enabling genuine trained-weight visualization and real Transformer attention extraction.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np

from service import inference

ARTIFACTS_DIR = Path(__file__).resolve().parents[2] / "service" / "artifacts"


def _parse_pb_fields(data: bytes) -> list[tuple[int, int, Any]]:
    i, n = 0, len(data)
    fields: list[tuple[int, int, Any]] = []
    while i < n:
        key, shift = 0, 0
        while True:
            b = data[i]
            i += 1
            key |= (b & 0x7F) << shift
            if not (b & 0x80):
                break
            shift += 7
        fn, wt = key >> 3, key & 7
        if wt == 0:
            val, shift = 0, 0
            while True:
                b = data[i]
                i += 1
                val |= (b & 0x7F) << shift
                if not (b & 0x80):
                    break
                shift += 7
            fields.append((fn, wt, val))
        elif wt == 2:
            ln, shift = 0, 0
            while True:
                b = data[i]
                i += 1
                ln |= (b & 0x7F) << shift
                if not (b & 0x80):
                    break
                shift += 7
            fields.append((fn, wt, data[i : i + ln]))
            i += ln
        elif wt == 1:
            fields.append((fn, wt, data[i : i + 8]))
            i += 8
        elif wt == 5:
            fields.append((fn, wt, data[i : i + 4]))
            i += 4
        else:
            raise ValueError(f"Unsupported protobuf wire type {wt}")
    return fields


def _decode_packed_ints(buf: bytes) -> list[int]:
    out: list[int] = []
    j, n = 0, len(buf)
    while j < n:
        v, sh = 0, 0
        while True:
            b = buf[j]
            j += 1
            v |= (b & 0x7F) << sh
            if not (b & 0x80):
                break
            sh += 7
        out.append(v)
    return out


def _extract_initializers(model_name: str) -> dict[str, np.ndarray]:
    onnx_path = ARTIFACTS_DIR / f"{model_name}_refiner.onnx"
    if not onnx_path.is_file():
        raise FileNotFoundError(f"Missing ONNX artifact: {onnx_path.name}")
    pb = onnx_path.read_bytes()
    ext_cache: dict[str, bytes] = {}
    tensors: dict[str, np.ndarray] = {}

    for fn, wt, val in _parse_pb_fields(pb):
        if fn != 7 or wt != 2:
            continue
        for gfn, gwt, gval in _parse_pb_fields(val):
            if gfn != 5 or gwt != 2:
                continue
            dims: list[int] = []
            dtype = 0
            name = ""
            raw = b""
            ext: dict[str, str] = {}
            for tfn, twt, tval in _parse_pb_fields(gval):
                if tfn == 1 and twt == 0:
                    dims.append(tval)
                elif tfn == 1 and twt == 2:
                    dims.extend(_decode_packed_ints(tval))
                elif tfn == 2 and twt == 0:
                    dtype = tval
                elif tfn == 8 and twt == 2:
                    name = tval.decode("utf-8", "replace")
                elif tfn == 9 and twt == 2:
                    raw = tval
                elif tfn == 4 and twt == 2:
                    raw = np.frombuffer(tval, dtype=np.float32).tobytes()
                elif tfn == 13 and twt == 2:
                    k_s = v_s = ""
                    for kfn, _, kval in _parse_pb_fields(tval):
                        if kfn == 1:
                            k_s = kval.decode("utf-8", "replace")
                        elif kfn == 2:
                            v_s = kval.decode("utf-8", "replace")
                    ext[k_s] = v_s

            if not raw and ext.get("location"):
                loc = ext["location"]
                if loc not in ext_cache:
                    ext_path = (ARTIFACTS_DIR / loc).resolve()
                    ext_path.relative_to(ARTIFACTS_DIR.resolve())
                    ext_cache[loc] = ext_path.read_bytes()
                off = int(ext.get("offset", "0"))
                ln = int(ext["length"])
                raw = ext_cache[loc][off : off + ln]

            np_dtype = np.float32 if dtype == 1 else np.int64 if dtype == 7 else np.float32
            if raw:
                arr = np.frombuffer(raw, dtype=np_dtype).copy()
                tensors[name] = arr.reshape(dims) if dims else arr
    return tensors


def _conv2d_same_pad1(x: np.ndarray, weight: np.ndarray, bias: np.ndarray) -> np.ndarray:
    """Exact 2D convolution (stride=1, padding=1) over x[C_in, H, W] with W[C_out, C_in, 3, 3]."""
    c_in, h, w = x.shape
    c_out = weight.shape[0]
    padded = np.pad(x, ((0, 0), (1, 1), (1, 1)), mode="constant")
    # Vectorized im2col over 3x3 window: shape (c_in, 3, 3, h, w)
    windows = np.lib.stride_tricks.sliding_window_view(padded, (3, 3), axis=(1, 2))
    # windows shape: (c_in, h, w, 3, 3) -> einsum with weight[c_out, c_in, kh, kw]
    out = np.einsum("chwkl,ockl->ohw", windows, weight, optimize=True).astype(np.float32)
    out += bias[:, None, None]
    assert out.shape == (c_out, h, w)
    return out


def _layer_norm(x: np.ndarray, weight: np.ndarray, bias: np.ndarray, eps: float = 1e-5) -> np.ndarray:
    mean = x.mean(axis=-1, keepdims=True)
    var = x.var(axis=-1, keepdims=True)
    return ((x - mean) / np.sqrt(var + eps) * weight + bias).astype(np.float32)


@lru_cache(maxsize=2)
def get_cnn_weights() -> dict[str, np.ndarray]:
    return _extract_initializers("cnn")


@lru_cache(maxsize=2)
def get_transformer_weights() -> dict[str, np.ndarray]:
    return _extract_initializers("transformer")


def run_cnn_with_intermediates(grid_1x2x14x48: np.ndarray) -> dict[str, Any]:
    """Run all 5 real Conv2d layers of cnn_refiner.onnx and return exact pre/post-ReLU feature maps + parity."""
    w = get_cnn_weights()
    x = grid_1x2x14x48[0].astype(np.float32)  # (2, 14, 48)
    layers_meta = [
        ("conv1", "0.weight", "0.bias", True),
        ("conv2", "2.weight", "2.bias", True),
        ("conv3", "4.weight", "4.bias", True),
        ("conv4", "6.weight", "6.bias", True),
        ("conv5_out", "8.weight", "8.bias", False),
    ]
    cur = x
    stages: list[dict[str, Any]] = []
    for name, wk, bk, has_relu in layers_meta:
        pre = _conv2d_same_pad1(cur, w[wk], w[bk])
        post = np.maximum(0.0, pre) if has_relu else pre
        stages.append(
            {
                "name": name,
                "weight": w[wk],
                "bias": w[bk],
                "has_relu": has_relu,
                "pre_relu": pre,
                "post_relu": post,
            }
        )
        cur = post

    # Verify parity with live ONNX Runtime
    ort_out, _ = inference.run("cnn", grid_1x2x14x48)
    parity_max_diff = float(np.max(np.abs(cur[None, ...] - ort_out)))
    return {
        "stages": stages,
        "output": cur,
        "parity_max_diff": parity_max_diff,
        "total_params": int(sum(arr.size for arr in w.values())),
    }


def run_transformer_with_attention(grid_1x2x14x48: np.ndarray, symbol_idx: int = 2) -> dict[str, Any]:
    """Run real transformer_refiner.onnx weights on selected symbol and extract real 4-head attention maps."""
    t = get_transformer_weights()
    sym = max(0, min(int(symbol_idx), 13))

    # Full forward across all 14 symbols to check exact parity with onnxruntime
    # grid (1, 2, 14, 48) -> seq (14, 48, 2)
    seq = np.transpose(grid_1x2x14x48[0], (1, 2, 0)).astype(np.float32)  # (14, 48, 2)
    x = seq @ t["val_7"] + t["in_proj.bias"]  # (14, 48, 32)

    layer_configs = [
        (0, "val_9", "val_97", "val_99"),
        (1, "val_103", "val_183", "val_185"),
    ]
    attn_maps_by_layer: list[np.ndarray] = []

    for lyr, in_proj_w_key, l1_w_key, l2_w_key in layer_configs:
        prefix = f"encoder.layers.{lyr}"
        # Multi-head Self-Attention (nhead=4, d_model=32 -> d_k=8)
        qkv = x @ t[in_proj_w_key] + t[f"{prefix}.self_attn.in_proj_bias"]  # (14, 48, 96)
        q, k, v = np.split(qkv, 3, axis=-1)  # each (14, 48, 32)
        # reshape -> (14, 48, 4, 8) -> (14, 4, 48, 8)
        q_h = np.transpose(q.reshape(14, 48, 4, 8), (0, 2, 1, 3))
        k_h = np.transpose(k.reshape(14, 48, 4, 8), (0, 2, 1, 3))
        v_h = np.transpose(v.reshape(14, 48, 4, 8), (0, 2, 1, 3))

        scores = (q_h @ np.transpose(k_h, (0, 1, 3, 2))) / np.sqrt(8.0)  # (14, 4, 48, 48)
        scores = scores - np.max(scores, axis=-1, keepdims=True)
        exp_scores = np.exp(scores)
        attn = exp_scores / np.sum(exp_scores, axis=-1, keepdims=True)  # (14, 4, 48, 48)
        attn_maps_by_layer.append(attn[sym])  # (4, 48, 48) for requested OFDM symbol

        ctx_h = attn @ v_h  # (14, 4, 48, 8)
        ctx = np.transpose(ctx_h, (0, 2, 1, 3)).reshape(14, 48, 32)
        # Note: PyTorch out_proj.weight is (out_features, in_features) so matmul x @ W.T
        attn_out = ctx @ t[f"{prefix}.self_attn.out_proj.weight"].T + t[f"{prefix}.self_attn.out_proj.bias"]

        x = _layer_norm(x + attn_out, t[f"{prefix}.norm1.weight"], t[f"{prefix}.norm1.bias"])
        ffn_hidden = np.maximum(0.0, x @ t[l1_w_key] + t[f"{prefix}.linear1.bias"])
        ffn_out = ffn_hidden @ t[l2_w_key] + t[f"{prefix}.linear2.bias"]
        x = _layer_norm(x + ffn_out, t[f"{prefix}.norm2.weight"], t[f"{prefix}.norm2.bias"])

    out_seq = x @ t["val_189"] + t["out_proj.bias"]  # (14, 48, 2)
    out_grid = np.transpose(out_seq, (2, 0, 1))[None, ...].astype(np.float32)  # (1, 2, 14, 48)

    ort_out, _ = inference.run("transformer", grid_1x2x14x48)
    parity_max_diff = float(np.max(np.abs(out_grid - ort_out)))

    return {
        "symbol_idx": sym,
        "attn_layers": attn_maps_by_layer,  # [layer0 (4,48,48), layer1 (4,48,48)]
        "output": out_grid[0],
        "parity_max_diff": parity_max_diff,
        "total_params": 25570,
    }
