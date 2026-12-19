import { useMemo, useState } from "react";
import { ChapterHeader, ChapterSummaryCard, DepthNotice, KpiTile, SectionCard } from "../components/SharedUI";
import { KaTeXFormula } from "../components/KaTeXFormula";
import { LessonFlow5G } from "../components/LessonFlow5G";
import { PlotlyChart } from "../components/PlotlyChart";
import type { LearningDepth } from "../types";

export function Ch02cMultipath({ depth, onDepthChange, dark = false }: { depth: LearningDepth; onDepthChange: (d: LearningDepth) => void; dark?: boolean }) {
  const [nPaths, setNPaths] = useState(3);
  const [delayNs, setDelayNs] = useState(100);
  const [speedMs, setSpeedMs] = useState(3.0);
  const [isNlos, setIsNlos] = useState(true);

  const carrierGhz = 3.5;
  const speedKmh = speedMs * 3.6;
  const maxDopplerHz = (speedMs / 3e8) * (carrierGhz * 1e9);
  const coherenceTimeMs = maxDopplerHz > 0 ? (0.423 / maxDopplerHz) * 1000 : 999;
  const coherenceBwMhz = delayNs > 0 ? 1 / (5 * (delayNs * 1e-9)) / 1e6 : 999;

  const sim = useMemo(() => {
    const scs = Array.from({ length: 48 }, (_, i) => i);
    const paths = [
      { gain: isNlos ? 0.55 : 0.9, tauNs: 0, phi0: 0.2 },
      { gain: 0.48, tauNs: delayNs * 0.45, phi0: 1.7 },
      { gain: 0.38, tauNs: delayNs * 1.0, phi0: 2.9 },
      { gain: 0.25, tauNs: delayNs * 1.65, phi0: 0.9 },
      { gain: 0.18, tauNs: delayNs * 2.1, phi0: 2.2 },
    ].slice(0, nPaths);

    // Subcarrier spacing normalized (30 kHz across 48 SCs -> ~1.44 MHz observation window to make fading dips vivid!)
    const fBaseHz = 150e3;
    const hMag: number[] = [];
    for (const fIdx of scs) {
      let re = 0;
      let im = 0;
      for (const p of paths) {
        const angle = -2 * Math.PI * (fIdx * fBaseHz) * (p.tauNs * 1e-9) + p.phi0;
        re += p.gain * Math.cos(angle);
        im += p.gain * Math.sin(angle);
      }
      hMag.push(Number(Math.hypot(re, im).toFixed(4)));
    }
    return { scs, paths, hMag };
  }, [nPaths, delayNs, isNlos]);

  return (
    <div className="space-y-6">
      <ChapterHeader
        objective="Hiểu vì sao kênh vô tuyến có những 'hõm suy hao sâu' (frequency-selective fading): trực quan hóa Đa đường (LOS/NLOS), Trễ truyền (Delay Spread), Giao thoa cộng/triệt tiêu, Doppler (0–3 m/s = 10.8 km/h), Coherence Bandwidth/Time và phân biệt mô phỏng sư phạm với chuẩn CDL-C."
        dataSourceNote="Mô phỏng sư phạm đa đường 1–5 tia phản xạ (tổng hợp hàm truyền H(f) = Σ α_l·e^{-j2πfτ_l}); tách biệt với chuẩn 3GPP CDL-C 23 cụm tia đầy đủ trong Sionna."
        source="EDUCATIONAL_SIMULATION"
        firstSectionId="ch02c-sim"
        prerequisites={["ch02b"]}
        depth={depth}
        onDepthChange={onDepthChange}
      />

      <DepthNotice
        depth={depth}
        basicText="Khi 2 tia sóng dội tường đến cột sóng đúng lúc ngược pha nhau (1 tia đỉnh, 1 tia đáy), chúng triệt tiêu làm sóng tụt hõm ở tần số đó! Khi 1 tia đi thẳng (LOS) bị che chắn bởi tòa nhà, ta gọi là NLOS (đúng kịch bản CDL-C của repo)."
        technicalText="Độ trải trễ σ_τ = 100 ns quy định Băng thông kết hợp B_c ≈ 1/(5σ_τ) = 2 MHz. Tốc độ tối đa 3.0 m/s ở 3.5 GHz tạo dịch Doppler f_D = v·f_c/c = 35 Hz → Thời gian kết hợp T_c ≈ 12.1 ms (dài hơn 12 slot 15 kHz)."
        researchText="Phát hiện kiểm toán từ docs/repo-analysis.vi.md:L19: Mã nguồn src/baseline.py:L32 đặt min_speed=0.0, max_speed=3.0 (đơn vị của Sionna là m/s → 10.8 km/h!), trong khi README tóm tắt là '3 km/h'."
      />

      <SectionCard
        id="ch02c-sim"
        title="01 · Multipath Channel Simulator: Giao thoa Cộng/Triệt tiêu & Đáp ứng Kênh"
        subtitle="Chỉnh số tia phản xạ, Delay Spread (ns), LOS/NLOS và tốc độ di chuyển (m/s) để thấy ngay hõm fading theo tần số"
        source="EDUCATIONAL_SIMULATION"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3.5 text-xs mb-4">
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Số tia phản xạ:</span><span>{nPaths} tia</span></div>
            <input type="range" min={1} max={5} step={1} value={nPaths} onChange={(e) => setNPaths(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Delay spread (τ):</span><span>{delayNs} ns</span></div>
            <input type="range" min={20} max={350} step={20} value={delayNs} onChange={(e) => setDelayNs(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono font-semibold"><span>Tốc độ UE (v):</span><span>{speedMs.toFixed(1)} m/s ({speedKmh.toFixed(1)} km/h)</span></div>
            <input type="range" min={0} max={30} step={0.5} value={speedMs} onChange={(e) => setSpeedMs(Number(e.target.value))} className="w-full mt-1.5" />
          </label>
          <label className="block">
            <span className="font-semibold">Tầm nhìn tới trạm (LOS vs NLOS)</span>
            <select value={isNlos ? "nlos" : "los"} onChange={(e) => setIsNlos(e.target.value === "nlos")} className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5">
              <option value="nlos">NLOS — Bị tòa nhà che (Giống CDL-C)</option>
              <option value="los">LOS — Nhìn thẳng cột sóng</option>
            </select>
          </label>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <PlotlyChart
            dark={dark}
            height={300}
            data={[
              {
                type: "bar",
                name: "Biên độ tia phản xạ |α_l|",
                x: sim.paths.map((p) => `${p.tauNs.toFixed(0)} ns`),
                y: sim.paths.map((p) => p.gain),
                marker: { color: "#0f4c81" },
              },
            ]}
            layout={{
              title: "Channel Impulse Response (CIR) — Các tia tới theo độ trễ (ns)",
              xaxis: { title: "Độ trễ đường truyền τ (ns)" },
              yaxis: { title: "Độ mạnh tia |α_l|", range: [0, 1] },
            }}
            guide={{
              howToRead: "Mỗi cột là một tia sóng phản xạ đến trạm thu tại thời điểm τ (phần tỷ giây) với độ mạnh giảm dần.",
              whatToLookFor: "Tăng Delay Spread từ 20 ns → 300 ns và quan sát biểu đồ bên phải: các tia cách xa nhau làm đường cong tần số nhấp nhô nhanh gấp bội!",
              takeaway: "Khi chỉ có 1 tia duy nhất (flat fading), kênh phẳng lì; có ≥2 tia đến lệch thời gian → tạo ngay frequency-selective fading.",
            }}
          />

          <PlotlyChart
            dark={dark}
            height={300}
            data={[
              {
                type: "scatter",
                mode: "lines+markers",
                name: "|H(f)|",
                x: sim.scs,
                y: sim.hMag,
                line: { color: "#10b981", width: 2.5 },
                marker: { size: 4 },
              },
            ]}
            layout={{
              title: "Channel Frequency Response |H(f)| — Hõm suy hao chọn lọc tần số",
              xaxis: { title: "Chỉ số sóng mang con (0 → 47)" },
              yaxis: { title: "Biên độ kênh |H(f)|" },
            }}
            guide={{
              howToRead: "Biểu diễn độ mạnh sóng theo trục tần số. Chỗ vọt cao là giao thoa cộng; chỗ sụt sâu là giao thoa triệt tiêu.",
              whatToLookFor: "Khi ở hõm sâu (deep fade), tỉ số tín hiệu trên nhiễu bị kéo tụt đột ngột, dễ hỏng giải mã nếu ước lượng kênh không chính xác.",
              takeaway: "Sự biến thiên mượt nhưng có quy luật này chính là 'dấu vân tay vật lý' để CNN 3×3 nhận diện nhiễu trắng AWGN!",
            }}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mt-4">
          <KpiTile label="Coherence Bandwidth (B_c)" value={`${coherenceBwMhz.toFixed(2)} MHz`} hint={`≈ 1 / (5 × ${delayNs} ns)`} tone="accent" />
          <KpiTile label="Dịch Doppler cực đại (f_D)" value={`${maxDopplerHz.toFixed(1)} Hz`} hint={`Ở v=${speedMs.toFixed(1)} m/s (${speedKmh.toFixed(1)} km/h), 3.5 GHz`} />
          <KpiTile label="Coherence Time (T_c)" value={`${coherenceTimeMs.toFixed(1)} ms`} hint="Kênh biến thiên chậm hay nhanh theo thời gian" tone="good" />
          <KpiTile label="Chuẩn Repo (CDL-C)" value="100 ns · 0–3 m/s" hint="3 m/s = 10.8 km/h (NLOS đô thị)" />
        </div>

        <div className="mt-4">
          <KaTeXFormula
            block
            label="Hàm truyền đa đường, dịch Doppler & Băng thông kết hợp"
            latex={String.raw`\begin{aligned}
              H(f) &= \sum_{l=1}^{L} \alpha_l\, e^{-j(2\pi f \tau_l - \varphi_l)} \\[6pt]
              f_D &= \frac{v\cdot f_c}{c} = \mathbf{${maxDopplerHz.toFixed(1)}\text{ Hz}}, \qquad B_c \approx \frac{1}{5\sigma_\tau} = \mathbf{${coherenceBwMhz.toFixed(2)}\text{ MHz}}
            \end{aligned}`}
            caption="Ở v = 3.0 m/s (10.8 km/h) và f_c = 3.5 GHz, f_D ≈ 35 Hz nên kênh biến đổi rất mượt theo 14 OFDM symbols."
          />
        </div>
      </SectionCard>

      <SectionCard id="ch02c-pedagogy" title="02 · Giải thích Sâu & Tự kiểm tra 02C" source="THEORETICAL_CALCULATION">
        <LessonFlow5G
          spec={{
            intuition: "Sóng không chỉ bay thẳng: nó đập nhà, đập xe tạo nhiều tia đến trễ khác nhau (sinh fading theo tần số), và khi điện thoại di chuyển thì góc pha thay đổi theo thời gian (Doppler).",
            analogy: "Giống đứng trong hang động hô một tiếng: bạn nghe cả giọng gốc lẫn tiếng vọng trễ. Chỗ nào hai tiếng gặp cùng đỉnh thì to gấp đôi, chỗ nào ngược pha thì im bặt.",
            formulaLatex: String.raw`\begin{aligned}
B_c &\approx \frac{1}{5\sigma_\tau}, \qquad f_D = \frac{v \cdot f_c}{c} \\
T_c &\approx \frac{0.423}{f_D}
\end{aligned}`,
            symbols: [
              { sym: String.raw`\sigma_\tau`, desc: "Độ trải trễ kênh (RMS delay spread, mặc định 100 ns trong CDL-C của repo)." },
              { sym: "f_D", desc: "Dịch tần Doppler cực đại (Hz), tỷ lệ thuận với tốc độ di chuyển v (m/s)." },
            ],
            manualSteps: [
              "Với σ_τ = 100 ns → B_c ≈ 1/(5 × 100×10⁻⁹) = 2.0 MHz (rộng hơn lưới 4 PRB = 720 kHz → kênh mượt theo tần số!).",
              "Với v = 3.0 m/s (= 10.8 km/h) và f_c = 3.5 GHz → f_D = (3.0 × 3.5×10⁹)/(3×10⁸) = 35 Hz.",
              "T_c ≈ 0.423 / 35 Hz ≈ 12.1 ms (dài gấp ~12 lần 1 slot 5G = 1 ms → kênh cực mượt theo 14 symbol!).",
            ],
            repoEvidence: "src/baseline.py:L28-L34 cấu hình CDL(model='C', delay_spread=100e-9, min_speed=0.0, max_speed=3.0).",
            pitfalls: [
              "Đọc nhầm max_speed=3.0 thành 3 km/h — Sionna dùng đơn vị m/s, tức 3.0 × 3.6 = 10.8 km/h!",
              "Nhầm widget mô phỏng đa đường 3–4 tia với mô hình kênh chuẩn 3GPP CDL-C đầy đủ dùng trong benchmark.",
            ],
            quiz: {
              question: "Vì sao B_c = 2.0 MHz và T_c = 12.1 ms trong cấu hình repo lại có lợi lớn cho CNN 2D?",
              options: [
                "Vì kênh thay đổi loạn xạ ở mọi ô",
                "Vì kênh biến đổi mượt hơn nhiều so với lưới 720 kHz × 1 ms, giúp CNN 3×3 dễ tách bề mặt kênh mượt ra khỏi nhiễu ngẫu nhiên",
                "Vì nó loại bỏ hoàn toàn nhiễu AWGN",
                "Vì không cần dùng DM-RS nữa",
              ],
              correctIndex: 1,
              explanation: "Độ tương quan 2D cao của kênh thật trái ngược hoàn toàn với nhiễu nhiệt độc lập từng ô, tạo cơ hội vàng cho Conv2d 3×3 khử nhiễu.",
            },
          }}
        />
      </SectionCard>

      <ChapterSummaryCard
        takeaways={[
          "Các tia sóng dội tòa nhà cộng/triệt tiêu nhau theo tần số tạo ra các hõm suy hao (frequency-selective fading).",
          "Tốc độ trong src/baseline.py là 0.0–3.0 m/s (tương đương 10.8 km/h ở 3.5 GHz), tạo kênh tương đối mượt theo 14 OFDM symbols — lợi thế lớn cho CNN 2D.",
        ]}
        teachBack="Đa đường làm sóng đến cột thu gồm nhiều bản sao trễ nhau: chỗ cùng pha thì khuếch đại, chỗ ngược pha thì triệt tiêu tạo hõm sâu. Nhưng vì người đi bộ/xe chạy chậm (≤ 10.8 km/h trong repo), hình dáng các hõm này thay đổi rất mượt từ symbol này sang symbol kế tiếp."
        codeRefs={[{ path: "src/baseline.py:L28-L34", role: "CDL(model='C', delay_spread=100e-9, min_speed=0.0, max_speed=3.0)" }]}
        nextStep="Chương 02D: Xem lưới tài nguyên 14×48 và kênh CDL-C THẬT của Sionna qua 3 fixture low/mid/high.npz!"
      />
    </div>
  );
}
