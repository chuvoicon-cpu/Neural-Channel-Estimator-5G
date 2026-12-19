import { useEffect, useState } from "react";
import type { LabBundle } from "../types";
import { PlaybackControls } from "./PlaybackControls";

type SignalPreset = "good" | "edge" | "poor";

const JOURNEY_11_STAGES = [
  { id: 0, phase: "PHÁT", label: "1. Data", desc: "Tin nhắn/Video người dùng ở ứng dụng.", code: "PUSCHTransmitter" },
  { id: 1, phase: "PHÁT", label: "2. Bits", desc: "Chuỗi bit nhị phân 0 và 1.", code: "BinarySource" },
  { id: 2, phase: "PHÁT", label: "3. LDPC Coding", desc: "Thêm bit dư sửa lỗi (R=0.5).", code: "src/baseline.py:L11" },
  { id: 3, phase: "PHÁT", label: "4. Modulation", desc: "Ghép 2 bit → 1 điểm QPSK phức.", code: "PUSCHConfig (m=2)" },
  { id: 4, phase: "PHÁT", label: "5. Grid Mapping", desc: "Xếp lên bàn cờ 14×48 + DM-RS.", code: "ResourceGrid" },
  { id: 5, phase: "KÊNH", label: "6. Transmission", desc: "Phát sóng vô tuyến 3.5 GHz.", code: "CARRIER_FREQUENCY" },
  { id: 6, phase: "KÊNH", label: "7. CDL-C + AWGN", desc: "Dội tường (H) + nhiễu nền (W).", code: "src/baseline.py:L28-38" },
  { id: 7, phase: "THU", label: "8. Estimation (AI)", desc: "LS thô + CNN/Transformer Δh.", code: "src/models.py:L27-62" },
  { id: 8, phase: "THU", label: "9. LMMSE Detect", desc: "Giải méo & tính LLR mềm.", code: "PUSCHReceiver" },
  { id: 9, phase: "THU", label: "10. LDPC Decode", desc: "Khôi phục bit & kiểm tra CRC.", code: "src/evaluate.py:L57" },
  { id: 10, phase: "THU", label: "11. Recovered", desc: "Đếm BLER xem gói hỏng hay qua.", code: "src/evaluate.py:L58" },
];

const STORY_STEPS = [
  {
    id: 0,
    short: "1. Điện thoại phát",
    journeyRange: "Bước 1–5 (Data → Bits → LDPC → QPSK → Grid Mapping)",
    title: "Bước 1 · Bạn bấm gửi tin nhắn → Mã hóa LDPC & QPSK lên lưới 14×48",
    plain:
      "Tin nhắn biến thành chuỗi bit 0/1, được mã hóa LDPC (thêm bit dư R=0.5) rồi ánh xạ mỗi 2 bit thành 1 ký tự QPSK phức xếp lên bàn cờ 14×48, xen kẽ các 'mẫu thử biết trước' (ô vàng DM-RS).",
    why: "Không có các chấm mẫu thử biết trước (DM-RS), cột sóng không có điểm tựa nào để đo xem sóng bị méo ra sao.",
    repoBridge: "src/baseline.py:L10-L16 (PUSCHConfig, PUSCHTransmitter).",
  },
  {
    id: 1,
    short: "2. Kênh CDL-C",
    journeyRange: "Bước 6–7 (Transmission → CDL-C Multipath + AWGN)",
    title: "Bước 2 · Sóng 3.5 GHz bay qua thành phố (H) và dính nhiễu nền (W)",
    plain:
      "Sóng phản xạ qua nhiều tòa nhà (độ trễ 100 ns, tốc độ 0–3 m/s = 10.8 km/h) tạo kênh phức H và cộng nhiễu nhiệt AWGN (W) theo Y = H·X + W.",
    why: "Cả biên độ lẫn pha của tin nhắn gốc bị xô lệch; đầu thu bắt buộc phải ước lượng lại H.",
    repoBridge: "src/baseline.py:L28-L45 (CDL model='C', OFDMChannel, ebno_to_no).",
  },
  {
    id: 2,
    short: "3. Cách cũ (LS)",
    journeyRange: "Bước 8a (Classical LS Estimation)",
    title: "Bước 3 · Cách cổ điển LS = Y/X tạo bản nháp nhưng lởm chởm gai nhiễu!",
    plain:
      "Cột sóng lấy tín hiệu thu chia cho chấm mẫu thử đã biết tại ô DM-RS rồi nội suy ra cả lưới 14×48. Rất nhanh nhưng toàn bộ nhiễu W/X lọt thẳng vào bản đồ kênh (đường đỏ).",
    why: "Bản đồ đo có gai nhiễu khiến bước giải méo phía sau dễ đọc sai bit gốc.",
    repoBridge: "src/models.py:L9-L14 (PUSCHLSChannelEstimator mặc định dùng 'nn').",
  },
  {
    id: 3,
    short: "4. AI lau nhiễu",
    journeyRange: "Bước 8b (Neural Residual Refiner Δh)",
    title: "Bước 4 · AI (~115 KiB ONNX) cộng phần bù Δh để làm sạch h_LS",
    plain:
      "Vì sóng thật biến thiên mượt theo cả thời gian lẫn tần số còn nhiễu nền nhảy ngẫu nhiên, mạng CNN 5 lớp (28,930 tham số) dự đoán phần sửa Δh cộng vào: h_hat = h_LS + Δh (đường xanh ngọc).",
    why: "Giữ nguyên 99% chuỗi 5G chuẩn 3GPP, chỉ nâng cấp đúng 1 khối ước lượng kênh theo cơ chế drop-in replacement.",
    repoBridge: "src/models.py:L27-L62 & service/artifacts/cnn_refiner.onnx.",
  },
  {
    id: 4,
    short: "5. Giải mã & BLER",
    journeyRange: "Bước 9–11 (LMMSE Detect → LDPC Decode → BLER)",
    title: "Bước 5 · Cân bằng LMMSE + Giải mã LDPC → Đo kết quả thật",
    plain:
      "Dùng h_hat (kèm err_var từ LS) qua LMMSE và giải mã LDPC ra bit gốc. Chỉ cần 1 bit còn sót là cả gói hỏng (tăng BLER). Xem kỹ sự khác biệt giữa MSE kênh và BLER gói tin bên dưới!",
    why: "MSE chỉ đo độ giống bản đồ sóng; còn BLER mới đo trực tiếp tỉ lệ gói gửi trót lọt (đo tại vùng waterfall 7–10 dB).",
    repoBridge: "src/evaluate.py:L48-L88 & BLER_TABLE.",
  },
];

const TRUE_CURVE = [0.42, 0.55, 0.67, 0.76, 0.80, 0.78, 0.71, 0.60, 0.48, 0.37, 0.31, 0.30, 0.35, 0.45, 0.58, 0.70];
const NOISE_PATTERN = [0.85, -0.72, 0.64, -0.92, 0.55, 0.88, -0.80, -0.45, 0.95, -0.68, 0.74, -0.86, 0.60, -0.52, 0.82, -0.76];

function buildPolyline(ys: number[], x0: number, width: number, yBase: number, yScale: number) {
  return ys
    .map((v, i) => {
      const x = x0 + (i / (ys.length - 1)) * width;
      const y = yBase - v * yScale;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function Story5GVisualizer({ bundle }: { bundle?: LabBundle | null }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(2200);
  const [preset, setPreset] = useState<SignalPreset>("edge");
  const [activeJourneyIdx, setActiveJourneyIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setStep((s) => {
        if (s >= STORY_STEPS.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, speedMs);
    return () => window.clearInterval(t);
  }, [playing, speedMs]);

  // Pull real measured fixture ONNX MSE & historical BLER from bundle (never hardcode fabricated -2dB MSE!)
  const fxLow = bundle?.fixture_evaluation.find((f) => f.bucket === "low");
  const fxMid = bundle?.fixture_evaluation.find((f) => f.bucket === "mid");
  const fxHigh = bundle?.fixture_evaluation.find((f) => f.bucket === "high");
  const bler8 = bundle?.bler_benchmark.find((b) => b.snr_db === 8.0);

  const presets: Record<
    SignalPreset,
    {
      short: string;
      label: string;
      snrLabel: string;
      noiseAmp: number;
      lsMse: number;
      cnnMse: number;
      trMse: number;
      desc: string;
      blerNote: string;
      badgeLs: string;
      badgeCnn: string;
    }
  > = {
    good: {
      short: "Sóng khỏe · 14 dB (high.npz)",
      label: "Gần cột sóng (Kênh sạch)",
      snrLabel: "14 dB",
      noiseAmp: 6,
      lsMse: fxHigh?.raw_ls_mse ?? 0.004767,
      cnnMse: fxHigh?.cnn_mse ?? 0.003718,
      trMse: fxHigh?.transformer_mse ?? 0.012956,
      desc: "Chạy thật trên high.npz (14 dB): LS MSE = 0.004767, CNN giảm nhẹ còn 0.003718 (−22%), nhưng Transformer tăng ngược lên 0.012956 (sàn lỗi!).",
      blerNote: "Lưu ý khoa học: Bảng BLER lịch sử của repo chỉ đo từ 7.0–10.0 dB (không có số BLER đo ở 14 dB — không tự suy diễn BLER từ MSE).",
      badgeLs: `LS MSE thật: ${(fxHigh?.raw_ls_mse ?? 0.004767).toFixed(6)}`,
      badgeCnn: `CNN MSE thật: ${(fxHigh?.cnn_mse ?? 0.003718).toFixed(6)}`,
    },
    edge: {
      short: "Vùng rìa · 8 dB (mid.npz)",
      label: "Rìa phủ sóng (Bài toán chính)",
      snrLabel: "8.0 dB",
      noiseAmp: 22,
      lsMse: fxMid?.raw_ls_mse ?? 0.019048,
      cnnMse: fxMid?.cnn_mse ?? 0.006202,
      trMse: fxMid?.transformer_mse ?? 0.012271,
      desc: "Vùng 'thác đổ' thực tế (8.0 dB): ONNX MSE giảm từ 0.019048 xuống 0.006202 (−67.4%); BLER lịch sử giảm từ 33.8% xuống 9.4%!",
      blerNote: `Đo thực tế BLER @ 8.0 dB: LS = ${((bler8?.baseline_ls ?? 0.338) * 100).toFixed(1)}% vs CNN = ${((bler8?.cnn ?? 0.094) * 100).toFixed(1)}%.`,
      badgeLs: `LS: ${((bler8?.baseline_ls ?? 0.338) * 100).toFixed(1)}% hỏng | MSE ${(fxMid?.raw_ls_mse ?? 0.019048).toFixed(4)}`,
      badgeCnn: `CNN: ${((bler8?.cnn ?? 0.094) * 100).toFixed(1)}% hỏng | MSE ${(fxMid?.cnn_mse ?? 0.006202).toFixed(4)}`,
    },
    poor: {
      short: "Cực yếu · −2 dB (low.npz)",
      label: "Hầm xe / Rất xa cột sóng",
      snrLabel: "−2.0 dB",
      noiseAmp: 38,
      lsMse: fxLow?.raw_ls_mse ?? 0.182447,
      cnnMse: fxLow?.cnn_mse ?? 0.042976,
      trMse: fxLow?.transformer_mse ?? 0.036470,
      desc: "Chạy ONNX thật trên low.npz (−2 dB): LS MSE = 0.182447 → CNN giảm 76.4% xuống 0.042976, Transformer đạt 0.036470.",
      blerNote: "Lưu ý khoa học: Bảng BLER lịch sử chỉ đo 7.0–10.0 dB (không đo BLER tại −2 dB). Ở −2 dB chỉ khẳng định kết quả giảm MSE kênh từ fixture thật.",
      badgeLs: `LS MSE thật: ${(fxLow?.raw_ls_mse ?? 0.182447).toFixed(6)}`,
      badgeCnn: `CNN MSE thật: ${(fxLow?.cnn_mse ?? 0.042976).toFixed(6)}`,
    },
  };

  const cfg = presets[preset];
  const cur = STORY_STEPS[step];

  const noiseScale = cfg.noiseAmp / 120;
  const lsCurve = TRUE_CURVE.map((v, i) => Math.max(0.05, Math.min(0.98, v + NOISE_PATTERN[i] * noiseScale)));
  const cnnCurve = TRUE_CURVE.map((v, i) => Math.max(0.08, Math.min(0.95, v + NOISE_PATTERN[i] * noiseScale * 0.24)));

  const truePts = buildPolyline(TRUE_CURVE, 562, 260, 212, 128);
  const lsPts = buildPolyline(lsCurve, 562, 260, 212, 128);
  const cnnPts = buildPolyline(cnnCurve, 562, 260, 212, 128);

  return (
    <div className="space-y-4">
      {/* 11-stage interactive packet roadmap */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#0f4c81] dark:text-sky-300">
            Hành trình đầy đủ 11 giai đoạn (Nhấp từng ô để xem vai trò &amp; code):
          </span>
          <span className="font-mono text-[11px] text-slate-500">Đang ở: {cur.journeyRange}</span>
        </div>
        <div className="grid gap-1.5 grid-cols-2 sm:grid-cols-4 lg:grid-cols-11 text-[11px]">
          {JOURNEY_11_STAGES.map((st, i) => {
            const isHighlighted =
              activeJourneyIdx === i ||
              (step === 0 && i <= 4) ||
              (step === 1 && (i === 5 || i === 6)) ||
              ((step === 2 || step === 3) && i === 7) ||
              (step === 4 && i >= 8);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveJourneyIdx(i === activeJourneyIdx ? null : i)}
                className={`rounded-lg border px-2 py-1.5 text-left transition ${
                  isHighlighted
                    ? "border-[#0f4c81] bg-[#0f4c81]/10 dark:border-sky-400 dark:bg-sky-500/20 text-[#0f4c81] dark:text-sky-200 font-bold"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
                }`}
              >
                <div className="text-[9px] font-mono opacity-75">{st.phase}</div>
                <div className="truncate">{st.label}</div>
              </button>
            );
          })}
        </div>
        {activeJourneyIdx !== null && (
          <div className="rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-900 px-3 py-2 text-xs flex flex-wrap justify-between gap-2">
            <span><strong>{JOURNEY_11_STAGES[activeJourneyIdx].label}:</strong> {JOURNEY_11_STAGES[activeJourneyIdx].desc}</span>
            <span className="font-mono text-[11px] text-slate-500">{JOURNEY_11_STAGES[activeJourneyIdx].code}</span>
          </div>
        )}
      </div>

      {/* Environment selector with REAL ONNX MSE figures */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-800 dark:text-slate-100">
            Chọn kịch bản SNR thực tế từ fixture Sionna (Số liệu từ ONNX thật):
          </span>
          <span className="font-mono text-[11px] text-[#0f4c81] dark:text-sky-300">
            SNR = {cfg.snrLabel} · Transformer MSE = {cfg.trMse.toFixed(6)}
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(presets) as SignalPreset[]).map((key) => {
            const p = presets[key];
            const active = preset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPreset(key)}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                  active
                    ? "border-[#0f4c81] bg-[#0f4c81] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950 font-semibold shadow-xs"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-400"
                }`}
              >
                <div className="font-bold">{p.short}</div>
                <div className={`text-[11px] mt-0.5 ${active ? "opacity-90" : "text-slate-500 dark:text-slate-400"}`}>
                  {p.label}
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{cfg.desc}</p>
        <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 rounded-lg px-2.5 py-1.5">{cfg.blerNote}</p>
      </div>

      {/* Step selector pills */}
      <div className="grid gap-1.5 sm:grid-cols-5">
        {STORY_STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep(s.id);
            }}
            className={`rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition ${
              step === s.id
                ? "border-[#0f4c81] bg-[#0f4c81] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950 font-bold"
                : step > s.id
                  ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-sky-400"
            }`}
          >
            {s.short}
          </button>
        ))}
      </div>

      {/* Main visual story SVG */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 sm:p-4 overflow-x-auto">
        <svg
          viewBox="0 0 860 275"
          className="w-full min-w-[680px] h-auto select-none"
          role="img"
          aria-label="Sơ đồ minh họa 5 bước đường đi của tin nhắn 5G"
        >
          <rect x="10" y="14" width="210" height="246" rx="14" className={step === 0 ? "fill-sky-50 stroke-[#0f4c81] dark:fill-sky-950/40 dark:stroke-sky-400" : "fill-slate-50/80 stroke-slate-200 dark:fill-slate-900/60 dark:stroke-slate-800"} strokeWidth={step === 0 ? 2.2 : 1.2} />
          <rect x="236" y="14" width="290" height="246" rx="14" className={step === 1 ? "fill-amber-50/80 stroke-amber-500 dark:fill-amber-950/30 dark:stroke-amber-400" : "fill-slate-50/80 stroke-slate-200 dark:fill-slate-900/60 dark:stroke-slate-800"} strokeWidth={step === 1 ? 2.2 : 1.2} />
          <rect x="542" y="14" width="308" height="246" rx="14" className={step >= 2 ? "fill-emerald-50/40 stroke-[#0f4c81] dark:fill-slate-900/90 dark:stroke-sky-400" : "fill-slate-50/80 stroke-slate-200 dark:fill-slate-900/60 dark:stroke-slate-800"} strokeWidth={step >= 2 ? 2.2 : 1.2} />

          <text x="26" y="38" className="fill-slate-800 dark:fill-slate-100 text-[12px] font-bold">① ĐIỆN THOẠI CỦA BẠN (PHÁT)</text>
          <text x="252" y="38" className="fill-slate-800 dark:fill-slate-100 text-[12px] font-bold">② THÀNH PHỐ (KÊNH H + NHIỄU W)</text>
          <text x="558" y="38" className="fill-slate-800 dark:fill-slate-100 text-[12px] font-bold">③ CỘT SÓNG 5G (THU &amp; GIẢI MÃ)</text>

          <rect x="28" y="58" width="58" height="106" rx="10" className="fill-slate-800 dark:fill-slate-700" />
          <rect x="33" y="68" width="48" height="80" rx="5" className="fill-sky-100 dark:fill-sky-950" />
          <text x="57" y="96" textAnchor="middle" className="fill-[#0f4c81] dark:fill-sky-300 text-[10px] font-bold">"Alo 5G"</text>
          <text x="57" y="114" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[9px] font-mono">01 10 11</text>
          <text x="57" y="128" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[9px] font-mono">00 11 01</text>
          <circle cx="57" cy="156" r="3" className="fill-slate-400" />

          <text x="102" y="70" className="fill-slate-600 dark:fill-slate-300 text-[10px] font-semibold">Lưới phát X:</text>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const isPilot = i === 1 || i === 4;
            return (
              <g key={i} transform={`translate(${102 + (i % 3) * 34}, ${78 + Math.floor(i / 3) * 34})`}>
                <rect width="28" height="26" rx="5" className={isPilot ? "fill-amber-300 stroke-amber-600 dark:fill-amber-500/80 dark:stroke-amber-300" : "fill-sky-200 stroke-sky-600 dark:fill-sky-900 dark:stroke-sky-400"} strokeWidth="1.2" />
                <text x="14" y="16" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[9px] font-mono font-bold">{isPilot ? "MẪU" : `D${i + 1}`}</text>
              </g>
            );
          })}
          <rect x="26" y="182" width="178" height="62" rx="8" className="fill-white/90 dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700" />
          <text x="36" y="200" className="fill-amber-700 dark:fill-amber-300 text-[10px] font-bold">■ Ô vàng = Hoa tiêu DM-RS</text>
          <text x="36" y="216" className="fill-slate-600 dark:fill-slate-300 text-[9.5px]">Cả điện thoại &amp; trạm đều biết</text>
          <text x="36" y="231" className="fill-slate-600 dark:fill-slate-300 text-[9.5px]">→ đo độ méo sóng Y/X.</text>

          <rect x="315" y="128" width="38" height="72" rx="3" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="362" y="102" width="44" height="98" rx="3" className="fill-slate-400/80 dark:fill-slate-600" />
          <rect x="415" y="138" width="36" height="62" rx="3" className="fill-slate-300 dark:fill-slate-700" />
          <text x="382" y="216" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Đa đường 3GPP CDL-C (H)</text>

          <path d="M 218 112 Q 300 72 375 96 T 540 116" fill="none" className={step >= 1 ? "stroke-[#0f4c81] dark:stroke-sky-400" : "stroke-slate-300 dark:stroke-slate-700"} strokeWidth="2.5" strokeDasharray={step >= 1 ? "none" : "5 5"} />
          <path d="M 218 122 L 334 128 L 430 138 L 540 124" fill="none" className={step >= 1 ? "stroke-amber-500" : "stroke-slate-300 dark:stroke-slate-700"} strokeWidth="1.8" strokeDasharray="4 4" />
          <path d="M 218 102 Q 345 48 540 108" fill="none" className={step >= 1 ? "stroke-sky-400" : "stroke-slate-300 dark:stroke-slate-700"} strokeWidth="1.6" strokeDasharray="3 3" />

          {step >= 1 &&
            Array.from({ length: preset === "good" ? 5 : preset === "edge" ? 14 : 24 }).map((_, i) => {
              const cx = 258 + ((i * 53) % 246);
              const cy = 58 + ((i * 37) % 125);
              return <circle key={i} cx={cx} cy={cy} r={preset === "poor" ? 3.2 : 2.3} className="fill-rose-500/70 dark:fill-rose-400/75" />;
            })}

          <rect x="252" y="226" width="258" height="24" rx="6" className="fill-white/90 dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700" />
          <text x="381" y="242" textAnchor="middle" className="fill-rose-700 dark:fill-rose-300 text-[10px] font-semibold">Chấm đỏ = Nhiễu AWGN ({cfg.snrLabel})</text>

          <rect x="556" y="54" width="278" height="168" rx="10" className="fill-white dark:fill-slate-950 stroke-slate-200 dark:stroke-slate-700" />
          <text x="566" y="72" className="fill-slate-600 dark:fill-slate-300 text-[10px] font-bold">
            {step <= 1 ? "Sơ đồ minh họa đáp ứng kênh..." : step === 2 ? "Cách cũ (LS): dính gai nhiễu" : step === 3 ? "AI CNN (+Δh): làm sạch gai nhiễu" : `Số liệu thật tại ${cfg.snrLabel}`}
          </text>

          {[95, 132, 169, 206].map((y) => (
            <line key={y} x1="562" y1={y} x2="824" y2={y} className="stroke-slate-100 dark:stroke-slate-800" strokeWidth="1" />
          ))}
          <polyline points={truePts} fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="2.2" strokeDasharray="5 3" />
          {step >= 2 && <polyline points={lsPts} fill="none" className="stroke-rose-500" strokeWidth={step === 2 ? "2.6" : "1.5"} opacity={step === 2 ? 1 : 0.45} />}
          {step >= 3 && <polyline points={cnnPts} fill="none" className="stroke-emerald-500" strokeWidth="2.8" />}

          <g transform="translate(564, 228)">
            <line x1="0" y1="8" x2="16" y2="8" className="stroke-slate-400" strokeWidth="2" strokeDasharray="4 2" />
            <text x="20" y="11" className="fill-slate-600 dark:fill-slate-300 text-[9.5px]">Sóng thật</text>
            <line x1="84" y1="8" x2="100" y2="8" className="stroke-rose-500" strokeWidth="2.2" />
            <text x="104" y="11" className="fill-rose-600 dark:fill-rose-400 text-[9.5px] font-semibold">Cách cũ (LS)</text>
            <line x1="184" y1="8" x2="200" y2="8" className="stroke-emerald-500" strokeWidth="2.5" />
            <text x="204" y="11" className="fill-emerald-700 dark:fill-emerald-400 text-[9.5px] font-bold">AI CNN</text>
          </g>

          {step === 4 && (
            <g>
              <rect x="570" y="88" width="250" height="48" rx="8" className="fill-rose-50/95 stroke-rose-300 dark:fill-rose-950/90 dark:stroke-rose-700" />
              <text x="582" y="116" className="fill-rose-800 dark:fill-rose-200 text-[10.5px] font-bold">{cfg.badgeLs}</text>

              <rect x="570" y="148" width="250" height="48" rx="8" className="fill-emerald-50/95 stroke-emerald-400 dark:fill-emerald-950/90 dark:stroke-emerald-700" />
              <text x="582" y="176" className="fill-emerald-800 dark:fill-emerald-200 text-[10.5px] font-bold">{cfg.badgeCnn}</text>
            </g>
          )}
        </svg>
      </div>

      <div className="rounded-xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/40 dark:bg-sky-950/20 p-4 space-y-3">
        <div className="text-sm font-bold text-[#0f4c81] dark:text-sky-300">{cur.title}</div>
        <div className="grid gap-3 md:grid-cols-3 text-xs leading-relaxed">
          <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1">
            <div className="font-bold text-slate-900 dark:text-slate-100">Chuyện gì đang xảy ra?</div>
            <p className="text-slate-700 dark:text-slate-300">{cur.plain}</p>
          </div>
          <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 p-3 space-y-1">
            <div className="font-bold text-emerald-800 dark:text-emerald-300">Tại sao bước này quan trọng?</div>
            <p className="text-slate-700 dark:text-slate-300">{cur.why}</p>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1">
            <div className="font-bold text-[#0f4c81] dark:text-sky-300">Code tương ứng trong Repo</div>
            <p className="text-slate-700 dark:text-slate-300 font-mono text-[11px]">{cur.repoBridge}</p>
          </div>
        </div>
      </div>

      <PlaybackControls
        step={step}
        total={STORY_STEPS.length}
        playing={playing}
        speedMs={speedMs}
        stepLabel={cur.short}
        onStep={(next) => {
          setPlaying(false);
          setStep(Math.max(0, Math.min(STORY_STEPS.length - 1, next)));
        }}
        onTogglePlay={() => {
          if (!playing && step >= STORY_STEPS.length - 1) setStep(0);
          setPlaying((v) => !v);
        }}
        onSpeedChange={setSpeedMs}
      />
    </div>
  );
}
