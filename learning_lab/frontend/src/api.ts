import type {
  CnnPatchResponse,
  ExperimentRunResponse,
  LabBundle,
  LiveEstimateResponse,
  LsTraceResponse,
  OfdmVisResponse,
  OranRicResponse,
  SnrSweepResponse,
  TrainEduResponse,
  TransformerAttnResponse,
} from "./types";

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail += `: ${String(errBody.detail)}`;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const fetchBundle = () => req<LabBundle>("/api/bundle");

export const postOfdm = (
  payload: { bucket: string; sample_idx: number; symbol_idx: number; subcarrier_idx: number },
  signal?: AbortSignal
) =>
  req<OfdmVisResponse>("/api/visualize/ofdm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

export const postLsTrace = (
  payload: { bucket: string; sample_idx: number; symbol_idx: number; subcarrier_idx: number },
  signal?: AbortSignal
) =>
  req<LsTraceResponse>("/api/visualize/ls-trace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

export const postCnnConv = (
  payload: {
    bucket: string;
    sample_idx: number;
    symbol_idx: number;
    subcarrier_idx: number;
    mode?: "illustrative" | "real_onnx_weights";
    layer_idx?: number;
    in_ch?: number;
    out_ch?: number;
  },
  signal?: AbortSignal
) =>
  req<CnnPatchResponse>("/api/visualize/cnn-conv", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

export const postTransformerAttn = (
  payload: {
    bucket: string;
    sample_idx: number;
    symbol_idx: number;
    subcarrier_idx: number;
    mode?: "illustrative" | "real_onnx_weights";
    layer_idx?: number;
    head_idx?: number;
  },
  signal?: AbortSignal
) =>
  req<TransformerAttnResponse>("/api/visualize/transformer-attn", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

export const postSnrSweep = (
  payload: { custom_snr_db: number; sample_idx: number },
  signal?: AbortSignal
) =>
  req<SnrSweepResponse>("/api/visualize/snr-sweep", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

export const postLiveEstimate = (
  payload: {
    bucket: string;
    sample_idx: number;
    model_name: "cnn" | "transformer";
    execution_mode?: "internal_onnx" | "service_http_asgi";
  },
  signal?: AbortSignal
) =>
  req<LiveEstimateResponse>("/api/visualize/live-estimate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

export const postOranRic = (bler_threshold: number, signal?: AbortSignal) =>
  req<OranRicResponse>("/api/visualize/oran-ric", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bler_threshold }),
    signal,
  });

export const postTrainEducational = (
  payload: { bucket: string; lr: number; steps: number; seed: number },
  signal?: AbortSignal
) =>
  req<TrainEduResponse>("/api/train/educational", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

export const postExperimentRun = (
  payload: {
    mode: "fixture" | "educational_sim";
    bucket: string;
    snr_db: number;
    delay_spread_ns: number;
    n_samples: number;
    seed: number;
  },
  signal?: AbortSignal
) =>
  req<ExperimentRunResponse>("/api/experiment/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

export const fetchCode = (path: string, start = 1, end = 90) =>
  req<{ path: string; start_line: number; end_line: number; total_lines: number; content: string }>(
    `/api/code?path=${encodeURIComponent(path)}&start=${start}&end=${end}`
  );
