# Repository — giai đoạn 4.6

## Phạm vi

Chỉ LocationRepository được tạo vì hai endpoint `/api/v1/location` là nơi duy
nhất đang truy vấn SQLAlchemy. Account, Role, Tourist, Supplier, Review,
Preference, Plan và AIConsultation chưa có luồng sử dụng thực tế; không tạo
repository giả hoặc abstraction dự phòng cho các placeholder.

- `location.py`: Protocol, bộ lọc bất biến, TypedDict cho cập nhật từng trường.
- `sqlalchemy_location.py`: SQLAlchemy implementation nhận Session từ bên gọi.
- Router phụ thuộc Protocol qua dependency factory; không chứa SQL/truy vấn ORM.
- Repository trả entities trong nội bộ; router tạo PublicLocationResponse DTO.
- Không HTTPException, commit, rollback, close hoặc Session toàn cục trong repository.

Protocol vẫn dùng ORM entity làm kiểu dữ liệu nội bộ để không nhân đôi domain
model khi chưa cần. Đổi ORM sẽ cần adapter cho kiểu này; không tuyên bố persistence
hoàn toàn độc lập. Không có GenericRepository hoặc Unit of Work mới.

## Hợp đồng

`create/update/delete` flush để có UUID/default hoặc phát hiện lỗi constraint;
bên gọi chịu trách nhiệm commit/rollback. Flush có thể ghi mọi pending changes
trong Session: phải dùng Session theo transaction của nghiệp vụ.

`get/update` không tìm thấy trả None; delete không tìm thấy trả False.
Không nuốt IntegrityError. FK RESTRICT được giữ nguyên. Không có API ghi công
khai mới; CRUD chỉ nằm ở lớp repository. Authorization thuộc service/API sau này.
Update chỉ cho phép các trường được khai báo và cập nhật updated_at khi có thay đổi.

List hỗ trợ search tên literal (escape `%` và `_`), status, supplier_id, type_id,
min_price/max_price (lọc theo **price_min**, bỏ giá NULL khi lọc), limit, offset,
sort. Sort cho phép name/price_min/created_at, tiền tố `-` là giảm dần; UUID là
khóa phụ để phân trang ổn định. Limit 1..100, offset >= 0. `limit=None` không giới
hạn để giữ hành vi cũ của API khi không truyền limit; caller nên chủ động phân trang.

`include_related=True` dùng joinedload supplier và selectinload images/types.
Các relationship khác dùng raiseload, tránh vô tình phát sinh N+1; cần khai báo
thêm loader nếu luồng mới cần dữ liệu khác. Không eager load khi DTO chỉ cần cột.

## API và tương thích

Hai đường dẫn cũ được giữ nguyên, danh sách vẫn là array. Thêm query params tùy
chọn. Không cho client đổi status công khai: chỉ ACTIVE theo CHECK của database.
UUID sai trả 400, bản ghi thiếu/không công khai trả 404, query không hợp lệ trả 422.

Sửa DTO tối thiểu để dùng UUID/time/datetime và supplier_id nullable. JSON vẫn
xuất chuỗi UUID/ISO; giữ key `update_at` cũ bằng alias từ cột `updated_at`.
Decimal giữ serialization của Pydantic (chuỗi JSON). Chưa refactor toàn bộ DTO,
chưa bổ sung service hoặc UoW, chưa triển khai 4.7.

## Kiểm thử

Từ backend, trong môi trường Python phù hợp:

```bash
python -m pip install -r requirements-dev.txt
python -m pytest tests -q
python -m ruff check app/repositories app/routers/locations.py app/schemas/public_location.py tests/test_location_repository.py
python -m mypy --follow-imports=silent --ignore-missing-imports app/repositories app/routers/locations.py app/schemas/public_location.py
```

MIGRATION_TEST_ADMIN_URL phải chỉ cluster tạm qua Unix socket `/tmp/dalattravel-pg-*`
như hướng dẫn Alembic. Tests tạo database riêng, migrate bằng Alembic, rollback
fixtures; không tự drop database. ORM_TEST_DATABASE_URL chỉ được đọc. Thiếu biến
thì integration tests skip, không thể coi là nghiệm thu đầy đủ.

Trong workspace có virtualenv lệch Python, đã dùng PYTHONPATH gồm `backend`,
`/tmp/dalattravel-api-deps`, `backend/.venv/lib/python3.14/site-packages`,
`/tmp/dalattravel-migration-deps` và `PSYCOPG_IMPL=python`.

## Hoàn tất Alembic trên database nguồn

Backup custom archive và restore thử đã thực hiện vào cluster tạm. Schema và
fingerprint dữ liệu 17 bảng trùng nhau. Archive lưu tại
`/tmp/dalattravel-backup-46/before-stamp.dump` trong thư mục riêng tư, không đưa vào Git.
Cần sao lưu archive sang nơi lưu bền vững vì /tmp có thể bị dọn.

Database nguồn chưa stamp: đang chờ xác nhận development/test/production.
Không thay đổi schema ứng dụng trong 4.6. Stamp nếu được thực hiện sau đó chỉ
thêm/ghi bảng alembic_version, cần kiểm tra fingerprint trước/sau và alembic check.
