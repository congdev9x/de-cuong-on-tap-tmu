# Đặc tả web ôn tập TMU

## Mục tiêu và phạm vi

Sinh viên có thể mở web trên điện thoại, chọn **Học phần → Chương**, luyện trắc nghiệm và quay lại những câu đã trả lời sai. Trang tham chiếu cung cấp ý tưởng điều hướng theo học phần và chương. Giao diện và luồng ôn tập được thiết kế riêng cho web này.

Bản đầu hỗ trợ nhiều học phần, nhiều chương và câu hỏi trắc nghiệm có ba hoặc bốn phương án với một đáp án đúng. Web chạy tĩnh, đọc danh mục và câu hỏi từ các tệp JSON theo học phần, lưu tiến độ trong trình duyệt. Tài khoản, đồng bộ giữa thiết bị, trang quản trị và đồng hồ đếm ngược để sau bản đầu.

## Luồng sử dụng

| Chức năng | Hành vi |
| --- | --- |
| **Trang chủ** | Hiện danh sách học phần. Khi có bài đang làm, nút **Học tiếp** mở lại bài đó tại câu gần nhất. |
| **Trang học phần** | Liệt kê các chương và số câu có thể chấm trong mỗi chương. Có thao tác **Luyện chương**, **Làm đề tổng hợp** và **Ôn câu sai** trong phạm vi học phần. |
| **Luyện chương** | Hiện từng câu theo thứ tự đề cương. Người học chọn một phương án rồi bấm **Kiểm tra**. Web hiện kết quả, đáp án đúng và lời giải nếu tài liệu có. Kết quả của câu đã kiểm tra được giữ đến hết lượt. |
| **Làm đề tổng hợp** | Chọn một hoặc nhiều chương trong cùng học phần và số câu. Lấy ngẫu nhiên các câu có thể chấm, mỗi câu xuất hiện tối đa một lần. Giữ thứ tự A–D. Người học có thể quay lại sửa lựa chọn trước khi nộp. |
| **Kết quả và ôn câu sai** | Sau khi nộp đề, hiện số câu đúng, sai, bỏ qua và đáp án của từng câu. Câu chọn sai được đưa vào danh sách ôn của học phần. Câu được gỡ khỏi danh sách khi trả lời đúng trong lượt **Ôn câu sai**. |

Web lưu danh sách và thứ tự câu của bài đang làm, vị trí hiện tại, lựa chọn đã nhập và trạng thái kiểm tra. Tải lại trang trong cùng trình duyệt phải khôi phục bài và danh sách câu sai. Bản đầu lưu một bài đang làm. Khi bắt đầu bài mới, web hỏi trước nếu thao tác đó sẽ thay thế bài đang lưu.

## Nhập và kiểm tra đề cương

- Dùng bản xuất HTML của Google Docs để giữ định dạng tô màu. Mỗi câu có mã ổn định, học phần, chương, nội dung, các phương án theo thứ tự nguồn, đáp án, lời giải nếu có và tham chiếu tới vị trí trong đề cương.
- Màu tô vàng là tín hiệu để nhận diện đáp án tại các phần đã đối chiếu. Các dấu như `S.` và `1/1 điểm` cần được đọc theo ngữ cảnh nguồn. Câu thiếu phương án, thiếu đáp án hoặc có dấu hiệu mâu thuẫn phải được rà soát trước khi dùng để chấm điểm. Câu có ba phương án vẫn có thể dùng sau khi đối chiếu và xác định được đúng một đáp án trong các phương án hiện có.
- Giữ nguyên nội dung và thứ tự phương án vì câu hỏi có thể tham chiếu đến các ý `(1)`, `(2)` hoặc các lựa chọn khác. Không tự điền lời giải khi nguồn bỏ trống.

## Tiêu chí nghiệm thu bản đầu

1. Có thể mở một học phần, chọn chương và bắt đầu luyện trên điện thoại. Câu dài và các nút thao tác hiển thị đầy đủ, không cần cuộn ngang.
2. Chọn một phương án trong chế độ luyện và bấm **Kiểm tra** sẽ hiện đúng kết quả theo đáp án đã đối chiếu. Khi làm đề tổng hợp, đáp án chỉ hiện sau khi nộp. Tổng số câu đúng, sai và bỏ qua bằng số câu trong đề.
3. Đề tổng hợp chỉ lấy câu đã xác minh thuộc các chương đã chọn và không lặp câu. Nếu số câu yêu cầu vượt số câu khả dụng, web hiển thị giới hạn trước khi bắt đầu.
4. Tải lại trang giữa bài vẫn giữ nguyên câu hiện tại và lựa chọn đã nhập. Một câu trả lời sai xuất hiện trong **Ôn câu sai** và được gỡ sau khi làm đúng ở chế độ này.
5. Câu có đánh dấu đáp án mơ hồ xuất hiện trong danh sách rà soát và không được đưa vào bài có chấm điểm.

Mốc đầu tiên dùng **Chương 1 của học phần Chuyển đổi số trong kinh doanh** để đối chiếu câu hỏi và đáp án với nguồn, sau đó chạy trọn luồng luyện, chấm điểm và ôn câu sai. Trước khi nghiệm thu bản đầu, bổ sung ít nhất một chương khác trong cùng học phần và một chương của học phần khác để kiểm tra đề tổng hợp và điều hướng.

- [Đề cương Google Docs](https://docs.google.com/document/d/15_8SYFzhJjMYZk6lD2ez_KdW1jaWmeNWdLE-dV8Vx4U/edit?usp=sharing)
- [Trang tham chiếu chọn học phần và chương](https://mattlonley.github.io/TMU-HK1-V2/)
