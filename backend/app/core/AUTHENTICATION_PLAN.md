# Giai đoạn 5 — trạng thái nền tảng

## Đã hoàn tất không cần đổi schema

- Argon2 password hashing qua `app.core.security`.
- Password verification và phát hiện hash cần rehash.
- JWT access-token primitives qua `app.core.jwt`.
- Secret bắt buộc lấy từ `JWT_SECRET_KEY`; placeholder hoặc thiếu secret sẽ bị
  từ chối khi tạo token.
- JWT payload có `sub`, `roles`, `type`, `iat`, `exp`.
- Không ghi password, hash, token hoặc secret vào log.

## Chưa thể triển khai an toàn với schema hiện tại

Schema hiện có của `account` chỉ gồm `id`, `email`, `password_hash`, `status` và
timestamps. Chưa có:

- Bảng refresh-token sessions để lưu token hash, rotation chain, revoke và expiry.
- Trạng thái failed-login count, lock-until hoặc last-login trong `account`.
- Audit/revoke version để vô hiệu hóa access tokens sau đổi mật khẩu hoặc logout.

Không dùng memory store vì sẽ mất revoke state khi process restart hoặc scale
nhiều instance; không thêm cột/bảng trực tiếp trong giai đoạn này vì đó là thay
đổi schema cần migration và backup được phê duyệt.

## Migration additive cần phê duyệt trước khi tiếp tục

1. Backup và restore thử database DEV.
2. Thêm các cột account: `failed_login_count`, `locked_until`, `token_version`
   (hoặc thiết kế tương đương, kèm CHECK/default an toàn).
3. Thêm bảng `refresh_token_session` chứa hash token, account_id, expires_at,
   revoked_at, replaced_by và timestamps; không lưu refresh token thô.
4. Tạo Alembic revision upgrade/downgrade có kiểm tra dữ liệu hiện có.
5. Sau migration mới triển khai AuthService, Unit of Work, refresh rotation,
   logout/revoke, lockout, ownership và role guards.

Việc thêm cột/bảng là migration cấu trúc nhưng additive; vẫn cần review SQL,
backup và xác nhận trước khi ghi vào database DEV.
