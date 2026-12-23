# Trace It! — Workshop & Talkshow

Ứng dụng check-in, quiz trực tiếp và bảng xếp hạng cho sự kiện Trace It!, xây dựng bằng Next.js App Router, Tailwind CSS và Supabase.

## Chạy ứng dụng

1. Tạo `.env.local` từ `.env.example`, điền URL và anon key của dự án Supabase cùng mã PIN quản trị.
2. Đảm bảo bốn bảng có schema bên dưới (hoặc điều chỉnh các API nếu bảng của bạn dùng schema khác), sau đó chạy một lần script `supabase/trace-it-functions.sql` trong Supabase SQL Editor.
3. Chạy `npm install`, sau đó `npm run dev`. Mở [http://localhost:3000](http://localhost:3000).
4. Trang quản trị ở `/admin`, bảng chiếu ở `/leaderboard`.

## Schema Supabase được ứng dụng sử dụng

Ứng dụng kỳ vọng các cột sau trong bốn bảng đã tạo:

- `students`: `id` (UUID, khóa chính), `student_code` (text, unique), `full_name` (text), `group_name` (text), `total_score` (integer, mặc định 0).
- `games`: `id` (UUID, khóa chính), `game_number` (integer, unique 1–6), `name` (text), `status` (text), `started_at` (timestamptz, nullable).
- `questions`: `id` (UUID, khóa chính), `game_id` (UUID tham chiếu `games.id`), `question_text` (text), `option_a`…`option_d` (text), `correct_option` (text A–D).
- `submissions`: `id` (UUID, khóa chính), `student_id` (UUID tham chiếu `students.id`), `game_id` (UUID tham chiếu `games.id`), `answers` (jsonb), `score` (integer), `submitted_at` (timestamptz).

Script cài đặt tạo unique index cho `students.student_code` và cặp `submissions(student_id, game_id)`; cần xử lý dữ liệu trùng hiện có trước khi chạy nếu có. Hàm check-in trong script tuần tự hóa đăng ký đồng thời và luôn chọn đội ít thành viên nhất. Mỗi trò cần có từ 1 đến 3 câu hỏi trước khi mở.

## Supabase và bảo mật

Ứng dụng chỉ khởi tạo Supabase client ở server và dùng `NEXT_PUBLIC_SUPABASE_URL` cùng `NEXT_PUBLIC_SUPABASE_ANON_KEY`. `correct_option` chỉ được truy vấn trong API nộp bài; API tải câu hỏi không trả trường này. Để các route hoạt động, cấu hình quyền/RLS cho phép API server đọc và ghi đúng các bảng. Anon key không vượt qua RLS; không bật policy ghi công khai chỉ để làm ứng dụng chạy. Với dự án bật RLS, nên bổ sung `SUPABASE_SERVICE_ROLE_KEY` ở server và dùng riêng key đó trong các route quản trị (không bao giờ đặt prefix `NEXT_PUBLIC_`).

`ADMIN_PIN` chỉ được kiểm tra trên server. Route quản trị phát hành cookie HttpOnly có chữ ký, và yêu cầu cookie đó cho các thao tác quản trị. Hãy dùng PIN mạnh, HTTPS, và giới hạn quyền của database phù hợp môi trường triển khai.

Check-in xếp nhóm theo số thành viên hiện tại, ưu tiên nhóm đầu tiên trong danh sách khi hòa. Đồng hồ phía giao diện đồng bộ theo mốc thời gian server trả về; API nộp bài là nơi xác thực hạn 305 giây. Thời gian phía client không được dùng để chấm điểm.
