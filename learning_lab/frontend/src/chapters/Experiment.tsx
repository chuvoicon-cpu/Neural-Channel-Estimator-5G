import { useEffect, useRef, useState } from "react";
import { postExperimentRun } from "../api";
import { PlotlyChart } from "../components/PlotlyChart";
import { ChapterSummaryCard, SectionCard } from "../components/SharedUI";
import { LessonFlow5G } from "../components/LessonFlow5G";
import type { ExperimentRunResponse as Run } from "../types";

const storageKey = "5g_lab_comparison_v1";
const field = "block w-full mt-1 p-2 rounded-lg border bg-white dark:bg-slate-900";
const button = "rounded-lg border px-3 py-2 text-sm font-medium";
const columns = ["Bộ ước lượng", "MSE", "Trung vị", "Độ lệch chuẩn", "NMSE", "Giảm MSE (%)", "ONNX (ms/batch)"];

function metrics(row: Run["results"][number]) {
  return [row.estimator, row.mse.mean, row.mse.median, row.mse.std, row.nmse_mean, row.gain_vs_ls_pct, row.latency_ms];
}

function download(run: Run, format: "csv" | "json" | "py") {
  const csv = [columns, ...run.results.map(metrics)].map(row => row.join(",")).join("\r\n");
  const content = format === "py" ? run.repro_python : format === "csv" ? "\uFEFF" + csv : JSON.stringify(run, null, 2);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], {type: "text/plain;charset=utf-8"}));
  link.download = ['5g',run.mode,run.config.snr_db + 'dB'].join('-') + '.' + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function Results({run, label}: {run: Run; label: string}) {
  const c = run.config;
  return <SectionCard title={label} source={run.data_source}
    subtitle={[run.mode === "fixture" ? c.bucket + ".npz" : c.delay_spread_ns + " ns · seed " + c.seed, c.snr_db + " dB", c.n_samples + " mẫu"].join(" · ")}>
    <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-right text-sm">
      <thead><tr>{columns.map(col => <th key={col} className="p-2">{col}</th>)}</tr></thead>
      <tbody>{run.results.map(row => <tr key={row.estimator} className="border-t">
        {metrics(row).map((value,i) => <td key={i} className="p-2 tabular-nums first:text-left">{value ?? "—"}</td>)}
      </tr>)}</tbody>
    </table></div>
    <p className="text-xs my-3">MSE và NMSE là trung bình trên từng mẫu. Dấu — chỉ thời gian chưa đo. Mức giảm âm nghĩa là sai số tăng so với LS-nearest.</p>
    <div className="flex flex-wrap gap-2">{(["csv","json","py"] as const).map(f =>
      <button className={button} key={f} onClick={() => download(run,f)}>Tải {f === "py" ? "Python" : f.toUpperCase()}</button>)}</div>
  </SectionCard>;
}

export default function Experiment({dark}: {dark: boolean}) {
  const [mode,setMode] = useState<Run["mode"]>("fixture");
  const [run,setRun] = useState<Run>();
  const [saved,setSaved] = useState<Run | null>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) || "null"); } catch { return null; }
  });
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const fixture = mode === "fixture";
  const preview = run?.preview_sample_0;
  const maps = preview ? [
    {title: "|H| chuẩn", z: preview.h_perfect_mag, error: false},
    {title: "|H| LS", z: preview.h_ls_mag, error: false},
    {title: "|H| CNN", z: preview.h_cnn_mag, error: false},
    {title: "Sai số LS", z: preview.err_ls, error: true},
    {title: "Sai số CNN", z: preview.err_cnn, error: true},
  ] : [];
  const colorLimit = (error: boolean) => Math.max(...maps.filter(m => m.error === error).flatMap(m => m.z.flat()));

  function save(value: Run | null) {
    try {
      if (value) localStorage.setItem(storageKey, JSON.stringify(value));
      else localStorage.removeItem(storageKey);
      setSaved(value);
    } catch { setError("Trình duyệt không thể lưu kết quả. Bạn có thể tải JSON."); }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setError("");
    setRun(undefined);
    try {
      const result = await postExperimentRun({
        mode, bucket: String(data.get("bucket") ?? "mid"), n_samples: Number(data.get("samples")),
        snr_db: Number(data.get("snr") ?? 8), delay_spread_ns: Number(data.get("delay") ?? 100),
        seed: Number(data.get("seed") ?? 7),
      }, request.signal);
      if (!request.signal.aborted) setRun(result);
    } catch {
      if (!request.signal.aborted) setError("Thí nghiệm thất bại. Kiểm tra API và thử lại.");
    } finally { setBusy(false); }
  }

  return <div className="space-y-5">
    <SectionCard title="So sánh trên cùng mẫu kênh" subtitle="Chạy hai model ONNX với cùng đầu vào LS-nearest. Cả hai chế độ đều đánh giá CSI, chưa giải mã bit để tính BLER.">
      <form onSubmit={submit} onReset={() => {setMode("fixture"); setRun(undefined); setError("");}}>
        <fieldset disabled={busy} className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <label>Nguồn dữ liệu<select className={field} value={mode} onChange={e => setMode(e.target.value as Run["mode"])}>
            <option value="fixture">Fixture Sionna</option><option value="educational_sim">Mô phỏng NumPy</option>
          </select></label>
          {fixture ? <label>Fixture<select className={field} name="bucket" defaultValue="mid">
            <option value="low">−2 dB</option><option value="mid">8 dB</option><option value="high">14 dB</option>
          </select></label> : <>
            <label>SNR (dB)<input required className={field} name="snr" type="number" min="-4" max="20" step="0.5" defaultValue="8"/></label>
            <label>Độ trải trễ mô phỏng (ns)<input required className={field} name="delay" type="number" min="30" max="500" defaultValue="100"/></label>
            <label>Seed<input required className={field} name="seed" type="number" min="0" max="99999" defaultValue="7"/></label>
          </>}
          <label>Số mẫu (2–{fixture ? 8 : 16})<input key={mode} required className={field} name="samples" type="number" min="2" max={fixture ? 8 : 16} defaultValue="8"/></label>
        </fieldset>
        <div className="flex gap-2 flex-wrap mt-4">
          <button disabled={busy} className={button+" bg-sky-800 text-white"}>{busy ? "Đang tính…" : "Chạy thí nghiệm"}</button>
          {busy ? <button className={button} type="button" onClick={() => controller.current?.abort()}>Dừng chờ</button> :
            <button type="reset" className={button}>Đặt lại</button>}
          {run && <button type="button" className={button} onClick={() => save(run)}>Lưu làm mốc so sánh</button>}
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
    </SectionCard>
    {run && <Results run={run} label="Kết quả lần chạy gần nhất" />}
    {saved && <><Results run={saved} label="Mốc đã lưu trên máy" /><button className={button} onClick={() => save(null)}>Xóa mốc</button></>}
    {run && <>
      <ul className="list-disc pl-5 text-sm">{run.assumptions.map(note => <li key={note}>{note}</li>)}</ul>
      <div className="grid gap-3 lg:grid-cols-2">
        {maps.map(({title, z, error: isError}) => <PlotlyChart dark={dark} key={title}
          title={title + " · mẫu 0"}
          layout={{xaxis:{title:{text:"Sóng mang con"}}, yaxis:{title:{text:"Symbol"}, autorange:"reversed"}}}
          guide={{
            howToRead: "Cột 0–47 là sóng mang con, hàng 0–13 là symbol. Tím ứng với giá trị thấp, vàng ứng với giá trị cao.",
            whatToLookFor: !isError
              ? "Chọn một ô, đọc giá trị khi rê chuột rồi đối chiếu cùng tọa độ trên ba bản đồ biên độ. Cả ba dùng chung thang màu."
              : "So cùng một ô giữa LS và CNN. Ô tối hơn có sai số nhỏ hơn. Hai bản đồ lỗi dùng chung thang màu.",
            takeaway: !isError
              ? "Màu sáng biểu thị |H| lớn. Hai ô có cùng biên độ vẫn có thể khác pha. Xem thêm bản đồ sai số."
              : "Mỗi ô là trung bình bình phương sai lệch phần thực và phần ảo trên mẫu 0. Bảng MSE phía trên tính trên toàn bộ mẫu.",
          }}
          data={[{type:"heatmap",z,colorscale:"Viridis",zmin:0,zmax:colorLimit(isError)}]} />)}
      </div>
      <details><summary>Mã Python tái lập từ thư mục gốc</summary><pre className="overflow-auto text-xs mt-3">{run.repro_python}</pre></details>
    </>}
    <SectionCard id="lab-pedagogy" title="Giải thích Phương pháp Thí nghiệm Công bằng & Tự kiểm tra" source="THEORETICAL_CALCULATION">
      <LessonFlow5G
        spec={{
          intuition: "Để so sánh hai mô hình công bằng, bắt buộc phải cho cả hai thi trên đúng cùng một đề thi — tức cùng ma trận kênh H, cùng nhiễu W và cùng random seed.",
          analogy: "Giống so sánh hai vận động viên chạy 100 m: bạn phải để cả hai chạy trên cùng đường đua và cùng điều kiện gió, không thể cho người này chạy xuôi gió rồi kết luận chạy nhanh hơn.",
          formulaLatex: String.raw`\begin{aligned}
\mathrm{NMSE} &= \frac{\|\hat{\mathbf{h}} - \mathbf{h}\|_2^2}{\|\mathbf{h}\|_2^2} \\
\mathrm{Gain}\% &= \frac{\mathrm{MSE}_{\mathrm{LS}}(s) - \mathrm{MSE}_{\mathrm{AI}}(s)}{\mathrm{MSE}_{\mathrm{LS}}(s)} \times 100\%
\end{aligned}`,
          symbols: [
            { sym: "s", desc: "Random seed cố định dùng chung cho mọi bộ ước lượng trong cùng 1 lần chạy." },
            { sym: String.raw`\mathrm{NMSE}`, desc: "Sai số bình phương chuẩn hóa theo năng lượng kênh thật (càng nhỏ càng tốt)." },
          ],
          manualSteps: [
            "Chọn chế độ Fixture Sionna (dữ liệu thật) hoặc Mô phỏng NumPy (công khai giả định).",
            "Chạy lần 1 và bấm 'Lưu làm mốc so sánh' để cố định baseline trong trình duyệt.",
            "Đổi tham số, chạy lần 2, xuất CSV/JSON hoặc sao chép đoạn mã Python tái lập.",
          ],
          repoEvidence: "Endpoint /api/experiment/run dùng chung ONNX Runtime thật và cùng 3 fixture {low,mid,high}.npz của repo.",
          pitfalls: [
            "Dùng kết quả của mô phỏng NumPy sư phạm để thay thế benchmark BLER đầy đủ trên Sionna/LDPC.",
            "Kết luận chỉ dựa vào 1 seed với quá ít mẫu (n=2..8) mà bỏ qua độ lệch chuẩn và khoảng tin cậy.",
          ],
          quiz: {
            question: "Vì sao phải dùng chung cùng một random seed giữa LS, CNN và Transformer khi so sánh MSE?",
            options: [
              "Để giảm dung lượng file JSON",
              "Để mọi bộ ước lượng đối mặt đúng cùng một realization kênh H và nhiễu W (paired comparison, giảm phương sai may rủi)",
              "Vì ONNX Runtime bắt buộc phải có seed",
              "Để tăng tốc độ CPU",
            ],
            correctIndex: 1,
            explanation: "Paired comparison trên cùng seed loại bỏ nhiễu loạn do khác mẫu ngẫu nhiên khi so sánh hiệu năng tương đối.",
          },
        }}
      />
    </SectionCard>
    <ChapterSummaryCard
      takeaways={[
        "Luôn ghi rõ chế độ chạy (Fixture Sionna vs Mô phỏng NumPy vs Full PHY) và giữ cùng seed khi so sánh.",
        "Lưu mốc đối chiếu và xuất file CSV/JSON/Python để đảm bảo khả năng tái lập nghiên cứu.",
      ]}
      teachBack="Thí nghiệm đáng tin là thí nghiệm công bằng và tái lập được: khóa cùng đề thi (seed, H, W), ghi lại đầy đủ độ phân tán (Mean/Median/Std) và nói rõ giới hạn của dữ liệu."
      codeRefs={[{ path: "learning_lab/backend/app.py", role: "Endpoint POST /api/experiment/run" }]}
      nextStep="Chương 08: Tự tính tay, tìm lỗi kinh điển, luyện thuyết trình 30 giây – 15 phút và phỏng vấn 5G AI!"
    />
  </div>;
}
