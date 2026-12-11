# Service Layer — giai đoạn 4.9

Hiện chỉ `LocationService` được triển khai vì đây là domain duy nhất có nghiệp vụ
đã xác định trong API: danh sách địa điểm công khai, chỉ hiển thị `ACTIVE`, lọc
giá và tìm chi tiết. Account, Supplier, Review, Preference, TravelPlan và
AIConsultation vẫn là endpoint placeholder nên chưa tạo service giả.

`LocationService` nhận `LocationRepository` Protocol qua constructor. Nó không
biết FastAPI, HTTPException, status code hoặc SQLAlchemy Session. Lỗi nghiệp vụ
dùng `ServiceError`, `InvalidLocationFilterError` và `LocationNotFoundError`;
Router mới chuyển chúng thành HTTP response.

Repository tiếp tục chịu truy xuất dữ liệu; Service giữ quy tắc công khai và
điều phối. Chưa cần Unit of Work vì các thao tác hiện tại chỉ đọc. Các thao tác
ghi nhiều bước sẽ được bổ sung cùng Unit of Work khi domain tương ứng được xác
định, không đưa transaction abstraction vào Service hiện tại.
