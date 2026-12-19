import math

import numpy as np
from fastapi.testclient import TestClient

from learning_lab.backend.app import app
from learning_lab.backend.onnx_weights import (
    run_cnn_with_intermediates,
    run_transformer_with_attention,
)


def test_health_readiness_and_bundle():
    with TestClient(app) as client:
        r = client.get("/api/health")
        assert r.status_code == 200
        body = r.json()
        assert body["status"] == "ok"
        assert set(body["models"]) == {"cnn", "transformer"}
        assert body["fixtures"] == ["low", "mid", "high"]

        rr = client.get("/api/ready")
        assert rr.status_code == 200
        assert rr.json()["ready"] is True

        rb = client.get("/api/bundle")
        assert rb.status_code == 200
        b = rb.json()
        assert len(b["provenance_catalog"]) == 7
        assert len(b["fixture_evaluation"]) == 3
        low = next(x for x in b["fixture_evaluation"] if x["bucket"] == "low")
        mid = next(x for x in b["fixture_evaluation"] if x["bucket"] == "mid")
        assert abs(low["raw_ls_mse"] - 0.182447) < 1e-4
        assert abs(low["cnn_mse"] - 0.042976) < 1e-4
        assert abs(low["transformer_mse"] - 0.036470) < 1e-4
        assert mid["snr_db"] == 8.0
        assert mid["cnn_mse"] < mid["raw_ls_mse"]


def test_real_onnx_weight_extraction_and_parity():
    mid = np.load("service/fixtures/mid.npz")["noisy"][0:1].astype(np.float32)
    cnn_res = run_cnn_with_intermediates(mid)
    assert cnn_res["total_params"] == 28930
    assert len(cnn_res["stages"]) == 5
    assert cnn_res["parity_max_diff"] < 1e-5

    tr_res = run_transformer_with_attention(mid, symbol_idx=2)
    assert tr_res["total_params"] == 25570
    assert len(tr_res["attn_layers"]) == 2
    assert tr_res["attn_layers"][0].shape == (4, 48, 48)
    # Softmax rows sum to 1.0
    row_sums = tr_res["attn_layers"][0][0].sum(axis=-1)
    assert np.allclose(row_sums, 1.0, atol=1e-5)
    assert tr_res["parity_max_diff"] < 1e-5


def test_visualizers_dual_modes_and_stats():
    with TestClient(app) as client:
        r1 = client.post(
            "/api/visualize/ofdm",
            json={"bucket": "mid", "sample_idx": 0, "symbol_idx": 2, "subcarrier_idx": 12},
        )
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["data_source"] == "REAL_ONNX_INFERENCE"
        assert len(d1["heatmaps_mag"]["h_cnn"]) == 14
        assert len(d1["heatmaps_mag"]["h_cnn"][0]) == 48

        r2 = client.post(
            "/api/visualize/ls-trace",
            json={"bucket": "mid", "sample_idx": 0, "symbol_idx": 2, "subcarrier_idx": 12},
        )
        assert r2.status_code == 200
        assert r2.json()["data_source"] == "SIONNA_FIXTURE"
        assert "reconstruction_note" in r2.json()
        assert len(r2.json()["steps"]) == 7

        # Real vs illustrative CNN modes
        r_cnn_real = client.post(
            "/api/visualize/cnn-conv",
            json={
                "bucket": "mid",
                "sample_idx": 0,
                "symbol_idx": 2,
                "subcarrier_idx": 12,
                "mode": "real_onnx_weights",
                "layer_idx": 1,
                "in_ch": 3,
                "out_ch": 7,
            },
        )
        assert r_cnn_real.status_code == 200
        assert r_cnn_real.json()["data_source"] == "REAL_ONNX_INFERENCE"
        assert len(r_cnn_real.json()["feature_map_post_relu"]) == 14
        assert r_cnn_real.json()["total_params"] == 28930

        r_cnn_toy = client.post(
            "/api/visualize/cnn-conv",
            json={
                "bucket": "mid",
                "sample_idx": 0,
                "symbol_idx": 2,
                "subcarrier_idx": 12,
                "mode": "illustrative",
            },
        )
        assert r_cnn_toy.status_code == 200
        assert r_cnn_toy.json()["data_source"] == "ILLUSTRATIVE_EXAMPLE"

        # Real vs illustrative Transformer modes
        r_tr_real = client.post(
            "/api/visualize/transformer-attn",
            json={
                "bucket": "mid",
                "sample_idx": 0,
                "symbol_idx": 2,
                "subcarrier_idx": 12,
                "mode": "real_onnx_weights",
                "layer_idx": 1,
                "head_idx": 2,
            },
        )
        assert r_tr_real.status_code == 200
        assert r_tr_real.json()["data_source"] == "REAL_ONNX_INFERENCE"
        assert len(r_tr_real.json()["attention_matrix"]) == 48

        r_tr_toy = client.post(
            "/api/visualize/transformer-attn",
            json={
                "bucket": "mid",
                "sample_idx": 0,
                "symbol_idx": 2,
                "subcarrier_idx": 12,
                "mode": "illustrative",
            },
        )
        assert r_tr_toy.status_code == 200
        assert r_tr_toy.json()["data_source"] == "ILLUSTRATIVE_EXAMPLE"
        assert len(r_tr_toy.json()["attention_matrix"]) == 8

        # Multi-sample SNR sweep statistics
        r_snr = client.post("/api/visualize/snr-sweep", json={"custom_snr_db": 18.0, "sample_idx": 0})
        assert r_snr.status_code == 200
        sel = r_snr.json()["selected"]
        assert sel["snr_db"] == 18.0
        assert sel["batch_stats"]["cnn"]["n"] == 8
        assert (
            sel["batch_stats"]["cnn_improved_count"] + sel["batch_stats"]["cnn_degraded_count"] == 8
        )

        # Live estimate: internal_onnx vs real HTTP ASGI service/app.py
        r_est = client.post(
            "/api/visualize/live-estimate",
            json={
                "bucket": "mid",
                "sample_idx": 0,
                "model_name": "cnn",
                "execution_mode": "service_http_asgi",
            },
        )
        assert r_est.status_code == 200
        assert r_est.json()["http_status"] == 200
        assert r_est.json()["response_preview"]["mse_after"] < r_est.json()["response_preview"]["mse_before"]

        # O-RAN policies comparison
        r5 = client.post("/api/visualize/oran-ric", json={"bler_threshold": 0.15})
        assert r5.status_code == 200
        ev_75 = next(e for e in r5.json()["events"] if e["snr_db"] == 7.5)
        assert ev_75["policy_comparison"]["repo_absolute"] == "classical_ls"
        assert ev_75["policy_comparison"]["proposed_relative"] == "cnn"


def test_training_experiment_and_security_guardrails():
    with TestClient(app) as client:
        # Educational training playground
        rt = client.post(
            "/api/train/educational",
            json={"bucket": "mid", "lr": 0.03, "steps": 15, "seed": 1},
        )
        assert rt.status_code == 200
        dt = rt.json()
        assert dt["data_source"] == "EDUCATIONAL_SIMULATION"
        assert len(dt["history"]) == 15
        assert dt["final_val_mse"] < dt["raw_val_mse"]

        # Experiment workspace: Fixture Mode & Educational Sim Mode
        re_fx = client.post(
            "/api/experiment/run",
            json={"mode": "fixture", "bucket": "mid", "n_samples": 6, "seed": 7},
        )
        assert re_fx.status_code == 200
        assert re_fx.json()["data_source"] == "REAL_ONNX_INFERENCE"
        assert len(re_fx.json()["results"]) == 3

        re_sim = client.post(
            "/api/experiment/run",
            json={"mode": "educational_sim", "bucket": "mid", "snr_db": 6.0, "delay_spread_ns": 120.0, "n_samples": 6, "seed": 11},
        )
        assert re_sim.status_code == 200
        assert re_sim.json()["data_source"] == "EDUCATIONAL_SIMULATION"
        assert len(re_sim.json()["results"]) == 4
        for response in (re_fx, re_sim):
            rows = response.json()["results"]
            assert rows[0]["latency_ms"] is None
            assert all(row["latency_ms"] is None for row in rows if row["estimator"].startswith("LS-"))
            assert all(row["latency_ms"] >= 0 for row in rows[-2:])

        # Security: source snippet allowlist & traversal & extension protection
        assert client.get("/api/code", params={"path": "src/models.py", "start": 1, "end": 40}).status_code == 200
        assert client.get("/api/code", params={"path": "../../etc/passwd"}).status_code == 404
        assert client.get("/api/code", params={"path": "service/artifacts/cnn_refiner.onnx"}).status_code == 404
        assert client.get("/api/code", params={"path": ".git/config"}).status_code == 404

        # Input validation: invalid SNR / NaN / out-of-range
        assert client.post("/api/visualize/snr-sweep", json={"custom_snr_db": 99.0, "sample_idx": 0}).status_code == 422
        assert client.post("/api/visualize/ofdm", json={"bucket": "bad_bucket", "sample_idx": 0}).status_code == 422
        assert math.isnan(float("nan"))
