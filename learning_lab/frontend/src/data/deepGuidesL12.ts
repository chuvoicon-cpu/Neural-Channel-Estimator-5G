import type { DeepGuideEntry } from "./deepGuidesTypes";

export const DEEP_GUIDES_L12: Record<string, DeepGuideEntry> = {
  ch00a: {
    chapterId: "ch00a",
    headline: "Tất cả dữ liệu 5G bay trong không khí đều là sóng hình sin cộng thêm nhiễu",
    problem:
      "Điện thoại của bạn muốn gửi các bit 0 và 1 tới trạm gốc 5G mà không có dây cáp nối giữa hai bên. Trong không gian mở, thứ duy nhất đi được ở tốc độ ánh sáng là sóng điện từ dao động liên tục. Vì vậy, trước khi hiểu AI hay ước lượng kênh, bạn phải nhìn được ba nút điều khiển của một con sóng: độ cao (biên độ A), nhịp rung nhanh hay chậm (tần số f), và thời điểm bắt đầu sớm hay trễ (góc pha φ).",
    withoutIt:
      "Nếu không nắm chắc biên độ, tần số và pha, các khái niệm ở chương sau như 'méo biên độ', 'xoay pha do dội tường' hay 'nhiễu làm sai bit' sẽ chỉ là những từ vựng trừu tượng. Khi gặp bài toán kênh 5G bị suy giảm mạnh ở một vài tần số, bạn sẽ không hình dung được vì sao đầu thu phải liên tục đo lại sóng.",
    mechanism: [
      {
        title: "Biến dữ liệu số thành thông số sóng",
        detail: "Mỗi nhóm bit 0/1 được ánh xạ thành một độ cao A và góc pha φ cụ thể của sóng mang tần số f.",
        ioTag: "Bits 0/1 → (A, f, φ)",
      },
      {
        title: "Ghép lên sóng mang cao tần 3.5 GHz",
        detail: "Sóng 3.5 GHz (băng tần n78 trong repo) đóng vai trò xe chở hàng, giúp anten chỉ dài vài cm vẫn phát xạ hiệu quả.",
        ioTag: "CARRIER_FREQUENCY = 3.5e9 Hz",
      },
      {
        title: "Sóng lan truyền & cộng nhiễu nền",
        detail: "Trên đường đi, biên độ bị giảm dần, pha bị trễ do quãng đường, và nhiễu nhiệt điện tử W(t) cộng thẳng lên dạng sóng.",
        ioTag: "x(t) → y(t) = h·x(t) + W(t)",
      },
      {
        title: "Lấy mẫu ở đầu thu để đọc lại số",
        detail: "Bộ thu đo biên độ và pha tại đúng thời điểm lấy mẫu, biến sóng liên tục thành các con số để máy tính và AI xử lý.",
        ioTag: "y(t) → mẫu rời rạc y[n]",
      },
    ],
    workedScenario:
      "Lấy đúng tần số sóng mang 5G của repository tại src/baseline.py: CARRIER_FREQUENCY = 3.5 GHz (tức 3.5 × 10⁹ dao động mỗi giây) và tốc độ ánh sáng c = 3 × 10⁸ m/s.",
    workedSteps: [
      {
        label: "Bước 1 · Tính chu kỳ lặp của một vòng sóng",
        latex: String.raw`T = \frac{1}{f} = \frac{1}{3.5 \times 10^9\ \mathrm{Hz}} \approx 0.286\ \mathrm{ns}`,
        meaning: "Chỉ trong 0.286 phần tỷ giây, sóng 5G đã hoàn thành một vòng lên-xuống trọn vẹn.",
      },
      {
        label: "Bước 2 · Tính bước sóng trong không khí",
        latex: String.raw`\lambda = \frac{c}{f} = \frac{3 \times 10^8}{3.5 \times 10^9} \approx 0.0857\ \mathrm{m} = 8.57\ \mathrm{cm}`,
        meaning: "Mỗi đỉnh sóng cách đỉnh kế tiếp khoảng 8.57 cm — đó là lý do anten trạm phát 5G nhỏ hơn hẳn anten đài FM.",
      },
      {
        label: "Bước 3 · Hệ quả khi lệch quãng đường chỉ nửa bước sóng",
        latex: String.raw`\begin{aligned}
\Delta d &= \frac{\lambda}{2} \approx 4.29\ \mathrm{cm} \\
\Delta \varphi &= \frac{2\pi \Delta d}{\lambda} = \pi\ \mathrm{rad} = 180^\circ
\end{aligned}`,
        meaning: "Bạn chỉ cần dịch điện thoại khoảng 4.3 cm, sóng phản xạ đã quay ngược pha 180° và tự triệt tiêu với sóng đi thẳng — sinh ra hiện tượng rớt sóng cục bộ (fading).",
      },
    ],
    exploreTasks: [
      "Trong simulator bên dưới, giữ nguyên Thời gian, kéo Tần số từ 1 Hz lên 4 Hz rồi đếm số đỉnh sóng tăng đúng gấp 4 lần.",
      "Đổi Góc pha từ 0° sang 180°: quan sát đỉnh sóng lật thành đáy sóng (ngược dấu) dù biên độ và tần số không hề đổi.",
      "Tăng Biên độ nhiễu W lên cao ở chế độ Digital: các mẫu gần mức 0 dễ nhảy sai dấu, mô phỏng trực tiếp lỗi bit.",
    ],
    faqs: [
      {
        q: "Tại sao 5G không dùng tần số thấp hơn như 700 MHz để xuyên tường tốt hơn?",
        a: "Sóng 700 MHz xuyên tường xa hơn thật, nhưng băng thông khả dụng rất hẹp nên khó đạt tốc độ cao. Băng 3.5 GHz (n78) cân bằng giữa độ phủ và băng thông rộng, là cấu hình phổ biến nhất cho mạng 5G thương mại và được repo dùng làm mặc định.",
      },
      {
        q: "Nếu hai sóng có cùng biên độ và tần số nhưng lệch pha 180° gặp nhau thì sao?",
        a: "Khi đỉnh của sóng này chồng đúng đáy của sóng kia, tổng biên độ gần như bằng 0 (giao thoa triệt tiêu). Đây là nguyên nhân vật lý sâu xa khiến đầu thu 5G phải ước lượng kênh cho từng vị trí thời gian và tần số.",
      },
      {
        q: "Sóng Analog và tín hiệu Digital trong simulator khác nhau thế nào?",
        a: "Analog biểu diễn biên độ liên tục theo thời gian, còn Digital chỉ quan tâm tới ngưỡng quyết định (trong demo là dấu dương/âm → bit 1/0) sau khi lấy mẫu. Nhờ lượng tử hóa thành bit, tín hiệu số sửa được sai số nhỏ tốt hơn tín hiệu tương tự.",
      },
    ],
    repoBridge:
      "Hằng số CARRIER_FREQUENCY = 3.5e9 tại src/baseline.py:L7 chi phối toàn bộ mô hình anten và kênh CDL-C. Sang Chương 00B, ta gói gọn cả Biên độ A và Góc pha φ vào một con số phức duy nhất.",
  },

  ch00b: {
    chapterId: "ch00b",
    headline: "Số phức gộp cả độ mạnh (biên độ) lẫn độ trễ (góc pha) thành một mũi tên trên mặt phẳng I/Q",
    problem:
      "Mỗi khi sóng 5G đập vào tường hoặc nhà cao tầng, nó vừa bị yếu đi (nhân biên độ), vừa bị trễ thời gian (xoay góc pha). Nếu viết riêng lẻ hai phương trình lượng giác sin và cos cho mỗi thao tác, việc tính toán cho 672 ô lưới 5G sẽ trở nên cực kỳ rườm rà và dễ nhầm dấu. Kỹ sư viễn thông giải quyết triệt để bằng số phức z = I + jQ.",
    withoutIt:
      "Bạn sẽ không thể đọc hiểu phương trình lõi Y = H·X + W, không hiểu tại sao ước lượng kênh LS phải nhân với số phức liên hợp X*, và không hiểu vì sao mạng CNN/Transformer trong repo lại có đúng 2 kênh đầu vào [Re, Im].",
    mechanism: [
      {
        title: "Trải sóng thành cặp tọa độ (I, Q)",
        detail: "I (In-phase, phần thực) là trục ngang cos; Q (Quadrature, phần ảo) là trục dọc sin lệch nhau đúng 90°.",
        ioTag: "(A, φ) ↔ z = a + jb",
      },
      {
        title: "Độ dài là biên độ, góc là pha",
        detail: "Khoảng cách từ gốc (0,0) tới đầu mũi tên là |z| = √(a² + b²); góc nghiêng so với trục ngang dương là θ = atan2(b, a).",
        ioTag: "Polar: |z| ∠ θ",
      },
      {
        title: "Nhân số phức = Phóng to/nhỏ + Xoay góc",
        detail: "Thay vì dùng công thức cộng sin/cos phức tạp, chỉ cần nhân z₁·z₂: độ dài nhân nhau, góc pha tự động cộng nhau.",
        ioTag: "Y = H · X (méo kênh)",
      },
      {
        title: "Chia số phức = Khôi phục bằng liên hợp",
        detail: "Muốn hủy phép xoay góc của X, ta nhân với số phức liên hợp X* = a − jb (quay ngược đúng góc −θ) rồi chia |X|².",
        ioTag: "H_LS = Y·X* / |X|²",
      },
    ],
    workedScenario:
      "Giả sử kênh truyền có hệ số H = 0.6 + 0.8j và bộ phát gửi ký tự hoa tiêu QPSK chuẩn hóa X = 0.707 + 0.707j (|X| = 1, góc 45°). Bỏ qua nhiễu để nhìn rõ phép quay pha.",
    workedSteps: [
      {
        label: "Bước 1 · Đổi H sang dạng cực (độ dài và góc pha)",
        latex: String.raw`\begin{aligned}
|H| &= \sqrt{0.6^2 + 0.8^2} = \sqrt{1.0} = 1.00 \\
\angle H &= \arctan(0.8 / 0.6) \approx 53.1^\circ
\end{aligned}`,
        meaning: "Kênh này không làm yếu sóng (|H| = 1) nhưng xoay sóng lệch đi +53.1°.",
      },
      {
        label: "Bước 2 · Tính tín hiệu thu Y = H · X",
        latex: String.raw`\begin{aligned}
Y &= (0.6 + 0.8j)(0.707 + 0.707j) \\
  &\approx -0.141 + 0.990j \quad (|1.00|\angle 98.1^\circ)
\end{aligned}`,
        meaning: "Góc của Y đúng bằng tổng hai góc: 53.1° + 45° = 98.1°, đúng khớp quy tắc nhân số phức!",
      },
      {
        label: "Bước 3 · Dùng liên hợp X* để khôi phục lại H",
        latex: String.raw`\begin{aligned}
X^* &= 0.707 - 0.707j \quad (\angle X^* = -45^\circ) \\
\hat{H}_{\mathrm{LS}} &= \frac{Y \cdot X^*}{|X|^2} = \frac{(-0.141+0.990j)(0.707-0.707j)}{1} \\
&\approx 0.600 + 0.800j \quad (\angle 53.1^\circ)
\end{aligned}`,
        meaning: "Nhân với X* quay ngược −45° nên trả lại đúng góc kênh gốc 53.1°. Đây chính xác là phép toán cốt lõi ở Chương 03.",
      },
    ],
    exploreTasks: [
      "Chọn chế độ 'Phép nhân' rồi đặt X = 0 + 1j (chỉ số ảo j): mũi tên kết quả quay đúng 90° ngược chiều kim đồng hồ mà không đổi độ dài.",
      "Chuyển sang chế độ 'Phép chia' với cùng X = 0 + 1j: mũi tên kết quả quay ngược 90° theo chiều kim đồng hồ.",
      "Quan sát công thức thay số trong khung xanh lá cập nhật đồng bộ với độ dài và góc pha của mũi tên xanh lá.",
    ],
    faqs: [
      {
        q: "Trong mạng thần kinh (PyTorch/ONNX), tại sao lại tách thành 2 kênh thực [Re, Im] thay vì giữ số phức?",
        a: "Các lớp Conv2d và Linear tiêu chuẩn của PyTorch/ONNX tối ưu mạnh nhất trên số thực float32. Hàm _to_grid trong src/models.py tách phần thực vào kênh 0 và phần ảo vào kênh 1 để CNN/Transformer học song song cả biên độ lẫn pha.",
      },
      {
        q: "Dấu 'j' khác gì chữ 'i' trong sách toán phổ thông?",
        a: "Hoàn toàn giống nhau (đều thỏa mãn j² = −1). Kỹ sư điện/viễn thông dùng chữ j để tránh nhầm với ký hiệu cường độ dòng điện i(t).",
      },
      {
        q: "Vì sao phải nhân tử số với X* mà không chia trực tiếp 1/X?",
        a: "Về mặt toán học, X*/|X|² hoàn toàn bằng 1/X. Viết bằng liên hợp X* giúp mẫu số |X|² trở thành số thực dương, nên máy tính và con người không bao giờ phải chia cho số có phần ảo ở dưới mẫu.",
      },
    ],
    repoBridge:
      "Mọi ma trận H và tín hiệu Y trong Sionna đều là số phức (complex64). Ở src/models.py:L16-L25, hàm _to_grid và _from_grid chuyển đổi qua lại giữa complex64 và cặp tensor thực 2 kênh [Re, Im].",
  },

  ch00c: {
    chapterId: "ch00c",
    headline: "Thang decibel (dB) nén hàng triệu lần công suất thành vài chục đơn vị dễ cộng trừ",
    problem:
      "Tín hiệu phát từ trạm gốc có thể mạnh gấp 1.000.000 lần tín hiệu khi tới điện thoại ở hầm để xe. Dùng tỷ số tuyến tính (0.000001 đến 1.000.000) cực kỳ khó đọc và vẽ biểu đồ. Thang logarit decibel (dB) giải quyết việc đó, đồng thời giúp các kỹ sư phân biệt rành mạch SNR, Eb/N0 và Es/N0 để tính chính xác lượng nhiễu N₀ đưa vào mô phỏng.",
    withoutIt:
      "Rất dễ nhầm +3 dB với 'tăng 3%' (thực chất là tăng gấp đôi công suất!), hoặc nhầm phương sai nhiễu N₀ khi so sánh QPSK với 16-QAM, dẫn đến vẽ sai đường cong BLER và kết luận sai hiệu năng mô hình AI.",
    mechanism: [
      {
        title: "Chuyển tỷ số công suất sang dB",
        detail: "Dùng công thức 10·log₁₀(P_signal / P_noise). Nhân đôi công suất = +3 dB; tăng 10 lần = +10 dB; tăng 100 lần = +20 dB.",
        ioTag: "Linear → 10·log₁₀(x) dB",
      },
      {
        title: "Phân biệt Es/N0 và Eb/N0",
        detail: "Es/N0 đo năng lượng trên mỗi ký tự điều chế (symbol); Eb/N0 đo năng lượng trên mỗi bit thông tin thật (đã trừ phần bit kiểm lỗi LDPC).",
        ioTag: "Es/N0 = Eb/N0 · m · R",
      },
      {
        title: "Tính phương sai nhiễu tổng N₀",
        detail: "Trong repo mặc định QPSK (m = 2 bit/sym) và LDPC (R = 0.5), nên tình cờ m·R = 1 và Es/N0 bằng đúng Eb/N0!",
        ioTag: "ebno_to_no(snr_db) → N₀",
      },
      {
        title: "Chia đều nhiễu cho hai trục I và Q",
        detail: "Nhiễu phức AWGN có phương sai N₀ được chia làm đôi: N₀/2 cho trục thực (I) và N₀/2 cho trục ảo (Q) độc lập nhau.",
        ioTag: "Var(W_Re) = Var(W_Im) = N₀/2",
      },
    ],
    workedScenario:
      "Tính phương sai nhiễu N₀ tại hai mốc quen thuộc nhất của repo: Mid SNR = 8 dB (mốc BLER 10% quan trọng) và SNR = 10 dB (bài tập tính tay Chương 08), với QPSK (m=2) và code rate R=0.5.",
    workedSteps: [
      {
        label: "Bước 1 · Đổi Eb/N0 từ dB sang tỷ số tuyến tính ở 10 dB",
        latex: String.raw`\mathrm{Eb/No}_{\mathrm{lin}} = 10^{10/10} = 10.0`,
        meaning: "Ở 10 dB, năng lượng một bit thông tin mạnh gấp đúng 10 lần mật độ nhiễu nền.",
      },
      {
        label: "Bước 2 · Áp dụng đúng hàm ebno_to_no của src/baseline.py",
        latex: String.raw`\begin{aligned}
N_0 &= \frac{1}{\mathrm{Eb/No}_{\mathrm{lin}} \cdot m \cdot R} \\
    &= \frac{1}{10.0 \times 2 \times 0.5} = 0.1000
\end{aligned}`,
        meaning: "Vì m·R = 2×0.5 = 1, mỗi trục I và Q nhận phương sai nhiễu đúng bằng N₀/2 = 0.05 (độ lệch chuẩn √0.05 ≈ 0.224).",
      },
      {
        label: "Bước 3 · Tính lại ở mốc Mid = 8 dB của fixture mid.npz",
        latex: String.raw`\begin{aligned}
N_0(8\ \mathrm{dB}) &= \frac{1}{10^{8/10} \cdot 2 \cdot 0.5} \\
                    &\approx \frac{1}{6.310} \approx 0.1585
\end{aligned}`,
        meaning: "Chỉ giảm 2 dB (từ 10 xuống 8 dB) nhưng phương sai nhiễu đã tăng từ 0.100 lên 0.159 — tức mạnh hơn gần 59%!",
      },
    ],
    exploreTasks: [
      "Kéo thanh SNR tăng thêm đúng +3 dB (ví dụ 8 → 11 dB): kiểm chứng tỷ số tuyến tính tăng gấp ~2 lần và N₀ giảm còn một nửa.",
      "Đổi sơ đồ điều chế từ QPSK (m=2) sang 16-QAM (m=4) ở cùng Eb/N0: thấy N₀ giảm một nửa vì mỗi symbol phải gánh gấp đôi số bit.",
      "So sánh +0.6 dB margin gain của CNN: ở vùng công suất lớn, 0.6 dB tương đương tiết kiệm khoảng 13% năng lượng phát (1 − 10^(−0.6/10) ≈ 12.9%).",
    ],
    faqs: [
      {
        q: "Margin gain 0.6 dB nghe có vẻ nhỏ — sao trong viễn thông lại đáng giá?",
        a: "Theo thang logarit, 0.6 dB ≈ 10^(0.6/10) ≈ 1.15 lần (15% công suất) mà trạm phát hoặc pin điện thoại tiết kiệm được để giữ nguyên độ tin cậy 10% BLER. Nhân lên hàng triệu thiết bị, đó là chi phí năng lượng và vùng phủ rất lớn.",
      },
      {
        q: "Tại sao hệ số trong công thức công suất là 10·log₁₀ mà không phải 20·log₁₀?",
        a: "Vì dB gốc định nghĩa cho tỷ số công suất (10·log₁₀(P₁/P₂)). Chỉ khi bạn dùng biên độ/điện áp (A, với P ∝ A²) thì số mũ 2 mới kéo xuống ngoài thành 20·log₁₀(A₁/A₂).",
      },
      {
        q: "Sự khác nhau giữa dB và dBm là gì?",
        a: "dB là tỷ số tương đối giữa hai đại lượng (không có đơn vị gốc), còn dBm là mức công suất tuyệt đối so với mốc 1 milliwatt (0 dBm = 1 mW, 20 dBm = 100 mW).",
      },
    ],
    repoBridge:
      "Hàm ebno_to_no(ebno_db, num_bits_per_symbol=2, coderate=0.5) nằm tại src/baseline.py:L43-L45. Mọi phép đánh giá BLER, sinh fixture và ước lượng LMMSE trong repo đều gọi chung quy ước này.",
  },

  ch00d: {
    chapterId: "ch00d",
    headline: "Tensor 7 chiều của Sionna được 'ép phẳng' thành ảnh 2 kênh [N, 2, 14, 48] cho AI",
    problem:
      "Trong thực tế 5G, dữ liệu kênh không phải một con số đơn lẻ mà có rất nhiều nhãn: lô mô phỏng (batch), trạm thu, anten thu, trạm phát, luồng dữ liệu, thời gian (14 symbol), và tần số (48 sóng mang). Nếu đưa thẳng khối 7 chiều đó vào Conv2d (vốn chỉ hiểu 4 chiều [N, C, H, W]), PyTorch sẽ báo lỗi ngay lập tức.",
    withoutIt:
      "Bạn sẽ lúng túng mỗi khi đọc code shape[:-2], permute(0, 2, 3, 1) hay reshape(n * s, f, c) trong src/models.py, và dễ vô tình trộn lẫn trục tần số với trục thời gian khi thiết kế mô hình.",
    mechanism: [
      {
        title: "Sionna trả về tensor phức 7 chiều",
        detail: "Mỗi phần tử là số phức H[b, rx, rx_a, tx, st, s, f] đại diện cho kênh giữa một cặp anten phát-thu tại ô (s, f).",
        ioTag: "[B, RX, Ra, TX, L, 14, 48] (complex)",
      },
      {
        title: "Gộp 5 chiều đầu thành một lô N",
        detail: "Mạng xử lý từng lưới 2D (14×48) một cách độc lập, nên ta nhân 5 chiều đầu lại thành N = B×RX×Ra×TX×L.",
        ioTag: "reshape(N, 14, 48)",
      },
      {
        title: "Tách số phức thành 2 kênh thực [Re, Im]",
        detail: "Lệnh torch.stack([real, imag], dim=1) biến mỗi lưới phức thành 'bức ảnh 2 kênh màu' cỡ 14×48 pixel.",
        ioTag: "[N, 2, 14, 48] (float32)",
      },
      {
        title: "Chạy AI rồi khôi phục đúng shape gốc 7 chiều",
        detail: "Sau khi cộng phần dư grid + delta, hàm _from_grid ghép 2 kênh lại thành số phức và reshape về đúng shape ban đầu để giao cho Sionna.",
        ioTag: "[N, 2, 14, 48] → [B,..,14,48] (ℂ)",
      },
    ],
    workedScenario:
      "Theo dõi một lô dữ liệu huấn luyện điển hình: batch B = 32, 1 trạm thu có 2 anten (MIMO 2×2: Ra=2, L=2), 1 trạm phát, lưới 14 symbol × 48 subcarrier.",
    workedSteps: [
      {
        label: "Bước 1 · Tính số lượng ảnh lưới N khi đi qua _to_grid",
        latex: String.raw`N = B \times \mathrm{RX} \times R_a \times \mathrm{TX} \times L = 32 \times 1 \times 2 \times 1 \times 2 = 128`,
        meaning: "Một batch 32 mẫu MIMO 2×2 tạo ra 128 'bức ảnh kênh' kích thước 14×48 (mỗi cặp TX–RX là 1 ảnh).",
      },
      {
        label: "Bước 2 · So sánh shape thực tế đưa vào CNN vs Transformer",
        latex: String.raw`\begin{aligned}
\text{CNN input} &: [128, 2, 14, 48] \\
\text{Transformer seq} &: [128 \times 14, 48, 2] = [1792, 48, 2]
\end{aligned}`,
        meaning: "CNN giữ nguyên cả mặt phẳng 2D (14×48), còn Transformer cắt rời thành 1.792 dãy 1D riêng biệt mỗi dãy 48 sóng mang — mất liên kết giữa các symbol thời gian!",
      },
      {
        label: "Bước 3 · Đếm số thực float32 trong một batch",
        latex: String.raw`128 \times 2 \times 14 \times 48 = 172{,}032\ \mathrm{float32} \approx 672\ \mathrm{KiB}`,
        meaning: "Dung lượng rất gọn nhẹ, đó là lý do cả mô hình CNN lẫn Transformer chỉ nặng ~115 KiB và chạy được trực tiếp trên CPU.",
      },
    ],
    exploreTasks: [
      "Bấm chọn lần lượt từng chiều trong 7 chiều [B, RX, RX_ant, TX, streams, T, F] để đọc ý nghĩa vật lý chính xác.",
      "Quan sát bước chuyển [Re, Im]: hãy nhớ kênh 0 luôn là phần thực (I), kênh 1 luôn là phần ảo (Q).",
      "Lưu ý sự khác biệt giữa MIMO 1×1 (N = B) và MIMO 2×2 (N = 4B): số lưới kênh tăng gấp 4 lần nên thời gian xử lý tăng tương ứng.",
    ],
    faqs: [
      {
        q: "Tại sao trong MIMO 2×2, CNN dùng chung trọng số cho cả 4 lưới kênh thay vì học tương quan giữa các anten?",
        a: "Thiết kế trong src/models.py gộp cặp (RX_ant, stream) vào trục batch N để giữ mô hình đơn giản và dùng lại được cho cả 1×1 lẫn 2×2 mà không phải đổi kích thước input. Mở rộng sang ước lượng đồng thời nhiều anten là một hướng cải tiến tiềm năng.",
      },
      {
        q: "Nếu chiều F hoặc T thay đổi (ví dụ nhiều PRB hơn), CNN hay Transformer có chạy tiếp được không?",
        a: "CNN 5 lớp Conv2d (padding=1) hoạt động được với mọi kích thước lưới H×W bất kỳ. Transformer trong repo không dùng Positional Encoding cố định nên về kỹ thuật cũng chạy được với độ dài chuỗi F khác, dù chất lượng có thể thay đổi theo phân bố tần số huấn luyện.",
      },
    ],
    repoBridge:
      "Xem trực tiếp src/models.py:L16-L25 (_to_grid và _from_grid) và L57-L62 (reshape riêng của Transformer). Bước tiếp theo (Chương 01) ghép toàn bộ mảnh ghép nền tảng vào hành trình gói tin 5G thật.",
  },

  ch01: {
    chapterId: "ch01",
    headline: "Bức tranh toàn cảnh: AI chỉ thay thế đúng khâu 'làm sạch bản đồ kênh' giữa chuỗi 11 bước 5G",
    problem:
      "Người mới thường tưởng mạng AI phải tự giải mã cả tin nhắn từ đầu tới cuối. Thực tế trong repository này, toàn bộ bộ mã hóa LDPC, điều chế QPSK, mô phỏng kênh CDL-C và bộ tách tín hiệu LMMSE chuẩn 3GPP đều được giữ nguyên. AI chỉ đảm nhận đúng một nhiệm vụ rõ ràng: nhận bản đồ kênh thô đầy nhiễu h_LS từ phương pháp Least Squares, dự đoán phần nhiễu cần trừ đi Δh, rồi giao bản đồ kênh sạch hơn h_hat cho bộ thu chuẩn phía sau.",
    withoutIt:
      "Nếu không thấy vị trí của AI trong toàn chuỗi phát–thu, bạn sẽ dễ hiểu nhầm rằng mô hình AI tự sửa bit trực tiếp, hoặc không giải thích được vì sao giảm MSE ước lượng kênh lại kéo giảm BLER ở đầu ra giải mã LDPC.",
    mechanism: [
      {
        title: "Phát dữ liệu & chèn hoa tiêu DM-RS",
        detail: "Bit người dùng được mã hóa LDPC (R=0.5), điều chế QPSK (2 bit/sym) và đặt vào lưới 14×48 cùng các ô hoa tiêu DM-RS đã biết trước.",
        ioTag: "Bits → Grid X [14×48]",
      },
      {
        title: "Truyền qua kênh 3GPP CDL-C & cộng nhiễu",
        detail: "Tín hiệu trải qua fading đa đường, di chuyển 0–3 m/s (tối đa 10.8 km/h) và cộng nhiễu AWGN ứng với SNR chọn trước.",
        ioTag: "Y = H·X + W",
      },
      {
        title: "Ước lượng LS rồi tinh chỉnh bằng AI (Phần dư)",
        detail: "Sionna tính h_LS thô; CNN hoặc Transformer học phần bù Δh để tạo h_hat = h_LS + Δh gần với kênh thật H hơn nhiều.",
        ioTag: "h_LS → h_hat = h_LS + Δh",
      },
      {
        title: "Cân bằng LMMSE & giải mã LDPC đo BLER",
        detail: "Bộ thu dùng h_hat để gỡ méo kênh, tính độ tin cậy mềm (LLR), giải mã LDPC và kiểm tra CRC xem cả gói tin có sống sót không.",
        ioTag: "h_hat → Bits 0/1 → BLER",
      },
    ],
    workedScenario:
      "So sánh trực tiếp kết quả thực nghiệm thật ở fixture mid.npz (8 dB) và bảng BLER lịch sử trong repo tại đúng điểm chuẩn 8.0 dB.",
    workedSteps: [
      {
        label: "Bước 1 · Sai số bản đồ kênh (MSE) trên fixture -2 dB (thực tế ONNX)",
        latex: String.raw`\begin{aligned}
\mathrm{MSE}_{\mathrm{LS}} &\approx 0.182447 \\
\mathrm{MSE}_{\mathrm{CNN}} &\approx 0.042976 \quad (-76.4\%) \\
\mathrm{MSE}_{\mathrm{Trans}} &\approx 0.036470 \quad (-80.0\%)
\end{aligned}`,
        meaning: "Ở vùng nhiễu rất mạnh (-2 dB), cả CNN và Transformer đều dọn sạch khoảng 3/4 sai số ước lượng kênh so với LS thô.",
      },
      {
        label: "Bước 2 · Tác động lên số lần phải phát lại gói tin tại 8.0 dB",
        latex: String.raw`\begin{aligned}
N_{\mathrm{tx,LS}} &= \frac{1}{1 - 0.338} \approx 1.51\ \text{lần/gói} \\
N_{\mathrm{tx,CNN}} &= \frac{1}{1 - 0.094} \approx 1.10\ \text{lần/gói}
\end{aligned}`,
        meaning: "Giảm BLER từ 33.8% xuống 9.4% giúp giảm tổng số lượt phát cần thiết từ 1.51 xuống 1.10 lượt/gói (tiết kiệm ~27% tổng lượt phát).",
      },
      {
        label: "Bước 3 · Điểm giao ngưỡng chuẩn 10% BLER (Margin Gain)",
        latex: String.raw`\Delta\mathrm{SNR}_{10\%} = 8.64 - 7.99 = 0.65\ \mathrm{dB}`,
        meaning: "Để đạt cùng độ tin cậy 90% gói tin nhận đúng, mạng dùng CNN cần công suất phát ít hơn khoảng 0.6–0.65 dB so với LS chuẩn.",
      },
    ],
    exploreTasks: [
      "Bấm lần lượt từ bước 1 đến bước 11 trong Story5GVisualizer để theo dõi một gói tin đi qua toàn bộ bộ phát, kênh CDL-C và bộ thu.",
      "Thử chuyển qua lại các mức SNR (-2 dB, 8 dB, 14 dB) ở lưới 100 gói tin để cảm nhận trực quan ý nghĩa của BLER = 33.8% vs 9.4%.",
      "Lưu ý nhãn nguồn dữ liệu: các con số MSE ở fixture được tính thật qua ONNX Runtime ngay trên backend.",
    ],
    faqs: [
      {
        q: "Mô hình AI này có cần biết trước đáp án kênh thật H khi chạy ngoài thực tế không?",
        a: "Không bao giờ! H hoàn hảo chỉ tồn tại trong trình giả lập Sionna lúc huấn luyện (Supervised Learning) và lúc đo sai số để đánh giá. Khi chạy thực tế tại trạm phát (inference), AI chỉ nhìn duy nhất lưới h_LS ước lượng từ hoa tiêu.",
      },
      {
        q: "Vì sao ở -2 dB Transformer có MSE thấp hơn CNN một chút nhưng trên bảng BLER chung CNN vẫn thắng?",
        a: "BLER phụ thuộc vào phân bố lỗi trên toàn dải SNR và mức độ ổn định của từng gói tin (đặc biệt ở vùng 4–10 dB). Bên cạnh đó, Transformer mất tương quan giữa các symbol thời gian và nặng hơn trên CPU (3.05 ms so với 1.78 ms).",
      },
      {
        q: "Tại sao lại ghi 'tiết kiệm 27% tổng lượt phát' mà không phải 'giảm 27% số lần retry'?",
        a: "Số lần truyền kỳ vọng là 1/(1−BLER): từ 1.51 xuống 1.10 giảm (1.51−1.10)/1.51 ≈ 27.1% tổng số lượt truyền (kể cả lượt gửi đầu). Riêng số lần phát lại (retry = N_tx − 1) giảm từ 0.51 xuống 0.10, tức giảm tới ~80%!",
      },
    ],
    repoBridge:
      "Chuỗi 11 bước ánh xạ trực tiếp sang src/baseline.py (PUSCHTransmitter → OFDMChannel → PUSCHReceiver) và src/models.py (_BaseNeuralEstimator). Bắt đầu từ Chương 02A, ta đi sâu vào từng khối con.",
  },

  ch02a: {
    chapterId: "ch02a",
    headline: "Điều chế xếp các nhóm bit thành 'điểm nhà' trên mặt phẳng I/Q: càng đông nhà càng dễ nhầm",
    problem:
      "Máy tính nói chuyện bằng bit 0 và 1, còn sóng vô tuyến mang số phức I/Q. Điều chế (Modulation) là quyển từ điển ánh xạ từng cụm m bit thành một điểm chuẩn trên mặt phẳng I/Q. Vấn đề đặt ra là đánh đổi: nhét nhiều bit vào một lần phát (16-QAM, 64-QAM) thì tốc độ cao nhưng các điểm nằm sát rạt nhau, hễ nhiễu hoặc đo sai góc pha một chút là bộ thu đoán nhầm ngay.",
    withoutIt:
      "Bạn sẽ không hiểu vì sao repo lại chọn QPSK (2 bit/symbol) làm cấu hình mặc định trong PUSCHConfig(), và tại sao chỉ lệch pha kênh 15° đã làm 64-QAM sụp đổ hoàn toàn trong khi QPSK vẫn đứng vững.",
    mechanism: [
      {
        title: "Cắt chuỗi bit thành từng nhóm m bit",
        detail: "BPSK lấy m=1, QPSK lấy m=2, 16-QAM lấy m=4 và 64-QAM lấy m=6 bit cho mỗi ký tự điều chế (symbol).",
        ioTag: "Bits → cụm m bit",
      },
      {
        title: "Ánh xạ bằng mã Gray chống lỗi dây chuyền",
        detail: "Hai điểm nằm sát cạnh nhau luôn được gán nhãn chỉ khác đúng 1 bit, nên khi lọt nhầm sang ô hàng xóm bạn chỉ hỏng 1 bit thay vì cả cụm.",
        ioTag: "Gray map → tọa độ (I, Q)",
      },
      {
        title: "Chuẩn hóa năng lượng trung bình bằng 1",
        detail: "Mọi chòm sao đều chia cho hằng số chuẩn hóa để E[|X|²] = 1, giúp so sánh công bằng tốc độ và độ chịu nhiễu ở cùng công suất phát.",
        ioTag: "QPSK: (±1 ± j)/√2",
      },
      {
        title: "Đo khoảng cách tới tâm gần nhất ở đầu thu",
        detail: "Bộ thu đối chiếu điểm thu Y bị nhiễu/lệch pha với 2^m tâm chuẩn và chọn tâm gần nhất (hoặc tính LLR mềm cho LDPC).",
        ioTag: "min_k |Y − s_k| → bits",
      },
    ],
    workedScenario:
      "So sánh khoảng cách Euclidean nhỏ nhất (d_min) giữa 2 tâm chuẩn liền kề của QPSK và 64-QAM khi cả hai cùng chuẩn hóa năng lượng trung bình E[|X|²] = 1.",
    workedSteps: [
      {
        label: "Bước 1 · Tọa độ và khoảng cách tối thiểu của QPSK",
        latex: String.raw`\begin{aligned}
s_{\mathrm{QPSK}} &\in \left\{\frac{\pm 1 \pm j}{\sqrt{2}}\right\} \\
d_{\min,\mathrm{QPSK}} &= \frac{2}{\sqrt{2}} = \sqrt{2} \approx 1.414
\end{aligned}`,
        meaning: "Mỗi tâm QPSK được bảo vệ bởi khoảng đệm an toàn bán kính d_min/2 ≈ 0.707 trước khi lấn sang góc phần tư khác.",
      },
      {
        label: "Bước 2 · Khoảng cách tối thiểu của 64-QAM (8×8 điểm)",
        latex: String.raw`\begin{aligned}
\mathbb{E}[|X|^2] &= \frac{2 \times (1^2+3^2+5^2+7^2)}{4} \cdot c^2 = 42 c^2 = 1 \\
d_{\min,\mathrm{64QAM}} &= 2c = \frac{2}{\sqrt{42}} \approx 0.309
\end{aligned}`,
        meaning: "Tốc độ bit của 64-QAM gấp 3 lần QPSK (6 vs 2 bit/sym), nhưng khoảng cách an toàn bị co lại chỉ còn 0.309 (nhỏ hơn gần 4.6 lần!).",
      },
      {
        label: "Bước 3 · So sánh biên độ nhiễu tối đa chịu được trước khi sai",
        latex: String.raw`\frac{d_{\min,\mathrm{QPSK}}}{d_{\min,\mathrm{64QAM}}} = \frac{1.414}{0.309} \approx 4.58\times \quad (\approx 13.2\ \mathrm{dB})`,
        meaning: "Ở cùng độ tin cậy chưa mã hóa, 64-QAM đòi hỏi tỷ số tín hiệu/nhiễu cao hơn rất nhiều — vì vậy vùng sóng yếu 7–10 dB trong repo ưu tiên QPSK.",
      },
    ],
    exploreTasks: [
      "Đặt SNR = 10 dB, đổi qua lại giữa QPSK → 16-QAM → 64-QAM và quan sát SER nhảy vọt dù công suất nhiễu giữ nguyên.",
      "Đặt SNR = 18 dB cho 64-QAM (chấm gần như không lỗi), sau đó kéo 'Lệch pha do sai CSI' lên 15°: thấy cả đám điểm xoay tròn và tràn sang ô sai!",
      "Đối chiếu tỷ lệ BER thô với SER ở QPSK: nhờ Gray coding, khi 1 điểm nhảy qua 1 đường trục, chỉ 1 trên 2 bit bị sai nên BER ≈ SER / 2.",
    ],
    faqs: [
      {
        q: "Tại sao điểm lệch pha do ước lượng kênh sai lại đáng sợ hơn cả nhiễu ngẫu nhiên?",
        a: "Nhiễu ngẫu nhiên chỉ làm từng điểm rung nhẹ quanh tâm, phần lớn vẫn nằm trong ô đúng. Còn ước lượng kênh sai làm CẢ đám mây chòm sao bị quay đồng loạt hoặc co giãn lệch tâm, đẩy hàng loạt gói tin rơi sang vùng sai cùng một lúc.",
      },
      {
        q: "Trong mạng 5G thật, khi nào điện thoại được dùng 64-QAM hoặc 256-QAM?",
        a: "Khi bạn đứng gần trạm gốc có SNR rất cao (> 18–25 dB). Hệ thống AMC (Adaptive Modulation and Coding) tự chọn bậc điều chế theo chất lượng kênh thực tế; repo khóa ở QPSK để tập trung so sánh các bộ ước lượng kênh tại vùng rìa phủ sóng.",
      },
    ],
    repoBridge:
      "Cấu hình PUSCHConfig() tại src/baseline.py:L11 mặc định chọn QPSK (num_bits_per_symbol=2) và mã hóa LDPC R=0.5. Sang Chương 02B, ta xếp hàng chục ký tự QPSK song song lên các sóng mang con trực giao của OFDM.",
  },

  ch02b: {
    chapterId: "ch02b",
    headline: "OFDM chia một đường cao tốc dễ kẹt xe thành 48 làn nhỏ trực giao không dẫm chân nhau",
    problem:
      "Nếu bạn dồn tốc độ truyền cực cao vào một sóng mang duy nhất, mỗi bit chỉ kéo dài vài chục nano-giây. Sóng phản xạ từ tòa nhà đến trễ 100 ns sẽ đâm thẳng vào bit tiếp theo (nhiễu xuyên ký tự — ISI), phá nát tín hiệu. OFDM giải quyết thông minh bằng cách phát chậm lại gấp 48 lần nhưng phát đồng thời trên 48 sóng mang con xếp khít mà vẫn trực giao.",
    withoutIt:
      "Bạn sẽ không hiểu vì sao lưới dữ liệu 5G lại có dạng bảng 2D (14 symbol × 48 subcarrier), vì sao sóng mang con đặt sát nhau vẫn tách được nhờ FFT, và vai trò của khoảng bảo vệ Cyclic Prefix.",
    mechanism: [
      {
        title: "Chia băng thông thành N sóng mang con trực giao",
        detail: "Các sóng mang cách nhau đúng Δf = 1/T_sym (15 kHz trong repo), nên khi sóng này đạt đỉnh phổ thì mọi sóng khác đều rơi đúng điểm 0.",
        ioTag: "Δf = 15 kHz (48 SCs = 720 kHz)",
      },
      {
        title: "Biến đổi IFFT tạo sóng miền thời gian",
        detail: "Thay vì dùng 48 bộ dao động phần cứng riêng, bộ phát chỉ cần 1 phép IFFT nhanh để cộng đồng thời 48 sóng mang con.",
        ioTag: "48 QPSK symbols → IFFT → x[n]",
      },
      {
        title: "Chèn Cyclic Prefix (CP) ở đầu mỗi symbol",
        detail: "Chép một đoạn đuôi của symbol gắn lên đầu làm đệm bảo vệ. Miễn là tia dội trễ ngắn hơn CP, không có nhiễu ISI nào lọt vào cửa sổ FFT.",
        ioTag: "Copy đuôi → gắn đầu symbol",
      },
      {
        title: "Cắt bỏ CP và chạy FFT ở đầu thu",
        detail: "Nhờ tích chập vòng, kênh đa đường phức tạp trong thời gian biến thành phép nhân đơn giản Y[s,f] = H[s,f]·X[s,f] ở từng ô riêng lẻ!",
        ioTag: "y[n] → bỏ CP → FFT → Y[s,f]",
      },
    ],
    workedScenario:
      "Tính toán đúng các thông số vật lý của cấu hình mặc định trong repo: SCS (khoảng cách sóng mang con) Δf = 15 kHz (numerology μ = 0), 4 PRB (= 48 subcarrier), 14 OFDM symbol trong 1 slot.",
    workedSteps: [
      {
        label: "Bước 1 · Tính thời lượng hữu ích một OFDM symbol",
        latex: String.raw`T_u = \frac{1}{\Delta f} = \frac{1}{15\ \mathrm{kHz}} \approx 66.67\ \mu\mathrm{s}`,
        meaning: "Một symbol OFDM dài tới 66.67 micro-giây — dài gấp ~667 lần độ trễ trễ kênh 100 ns, giúp chống ISI rất hiệu quả.",
      },
      {
        label: "Bước 2 · Tính băng thông chiếm dụng của 4 PRB",
        latex: String.raw`\begin{aligned}
N_{\mathrm{sc}} &= 4\ \mathrm{PRB} \times 12\ \mathrm{SC/PRB} = 48 \\
B &= 48 \times 15\ \mathrm{kHz} = 720\ \mathrm{kHz}
\end{aligned}`,
        meaning: "Toàn bộ lưới dữ liệu mô phỏng của repo trải trên bề rộng 720 kHz theo trục tần số và 1 ms (14 symbol kèm CP) theo trục thời gian.",
      },
      {
        label: "Bước 3 · So sánh Cyclic Prefix với độ trễ kênh CDL-C",
        latex: String.raw`\begin{aligned}
T_{\mathrm{CP}} &\approx 4.7\ \mu\mathrm{s} = 4{,}700\ \mathrm{ns} \\
T_{\mathrm{CP}} &\gg \sigma_\tau = 100\ \mathrm{ns}
\end{aligned}`,
        meaning: "Vì CP dài hơn hàng chục lần độ trải trễ kênh 100 ns, phương trình Y[s,f] = H[s,f]·X[s,f] + W[s,f] giữ được độ chính xác rất cao trên từng ô.",
      },
    ],
    exploreTasks: [
      "Trong simulator bên dưới, bật từng sóng mang con k = 1, 2, 3 rồi xem tín hiệu tổng miền thời gian thay đổi trong khi phổ miền tần số giữ các vạch sắc nét.",
      "Tập trung quan sát khái niệm 'trực giao': tại đỉnh sóng của một subcarrier, mọi sóng mang khác đều giao trục bằng 0 nên không gây nhiễu chéo.",
      "Nhớ con số 14 × 48 = 672 Resource Element (RE) — đây chính là kích thước lưới dữ liệu xuyên suốt mọi chương sau.",
    ],
    faqs: [
      {
        q: "Tại sao thêm Cyclic Prefix lại làm biến tích chập thẳng của kênh thành phép nhân từng ô trong miền tần số?",
        a: "Sao chép đuôi symbol gắn lên đầu làm kênh đa đường tác động giống tích chập vòng (circular convolution). Theo định lý biến đổi Fourier, tích chập vòng trong thời gian tương đương đúng bằng phép nhân từng điểm Y[f] = H[f]·X[f] trong tần số!",
      },
      {
        q: "Cyclic Prefix tốn khoảng 7% thời gian vô ích (không chở dữ liệu mới), sao vẫn phải giữ?",
        a: "Đó là chi phí bảo hiểm nhỏ nhưng vô cùng đáng giá: nếu bỏ CP, nhiễu xuyên ký tự (ISI) sẽ phá nát tính trực giao giữa 48 sóng mang và làm bộ thu cực kỳ phức tạp.",
      },
    ],
    repoBridge:
      "Lưới resource_grid của PUSCHTransmitter trong src/baseline.py:L16 tạo ra đúng kích thước 14 symbol × 48 subcarrier (μ=0, Δf=15 kHz, 4 PRB). Chương 02C xem điều gì xảy ra khi sóng đi qua nhiều đường phản xạ.",
  },

  ch02c: {
    chapterId: "ch02c",
    headline: "Tia sóng dội tường làm kênh thay đổi theo cả tần số (delay spread) lẫn thời gian (Doppler)",
    problem:
      "Nếu chỉ có một tia sóng bay thẳng ngoài không gian trống, hệ số kênh H chỉ là một số không đổi. Nhưng ngoài phố, sóng dội từ nhà cao tầng, xe cộ và cây cối tạo nên hàng chục tia tới lệch thời gian (delay spread → méo theo tần số) và lệch tần số khi điện thoại di chuyển (Doppler → méo theo thời gian). Đó chính là lý do bản đồ H[14×48] có những đồi núi nhấp nhô.",
    withoutIt:
      "Bạn sẽ không hiểu vì sao không thể đo H đúng 1 lần rồi dùng mãi mãi, vì sao lại phải đặt hoa tiêu DM-RS rải rác trên lưới, và ý nghĩa của hai tham số delay_spread=100e-9, max_speed=3.0 trong repo.",
    mechanism: [
      {
        title: "Nhiều tia dội tới lệch pha & độ trễ",
        detail: "Mỗi tia có suy hao, pha và thời gian trễ τ_i riêng. Tổng hợp tại anten tạo nên đáp ứng xung kênh h(τ).",
        ioTag: "LOS + NLOS rays → h(τ)",
      },
      {
        title: "Độ trải trễ tạo fading chọn lọc tần số",
        detail: "Tùy theo tần số sóng mang con f, các tia trễ có thể cộng tăng cường (sóng mạnh) hoặc cộng triệt tiêu (hố sâu fading).",
        ioTag: "B_c ≈ 1 / (5·σ_τ)",
      },
      {
        title: "Tốc độ di chuyển tạo dịch tần Doppler",
        detail: "Điện thoại di chuyển tốc độ v làm tần số sóng thu bị kéo giãn hoặc nén lại tối đa ±f_d = v·f_c / c.",
        ioTag: "v = 3 m/s → f_d ≈ 35 Hz",
      },
      {
        title: "Mô phỏng chuẩn 3GPP CDL-C trong repo",
        detail: "Repo không chỉ dùng 3–4 tia đơn giản mà gọi thẳng mô hình Clustered Delay Line C (CDL-C) chuẩn công nghiệp của Sionna.",
        ioTag: "CDL(model='C', σ_τ=100ns)",
      },
    ],
    workedScenario:
      "Tính băng thông kết hợp (coherence bandwidth), dịch tần Doppler cực đại và thời gian kết hợp (coherence time) trực tiếp từ cấu hình CDL-C ở src/baseline.py:L28-L34 (f_c = 3.5 GHz, σ_τ = 100 ns, v_max = 3.0 m/s = 10.8 km/h).",
    workedSteps: [
      {
        label: "Bước 1 · Băng thông kết hợp B_c (độ rộng tần số kênh còn gần phẳng)",
        latex: String.raw`B_c \approx \frac{1}{5\sigma_\tau} = \frac{1}{5 \times 100 \times 10^{-9}} = 2.0\ \mathrm{MHz}`,
        meaning: "So với băng thông 4 PRB (720 kHz), kênh biến thiên khá mượt trên 48 sóng mang con — nhờ vậy CNN/nội suy có thể khử nhiễu hiệu quả từ các ô lân cận!",
      },
      {
        label: "Bước 2 · Dịch tần Doppler cực đại ở v = 3.0 m/s (10.8 km/h)",
        latex: String.raw`\begin{aligned}
v &= 3.0\ \mathrm{m/s} = 10.8\ \mathrm{km/h} \\
f_d &= \frac{v \cdot f_c}{c} = \frac{3.0 \times 3.5\times 10^9}{3.0\times 10^8} = 35\ \mathrm{Hz}
\end{aligned}`,
        meaning: "Độ lệch 35 Hz rất nhỏ so với SCS 15 kHz (0.23%), nên chưa làm phá vỡ trực giao giữa các sóng mang con trong cùng một symbol.",
      },
      {
        label: "Bước 3 · Thời gian kết hợp T_c (kênh còn tương tự nhau bao lâu)",
        latex: String.raw`T_c \approx \frac{0.423}{f_d} = \frac{0.423}{35\ \mathrm{Hz}} \approx 12.1\ \mathrm{ms} \;\gg\; 1\ \mathrm{ms\ slot}`,
        meaning: "Một slot 5G chỉ dài 1 ms, ngắn hơn ~12 lần T_c! Do đó kênh thay đổi rất chậm theo trục 14 symbol — điều này giải thích trực tiếp vì sao CNN 2D tận dụng được trục thời gian còn Transformer 1D thì bỏ phí.",
      },
    ],
    exploreTasks: [
      "Trong Multipath Simulator bên dưới, thử tăng độ trễ tia phản xạ thứ 2 lên cao hơn: đồ thị đáp ứng tần số |H(f)| xuất hiện các hố sâu dày đặc hơn.",
      "Tăng tốc độ di chuyển (Doppler): quan sát kênh biến thiên nhanh hơn theo thời gian (coherence time ngắn lại).",
      "Ghi nhớ rõ ranh giới mô phỏng: widget tương tác là mô hình đa đường sư phạm ít tia, còn số liệu benchmark thật dùng 3GPP CDL-C đầy đủ.",
    ],
    faqs: [
      {
        q: "Tại sao trong repo tốc độ max_speed = 3.0 lại được nhắc là 10.8 km/h chứ không phải 3 km/h?",
        a: "Sionna nhận đơn vị m/s (mét/giây). Đổi sang km/h phải nhân 3.6: 3.0 m/s × 3.6 = 10.8 km/h (tốc độ đi bộ nhanh hoặc đạp xe chậm). Đây cũng là một giới hạn thực tế của repo: chưa kiểm chứng ở tốc độ ô tô/tàu cao tốc 120 km/h.",
      },
      {
        q: "Vì sao B_c = 2 MHz lại là tin tốt cho mạng CNN học phần dư?",
        a: "Kênh thật mượt theo cả tần số (vì B_c > 720 kHz) lẫn thời gian (vì T_c > 1 ms), trong khi nhiễu nhiệt W lại nhảy loạn xạ độc lập từng ô. CNN 3×3 dễ dàng phân biệt đâu là bề mặt mượt (kênh thật) và đâu là đốm sạn ngẫu nhiên (nhiễu).",
      },
    ],
    repoBridge:
      "Cấu hình CDL(model='C', delay_spread=100e-9, min_speed=0.0, max_speed=3.0) nằm tại src/baseline.py:L28-L34. Chương 02D cho bạn mở trực tiếp 3 bản đồ lưới 14×48 đã sinh thật từ kênh này.",
  },

  ch02: {
    chapterId: "ch02",
    headline: "Lưới PUSCH 14×48 xếp xen kẽ ô dữ liệu (Data) và ô hoa tiêu đã biết trước (DM-RS)",
    problem:
      "Đầu thu không thể nhìn thấy kênh H bằng mắt thường. Để đo kênh, trạm phát phải 'hy sinh' một số ô cố định trên lưới 14×48 để gửi các ký tự hoa tiêu đã biết trước gọi là DM-RS (Demodulation Reference Signal). Toàn bộ các ô còn lại mới được chở dữ liệu người dùng. Vì hoa tiêu chỉ có ở một vài hàng/cột, bộ thu phải đoán nốt cho cả 672 ô còn lại.",
    withoutIt:
      "Bạn sẽ không phân biệt được ô nào là dữ liệu thật, ô nào là hoa tiêu dùng để chia Y/X, và cũng không đọc hiểu được ba bản đồ nhiệt số phức (Re, Im, |H|) của ba mức fixture low / mid / high.",
    mechanism: [
      {
        title: "Phân bổ 672 Resource Elements (RE)",
        detail: "1 slot (14 symbol × 48 subcarrier = 672 RE) chia làm hai vai trò: ô hoa tiêu DM-RS và ô chở dữ liệu PUSCH.",
        ioTag: "Grid [14 × 48] = 672 REs",
      },
      {
        title: "Đo kênh tại đúng vị trí hoa tiêu",
        detail: "Chỉ tại các ô DM-RS đầu thu mới biết chắc X gửi đi là gì, nên mới tính trực tiếp được H_LS = Y / X.",
        ioTag: "DM-RS REs → đo trực tiếp",
      },
      {
        title: "Nội suy ra phần lưới còn lại",
        detail: "Từ các cột/hàng hoa tiêu, Sionna lấp đầy giá trị kênh cho toàn bộ các ô Data ở giữa để phục vụ cân bằng kênh.",
        ioTag: "Sparse pilots → full [14×48]",
      },
      {
        title: "Đóng gói 3 fixture Sionna (low / mid / high)",
        detail: "Repo lưu sẵn 3 tập mẫu ở −2 dB, 8 dB và 14 dB (mỗi tập 8 mẫu) để web app chạy ONNX trực tiếp siêu nhanh.",
        ioTag: "low.npz / mid.npz / high.npz",
      },
    ],
    workedScenario:
      "Kiểm kê số ô của lưới mặc định PUSCHConfig() trong repo và ý nghĩa 3 bộ fixture được server backend nạp tại /api/ready.",
    workedSteps: [
      {
        label: "Bước 1 · Tổng số ô tài nguyên trong 1 slot",
        latex: String.raw`N_{\mathrm{RE}} = 14\ \text{symbols} \times 48\ \text{subcarriers} = 672\ \mathrm{RE}`,
        meaning: "Mỗi lưới tương đương một bức ảnh nhỏ 14×48 pixel phức, gồm 2 kênh số thực [Re, Im] → 1.344 con số thực mỗi mẫu.",
      },
      {
        label: "Bước 2 · So sánh độ nhiễu của 3 fixture",
        latex: String.raw`\begin{aligned}
\text{low}\ (-2\ \mathrm{dB}) &: N_0 = 10^{0.2} \approx 1.585 \\
\text{mid}\ (8\ \mathrm{dB}) &: N_0 = 10^{-0.8} \approx 0.158 \\
\text{high}\ (14\ \mathrm{dB}) &: N_0 = 10^{-1.4} \approx 0.040
\end{aligned}`,
        meaning: "Từ low lên high, công suất nhiễu giảm gần 40 lần! Nhìn heatmap của low.npz bạn sẽ thấy h_LS lốm đốm sạn cực mạnh so với h_perfect mượt mà.",
      },
    ],
    exploreTasks: [
      "Chuyển giữa 3 fixture low (-2 dB), mid (8 dB), high (14 dB) rồi so sánh bản đồ |h_LS| với bản đồ thật |h_perfect|.",
      "Nhấp trực tiếp vào từng ô (Symbol, Subcarrier) trên lưới để xem phần thực Re, phần ảo Im và độ chênh sai số tuyệt đối.",
      "Chuyển xem kênh Re/Im vs độ lớn |H|: có những vùng biên độ |H| trông ổn nhưng pha vẫn có thể sai lệch mạnh!",
    ],
    faqs: [
      {
        q: "Tại sao không đặt hoa tiêu DM-RS ở mọi ô cho ước lượng chính xác tuyệt đối?",
        a: "Nếu ô nào cũng chỉ chứa hoa tiêu đã biết trước thì chẳng còn ô nào để chở dữ liệu của người dùng nữa (thông lượng = 0)! DM-RS là sự cân bằng giữa độ chính xác ước lượng và tốc độ truyền.",
      },
      {
        q: "Hai khái niệm 'lưới DM-RS minh họa' và 'Sionna fixture thật' trong chương này khác gì nhau?",
        a: "Sionna lưu đầu ra h_LS, h_perfect và SNR trong file .npz, không lưu nguyên lưới bit X/Y và pilot mask gốc. Do đó vị trí DM-RS hiển thị trên lưới là minh họa theo cấu hình PUSCH, còn giá trị h_LS, h_perfect là số liệu thật từ Sionna.",
      },
    ],
    repoBridge:
      "Ba file service/fixtures/{low,mid,high}.npz là nguồn dữ liệu cho toàn bộ các demo trực tiếp của web app. Chương 03 sẽ đi từng bước toán học từ Y, X sang h_LS rồi cộng phần dư Δh.",
  },

  ch03: {
    chapterId: "ch03",
    headline: "LS chia thẳng Y/X nên kéo cả nhiễu W vào kênh; AI chỉ cần học phần bù Δh quanh số 0",
    problem:
      "Tại các ô hoa tiêu, ta biết chắc ký tự phát X và thu được Y = H·X + W. Cách tự nhiên nhất để tìm kênh H là chia Y cho X (ước lượng Least Squares — LS). Nhược điểm chí mạng là phép chia kéo luôn toàn bộ nhiễu nhiệt W/X chui thẳng vào bản đồ kênh ước lượng. Khi SNR thấp (-2 dB), nhiễu lớn hơn cả tín hiệu làm bản đồ h_LS bị biến dạng nặng.",
    withoutIt:
      "Nếu không nắm rõ bản chất phép chia phức LS và cơ chế 'học phần dư' (Residual Learning), bạn sẽ không hiểu tại sao CNNChannelEstimator lại cộng grid + delta ở src/models.py:L31 thay vì xuất thẳng kênh h_hat.",
    mechanism: [
      {
        title: "Chia số phức tại ô hoa tiêu DM-RS",
        detail: "Nhân tử và mẫu với X* để khử pha của hoa tiêu. Tín hiệu kênh H tách ra rõ ràng nhưng phần nhiễu W·X*/|X|² vẫn còn nguyên.",
        ioTag: "H_LS = H + W·X*/|X|²",
      },
      {
        title: "Nội suy từ hoa tiêu ra toàn lưới 14×48",
        detail: "Nội suy bậc 0 (nearest-neighbor nn) copy giá trị gần nhất tạo bậc thang; nội suy tuyến tính (lin) nối thẳng mịn hơn.",
        ioTag: "Sparse H_LS → Full grid",
      },
      {
        title: "Mạng AI chỉ dự đoán phần hiệu chỉnh Δh",
        detail: "Học phần dư Δh ≈ −(nhiễu) dễ hơn rất nhiều so với học toàn bộ biên độ kênh từ con số 0, đồng thời giữ đường tắt đồng nhất (skip connection).",
        ioTag: "Δh = f_θ(h_LS)",
      },
      {
        title: "Cộng phần dư & tối ưu sai số MSE",
        detail: "Lấy h_hat = h_LS + Δh rồi đo khoảng cách bình phương trung bình trên cả hai thành phần Re và Im so với kênh hoàn hảo h_perfect.",
        ioTag: "h_hat = h_LS + Δh",
      },
    ],
    workedScenario:
      "Theo dõi phép tính LS tại một ô hoa tiêu QPSK chuẩn hóa (|X| = 1) với kênh thật H = 0.6 + 0.8j và một mẫu nhiễu ngẫu nhiên W = −0.1 + 0.2j.",
    workedSteps: [
      {
        label: "Bước 1 · Tính tín hiệu thu được Y = H·X + W",
        latex: String.raw`\begin{aligned}
X &= 0.707 + 0.707j \quad (|X|^2 = 1) \\
Y &= (-0.141 + 0.990j) + (-0.1 + 0.2j) \\
  &= -0.241 + 1.190j
\end{aligned}`,
        meaning: "Nhiễu W trộn lẫn hoàn toàn vào tín hiệu thu Y; bộ thu không cách nào tách riêng W ra khỏi H·X chỉ bằng một mẫu đơn.",
      },
      {
        label: "Bước 2 · Thực hiện phép chia ước lượng LS",
        latex: String.raw`\begin{aligned}
\hat{H}_{\mathrm{LS}} &= \frac{Y \cdot X^*}{|X|^2} \\
&= (0.6 + 0.8j) + (0.071 + 0.212j) \\
&= 0.671 + 1.012j
\end{aligned}`,
        meaning: "Độ lệch giữa h_LS và H đúng bằng nhiễu đã xoay pha (+0.071 + 0.212j). Ở 1 ô duy nhất, LS bó tay không thể giảm được độ lệch này.",
      },
      {
        label: "Bước 3 · Vai trò của phần dư AI (Δh) và hàm mất mát MSE",
        latex: String.raw`\begin{aligned}
\Delta h^* &\approx -0.071 - 0.212j \\
\hat{h} &= \hat{h}_{\mathrm{LS}} + \Delta h^* = 0.600 + 0.800j
\end{aligned}`,
        meaning: "Nhờ nhìn đồng thời nhiều ô hàng xóm quanh (s, f), mạng AI nhận diện đốm nhảy đột ngột và sinh phần bù Δh ngược dấu để triệt tiêu nhiễu!",
      },
    ],
    exploreTasks: [
      "Chọn SNR = Mid (8 dB), kéo thanh Symbol và Subcarrier rồi bấm 'Tự chạy' để xem trọn 7 bước biến đổi tại đúng một ô thật.",
      "So sánh bước 4 (nội suy nn vs lin): hãy nhớ đây là minh họa trực quan phân biệt cơ chế hai kiểu nội suy; fixture gốc của repo dùng nội suy của Sionna.",
      "Chuyển sang bước 6–7: đối chiếu sai số tuyệt đối trước và sau khi cộng Δh do ONNX Runtime tính thật.",
    ],
    faqs: [
      {
        q: "Tại sao Residual Learning (h_LS + Δh) lại vượt trội hơn việc bắt CNN đoán thẳng h_hat?",
        a: "Ngay khi mới khởi tạo trọng số ngẫu nhiên gần 0, mô hình Residual đã xuất ra ≈ h_LS (tức không tệ hơn baseline). Gradient chỉ tập trung học phần nhiễu còn dư Δh có phương sai nhỏ và xoay quanh 0, nên hội tụ nhanh và ổn định hơn hẳn.",
      },
      {
        q: "Ghi chú trong repo nhắc đến khác biệt 'nn' vs 'lin' là gì?",
        a: "Nội suy láng giềng gần nhất (nn) có sai số bậc thang lớn hơn tuyến tính (lin) nên dễ tạo ra phần gain đẹp hơn nếu so sánh lệch. Khi đánh giá khoa học, luôn phải ghi rõ baseline đang dùng kiểu nội suy nào để tránh so sánh khập khiễng.",
      },
    ],
    repoBridge:
      "Phương thức forward(y, no) tại src/models.py:L27-L32 gói trọn 3 dòng: h_ls, err_var = self.ls_estimator(y, no) → delta = self.refine(grid) → h_hat = self._from_grid(grid + delta, shape). Chương 03B xem tiếp h_hat đi vào bộ cân bằng kênh ra sao.",
  },

  ch03b: {
    chapterId: "ch03b",
    headline: "ZF chia thẳng 1/h dễ thổi bùng nhiễu ở hố sâu fading; LMMSE hãm phanh bằng (N₀ + σ²_err)",
    problem:
      "Sau khi đã có ước lượng kênh h_hat, bộ thu cần gỡ méo để lấy lại ký tự gốc X. Bộ cân bằng Zero Forcing (ZF) chỉ đơn giản lấy Y / h_hat. Nghe rất hợp lý, nhưng khi sóng rơi vào hố fading (|h_hat| rất nhỏ, ví dụ 0.05), phép chia 1/0.05 = 20 sẽ khuếch đại nhiễu mạnh gấp 400 lần công suất! LMMSE khắc phục bằng cách cộng thêm số hạng giảm chấn ở mẫu số.",
    withoutIt:
      "Bạn sẽ không giải thích được câu hỏi phỏng vấn kinh điển: 'Tại sao giảm MSE ước lượng kênh tới 50% mà BLER lại không giảm đúng 50%?', và cũng bỏ sót một hạn chế thực tế trong code repo (err_var của LS chưa được cập nhật lại sau AI).",
    mechanism: [
      {
        title: "So sánh bộ lọc ZF và LMMSE",
        detail: "ZF triệt tiêu méo kênh tuyệt đối nhưng phóng đại nhiễu. LMMSE cân bằng giữa gỡ méo và tránh khuếch đại nhiễu khi |h| nhỏ.",
        ioTag: "W_LMMSE = ĥ* / (|ĥ|² + N₀ + σ²_err)",
      },
      {
        title: "Tính độ tin cậy mềm (LLR) cho từng bit",
        detail: "Thay vì chốt cứng 0 hoặc 1 ngay lập tức, bộ giải điều chế xuất con số LLR: trị tuyệt đối càng lớn càng tự tin về dấu bit.",
        ioTag: "x̂, SINR → soft LLR",
      },
      {
        title: "Giải mã sửa lỗi LDPC & kiểm tra CRC",
        detail: "LDPC kết hợp LLR của hàng trăm bit trong một khối để cứu các bit bị nhiễu. Chỉ cần CRC phát hiện dù 1 bit sai sót → cả khối tính lỗi (BLER).",
        ioTag: "LLR → LDPC → Bits + CRC",
      },
      {
        title: "Hạn chế giữ nguyên err_var của LS trong repo",
        detail: "Dòng 32 src/models.py trả thẳng err_var của LS cho LMMSE dù h_hat đã sạch hơn nhiều — tức bộ thu chưa biết AI đã cải thiện độ tin cậy!",
        ioTag: "return h_hat, err_var (cũ của LS)",
      },
    ],
    workedScenario:
      "Đặt một ô lưới rơi vào hố fading sâu |h| = 0.2, phương sai nhiễu N₀ = 0.158 (8 dB) và sai số ước lượng σ²_err = 0.05 để so sánh trực tiếp độ lợi của ZF vs LMMSE.",
    workedSteps: [
      {
        label: "Bước 1 · Hệ số khuếch đại của bộ cân bằng ZF",
        latex: String.raw`W_{\mathrm{ZF}} = \frac{1}{0.2} = 5.0 \implies \text{Noise power} \times 5^2 = 25\times`,
        meaning: "Chỉ riêng ô yếu sóng này, ZF làm công suất nhiễu bùng lên gấp 25 lần — nhấn chìm hoàn toàn bit dữ liệu!",
      },
      {
        label: "Bước 2 · Hệ số lọc có giảm chấn của LMMSE",
        latex: String.raw`\begin{aligned}
W_{\mathrm{LMMSE}} &= \frac{0.2}{0.2^2 + 0.158 + 0.05} \\
&= \frac{0.2}{0.248} \approx 0.806
\end{aligned}`,
        meaning: "Nhờ cộng thêm (N₀ + σ²_err) dưới mẫu, LMMSE tự động hạ hệ số từ 5.0 xuống 0.806, ngăn nhiễu phát nổ dù biên độ tín hiệu bị co nhẹ.",
      },
      {
        label: "Bước 3 · Hệ quả của việc giữ nguyên σ²_err cũ của LS",
        latex: String.raw`\sigma^2_{\mathrm{err,AI}} < \sigma^2_{\mathrm{err,LS}} \implies \text{LLR chưa tối ưu hoàn toàn}`,
        meaning: "Khi h_hat đã tốt hơn nhưng LMMSE vẫn nhận σ²_err lớn của LS, bộ giải mã LDPC hơi 'dè dặt' hơn mức cần thiết — đây là điểm sáng giá để nêu khi thuyết trình hướng cải tiến repo!",
      },
    ],
    exploreTasks: [
      "Kéo độ lớn kênh |H| xuống gần 0.15 và tăng nhiễu: so sánh đám mây chòm sao sau ZF (nổ tung ra ngoài) vs sau LMMSE (tụ gọn quanh gốc).",
      "Quan sát chỉ số khuếch đại nhiễu: hiểu trực quan tại sao không hệ thống 5G thương mại nào dùng ZF thuần túy cho giải mã mềm LDPC.",
      "Tập diễn giải lại bằng lời: mối quan hệ từ h_hat sạch → LLR chính xác → LDPC dễ hội tụ → BLER giảm (nhưng phi tuyến!).",
    ],
    faqs: [
      {
        q: "Tại sao giảm MSE ước lượng kênh không làm BLER giảm theo đúng cùng một tỷ lệ?",
        a: "Vì LDPC có hiệu ứng ngưỡng (waterfall curve) rất phi tuyến: khi SNR còn quá thấp (-2 dB), giảm MSE 76% vẫn chưa đủ kéo cả khối vượt ngưỡng giải mã; còn khi SNR quá cao (16 dB), bản thân LS đã đủ sạch để đạt gần 0 lỗi nên cải thiện thêm MSE gần như không đổi BLER nhiều.",
      },
      {
        q: "Nếu muốn sửa hạn chế err_var trong src/models.py thì làm thế nào?",
        a: "Có thể cho mạng neural xuất thêm một đầu ra thứ hai dự đoán log-variance của sai số còn lại (heteroscedastic loss / NLL) hoặc hiệu chỉnh theo bảng thực nghiệm trên tập validation thay vì trả nguyên err_var của LS.",
      },
    ],
    repoBridge:
      "Dòng return h_hat, err_var tại src/models.py:L32 nối trực tiếp sang bộ cân bằng LMMSE và giải mã LDPC bên trong PUSCHReceiver của Sionna. Kết thúc Level 2, sang Level 3 (Chương 04A) ta bắt đầu mổ xẻ bộ não AI.",
  },
};
