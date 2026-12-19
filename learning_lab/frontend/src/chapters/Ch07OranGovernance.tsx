import { useEffect, useState } from "react";
import { postLiveEstimate, postOranRic } from "../api";
import type { LabBundle, LiveEstimateResponse, OranRicResponse } from "../types";
import { ChapterHeader, ChapterSummaryCard, CodeAccordion, KpiTile, SectionCard } from "../components/SharedUI";
import { PlaybackControls } from "../components/PlaybackControls";
import { LessonFlow5G } from "../components/LessonFlow5G";

export function Ch07OranGovernance({ bundle }: { bundle: LabBundle }) {
  const [threshold, setThreshold] = useState(0.15);
  const [ric, setRic] = useState<OranRicResponse | null>(null);
  const [ricStep, setRicStep] = useState(1);
  const [ricPlaying, setRicPlaying] = useState(false);
  const [ricSpeed, setRicSpeed] = useState(1300);

  // Live POST /v1/estimate tester state
  const [apiBucket, setApiBucket] = useState<"low" | "mid" | "high">("mid");
  const [apiModel, setApiModel] = useState<"cnn" | "transformer">("cnn");
  const [mode, setMode] = useState<LiveEstimateResponse["execution_mode"]>("internal_onnx");
  const [error, setError] = useState(false);
  const [apiSample, setApiSample] = useState(0);
  const [apiRes, setApiRes] = useState<LiveEstimateResponse | null>(null);

  useEffect(() => {
    let active = true;
    postOranRic(threshold)
      .then((r) => { if (active) setRic(r); })
      .catch(() => {});
    return () => { active = false; };
  }, [threshold]);

  useEffect(() => {
    let active = true;
    setError(false);
    setApiRes(null);
    postLiveEstimate({ execution_mode: mode, bucket: apiBucket, sample_idx: apiSample, model_name: apiModel })
      .then((r) => { if (active) setApiRes(r); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [mode, apiBucket, apiSample, apiModel]);

  const activeEv = ric?.events[ricStep] ?? ric?.events[0];

  return (
    <div className="space-y-7">
      <ChapterHeader
        objective="Trải nghiệm gọi trực tiếp giao diện REST API /v1/estimate trên ONNX thật, chạy từng bước gói tin JSON giữa E2 Node và RIC trong oran-stub, phát hiện bẫy ngưỡng BLER tuyệt đối và nắm 5 giới hạn trung thực của repo."
        dataSourceNote="Gọi trực tiếp ONNX Runtime và mô phỏng đúng luật BLER_ROLLBACK_THRESHOLD trong oran-stub/ric_server.py."
        source="EDUCATIONAL_SIMULATION"
        firstSectionId="ch07-api"
      />

      <SectionCard
        id="ch07-api"
        title="01 · So sánh ONNX nội bộ và POST /v1/estimate qua ASGI"
        subtitle="Xem đúng cấu trúc JSON đầu vào [1, 2, 14, 48] float32 và phản hồi thực tế từ ONNX Runtime"
        source="REAL_ONNX_INFERENCE"
      >
        <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 text-xs mb-4">
          <label className="block">
            <span className="font-semibold">Model ONNX</span>
            <select value={apiModel} onChange={(e) => setApiModel(e.target.value as "cnn" | "transformer")} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5">
              <option value="cnn">cnn (115.23 KiB)</option>
              <option value="transformer">transformer (117.07 KiB)</option>
            </select>
          </label>
          <label className="block">
            <span className="font-semibold">Fixture đầu vào</span>
            <select value={apiBucket} onChange={(e) => setApiBucket(e.target.value as "low" | "mid" | "high")} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5">
              <option value="low">low (-2 dB)</option>
              <option value="mid">mid (8 dB)</option>
              <option value="high">high (14 dB)</option>
            </select>
          </label>
          <label className="block">
            <span className="font-semibold">Mẫu #{apiSample}</span>
            <input type="range" min={0} max={7} value={apiSample} onChange={(e) => setApiSample(Number(e.target.value))} className="w-full mt-2.5" />
          </label>
        </div>

        <label className="block text-sm mb-3">Đường chạy
          <select className="ml-2 border rounded p-1 dark:bg-slate-900" value={mode} onChange={e => setMode(e.target.value as LiveEstimateResponse["execution_mode"])}>
            <option value="internal_onnx">ONNX nội bộ</option>
            <option value="service_http_asgi">HTTP qua ASGI TestClient</option>
          </select>
        </label>
        {error && <p role="alert">Không chạy được model. Kiểm tra trạng thái API và thử lại.</p>}
        {apiRes && <p className="text-xs mb-3">{mode === "internal_onnx" ? "Chỉ đo thời gian chạy ONNX." :
          `HTTP ${apiRes.http_status} · ${apiRes.http_roundtrip_ms} ms qua ASGI trong cùng tiến trình, chưa gồm truyền qua mạng.`}</p>}
        {apiRes && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiTile label="ONNX Latency (Batch=1)" value={`${apiRes.response_preview.latency_ms} ms`} tone="accent" />
              <KpiTile label="MSE Trước (h_LS)" value={apiRes.response_preview.mse_before.toFixed(6)} tone="bad" />
              <KpiTile label="MSE Sau (h_LS + Δh)" value={apiRes.response_preview.mse_after.toFixed(6)} tone={apiRes.response_preview.mse_after < apiRes.response_preview.mse_before ? "good" : "warn"} />
              <KpiTile label="Độ lớn phần bù ||Δh||₂" value={apiRes.response_preview.delta_l2_norm.toFixed(4)} />
            </div>

            <div className="grid gap-4 lg:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="bg-slate-100 dark:bg-slate-900 px-3 py-1.5 font-mono font-semibold text-slate-700 dark:text-slate-200">
                  Đầu vào tóm tắt · {mode === "internal_onnx" ? "inference.run" : apiRes.endpoint}
                </div>
                <pre className="p-3 bg-slate-950 text-sky-300 font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(apiRes.request_preview, null, 2)}
                </pre>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="bg-slate-100 dark:bg-slate-900 px-3 py-1.5 font-mono font-semibold text-slate-700 dark:text-slate-200">
                  Kết quả tóm tắt
                </div>
                <pre className="p-3 bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(apiRes.response_preview, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </SectionCard>

      <SectionCard
        id="ch07-oran"
        title="02 · Mô phỏng Từng Gói Tin O-RAN E2 Node ↔ RIC Control Loop"
        subtitle="Bấm Tự chạy (Play) để xem từng gói JSON REPORT → CONTROL đi qua 7 điểm SNR và phát hiện bẫy rollback ở ngưỡng tuyệt đối"
        source="EDUCATIONAL_SIMULATION"
      >
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 text-xs mb-4">
          <label className="block max-w-md">
            <span className="font-mono font-semibold">BLER_ROLLBACK_THRESHOLD = {threshold.toFixed(2)} (mặc định 0.15 trong ric_server.py)</span>
            <input type="range" min={0.05} max={0.5} step={0.01} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
        </div>

        {ric && activeEv && (
          <div className="space-y-4">
            <PlaybackControls
              step={ricStep}
              total={ric.events.length}
              playing={ricPlaying}
              speedMs={ricSpeed}
              onStep={setRicStep}
              onTogglePlay={() => setRicPlaying((p) => !p)}
              onSpeedChange={setRicSpeed}
              stepLabel={`SNR = ${activeEv.snr_db.toFixed(1)} dB`}
            />

            <div className="grid gap-4 lg:grid-cols-2 text-xs">
              <div className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/40 dark:bg-sky-950/20 p-3.5 space-y-2">
                <div className="font-bold text-[#0f4c81] dark:text-sky-300">1. E2 Node (Trạm phát cell-1) gửi REPORT → RIC</div>
                <pre className="rounded-lg bg-slate-950 text-sky-300 p-2.5 font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(activeEv.report_json, null, 2)}
                </pre>
              </div>
              <div className={`rounded-xl border p-3.5 space-y-2 ${activeEv.action === "switch_estimator" ? "border-amber-300 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/25" : "border-emerald-300 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/25"}`}>
                <div className="font-bold text-slate-900 dark:text-slate-100">2. Near-RT RIC phản hồi CONTROL → E2 Node</div>
                <pre className="rounded-lg bg-slate-950 text-amber-300 p-2.5 font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(activeEv.control_json, null, 2)}
                </pre>
                <p className="font-medium text-slate-700 dark:text-slate-200">{activeEv.reason}</p>
              </div>
            </div>

            <div className="grid gap-2 text-xs sm:grid-cols-2">
              {Object.entries(activeEv.policy_comparison).map(([policy, target]) =>
                <div key={policy} className="rounded-lg border p-3">{({
                  repo_absolute: "Ngưỡng tuyệt đối", proposed_relative: "So sánh với LS",
                  proposed_hysteresis: "Hai ngưỡng chuyển đổi", proposed_sliding_win3: "Trung bình 3 điểm",
                  proposed_cooldown: "Chờ 2 lượt",
                } as Record<string, string>)[policy]} · <strong>{target}</strong></div>)}
            </div>
            <p className="text-xs">{ric.policy_note}</p>
            {activeEv.ironic_rollback && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200">
                <strong>Phát hiện phản biện cực hay (docs/repo-analysis.vi.md:L69):</strong> Tại <strong>SNR = {activeEv.snr_db.toFixed(1)} dB</strong>, luật ngưỡng tuyệt đối ép đổi từ CNN (BLER <code>{activeEv.bler_measured.toFixed(3)}</code>) về <code>classical_ls</code>, trong khi chính <code>classical_ls</code> lại có BLER tệ hơn nhiều (<code>{activeEv.baseline_ls_bler.toFixed(3)}</code>)! Trong sản phẩm thực tế, RIC phải kiểm tra điều kiện tương đối <em>(SNR + shadow comparison)</em> chứ không chỉ nhìn BLER tuyệt đối.
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <table className="w-full divide-y divide-slate-200 dark:divide-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th className="px-3 py-2 text-right">SNR (dB)</th>
                    <th className="px-3 py-2 text-right">CNN BLER</th>
                    <th className="px-3 py-2 text-right">LS BLER</th>
                    <th className="px-3 py-2 text-left">Lệnh RIC</th>
                    <th className="px-3 py-2 text-left">Estimator đích</th>
                    <th className="px-3 py-2 text-left">Nhận xét thực tế</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono">
                  {ric.events.map((ev, idx) => (
                    <tr
                      key={ev.snr_db}
                      onClick={() => { setRicPlaying(false); setRicStep(idx); }}
                      className={`cursor-pointer ${
                        idx === ricStep
                          ? "ring-2 ring-inset ring-[#0f4c81] dark:ring-sky-400 bg-sky-50/70 dark:bg-sky-950/40"
                          : ev.action === "switch_estimator"
                          ? "bg-amber-50/40 dark:bg-amber-950/15"
                          : "bg-emerald-50/25 dark:bg-emerald-950/10"
                      }`}
                    >
                      <td className="px-3 py-2 text-right">{ev.snr_db.toFixed(1)}</td>
                      <td className="px-3 py-2 text-right font-bold">{ev.bler_measured.toFixed(3)}</td>
                      <td className="px-3 py-2 text-right">{ev.baseline_ls_bler.toFixed(3)}</td>
                      <td className="px-3 py-2 font-sans font-semibold">{ev.action}</td>
                      <td className="px-3 py-2 font-bold">{ev.target}</td>
                      <td className="px-3 py-2 font-sans">{ev.ironic_rollback ? "⚠ LS còn lỗi cao hơn CNN!" : ev.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-4 space-y-3">
          <CodeAccordion path="oran-stub/ric_server.py" start={1} end={39} />
          <CodeAccordion path="service/app.py" start={50} end={123} />
        </div>
      </SectionCard>

      <SectionCard
        id="ch07-limits"
        title="03 · 5 Giới hạn Trung thực & Chuẩn hóa Kiểm toán"
        subtitle="Nói thẳng điều repo làm được và chưa làm được thay vì thổi phồng kết quả"
        source="HISTORICAL_BENCHMARK"
      >
        <div className="space-y-3 text-xs">
          {bundle.honest_limitations.map((item) => (
            <div key={item.area} className="rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/35 dark:bg-rose-950/15 p-3.5 space-y-1">
              <div className="font-bold text-rose-900 dark:text-rose-300">{item.area}</div>
              <p className="text-slate-700 dark:text-slate-200"><strong>Thực tế:</strong> {item.reality}</p>
              <p className="text-slate-600 dark:text-slate-300"><strong>Hệ quả:</strong> {item.impact}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard id="ch07-pedagogy" title="04 · Giải thích Chuyên sâu & Tự kiểm tra Chương 07" source="ILLUSTRATIVE_EXAMPLE">
        <LessonFlow5G
          spec={{
            intuition:
              "Một mô hình AI chỉ chạy trong notebook chưa phải là sản phẩm. Kỹ sư ML phải đóng gói model thành dịch vụ nhẹ không phụ thuộc thư viện huấn luyện nặng (Docker chỉ cài onnxruntime), gắn giám sát (Prometheus `/metrics`, `/models` SHA-256) và thiết kế mạch ngắt an toàn (circuit breaker / fallback).",
            analogy:
              "Giống hệ thống lái tự động trên ô tô: ngoài bộ não AI lái xe (ONNX model), xe bắt buộc có đồng hồ đo tốc độ/lỗi (Prometheus `/metrics`) và cầu dao giao lại tay lái cho cơ chế cổ điển khi điều kiện thời tiết vượt ngưỡng an toàn (RIC rollback).",
            formulaLatex: String.raw`\text{Action} = \begin{cases} \texttt{switch\_estimator} \to \texttt{classical\_ls}, & \text{nếu } \mathrm{BLER}_{\mathrm{CNN}} > 0.15 \\ \texttt{keep} \to \texttt{cnn}, & \text{ngược lại} \end{cases}`,
            symbols: [
              { sym: String.raw`\texttt{/v1/estimate}`, desc: "Endpoint nhận tensor JSON [B, 2, 14, 48] float32, kiểm tra shape chặt và trả lưới h_LS + Δh." },
              { sym: String.raw`\texttt{/metrics}`, desc: "Xuất counter tổng số request và histogram độ trễ inference theo chuẩn Prometheus." },
              { sym: String.raw`\texttt{E2 / RIC}`, desc: "Giao diện báo cáo (REPORT) và điều khiển (CONTROL) giữa trạm gốc và bộ điều khiển thông minh O-RAN." },
            ],
            manualSteps: [
              "Client gửi POST /v1/estimate với model='cnn' và grid shape [1, 2, 14, 48].",
              "service/app.py kiểm tra ndim == 4 và shape[1:] == (2, 14, 48); nếu sai trả ngay 400 Bad Request.",
              "inference.run() chạy onnxruntime CPUExecutionProvider ra delta rồi cộng refined = grid + delta.",
              "Ghi log structured + cập nhật Prometheus Counter & Histogram độ trễ (ms).",
            ],
            repoEvidence:
              "Tách biệt hoàn toàn service/requirements.txt (chỉ 6 gói runtime) khỏi requirements.txt nghiên cứu (PyTorch + Sionna), kèm bộ kiểm thử service/tests/test_service.py.",
            pitfalls: [
              "Lỗi thiết kế tinh tế trong service/app.py:L51: /health vẫn trả {'status': 'ok'} ngay cả khi không nạp được file .onnx nào (nên trả 503 khi models_loaded rỗng).",
              "Luật BLER tuyệt đối (> 0.15) trong oran-stub có thể rollback về classical_ls tại 7.0–7.5 dB dù ở đó classical_ls còn tệ hơn CNN.",
            ],
            quiz: {
              question: "Điểm hạn chế thực tế nào của luật rollback `BLER > 0.15` trong oran-stub/ric_server.py được phát hiện khi đối chiếu với bảng BLER thật?",
              options: [
                "Nó không hỗ trợ định dạng JSON",
                "Tại SNR 7.0–7.5 dB, luật ngưỡng tuyệt đối yêu cầu đổi sang classical_ls dù classical_ls có BLER tệ hơn cả CNN (0.865 vs 0.418)",
                "Nó luôn giữ nguyên Transformer",
                "Nó yêu cầu GPU để chạy TCP socket",
              ],
              correctIndex: 1,
              explanation: "Tại 7.5 dB, CNN có BLER = 0.418 > 0.15 nên RIC yêu cầu đổi về classical_ls, nhưng classical_ls ở 7.5 dB có BLER tới 0.865 — kém hơn CNN rất nhiều.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Dịch vụ REST API tách rời hoàn toàn PyTorch/Sionna: Docker chỉ cần onnxruntime + FastAPI + Prometheus metrics (/health, /models, /metrics, /v1/estimate).",
          "Mô phỏng O-RAN E2/RIC minh họa tư duy fallback an toàn, đồng thời chỉ rõ bẫy dùng ngưỡng BLER tuyệt đối tại 7.0–7.5 dB.",
          "Luôn công bố trung thực 5 giới hạn: mô phỏng Sionna, lệch nội suy lin vs nn, CPU chưa kịp 1 ms slot, sàn lỗi SNR cao và oran-stub chưa phải E2AP ASN.1 chuẩn.",
        ]}
        teachBack="Đưa AI vào mạng viễn thông không thể phó mặc cho hộp đen. Dự án đóng gói model thành service ONNX tách khỏi PyTorch có kiểm tra shape, xuất metric Prometheus và minh họa cơ chế RIC kiểm soát vòng kín. Quan trọng nhất là sự trung thực kỹ thuật: nói rõ đây là mô phỏng Sionna, p99 CPU chưa đạt 1 ms và luật rollback tuyệt đối cần cải tiến thành so sánh tương đối."
        codeRefs={[
          { path: "service/app.py:L73-L120", role: "FastAPI inference service + validation + Prometheus metrics" },
          { path: "oran-stub/ric_server.py:L8-L27", role: "Luật rollback BLER_ROLLBACK_THRESHOLD = 0.15" },
          { path: "docs/repo-analysis.vi.md:L67-L83", role: "Kiểm chứng trung thực và lộ trình nghiên cứu tiếp theo" },
        ]}
        nextStep="Chương 08: Kiểm tra cuối khóa 4 chặng có lưu điểm (Tính tay, Find the Mistake, Kịch bản Teach-Back 6 phần & 8 Câu hỏi Phỏng vấn)."
      />
    </div>
  );
}
