# Exception handling và logging — giai đoạn 4.12

`main.py` đăng ký handler tập trung cho validation, HTTP, lỗi nghiệp vụ và lỗi
không xác định. Response dùng RFC 7807 Problem Details với
`application/problem+json` và giữ các key `error`, `detail` để tương thích client
hiện tại. `ServiceError` không biết HTTP; các domain exception được map ở
composition root.

Middleware tạo hoặc giữ `X-Request-ID`, đặt vào context theo request và trả lại
response. `JsonFormatter` ghi timestamp, level, logger, message, request ID;
không ghi request body, authorization header, mật khẩu, token hoặc API key.
Unhandled exception chỉ log tên class và trả thông báo chung; không trả stack
trace hoặc nội dung exception cho client production.
