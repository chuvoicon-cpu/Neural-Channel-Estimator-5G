import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useEffect, useState } from "react";
import { postOfdm } from "../api";
import type { OfdmVisResponse } from "../types";
import { ChapterHeader, ChapterSummaryCard, CodeAccordion, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { PlotlyChart } from "../components/PlotlyChart";
import { LessonFlow5G } from "../components/LessonFlow5G";

export function Ch02OfdmGrid({ dark }: { dark: boolean }) {
  const [bucket, setBucket] = useState<"low" | "mid" | "high">("mid");
  const [sampleIdx, setSampleIdx] = useState(0);
  const [symbolIdx, setSymbolIdx] = useState(2);
  const [viewMode, setViewMode] = useState<"h_perfect" | "h_ls" | "h_cnn" | "h_transformer" | "delta_cnn" | "err_ls" | "err_cnn">("h_ls");
  const [selectedRe, setSelectedRe] = useState<{ s: number; f: number }>({ s: 2, f: 12 });
  const [data, setData] = useState<OfdmVisResponse | null>(null);

  // Interactive ebno_to_no calculator state
  const [calcSnr, setCalcSnr] = useState(8);
  const [bitsPerSym, setBitsPerSym] = useState(2); // QPSK = 2
  const [codeRate, setCodeRate] = useState(0.5);

  useEffect(() => {
    let active = true;
    postOfdm({ bucket, sample_idx: sampleIdx, symbol_idx: symbolIdx, subcarrier_idx: 12 })
      .then((res) => { if (active) setData(res); })
      .catch(() => {});
    return () => { active = false; };
  }, [bucket, sampleIdx, symbolIdx]);

  const ebnoLinear = 10 ** (calcSnr / 10);
  const calcNo = 1 / (ebnoLinear * bitsPerSym * codeRate);
  const sigmaPerAxis = Math.sqrt(calcNo / 2);

  const titles: Record<typeof viewMode, string> = {
    h_perfect: "Kênh thật |h_perfect| (Mục tiêu chuẩn từ Sionna)",
    h_ls: "Ước lượng thô |h_LS| (Còn nhiễu trắng & sai số nội suy)",
    h_cnn: "Sau khi CNN hiệu chỉnh |h_LS + Δh| (Mượt & bám sát kênh thật)",
    h_transformer: "Sau khi Transformer hiệu chỉnh |h_LS + Δh|",
    delta_cnn: "Phần hiệu chỉnh CNN học được |Δh_CNN|",
    err_ls: "Bản đồ sai số bình phương LS: |h_LS − h_perfect|²",
    err_cnn: "Bản đồ sai số bình phương sau CNN: |h_CNN − h_perfect|²",
  };

  return (
    <div className="space-y-7">
      <ChapterHeader
        objective="Hiểu lưới tài nguyên 5G NR OFDM (14 symbols thời gian × 48 sóng mang tần số), mặt phẳng số phức h = h_Re + j·h_Im, công thức đổi SNR sang phương sai nhiễu No và quan sát trực tiếp trên 3 fixture thật (-2 dB, 8 dB, 14 dB)."
        dataSourceNote="Chạy trực tiếp 2 model ONNX thật trên các file fixture service/fixtures/{low,mid,high}.npz sinh từ Sionna."
        source="SIONNA_FIXTURE"
        firstSectionId="ch02-formula"
      />

      <SectionCard
        id="ch02-formula"
        title="01 · Công thức Vật lý & Máy tính Tương tác ebno_to_no()"
        subtitle="Hiểu công thức số phức và thử đổi SNR, kiểu điều chế (QPSK / 16-QAM / 64-QAM) để xem công suất nhiễu No thay đổi ra sao"
        source="THEORETICAL_CALCULATION"
      >
        <div className="grid gap-4 lg:grid-cols-2 text-sm">
          <div className="space-y-3">
            <KaTeXFormula
              block
              label="Bước A · Phương trình kênh OFDM trên ô (s, f)"
              latex={String.raw`\begin{aligned}
                Y[s, f] &= H[s, f] \cdot X[s, f] + W[s, f] \\
                H[s, f] &= h_{\mathrm{Re}} + j\,h_{\mathrm{Im}} \\
                |H| &= \sqrt{h_{\mathrm{Re}}^2 + h_{\mathrm{Im}}^2}, \qquad \angle H = \operatorname{atan2}(h_{\mathrm{Im}}, h_{\mathrm{Re}})
              \end{aligned}`}
              caption="Mạng neural tiêu chuẩn xử lý số thực nên _to_grid() tách phần thực và phần ảo thành 2 mặt phẳng: [Batch, 2, 14, 48]."
            />
          </div>
          <div className="space-y-3">
            <KaTeXFormula
              block
              variant="highlight"
              label="Bước B · Hàm ebno_to_no() (src/baseline.py:L43–L45)"
              latex={String.raw`\begin{aligned}
                N_0 &= \frac{1}{10^{${calcSnr}/10} \cdot ${bitsPerSym} \cdot ${codeRate}} = \mathbf{${calcNo.toFixed(4)}} \\
                \sigma_{\mathrm{Re/Im}} &= \sqrt{\frac{N_0}{2}} = \mathbf{${sigmaPerAxis.toFixed(4)}}
              \end{aligned}`}
            />
            <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 text-xs">
              <label className="block">
                <span className="font-mono font-semibold">SNR: {calcSnr} dB</span>
                <input type="range" min={-4} max={18} step={1} value={calcSnr} onChange={(e) => setCalcSnr(Number(e.target.value))} className="w-full mt-1.5" />
              </label>
              <label className="block">
                <span className="font-semibold">Điều chế (m)</span>
                <select value={bitsPerSym} onChange={(e) => setBitsPerSym(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1">
                  <option value={2}>QPSK (2 bit — Repo)</option>
                  <option value={4}>16-QAM (4 bit)</option>
                  <option value={6}>64-QAM (6 bit)</option>
                </select>
              </label>
              <label className="block">
                <span>Code rate (R)</span>
                <select value={codeRate} onChange={(e) => setCodeRate(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1">
                  <option value={0.5}>0.5 (Repo mặc định)</option>
                  <option value={0.33}>0.33 (Bảo vệ mạnh)</option>
                  <option value={0.75}>0.75 (Tốc độ cao)</option>
                </select>
              </label>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        id="ch02-grid"
        title="02 · Khám phá Lưới Tài nguyên 5G NR (14 × 48) & Mặt phẳng Số phức Re/Im trên ONNX Thật"
        subtitle="Chọn mức SNR (-2 / 8 / 14 dB), mẫu dữ liệu (0–7) và lớp bản đồ muốn so sánh"
        source="REAL_ONNX_INFERENCE"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 text-xs mb-4">
          <label className="block">
            <span className="font-semibold">Mức SNR (Fixture)</span>
            <select
              value={bucket}
              onChange={(e) => setBucket(e.target.value as "low" | "mid" | "high")}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
            >
              <option value="low">Low (-2 dB · Rất nhiễu)</option>
              <option value="mid">Mid (8 dB · Vùng biên waterfall)</option>
              <option value="high">High (14 dB · Kênh sạch)</option>
            </select>
          </label>
          <label className="block">
            <span className="font-semibold">Mẫu thử (Sample #{sampleIdx})</span>
            <input type="range" min={0} max={7} value={sampleIdx} onChange={(e) => setSampleIdx(Number(e.target.value))} className="w-full mt-2.5" />
          </label>
          <label className="block">
            <span className="font-semibold">Cắt lát OFDM Symbol #{symbolIdx}</span>
            <input type="range" min={0} max={13} value={symbolIdx} onChange={(e) => setSymbolIdx(Number(e.target.value))} className="w-full mt-2.5" />
          </label>
          <label className="block">
            <span className="font-semibold">Bản đồ hiển thị</span>
            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value as typeof viewMode)}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
            >
              <option value="h_ls">1. h_LS (Đầu vào thô)</option>
              <option value="h_cnn">2. h_CNN (Sau hiệu chỉnh CNN)</option>
              <option value="h_transformer">3. h_Transformer (Sau Transformer)</option>
              <option value="h_perfect">4. h_perfect (Kênh thật)</option>
              <option value="delta_cnn">5. Phần bù |Δh_CNN|</option>
              <option value="err_ls">6. Sai số thô |h_LS − h|²</option>
              <option value="err_cnn">7. Sai số sau CNN |h_CNN − h|²</option>
            </select>
          </label>
        </div>

        {data && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiTile label="Raw LS MSE" value={data.metrics.ls_mse.toFixed(6)} tone="bad" />
              <KpiTile label="CNN MSE (ONNX)" value={data.metrics.cnn_mse.toFixed(6)} hint={`Giảm ${data.metrics.cnn_gain_pct}% · ${data.metrics.cnn_latency_ms} ms`} tone="good" />
              <KpiTile label="Transformer MSE (ONNX)" value={data.metrics.transformer_mse.toFixed(6)} hint={`Giảm ${data.metrics.transformer_gain_pct}% · ${data.metrics.transformer_latency_ms} ms`} tone="accent" />
              <KpiTile label="SNR hiện tại" value={`${data.snr_db} dB`} hint={`Lưới 14×48 · Mẫu ${data.sample_idx + 1}/8`} />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <PlotlyChart
                dark={dark}
                height={330}
                data={[{ type: "heatmap", z: data.heatmaps_mag[viewMode], colorscale: viewMode.startsWith("err") ? "Reds" : "Viridis" }]}
                layout={{
                  title: titles[viewMode],
                  xaxis: { title: "Subcarrier (Tần số 0 → 47)" },
                  yaxis: { title: "OFDM Symbol (Thời gian 0 → 13)" },
                }}
                guide={{
                  howToRead: "Trục ngang là 48 sóng mang tần số (subcarriers); trục dọc là 14 ký tự OFDM theo thời gian trong 1 slot. Màu sắc biểu diễn biên độ kênh |h| (hoặc bình phương sai số ở chế độ Sai số).",
                  whatToLookFor: "Chuyển qua lại giữa 'h_LS' và 'h_CNN' (đặc biệt ở -2 dB hoặc 8 dB): lưới h_LS bị hạt nhiễu lấm tấm, còn h_CNN mượt hẳn và khớp cấu trúc vân sóng của h_perfect.",
                  takeaway: "Kênh vô tuyến 5G thay đổi liên tục mượt mà theo cả thời gian và tần số — chính tính chất tương quan 2D này giúp CNN khử nhiễu hiệu quả.",
                }}
              />

              <PlotlyChart
                dark={dark}
                height={330}
                data={[
                  { type: "scatter", mode: "lines", name: "h_perfect (Real)", x: data.subcarrier_slice.subcarriers, y: data.subcarrier_slice.perfect_real, line: { color: "#10b981", width: 3 } },
                  { type: "scatter", mode: "lines", name: "h_LS (Nhiễu)", x: data.subcarrier_slice.subcarriers, y: data.subcarrier_slice.ls_real, line: { color: "#ef4444", width: 1.5, dash: "dot" } },
                  { type: "scatter", mode: "lines", name: "h_CNN", x: data.subcarrier_slice.subcarriers, y: data.subcarrier_slice.cnn_real, line: { color: "#2563eb", width: 2.5 } },
                  { type: "scatter", mode: "lines", name: "h_Transformer", x: data.subcarrier_slice.subcarriers, y: data.subcarrier_slice.transformer_real, line: { color: "#f59e0b", width: 2, dash: "dash" } },
                ]}
                layout={{
                  title: `Lát cắt Phần thực h_Re dọc 48 Subcarriers (Symbol #${symbolIdx})`,
                  xaxis: { title: "Subcarrier (0 → 47)" },
                  yaxis: { title: "Biên độ h_Re" },
                }}
                guide={{
                  howToRead: "Đồ thị cắt ngang 1 hàng (Symbol) trên lưới 2D. Đường xanh lá là kênh thật, đứt đỏ là LS nhiễu răng cưa, xanh dương là CNN và đứt cam là Transformer.",
                  whatToLookFor: "Thử chuyển mức SNR từ -2 dB → 8 dB → 14 dB: tại 8 dB CNN bám sát kênh thật nhất; tại 14 dB chú ý đường đứt cam (Transformer) bị lệch khỏi đường xanh lá nhiều hơn cả LS thô.",
                  takeaway: "Đồ thị lát cắt 1D cho thấy tận mắt vì sao MSE và BLER của CNN ổn định nhất ở vùng biên.",
                }}
              />
            </div>

            <PlotlyChart
              dark={dark}
              height={340}
              data={[
                { type: "scatter", mode: "lines+markers", name: "h_perfect (Quỹ đạo thật)", x: data.subcarrier_slice.perfect_real, y: data.subcarrier_slice.perfect_imag, line: { color: "#10b981", width: 3 }, marker: { size: 5 } },
                { type: "scatter", mode: "markers", name: "h_LS (Tán xạ nhiễu)", x: data.subcarrier_slice.ls_real, y: data.subcarrier_slice.ls_imag, marker: { color: "#ef4444", size: 6, symbol: "x" } },
                { type: "scatter", mode: "markers", name: "h_CNN (Kéo về quỹ đạo)", x: data.subcarrier_slice.cnn_real, y: data.subcarrier_slice.cnn_imag, marker: { color: "#2563eb", size: 6 } },
              ]}
              layout={{
                title: `Mặt phẳng Số phức (h_Re vs h_Im) của 48 Sóng mang — Symbol #${symbolIdx}`,
                xaxis: { title: "Phần thực h_Re" },
                yaxis: { title: "Phần ảo h_Im", scaleanchor: "x" },
              }}
              guide={{
                howToRead: "Mỗi điểm là giá trị phức h = h_Re + j·h_Im của 1 sóng mang trên mặt phẳng tọa độ 2D. Khoảng cách từ gốc tọa độ là biên độ |h|, góc quay là pha ∠h.",
                whatToLookFor: "Các dấu 'x' màu đỏ (h_LS) văng tung tóe ra xa đường cong mượt màu xanh lá (h_perfect), còn các chấm xanh dương (h_CNN) được kéo thu gọn bám sát lại đúng quỹ đạo kênh thật.",
                takeaway: "Đây là hình ảnh trực quan nhất cho khái niệm 'khử nhiễu số phức' trong thông tin vô tuyến 5G: đồng thời sửa cả biên độ lẫn góc pha.",
              }}
            />
          </div>
        )}

        <div className="mt-4">
          <CodeAccordion path="service/fixtures/gen_fixtures.py" start={1} end={50} />
        </div>
      </SectionCard>

      <SectionCard
        id="ch02-re-inspector"
        title="03 · Khám phá Lưới Resource Element (14 × 48): Data RE vs DM-RS Pilot & Chi tiết từng Ô"
        subtitle="Nhấp vào bất kỳ ô (Symbol s, Subcarrier f) nào trên lưới 14×48 để xem vai trò (DM-RS Pilot / Data RE), Antenna Port và giá trị kênh thật từ fixture"
        source="ILLUSTRATIVE_EXAMPLE"
      >
        {data && (
          <div className="grid gap-4 lg:grid-cols-3 items-start text-xs">
            <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
              <div className="text-[11px] text-slate-500 mb-2">
                Minh họa vị trí DM-RS tiêu biểu trên lưới PUSCH (hàng = 14 OFDM Symbols, cột = 24 trong 48 Subcarriers để dễ nhấp — hoặc đổi trực tiếp f bên phải):
              </div>
              <div className="grid gap-0.5" style={{ gridTemplateColumns: "repeat(24, minmax(14px, 1fr))" }}>
                {Array.from({ length: 14 }).map((_, s) =>
                  Array.from({ length: 24 }).map((__, f) => {
                    // Illustrative PUSCH DM-RS Type 1 pattern: symbol 2 & 11 carry pilot on even subcarriers
                    const isDmrs = (s === 2 || s === 11) && f % 2 === 0;
                    const isReserved = (s === 2 || s === 11) && f % 2 === 1;
                    const isSel = selectedRe.s === s && selectedRe.f === f;
                    return (
                      <button
                        key={`${s}-${f}`}
                        type="button"
                        onClick={() => {
                          setSelectedRe({ s, f });
                          setSymbolIdx(s);
                        }}
                        title={`s=${s}, f=${f} (${isDmrs ? "DM-RS Pilot" : isReserved ? "CDM Reserved" : "Data RE"})`}
                        className={`h-4 rounded-[2px] border text-[8px] font-mono ${
                          isSel
                            ? "border-[#0f4c81] ring-2 ring-[#0f4c81] dark:ring-sky-400"
                            : "border-transparent"
                        } ${
                          isDmrs
                            ? "bg-amber-400 dark:bg-amber-500"
                            : isReserved
                              ? "bg-slate-300 dark:bg-slate-700"
                              : "bg-sky-200/80 dark:bg-sky-900/70"
                        }`}
                      />
                    );
                  })
                )}
              </div>
              <div className="flex flex-wrap gap-4 mt-2.5 text-[11px] text-slate-600 dark:text-slate-300">
                <span><span className="inline-block w-3 h-3 rounded-xs bg-amber-400 align-middle mr-1" /> DM-RS Pilot RE (đo H trực tiếp)</span>
                <span><span className="inline-block w-3 h-3 rounded-xs bg-slate-300 dark:bg-slate-700 align-middle mr-1" /> CDM group without data (tránh nhiễu pilot)</span>
                <span><span className="inline-block w-3 h-3 rounded-xs bg-sky-200 dark:bg-sky-900 align-middle mr-1" /> Data RE (mang bit QPSK/LDPC)</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60 p-3.5 space-y-2">
              <div className="font-bold text-[#0f4c81] dark:text-sky-300">
                Chi tiết RE (s={selectedRe.s}, f={selectedRe.f})
              </div>
              <div className="flex gap-2">
                <label className="flex-1">
                  <span className="text-[11px]">Symbol (0..13)</span>
                  <input type="number" min={0} max={13} value={selectedRe.s} onChange={(e) => { const v = Math.max(0, Math.min(13, Number(e.target.value) || 0)); setSelectedRe((p) => ({ ...p, s: v })); setSymbolIdx(v); }} className="mt-0.5 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono" />
                </label>
                <label className="flex-1">
                  <span className="text-[11px]">Subcarrier (0..47)</span>
                  <input type="number" min={0} max={47} value={selectedRe.f} onChange={(e) => setSelectedRe((p) => ({ ...p, f: Math.max(0, Math.min(47, Number(e.target.value) || 0)) }))} className="mt-0.5 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono" />
                </label>
              </div>
              <div className="space-y-1 font-mono text-[11px] bg-white dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <div>Antenna port / Layer: <strong>port 0 · 1 stream (SISO)</strong></div>
                <div>|h_perfect|: <strong>{data.heatmaps_mag.h_perfect[selectedRe.s]?.[selectedRe.f]?.toFixed(4)}</strong></div>
                <div>|h_LS| thô: <strong className="text-rose-600 dark:text-rose-400">{data.heatmaps_mag.h_ls[selectedRe.s]?.[selectedRe.f]?.toFixed(4)}</strong></div>
                <div>|h_CNN| ONNX: <strong className="text-emerald-600 dark:text-emerald-400">{data.heatmaps_mag.h_cnn[selectedRe.s]?.[selectedRe.f]?.toFixed(4)}</strong></div>
                <div>SE LS → CNN: <strong>{data.heatmaps_mag.err_ls[selectedRe.s]?.[selectedRe.f]?.toFixed(5)} → {data.heatmaps_mag.err_cnn[selectedRe.s]?.[selectedRe.f]?.toFixed(5)}</strong></div>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Lưu ý: giá trị |h| từng ô đọc trực tiếp từ {bucket}.npz &amp; ONNX thật; sơ đồ vị trí DM-RS minh họa cấu trúc PUSCHConfig mặc định (vì .npz chỉ lưu noisy/perfect).
              </p>
            </div>
          </div>
        )}
        <ChartReadingGuide guide={{
          howToRead: `Mỗi hàng là một OFDM symbol, mỗi cột là một sóng mang con. Ô vàng là pilot minh họa, ô xám được dành riêng và ô xanh mang dữ liệu.`,
          whatToLookFor: `Chọn hàng 2 rồi chuyển giữa cột 0 và 1. So sánh vai trò hai ô với cùng cột ở hàng 3. Có thể nhập cột 24–47 ở ô Subcarrier.`,
          takeaway: `Màu mô tả vai trò ô theo mẫu DM-RS minh họa. Giá trị kênh tại tọa độ đã chọn được đọc từ fixture.`,
        }} />
      </SectionCard>

      <SectionCard id="ch02-pedagogy" title="03 · Giải thích Chuyên sâu & Tự kiểm tra Chương 02" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition:
              "Sóng vô tuyến không chỉ có 'to hay nhỏ' (biên độ) mà còn bị 'trễ thời gian' (góc pha). Toán học dùng số phức (Phần thực Re + Phần ảo Im) để gói gọn cả hai thông tin này vào đúng 1 con số tại mỗi ô trên lưới 14×48.",
            analogy:
              "Hãy tưởng tượng 48 làn xe (48 subcarriers) chạy song song trong 14 nhịp đèn giao thông (14 OFDM symbols). Kênh CDL-C như mặt đường gồ ghề làm từng xe bị nghiêng góc và giảm tốc độ — nhưng các xe đi sát làn nhau gặp ổ gà rất giống nhau, nên nhìn cả đoàn xe giúp đoán mặt đường chính xác hơn.",
            formulaLatex: String.raw`\text{Tensor đầu vào} \in \mathbb{R}^{B \times 2 \times 14 \times 48}, \qquad \mathrm{No} = \frac{1}{10^{\mathrm{SNR}/10} \cdot m \cdot R}`,
            symbols: [
              { sym: "14", desc: "Số OFDM symbols trong 1 slot 5G NR (trục thời gian)." },
              { sym: "48", desc: "Số sóng mang con (4 Resource Blocks × 12 subcarriers = 48, trục tần số)." },
              { sym: "2", desc: "2 kênh số thực: kênh 0 = Phần thực h_Re, kênh 1 = Phần ảo h_Im." },
              { sym: String.raw`100\text{ ns}`, desc: "Delay spread của kênh CDL-C ở 3.5 GHz (quyết định độ cong theo tần số)." },
            ],
            manualSteps: [
              "Mỗi slot có 14 × 48 = 672 ô phức → khi tách Re/Im thành 2 × 14 × 48 = 1,344 số thực float32.",
              "Với fixture batch=8, mảng noisy.shape = (8, 2, 14, 48) chứa 10,752 số float32.",
              "Ở SNR = -2 dB: Eb/No = 10^(-0.2) ≈ 0.631 → No = 1 / 0.631 ≈ 1.5849 (nhiễu lớn hơn cả tín hiệu!).",
              "Ở SNR = 14 dB: Eb/No = 10^(1.4) ≈ 25.12 → No = 1 / 25.12 ≈ 0.0398 (tín hiệu mạnh gấp 25 lần nhiễu).",
            ],
            repoEvidence:
              "Trong src/baseline.py:L28-L34, kênh CDL-C đặt min_speed=0.0, max_speed=3.0 m/s (tương đương tối đa 10.8 km/h — chú ý README tóm tắt là 3 km/h, chi tiết này đã được chỉ rõ trong docs/repo-analysis.vi.md:L19).",
            pitfalls: [
              "Quên chia đôi No cho 2 trục Re và Im khi tự sinh nhiễu phức: mỗi trục có phương sai No/2 (độ lệch chuẩn √(No/2)).",
              "Nghĩ rằng SNR_dB lúc nào cũng bằng -10·log10(No): điều này chỉ đúng khi m × R = 2 × 0.5 = 1; nếu đổi sang 16-QAM hay 64-QAM thì hai đại lượng này sẽ lệch nhau.",
            ],
            quiz: {
              question: "Vì sao repo phải tách kênh phức [B, 14, 48] thành tensor thực [B, 2, 14, 48] trước khi đưa vào CNN/Transformer?",
              options: [
                "Để tăng gấp đôi dung lượng dữ liệu huấn luyện",
                "Vì các lớp chuẩn Conv2d, ReLU, Linear và ONNX Runtime hoạt động tối ưu trên số thực float32 (kênh 0 = Re, kênh 1 = Im)",
                "Vì số phức không tính được MSE",
                "Vì Sionna không hỗ trợ số phức",
              ],
              correctIndex: 1,
              explanation: "PyTorch Conv2d/ReLU/TransformerEncoder và ONNX opset 17 dùng chuẩn float32; tách Re/Im thành 2 channel giữ trọn vẹn thông tin biên độ và pha.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Một khe thời gian (slot) 5G NR PUSCH trong repo có kích thước 14 OFDM symbols × 48 subcarriers = 672 Resource Elements.",
          "Kênh truyền là số phức nên được tách thành tensor [Batch, 2, 14, 48] (kênh 0 = Real, kênh 1 = Imag) và nhìn rõ hiệu quả khử nhiễu cả biên độ lẫn pha trên mặt phẳng phức.",
          "Mô hình kênh CDL-C mô phỏng ở 3.5 GHz, delay spread 100 ns, tốc độ 0–3 m/s (tối đa 10.8 km/h) tạo ra độ tương quan rõ nét theo cả thời gian và tần số.",
        ]}
        teachBack="Hãy tưởng tượng lưới tài nguyên 5G giống một bàn cờ 14 hàng thời gian × 48 cột tần số. Mỗi ô là một con sóng nhỏ mang dữ liệu, nhưng khi bay qua không khí nó bị méo cả biên độ lẫn pha (biểu diễn bằng số phức thực/ảo). Trên mặt phẳng số phức, ước lượng thô LS bị tán xạ tung tóe, còn mạng CNN kéo toàn bộ điểm quay sát lại đúng quỹ đạo kênh thật."
        codeRefs={[
          { path: "service/fixtures/gen_fixtures.py:L16-L45", role: "Sinh 3 fixture low (-2 dB), mid (8 dB), high (14 dB) bằng Sionna" },
          { path: "src/baseline.py:L28-L45", role: "Cấu hình CDL-C 3.5 GHz / 100 ns / 0–3 m/s và hàm ebno_to_no()" },
          { path: "src/models.py:L16-L25", role: "_to_grid() & _from_grid(): chuyển đổi giữa complex [...,14,48] và float32 [N,2,14,48]" },
        ]}
        nextStep="Chương 03: Giải phẫu 7 bước biến đổi từ phát pilot DM-RS → chia số phức LS → nội suy Nearest vs Linear → học phần dư Δh."
      />
    </div>
  );
}
