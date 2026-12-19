export type DataSourceTag =
  | "REAL_ONNX_INFERENCE"
  | "SIONNA_FIXTURE"
  | "HISTORICAL_BENCHMARK"
  | "LIVE_PHY_SIMULATION"
  | "EDUCATIONAL_SIMULATION"
  | "ILLUSTRATIVE_EXAMPLE"
  | "THEORETICAL_CALCULATION"
  // legacy aliases preserved defensively
  | "real_experiment"
  | "toy_demo"
  | "live_simulation";

export type LearningDepth = "basic" | "technical" | "research";

export interface ProvenanceInfo {
  label: string;
  origin: string;
  model: string;
  formula: string;
  files: string[];
  reproducible: boolean;
}

export interface StatsSummary {
  n: number;
  mean: number;
  median: number;
  std: number;
  ci95_low: number;
  ci95_high: number;
}

export interface LabBundle {
  meta: {
    project: string;
    carrier_freq_ghz: number;
    cdl_model: string;
    delay_spread_ns: number;
    speed_ms: string;
    grid_shape: number[];
    n_symbols: number;
    n_subcarriers: number;
    n_samples_per_fixture: number;
    environment?: {
      numpy: boolean;
      onnxruntime: boolean;
      torch: boolean;
      sionna: boolean;
      full_phy_ready: boolean;
    };
    models: {
      name: string;
      artifact_size_kb: number;
      provenance: {
        model: string;
        export_format: string;
        onnx_opset: number;
        checkpoint_file: string;
        checkpoint_sha256: string;
        parity_max_diff: number;
        exported_at: string;
        training_run: {
          steps: number;
          batch_size: number;
          snr_min_db: number;
          snr_max_db: number;
          lr: number;
          seed: number;
          final_loss: number;
        };
      } | null;
    }[];
  };
  provenance_catalog: Record<string, ProvenanceInfo>;
  fixture_evaluation: {
    bucket: string;
    snr_db: number;
    batch_shape: number[];
    raw_ls_mse: number;
    ls_eval_ms: number;
    cnn_mse: number;
    cnn_latency_ms: number;
    cnn_mse_reduction_pct: number;
    transformer_mse: number;
    transformer_latency_ms: number;
    transformer_mse_reduction_pct: number;
  }[];
  bler_benchmark: { snr_db: number; baseline_ls: number; cnn: number; transformer: number }[];
  cpu_compression: {
    batch_size: number;
    model: string;
    technique: string;
    fp32_ms: number;
    opt_ms: number;
    speedup: string;
  }[];
  realtime_slots: {
    model: string;
    p50_ms: number;
    p95_ms: number;
    p99_ms: number;
    fits_1ms_15khz: string;
    fits_05ms_30khz: string;
    fits_025ms_60khz: string;
  }[];
  mimo_2x2: {
    snr_db: number;
    baseline_ls: number;
    cnn: number;
    relative_reduction_pct: number;
    note: string;
  }[];
  honest_limitations: { area: string; reality: string; impact: string }[];
  pipeline_nodes: {
    id: string;
    step: string;
    title: string;
    input: string;
    output: string;
    shape: string;
    detail: string;
    code: string;
  }[];
}

export interface OfdmVisResponse {
  data_source: DataSourceTag;
  bucket: string;
  snr_db: number;
  sample_idx: number;
  n_samples: number;
  symbol_idx: number;
  metrics: {
    ls_mse: number;
    cnn_mse: number;
    transformer_mse: number;
    ls_nmse: number;
    cnn_nmse: number;
    transformer_nmse: number;
    cnn_gain_pct: number;
    transformer_gain_pct: number;
    cnn_latency_ms: number;
    transformer_latency_ms: number;
  };
  heatmaps_mag: {
    h_perfect: number[][];
    h_ls: number[][];
    h_cnn: number[][];
    h_transformer: number[][];
    delta_cnn: number[][];
    delta_transformer: number[][];
    err_ls: number[][];
    err_cnn: number[][];
    err_transformer: number[][];
  };
  subcarrier_slice: {
    subcarriers: number[];
    perfect_real: number[];
    ls_real: number[];
    cnn_real: number[];
    transformer_real: number[];
    perfect_imag: number[];
    ls_imag: number[];
    cnn_imag: number[];
    transformer_imag: number[];
  };
}

export interface LsTraceResponse {
  data_source: DataSourceTag;
  reconstruction_note: string;
  bucket: string;
  snr_db: number;
  sample_idx: number;
  symbol_idx: number;
  subcarrier_idx: number;
  steps: {
    step_index: number;
    title: string;
    explanation: string;
    formula_latex: string;
    values: Record<string, number>;
    code_ref: string;
  }[];
  interpolation_demo: {
    subcarriers: number[];
    perfect: number[];
    nearest: number[];
    linear: number[];
    pilot_indices: number[];
    pilot_values: number[];
  };
}

export interface CnnPatchResponse {
  data_source: DataSourceTag;
  mode: "illustrative" | "real_onnx_weights";
  weight_note: string;
  parity_max_diff: number;
  layer_idx: number;
  layer_name: string;
  has_relu: boolean;
  in_ch: number;
  out_ch: number;
  max_in_ch: number;
  max_out_ch: number;
  bias_val: number;
  center: { symbol: number; subcarrier: number };
  patch_3x3: number[][];
  kernel_3x3: number[][];
  products_3x3: number[][];
  mac_steps: {
    idx: number;
    row: number;
    col: number;
    symbol: number;
    subcarrier: number;
    x_val: number;
    w_val: number;
    product: number;
    running_sum: number;
  }[];
  single_channel_dot: number;
  conv_sum: number;
  relu_out: number;
  feature_map_pre_relu: number[][];
  feature_map_post_relu: number[][];
  layer_breakdown: {
    layer: string;
    in_ch: number;
    out_ch: number;
    kernel: string;
    params: number;
    receptive_field: string;
  }[];
  total_params: number;
  architecture: {
    layers: string;
    hidden_channels: number;
    receptive_field: string;
    onnx_size_kb: number;
  };
}

export interface TransformerAttnResponse {
  data_source: DataSourceTag;
  mode: "illustrative" | "real_onnx_weights";
  attention_note: string;
  parity_max_diff: number;
  layer_idx: number;
  head_idx: number;
  symbol_idx: number;
  subcarrier_range: number[];
  query_local_idx: number;
  query_subcarrier: number;
  tokens_re_im: number[][];
  query_vec: number[];
  raw_scores_row: number[];
  attention_matrix: number[][];
  query_weights: number[];
  context_out_re_im: number[];
  layer_breakdown: {
    layer: string;
    shape: string;
    params: number;
  }[];
  total_params: number;
  architecture: {
    sequence_axis: string;
    d_model: number;
    nhead: number;
    dim_feedforward: number;
    num_layers: number;
    positional_encoding: string;
    onnx_size_kb: number;
  };
}

export interface SnrSweepPoint {
  snr_db: number;
  no: number;
  ls_mse: number;
  cnn_mse: number;
  transformer_mse: number;
  cnn_beats_ls: boolean;
  transformer_beats_ls: boolean;
  batch_stats: {
    ls: StatsSummary;
    cnn: StatsSummary;
    transformer: StatsSummary;
    cnn_improved_count: number;
    cnn_degraded_count: number;
    transformer_improved_count: number;
    transformer_degraded_count: number;
  };
}

export interface SnrSweepResponse {
  data_source: DataSourceTag;
  method_disclaimer: string;
  sample_idx: number;
  n_samples: number;
  custom_snr_db: number;
  selected: SnrSweepPoint | null;
  curve: SnrSweepPoint[];
}

export interface LiveEstimateResponse {
  data_source: DataSourceTag;
  execution_mode: "internal_onnx" | "service_http_asgi";
  mode_note: string;
  endpoint: string;
  http_status: number;
  http_roundtrip_ms: number;
  request_preview: {
    model: string;
    grid_shape: number[];
    dtype: string;
    sample_corner_2x2_real: number[][];
  };
  response_preview: {
    model: string;
    refined_shape: number[];
    latency_ms: number;
    delta_l2_norm: number;
    mse_before: number;
    mse_after: number;
    refined_corner_2x2_real: number[][];
  };
}

export interface OranRicResponse {
  data_source: DataSourceTag;
  threshold: number;
  policy_note: string;
  events: {
    snr_db: number;
    reported_estimator: string;
    bler_measured: number;
    baseline_ls_bler: number;
    threshold: number;
    action: string;
    target: string;
    ironic_rollback: boolean;
    policy_comparison: {
      repo_absolute: string;
      proposed_relative: string;
      proposed_hysteresis: string;
      proposed_sliding_win3: string;
      proposed_cooldown: string;
    };
    report_json: Record<string, unknown>;
    control_json: Record<string, unknown>;
    reason: string;
  }[];
}

export interface TrainEduResponse {
  data_source: DataSourceTag;
  model_desc: string;
  environment: NonNullable<LabBundle["meta"]["environment"]>;
  bucket: string;
  snr_db: number;
  raw_train_mse: number;
  raw_val_mse: number;
  final_train_mse: number;
  final_val_mse: number;
  learned_kernel_3x3: number[][];
  learned_bias: number;
  history: { step: number; train_mse: number; val_mse: number; grad_norm: number }[];
  val_sample_preview: {
    h_perfect: number[][];
    h_ls: number[][];
    h_pred: number[][];
    residual: number[][];
  };
}

export interface ExperimentRunResponse {
  data_source: DataSourceTag;
  mode: "fixture" | "educational_sim";
  config: {
    bucket: string;
    snr_db: number;
    delay_spread_ns: number;
    n_samples: number;
    seed: number;
  };
  total_runtime_ms: number;
  assumptions: string[];
  environment: NonNullable<LabBundle["meta"]["environment"]>;
  results: {
    estimator: string;
    mse: StatsSummary;
    nmse_mean: number;
    gain_vs_ls_pct: number;
    latency_ms: number | null;
  }[];
  preview_sample_0: {
    h_perfect_mag: number[][];
    h_ls_mag: number[][];
    h_cnn_mag: number[][];
    err_ls: number[][];
    err_cnn: number[][];
  };
  repro_python: string;
}
