import { validateNumericAnswer } from "../utils/phyMath";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { ChapterHeader, ChapterSummaryCard, SectionCard } from "../components/SharedUI";

const STORAGE_KEY = "5g_learning_lab_ch08_v2";

const CALC_PROBLEMS = [
  {
    id: "no",
    title: "1. Tính phương sai nhiễu No tại SNR = 10 dB (QPSK m=2, code rate R=0.5)",
    hintLatex: String.raw`\begin{aligned}
\frac{E_b}{N_0} &= 10^{10/10} = 10 \\
N_0 &= \frac{1}{(E_b/N_0)\cdot m \cdot R} = \frac{1}{10 \times 2 \times 0.5}
\end{aligned}`,
    expected: 0.1,
    tol: 0.005,
  },
  {
    id: "ntx",
    title: "2. Tại 8.0 dB, CNN có BLER = 0.094. Tính số lần truyền kỳ vọng 1/(1 − BLER)",
    hintLatex: String.raw`N_{\mathrm{tx}} = \frac{1}{1 - \mathrm{BLER}} = \frac{1}{1 - 0.094}`,
    expected: 1.1038,
    tol: 0.015,
  },
  {
    id: "margin",
    title: "3. Mốc 10% BLER: Baseline cần 8.64 dB, CNN cần 7.99 dB. Margin gain bằng bao nhiêu dB?",
    hintLatex: String.raw`\begin{aligned}
\Delta\mathrm{SNR}_{10\%} &= \mathrm{SNR}_{\mathrm{base}} - \mathrm{SNR}_{\mathrm{CNN}} \\
&= 8.64 - 7.99\ \mathrm{dB}
\end{aligned}`,
    expected: 0.65,
    tol: 0.05,
  },
  {
    id: "params",
    title: "4. Tính tổng số tham số của CNNChannelEstimator (Conv 2→32 + 3×Conv 32→32 + Conv 32→2, kernel 3×3 có bias)",
    hintLatex: String.raw`\begin{aligned}
P &= (2\cdot 32\cdot 9 + 32) \\
  &\quad + 3(32\cdot 32\cdot 9 + 32) \\
  &\quad + (32\cdot 2\cdot 9 + 2)
\end{aligned}`,
    expected: 28930,
    tol: 0,
  },
  {
    id: "mimo",
    title: "5. MIMO 2×2 tại 14 dB: LS = 0.172, CNN = 0.109. Mức giảm BLER tương đối (%) là bao nhiêu?",
    hintLatex: String.raw`\begin{aligned}
\mathrm{Reduction} &= \frac{\mathrm{BLER}_{\mathrm{LS}} - \mathrm{BLER}_{\mathrm{CNN}}}{\mathrm{BLER}_{\mathrm{LS}}} \times 100\% \\
&= \frac{0.172 - 0.109}{0.172} \times 100\%
\end{aligned}`,
    expected: 36.6,
    tol: 0.8,
  },
];

const MISTAKES = [
  {
    title: "Lỗi 1: Dùng 1 anten thu (1 RX) cho bài toán MIMO 2-layer",
    question: "Khi train CNN cho 2 luồng không gian (num_layers=2) nhưng quên tăng số anten thu ở BS lên 2, thử nghiệm ghi nhận BLER 100%. Nguyên nhân gốc rễ là gì?",
    options: [
      "Learning rate quá nhỏ",
      "Thiếu bậc tự do không gian (rank H = 1 < 2: 1 phương trình không giải được 2 ẩn) — lỗi vật lý, không phải lỗi model",
      "Do CNN không dùng Transformer",
    ],
    ans: 1,
    explain: "Theo đại số tuyến tính & lý thuyết thông tin, tách tuyến tính hai luồng độc lập cần ít nhất hai anten thu và ma trận kênh đủ hạng cột (MIMO 2×2). Khi sửa thành 2 RX, cùng CNN giảm BLER xuống 0.109 ở 14 dB.",
  },
  {
    title: "Lỗi 2: Cho rằng lượng tử hóa INT8 luôn tăng tốc trên CPU",
    question: "Vì sao trong bảng benchmark.csv, Transformer sau khi áp INT8 dynamic quantization ở batch=8 lại chậm đi (0.63×)?",
    options: [
      "Do chi phí chuyển đổi float32 ↔ int8 động ở runtime lớn hơn phần tính toán tiết kiệm được ở batch nhỏ",
      "Do file ONNX bị hỏng",
      "Do hàm ReLU không hỗ trợ INT8",
    ],
    ans: 0,
    explain: "Dynamic quantization phải tính scale/zero-point ở runtime; với model nhỏ và batch=8, overhead này làm chậm hơn FP32.",
  },
  {
    title: "Lỗi 3: Kết luận toàn bộ chênh lệch BLER chỉ đến từ mạng neural",
    question: "Khi đối chiếu kỹ mã nguồn Sionna 2.0.1 trong docs/repo-analysis.vi.md, sự khác biệt ẩn nào tồn tại giữa baseline PUSCHReceiver và wrapper neural?",
    options: [
      "Baseline chạy trên GPU còn neural chạy trên CPU",
      "PUSCHReceiver dùng LS nội suy tuyến tính (lin), còn wrapper neural mặc định dùng láng giềng gần nhất (nn) và giữ nguyên err_var của LS",
      "Baseline dùng 64-QAM còn neural dùng QPSK",
    ],
    ans: 1,
    explain: "Nên muốn tách bạch 100% đóng góp của mạng neural trong nghiên cứu sâu hơn, cần so đủ 3 đối chứng: LS-lin, LS-nn và LS-nn + Refiner.",
  },
  {
    title: "Lỗi 4: Đặt luật O-RAN rollback theo ngưỡng BLER tuyệt đối duy nhất (> 0.15)",
    question: "Điều gì bất hợp lý xảy ra tại SNR = 7.5 dB trong oran-stub/ric_server.py?",
    options: [
      "RIC yêu cầu chuyển từ CNN (BLER 0.418) sang classical_ls dù classical_ls ở 7.5 dB có BLER còn tệ hơn nhiều (0.865)",
      "RIC bị crash vì chia cho 0",
      "Client tự tắt server",
    ],
    ans: 0,
    explain: "Ngưỡng tuyệt đối không phản ánh chất lượng tương đối giữa hai bộ ước lượng ở vùng SNR rất thấp.",
  },
];

const TEACH_BACK_PARTS = [
  { part: "1. Đặt vấn đề (30s)", script: "Ở rìa phủ sóng 5G (vùng waterfall 7–9 dB), nhiễu đa đường làm bộ ước lượng kênh cổ điển LS sai nhiều khiến gói tin hỏng (BLER 33.8% ở 8 dB). Mục tiêu là thay drop-in đúng 1 khối ước lượng kênh bằng mạng neural siêu nhẹ để giữ nguyên toàn bộ chuẩn 5G NR (OFDM, LDPC, LMMSE)." },
  { part: "2. Dữ liệu & Vật lý (45s)", script: "Mô phỏng đường lên PUSCH bằng NVIDIA Sionna 2.0 trên kênh 3GPP CDL-C (3.5 GHz, 100 ns delay spread, 0–3 m/s). Mỗi slot là lưới 14 OFDM symbols × 48 subcarriers số phức, tách thành tensor float32 [B, 2, 14, 48] với No = 1 / (10^(SNR/10) × 2 × 0.5)." },
  { part: "3. Residual Learning & 2 Kiến trúc (60s)", script: "Thay vì đoán kênh từ 0, cả hai mạng học phần bù h_hat = h_LS + Δh. CNN dùng 5 lớp Conv2d(3×3) (28,930 params, vùng nhìn 11×11 theo cả thời gian và tần số); Transformer dùng 2 Encoder layers, 4 heads (25,570 params) nhưng chạy 1D Attention dọc 48 sóng mang và không có positional encoding — nên CNN vượt trội cả về BLER lẫn tốc độ." },
  { part: "4. Kết quả Đo thực tế (45s)", script: "Tại mốc chuẩn 10% BLER, CNN đạt sớm hơn ~0.6 dB (7.99 vs 8.64 dB), giảm tổng số lần truyền kỳ vọng ở 8 dB khoảng 27% (1.51 → 1.10). Mở rộng sang MIMO 2×2 (sửa đủ 2 RX để tránh rank collapse), cùng kiến trúc CNN giảm BLER ở 14 dB từ 0.172 xuống 0.109 (~37%)." },
  { part: "5. Đóng gói ONNX & O-RAN (45s)", script: "Xuất riêng phần refiner sang ONNX opset 17 (CNN 115.23 KiB, parity 3.58e-7) kèm manifest SHA-256, bọc FastAPI REST + Prometheus /metrics trong Docker không cần PyTorch/Sionna, và minh họa vòng kín E2/RIC fallback." },
  { part: "6. Giới hạn Trung thực (45s)", script: "Nói thẳng 4 ranh giới: (1) mô phỏng Sionna chưa phải mạng thương mại; (2) trên CPU batch=1, p99 CNN 11.58 ms vượt xa slot 1 ms/0.25 ms nên bắt buộc cần GPU/accelerator; (3) tồn tại sàn lỗi nhỏ ở SNR rất cao (14–20 dB); (4) baseline dùng nội suy lin còn neural dùng nn." },
];

const INTERVIEW_QA = [
  { level: "Cơ bản", q: "1. Vì sao không dự đoán thẳng kênh H mà lại dự đoán phần dư Δh = Refiner(h_LS) rồi cộng vào h_LS?", a: "Vì h_LS đã giữ đúng khung sườn biên độ và pha của kênh thật, chỉ bị nhiễu trắng và sai số nội suy. Học phần dư giúp mạng tập trung khử nhiễu quanh 0, hội tụ nhanh hơn, nhẹ hơn (~115 KiB) và ổn định hơn." },
  { level: "Cơ bản", q: "2. Tại sao phải tách kênh phức thành tensor [B, 2, 14, 48]?", a: "Các lớp Conv2d, ReLU, TransformerEncoder chuẩn của PyTorch và ONNX opset 17 chạy tối ưu trên số thực float32. Kênh 0 lưu phần thực (Re), kênh 1 lưu phần ảo (Im), sau khi cộng phần dư sẽ ghép lại số phức bằng torch.complex()." },
  { level: "Trung bình", q: "3. Sự khác nhau cốt lõi giữa CNN và Transformer trong src/models.py là gì?", a: "CNN có 28,930 tham số (5 lớp Conv2d 3×3, vùng nhìn 11×11) tổng hợp cả Thời gian × Tần số. Transformer có 25,570 tham số (ít hơn!) nhưng reshape [N·14, 48, 2] chỉ chạy Self-Attention 1D theo tần số, không có positional encoding và tốn chi phí O(F²) nên p50 CPU chậm hơn (3.05 vs 1.78 ms)." },
  { level: "Trung bình", q: "4. Giải thích hiện tượng 'sàn lỗi ở SNR cao' (high-SNR error floor) của mạng neural?", a: "Mạng train trên dải rộng −4..14 dB bằng MSE mà không biết SNR đầu vào. Ở SNR rất cao (16–20 dB), nhiễu AWGN gần như bằng 0 nhưng bộ lọc neural vẫn làm mịn nhẹ nên để lại sai số dư cao hơn LS thô. Giải pháp thực tế là truyền SNR vào mạng hoặc tắt refiner khi SNR vượt ngưỡng." },
  { level: "Nâng cao", q: "5. Tại sao thử nghiệm MIMO 2-layer lần đầu bị BLER 100% và sửa bằng cách nào?", a: "Lần đầu dùng 2 luồng phát nhưng chỉ 1 anten thu (ma trận kênh 1×2 có hạng 1 < 2, không khả nghịch về mặt vật lý). Chỉ cần tăng bs_array lên 2 anten thu (MIMO 2×2), giữ nguyên hoàn toàn kiến trúc CNN là giảm BLER ở 14 dB từ 0.172 xuống 0.109." },
  { level: "Nâng cao", q: "6. Có mang thẳng service CPU này chạy inline PHY 5G 1 ms được không?", a: "Không. Đo thực tế bằng src/realtime_benchmark.py cho p99 batch=1 trên CPU là 11.58 ms (CNN) và 8.52 ms (Transformer), vượt xa ngân sách 1 ms (15 kHz) và 0.25 ms (60 kHz). Inline PHY bắt buộc cần GPU/TensorRT/ASIC và runtime thời gian thực cứng." },
  { level: "Nâng cao", q: "7. Tại sao INT8 dynamic quantization lại làm Transformer chậm đi (0.63×) trên CPU?", a: "Ở batch nhỏ (8) và mạng nhỏ (d_model=32, chỉ lượng tử hóa in_proj/out_proj), chi phí tính scale/chuyển đổi float32↔int8 động lớn hơn phần thời gian nhân ma trận tiết kiệm được." },
  { level: "Senior", q: "8. Nếu nâng cấp dự án này lên tầm nghiên cứu/sản phẩm tiếp theo, 3 việc ưu tiên nhất là gì?", a: "(1) Ghép cặp cùng mẫu fading/nhiễu giữa 3 đối chứng LS-lin, LS-nn và LS-nn+Refiner với seed Sionna cố định + khoảng tin cậy 95%; (2) Bổ sung SNR-conditioning hoặc gating để triệt tiêu sàn lỗi ở SNR cao và ước lượng lại err_var sau refiner; (3) Đo latency end-to-end (gồm LS + reshape + TensorRT FP16/INT8) trên GPU/phần cứng đích." },
];

const checks = [
  {lesson:"ch00b", q:"Số phức 3 + 4j có biên độ bao nhiêu?", choices:["7","5","25"], correct:1, why:"Biên độ bằng √(3² + 4²) = 5."},
  {lesson:"ch00c", q:"Tăng tỷ số công suất 10 lần tương ứng bao nhiêu dB?", choices:["10 dB","20 dB","3 dB"], correct:0, why:"10 log₁₀(10) = 10 dB."},
  {lesson:"ch02a", q:"Một symbol QPSK mang mấy bit trước khi tính code rate?", choices:["1","4","2"], correct:2, why:"Bốn điểm tín hiệu mã hóa log₂(4) = 2 bit."},
  {lesson:"ch03", q:"Y = 2j, pilot X = j. Ước lượng LS bằng bao nhiêu?", choices:["2","−2","2j"], correct:0, why:"Chia Y cho X sẽ triệt tiêu j."},
  {lesson:"ch04", q:"CNN trong repo xuất ra đại lượng nào?", choices:["Bit đã giải mã","Phần hiệu chỉnh ΔH","BLER"], correct:1, why:"Wrapper cộng ΔH vào ước lượng LS."},
  {lesson:"ch04c", q:"Một chuỗi của Transformer gồm những gì?", choices:["14 symbol","8 mẫu độc lập","48 sóng mang con"], correct:2, why:"Mỗi symbol được đưa vào một phần tử batch riêng."},
  {lesson:"ch06", q:"Muốn cô lập tác dụng của CNN, đối chứng nào phù hợp nhất?", choices:["LS-nearest trên cùng mẫu","LS-linear trên mẫu mới","Chỉ so latency"], correct:0, why:"Giữ cùng đầu vào LS và nhiễu để chỉ thay đổi bước hiệu chỉnh."},
  {lesson:"ch07", q:"BLER CNN 0,418 và LS 0,865. Đổi sang LS ảnh hưởng ra sao?", choices:["Giảm 44,7 điểm %","Tăng 44,7 điểm %","Không đổi"], correct:1, why:"0,865 − 0,418 = 0,447. Ngưỡng tuyệt đối có thể chọn bộ thu kém hơn."},
];

function Exam() {
  const [count, setCount] = useState(3);
  const [answers, setAnswers] = useState<Record<number,number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [history, setHistory] = useState<string[]>(() => {
    try {return JSON.parse(localStorage.getItem("5g_exam") || "[]");} catch {return [];}
  });
  const questions = checks.slice(0,count);
  const score = questions.filter((q,i) => answers[i] === q.correct).length;
  function reset(n: number) {
    setCount(n);
    setAnswers({});
    setSubmitted(false);
  }
  return <SectionCard title="Tự đánh giá">
    <select className="border rounded p-2 dark:bg-slate-900" aria-label="Loại bài thi" value={count} onChange={e => reset(Number(e.target.value))}>
      <option value={3}>Đầu vào</option><option value={checks.length}>Cuối khóa</option>
    </select>
    <form onSubmit={e => {
      e.preventDefault();
      setSubmitted(true);
      const updated = [new Date().toLocaleString("vi-VN") + " · " + score + "/" + count, ...history].slice(0,10);
      setHistory(updated);
      try {localStorage.setItem("5g_exam", JSON.stringify(updated));} catch { /* Private browsing */ }
    }}>
      {questions.map((q,i) => <fieldset key={q.lesson} disabled={submitted} className="my-5 text-sm">
        <legend className="font-semibold">{i+1}. {q.q}</legend>
        {q.choices.map((choice,j) => <label className="block py-1" key={choice}>
          <input type="radio" name={q.lesson} checked={answers[i] === j} required onChange={() => setAnswers({...answers,[i]:j})}/> {choice}
        </label>)}
        {submitted && <p>{answers[i] === q.correct ? "Đúng." : "Cần ôn lại."} {q.why} <a className="underline" href={"?ch="+q.lesson}>Ôn bài {q.lesson}</a></p>}
      </fieldset>)}
      {submitted ? <p role="status">Kết quả {score}/{count} · <button className="underline" type="button" onClick={() => reset(count)}>Thi lại</button></p> :
        <button className="bg-sky-800 text-white px-4 py-2 rounded-lg">Nộp bài</button>}
    </form>
    <details className="mt-4 text-sm"><summary>Lịch sử 10 lần thi gần nhất</summary>{history.map((item,i) => <p key={i}>{item}</p>)}</details>
  </SectionCard>;
}

export function Ch08Capstone() {
  const [tab, setTab] = useState<"calc" | "mistakes" | "teach" | "interview" | "exam">("calc");
  const [ans, setAns] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}").ans ?? {}; } catch { return {}; }
  });
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}").checked ?? {}; } catch { return {}; }
  });
  const [quiz, setQuiz] = useState<Record<number, number>>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}").quiz ?? {}; } catch { return {}; }
  });
  const [teachIdx, setTeachIdx] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ans, checked, quiz }));
    } catch { /* ignore */ }
  }, [ans, checked, quiz]);

  const isCorrect = (p: typeof CALC_PROBLEMS[number]) =>
    validateNumericAnswer(ans[p.id] ?? "", p.expected, {exactInteger: p.id === "params", tol: p.tol}).correct;
  const calcScore = CALC_PROBLEMS.filter((p) => {
    if (!checked[p.id]) return false;
    return isCorrect(p);
  }).length;
  const mistakeScore = MISTAKES.filter((m, i) => quiz[i] === m.ans).length;
  const totalScore = calcScore + mistakeScore;
  const maxScore = CALC_PROBLEMS.length + MISTAKES.length;

  const resetAll = () => {
    setAns({});
    setChecked({});
    setQuiz({});
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  };

  return (
    <div className="space-y-7">
      <ChapterHeader
        objective="Hoàn thiện năng lực tự kiểm chứng và thuyết trình bảo vệ toàn bộ dự án 5G Neural Channel Estimator qua 4 chặng có lưu tiến độ: (1) 5 bài Tính tay, (2) 4 bẫy Find the Mistake, (3) Kịch bản Teach-Back 6 phần, và (4) 8 Câu hỏi Phỏng vấn 5G AI/ML Engineer."
        dataSourceNote="Toàn bộ đáp án bám sát số liệu đo được trong src/baseline.py, src/models.py, src/benchmark.py và docs/repo-analysis.vi.md."
        source="THEORETICAL_CALCULATION"
        firstSectionId="ch08-nav"
      />

      <div id="ch08-nav" className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "calc", label: `1. Tính tay (${calcScore}/${CALC_PROBLEMS.length})` },
            { id: "mistakes", label: `2. Find the Mistake (${mistakeScore}/${MISTAKES.length})` },
            { id: "teach", label: "3. Kịch bản Teach-Back (6 phần)" },
            { id: "exam", label: "Thi đầu vào / cuối khóa" },
            { id: "interview", label: "4. Phỏng vấn 5G AI (8 câu)" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-lg border px-3 py-1.5 font-semibold transition ${
                tab === t.id ? "bg-[#0f4c81] text-white border-[#0f4c81] dark:bg-sky-500 dark:text-slate-950" : "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono font-bold text-[#0f4c81] dark:text-sky-300">Điểm tổng: {totalScore}/{maxScore}</span>
          <button type="button" onClick={resetAll} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 hover:border-rose-400">
            <RotateCcw className="h-3 w-3" /> Làm lại
          </button>
        </div>
      </div>

      {tab === "calc" && (
        <SectionCard id="ch08-calc" title="01 · Bài tập Tính tay Công thức 5G (5 Bài)" source="THEORETICAL_CALCULATION">
          <div className="grid gap-4 md:grid-cols-2 text-[13px]">
            {CALC_PROBLEMS.map((p) => {
              const ok = checked[p.id] && isCorrect(p);
              const eqSign = p.id === "params" ? "=" : "≈";
              return (
                <div key={p.id} className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-3 shadow-xs">
                  <div className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">{p.title}</div>
                  <KaTeXFormula block label="Gợi ý công thức" latex={p.hintLatex} />
                  <div className="flex gap-2">
                    <input
                      type="text" inputMode="decimal" aria-label={p.title}
                      value={ans[p.id] ?? ""}
                      onChange={(e) => setAns((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      placeholder={p.id === "params" ? "Nhập số nguyên chính xác..." : "Nhập đáp án (hỗ trợ dấu , hoặc .)..."}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setChecked((prev) => ({ ...prev, [p.id]: true }))}
                      className="rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 px-4 py-2 text-[13px] font-semibold transition hover:opacity-95"
                    >
                      Kiểm tra
                    </button>
                  </div>
                  {checked[p.id] && (
                    <div className={`text-[13px] font-semibold ${ok ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                      {ok
                        ? `Chính xác! (Đáp án chuẩn ${eqSign} ${p.id === "params" ? "28.930" : p.expected})`
                        : `Chưa khớp — đáp án chuẩn ${eqSign} ${p.id === "params" ? "28.930 (khớp chính xác)" : p.expected}`}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      {tab === "mistakes" && (
        <SectionCard id="ch08-mistakes" title="02 · Phát hiện 4 Lỗi Kinh điển từ Repo (Find the Mistake)" source="THEORETICAL_CALCULATION">
          <div className="space-y-4 text-xs">
            {MISTAKES.map((m, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                <div className="font-bold text-slate-900 dark:text-slate-100">{m.title}</div>
                <p className="text-slate-700 dark:text-slate-300">{m.question}</p>
                <div className="space-y-1.5">
                  {m.options.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setQuiz((prev) => ({ ...prev, [idx]: oIdx }))}
                      className={`w-full text-left rounded-lg border px-3 py-2 transition ${
                        quiz[idx] === oIdx
                          ? oIdx === m.ans
                            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 font-semibold"
                            : "border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200"
                          : "border-slate-200 dark:border-slate-800 hover:border-sky-400"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {quiz[idx] !== undefined && <p className="text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 rounded-lg p-2.5">{m.explain}</p>}
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {tab === "exam" && <Exam />}
      {tab === "teach" && (
        <SectionCard id="ch08-teach" title="03 · Bản đồ Trình bày & Giảng lại toàn bộ Dự án (5 phút)" source="THEORETICAL_CALCULATION">
          <details className="mb-4 text-sm leading-6">
            <summary>Chọn thời lượng bảo vệ</summary>
            <p>30 giây · Nêu vấn đề, cách sửa LS và kết quả BLER ở 8 dB.</p>
            <p>2 phút · Thêm ví dụ DM-RS, giải thích phần dư và giới hạn của nội suy.</p>
            <p>5 phút · Dùng sáu phần bên dưới, dành khoảng 50 giây cho mỗi phần.</p>
            <p>15 phút · Dành 5 phút trình bày, 5 phút chạy thí nghiệm trên cùng mẫu và 5 phút phản biện về MIMO, độ trễ và khả năng tổng quát hóa.</p>
          </details>
          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6 mb-4 text-xs">
            {TEACH_BACK_PARTS.map((t, i) => (
              <button
                key={t.part}
                type="button"
                onClick={() => setTeachIdx(i)}
                className={`rounded-xl border p-2.5 text-left font-semibold transition ${
                  teachIdx === i ? "bg-[#0f4c81] text-white border-[#0f4c81] dark:bg-sky-500 dark:text-slate-950" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                }`}
              >
                {t.part}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/40 dark:bg-sky-950/20 p-5 space-y-2">
            <div className="text-sm font-bold text-[#0f4c81] dark:text-sky-300">{TEACH_BACK_PARTS[teachIdx].part}</div>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100 italic">“{TEACH_BACK_PARTS[teachIdx].script}”</p>
          </div>
        </SectionCard>
      )}

      {tab === "interview" && (
        <SectionCard id="ch08-interview" title="04 · 8 Câu hỏi Phỏng vấn 5G AI / ML Engineer (Cơ bản → Senior)" source="THEORETICAL_CALCULATION">
          <div className="space-y-3 text-xs">
            {INTERVIEW_QA.map((item, i) => (
              <details key={i} open className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                <summary className="font-bold cursor-pointer flex items-center justify-between gap-2 text-slate-900 dark:text-slate-100">
                  <span>{item.q}</span>
                  <span className="shrink-0 rounded bg-sky-100 dark:bg-sky-950 text-[#0f4c81] dark:text-sky-300 px-2 py-0.5 font-mono text-[10px]">{item.level}</span>
                </summary>
                <p className="mt-2.5 text-slate-700 dark:text-slate-300 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </SectionCard>
      )}

      <ChapterSummaryCard
        takeaways={[
          "Nắm chắc toàn bộ chuỗi từ công thức vật lý Eb/No → LS → Residual Learning → CNN (28,930 params) vs Transformer (25,570 params) → ONNX Parity → BLER/Latency → Giới hạn triển khai.",
          "Khi bảo vệ dự án, luôn phân biệt rõ số liệu đo thật (0.6 dB margin gain, p99 CPU 11.58 ms) với phần chưa triển khai (GPU live, E2AP chuẩn).",
        ]}
        teachBack="Trong 45 giây: Tôi xây dựng mô-đun ước lượng kênh học sâu thay thế trực tiếp cho khối LS+LMMSE trong đường truyền 5G NR PUSCH chuẩn Sionna (CDL-C). Mô hình CNN Residual (28,930 tham số, ~115 KiB) học phần bù Δh trên lưới 2×14×48, giúp đạt 10% BLER sớm hơn ~0.6 dB (giảm ~27% số lần truyền ở 8 dB) và mở rộng thành công sang MIMO 2×2. Tôi đóng gói model sang ONNX opset 17 kèm SHA-256 provenance, REST API FastAPI, Prometheus metrics và demo O-RAN fallback, đồng thời đo thẳng p99 trên CPU để chứng minh vì sao production cần GPU/accelerator."
        codeRefs={[
          { path: "README.vi.md & docs/repo-analysis.vi.md", role: "Toàn bộ số liệu, phương pháp đo và phân tích giới hạn trung thực" },
          { path: "tests/test_learning_lab_5g.py", role: "Kiểm thử tự động backend API, ONNX inference và an toàn đường dẫn" },
        ]}
      />
    </div>
  );
}
