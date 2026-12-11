# DaLatTravel Backend Foundation

FastAPI backend cho hệ thống tư vấn du lịch Đà Lạt. Foundation hiện gồm ORM,
Alembic, Repository, Service, Dependency Injection, REST API, exception/logging
và automated testing. Domain có nghiệp vụ thật hiện tại là public locations.

## Cấu trúc

```text
app/api/v1/endpoints/  router theo domain và health
app/services/          business rules, không phụ thuộc HTTP
app/repositories/      Protocol và SQLAlchemy implementations
app/dependencies.py    Session -> Repository -> Service providers
app/models/             SQLAlchemy 2.x mappings
app/schemas/            Pydantic v2 DTOs
app/database/           Base, Session, migration validation
app/core/               config, security primitives, observability
alembic/                revision 20261210_01 baseline
tests/                  unit, integration, API, migration tests
```

Luồng request chính: `Router -> Service -> Repository Protocol -> SQLAlchemy ->
Session -> PostgreSQL`. Router nhận Service bằng `Depends`; Service không biết
HTTP; Repository không commit transaction; Session đóng theo request. Chưa có
Unit of Work vì nghiệp vụ hiện tại chỉ đọc.

## Chạy local

Không đặt credential trong source hoặc Git:

```bash
export DATABASE_URL='postgresql+psycopg://postgres:<password>@localhost:5432/DaLat_Travel'
export CORS_ORIGINS='http://localhost:5173,http://127.0.0.1:5173'
cd backend
python -m pip install -r requirements-dev.txt
python -m uvicorn app.main:app --reload --port 8000
```

Docs ở `/docs`, OpenAPI ở `/openapi.json`, health ở `/health` và `/api/v1/health`,
public locations ở `/api/v1/location`.

## Database

Development database đã được xác minh khớp 17 ORM tables và ở revision
`20261210_01`. Không dùng `stamp head` mù, không drop/truncate/reset migrations.

```bash
python -m alembic current
python -m alembic check
python -m alembic history
```

Migration online mặc định `READ ONLY`; thao tác ghi cần `ALEMBIC_ALLOW_WRITE=1`
trên đúng database môi trường. Xem [alembic/README.md](alembic/README.md) để biết
quy trình backup, restore và database test.

## Testing

Integration/migration tests cần `MIGRATION_TEST_ADMIN_URL` trỏ cluster PostgreSQL
riêng dưới `/tmp/dalattravel-pg-*`; `ORM_TEST_DATABASE_URL` chỉ dùng để đọc.
Không dùng DEV để ghi test.

```bash
python -m pytest -c pytest.ini tests -q
python -m ruff check app tests
python -m mypy --follow-imports=silent --ignore-missing-imports app
```

Review hiện tại: 43 tests pass, 0 fail, 0 skip và 34 subtests pass. Coverage chưa
chạy trong runtime hiện tại vì pytest-cov chưa được cài; dependency đã có trong
`requirements-dev.txt`.

## Security

CORS, database URL và secrets lấy từ environment. Error responses dùng Problem
Details và không trả stack trace. Structured logs có request ID nhưng không ghi
password, token, API key, request body hoặc database URL. Cảnh báo PostgreSQL về
collation version mismatch chưa được tự sửa vì đó là thay đổi database ngoài scope.
