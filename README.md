# Ôn tập TMU

Web tĩnh dùng câu hỏi từ đề cương TMU. Danh mục ôn tập gồm 7 chương Quản trị học, 10 chương Marketing căn bản và 4 chương Ứng dụng trí tuệ nhân tạo trong kinh doanh.

## Chạy trên máy

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Mở [http://127.0.0.1:8765](http://127.0.0.1:8765) trong trình duyệt. Chạy kiểm thử bằng `node --test tests/quiz.test.mjs`.

## Thêm dữ liệu

Thêm chương vào tệp JSON của học phần hoặc thêm một tệp học phần mới vào danh sách `courses` trong `data/catalog.json`. Giữ mã học phần và mã câu hỏi ổn định để giữ liên kết với tiến độ đã lưu. Một câu cần rà soát có `answer: null` và trường `review` mô tả dấu hiệu trong nguồn. Đặt `answer` thành một trong `A`–`D` và bỏ `review` sau khi xác nhận đáp án. Tiến độ và câu sai được lưu theo trình duyệt và địa chỉ web.
