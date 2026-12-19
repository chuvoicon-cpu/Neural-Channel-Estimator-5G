import { ChartReadingGuide } from "../components/ChartReadingGuide";
import { useMemo, useState } from "react";
import { CheckCircle2, Cpu, Database, HelpCircle, Layers, XCircle } from "lucide-react";
import type { LabBundle } from "../types";
import { ChapterHeader, ChapterSummaryCard, CodeAccordion, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import { Story5GVisualizer } from "../components/Story5GVisualizer";

function interpBler(table: LabBundle["bler_benchmark"], snr: number, key: "baseline_ls" | "cnn" | "transformer") {
  if (snr <= table[0].snr_db) return table[0][key];
  if (snr >= table[table.length - 1].snr_db) return table[table.length - 1][key];
  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (snr >= a.snr_db && snr <= b.snr_db) {
      const t = (snr - a.snr_db) / (b.snr_db - a.snr_db);
      return a[key] + t * (b[key] - a[key]);
    }
  }
  return table[0][key];
}

const PLAIN_PIPELINE_NOTES: string[] = [
  "Đóng gói tin nhắn (0/1) thành 1 kiện hàng, thêm mã tự sửa lỗi LDPC rồi xếp lên bàn cờ 14×48 cùng các chấm mẫu thử biết trước (DM-RS).",
  "Cho sóng bay qua thành phố ảo chuẩn 3GPP (CDL-C): sóng dội vào tòa nhà bị méo biên độ + xoay pha (H), rồi cộng thêm nhiễu nền (W).",
  "Cột sóng lấy chấm mẫu thử nhận được chia cho mẫu thử gốc (cách cũ LS) để vẽ nháp bản đồ độ méo — rất nhanh nhưng lởm chởm gai nhiễu.",
  "Cắm mạng AI siêu nhẹ (~115 KB) của repo vào ngay sau bước cũ: AI nhìn cả khu vực xung quanh và cộng phần sửa Δh để lau sạch gai nhiễu.",
  "Dùng bản đồ độ méo đã làm sạch để 'vặn ngược' sóng về nguyên bản (LMMSE) và giải mã LDPC → đếm xem bao nhiêu % gói tin bị hỏng (BLER).",
  "Đóng gói AI sang ONNX chạy Web API (không cần PyTorch), đo tốc độ trên CPU và mô phỏng bộ điều khiển O-RAN tự ngắt AI khi lỗi tăng.",
];

const REPO_DECODE_CARDS = [
  {
    icon: HelpCircle,
    q: "1. Dự án này làm cái gì (và KHÔNG làm gì)?",
    a: "Giữ nguyên 99% hệ thống thu phát 5G chuẩn quốc tế. Dự án chỉ thiết kế một bộ lọc AI siêu nhẹ (~115 KB, nhỏ hơn 1 tấm ảnh chụp màn hình) gắn vào đúng 1 công đoạn: lau sạch nhiễu của bản đồ sóng (Channel Estimation) trước khi giải mã tin nhắn.",
    tone: "sky",
  },
  {
    icon: Database,
    q: "2. Dữ liệu lấy ở đâu? Sao không thấy file Excel / CSV?",
    a: "Viễn thông không có bảng Excel khách hàng như bài toán ngân hàng. Repo dùng trình giả lập vật lý sóng 5G chuẩn 3GPP là NVIDIA Sionna để tự sinh hàng chục nghìn gói sóng bay qua thành phố ảo (CDL-C) có đầy đủ tòa nhà, độ trễ và nhiễu.",
    tone: "emerald",
  },
  {
    icon: Layers,
    q: "3. Đầu vào (Input) và Đầu ra (Output) của AI là gì?",
    a: "Hãy hình dung mỗi khe thời gian 5G là 1 bức ảnh nhỏ cỡ 14 hàng (thời gian) × 48 cột (tần số) gồm 2 lớp màu (phần Thực & phần Ảo). Input = bức ảnh độ méo bị nhiễu hạt từ cách cũ LS. Output = lớp 'bút tẩy' Δh cùng cỡ 14×48 cộng vào để làm ảnh nét trở lại.",
    tone: "amber",
  },
  {
    icon: Cpu,
    q: "4. Làm sao biết AI giỏi, và repo còn làm gì nữa?",
    a: "Không chỉ đo độ giống bản đồ sóng (MSE), repo đo thẳng kết quả cuối cùng người dùng cảm nhận: trong 100 gói tin gửi đi, có bao nhiêu gói bị hỏng phải gửi lại (BLER). Ngoài ra còn thử 2 anten (MIMO 2×2), đo tốc độ thật trên CPU, làm Web API ONNX và mô phỏng O-RAN.",
    tone: "indigo",
  },
];

function PacketGrid100({
  title,
  subtitle,
  failedCount,
  accent,
}: {
  title: string;
  subtitle: string;
  failedCount: number;
  accent: "bad" | "good";
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(failedCount)));
  const okCount = 100 - clamped;
  return (
    <div
      className={`rounded-xl border p-4 space-y-3 ${
        accent === "good"
          ? "border-emerald-300/80 dark:border-emerald-800 bg-emerald-50/35 dark:bg-emerald-950/20"
          : "border-rose-300/80 dark:border-rose-900/70 bg-rose-50/35 dark:bg-rose-950/20"
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400">{subtitle}</div>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {okCount} qua
          </span>
          <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
            <XCircle className="h-3.5 w-3.5" />
            {clamped} hỏng
          </span>
        </div>
      </div>

      <div
        className="grid grid-cols-10 gap-1.5"
        role="img"
        aria-label={`${title}: ${okCount} gói thành công, ${clamped} gói hỏng trên 100 gói`}
      >
        {Array.from({ length: 100 }).map((_, i) => {
          const isFailed = i < clamped;
          return (
            <div
              key={i}
              title={isFailed ? `Gói #${i + 1}: Hỏng (phải gửi lại)` : `Gói #${i + 1}: Giao thành công ngay`}
              className={`h-4 sm:h-5 rounded-xs transition-colors ${
                isFailed
                  ? "bg-rose-500 dark:bg-rose-500/90"
                  : "bg-emerald-500/80 dark:bg-emerald-500/75"
              }`}
            />
          );
        })}
      </div>

      <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
        <span>Mỗi ô vuông = 1 gói tin (Transport Block) điện thoại gửi lên</span>
        <span className="font-mono">■ Đỏ = Hỏng · ■ Xanh = Thành công</span>
      </div>
    </div>
  );
}

export function Ch01Overview({ bundle, onNavigate }: { bundle: LabBundle; onNavigate: (id: string) => void }) {
  const [activeNode, setActiveNode] = useState(0);
  const [snrQuery, setSnrQuery] = useState(8.0);
  const node = bundle.pipeline_nodes[activeNode] ?? bundle.pipeline_nodes[0];

  const sim = useMemo(() => {
    const ls = interpBler(bundle.bler_benchmark, snrQuery, "baseline_ls");
    const cnn = interpBler(bundle.bler_benchmark, snrQuery, "cnn");
    const tr = interpBler(bundle.bler_benchmark, snrQuery, "transformer");
    const nTxLs = ls < 0.999 ? 1 / (1 - ls) : Infinity;
    const nTxCnn = cnn < 0.999 ? 1 / (1 - cnn) : Infinity;
    const nTxTr = tr < 0.999 ? 1 / (1 - tr) : Infinity;
    const savingPct = Number.isFinite(nTxLs) && Number.isFinite(nTxCnn) ? ((nTxLs - nTxCnn) / nTxLs) * 100 : 0;
    const lsFailed100 = Math.round(ls * 100);
    const cnnFailed100 = Math.round(cnn * 100);
    const rescuedPer100 = lsFailed100 - cnnFailed100;
    return { ls, cnn, tr, nTxLs, nTxCnn, nTxTr, savingPct, lsFailed100, cnnFailed100, rescuedPer100 };
  }, [bundle.bler_benchmark, snrQuery]);

  return (
    <div className="space-y-7">
      <ChapterHeader
        objective="Chưa biết gì về 5G hay AI cũng đọc hiểu ngay: xem từng bước chuyện gì xảy ra khi bạn bấm gửi 1 tin nhắn từ điện thoại lên cột sóng, vì sao sóng yếu hay bị hỏng gói, bộ lọc AI siêu nhẹ (~115 KB) trong repo này sửa đúng chỗ nào và bức tranh toàn cảnh 6 bước của dự án."
        dataSourceNote="Phần minh họa 5 bước giúp bạn nắm bản chất bằng mắt trước; toàn bộ số gói hỏng (BLER) và KPI phía dưới lấy trực tiếp từ thí nghiệm thật trên NVIDIA Sionna CDL-C (512 gói/điểm SNR) và 2 file ONNX thật trong service/artifacts/."
        source="HISTORICAL_BENCHMARK"
        firstSectionId="ch01-story"
      />

      {/* SECTION 01: ZERO-JARGON VISUAL STORY */}
      <SectionCard
        id="ch01-story"
        title="01 · Bắt đầu từ con số 0: Chuyến đi 11 giai đoạn của 1 gói tin 5G"
        subtitle="Bấm 'Tự chạy' hoặc nhấp từng giai đoạn: sơ đồ SVG là minh họa đường đi sóng, còn các con số MSE ở −2 / 8 / 14 dB đọc trực tiếp từ API ONNX Runtime của repo."
        source="REAL_ONNX_INFERENCE"
      >
        <Story5GVisualizer bundle={bundle} />
        <ChartReadingGuide guide={{
          howToRead: `Đọc sơ đồ từ điện thoại đến trạm thu. Dùng các nút bước để nối từng chặng với thao tác tương ứng trong chuỗi xử lý.`,
          whatToLookFor: `Chọn sóng yếu, rồi chuyển lần lượt qua LS, AI và giải mã. Theo dõi phần dữ liệu thay đổi ở mỗi bước.`,
          takeaway: `Hình sóng minh họa cơ chế truyền. Hãy dùng MSE để so sai số ước lượng và BLER để so lỗi sau giải mã.`,
        }} />
      </SectionCard>

      {/* SECTION 02: 60-SECOND REPO DECODER */}
      <SectionCard
        id="ch01-decode"
        title="02 · Giải mã toàn bộ Repository này trong 60 giây"
        subtitle="4 câu hỏi quan trọng nhất để một người mới mở kho mã nguồn Neural-Channel-Estimator-5G lên hiểu ngay dự án đang làm gì — không còn cảm giác mù mờ thuật ngữ."
        source="ILLUSTRATIVE_EXAMPLE"
      >
        <div className="grid gap-4 md:grid-cols-2">
          {REPO_DECODE_CARDS.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.q}
                className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2"
              >
                <div className="flex items-start gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-[#0f4c81]/10 dark:bg-sky-500/15 text-[#0f4c81] dark:text-sky-300 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug pt-1">{c.q}</h3>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pl-10">{c.a}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-4 rounded-xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/50 dark:bg-sky-950/25 p-4 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
          <strong className="text-[#0f4c81] dark:text-sky-300">Tóm tắt đúng 1 câu để nhớ suốt 9 chương:</strong>{" "}
          Điện thoại gửi tin lên cột sóng 5G bị méo do tòa nhà và nhiễu nền → cách đo độ méo cổ điển (<strong>LS</strong>) bị gai nhiễu → dự án gắn thêm một mạng <strong>CNN 115 KB</strong> vào ngay sau bước LS để lau sạch gai nhiễu → cột sóng đọc lại đúng tin nhắn nhiều hơn hẳn ở vùng sóng yếu!
        </div>
      </SectionCard>

      {/* SECTION 03: VISUAL 100-PACKET EXPERIMENT -> THEN FORMULA */}
      <SectionCard
        id="ch01-problem"
        title="03 · Nhìn tận mắt 100 gói tin gửi lên: Cách cũ vs AI khác nhau thế nào?"
        subtitle="Khi đã hiểu câu chuyện, hãy kéo thanh trượt độ mạnh sóng (SNR) bên dưới để xem trong 100 gói tin gửi lên cột sóng, bao nhiêu gói giao thành công (xanh) và bao nhiêu gói bị hỏng phải gửi lại (đỏ)."
        source="HISTORICAL_BENCHMARK"
      >
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3 mb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-800 dark:text-slate-100">
              Chọn nhanh tình huống hoặc kéo thanh trượt độ mạnh sóng (SNR):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { v: 7.5, label: "7.5 dB (Rất yếu)" },
                { v: 8.0, label: "8.0 dB (Vùng rìa tiêu biểu)" },
                { v: 9.0, label: "9.0 dB (Khá ổn)" },
              ].map((p) => (
                <button
                  key={p.v}
                  type="button"
                  onClick={() => setSnrQuery(p.v)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium border transition ${
                    Math.abs(snrQuery - p.v) < 0.05
                      ? "bg-[#0f4c81] text-white border-[#0f4c81] dark:bg-sky-500 dark:text-slate-950"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-sky-400"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block max-w-2xl text-xs">
            <div className="flex justify-between font-mono font-semibold">
              <span>Độ mạnh tín hiệu so với nhiễu (SNR — số càng nhỏ sóng càng yếu):</span>
              <span className="text-[#0f4c81] dark:text-sky-300">{snrQuery.toFixed(1)} dB</span>
            </div>
            <input
              type="range"
              min={7.0}
              max={10.0}
              step={0.1}
              value={snrQuery}
              onChange={(e) => setSnrQuery(Number(e.target.value))}
              className="w-full mt-1.5"
            />
          </label>
        </div>

        {/* Visual 100-packet comparison */}
        <div className="grid gap-4 lg:grid-cols-2 mb-4">
          <PacketGrid100
            title={`Cách cũ (LS cổ điển) ở ${snrQuery.toFixed(1)} dB`}
            subtitle="Đo độ méo bằng phép chia thô — giữ nguyên gai nhiễu"
            failedCount={sim.ls * 100}
            accent="bad"
          />
          <PacketGrid100
            title={`AI của repo (CNN 115 KB) ở ${snrQuery.toFixed(1)} dB`}
            subtitle="Lau sạch gai nhiễu trước khi giải mã tin nhắn"
            failedCount={sim.cnn * 100}
            accent="good"
          />
        </div>

        {/* Plain takeaway BEFORE math */}
        <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/25 p-3.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200 mb-4">
          <strong className="text-emerald-800 dark:text-emerald-300">Đọc bằng ngôn ngữ đời thường:</strong>{" "}
          Ở mức sóng <strong className="font-mono">{snrQuery.toFixed(1)} dB</strong>, cứ 100 gói tin điện thoại gửi lên: cách cũ làm hỏng{" "}
          <strong className="font-mono text-rose-600 dark:text-rose-400">{sim.lsFailed100} gói</strong> ({(sim.ls * 100).toFixed(1)}%), trong khi AI CNN chỉ hỏng{" "}
          <strong className="font-mono text-emerald-700 dark:text-emerald-400">{sim.cnnFailed100} gói</strong> ({(sim.cnn * 100).toFixed(1)}%){" "}
          {sim.rescuedPer100 > 0
            ? `→ AI cứu sống thêm ${sim.rescuedPer100} gói tin khỏi phải gửi đi gửi lại (tiết kiệm pin điện thoại và tránh nghẽn cột sóng)!`
            : sim.rescuedPer100 === 0
              ? "→ Khi sóng đã đủ khỏe (≥ 9.5 dB), cả hai đều truyền gần như hoàn hảo."
              : "→ Ở vùng sóng rất sạch, cách cũ đã đủ tốt."}
        </div>

        {/* KPI tiles */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-4">
          <KpiTile
            label={`Cách cũ LS @ ${snrQuery.toFixed(1)} dB`}
            value={`${(sim.ls * 100).toFixed(1)}% hỏng`}
            hint={Number.isFinite(sim.nTxLs) ? `Trung bình phải gửi ${sim.nTxLs.toFixed(2)} lần/gói` : "Hầu như mất gói hoàn toàn"}
            tone="bad"
          />
          <KpiTile
            label={`AI CNN @ ${snrQuery.toFixed(1)} dB`}
            value={`${(sim.cnn * 100).toFixed(1)}% hỏng`}
            hint={`Trung bình chỉ gửi ${sim.nTxCnn.toFixed(2)} lần/gói`}
            tone="good"
          />
          <KpiTile
            label={`AI Transformer @ ${snrQuery.toFixed(1)} dB`}
            value={`${(sim.tr * 100).toFixed(1)}% hỏng`}
            hint={`Trung bình gửi ${sim.nTxTr.toFixed(2)} lần/gói (kém CNN)`}
            tone="accent"
          />
          <KpiTile
            label="CNN giảm tổng lượt phát"
            value={Number.isFinite(sim.nTxLs) ? `${sim.savingPct >= 0 ? "-" : "+"}${Math.abs(sim.savingPct).toFixed(1)}%` : "Cứu kết nối"}
            hint="Chuẩn 10% hỏng: LS cần 8.64 dB vs CNN chỉ cần 7.99 dB"
            tone={sim.savingPct >= 0 ? "good" : "warn"}
          />
        </div>

        {/* Math formula introduced AFTER the intuition */}
        <div className="space-y-3">
          <KaTeXFormula
            block
            variant="highlight"
            label="Từ 100 ô vuông ở trên → Công thức số lần phát trung bình"
            latex={String.raw`\begin{aligned}
              \mathbb{E}[N_{\mathrm{tx}}] &= \frac{1}{1 - \mathrm{BLER}} = \frac{1}{1 - ${sim.ls.toFixed(3)}} = \mathbf{${Number.isFinite(sim.nTxLs) ? sim.nTxLs.toFixed(2) : "\\infty"}}\;\text{(LS)} \quad\text{vs}\quad \mathbf{${sim.nTxCnn.toFixed(2)}}\;\text{(CNN)} \\[6pt]
              \text{Tiết kiệm} &= \frac{\mathbb{E}[N_{\mathrm{LS}}] - \mathbb{E}[N_{\mathrm{CNN}}]}{\mathbb{E}[N_{\mathrm{LS}}]} = \mathbf{${Number.isFinite(sim.nTxLs) ? `${sim.savingPct.toFixed(1)}\\%` : "\\text{Cứu kết nối}"}}
            \end{aligned}`}
            caption="Tỷ lệ gói bị hỏng là BLER (ví dụ 0.338 = 33.8%). Tỷ lệ qua ngay lần đầu là 1 − BLER (66.2%), nên trung bình mỗi gói cần 1 / 0.662 ≈ 1.51 lần gửi."
            symbols={[
              { sym: String.raw`\mathrm{BLER}`, desc: "Tỷ lệ khối dữ liệu bị lỗi sau giải mã LDPC (từ 0 đến 1)." },
              { sym: String.raw`\mathbb{E}[N_{\mathrm{tx}}]`, desc: "Số lần truyền trung bình để giao thành công 1 gói tin." },
            ]}
          />
        </div>
        <ChartReadingGuide guide={{
          howToRead: `Mỗi ô ứng với khoảng 1% số gói. Ô đỏ là gói lỗi, ô xanh là gói qua ngay. Hai bảng dùng cùng mức SNR.`,
          whatToLookFor: `Chọn 8 dB và đếm số ô đỏ. LS có khoảng 34 ô, CNN khoảng 9 ô. Đối chiếu số chính xác trong bảng BLER.`,
          takeaway: `Các ô được làm tròn từ tỷ lệ lịch sử. Thứ tự ô đỏ chỉ giúp đếm, không biểu diễn chuỗi lỗi theo thời gian.`,
        }} />
      </SectionCard>

      {/* SECTION 04: 6-STEP PIPELINE MAP WITH PLAIN-LANGUAGE LAYER */}
      <SectionCard
        id="ch01-pipeline"
        title="04 · Bản đồ 6 bước của toàn bộ dự án: Từ tin nhắn → Bộ điều khiển O-RAN"
        subtitle="Nhấp từng bước từ 01 đến 06 để xem giải thích bằng tiếng Việt đời thường, dữ liệu vào/ra và bấm mở thẳng chương học chi tiết."
        source="ILLUSTRATIVE_EXAMPLE"
      >
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {bundle.pipeline_nodes.map((n, idx) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setActiveNode(idx)}
              className={`rounded-xl border p-3 text-left transition ${
                activeNode === idx
                  ? "border-[#0f4c81] bg-[#0f4c81] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950 shadow-sm"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-400"
              }`}
            >
              <div className="font-mono text-[10px] opacity-80">Bước {n.step}</div>
              <div className="text-xs font-bold mt-0.5 leading-snug">{n.title}</div>
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3">
          <div className="rounded-lg border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/25 p-3 text-xs leading-relaxed">
            <span className="font-bold text-emerald-800 dark:text-emerald-300">Nói nôm na bước này làm gì? </span>
            <span className="text-slate-800 dark:text-slate-200">{PLAIN_PIPELINE_NOTES[activeNode] ?? node.detail}</span>
          </div>

          <div className="grid gap-3 md:grid-cols-3 text-xs">
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] font-semibold text-slate-500">Đầu vào (Input)</div>
              <div className="font-mono font-bold mt-1 text-slate-900 dark:text-slate-100">{node.input}</div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] font-semibold text-slate-500">Đầu ra (Output)</div>
              <div className="font-mono font-bold mt-1 text-[#0f4c81] dark:text-sky-300">{node.output}</div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] font-semibold text-slate-500">Kích thước / Thông số</div>
              <div className="font-mono font-bold mt-1 text-emerald-700 dark:text-emerald-400">{node.shape}</div>
            </div>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{node.detail}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-slate-500">Mã nguồn: {node.code}</span>
            <button
              type="button"
              onClick={() => onNavigate(`ch0${Math.min(7, activeNode + 2)}`)}
              className="rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 px-3 py-1.5 font-semibold"
            >
              Mở chương chi tiết →
            </button>
          </div>
        </div>

        <div className="mt-4">
          <CodeAccordion path="src/baseline.py" start={1} end={65} />
        </div>
      </SectionCard>

      {/* SECTION 05: PEDAGOGY & SELF-CHECK */}
      <SectionCard id="ch01-pedagogy" title="05 · Củng cố lại kiến thức & Câu hỏi Tự kiểm tra Chương 01" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition:
              "Khi bạn gọi video hay gửi ảnh ở rìa vùng phủ sóng, sóng điện thoại dội qua nhiều tòa nhà đến cột sóng trễ pha nhau và dính nhiễu nền. Cột sóng cần đoán đúng độ méo của không khí (Ước lượng kênh — Channel Estimation) để 'giải méo' lại tin nhắn gốc. Nếu đoán sai, gói tin bị hỏng và phải gửi lại — gây lag và tốn pin.",
            analogy:
              "Hãy tưởng tượng bạn đọc chữ qua một tấm kính bị nhòe nước mưa. Ước lượng kênh giống như vẽ lại bản đồ các giọt nước trên tấm kính đó để biết cần chỉnh nét thế nào. Cách cổ điển LS chỉ soi từng vài giọt lẻ nên dính đầy nhiễu gai, còn mạng CNN nhìn cả vùng kính xung quanh để lau sạch bản đồ độ méo.",
            formulaLatex: String.raw`\mathrm{BLER} = \frac{\text{Số gói tin (Transport Block) bị lỗi}}{\text{Tổng số gói tin gửi đi}}, \qquad \mathbb{E}[N_{\mathrm{tx}}] = \frac{1}{1 - \mathrm{BLER}}`,
            symbols: [
              { sym: String.raw`\mathrm{BLER}`, desc: "Tỷ lệ gói tin bị lỗi sau khi giải mã LDPC (từ 0 = không lỗi đến 1 = hỏng 100%)." },
              { sym: String.raw`\mathbb{E}[N_{\mathrm{tx}}]`, desc: "Số lần điện thoại phải gửi trung bình để giao trót lọt 1 gói tin." },
              { sym: String.raw`\mathrm{SNR}`, desc: "Độ mạnh của tín hiệu so với nhiễu nền (đơn vị dB — số càng lớn sóng càng sạch)." },
              { sym: String.raw`0.6\text{ dB}`, desc: "Độ lợi biên (Margin gain) tại mốc 10% lỗi: AI CNN đạt chuẩn ở 7.99 dB, trong khi cách cũ LS cần tới 8.64 dB." },
            ],
            manualSteps: [
              "Tại vùng sóng yếu 8.0 dB trên kênh thành phố CDL-C, thí nghiệm đo được: Cách cũ LS hỏng 33.8% (0.338), AI CNN chỉ hỏng 9.4% (0.094).",
              "Với LS: 66.2% gói qua ngay → số lần gửi trung bình = 1 / (1 − 0.338) = 1 / 0.662 = 1.51 lần/gói.",
              "Với AI CNN: 90.6% gói qua ngay → số lần gửi trung bình = 1 / (1 − 0.094) = 1 / 0.906 = 1.10 lần/gói.",
              "Tổng số lần phát giảm đi = (1.51 − 1.10) / 1.51 = 26.9% (~27% ít lượt phát hơn trên mạng!).",
            ],
            repoEvidence:
              "Mọi con số đều sinh từ chuỗi chuẩn 3GPP 5G NR PUSCH trong NVIDIA Sionna 2.0 (src/baseline.py, src/evaluate.py), giữ nguyên bộ phát, mã sửa lỗi LDPC và bộ dò LMMSE.",
            pitfalls: [
              "Nhầm giữa 'giảm 27% tổng số lần truyền' (1.51 → 1.10) với 'giảm 27% số lần truyền lại' (phần phải gửi lại thực tế giảm từ 0.51 xuống 0.10, tức giảm ~80% số lượt retry!).",
              "Nghĩ rằng AI luôn thắng ở mọi mức sóng: ở vùng sóng cực sạch (14–20 dB), cách cũ LS vốn gần như hoàn hảo, còn AI train dải rộng vẫn có sàn lỗi dư rất nhỏ (xem Chương 05).",
            ],
            quiz: {
              question: "Tại sao dự án chọn gắn AI như một 'bộ lọc khử nhiễu cắm thêm' (drop-in) vào đúng bước ước lượng kênh, thay vì dùng 1 mạng AI khổng lồ thay thế toàn bộ cột sóng 5G?",
              options: [
                "Vì không biết cách huấn luyện bộ giải mã LDPC",
                "Để giữ nguyên vật lý & chuẩn 5G NR (OFDM, LDPC, LMMSE), đo chính xác đóng góp của AI, giữ model siêu nhẹ (~115 KB) và dễ tắt về cách cũ an toàn khi cần",
                "Vì PyTorch chỉ hỗ trợ tối đa 1 module",
                "Để tăng dung lượng file ONNX cho giống sản phẩm lớn",
              ],
              correctIndex: 1,
              explanation: "Thay đúng 1 khối ước lượng kênh theo đúng giao diện chuẩn của Sionna giúp chứng minh rõ AI đóng góp bao nhiêu, giữ mô hình siêu gọn (~115 KB) và cho phép hệ thống O-RAN quay về cách cũ LS bất cứ lúc nào nếu gặp sự cố.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Toàn bộ bài toán tóm gọn trong 1 việc: khi sóng điện thoại bay qua thành phố bị méo và dính nhiễu, AI (~115 KB) giúp lau sạch bản đồ độ méo của cách cũ LS trước khi cột sóng giải mã tin nhắn.",
          "Ở vùng rìa phủ sóng (8.0 dB), AI CNN giảm số gói tin bị hỏng từ ~34/100 gói xuống chỉ còn ~9/100 gói — tiết kiệm ~27% tổng số lần phải phát sóng.",
          "Dự án giữ nguyên 99% chuẩn 5G NR (Sionna 2.0) để đảm bảo minh bạch khoa học và cho phép bật/tắt AI an toàn.",
        ]}
        teachBack="Khi bạn gửi tin nhắn 5G ở nơi sóng yếu, sóng dội vào tòa nhà và dính nhiễu nên cột sóng khó đọc đúng bit gốc. Thay vì đập đi xây lại toàn bộ trạm 5G, dự án này giữ nguyên chuẩn 5G và chỉ gắn thêm một bộ lọc AI nhỏ gọn khoảng 115 KB ngay sau bước đo sóng cũ (LS) để lau sạch nhiễu — nhờ đó ở mức sóng 8 dB, tỷ lệ gói tin bị hỏng giảm từ 34% xuống còn 9%."
        codeRefs={[
          { path: "src/baseline.py:L10-L45", role: "build_link() & ebno_to_no(): dựng đường truyền 5G NR PUSCH chuẩn 3GPP CDL-C" },
          { path: "src/models.py:L6-L62", role: "CNNChannelEstimator & TransformerChannelEstimator — bộ lọc AI cắm thêm" },
          { path: "service/app.py:L73-L120", role: "REST API /v1/estimate & /v1/demo/{bucket} chạy bằng ONNX Runtime" },
        ]}
        nextStep="Chương 02: Mở to 'bàn cờ sóng' OFDM 14×48 để xem tận mắt bản đồ độ méo thật từ Sionna trông như thế nào (có hình vẽ số phức Re/Im cực trực quan)."
      />
    </div>
  );
}
