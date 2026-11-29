# Calo Gym - hướng dẫn cho AI agent (Codex, agy, Claude)

App cá nhân (1 người dùng) theo dõi calo + lịch tập gym. PWA chạy offline, dữ liệu lưu trên máy (IndexedDB), không có server.
Thiết kế chi tiết: `../docs/thiet-ke.md`. Tìm code nằm đâu: đọc `graphify-out/GRAPH_REPORT.md` hoặc `graphify query "..."` trước, đừng đọc nguyên file.

## Stack và lệnh
React 19 + Vite + vite-plugin-pwa, Dexie, Recharts. JavaScript thuần, CSS thường, ưu tiên điện thoại.
`npm run dev` · `npm test` (vitest) · `npm run lint` (oxlint) · `npm run build`. Trước khi báo xong: test và lint phải qua.

## Cấu trúc
- `src/pages/`: Today, Eat, Gym, Progress (4 tab)
- `src/db.js`: schema Dexie. Đổi schema phải tăng version + viết migration, không làm mất dữ liệu cũ.
- `src/calc.js`: hàm tính (TDEE, mục tiêu, streak, gợi ý protein...). `src/gemini.js`: AI nhận diện món. `src/drive.js`: backup Google Drive.
- `src/data/foods.json`: 336 món (từ Excel qua `scripts/import_foods.py`).

## Quy ước
- Giữ app đơn giản, ghi nhanh ít bước. Không thêm thư viện nếu CSS/JS thường làm được. Không thêm tài khoản, server, đăng nhập.
- Chữ hiển thị bằng tiếng Việt. Commit nhỏ, message tiếng Việt ngắn gọn.
- Không commit `node_modules`, `dist`, `.env*`, `.taste-skill`, `graphify-out`.
- Không hard-code API key/token, không in key ra log hay trả lời. `.env` chỉ cho công cụ máy tính, KHÔNG đổi thành `VITE_...` (Vite sẽ đưa key vào JS công khai).

## Nhiều agent song song
Mỗi agent làm trong worktree riêng (`scripts/new-agent-worktree.ps1`), nhánh `agent/<tên>`: `../app-codex`, `../app-agy`; `../app` là `main`. Không sửa code trực tiếp trên `main`.
- Gộp: `git merge --ff-only agent/<tên>` trên `main`, rồi chạy lại test + build. Hai nhánh cùng sửa `src/index.css` dễ đụng.
- Việc rủi ro (xoá file, commit/push/reset, cài gói, gọi mạng, sửa ngoài worktree) thì DỪNG, ghi `CẦN HỎI: ...`.

## Deploy
- Push `main` là tự deploy GitHub Pages (~30s): https://hunhgiaphu.github.io/calo-gym/. **Hỏi người dùng trước mỗi lần deploy.**
- Kiểm trang thật: `curl` file `assets/index-*.js` rồi grep chuỗi vừa thêm. iPhone phải tắt hẳn app mở lại 1-2 lần mới nhận bản mới; đổi icon phải xoá icon rồi thêm lại.
- CI từng lỗi chập chờn "No artifacts named github-pages": chạy lại `gh workflow run deploy.yml --ref main`.

## Bài học đã gặp
- **Gemini "Load failed":** model mặc định `gemini-flash-lite-latest` (~10s); `gemini-flash-latest` hay treo >60s làm Safari báo "Load failed". `recognize()` tự chuyển model mặc định khi 429/500/503 hoặc >30s. Thử key thật bằng `curl`, không ghi key vào code/log.
- **Drive backup** chỉ đăng nhập được trên origin `hunhgiaphu.github.io`. Ở localhost test bằng `window.google` + `fetch` giả. `getToken()` phải gọi ngay lúc bấm nút (không `await` trước), không thì iPhone chặn cửa sổ đăng nhập. PWA không chạy ngầm được trên iPhone nên chỉ có nhắc + nút 1 chạm.
- **Thanh tab trôi khỏi đáy trên iPhone (26/11, sửa đúng 30/11):** `nav` `position: fixed` bị iOS làm trôi lên giữa khi cả trang cuộn/nảy (bỏ `backdrop-filter` KHÔNG hết — chẩn đoán đầu sai). Cách sửa: khung app cố định ở `index.css`: `html, body` không cuộn, `#root` cao `100dvh` dạng cột, chỉ `main` cuộn, `nav` là ô cuối (không fixed). KHÔNG đưa lại `position: fixed` cho thanh tab, không cuộn cả trang; browser máy tính không tái hiện được lỗi này.
- **Animation `fill-mode: both` có transform** làm thẻ thành khung chứa: overlay/camera `position: fixed` bên trong bị kẹt trong thẻ. Dùng `backwards` (đã sửa ở `index.css`).
- **Vite dev server phục vụ code cũ** sau nhiều lần ghi file liên tục (agent sửa nhiều file): kiểm bằng `fetch('/src/...')`, khởi động lại server.
- **Test UI trên browser Claude:** khung Browser ẩn thì CSS transition/animation Recharts bị bóp, ảnh chụp sai. Chèn `*{transition:none!important}` trước khi chụp, kiểm số liệu bằng DOM. Vite đôi khi bỏ lỡ khi file ghi 2 lần liên tiếp: `touch` file đó.
- **Danh sách món:** đã Việt hoá; `foods_rename.json` map tên cũ → Việt, Dexie v3 tự đổi tên trên máy đã cài. Món không khớp danh sách đánh dấu `*` = số AI tra. Chỉ khớp món tính theo gram (món "theo phần" ghi gram thì 50g thành 50 phần).

## Giao diện (người dùng đã chốt)
- Nền đen ngả tím (đổi từ đen + lime ngày 26/11, người dùng chọn) + chữ trắng + **một** màu nhấn tím violet `--accent` (#a78bfa); vượt mục tiêu dùng `--bad` (đỏ). Chỉ dùng biến màu trong `src/index.css`, không viết mã màu thẳng (mọi màu mới khai báo trong `:root`). Thẻ có gradient nhẹ + viền sáng + bóng; chuyển động chỉ opacity/transform, tắt khi `prefers-reduced-motion`.
- **Giữ emoji** 🔥 kcal · 🥩 protein · 🍚 carb · 🧈 fat · 🍬 đường. Font Be Vietnam Pro.
- Hôm nay kiểu app calo: vòng kcal lớn + 3 thẻ macro. Thanh tab dính sát đáy, nền liền (không thanh nổi); tab chọn tô chữ tím + chấm nhỏ phía trên.
- Chữ phụ tương phản ≥4.5:1; nút cao tối thiểu 44px.

## Tính năng đã có (đã deploy, 26/11/2026)
- **Hôm nay:** vòng kcal + macro, xem ngày trước (state `day` ở `App.jsx`), ô cân nặng nhanh, gợi ý món đủ protein, thanh 🍬 đường x/36g (`SUGAR_LIMIT`, mức AHA cho nam, đỏ khi vượt), mục tiêu kcal đổi theo ngày tập/nghỉ (`dayAdjust` ở `calc.js`: ngày có lịch tập +`TRAIN_DELTA`=150, ngày nghỉ trừ bù để trung bình tuần = mục tiêu gốc; chưa xếp lịch thì không đổi; tab Tiến độ vẫn dùng mục tiêu gốc), nút Lưu vào Drive khi >7 ngày chưa backup.
- **Ăn:** khối "Hay ăn" (`frequentFoods` ở `calc.js`: món nhiều lần nhất 30 ngày qua, lượng lần gần nhất, bấm 1 chạm ghi vào bữa đang chọn; ẩn khi chưa có log); 📷 Chụp món, 🖼 Gửi ảnh, 🏷 Nhãn, nhắn chữ; bảng kcal/P/C/F/🍬; chat sửa món; combo theo bữa; "Ăn lại như hôm trước" chọn theo bữa Sáng/Trưa/Tối/Phụ (kèm số món, mờ khi trống) hoặc cả ngày (`copyYesterday(m)` ở `Eat.jsx`; app chỉ có 4 bữa, không có Chiều). Mọi món qua AI, khớp danh sách trước, không có thì AI tra. **Ảnh món**: ghi từ ảnh chụp/gửi (không phải nhãn, không phải nhắn chữ) thì lưu ảnh 640px vào bảng `photos`, log có `photoId` (nhiều món chung 1 ảnh), ảnh nhỏ cạnh món ở Đã ghi/Đã ăn (`Thumb.jsx`), bấm xem to; `deleteLog` (db.js) xoá ảnh khi không còn log dùng. Luôn xoá món bằng `deleteLog`, không gọi `db.logs.delete`.
- **Tập:** buổi tập + bài do người dùng tự thêm. **Lịch theo tuần**: `settings.weekSchedules = { 'YYYY-MM-DD thứ Hai': { [getDay]: workoutId } }`, mỗi tuần mới (0h thứ Hai) chưa xếp = Nghỉ hết; tuần trước tuần đầu tiên có lịch dùng lịch cũ `settings.schedule` (`scheduleFor(weeks, ngày, legacy)` ở `calc.js`), để streak/kcal ngày cũ tính đúng. Khối "Lịch sử tuần" (chỉ đọc): ‹ › xem từng tuần, buổi đã xếp, bài đã tập, ✓ Đã tập / Bỏ lỡ, tóm tắt X/Y.
- **Tiến độ:** streak, cân + TB 7 ngày + gợi ý kcal, 7 ngày qua, tiến bộ tạ (1RM Epley), hồ sơ, khoá Gemini, Backup (Drive, Khôi phục từ Drive, chia sẻ/nhập file).
- **Bước đi:** ô "Bước đi" ở Hôm nay, người dùng tự nhập (web không đọc được Apple Health). Lưu ở `settings` key `steps` = `{ 'YYYY-MM-DD': số_bước }` (không tạo bảng mới, backup tự có). `stepsKcal` = bước × kg × 0.0004; `stepBonus` cộng `STEP_EAT_BACK`=50% vào mục tiêu ăn ngày đó (cộng dồn với `dayAdjust`), hiện chip "Đi bộ · +x kcal". Hệ số 0.0004 là ước lượng chung, chưa hiệu chỉnh.
- **Dữ liệu:** Dexie version 5 (v4 thêm bảng `photos`; v5 chép `settings.schedule` thành lịch tuần hiện tại). Backup (`exportAll`/`importAll`, cả Drive) mang theo ảnh; `normalizeBackup` (calc.js) kiểm file trước khi xoá dữ liệu, nhận backup cũ không có `photos`/`weekSchedules`. Drive: file ≥4MB dùng resumable upload (`drive.js`), nhỏ hơn giữ media/multipart. Trường tuỳ chọn không cần đổi version:
  - `s` = gram đường trên 100g. Thiếu = "chưa biết" (`nutrients` không trả `s`, `sumLogs` coi là 0, bảng hiện "–"). 336 món gốc chưa có `s`, món khớp danh sách sẽ học số đường AI lần đầu (`foodFor`). Là tổng đường (cả trái cây/sữa), còn mức AHA tính đường thêm vào.
  - `liq: true` = đồ uống, chỉ để HIỂN THỊ ml (`qtyLabel` ở `calc.js`), tính dinh dưỡng vẫn như gram. Món gốc trong danh sách chưa có `liq`, được đánh dấu khi AI nhận ra lần đầu.

## Việc tồn đọng
- Chưa thử thật: backup Drive >4MB (resumable, đọc header `Location` qua CORS mới là suy luận); ảnh món + lịch tuần trên iPhone.
- Graph tự cập nhật nhờ `graphify hook install` (post-commit/merge trên `main`, chỉ phần code). Đổi tài liệu thì chạy `/graphify --update`.
- Chưa thử trên iPhone thật: Khôi phục từ Drive, chụp nhãn, nhắn chữ, đăng nhập Google, và số đường/ml Gemini thật trả. Mới thử bằng Gemini/Google giả.
- Key Gemini dán vào chat 20/11 chưa đổi (người dùng quyết định bỏ qua; không lên GitHub, đã quét sạch).
- 2 worktree `app-codex`, `app-agy` đã ngang `main` (30/11). Stash `app-agy-drive-trung-main-20261130` là bản `drive.js` trùng `main`, giữ để phòng, xoá được.
- Ý tưởng chưa làm: Siri/Phím tắt ghi món, chụp menu quán, dự đoán ngày đạt cân mục tiêu, AI coach, AI tạo giáo án, ghi vòng eo, xuất CSV, đánh dấu sẵn đồ uống trong `foods.json`.
