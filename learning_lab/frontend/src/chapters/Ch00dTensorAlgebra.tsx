import { useState } from "react";
import { ChapterHeader, ChapterSummaryCard, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import type { LearningDepth } from "../types";

const DIMS_SIONNA = [
  { idx: 0, name: "B (Batch)", val: 8, desc: "Số khe thời gian (mẫu) xử lý song song trong 1 lượt." },
  { idx: 1, name: "RX (Số BS)", val: 1, desc: "Số trạm thu (trong repo có 1 gNodeB)." },
  { idx: 2, name: "RX_ant (Anten thu)", val: 1, desc: "Số anten ở trạm thu (1 với SISO, tăng lên 2 cho MIMO 2×2!)." },
  { idx: 3, name: "TX (Số UE)", val: 1, desc: "Số thiết bị phát (1 điện thoại)." },
  { idx: 4, name: "Streams (Luồng)", val: 1, desc: "Số luồng dữ liệu không gian (1 hoặc 2 cho MIMO 2-layer)." },
  { idx: 5, name: "T (Symbols)", val: 14, desc: "14 ký tự OFDM trong 1 slot theo thời gian." },
  { idx: 6, name: "F (Subcarriers)", val: 48, desc: "48 sóng mang con theo tần số (4 PRBs × 12)." },
];

export function Ch00dTensorAlgebra({ depth, onDepthChange }: { depth: LearningDepth; onDepthChange: (d: LearningDepth) => void }) {
  const [batchB, setBatchB] = useState(8);
  const [rxAnt, setRxAnt] = useState(1);
  const [streams, setStreams] = useState(1);
  const [selectedDim, setSelectedDim] = useState(0);

  const flatN = batchB * rxAnt * streams;
  const transformerBatch = flatN * 14;
  const totalFloats = flatN * 2 * 14 * 48;

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu Scalar, Vector, Matrix, Tensor, Reshape, Transpose, Nhân ma trận, Hạng (Rank) và trực quan hóa pipeline biến đổi tensor 7 chiều của repository [B, RX, RX_ant, TX, streams, 14, 48] → [N, 2, 14, 48]."
        dataSourceNote="Khớp 100% logic _to_grid() và _from_grid() trong src/models.py:L16-L25 và reshape của Transformer tại L58."
        source="THEORETICAL_CALCULATION"
        firstSectionId="ch00d-ladder"
        prerequisites={["ch00b"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="1 con số là Scalar; 1 hàng số là Vector; 1 bảng chữ nhật là Matrix; xếp nhiều bảng chồng lên nhau là Tensor. Trong repo, mỗi lưới sóng 14×48 giống như một 'tấm ảnh' 2 lớp (Thực & Ảo)."
        technicalText="Sionna trả tensor phức 7 chiều [B, 1, RX_ant, 1, streams, 14, 48]. _to_grid() gộp 5 chiều đầu thành N = B×RX_ant×streams rồi tách Thực/Ảo ra trục kênh (dim=1) thành [N, 2, 14, 48]."
        researchText="Chính nhờ làm phẳng toàn bộ trục anten & stream vào N mà kiến trúc CNNChannelEstimator dùng cho SISO (N=B) tái sử dụng được nguyên xi cho MIMO 2×2 (N=B×4) mà không sửa 1 trọng số kiến trúc nào."
      />

      <SectionCard
        id="ch00d-ladder"
        title="01 · Bậc thang Hình học: Scalar → Vector → Matrix → Tensor & Rank"
        subtitle="Nhấp chọn từng chiều trong Tensor 7 chiều của Sionna để xem ý nghĩa vật lý và cách làm phẳng"
        source="THEORETICAL_CALCULATION"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-5 text-xs">
          {[
            { rank: "Bậc 0 · Scalar", ex: "42 hoặc 8.0 dB", shape: "()", desc: "1 con số đơn lẻ (ví dụ SNR = 8.0 dB hay 1 MSE)." },
            { rank: "Bậc 1 · Vector", ex: "[0.3, 0.7, ...]", shape: "(48,)", desc: "1 dãy số 1 chiều (ví dụ 48 sóng mang tại 1 symbol)." },
            { rank: "Bậc 2 · Matrix", ex: "Bảng 14 × 48", shape: "(14, 48)", desc: "1 bảng 2 chiều (14 hàng thời gian × 48 cột tần số)." },
            { rank: "Bậc 4 · Tensor", ex: "Chồng N × 2 bảng", shape: "[N, 2, 14, 48]", desc: "Đầu vào chuẩn cho CNN & ONNX Runtime trong repo." },
          ].map((c) => (
            <div key={c.rank} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3.5 space-y-1">
              <div className="font-bold text-[#0f4c81] dark:text-sky-300">{c.rank}</div>
              <div className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">shape = {c.shape}</div>
              <div className="font-mono text-[11px] text-slate-500">{c.ex}</div>
              <p className="text-slate-600 dark:text-slate-300 leading-snug pt-0.5">{c.desc}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-bold text-slate-900 dark:text-slate-100">
              Mô phỏng Biến đổi Tensor của Repo (_to_grid → CNN/Transformer → _from_grid)
            </span>
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2">
                <span>Batch B:</span>
                <select value={batchB} onChange={(e) => setBatchB(Number(e.target.value))} className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono">
                  <option value={1}>1 (Batch=1 Realtime)</option>
                  <option value={8}>8 (Fixture)</option>
                  <option value={32}>32 (Training)</option>
                </select>
              </label>
              <label className="inline-flex items-center gap-2">
                <span>RX Anten:</span>
                <select value={rxAnt} onChange={(e) => setRxAnt(Number(e.target.value))} className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono">
                  <option value={1}>1 (SISO)</option>
                  <option value={2}>2 (MIMO 2×2)</option>
                </select>
              </label>
              <label className="inline-flex items-center gap-2">
                <span>Streams:</span>
                <select value={streams} onChange={(e) => setStreams(Number(e.target.value))} className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono">
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                </select>
              </label>
            </div>
          </div>

          <div className="grid gap-1.5 grid-cols-2 sm:grid-cols-4 lg:grid-cols-7">
            {DIMS_SIONNA.map((d) => {
              const liveVal = d.idx === 0 ? batchB : d.idx === 2 ? rxAnt : d.idx === 4 ? streams : d.val;
              return (
                <button
                  key={d.idx}
                  type="button"
                  onClick={() => setSelectedDim(d.idx)}
                  className={`rounded-lg border p-2.5 text-center transition ${
                    selectedDim === d.idx
                      ? "bg-[#0f4c81] text-white border-[#0f4c81] dark:bg-sky-500 dark:text-slate-950"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-sky-400"
                  }`}
                >
                  <div className="text-[10px] opacity-80">Trục {d.idx}</div>
                  <div className="font-mono text-base font-bold">{liveVal}</div>
                  <div className="text-[10px] truncate">{d.name.split(" ")[0]}</div>
                </button>
              );
            })}
          </div>

          <div className="rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-900 p-3">
            <strong>{DIMS_SIONNA[selectedDim].name}:</strong> {DIMS_SIONNA[selectedDim].desc}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <KpiTile label="1. Sionna Complex Shape" value={`[${batchB}, 1, ${rxAnt}, 1, ${streams}, 14, 48]`} hint="Số phức (complex64)" />
            <KpiTile label="2. Sau _to_grid() (CNN / ONNX)" value={`[${flatN}, 2, 14, 48]`} hint={`${totalFloats.toLocaleString()} số float32`} tone="accent" />
            <KpiTile label="3. Transformer permute+reshape" value={`[${transformerBatch}, 48, 2]`} hint={`N×14 = ${transformerBatch} chuỗi độc lập`} tone="good" />
          </div>

          <KaTeXFormula
            block
            variant="highlight"
            label="Chuỗi biến đổi hình dạng Tensor thực tế trong src/models.py"
            latex={String.raw`\begin{aligned}
              &\underbrace{[${batchB}, 1, ${rxAnt}, 1, ${streams}, 14, 48]_{\mathbb{C}}}_{\text{Sionna } h_{\mathrm{LS}}}
              \;\xrightarrow{\text{\_to\_grid()}}\;
              \underbrace{[${flatN}, 2, 14, 48]_{\mathbb{R}}}_{\text{Đầu vào CNN / ONNX}} \\[8pt]
              &\;\xrightarrow{\text{permute + reshape}}\;
              \underbrace{[${transformerBatch}, 48, 2]_{\mathbb{R}}}_{\text{Chuỗi Transformer}}
              \;\xrightarrow{\text{\_from\_grid()}}\;
              \underbrace{[${batchB}, 1, ${rxAnt}, 1, ${streams}, 14, 48]_{\mathbb{C}}}_{\text{Phục hồi } \hat{h}}
            \end{aligned}`}
            caption="Tất cả anten thu và luồng dữ liệu được gộp phẳng vào trục batch N mà không làm mất tọa độ (symbol, subcarrier)."
          />
        </div>
      </SectionCard>

      <SectionCard id="ch00d-pedagogy" title="02 · Giải thích Rank, Nghịch đảo & Tự kiểm tra 00D" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Hạng (Rank) của ma trận là số phương trình ĐỘC LẬP thực sự mà bạn có. Để giải được 2 ẩn x₁, x₂ (MIMO 2 luồng), bạn bắt buộc cần ma trận hạng 2. Ngoài ra, Reshape/Transpose giúp đổi 'góc nhìn' tensor mà không mất 1 bit dữ liệu nào.",
            analogy: "Nếu hai tờ hóa đơn ghi cùng 1 thông tin lặp lại (tờ 2 = 2 × tờ 1) thì tuy có 2 tờ nhưng 'hạng thông tin' chỉ là 1 — vẫn không tìm ra được 2 giá trị ẩn riêng biệt.",
            formulaLatex: String.raw`\mathbf{H}^{-1} \text{ tồn tại (khả nghịch)} \iff \det(\mathbf{H}) \neq 0 \iff \operatorname{rank}(\mathbf{H}) = 2`,
            symbols: [
              { sym: "N", desc: "Batch phẳng = B × RX × RX_ant × TX × streams." },
              { sym: String.raw`\operatorname{rank}(H)`, desc: "Số chiều độc lập tuyến tính của ma trận kênh H." },
              { sym: String.raw`H^+`, desc: "Giả nghịch đảo Moore-Penrose (HᵀH)⁻¹Hᵀ dùng khi ma trận không vuông." },
            ],
            manualSteps: [
              "MIMO 2×2 với batch B=8 có h_ls.shape = (8, 1, 2, 1, 2, 14, 48).",
              "_to_grid() nhân 5 chiều đầu: N = 8 × 1 × 2 × 1 × 2 = 32.",
              "Tách Re/Im tạo tensor thực (32, 2, 14, 48); mạng chạy xong ghép lại về đúng shape ban đầu!",
            ],
            repoEvidence: "src/models.py:L16-L25 (_to_grid và _from_grid) và dòng L58 cho phép Transformer nhận mọi N và đẩy 14 symbols vào batch.",
            pitfalls: [
              "Nhầm reshape với transpose/permute: reshape xếp lại thứ tự bộ nhớ liên tiếp nếu không permute đúng trục sẽ làm xáo trộn tọa độ (symbol, subcarrier)!",
            ],
            quiz: {
              question: "Với batch B=4 trong cấu hình MIMO 2×2 (RX_ant=2, streams=2), trục N trong tensor [N, 2, 14, 48] đưa vào CNN bằng bao nhiêu?",
              options: ["4", "8", "16", "56"],
              correctIndex: 2,
              explanation: "N = B × RX_ant × streams = 4 × 2 × 2 = 16 cặp lưới (thực, ảo) chạy độc lập song song qua CNN.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Repo xử lý toàn bộ anten và stream đồng loạt bằng cách làm phẳng chúng vào trục batch N = B × RX_ant × streams.",
          "Khả năng giải tách đa luồng MIMO phụ thuộc trực tiếp vào Rank của ma trận kênh H.",
        ]}
        teachBack="Tensor trong bài toán 5G giống các xấp thẻ 2 mặt (Thực/Ảo) kích thước 14×48. Nhờ phép biến đổi _to_grid() làm phẳng tất cả các cặp anten phát–thu vào trục batch N, một mô hình CNN duy nhất chạy được cả cho 1 anten lẫn MIMO 2×2."
        codeRefs={[{ path: "src/models.py:L16-L25", role: "Toàn bộ logic chuyển đổi hình dạng tensor giữa Sionna và PyTorch/ONNX" }]}
        nextStep="Level 2 — Chương 01: Theo dõi hành trình 11 bước của 1 gói tin 5G với kiến thức nền đã nắm chắc!"
      />
    </div>
  );
}
