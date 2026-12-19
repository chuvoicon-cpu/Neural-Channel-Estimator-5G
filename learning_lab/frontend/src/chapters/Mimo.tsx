import { useState } from "react";
import { ChapterHeader, ChapterSummaryCard, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";

function fmtSigned(v: number, digits = 2): string {
  return v.toFixed(digits);
}

export default function Mimo() {
  const [shape, setShape] = useState<"11" | "12" | "21" | "22">("22");
  const [weights, setWeights] = useState([1, 0.3, 0.2, 1]);
  const [noise, setNoise] = useState(0.02);
  const [tx, rx] = shape.split("").map(Number);

  // Active entries of H (shape rx x tx). Row i = RX antenna, Col j = TX stream
  const [a, b, c, d] = weights.map((v, i) => (i % 2 < tx && Math.floor(i / 2) < rx ? v : 0));
  const determinant = a * d - b * c;
  const energy = a * a + b * b + c * c + d * d;

  // Singular values of H via eigenvalues of H^T H
  const largest = Math.sqrt((energy + Math.sqrt(Math.max(0, energy ** 2 - 4 * determinant ** 2))) / 2);
  const smallest = Math.min(tx, rx) === 1 ? largest : largest ? Math.abs(determinant) / largest : 0;
  const rank = largest === 0 ? 0 : smallest < 1e-10 ? 1 : Math.min(tx, rx);

  const xTx = [1, -1].slice(0, tx);
  const wNoise = [noise, -noise].slice(0, rx);
  const y = [a - b + noise, c - d - noise].slice(0, rx);

  const estimate =
    rank < tx
      ? []
      : tx === 1
        ? [(a * y[0] + c * (y[1] ?? 0)) / energy]
        : [(d * y[0] - b * y[1]) / determinant, (a * y[1] - c * y[0]) / determinant];

  const isRankDeficient = rank < tx;
  const condNum = !largest ? "Không xác định" : rank < Math.min(tx, rx) ? "\\infty" : (largest / smallest).toFixed(2);

  // Build exact dynamic LaTeX for y = H x + w
  const hMatrixLatex =
    rx === 1 && tx === 1
      ? String.raw`\begin{bmatrix} ${fmtSigned(a)} \end{bmatrix}`
      : rx === 1 && tx === 2
        ? String.raw`\begin{bmatrix} ${fmtSigned(a)} & ${fmtSigned(b)} \end{bmatrix}`
        : rx === 2 && tx === 1
          ? String.raw`\begin{bmatrix} ${fmtSigned(a)} \\ ${fmtSigned(c)} \end{bmatrix}`
          : String.raw`\begin{bmatrix} ${fmtSigned(a)} & ${fmtSigned(b)} \\ ${fmtSigned(c)} & ${fmtSigned(d)} \end{bmatrix}`;

  const xVecLatex =
    tx === 1
      ? String.raw`\begin{bmatrix} 1 \end{bmatrix}`
      : String.raw`\begin{bmatrix} 1 \\ -1 \end{bmatrix}`;

  const wVecLatex =
    rx === 1
      ? String.raw`\begin{bmatrix} ${wNoise[0] >= 0 ? "+" : ""}${fmtSigned(wNoise[0])} \end{bmatrix}`
      : String.raw`\begin{bmatrix} ${wNoise[0] >= 0 ? "+" : ""}${fmtSigned(wNoise[0])} \\ ${wNoise[1] >= 0 ? "+" : ""}${fmtSigned(wNoise[1])} \end{bmatrix}`;

  const yVecLatex =
    rx === 1
      ? String.raw`\begin{bmatrix} ${fmtSigned(y[0], 3)} \end{bmatrix}`
      : String.raw`\begin{bmatrix} ${fmtSigned(y[0], 3)} \\ ${fmtSigned(y[1], 3)} \end{bmatrix}`;

  const xHatLatex =
    estimate.length === 0
      ? String.raw`\text{Vô số nghiệm (thiếu hạng cột: } \operatorname{rank}(\mathbf{H}) = ${rank} < ${tx}\text{)}`
      : estimate.length === 1
        ? String.raw`\hat{\mathbf{x}} = \begin{bmatrix} ${fmtSigned(estimate[0], 3)} \end{bmatrix}`
        : String.raw`\hat{\mathbf{x}} = \begin{bmatrix} ${fmtSigned(estimate[0], 3)} \\ ${fmtSigned(estimate[1], 3)} \end{bmatrix}`;

  const detLatex =
    tx === rx
      ? tx === 1
        ? String.raw`\det(\mathbf{H}) = ${fmtSigned(a, 4)}`
        : String.raw`\det(\mathbf{H}) = (${fmtSigned(a)})(${fmtSigned(d)}) - (${fmtSigned(b)})(${fmtSigned(c)}) = \mathbf{${fmtSigned(determinant, 4)}}`
      : String.raw`\text{Ma trận chữ nhật } ${rx}\times ${tx} \implies \text{dùng giả nghịch đảo } \mathbf{H}^{+} = (\mathbf{H}^\top\mathbf{H})^{-1}\mathbf{H}^\top`;

  const svdLatex =
    Math.min(tx, rx) === 1
      ? String.raw`\sigma_1 = ${fmtSigned(largest, 3)}, \qquad \kappa(\mathbf{H}) = 1.00`
      : String.raw`\sigma_1 = ${fmtSigned(largest, 3)}, \quad \sigma_2 = ${fmtSigned(smallest, 3)}, \qquad \kappa(\mathbf{H}) = \frac{\sigma_1}{\sigma_2} = \mathbf{${condNum}}`;

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Trực quan hóa đại số tuyến tính đằng sau MIMO (1×1, 1×2, 2×1, 2×2): tự kéo từng phần tử ma trận kênh H để quan sát hạng (rank), định thức det(H), giá trị kỳ dị σ₁, σ₂, số điều kiện κ(H) và sự bùng nổ nhiễu của ước lượng Zero Forcing."
        dataSourceNote="Mô phỏng số thực (real-valued) để minh họa trực giác tách luồng không gian trước khi áp dụng cho kênh phức trong src/baseline.py."
        source="EDUCATIONAL_SIMULATION"
        firstSectionId="mimo-matrix"
        prerequisites={["ch00d", "ch06"]}
      />

      <SectionCard
        id="mimo-matrix"
        title="01 · Điều khiển Ma trận Kênh H (Quy ước TX × RX)"
        subtitle="Mỗi hàng là một anten thu (RX), mỗi cột ứng với một luồng phát (TX). Chọn preset hoặc kéo thanh trượt từng hệ số Hᵢⱼ."
        source="EDUCATIONAL_SIMULATION"
      >
        <div className="flex flex-wrap gap-2 mb-5 text-sm">
          {(["11", "12", "21", "22"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === shape}
              onClick={() => setShape(key)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 font-mono font-semibold transition hover:border-sky-400 aria-pressed:bg-[#0f4c81] aria-pressed:border-[#0f4c81] aria-pressed:text-white dark:aria-pressed:bg-sky-500 dark:aria-pressed:text-slate-950"
            >
              {key[0]} TX × {key[1]} RX
            </button>
          ))}
          <button
            type="button"
            className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2 text-xs sm:text-sm font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 transition"
            onClick={() => {
              setShape("22");
              setWeights([1, 1, 1, 1]);
            }}
          >
            Thử suy biến: Hai hàng trùng nhau
          </button>
          <button
            type="button"
            className="rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/70 transition"
            onClick={() => {
              setShape("22");
              setWeights([1, 0, 0, 1]);
            }}
          >
            Kênh đơn vị (I₂)
          </button>
        </div>

        <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: `repeat(${tx}, minmax(0, 1fr))` }}>
          {weights.map(
            (value, i) =>
              i % 2 < tx &&
              Math.floor(i / 2) < rx && (
                <label
                  key={i}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 bg-slate-50/80 dark:bg-slate-950/60 font-mono text-sm space-y-1.5"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-[#0f4c81] dark:text-sky-300">
                      H<sub>{Math.floor(i / 2) + 1}{i % 2 + 1}</sub>
                    </span>
                    <span className="font-bold">{value.toFixed(2)}</span>
                  </div>
                  <input
                    className="w-full"
                    type="range"
                    min="-2"
                    max="2"
                    step="0.01"
                    value={value}
                    onChange={(e) => setWeights(weights.map((v, j) => (j === i ? Number(e.target.value) : v)))}
                  />
                </label>
              )
          )}
        </div>

        <label className="block rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5 text-sm">
          <div className="flex justify-between font-medium">
            <span>Biên độ nhiễu cố định (+ε, −ε)</span>
            <span className="font-mono font-bold text-rose-600 dark:text-rose-400">ε = {noise.toFixed(2)}</span>
          </div>
          <input
            className="w-full mt-2"
            type="range"
            min="0"
            max="0.5"
            step="0.01"
            value={noise}
            onChange={(e) => setNoise(Number(e.target.value))}
          />
        </label>
      </SectionCard>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          label="Hạng của H (Rank)"
          value={`${rank} / ${tx} TX`}
          hint={isRankDeficient ? "Thiếu bậc tự do tuyến tính" : "Đủ hạng tách luồng"}
          tone={isRankDeficient ? "bad" : "good"}
        />
        <KpiTile
          label="Định thức det(H)"
          value={tx === rx ? (tx === 1 ? a : determinant).toFixed(4) : "Không vuông"}
          hint={tx === rx ? "det = 0 → suy biến hoàn toàn" : "Dùng giả nghịch đảo H⁺"}
          tone={tx === rx && Math.abs(determinant) < 0.05 ? "warn" : "accent"}
        />
        <KpiTile
          label="Giá trị kỳ dị (σ)"
          value={[largest, smallest]
            .slice(0, Math.min(tx, rx))
            .map((v) => v.toFixed(3))
            .join(", ")}
          hint="Căn bậc hai trị riêng của HᵀH"
        />
        <KpiTile
          label="Số điều kiện κ = σₘₐₓ / σₘᵢₙ"
          value={!largest ? "N/A" : rank < Math.min(tx, rx) ? "∞" : (largest / smallest).toFixed(2)}
          hint="κ càng lớn càng khuếch đại nhiễu"
          tone={rank < Math.min(tx, rx) || (smallest > 0 && largest / smallest > 10) ? "bad" : "good"}
        />
      </div>

      <SectionCard
        id="mimo-equations"
        title="02 · Phương trình Kênh Trực tiếp & Ước lượng Zero Forcing (ZF)"
        subtitle="Mọi ma trận và kết quả bên dưới cập nhật tức thì theo thanh trượt bạn đang kéo."
        source="THEORETICAL_CALCULATION"
      >
        <div className="space-y-4">
          <KaTeXFormula
            block
            label="Phương trình truyền MIMO (y = Hx + w)"
            latex={String.raw`\mathbf{y} = \mathbf{H}\mathbf{x} + \mathbf{w} \iff ${yVecLatex} = ${hMatrixLatex}${xVecLatex} + ${wVecLatex}`}
            caption={`Vector phát cố định x = [${xTx.join(", ")}]ᵀ truyền qua ma trận kênh ${rx}×${tx} và cộng nhiễu ε = ${noise.toFixed(2)}.`}
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <KaTeXFormula
              block
              label="Định thức & Điều kiện khả nghịch"
              latex={detLatex}
            />
            <KaTeXFormula
              block
              label="Phân tích Giá trị kỳ dị (SVD) & Số điều kiện"
              latex={svdLatex}
            />
          </div>

          <KaTeXFormula
            block
            variant="highlight"
            label="Kết quả tách luồng Zero Forcing (x̂ = H⁺y)"
            latex={String.raw`\hat{\mathbf{x}}_{\mathrm{ZF}} = \mathbf{H}^{+}\mathbf{y} \implies ${xHatLatex}`}
            caption={
              isRankDeficient
                ? "Thiếu hạng cột: có vô số vector phát cho cùng một tín hiệu thu khi bỏ qua nhiễu. Tăng số anten thu lên bằng số luồng phát (2×2) để khôi phục hạng."
                : "Thử bấm 'Hai hàng trùng nhau' rồi kéo H₂₂ lên 1.01 và tăng nhẹ ε: bạn sẽ thấy σ₂ rất nhỏ làm x̂ lệch vọt khỏi [1, −1]ᵀ do khuếch đại nhiễu!"
            }
          />
        </div>
      </SectionCard>
      <SectionCard id="mimo-pedagogy" title="03 · Giải thích Sâu & Tự kiểm tra 06B" source="HISTORICAL_BENCHMARK">
        <LessonFlow5G
          spec={{
            intuition: "Để giải tìm 2 luồng dữ liệu x₁, x₂ phát cùng lúc, bộ thu tuyến tính cần tối thiểu 2 anten thu độc lập (2 phương trình cho 2 ẩn). Nếu hai hàng ma trận H quá giống nhau, kênh gần suy biến và phép nghịch đảo sẽ phóng đại nhiễu dữ dội.",
            analogy: "Giống nghe 2 người cùng nói một lúc: có 2 micro đặt ở 2 góc khác nhau (MIMO 2×2) bạn tách rõ từng giọng; chỉ có 1 micro (1 RX) hoặc 2 micro dán sát khít nhau (det ≈ 0) thì chịu thua.",
            formulaLatex: String.raw`\begin{aligned}
\det(\mathbf{H}) &= H_{11}H_{22} - H_{12}H_{21} \\
\kappa(\mathbf{H}) &= \frac{\sigma_{\max}}{\sigma_{\min}}
\end{aligned}`,
            symbols: [
              { sym: String.raw`\mathrm{rank}(\mathbf{H})`, desc: "Số phương trình độc lập tuyến tính (phải ≥ số luồng phát TX)." },
              { sym: String.raw`\kappa(\mathbf{H})`, desc: "Số điều kiện đo độ nhạy với nhiễu (κ = 1 là lý tưởng, κ → ∞ là suy biến)." },
            ],
            manualSteps: [
              "Với 2 TX × 1 RX: H có 1 hàng 2 cột → rank(H) = 1 < 2 (vô số nghiệm khi bỏ qua nhiễu, thử nghiệm trong repo ghi nhận BLER 100%).",
              "Sửa thành 2 TX × 2 RX trong src/baseline.py → ở 14 dB, BLER giảm từ 0.172 (LS) xuống 0.109 (CNN).",
              "Mức giảm tương đối MIMO 2×2: (0.172 − 0.109) / 0.172 × 100% ≈ 36.6%!",
            ],
            repoEvidence: "src/baseline.py:L18-L27 cấu hình ut_array và bs_array cùng có num_cols=num_layers để đảm bảo đủ bậc tự do không gian.",
            pitfalls: [
              "Đổ lỗi cho mô hình AI khi quên cấu hình đủ số anten thu cho 2 luồng MIMO.",
              "Khẳng định tuyệt đối 1 RX không bao giờ giải được 2 TX trong mọi hệ thống (chính xác hơn là thiếu bậc tự do cho bộ tách tuyến tính ZF/LMMSE).",
            ],
            quiz: {
              question: "Trong MIMO 2×2, khi hai hàng của ma trận kênh H gần trùng nhau (det(H) rất nhỏ khác 0), điều gì xảy ra với bộ tách ZF?",
              options: [
                "Không có ảnh hưởng gì vì det ≠ 0",
                "Giá trị kỳ dị σ₂ tiến sát 0 làm số điều kiện κ rất lớn → nhiễu bị khuếch đại mạnh",
                "Hệ thống tự giảm tốc độ về 1 TX",
                "BLER giảm về 0%",
              ],
              correctIndex: 1,
              explanation: "Dù về đại số vẫn khả nghịch, σ₂ cực nhỏ làm H⁻¹ thổi bùng biên độ nhiễu theo tỷ lệ 1/σ₂.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Tách tuyến tính N luồng phát đòi hỏi tối thiểu rank(H) ≥ N (tối thiểu N anten thu với ma trận không suy biến).",
          "Sửa lỗi 1 RX → 2 RX giúp cùng mô hình CNN giảm BLER MIMO 2×2 từ 0.172 xuống 0.109 tại 14 dB (−36.6%).",
        ]}
        teachBack="MIMO là bài toán giải hệ phương trình: thiếu phương trình (2 TX × 1 RX) thì không tách được luồng; hai phương trình gần giống hệt nhau (κ lớn) thì nhiễu nhỏ bị nhân lên thành sai số lớn."
        codeRefs={[{ path: "src/baseline.py:L18-L27", role: "Cấu hình ut_array / bs_array với num_cols = num_layers" }]}
        nextStep="Chương 07: Xem mô hình ONNX phục vụ qua REST API FastAPI và các chính sách rollback O-RAN/RIC."
      />
    </div>
  );
}
