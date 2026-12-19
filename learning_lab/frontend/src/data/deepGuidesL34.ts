import type { DeepGuideEntry } from "./deepGuidesTypes";

export const DEEP_GUIDES_L34: Record<string, DeepGuideEntry> = {
  ch04a: {
    chapterId: "ch04a",
    headline: "Mạng Neural chỉ là hàng nghìn phép nhân-cộng nhỏ, tự sửa trọng số bằng đạo hàm (Backprop)",
    problem:
      "Trước khi bước vào CNN 28.930 tham số hay Transformer 25.570 tham số, người mới thường coi Deep Learning như một chiếc hộp đen thần bí. Thực tế, mọi mạng neural đều ghép từ cùng một viên gạch duy nhất: lấy đầu vào nhân với trọng số (weight), cộng độ lệch (bias), bẻ cong qua hàm phi tuyến ReLU, đo xem sai khác với đáp án bao xa (MSE Loss), rồi dịch trọng số ngược chiều độ dốc để sai số nhỏ dần.",
    withoutIt:
      "Nếu không hiểu gradient descent và Adam, bạn sẽ không hình dung được vì sao learning rate quá lớn lại làm hàm loss vọt tung, hoặc vì sao mạng neural lại cần hàm kích hoạt ReLU thay vì chỉ xếp chồng các lớp tuyến tính.",
    mechanism: [
      {
        title: "Lan truyền xuôi (Forward Pass)",
        detail: "Đầu vào x nhân trọng số w, cộng bias b, rồi đi qua ReLU(z) = max(0, z) để tạo dự đoán y_hat.",
        ioTag: "x → z = wx+b → a = ReLU(z)",
      },
      {
        title: "Chấm điểm bằng hàm mất mát MSE",
        detail: "Lấy bình phương chênh lệch giữa dự đoán y_hat và đáp án thật y. MSE luôn ≥ 0 và bằng 0 khi đoán trúng hoàn toàn.",
        ioTag: "L = (y_hat − y)²",
      },
      {
        title: "Lan truyền ngược (Backpropagation)",
        detail: "Áp dụng quy tắc đạo hàm hợp (chain rule) từ cuối mạng ngược về đầu để biết tăng/giảm từng trọng số sẽ làm loss tăng hay giảm bao nhiêu.",
        ioTag: "∂L/∂w = ∂L/∂y_hat · ∂y_hat/∂w",
      },
      {
        title: "Cập nhật trọng số bằng SGD / Adam",
        detail: "Bước ngược chiều đạo hàm với kích thước learning rate η. Adam giữ thêm trung bình động (m) và bình phương gradient (v) để bước êm hơn.",
        ioTag: "w ← w − η · step",
      },
    ],
    workedScenario:
      "Xét 1 neuron đơn giản không qua ReLU (tuyến tính) đang học khử nhiễu: đầu vào x = 2.0, đáp án thật y = 1.0, trọng số khởi tạo w = 0.2, bias b = 0.0, learning rate η = 0.05.",
    workedSteps: [
      {
        label: "Bước 1 · Dự đoán ban đầu và tính sai số MSE",
        latex: String.raw`\begin{aligned}
\hat{y} &= 0.2 \times 2.0 + 0 = 0.40 \\
\mathcal{L} &= (\hat{y} - y)^2 = (0.40 - 1.0)^2 = 0.36
\end{aligned}`,
        meaning: "Dự đoán hiện còn thấp hơn đáp án thật 0.60 đơn vị → hàm lỗi L = 0.36.",
      },
      {
        label: "Bước 2 · Tính độ dốc (gradient) theo trọng số w",
        latex: String.raw`\begin{aligned}
\frac{\partial \mathcal{L}}{\partial w} &= 2(\hat{y} - y)\cdot x \\
&= 2(-0.60)(2.0) = -2.40
\end{aligned}`,
        meaning: "Đạo hàm âm (−2.40) báo hiệu: muốn giảm lỗi L, ta phải TĂNG trọng số w lên.",
      },
      {
        label: "Bước 3 · Cập nhật w một bước Gradient Descent và kiểm tra lại",
        latex: String.raw`\begin{aligned}
w_{\mathrm{new}} &= 0.2 - 0.05(-2.40) = 0.32 \\
\hat{y}_{\mathrm{new}} &= 0.32 \times 2.0 = 0.64, \quad \mathcal{L}_{\mathrm{new}} = 0.1296
\end{aligned}`,
        meaning: "Chỉ sau đúng 1 bước cập nhật, hàm lỗi đã tụt mạnh từ 0.36 xuống còn 0.1296 (giảm 64%)!",
      },
    ],
    exploreTasks: [
      "Trong Mini NN Playground bên dưới, thử bấm từng bước Gradient Descent và theo dõi giá trị w, gradient và loss cùng giảm.",
      "Kéo learning rate lên quá lớn: quan sát quả bóng lỗi nhảy qua lại hai bên thung lũng thay vì tụ xuống đáy.",
      "Để ý vai trò của ReLU: nếu không có hàm phi tuyến, dù xếp 5 lớp liên tiếp cũng chỉ tương đương đúng 1 phép nhân ma trận duy nhất.",
    ],
    faqs: [
      {
        q: "Tại sao trong repo dùng bộ tối ưu Adam (src/train.py) thay vì Gradient Descent thuần (SGD)?",
        a: "Adam tự động điều chỉnh bước nhảy riêng cho từng trọng số dựa trên lịch sử gradient (momentum bậc 1 và phương sai bậc 2). Điều này giúp các mô hình ước lượng kênh (nhất là Transformer) hội tụ nhanh và ổn định hơn trên nhiều mức SNR khác nhau.",
      },
      {
        q: "Overfitting là gì trong bài toán ước lượng kênh 5G?",
        a: "Là khi mạng học thuộc lòng đúng những mẫu nhiễu trong tập huấn luyện nhưng lại dự đoán tệ trên kênh mới. Trong repo, Sionna sinh dữ liệu kênh mới liên tục ở từng batch training nên giảm mạnh rủi ro học thuộc lòng, miễn là dải SNR và tốc độ đánh giá đủ gần phân bố huấn luyện.",
      },
    ],
    repoBridge:
      "Vòng lặp forward → MSE loss → backward → optimizer.step() với Adam chính là xương sống của src/train.py. Chương 04B ghép các trọng số đó thành cửa sổ trượt 3×3 của CNNChannelEstimator.",
  },

  ch04: {
    chapterId: "ch04",
    headline: "CNN 5 lớp trượt cửa sổ 3×3 trên lưới 2D [14×48] để vừa khử nhiễu theo tần số vừa theo thời gian",
    problem:
      "Một điểm nhiễu ngẫu nhiên ở ô (s, f) không hề giống các ô xung quanh, trong khi kênh vật lý thật H biến thiên rất mượt theo cả 14 symbol thời gian (T_c ≈ 12.1 ms ≫ 1 ms) lẫn 48 sóng mang con (B_c ≈ 2 MHz > 720 kHz). Mạng tích chập 2D (CNN) giải quyết bài toán này cực kỳ tự nhiên bằng cách đặt một khung kính lúp 3×3 trượt qua từng ô để đối chiếu với 8 ô hàng xóm.",
    withoutIt:
      "Bạn sẽ không hiểu vì sao CNNChannelEstimator chỉ có 28.930 tham số (~115 KiB) nhưng vẫn vượt qua LS tới ~0.6 dB và nhanh hơn Transformer trên CPU, cũng không tự tính lại được chính xác con số 28.930 khi phỏng vấn.",
    mechanism: [
      {
        title: "Đầu vào 2 kênh [Re, Im] cỡ 14×48",
        detail: "Hàm _to_grid chuyển lưới phức h_LS thành ảnh 2 kênh float32 [N, 2, 14, 48].",
        ioTag: "[N, 2, 14, 48]",
      },
      {
        title: "Lớp Conv1 nâng chiều lên 32 bản đồ đặc trưng",
        detail: "Conv2d(2→32, kernel=3, padding=1) + ReLU giữ nguyên cỡ 14×48 và phát hiện 32 mẫu biến thiên cục bộ đầu tiên.",
        ioTag: "Conv1: 2→32 (608 params)",
      },
      {
        title: "3 khối Conv 32→32 mở rộng tầm nhìn 11×11",
        detail: "Mỗi lớp 3×3 nối tiếp mở rộng vùng nhìn thêm +2 ô mỗi chiều: 3×3 → 5×5 → 7×7 → 9×9 → 11×11 ở lớp thứ 5.",
        ioTag: "3× Conv(32→32): 27,744 params",
      },
      {
        title: "Lớp Conv5 xuất Δh 2 kênh & cộng skip",
        detail: "Conv2d(32→2, padding=1) KHÔNG có ReLU ở cuối để phần bù Δh có thể mang cả dấu dương lẫn âm trước khi cộng h_LS + Δh.",
        ioTag: "Conv5: 32→2 (578 params)",
      },
    ],
    workedScenario:
      "Tự tính tay chính xác 100% số tham số của CNNChannelEstimator trong src/models.py:L35-L42 (hidden=32, num_blocks=3, kernel=3×3, có bias) và đối chiếu trực tiếp với file cnn_refiner.onnx thật.",
    workedSteps: [
      {
        label: "Bước 1 · Công thức tham số cho một lớp Conv2d(C_in → C_out, 3×3)",
        latex: String.raw`P_{\mathrm{conv}} = C_{\mathrm{in}} \cdot C_{\mathrm{out}} \cdot (3 \times 3) + C_{\mathrm{out}}`,
        meaning: "Mỗi bộ lọc có C_in×9 trọng số nhân cộng và đúng 1 hệ số bias cho mỗi kênh đầu ra.",
      },
      {
        label: "Bước 2 · Tính riêng từng lớp trong kiến trúc 5 lớp",
        latex: String.raw`\begin{aligned}
\mathrm{Conv1}\ (2\to 32) &= 2\cdot 32\cdot 9 + 32 = 608 \\
\mathrm{Conv2,3,4}\ (32\to 32) &= 3\times(32^2\cdot 9 + 32) = 27{,}744 \\
\mathrm{Conv5}\ (32\to 2) &= 32\cdot 2\cdot 9 + 2 = 578
\end{aligned}`,
        meaning: "Gần 96% tham số nằm ở 3 lớp ẩn 32→32 giữa mạng để học các bộ lọc làm mượt đa hướng 2D.",
      },
      {
        label: "Bước 3 · Cộng tổng và kiểm tra dung lượng FP32",
        latex: String.raw`\begin{aligned}
P_{\mathrm{total}} &= 608 + 27{,}744 + 578 = \mathbf{28{,}930} \\
\mathrm{Size}_{\mathrm{FP32}} &= 28{,}930 \times 4\ \mathrm{bytes} \approx 113.0\ \mathrm{KiB}
\end{aligned}`,
        meaning: "Chính xác tuyệt đối 28.930 tham số (khớp với đáp án exact-match ở Chương 08)! Độ lệch tối đa giữa bộ chạy NumPy thuần của Lab và ONNX Runtime thật chỉ 2.38 × 10⁻⁷.",
      },
    ],
    exploreTasks: [
      "Chuyển qua lại giữa 'Chế độ 1 · Trọng số ONNX Thật' và 'Chế độ 2 · Học nguyên lý' để phân biệt rõ trọng số học được từ dữ liệu vs kernel làm mượt minh họa.",
      "Bấm 'Tự chạy' 9 ô nhân-cộng của cửa sổ 3×3: nhìn giá trị tổng tích lũy thay đổi từng ô và cộng thêm bias trước khi qua ReLU.",
      "So sánh bản đồ đặc trưng Trước ReLU vs Sau ReLU: toàn bộ các ô âm bị cắt phẳng về 0, riêng lớp Conv5 không có ReLU để giữ giá trị Δh âm/dương.",
    ],
    faqs: [
      {
        q: "Tại sao lớp cuối cùng Conv5 tuyệt đối KHÔNG được đặt hàm ReLU?",
        a: "Vì phần bù Δh = h_perfect − h_LS có thể mang giá trị dương (khi LS đánh giá thấp) hoặc giá trị âm (khi LS bị nhiễu vọt cao). Nếu gắn ReLU ở đầu ra cuối, mạng mất hoàn toàn khả năng trừ bớt nhiễu dương!",
      },
      {
        q: "Padding=1 có vai trò gì trong Conv2d 3×3?",
        a: "Bổ sung một viền số 0 quanh mép lưới 14×48 giúp đầu ra vẫn giữ nguyên kích thước 14×48 sau mọi lớp, không bị co nhỏ dần về 12×46 → 10×44 khi đi qua 5 lớp.",
      },
      {
        q: "Số vùng nhìn (receptive field) 11×11 được tính ra sao?",
        a: "Mỗi lớp 3×3 stride=1 mở rộng vùng nhìn thêm 2 ô so với lớp trước: lớp 1 = 3×3, lớp 2 = 5×5, lớp 3 = 7×7, lớp 4 = 9×9, lớp 5 = 11×11 — bao phủ hơn 78% chiều thời gian 14 symbol!",
      },
    ],
    repoBridge:
      "Mã nguồn tại src/models.py:L35-L42 chỉ dài vỏn vẹn 8 dòng! Trọng số thật trích từ service/artifacts/cnn_refiner.onnx qua learning_lab/backend/onnx_weights.py. Chương 04C đặt CNN lên bàn cân với Transformer.",
  },

  ch04c: {
    chapterId: "ch04c",
    headline: "Transformer trong repo chạy 1D dọc 48 sóng mang, không có Positional Encoding và chậm hơn CNN",
    problem:
      "Transformer rất nổi tiếng ở ngôn ngữ (LLM), vậy đưa nó vào ước lượng kênh 5G có thắng CNN không? Trong repo này, TransformerChannelEstimator biến mỗi symbol thành một 'câu dài 48 từ' (48 subcarrier) rồi dùng Self-Attention để mỗi sóng mang tham khảo cả 47 sóng mang khác. Thiết kế hiện tại cố ý giữ gọn (d_model=32, 4 heads, 2 layers) nhưng bộc lộ hai điểm yếu kiến trúc rất rõ đáng để học hỏi.",
    withoutIt:
      "Người mới dễ rơi vào ngộ nhận 'Transformer luôn xịn hơn CNN' hoặc 'ít tham số hơn thì chắc chắn chạy nhanh hơn'. Mổ xẻ trực tiếp kiến trúc trong src/models.py giúp bạn phản biện chính xác bằng toán học và số liệu đo thật.",
    mechanism: [
      {
        title: "Cắt rời từng symbol thành chuỗi 48 token",
        detail: "Lệnh reshape(n * s, f, c) coi 14 symbol thời gian là 14 mẫu độc lập hoàn toàn — không cho chúng giao tiếp với nhau!",
        ioTag: "[N, 2, 14, 48] → [N·14, 48, 2]",
      },
      {
        title: "Chiếu tuyến tính lên không gian d_model = 32",
        detail: "Lớp Linear(2→32) nhúng cặp [Re, Im] thành vector 32 chiều nhưng KHÔNG cộng Positional Encoding (vị trí sóng mang).",
        ioTag: "in_proj: 2→32 (96 params)",
      },
      {
        title: "2 lớp Self-Attention 48×48 (4 heads, d_k=8)",
        detail: "Mỗi sóng mang tính độ tương đồng dot-product QKᵀ/√8 với mọi sóng mang khác → chi phí tăng theo bình phương O(F²).",
        ioTag: "2× (MHA + FFN128 + 2LN)",
      },
      {
        title: "Chiếu ngược về Δh 2 kênh & ghép lại lưới",
        detail: "Linear(32→2) đưa về [Re, Im] rồi permute lại [N, 2, 14, 48] để cộng phần dư grid + delta.",
        ioTag: "out_proj: 32→2 (66 params)",
      },
    ],
    workedScenario:
      "Kiểm tra công thức Scaled Dot-Product Attention và tự tính tổng 25.570 tham số của TransformerChannelEstimator tại src/models.py:L45-L62.",
    workedSteps: [
      {
        label: "Bước 1 · Công thức Attention cho từng Head (d_k = 32/4 = 8)",
        latex: String.raw`\mathrm{Attn}(Q, K, V) = \mathrm{softmax}\!\left(\frac{QK^\top}{\sqrt{8}}\right)V`,
        meaning: "Chia cho √8 giữ phương sai của dot-product ổn định quanh 1 trước khi qua softmax, tránh bị bão hòa gradient.",
      },
      {
        label: "Bước 2 · Đếm tham số của 1 TransformerEncoderLayer (d=32, FFN=128)",
        latex: String.raw`\begin{aligned}
\mathrm{MHA} &= 4 \times (32^2 + 32) = 4{,}224 \\
\mathrm{FFN} &= (32\cdot 128 + 128) + (128\cdot 32 + 32) = 8{,}352 \\
2\times\mathrm{LN} &= 4 \times 32 = 128 \implies \text{Layer} = 12{,}704
\end{aligned}`,
        meaning: "Hai phần ba tham số mỗi lớp thực chất nằm trong mạng Feed-Forward 32→128→32, không phải trong ma trận Q/K/V!",
      },
      {
        label: "Bước 3 · Cộng tổng toàn mạng và giải thích độ trễ CPU",
        latex: String.raw`\begin{aligned}
P_{\mathrm{total}} &= 96 + 2 \times 12{,}704 + 66 = \mathbf{25{,}570} \\
\mathrm{CPU\ p50} &: \text{Trans } 3.05\ \mathrm{ms} > \text{CNN } 1.78\ \mathrm{ms}
\end{aligned}`,
        meaning: "Tuy ít tham số hơn CNN (25.570 vs 28.930), Transformer lại có độ trễ lớn hơn 71% do tính ma trận Attention 48×48 và nhiều phép transpose/softmax.",
      },
    ],
    exploreTasks: [
      "Chọn từng Layer (1/2) và Head (1..4) trên heatmap Attention 48×48 trích thẳng từ transformer_refiner.onnx thật (parity 1.64e-7).",
      "Quan sát xem bản đồ Attention có xuất hiện đường chéo mượt (sóng mang gần nhau chú ý nhau) hay phân tán phẳng do thiếu Positional Encoding.",
      "Tự trả lời: nếu thêm Positional Encoding 2D hoặc Attention cả trên trục 14 symbol thì hiệu năng sẽ đổi ra sao?",
    ],
    faqs: [
      {
        q: "Thiếu Positional Encoding thực sự gây hậu quả gì với Self-Attention?",
        a: "Self-Attention vốn bất biến theo hoán vị (permutation-equivariant): nếu bạn xáo trộn thứ tự 48 sóng mang con, mô hình vẫn tính ra đúng cùng một tập trọng số tương tác. Nó chỉ còn dựa vào giá trị [Re, Im] chứ không biết hai sóng mang nào thực sự đứng cạnh nhau.",
      },
      {
        q: "Tại sao trong 1 vài fixture (-2 dB), Transformer vẫn có MSE thấp hơn CNN dù thiết kế 1D?",
        a: "Vì ở -2 dB nhiễu cực lớn lấn át cấu trúc cục bộ 3×3 của CNN, khả năng gom trung bình toàn cục xuyên suốt cả 48 sóng mang của Self-Attention tỏ ra rất lợi thế trong việc khử nhiễu nền trên diện rộng.",
      },
    ],
    repoBridge:
      "Mã nguồn tại src/models.py:L45-L62 (reshape(n * s, f, c) tại dòng 58). Trọng số và ma trận attention thật lấy từ service/artifacts/transformer_refiner.onnx. Chương 05A bước sang quá trình huấn luyện thực tế.",
  },

  ch05: {
    chapterId: "ch05",
    headline: "Huấn luyện AI bằng dữ liệu tự sinh từ Sionna & kiểm chứng vùng suy giảm ở SNR cao",
    problem:
      "Trong bài toán thực tế ngoài đời, kiếm đâu ra hàng chục nghìn nhãn kênh hoàn hảo h_perfect để dạy AI? Repository giải quyết cực kỳ khéo bằng trình giả lập vật lý Sionna: mỗi bước huấn luyện tự sinh ra một lô kênh mới, cho đi qua LS thô để tạo đầu vào h_LS và dùng chính kênh thật của trình giả lập làm đáp án thầy giáo. Sau khi train xong, ta còn phải quét SNR rộng từ −4 đến +20 dB để phát hiện xem mô hình có gặp 'vùng tác dụng ngược' ở SNR cao không.",
    withoutIt:
      "Bạn sẽ không phân biệt được đâu là đường cong loss thật vs minh họa, không hiểu khái niệm 'CSI-domain AWGN vs full PUSCH receiver', và dễ bỏ sót hiện tượng một số mẫu ở SNR 16–20 dB bị AI sửa thành tệ hơn LS gốc.",
    mechanism: [
      {
        title: "Sinh cặp (h_LS, h_perfect) bằng Sionna",
        detail: "Hàng trăm batch kênh CDL-C được trộn dải SNR huấn luyện để AI gặp đủ cả môi trường nhiễu nặng lẫn nhẹ.",
        ioTag: "Sionna → (h_LS, h_perfect)",
      },
      {
        title: "Tối ưu MSE bằng Adam trên phần dư Δh",
        detail: "Tính loss giữa h_LS + f_θ(h_LS) và h_perfect, cập nhật trọng số bằng backpropagation và lưu checkpoint tốt nhất.",
        ioTag: "min_θ ||h_LS + Δh − h_perf||²",
      },
      {
        title: "Chế độ Sư phạm chạy Adam thật trên trình duyệt",
        detail: "Do .venv web không cài PyTorch/Sionna, Training Playground chạy Adam NumPy thật trên 6 mẫu train / 2 mẫu val từ fixture Sionna.",
        ioTag: "6 train / 2 val (NumPy Adam)",
      },
      {
        title: "Quét SNR −4..+20 dB kèm thống kê phân tán",
        detail: "Đo MSE trên cả 8 mẫu mid.npz kèm Mean, Median, Std, 95% CI và đếm rõ số mẫu cải thiện vs số mẫu suy giảm.",
        ioTag: "Mean, Median, Std, CI 95%",
      },
    ],
    workedScenario:
      "Giả sử bạn chạy Training Playground ở Chế độ Sư phạm trên mid.npz (8 dB) với learning rate = 0.03, steps = 35, seed = 0.",
    workedSteps: [
      {
        label: "Bước 1 · Hàm mục tiêu MSE trên tập 6 mẫu huấn luyện",
        latex: String.raw`\mathcal{L}(\theta) = \frac{1}{6}\sum_{i=1}^{6} \big\| h_{\mathrm{LS}}^{(i)} + \Delta h_\theta^{(i)} - h_{\mathrm{perf}}^{(i)} \big\|_2^2`,
        meaning: "Mỗi bước Adam tính đúng gradient theo kernel 3×3 và bias, sau đó kiểm chứng chéo trên 2 mẫu Validation không dùng để học.",
      },
      {
        label: "Bước 2 · So sánh sai số trước và sau khi mô hình hội tụ",
        latex: String.raw`\mathrm{Gain}\% = \frac{\mathrm{MSE}_{\mathrm{LS,val}} - \mathrm{MSE}_{\mathrm{final,val}}}{\mathrm{MSE}_{\mathrm{LS,val}}} \times 100\%`,
        meaning: "Nếu học đúng tốc độ, cả hai đường Train MSE và Validation MSE cùng hạ êm xuống dưới đường chuẩn Raw LS.",
      },
      {
        label: "Bước 3 · Đọc đúng giới hạn của phép quét SNR miền CSI",
        latex: String.raw`h_{\mathrm{noisy}} = h_{\mathrm{perfect}} + w_{\mathrm{CSI}}, \qquad \sigma_w^2 = 10^{-\mathrm{SNR}/10}`,
        meaning: "Bơm nhiễu trực tiếp lên h_perfect khác với chạy đủ chuỗi OFDM + DM-RS + nội suy LS + LDPC! Vì thế bảng quét SNR chỉ dùng để minh họa hiện tượng error floor, không thay thế benchmark BLER đầy đủ.",
      },
    ],
    exploreTasks: [
      "Thử tăng Learning rate lên 0.12 và Training steps = 80 rồi bấm 'Chạy Huấn luyện': quan sát đường loss rung lắc mạnh hoặc vượt ngược lên trên.",
      "Đổi sang mid/high/low fixture và xem kernel 3×3 học được thay đổi độ nặng của ô tâm so với 8 ô xung quanh.",
      "Trong biểu đồ SNR Sweep bên dưới, kéo thử custom SNR lên 16–20 dB và để ý số mẫu bị suy giảm so với LS gốc.",
    ],
    faqs: [
      {
        q: "Tại sao ở SNR rất cao (16–20 dB), mạng AI đôi khi làm kết quả TỆ HƠN LS gốc?",
        a: "Khi gần như không còn nhiễu, bản đồ LS đã sát kênh thật tuyệt đối. Mọi mạng làm mượt 3×3 vẫn hơi 'bôi mờ' các biến thiên thật sắc nét của kênh và giữ lại một độ lệch dư (bias floor) nhỏ — hiện tượng kinh điển gọi là high-SNR error floor.",
      },
      {
        q: "Có thể tin hoàn toàn kết quả Training Playground NumPy thay cho PyTorch src/train.py không?",
        a: "Không — kernel 3×3 NumPy dùng ít mẫu cố định để bạn NHÌN THẤY cơ chế Adam và Train/Val curve thật (không fake biểu đồ). Để huấn luyện mô hình sản xuất đầy đủ, cần cài PyTorch + Sionna và chạy python -m src.train.",
      },
    ],
    repoBridge:
      "Xem src/train.py cho vòng lặp huấn luyện gốc bằng PyTorch + Sionna. Chương 05B hướng dẫn cách đóng gói checkpoint PyTorch thành file ONNX gọn nhẹ, kiểm chứng sai số parity < 1e-4 và lượng tử hóa INT8.",
  },

  ch05b: {
    chapterId: "ch05b",
    headline: "Xuất checkpoint PyTorch sang ONNX giúp chạy suy luận gọn nhẹ không cần cài PyTorch nặng hàng GB",
    problem:
      "Khi huấn luyện xong, file state_dict của PyTorch đòi hỏi phải cài cả bộ thư viện PyTorch khổng lồ (~2 GB) mới chạy được trên máy trạm. Để triển khai thực tế vào dịch vụ web hoặc edge RAN, repository xuất riêng phần nhánh refine sang chuẩn mở ONNX (opset 17) đi kèm trọng số FP32, kiểm tra sai số số học parity < 10⁻⁴ và băm SHA-256 để chống nhầm lẫn phiên bản.",
    withoutIt:
      "Bạn sẽ không biết tại sao thư mục service/artifacts/ lại có cặp file .onnx + .onnx.data, không biết cách bảo đảm bản ONNX tính giống hệt PyTorch gốc, và dễ mắc bẫy khi lượng tử hóa INT8 ở batch nhỏ.",
    mechanism: [
      {
        title: "Chụp đồ thị tính toán sang ONNX Opset 17",
        detail: "Tracing hàm refine(grid) với dynamic batch axis để cùng một file chạy được cả 1 mẫu lẫn 32 mẫu.",
        ioTag: "PyTorch → .onnx + .onnx.data",
      },
      {
        title: "Kiểm chứng độ tương đồng số học (Parity)",
        detail: "Chạy cùng một input mẫu qua cả PyTorch gốc lẫn ONNX Runtime và bảo đảm sai số tuyệt đối lớn nhất nhỏ hơn 1e-4.",
        ioTag: "max|f_PT(x) − f_ORT(x)| < 1e-4",
      },
      {
        title: "Đóng dấu vân tay SHA-256 provenance",
        detail: "Mỗi file artifact được lưu mã băm SHA-256 trong metadata JSON để kiểm toán chắc chắn web đang nạp đúng model đã benchmark.",
        ioTag: "SHA-256 checksum",
      },
      {
        title: "Thử nghiệm tăng tốc: TorchScript vs INT8",
        detail: "Dynamic quantization nén trọng số xuống INT8 giảm dung lượng nhưng ở batch nhỏ trên CPU lại tốn thêm chi phí đổi kiểu động!",
        ioTag: "FP32 vs TorchScript vs INT8",
      },
    ],
    workedScenario:
      "Đối chiếu trực tiếp kích thước và sai số parity của hai file ONNX thật mà server cổng 8001 đang phục vụ (dữ liệu đọc trực tiếp từ metadata /api/bundle).",
    workedSteps: [
      {
        label: "Bước 1 · Điều kiện nghiệm thu parity trước khi deploy",
        latex: String.raw`\max_{i}\big|f_{\mathrm{PyTorch}}(x)_i - f_{\mathrm{ONNX}}(x)_i\big| < 10^{-4}`,
        meaning: "Ngay cả bộ chạy NumPy thuần dùng để trực quan hóa bên trong Lab cũng đạt sai số chỉ ~2.38×10⁻⁷ (CNN) và ~1.64×10⁻⁷ (Transformer) so với ONNX Runtime!",
      },
      {
        label: "Bước 2 · So sánh dung lượng trọng số FP32 của hai mô hình",
        latex: String.raw`\begin{aligned}
\text{CNN}\ (28{,}930\ \text{params}) &\approx 113.0\ \mathrm{KiB} \\
\text{Trans}\ (25{,}570\ \text{params}) &\approx 99.9\ \mathrm{KiB}
\end{aligned}`,
        meaning: "Cả hai đều nhỏ hơn một bức ảnh đại diện! Riêng file .onnx lưu sơ đồ các lớp, còn file .onnx.data lưu các mảng số float32 đi kèm.",
      },
      {
        label: "Bước 3 · Đọc đúng bẫy INT8 Dynamic Quantization trên CPU",
        latex: String.raw`\text{Speedup}_{\mathrm{INT8,\ batch=8}} = \frac{t_{\mathrm{FP32}}}{t_{\mathrm{INT8}}} \approx 0.63\times`,
        meaning: "Chỉ số < 1.0× nghĩa là CHẬM ĐI! Vì chi phí chuyển đổi float32 ↔ int8 động tại runtime lớn hơn phần tiết kiệm tính toán ở mô hình tí hon.",
      },
    ],
    exploreTasks: [
      "Xem bảng metadata thực tế ngay dưới để đối chiếu tên file, kích thước, SHA-256 và đường dẫn artifact trong service/artifacts/.",
      "Chú ý cột parity và định dạng FP32: phân biệt rõ tối ưu kích thước file (memory) với tăng tốc độ chạy thực tế (latency).",
    ],
    faqs: [
      {
        q: "File .onnx.data tách rời có ảnh hưởng gì khi triển khai docker/server?",
        a: "Khi chép model đi nơi khác hoặc build Docker, bạn BẮT BUỘC phải mang theo cả cặp (.onnx + .onnx.data) trong cùng thư mục. Nếu chỉ copy riêng file .onnx, ONNX Runtime sẽ báo lỗi không tìm thấy trọng số.",
      },
      {
        q: "Vì sao parity không bằng đúng 0.0 tuyệt đối?",
        a: "Các bộ tối ưu phần cứng (fused kernels, SIMD FMA) thực hiện thứ tự phép cộng/nhân dấu phẩy động float32 hơi khác nhau giữa PyTorch và ONNX Runtime, tạo sai số làm tròn tự nhiên cỡ 10⁻⁷–10⁻⁶.",
      },
    ],
    repoBridge:
      "Thư mục service/artifacts/ chứa các artifact thật và file metadata JSON. Bước sang Level 4 (Chương 06A), ta đánh giá toàn diện BLER, Monte Carlo CI và thực tế độ trễ CPU so với chuẩn slot 1 ms của 5G.",
  },

  ch06: {
    chapterId: "ch06",
    headline: "Benchmark chuẩn phải đo cả độ chính xác (BLER, Margin Gain), độ tin cậy thống kê lẫn độ trễ CPU thật",
    problem:
      "Nhiều dự án AI chỉ khoe duy nhất một con số 'MSE giảm 76%' rồi kết luận mô hình sẵn sàng chạy sản phẩm. Trong kỹ thuật 5G, điều khách hàng cuối thực sự cảm nhận là tỷ lệ rớt gói BLER, công suất tiết kiệm được ở mốc 10% BLER, độ bất định thống kê của phép đo Monte Carlo, và đặc biệt: mô hình có chạy kịp ngân sách 1 mili-giây của một slot 5G hay không!",
    withoutIt:
      "Bạn sẽ không trả lời được các câu hỏi phản biện gắt gao nhất từ hội đồng kỹ thuật: 'Làm sao chứng minh 0.6 dB không phải do may mắn ngẫu nhiên?' và 'Tại sao benchmark CPU p99 của bạn lại chưa đạt chuẩn real-time PHY?'",
    mechanism: [
      {
        title: "So sánh BLER trên cùng dải SNR & seed",
        detail: "Mọi bộ ước lượng chạy trên cùng điều kiện kênh CDL-C để đo công bằng khoảng cách SNR tại mốc 10% BLER.",
        ioTag: "BLER(SNR) → Margin Gain (dB)",
      },
      {
        title: "Phân tích tương đối & đánh đổi MSE ↔ BLER",
        detail: "Bổ sung NMSE và % cải thiện tương đối để nhận diện rõ vùng có lợi lớn nhất (4–10 dB) và vùng bão hòa.",
        ioTag: "(Base − Model) / Base × 100%",
      },
      {
        title: "Độ bất định Monte Carlo (Khoảng tin cậy)",
        detail: "Vì BLER ước lượng từ số gói hữu hạn N, sai số chuẩn tỷ lệ với √(p(1−p)/N). Quá ít gói sẽ cho đường cong rung lắc!",
        ioTag: "SE = √(p(1−p) / N)",
      },
      {
        title: "Đo phân phối độ trễ CPU (p50, p95, p99)",
        detail: "Đo cả đuôi chậm p99 vì trạm gốc 5G yêu cầu deadline cứng từng slot (1 ms ở SCS 15 kHz), không chấp nhận trung bình đẹp nhưng thỉnh thoảng trễ.",
        ioTag: "p50 = 1.78 ms > 1.0 ms slot",
      },
    ],
    workedScenario:
      "Đối chiếu số liệu thực nghiệm chính trong bảng benchmark của repository tại mốc 8.0 dB, ngưỡng 10% BLER và tốc độ suy luận CPU.",
    workedSteps: [
      {
        label: "Bước 1 · Tính Margin Gain tại đúng mốc chuẩn 10% BLER",
        latex: String.raw`\begin{aligned}
\mathrm{SNR}_{\mathrm{LS,10\%}} &\approx 8.64\ \mathrm{dB} \\
\mathrm{SNR}_{\mathrm{CNN,10\%}} &\approx 7.99\ \mathrm{dB} \\
\Delta\mathrm{SNR} &\approx 8.64 - 7.99 = \mathbf{0.65\ \mathrm{dB}}
\end{aligned}`,
        meaning: "CNN cắt ngưỡng 10% BLER sớm hơn khoảng 0.6–0.65 dB so với LS chuẩn của Sionna.",
      },
      {
        label: "Bước 2 · Sai số chuẩn thống kê khi đo BLER = 0.094 với N = 320 gói",
        latex: String.raw`\begin{aligned}
\mathrm{SE} &= \sqrt{\frac{0.094 \times (1 - 0.094)}{320}} \approx 0.0163 \\
\mathrm{CI}_{95\%} &\approx 0.094 \pm 1.96(0.0163) = [0.062,\ 0.126]
\end{aligned}`,
        meaning: "Càng nhiều batch (N lớn) thì thanh sai số càng thu hẹp lại; muốn phân biệt chênh lệch 1% BLER cần hàng nghìn gói tin!",
      },
      {
        label: "Bước 3 · So sánh độ trễ CPU với ngân sách 1 slot 5G (μ=0)",
        latex: String.raw`\mathrm{CNN\ p50} = 1.78\ \mathrm{ms} > T_{\mathrm{slot}} = 1.0\ \mathrm{ms}`,
        meaning: "Đây là kết luận trung thực cực quan trọng của repo: bản ONNX CPU chưa đạt thời gian thực cứng (hard real-time) cho 1 slot 1 ms, cần TensorRT/GPU hoặc FPGA để triển khai L1 thật.",
      },
    ],
    exploreTasks: [
      "Mở phần 'Hướng dẫn đọc biểu đồ' ngay dưới mỗi đồ thị BLER/MSE/Latency để luyện cách trình bày đúng 8 câu hỏi đánh giá.",
      "So sánh p50 và p99 của CNN vs Transformer trên CPU: thấy khoảng cách giữa tốc độ trung bình và trường hợp xấu nhất.",
      "Tự kiểm tra: ở 8 dB, liệu khoảng tin cậy 95% của LS (0.338) và CNN (0.094) có chồng lấn nhau không? (Không hề — khác biệt rất chắc chắn!)",
    ],
    faqs: [
      {
        q: "Đọc biểu đồ BLER trục Y dạng logarit (10⁻³, 10⁻², 10⁻¹) khác gì trục tuyến tính?",
        a: "Trục logarit giúp bạn nhìn rõ vùng lỗi rất thấp (1% và 0.1%) nơi trạm 5G thực sự vận hành. Nếu vẽ tuyến tính, cả đường 0.01 và 0.001 đều bẹp dí sát trục 0.",
      },
      {
        q: "Làm sao đưa độ trễ CNN từ 1.78 ms xuống dưới 1 ms khi triển khai thật?",
        a: "Bốn hướng chính: (1) chuyển sang GPU/TensorRT FP16, (2) dùng kernel C++/AVX-512 chuyên biệt thay vì gọi Python/ORT runtime, (3) giảm số kênh hidden 32→16 kèm pruning có kiểm chứng BLER, hoặc (4) ánh xạ thẳng vào FPGA/ASIC trên thiết bị RU/DU.",
      },
    ],
    repoBridge:
      "Số liệu đọc từ src/evaluate.py, src/benchmark.py và src/realtime_benchmark.py. Tiếp theo (Chương 06B), ta mở rộng sang bài toán đa anten MIMO — nơi một lỗi cấu hình hình học có thể làm BLER vọt thẳng lên 100%!",
  },

  ch06b: {
    chapterId: "ch06b",
    headline: "MIMO tách nhiều luồng dữ liệu bằng ma trận H: thiếu anten thu hoặc ma trận gần suy biến sẽ nổ nhiễu",
    problem:
      "Mạng 5G tăng tốc độ gấp đôi bằng cách phát đồng thời 2 luồng dữ liệu khác nhau x₁, x₂ trên cùng một tần số và thời điểm (MIMO 2-layer). Ở phía thu, mỗi anten nhận được một hỗn hợp tuyến tính của cả x₁ lẫn x₂. Muốn giải tìm 2 ẩn số x₁, x₂, đại số tuyến tính đòi hỏi tối thiểu 2 phương trình độc lập — tức ít nhất 2 anten thu và ma trận kênh H không bị suy biến.",
    withoutIt:
      "Chính lịch sử repo đã từng gặp lỗi kinh điển: tăng num_layers=2 nhưng quên tăng anten thu trạm gốc lên 2, dẫn tới rank(H) = 1 < 2 và BLER = 100% dù có gắn thêm CNN hay Transformer!",
    mechanism: [
      {
        title: "Viết hệ phương trình tuyến tính y = Hx + w",
        detail: "Mỗi hàng của H là 1 anten thu (RX), mỗi cột là 1 luồng phát (TX). Hệ có thể giải duy nhất chỉ khi số hàng độc lập ≥ số cột.",
        ioTag: "H ∈ ℝ^(RX × TX)",
      },
      {
        title: "Kiểm tra Hạng (Rank) và Định thức det(H)",
        detail: "Với MIMO 2×2, det(H) = H₁₁H₂₂ − H₁₂H₂₁. Khi det(H) = 0, hai hàng tỷ lệ nhau → mất 1 phương trình, không thể tách 2 luồng!",
        ioTag: "det(H) = 0 → suy biến",
      },
      {
        title: "Phân tích SVD & Số điều kiện κ(H)",
        detail: "Hai giá trị kỳ dị σ₁ ≥ σ₂ đo độ mạnh dọc hai hướng chính của kênh. Tỷ số κ = σ₁/σ₂ càng lớn thì kênh càng gần suy biến.",
        ioTag: "κ(H) = σ_max / σ_min",
      },
      {
        title: "Tách luồng Zero Forcing (x̂ = H⁺y)",
        detail: "Nhân nghịch đảo giả H⁺ gỡ trộn kênh nhưng khuếch đại nhiễu dọc hướng σ₂ nhỏ với hệ số tỷ lệ 1/σ₂!",
        ioTag: "Noise gain ∝ 1/σ₂²",
      },
    ],
    workedScenario:
      "So sánh cấu hình MIMO 2×2 khỏe mạnh (H = [[1.0, 0.3], [0.2, 1.0]]) với trường hợp hai hàng gần trùng nhau (det → 0) khi có nhiễu nhỏ ε = 0.02.",
    workedSteps: [
      {
        label: "Bước 1 · Tính định thức của ma trận kênh MIMO 2×2 mặc định",
        latex: String.raw`\det(\mathbf{H}) = 1.0\times 1.0 - 0.3\times 0.2 = 0.9400`,
        meaning: "Giá trị det(H) cách rất xa 0 nên hai anten thu nhìn hai hỗn hợp rất khác nhau → tách luồng cực dễ dàng.",
      },
      {
        label: "Bước 2 · So sánh hệ quả vật lý trong repo khi 1 RX vs 2 RX",
        latex: String.raw`\begin{aligned}
2\mathrm{TX}\times 1\mathrm{RX} &: \mathrm{rank}(\mathbf{H}) = 1 < 2 \implies \text{BLER} = 100\% \\
2\mathrm{TX}\times 2\mathrm{RX}\ (14\ \mathrm{dB}) &: \mathrm{BLER}_{\mathrm{LS}} = 0.172 \to \mathrm{BLER}_{\mathrm{CNN}} = 0.109
\end{aligned}`,
        meaning: "Chỉ cần sửa đúng số anten thu lên 2 (đủ bậc tự do tuyến tính), cùng mô hình CNN giảm được (0.172−0.109)/0.172 ≈ 36.6% BLER!",
      },
      {
        label: "Bước 3 · Công thức khuếch đại nhiễu khi σ₂ tiến sát 0",
        latex: String.raw`\kappa(\mathbf{H}) = \frac{\sigma_1}{\sigma_2} \gg 1 \implies \|\mathbf{H}^{-1}\mathbf{w}\| \le \frac{\|\mathbf{w}\|}{\sigma_2}`,
        meaning: "Thử nghiệm hai hàng gần giống nhau làm κ vọt lên hàng trăm: dù nhiễu đầu vào ε chỉ 0.02 nhưng đầu ra x̂ lệch hẳn khỏi [1, −1]ᵀ.",
      },
    ],
    exploreTasks: [
      "Bấm preset '2 TX × 1 RX' để thấy tận mắt ma trận 1×2 chỉ có 1 phương trình nhưng đòi giải 2 ẩn → rank = 1/2 (thiếu bậc tự do).",
      "Chọn '2 TX × 2 RX', bấm 'Thử suy biến: Hai hàng trùng nhau' → quan sát det = 0 và κ = ∞.",
      "Sau đó kéo nhẹ H₂₂ từ 1.00 lên 1.02 và tăng nhiễu ε = 0.10: nhìn ngay vector x̂_ZF nhảy loạn xa so với [1, −1]ᵀ dù det ≠ 0!",
    ],
    faqs: [
      {
        q: "Có phải trong mọi hệ thống 5G, 1 anten thu không bao giờ nhận được 2 luồng phát?",
        a: "Với bộ tách tuyến tính tiêu chuẩn (ZF/LMMSE), bạn cần rank(H) ≥ số luồng để không rơi vào hệ thiếu phương trình. Riêng các bộ thu phi tuyến đặc biệt (SIC/ML) trong một số kịch bản hạn chế có thể khai thác thêm ràng buộc chòm sao rời rạc, nhưng chuẩn PUSCH thương mại vẫn yêu cầu đủ số anten thu cho spatial multiplexing.",
      },
      {
        q: "Số điều kiện κ(H) ≈ 1 có nghĩa gì?",
        a: "Đó là ma trận trực giao lý tưởng (ví dụ ma trận đơn vị I₂): hai luồng dữ liệu hoàn toàn tách biệt nhau, không trộn chéo và không hề khuếch đại nhiễu khi tách luồng.",
      },
    ],
    repoBridge:
      "Cấu hình ut_array/bs_array nhận num_cols=num_layers tại src/baseline.py:L18-L27. Chuyển sang Chương 07 để xem mô hình ONNX được đóng gói thành dịch vụ REST API và cơ chế giám sát O-RAN/RIC.",
  },

  ch07: {
    chapterId: "ch07",
    headline: "Tách bạch luồng dữ liệu PHY (< 1 ms) với luồng điều khiển O-RAN/RIC & tránh bẫy rollback theo BLER tuyệt đối",
    problem:
      "Mô hình huấn luyện xong không nằm yên trong Jupyter Notebook. Trong mạng viễn thông hiện đại (O-RAN), ta phải đóng gói nó sau API/gRPC (service/app.py), giám sát liên tục chất lượng đường truyền trên RIC, và có công tắc an toàn tự động quay về LS chuẩn (rollback) nếu kênh đổi phân bố khiến AI dự đoán tệ đi. Vấn đề tinh tế là: thiết kế luật rollback sai có thể làm mạng TỆ HƠN!",
    withoutIt:
      "Rất nhiều người mới đặt luật ngây thơ 'nếu BLER của CNN > 15% thì tắt AI quay về LS'. Họ quên mất rằng khi trời mưa bão hoặc rìa phủ sóng (-2 dB), BLER của CNN vọt lên 40% thì BLER của LS còn tệ hơn (60%) — tắt AI lúc đó là tự bắn vào chân!",
    mechanism: [
      {
        title: "Đường dữ liệu suy luận (POST /v1/estimate)",
        detail: "Trạm gốc gửi lưới h_LS phức [Re, Im] và nhận về h_hat đã khử nhiễu kèm độ trễ đo thật.",
        ioTag: "HTTP JSON ↔ ONNX Runtime",
      },
      {
        title: "Phân biệt gọi nội bộ vs HTTP thật vs O-RAN stub",
        detail: "Lab tách minh bạch 3 mức: chạy ONNX nội bộ trong backend, gọi ASGI HTTP thật tới service/app.py, và trình mô phỏng E2/RIC stub (không phải E2AP ASN.1 thật).",
        ioTag: "In-process vs HTTP vs E2 stub",
      },
      {
        title: "So sánh 5 chính sách Rollback",
        detail: "Đối chiếu luật ngưỡng tuyệt đối (ngây thơ trong repo stub) với so sánh tương đối (AI vs LS), cửa sổ trượt, hysteresis và cooldown.",
        ioTag: "Absolute vs Relative + Hysteresis",
      },
      {
        title: "Trung thực với 5 giới hạn nghiên cứu",
        detail: "Luôn công khai: chỉ test tốc độ 0–3 m/s (10.8 km/h), chưa có OOT/tổng quát hóa đa kênh, CPU > 1 ms slot, giữ err_var LS, thiếu PE ở Transformer.",
        ioTag: "Model Governance & Limitations",
      },
    ],
    workedScenario:
      "Xét một phiên truyền suy giảm đột ngột ở vùng SNR 5 dB: CNN đang có BLER = 0.25 nhưng LS baseline đang có BLER = 0.48.",
    workedSteps: [
      {
        label: "Bước 1 · Sai lầm của luật rollback ngưỡng tuyệt đối (ví dụ > 0.20)",
        latex: String.raw`\mathrm{BLER}_{\mathrm{CNN}} = 0.25 > 0.20 \implies \text{Fallback LS}\ (0.48!)`,
        meaning: "Ngưỡng tuyệt đối nhìn thấy 0.25 vượt 0.20 nên hoảng sợ tắt AI — kết quả làm BLER nhảy ngược từ 0.25 lên tới 0.48 (+92% lỗi)!",
      },
      {
        label: "Bước 2 · Luật so sánh tương đối an toàn có đệm hysteresis δ",
        latex: String.raw`\text{Fallback if}\ \ \overline{\mathrm{BLER}}_{\mathrm{CNN}} - \overline{\mathrm{BLER}}_{\mathrm{LS}} > \delta`,
        meaning: "Chỉ chuyển về LS khi có bằng chứng thống kê (trong cửa sổ trượt) rằng CNN thực sự TỆ HƠN LS vượt quá biên an toàn δ, kèm thời gian chờ cooldown chống bật/tắt liên tục (flapping).",
      },
    ],
    exploreTasks: [
      "Thử gọi trực tiếp chế độ HTTP ASGI tới /v1/estimate ngay trong chương để xem payload request/response, HTTP status 200 và độ trễ đo thật.",
      "So sánh bảng 5 chính sách rollback ở kịch bản kênh suy giảm nặng để thấy trực tiếp khác biệt giữa Absolute vs Relative + Hysteresis.",
      "Đọc kỹ danh sách 5 giới hạn trung thực của repository — đây là phần ăn điểm lớn nhất khi bảo vệ dự án trước hội đồng kỹ thuật!",
    ],
    faqs: [
      {
        q: "oran-stub/ trong repo có phải triển khai giao thức O-RAN E2AP thật hay không?",
        a: "Không! oran-stub/ chỉ là mô phỏng nhẹ (stub) minh họa vòng lặp điều khiển thu thập KPI và ra quyết định bật/tắt model qua HTTP/logic đơn giản, chưa triển khai stack E2AP/SCTP/ASN.1 chuẩn O-RAN Alliance.",
      },
      {
        q: "Tại sao cần cả Hysteresis và Cooldown trong luật chuyển đổi model?",
        a: "Vì BLER đo theo từng cửa sổ thời gian luôn dao động ngẫu nhiên. Nếu không có vùng đệm (hysteresis) và thời gian nghỉ (cooldown), hệ thống sẽ liên tục bật–tắt AI mỗi giây (ping-pong/flapping), gây mất ổn định vận hành.",
      },
    ],
    repoBridge:
      "Kết nối trực tiếp service/app.py (POST /v1/estimate) và oran-stub/. Cuối cùng, mở Experiment Playground (LAB) để tự chạy thí nghiệm so sánh công bằng với cấu hình của riêng bạn.",
  },

  lab: {
    chapterId: "lab",
    headline: "Thiết kế thí nghiệm A/B công bằng: cùng tín hiệu, cùng kênh, cùng seed nhiễu giữa mọi mô hình",
    problem:
      "Một lỗi cực kỳ phổ biến khi tự thử nghiệm nghiên cứu là chạy LS với một lượt nhiễu ngẫu nhiên, rồi chạy CNN với một lượt nhiễu khác — đặc biệt khi số mẫu ít, sự khác biệt có thể chỉ do may rủi của bộ sinh số ngẫu nhiên. Experiment Playground dạy bạn nguyên tắc vàng của nghiên cứu định lượng: kiểm soát đồng nhất mọi biến số đầu vào và ghi lại đầy đủ metadata để người khác tái lập được 100%.",
    withoutIt:
      "Các kết luận so sánh hai thuật toán sẽ thiếu tính khoa học, không thể xuất báo cáo CSV/JSON minh bạch hay viết script Python tái tạo kết quả trên máy khác.",
    mechanism: [
      {
        title: "Chọn chế độ chạy trung thực với môi trường",
        detail: "Fixture Mode (chạy ONNX thật trên mẫu Sionna có sẵn) vs Educational Simulation (NumPy minh họa công khai giả định) vs Full PHY (yêu cầu PyTorch+Sionna).",
        ioTag: "Mode rõ ràng + Provenance",
      },
      {
        title: "Khóa cùng random seed cho mọi estimator",
        detail: "LS, CNN và Transformer bắt buộc được đánh giá trên đúng cùng một realization kênh H và cùng một nhiễu W.",
        ioTag: "Same (X, H, W, N) → fair A/B",
      },
      {
        title: "Theo dõi đầy đủ chỉ số & bản đồ sai số",
        detail: "Xem đồng thời MSE, NMSE, % cải thiện tương đối, bản đồ nhiệt sai số tuyệt đối |ĥ − h| và lưu lại kết quả.",
        ioTag: "MSE, NMSE, Gain%, |err|",
      },
      {
        title: "Lưu, so sánh 2 thí nghiệm & xuất tái lập",
        detail: "Đặt hai lần chạy cạnh nhau, tải file CSV/JSON và sao chép đoạn code Python tái lập cấu hình.",
        ioTag: "Compare · CSV · JSON · Python",
      },
    ],
    workedScenario:
      "Quy trình chuẩn so sánh 2 thí nghiệm cùng SNR = 8 dB (mid.npz) giữa hai cấu hình mô phỏng để kiểm chứng tính tái lập (reproducibility).",
    workedSteps: [
      {
        label: "Bước 1 · Chỉ số sai số bình phương chuẩn hóa (NMSE)",
        latex: String.raw`\mathrm{NMSE} = \frac{\|\hat{\mathbf{h}} - \mathbf{h}\|_2^2}{\|\mathbf{h}\|_2^2}`,
        meaning: "Khác MSE tuyệt đối, NMSE chia cho năng lượng kênh thật nên cho biết phần trăm năng lượng kênh bị dự đoán sai (càng nhỏ càng tốt).",
      },
      {
        label: "Bước 2 · Mức cải thiện tương đối công bằng trên cùng seed",
        latex: String.raw`\mathrm{Gain}\% = \frac{\mathrm{MSE}_{\mathrm{LS}}(s) - \mathrm{MSE}_{\mathrm{AI}}(s)}{\mathrm{MSE}_{\mathrm{LS}}(s)} \times 100\%`,
        meaning: "Vì cùng dùng chung seed s, hai vế tử số cùng chia sẻ chính xác một mẫu nhiễu → triệt tiêu phần lớn phương sai may rủi (paired comparison).",
      },
    ],
    exploreTasks: [
      "Chạy thí nghiệm thứ nhất với fixture low (-2 dB), lưu lại, sau đó chạy thí nghiệm thứ hai với fixture high (14 dB) và bấm so sánh hai thí nghiệm.",
      "Thử đổi sang chế độ xuất CSV/JSON hoặc xem code Python tái lập để hiểu toàn bộ cấu hình được đóng gói ra sao.",
    ],
    faqs: [
      {
        q: "Vì sao chế độ Full PHY Research Mode có thể hiện trạng thái chưa sẵn sàng?",
        a: "Máy chủ web Learning Lab chỉ cài bộ dependencies gọn nhẹ của service/requirements.txt (NumPy, FastAPI, ONNX Runtime) để chạy nhanh trên CPU. Nếu bạn muốn sinh kênh CDL-C trực tiếp mới hoàn toàn, hãy cài requirements.txt có PyTorch và Sionna.",
      },
      {
        q: "Mỗi khi thấy mô hình mới tốt hơn mô hình cũ trên 1 seed, đã đủ kết luận chưa?",
        a: "Chưa! Bạn nên lặp lại trên nhiều seed hoặc số lượng mẫu lớn hơn và theo dõi khoảng tin cậy (CI) cùng độ lệch chuẩn trước khi chốt báo cáo kỹ thuật.",
      },
    ],
    repoBridge:
      "Endpoint backend /api/experiment/run dùng cùng nguồn ONNX và fixture với phần còn lại của Lab. Hoàn tất phần Lab, bạn đã sẵn sàng bước vào Chương 08 để tự tính tay, tìm lỗi và luyện phỏng vấn 5G AI!",
  },
};
