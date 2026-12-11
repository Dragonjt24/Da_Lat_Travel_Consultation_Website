# Alembic — giai đoạn 4.5

Baseline: `20261210_01`, 17 bảng. Revision chứa DDL cố định, không import models
runtime. PostgreSQL hỗ trợ `gen_random_uuid()` sẵn (database đã kiểm tra: 18.3),
không cần tạo/xóa extension pgcrypto. Chỉ quản lý các bảng ứng dụng trong public.
Không quản lý role PostgreSQL, extension, grants, dữ liệu seed hoặc collation.

## Cấu hình và kiểm tra không ghi dữ liệu

Từ thư mục backend, trong môi trường Python đã cài requirements.txt:

```bash
python -m alembic heads
python -m alembic history
# Cấu hình DATABASE_URL trong environment, không đưa mật khẩu vào Git.
python -m alembic current
python -m alembic upgrade head --sql > /tmp/dalattravel-baseline.sql
```

Không có DATABASE_URL mặc định. Online mặc định SET TRANSACTION READ ONLY.
Chỉ khi ALEMBIC_ALLOW_WRITE=1 mới cho phép ghi. Offline SQL chỉ là bản xem trước;
không có kiểm tra database hiện có, KHÔNG chạy bản SQL này trên database có dữ liệu.
Lock timeout 5 giây, statement timeout 60 giây, DDL nằm trong transaction.

## Database hiện có: chỉ stamp sau xác minh và backup

1. Xác nhận database là development/test hay production; không suy ra từ tên.
2. Backup đầy đủ bằng pg_dump custom format và thử restore vào database riêng.
   Dùng biến PGHOST/PGPORT/PGUSER/PGDATABASE và .pgpass hoặc cấu hình bí mật cục bộ:

   ```bash
   pg_dump --format=custom --file=/duong-dan-backup/dalattravel-before-baseline.dump
   pg_restore --list /duong-dan-backup/dalattravel-before-baseline.dump
   ```

   `--list` chỉ kiểm tra danh mục archive; vẫn cần thử restore để xác minh backup.
3. Chạy ORM tests với ORM_TEST_DATABASE_URL, đọc schema/revisions và duyệt kết quả.
4. Khi đã phê duyệt việc ghi revision, chạy (không dùng upgrade trên database cũ):

   ```bash
   ALEMBIC_ALLOW_WRITE=1 python -m alembic stamp 20261210_01
   python -m alembic current
   python -m alembic check
   ```

Stamp tạo/ghi alembic_version, không tạo lại 17 bảng. Trước khi ghi vào database
chưa có revision, env.py so sánh metadata, PK và CHECK bổ sung; lệch schema sẽ dừng.
Alembic check chưa stamp có thể báo database chưa ở head — không phải lý do để
chạy upgrade. Baseline upgrade trên database có bảng luôn bị chặn.
Không dùng `stamp --purge`, không sửa/xóa revision đã áp dụng.

## Database mới hoàn toàn

Sau khi xác nhận đúng database trống và duyệt SQL:

```bash
ALEMBIC_ALLOW_WRITE=1 python -m alembic upgrade head
python -m alembic check
```

Baseline downgrade luôn bị chặn vì sẽ phá dữ liệu. Nếu thật sự cần rollback,
phải lập phương án backup/restore hoặc migration sửa tiếp và được phê duyệt;
không reset migrations hay drop bảng. Không tự động restore đè database cũ.
Các migration sau cần review thủ công: autogenerate không hiểu mọi CHECK,
trigger, dữ liệu hay ý định đổi tên; không phải cơ chế bảo đảm migration an toàn.

## Kiểm thử

`python -m unittest discover -s tests -v` chạy unit/offline; integration bị skip
khi thiếu biến môi trường. ORM_TEST_DATABASE_URL chỉ được dùng READ ONLY.
MIGRATION_TEST_ADMIN_URL phải trỏ cluster tạm qua Unix socket dưới
`/tmp/dalattravel-pg-...`. Tests tạo database tên ngẫu nhiên và dữ liệu kiểm thử
chỉ ở cluster này; không tự DROP. Sau kiểm thử dùng pg_ctl stop cho cluster tạm.

Ví dụ chuẩn bị cluster tạm (từ terminal, với PostgreSQL tools có sẵn):

```bash
migration_tmp=$(mktemp -d /tmp/dalattravel-pg-XXXXXX)
initdb -D "$migration_tmp/data" -A trust --no-locale --encoding=UTF8
pg_ctl -D "$migration_tmp/data" -l "$migration_tmp/server.log" \
  -o "-k $migration_tmp -p 55439 -h ''" start
export MIGRATION_TEST_ADMIN_URL="postgresql+psycopg:///postgres?host=$migration_tmp&port=55439"
python -m unittest discover -s tests -v
pg_ctl -D "$migration_tmp/data" stop
```

Workspace hiện có virtualenv lệch Python. Lệnh đã dùng từ root với dependency
Alembic tạm cài ở /tmp (không thay đổi thư viện của ứng dụng):

```bash
PYTHONPATH=backend:backend/.venv/lib/python3.14/site-packages:/tmp/dalattravel-migration-deps \
PSYCOPG_IMPL=python python3 -m unittest discover -s backend/tests -v
```

Không lưu URL thật hoặc mật khẩu trong tài liệu. Database DaLat_Travel hiện có
chỉ được đọc trong quá trình triển khai 4.5; chưa stamp/upgrade trên database này.
