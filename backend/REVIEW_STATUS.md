# Kết quả rà soát repository

Các báo cáo PASS trước đây không thay thế kiểm thử end-to-end. Trạng thái toàn
dự án hiện tại là PARTIAL, chưa đủ điều kiện nghiệm thu production.

## Sửa trong lần rà soát này

- AI consultation yêu cầu token và vai trò TOURIST/ADMIN đang hoạt động.
- Prompt không gửi tourist_id. Output phải nằm trong đúng 50 candidates đã gửi,
  không trùng địa điểm, không thiếu một đầu thời gian, không trùng giờ cùng ngày.
- Lỗi provider được giữ nguyên, không bị đổi thành lỗi JSON.
- Maps yêu cầu endpoint cấu hình rõ ràng, bỏ khóa giả dev và fallback ngầm.
  MAPS_BASE_URL cần URL route/v1/driving của OSRM đã chọn; adapter này không phải
  adapter chung cho Google Maps hay Mapbox.
- API client chia sẻ một refresh đang chạy, không refresh khi login thất bại,
  thêm timeout refresh và giữ Content-Type của FormData cho browser xử lý.

## Kiểm tra thực tế

- Frontend: npm run build và npm run lint thành công.
- Nhóm backend AI, integrations, auth primitives, location service/ownership,
  planning service, schemas, ORM: 30 passed, 2 skipped (thiếu ORM_TEST_DATABASE_URL).
- Kiểm tra authorization AI và OpenAPI: 3 passed.
- Full pytest bị treo sau các test đầu, đã ngắt; chưa xác định nguyên nhân.
- Chưa chạy E2E browser, migration hoặc ghi vào PostgreSQL trong lần rà soát này.

## Công việc còn tồn tại

- AI provider factory luôn trả UnavailableProvider, kể cả khi có credential.
- Router AI chưa lưu consultation/proposal hoặc lịch trình.
- Plans, reviews, admin routers vẫn trả thông báo placeholder.
- Trang AI, map, plans, profile frontend là placeholder.
- Storage mới kiểm tra MIME khai báo/kích thước, chưa decode ảnh; cần xử lý
  extension theo định dạng xác thực trước khi phục vụ upload công khai.
- Weather thiếu forecast; maps/weather/storage chưa có workflow API hoàn chỉnh.
- Refresh frontend chưa được kiểm thử concurrency bằng test tự động;
  token còn lưu localStorage. Chưa có auth context/protected route hoàn chỉnh.
- README backend còn mô tả revision và phạm vi cũ; phải kiểm tra Alembic và
  database thực tế trước khi cập nhật các khẳng định về schema.

Ưu tiên tiếp theo: chẩn đoán test API bị treo, hoàn thiện auth E2E, sau đó nối
từng domain với contract và kiểm thử ownership/transaction riêng.
