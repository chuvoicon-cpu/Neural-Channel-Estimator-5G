"""FastAPI server for the 5G Neural Channel Estimator Interactive Learning Lab."""

from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from learning_lab.backend.cache_builder import build_lab_bundle, load_fixtures
from learning_lab.backend.visualizers import (
    get_source_snippet,
    live_api_estimate,
    run_educational_training,
    run_experiment_workspace,
    simulate_oran_ric,
    simulate_snr_sweep,
    visualize_cnn_patch,
    visualize_ls_and_residual_trace,
    visualize_ofdm_grid,
    visualize_transformer_attention,
)
from service import inference

FRONTEND_DIST = Path(__file__).resolve().parents[1] / "frontend" / "dist"
_STATE: dict[str, Any] = {}


def _ensure_loaded() -> tuple[dict[str, Any], dict[str, dict[str, Any]]]:
    if "bundle" not in _STATE or "fixtures" not in _STATE:
        fixtures = load_fixtures()
        bundle = build_lab_bundle(fixtures)
        _STATE["fixtures"] = fixtures
        _STATE["bundle"] = bundle
    return _STATE["bundle"], _STATE["fixtures"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    _ensure_loaded()
    yield
    _STATE.clear()


app = FastAPI(
    title="5G Neural Channel Estimator Interactive Learning Lab API",
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:8001",
        "http://127.0.0.1:8001",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


class GridRequest(BaseModel):
    bucket: str = Field(default="mid", pattern="^(low|mid|high)$")
    sample_idx: int = Field(default=0, ge=0, le=7)
    symbol_idx: int = Field(default=2, ge=0, le=13)
    subcarrier_idx: int = Field(default=12, ge=0, le=47)


class CnnGridRequest(GridRequest):
    mode: str = Field(default="real_onnx_weights", pattern="^(illustrative|real_onnx_weights)$")
    layer_idx: int = Field(default=0, ge=0, le=4)
    in_ch: int = Field(default=0, ge=0, le=31)
    out_ch: int = Field(default=0, ge=0, le=31)


class TransformerGridRequest(GridRequest):
    mode: str = Field(default="real_onnx_weights", pattern="^(illustrative|real_onnx_weights)$")
    layer_idx: int = Field(default=0, ge=0, le=1)
    head_idx: int = Field(default=0, ge=0, le=3)


class SnrSweepRequest(BaseModel):
    custom_snr_db: float = Field(default=8.0, ge=-4.0, le=20.0, allow_inf_nan=False)
    sample_idx: int = Field(default=0, ge=0, le=7)


class LiveEstimateRequest(BaseModel):
    bucket: str = Field(default="mid", pattern="^(low|mid|high)$")
    sample_idx: int = Field(default=0, ge=0, le=7)
    model_name: str = Field(default="cnn", pattern="^(cnn|transformer)$")
    execution_mode: str = Field(default="internal_onnx", pattern="^(internal_onnx|service_http_asgi)$")


class OranRequest(BaseModel):
    bler_threshold: float = Field(default=0.15, ge=0.01, le=1.0, allow_inf_nan=False)


class TrainEduRequest(BaseModel):
    bucket: str = Field(default="mid", pattern="^(low|mid|high)$")
    lr: float = Field(default=0.03, ge=0.0001, le=0.2, allow_inf_nan=False)
    steps: int = Field(default=35, ge=5, le=80)
    seed: int = Field(default=0, ge=0, le=9999)


class ExperimentRunRequest(BaseModel):
    mode: str = Field(default="fixture", pattern="^(fixture|educational_sim)$")
    bucket: str = Field(default="mid", pattern="^(low|mid|high)$")
    snr_db: float = Field(default=8.0, ge=-4.0, le=20.0, allow_inf_nan=False)
    delay_spread_ns: float = Field(default=100.0, ge=30.0, le=500.0, allow_inf_nan=False)
    n_samples: int = Field(default=8, ge=2, le=16)
    seed: int = Field(default=7, ge=0, le=99999)


@app.get("/api/health")
def health() -> dict[str, Any]:
    bundle, _ = _ensure_loaded()
    return {
        "status": "ok",
        "project": bundle["meta"]["project"],
        "models": [m["name"] for m in bundle["meta"]["models"]],
        "fixtures": [f["bucket"] for f in bundle["fixture_evaluation"]],
    }


@app.get("/api/ready")
def readiness() -> JSONResponse:
    _, fixtures = _ensure_loaded()
    models = set(inference.available_models())
    fxs = set(fixtures.keys())
    ready = {"cnn", "transformer"}.issubset(models) and {"low", "mid", "high"}.issubset(fxs)
    payload = {
        "ready": ready,
        "models_loaded": sorted(models),
        "fixtures_loaded": sorted(fxs),
    }
    return JSONResponse(status_code=200 if ready else 503, content=payload)


@app.get("/api/bundle")
def get_bundle() -> dict[str, Any]:
    bundle, _ = _ensure_loaded()
    return bundle


@app.post("/api/visualize/ofdm")
def api_visualize_ofdm(req: GridRequest) -> dict[str, Any]:
    _, fixtures = _ensure_loaded()
    try:
        return visualize_ofdm_grid(
            bucket=req.bucket,
            sample_idx=req.sample_idx,
            symbol_idx=req.symbol_idx,
            fixtures=fixtures,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/visualize/ls-trace")
def api_visualize_ls_trace(req: GridRequest) -> dict[str, Any]:
    _, fixtures = _ensure_loaded()
    try:
        return visualize_ls_and_residual_trace(
            bucket=req.bucket,
            sample_idx=req.sample_idx,
            symbol_idx=req.symbol_idx,
            subcarrier_idx=req.subcarrier_idx,
            fixtures=fixtures,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/visualize/cnn-conv")
def api_visualize_cnn(req: CnnGridRequest) -> dict[str, Any]:
    _, fixtures = _ensure_loaded()
    return visualize_cnn_patch(
        bucket=req.bucket,
        sample_idx=req.sample_idx,
        symbol_idx=req.symbol_idx,
        subcarrier_idx=req.subcarrier_idx,
        mode=req.mode,
        layer_idx=req.layer_idx,
        in_ch=req.in_ch,
        out_ch=req.out_ch,
        fixtures=fixtures,
    )


@app.post("/api/visualize/transformer-attn")
def api_visualize_transformer(req: TransformerGridRequest) -> dict[str, Any]:
    _, fixtures = _ensure_loaded()
    return visualize_transformer_attention(
        bucket=req.bucket,
        sample_idx=req.sample_idx,
        symbol_idx=req.symbol_idx,
        query_sc=req.subcarrier_idx,
        mode=req.mode,
        layer_idx=req.layer_idx,
        head_idx=req.head_idx,
        fixtures=fixtures,
    )


@app.post("/api/visualize/snr-sweep")
def api_visualize_snr_sweep(req: SnrSweepRequest) -> dict[str, Any]:
    _, fixtures = _ensure_loaded()
    return simulate_snr_sweep(
        custom_snr_db=req.custom_snr_db,
        sample_idx=req.sample_idx,
        fixtures=fixtures,
    )


@app.post("/api/visualize/live-estimate")
def api_live_estimate(req: LiveEstimateRequest) -> dict[str, Any]:
    _, fixtures = _ensure_loaded()
    try:
        return live_api_estimate(
            bucket=req.bucket,
            sample_idx=req.sample_idx,
            model_name=req.model_name,
            execution_mode=req.execution_mode,
            fixtures=fixtures,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/visualize/oran-ric")
def api_visualize_oran(req: OranRequest) -> dict[str, Any]:
    return simulate_oran_ric(bler_threshold=req.bler_threshold)


@app.post("/api/train/educational")
def api_train_educational(req: TrainEduRequest) -> dict[str, Any]:
    _, fixtures = _ensure_loaded()
    return run_educational_training(
        bucket=req.bucket,
        lr=req.lr,
        steps=req.steps,
        seed=req.seed,
        fixtures=fixtures,
    )


@app.post("/api/experiment/run")
def api_experiment_run(req: ExperimentRunRequest) -> dict[str, Any]:
    _, fixtures = _ensure_loaded()
    return run_experiment_workspace(
        mode=req.mode,
        bucket=req.bucket,
        snr_db=req.snr_db,
        delay_spread_ns=req.delay_spread_ns,
        n_samples=req.n_samples,
        seed=req.seed,
        fixtures=fixtures,
    )


@app.get("/api/code")
def api_code(
    path: str = Query(...),
    start: int = Query(1, ge=1),
    end: int = Query(120, ge=1),
) -> dict[str, Any]:
    try:
        return get_source_snippet(path, start=start, end=end)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
