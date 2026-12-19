import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useEffect, useState } from "react";
import { ChapterHeader, ChapterSummaryCard, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import type { LearningDepth } from "../types";

// 4-point mini denoising dataset: (h_LS input -> residual target delta_true)
const TOY_DATA = [
  { x: 0.90, target: -0.15, label: "Điểm 1 (Nhiễu dương)" },
  { x: 0.30, target: +0.12, label: "Điểm 2 (Hõm nhiễu âm)" },
  { x: 0.72, target: -0.06, label: "Điểm 3 (Gai nhẹ)" },
  { x: 0.15, target: +0.19, label: "Điểm 4 (Nhiễu tụt)" },
];

export function Ch04aNeuralBasics({ depth, onDepthChange }: { depth: LearningDepth; onDepthChange: (d: LearningDepth) => void }) {
  const [w1, setW1] = useState(-0.3);
  const [b1, setB1] = useState(0.2);
  const [useRelu, setUseRelu] = useState(false);
  const [lr, setLr] = useState(0.25);
  const [stepCount, setStepCount] = useState(0);
  const [lossHistory, setLossHistory] = useState<number[]>([]);
  const [autoRunning, setAutoRunning] = useState(false);

  const forwardAll = (weight: number, bias: number) => {
    const preds = TOY_DATA.map((pt) => {
      const z = weight * pt.x + bias;
      const yHat = useRelu ? Math.max(0, z) : z;
      const err = yHat - pt.target;
      return { ...pt, z, yHat, err, se: err * err };
    });
    const mse = preds.reduce((s, p) => s + p.se, 0) / preds.length;
    // Gradients: d(MSE)/dw and d(MSE)/db
    let gw = 0;
    let gb = 0;
    for (const p of preds) {
      const actDeriv = !useRelu || p.z > 0 ? 1 : 0;
      const dLdz = (2 / preds.length) * p.err * actDeriv;
      gw += dLdz * p.x;
      gb += dLdz;
    }
    return { preds, mse, gw, gb };
  };

  const evalCur = forwardAll(w1, b1);

  const doOneStep = () => {
    setW1((prevW) => {
      let nextW = prevW;
      setB1((prevB) => {
        const res = forwardAll(prevW, prevB);
        nextW = prevW - lr * res.gw;
        const nextB = prevB - lr * res.gb;
        setLossHistory((h) => [...h.slice(-24), res.mse]);
        setStepCount((c) => c + 1);
        return Number(nextB.toFixed(5));
      });
      return Number(nextW.toFixed(5));
    });
  };

  useEffect(() => {
    if (!autoRunning) return;
    const t = window.setInterval(() => {
      doOneStep();
    }, 320);
    return () => window.clearInterval(t);
  });

  const resetParams = () => {
    setAutoRunning(false);
    setW1(0.4);
    setB1(-0.1);
    setStepCount(0);
    setLossHistory([]);
  };

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu Deep Learning từ con số 0 trước khi chạm vào CNN & Transformer: Neuron (w·x + b), ReLU, Forward Pass, MSE Loss, Đạo hàm Gradient, Gradient Descent, Backpropagation, Learning Rate, Adam, Overfitting và Generalization."
        dataSourceNote="Mini Neural Network Playground tương tác thời gian thực trên 4 điểm khử nhiễu phần dư Δh."
        source="EDUCATIONAL_SIMULATION"
        firstSectionId="ch04a-playground"
        prerequisites={["ch00d"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Một Neuron chỉ làm 2 phép toán cực đơn giản: nhân đầu vào với Trọng số (w) rồi cộng Độ lệch (b). Nếu đoán sai, Backpropagation đo độ dốc để bước ngược chiều dốc giảm sai số xuống (Gradient Descent)!"
        technicalText="Trong 1 bước huấn luyện chuẩn: Forward → Tính MSE Loss → Backprop tính ∇w, ∇b → Optimizer (Adam) cập nhật trọng số. Epoch = duyệt hết toàn tập dữ liệu; Step = 1 minibatch (repo dùng 1,500 steps × batch 32 tự sinh)."
        researchText="Chú ý thử bật nút 'Bật ReLU ở đầu ra': khi ReLU cắt mọi giá trị âm về 0, neuron KHÔNG BAO GIỜ học được Δh < 0 cho Điểm 1 & 3 — giải thích lý do dòng 41 src/models.py cố tình KHÔNG đặt ReLU sau lớp Conv2d cuối cùng!"
      />

      <SectionCard
        id="ch04a-playground"
        title="01 · Mini Neural Network Playground: Tự xoay Trọng số & Xem Gradient Descent Bước từng Nhịp"
        subtitle="Mục tiêu: học hàm bù phần dư Δh = w·x + b sao cho MSE trên 4 điểm nhỏ nhất"
        source="EDUCATIONAL_SIMULATION"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Controls & step animation */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-4 space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2.5">
              <label>
                <span className="font-mono font-semibold">Trọng số w = {w1.toFixed(3)}</span>
                <input type="range" min={-1.2} max={1.2} step={0.02} value={w1} onChange={(e) => setW1(Number(e.target.value))} className="w-full mt-1" />
              </label>
              <label>
                <span className="font-mono font-semibold">Bias b = {b1.toFixed(3)}</span>
                <input type="range" min={-0.6} max={0.6} step={0.02} value={b1} onChange={(e) => setB1(Number(e.target.value))} className="w-full mt-1" />
              </label>
              <label>
                <span className="font-mono font-semibold">Learning rate η = {lr.toFixed(2)}</span>
                <input type="range" min={0.05} max={0.8} step={0.05} value={lr} onChange={(e) => setLr(Number(e.target.value))} className="w-full mt-1" />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={doOneStep} className="rounded-lg bg-[#0f4c81] text-white dark:bg-sky-500 dark:text-slate-950 px-3 py-1.5 font-semibold">
                +1 Bước Gradient Descent
              </button>
              <button type="button" onClick={() => setAutoRunning((v) => !v)} className="rounded-lg border border-sky-400 text-[#0f4c81] dark:text-sky-300 px-3 py-1.5 font-semibold">
                {autoRunning ? "Tạm dừng" : "Tự chạy học dần"}
              </button>
              <button type="button" onClick={resetParams} className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5">
                Đặt lại (w=0.4, b=-0.1)
              </button>
              <button
                type="button"
                onClick={() => setUseRelu((v) => !v)}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] ${useRelu ? "bg-amber-500 text-white border-amber-500" : "border-slate-300 dark:border-slate-700"}`}
              >
                {useRelu ? "Đầu ra: CÓ ReLU (bị kẹt âm!)" : "Đầu ra: Tuyến tính (Chuẩn Δh)"}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <KpiTile label="MSE Loss hiện tại" value={evalCur.mse.toFixed(5)} hint={`Sau ${stepCount} bước`} tone={evalCur.mse < 0.003 ? "good" : "bad"} />
              <KpiTile label="Gradient ∂L/∂w" value={evalCur.gw.toFixed(4)} hint={evalCur.gw > 0 ? "Phải giảm w xuống" : "Phải tăng w lên"} tone="accent" />
              <KpiTile label="Gradient ∂L/∂b" value={evalCur.gb.toFixed(4)} hint={`Bước cập nhật b ← b − η·∇b`} />
            </div>

            <KaTeXFormula
              block
              variant="highlight"
              label="Bước cập nhật trọng số Gradient Descent"
              latex={String.raw`\begin{aligned}
                w_{t+1} &= w_t - \eta\frac{\partial \mathrm{MSE}}{\partial w} \\
                &= ${w1.toFixed(3)} - ${lr}(${evalCur.gw.toFixed(3)}) = \mathbf{${(w1 - lr * evalCur.gw).toFixed(3)}}
              \end{aligned}`}
              caption="Khi đạo hàm dương thì giảm w; khi đạo hàm âm thì tăng w để kéo MSE Loss xuống đáy."
            />
          </div>

          {/* Fit curve + mini loss trace */}
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <table className="w-full divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                <thead className="bg-slate-50 dark:bg-slate-900 font-sans">
                  <tr>
                    <th className="px-2.5 py-2 text-left">Mẫu</th>
                    <th className="px-2.5 py-2 text-right">Đầu vào x</th>
                    <th className="px-2.5 py-2 text-right">Đích Δh*</th>
                    <th className="px-2.5 py-2 text-right">Dự đoán ŷ</th>
                    <th className="px-2.5 py-2 text-right">Sai số²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {evalCur.preds.map((p) => (
                    <tr key={p.label}>
                      <td className="px-2.5 py-1.5 font-sans">{p.label}</td>
                      <td className="px-2.5 py-1.5 text-right">{p.x.toFixed(2)}</td>
                      <td className="px-2.5 py-1.5 text-right text-emerald-600 dark:text-emerald-400 font-bold">{p.target.toFixed(2)}</td>
                      <td className="px-2.5 py-1.5 text-right text-[#0f4c81] dark:text-sky-300 font-bold">{p.yHat.toFixed(3)}</td>
                      <td className="px-2.5 py-1.5 text-right text-rose-600">{p.se.toFixed(5)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 text-xs">
              <div className="font-bold text-slate-700 dark:text-slate-200 mb-1">
                Đường cong Loss theo số bước Gradient Descent (Nhấp '+1 Bước' để thấy hạ dần!)
              </div>
              <svg viewBox="0 0 360 95" className="w-full h-24">
                <line x1="15" y1="80" x2="345" y2="80" className="stroke-slate-200 dark:stroke-slate-800" />
                {lossHistory.length >= 2 && (
                  <polyline
                    fill="none"
                    className="stroke-emerald-500"
                    strokeWidth="2.5"
                    points={lossHistory
                      .map((l, idx) => {
                        const x = 15 + (idx / Math.max(1, lossHistory.length - 1)) * 330;
                        const maxL = Math.max(0.05, ...lossHistory);
                        const y = 80 - (l / maxL) * 65;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(" ")}
                  />
                )}
                {lossHistory.length < 2 && (
                  <text x="180" y="48" textAnchor="middle" className="fill-slate-400 text-[11px]">
                    Bấm "Tự chạy học dần" hoặc "+1 Bước" để vẽ đường cong hội tụ Loss
                  </text>
                )}
              </svg>
            </div>
          </div>
        </div>
        <ChartReadingGuide guide={{
          howToRead: `Mỗi điểm từ trái sang phải là một lần cập nhật trọng số. Điểm càng cao thì loss càng lớn. Thang dọc tự điều chỉnh theo lịch sử.`,
          whatToLookFor: `Chạy vài bước, theo dõi độ dốc rồi đổi tốc độ học. Nếu đường đi lên hoặc dao động, thử giảm tốc độ học.`,
          takeaway: `Đường đi xuống cho thấy sai số trên ví dụ đang học giảm. Muốn biết mô hình dự đoán mẫu mới tốt đến đâu, cần đo trên tập kiểm chứng.`,
        }} />
      </SectionCard>

      <SectionCard id="ch04a-pedagogy" title="02 · Backpropagation, Adam, Overfitting & Tự kiểm tra 04A" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Backpropagation là phép truyền sai số từ đầu ra ngược về từng lớp phía trước bằng quy tắc dây chuyền (Chain Rule) để lớp nào cũng biết mình phải sửa bao nhiêu. Overfitting xảy ra khi mạng 'học thuộc lòng' cả nhiễu ngẫu nhiên của tập train mà kém khi gặp kênh mới.",
            analogy: "Giống luyện thi trắc nghiệm: làm thử (Forward) → chấm điểm sai (Loss) → xem câu nào sai lỗi ở bước nào (Backprop) → sửa cách giải (Gradient Descent). Nếu chỉ học vẹt đáp án đề cũ (Overfitting), đi thi gặp đề mới (Generalization) sẽ trượt.",
            formulaLatex: String.raw`\frac{\partial \mathcal{L}}{\partial w} = \frac{\partial \mathcal{L}}{\partial \hat{y}} \cdot \frac{\partial \hat{y}}{\partial z} \cdot \frac{\partial z}{\partial w}`,
            symbols: [
              { sym: String.raw`\eta`, desc: "Learning rate (0.001 trong src/train.py) — bước quá to gây vọt lố, quá nhỏ học chậm." },
              { sym: "Batch / Step", desc: "Repo dùng batch_size=32, 1,500 steps → 48,000 lưới kênh mới tinh từ Sionna nên hầu như không bị overfit vào 1 file cố định." },
              { sym: "Adam", desc: "Bộ tối ưu thích nghi tự chỉnh tốc độ cho từng trọng số dựa trên trung bình trượt gradient & bình phương gradient." },
            ],
            manualSteps: [
              "Với z = w·x + b, dự đoán ŷ = z, đích y* = −0.15 tại x = 0.90.",
              "Nếu w=0.4, b=−0.1 → ŷ = 0.4×0.9 − 0.1 = +0.26; sai số = 0.26 − (−0.15) = +0.41.",
              "Gradient đóng góp bởi điểm này: ∂(err²)/∂w = 2 × 0.41 × 0.90 = +0.738 → phải giảm w xuống!",
            ],
            repoEvidence: "src/train.py:L50-L68 dùng `torch.optim.Adam(model.parameters(), lr=1e-3)` + `nn.MSELoss()`.",
            pitfalls: [
              "Quên gọi `opt.zero_grad()` trước `loss.backward()` — trong PyTorch gradient sẽ bị cộng dồn sai qua các bước.",
            ],
            quiz: {
              question: "Tại sao trong kiến trúc CNN và Transformer của repo, lớp đầu ra cuối cùng dự đoán Δh KHÔNG được gắn hàm kích hoạt ReLU?",
              options: [
                "Vì ONNX không hỗ trợ ReLU",
                "Vì phần hiệu chỉnh Δh = h_true − h_LS phải nhận được cả giá trị âm lẫn dương; ReLU sẽ cắt sạch Δh < 0 về 0",
                "Vì ReLU làm tăng số tham số",
                "Vì Adam không tính được đạo hàm ReLU",
              ],
              correctIndex: 1,
              explanation: "Bạn vừa kiểm chứng ngay trong Playground ở trên: bật ReLU ở đầu ra khiến mọi điểm cần Δh < 0 bị kẹt cứng ở 0!",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Forward Pass tính dự đoán; MSE Loss đo mức sai; Backprop tính gradient; Adam cập nhật trọng số ngược chiều gradient.",
          "Vì Sionna sinh dữ liệu mới liên tục trong 1,500 bước (48,000 mẫu), mạng học khử nhiễu tổng quát thay vì học vẹt.",
        ]}
        teachBack="Học sâu thực chất là vòng lặp sửa sai liên tục: tính xem đoán lệch kênh thật bao nhiêu (MSE), lần ngược lại bằng đạo hàm xem mỗi trọng số góp sai cỡ nào (Backprop), rồi nhích nhẹ trọng số ngược chiều dốc bằng bộ tối ưu Adam."
        codeRefs={[{ path: "src/train.py:L50-L68", role: "Khởi tạo Adam, MSELoss, zero_grad(), backward(), step()" }]}
        nextStep="Chương 04B: Mở to CNN 5 lớp với ĐÚNG 28,930 trọng số ONNX THẬT và so sánh trực tiếp trước/sau ReLU!"
      />
    </div>
  );
}
