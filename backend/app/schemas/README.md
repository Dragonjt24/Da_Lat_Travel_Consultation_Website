# Pydantic DTOs — giai đoạn 4.8

Các schema tách dữ liệu HTTP khỏi SQLAlchemy models. Mỗi module có DTO tạo mới,
cập nhật và đọc khi module có thao tác tương ứng; trường hệ thống như `id`,
`created_at`, `updated_at`, trạng thái kiểm duyệt và khóa hệ thống không được
client cập nhật trong DTO update. `AccountResponse` không chứa password hoặc
password_hash; token chỉ xuất hiện trong `TokenResponse`.

Pydantic v2 dùng `ConfigDict(from_attributes=True)` cho response serialization.
UUID, email, Decimal, date/time và JSONB list được kiểm tra ở ranh giới request.
Các ràng buộc liên trường gồm khoảng tọa độ, `price_max >= price_min`, điểm 1–5,
điểm AI 0–100, ngày kế hoạch và thời gian chi tiết lịch trình.

`LocationResponse` giữ key response hiện tại `update_at` bằng alias từ cột ORM
`updated_at`. Các DTO mới không tự mở API; khi endpoint tương ứng được xây dựng,
phân biệt `Create`, `Update` (PATCH semantics, field tùy chọn) và `Response`.
Không có schema chung cho mọi thao tác.
