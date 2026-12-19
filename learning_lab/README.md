# 5G Neural Channel Estimator — Interactive Learning Lab

Nền tảng học tập & nghiên cứu tương tác trực quan hóa toàn bộ repository **`Neural-Channel-Estimator-5G`** bằng dữ liệu Sionna thật (`low.npz`, `mid.npz`, `high.npz`) và 2 mô hình ONNX đã huấn luyện thực tế (`cnn_refiner.onnx`, `transformer_refiner.onnx`), giúp người hoàn toàn mới (chưa biết 5G NR hay Deep Learning) có thể tự hiểu bản chất, tính tay công thức và giảng giải lại toàn bộ dự án.

---

## Kiến trúc hệ thống

```text
Neural-Channel-Estimator-5G/
├── service/
│   ├── inference.py           # Tái sử dụng trực tiếp ONNX Runtime + SHA-256 manifest
│   └── artifacts/             # cnn_refiner.onnx (115.23 KiB), transformer_refiner.onnx (117.07 KiB)
├── service/fixtures/            # low.npz (-2 dB), mid.npz (8 dB), high.npz (14 dB)
├── learning_lab/
│   ├── backend/
│   │   ├── app.py             # FastAPI server (port 8001) + static SPA serving
│   │   ├── cache_builder.py   # Nạp ONNX thật, fixtures thật, manifest & benchmark đã kiểm chứng
│   │   └── visualizers.py     # API tính toán trực tiếp: OFDM, LS 7 bước, Conv 3×3, Attention 6 bước, SNR Sweep, O-RAN
│   └── frontend/              # React 19 + TypeScript + Vite + Tailwind + KaTeX + Plotly.js
└── tests/test_learning_lab_5g.py
```

---

## Lộ trình 22 bài và công cụ

Mở bài bằng tham số `?ch=`, ví dụ `?ch=ch00a` hoặc `?ch=lab`. Khi mở lại đường dẫn gốc, trình duyệt khôi phục bài gần nhất.


| Chương | Tiêu đề | Điểm nhấn trực quan & tương tác |
| :---: | :--- | :--- |
| 00A–00D | Nền tảng | Sóng, số phức I/Q, dB, nhiễu, đại số và tensor. |
| 01 | Hành trình gói tin | Từ bit phát tới BLER và số liệu ONNX trên ba fixture. |
| 02A–02D | Truyền dẫn | Điều chế, OFDM, đa đường, lưới PUSCH và DM-RS minh họa. |
| 03–03B | Bộ thu | LS, hiệu chỉnh phần dư, ZF và LMMSE. |
| 04A–04C | Mạng neural | Gradient, CNN và Transformer. Chọn ví dụ đơn giản hoặc xem trọng số từ ONNX. |
| 05A–05B | Huấn luyện và triển khai | Huấn luyện ví dụ bằng NumPy, quét nhiễu miền CSI và kiểm tra thông tin artifact. |
| 06A–06B | Đánh giá | BLER lịch sử, độ bất định, latency và ma trận MIMO số thực. |
| 07 | Service và O-RAN | Chạy nội bộ hoặc qua ASGI TestClient và so sánh năm chính sách. |
| LAB | Experiment Playground | Chạy ONNX, lưu một mốc đối chiếu trên trình duyệt, tải CSV, JSON hoặc Python. |
| 08 | Tự kiểm tra | Tính tay, phản biện, thi đầu vào và cuối khóa, phỏng vấn. |
| 09 | Từ điển | Sơ đồ liên kết bài học theo điều kiện tiên quyết và tìm kiếm bằng Ctrl+K. |

## Hướng dẫn cài đặt & khởi chạy

Chạy các lệnh từ thư mục gốc của repo:

### 1. Cài phụ thuộc Python (nếu chưa có `.venv`)
```bash
uv venv
uv pip install -r service/requirements.txt pytest httpx
```

### 2. Build Frontend
```bash
cd learning_lab/frontend
npm ci
npm run build
cd ../..
```

### 3. Khởi động máy chủ Learning Lab (cổng `8001`)
```bash
.venv/bin/python -m uvicorn learning_lab.backend.app:app --host 127.0.0.1 --port 8001
```

Mở trình duyệt tại: **http://127.0.0.1:8001/**

---

## Kiểm thử

```bash
# Backend API & toán học
.venv/bin/python -m pytest tests/test_learning_lab_5g.py service/tests -q

# Frontend TypeScript, Unit Tests & Production Build
cd learning_lab/frontend
npm run typecheck
npm test
npm run build
```

---

## Chạy và tái lập thí nghiệm

Trong LAB, chọn fixture (2–8 mẫu có sẵn) hoặc mô phỏng NumPy (2–16 mẫu với seed, SNR và độ trải trễ). Bấm **Chạy thí nghiệm**, lưu kết quả làm mốc rồi thay cấu hình và chạy tiếp. CSV lưu bảng kết quả, JSON chứa cấu hình và dữ liệu xem trước. Chạy tệp Python đã tải bằng Python của môi trường Lab từ thư mục gốc repo. Thời gian ONNX thay đổi theo máy và tải CPU.

Kiểm tra `GET /api/ready` để biết hai model và ba fixture đã sẵn sàng. Xem schema tại `/docs`. Các endpoint chính gồm `/api/bundle`, `/api/visualize/*`, `/api/train/educational` và `/api/experiment/run`.

## Phạm vi số liệu

- Bảng BLER và benchmark CPU lấy từ README. MSE và NMSE của LAB dùng cùng mẫu đầu vào cho các model. Hai chế độ LAB chưa chạy giải mã transport block.
- Quét SNR chương 05A cộng AWGN lên CSI. Huấn luyện NumPy dùng mô hình nhỏ riêng. Muốn huấn luyện PyTorch/Sionna, xem lệnh nghiên cứu trong README.vi.md ở gốc repo.
- Chương 07 dùng ASGI trong cùng tiến trình. Thời gian HTTP ở đây gồm xử lý request và response, chưa tính đường truyền mạng. O-RAN là mô phỏng chính sách.
- Kiểm tra thêm fixture mở rộng bằng `python -m service.fixtures.gen_extended_fixtures` trong môi trường nghiên cứu. Script này cần PyTorch và Sionna.

## Thêm bài học

Khai báo ID, tiêu đề và bài tiên quyết trong `frontend/src/data/curriculum.ts`, viết component trong `frontend/src/chapters` và nối ID vào `App.tsx`. Giữ ID cũ để bảo toàn tiến độ. Cập nhật thuật ngữ trong `frontend/src/data/glossary.ts`, đặt nhãn nguồn cho từng hoạt động và chạy lại các kiểm thử ở trên.
