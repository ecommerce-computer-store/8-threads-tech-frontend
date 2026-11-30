import { useParams, Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import '../styles/policies.css';

/* ─── Nội dung từng chính sách ─── */
const POLICIES_DATA = {
  'dieu-khoan-su-dung': {
    title: 'Điều khoản sử dụng và mua bán',
    effective: '1/12/2026',
    sections: [
      {
        heading: '1. Thông tin người bán',
        content: '8ThreadTech (website 8threadtech.xxx) là hệ thống thương mại điện tử của CÔNG TY TNHH ĐẦU TƯ VÀ THƯƠNG MẠI 8THREADS.',
        list: [
          'Địa chỉ: Số 12 Nguyễn Văn Bảo, Phường Hạnh Thông, TPHCM',
          'Email: 8threadtech.dev@gmail.com · Điện thoại / Zalo: 0999999999',
          'Mã số thuế / ĐKKD: [điền thông tin]',
        ],
      },
      {
        heading: '2. Giải thích từ ngữ',
        list: [
          '"Khách hàng", "Quý khách": người mua hàng tại website.',
          '"Đơn hàng": yêu cầu mua sản phẩm do Quý khách đặt trên website.',
          '"Thông báo": email của chúng tôi thông báo đã nhận được đơn hàng.',
          '"Xác nhận đơn hàng": email của chúng tôi xác nhận chấp nhận đơn hàng.',
          '"Ngày làm việc": các ngày trong tuần, trừ Chủ Nhật và ngày lễ theo quy định tại Việt Nam.',
        ],
      },
      {
        heading: '3. Quy định về người sử dụng',
        list: [
          'Khi đăng ký tài khoản hoặc đặt hàng, Quý khách tích chọn đồng ý với Điều khoản này.',
          'Chúng tôi có thể thay đổi điều khoản và sẽ đăng phiên bản mới cùng ngày hiệu lực trên website.',
          'Quý khách cung cấp thông tin chính xác, cập nhật khi có thay đổi, tự chịu trách nhiệm về mật khẩu và tài khoản.',
          'Không sử dụng website cho mục đích thương mại hoặc nhân danh bên thứ ba khi chưa có thỏa thuận bằng văn bản.',
          'Không có hành vi giả mạo, gian lận, phá hoại hệ thống, thu thập dữ liệu trái phép hoặc vi phạm pháp luật.',
          'Khi vi phạm, chúng tôi có quyền tạm ngừng hoặc hủy tài khoản sau khi thông báo.',
          'Quý khách có thể từ chối nhận email quảng cáo bất kỳ lúc nào bằng cách tắt chức năng trong cài đặt.',
        ],
      },
      {
        heading: '4. Đơn hàng và giá cả',
        list: [
          'Giá sản phẩm hiển thị bằng Việt Nam Đồng (VNĐ), đã bao gồm thuế VAT (nếu có).',
          'Chúng tôi cam kết niêm yết đúng giá và thông tin sản phẩm.',
          'Chúng tôi có quyền từ chối hoặc hủy đơn hàng trong các trường hợp: hết hàng, sai giá, thông tin giao hàng không hợp lệ, nghi ngờ gian lận.',
        ],
      },
      {
        heading: '5. Hình thành hợp đồng',
        list: [
          'Hợp đồng được hình thành khi chúng tôi gửi email "Xác nhận đơn hàng" nêu rõ việc chấp nhận đơn hàng.',
          'Trước khi xác nhận, chúng tôi có quyền kiểm tra lại giá trị đơn hàng.',
          'Hóa đơn được gửi cho Quý khách khi giao hàng.',
        ],
      },
      {
        heading: '6. Thay đổi và hủy đơn hàng',
        content: 'Quý khách có thể yêu cầu thay đổi hoặc hủy đơn hàng trước khi đơn được giao cho đơn vị vận chuyển bằng cách liên hệ 8threadtech.dev@gmail.com / 0999999999.',
      },
      {
        heading: '7. Giao hàng và nhận hàng',
        list: [
          'Việc giao hàng thực hiện theo Chính sách vận chuyển và kiểm hàng.',
          'Quý khách có thể chỉ định người nhận hàng và chịu trách nhiệm đối với việc nhận hàng của người được chỉ định.',
          'Khi nhận hàng, Quý khách kiểm tra sản phẩm và ký xác nhận với nhân viên giao nhận.',
          'Nếu giao hàng chậm, chúng tôi sẽ thông báo kịp thời và Quý khách có quyền hủy đơn hàng.',
        ],
      },
      {
        heading: '8. Thanh toán, đổi trả, bảo hành',
        content: 'Các nội dung này được quy định chi tiết tại Chính sách thanh toán, Chính sách đổi trả và hoàn tiền và Quy định bảo hành, là một phần không tách rời của Điều khoản này.',
      },
      {
        heading: '9. Trường hợp bất khả kháng',
        list: [
          'Chúng tôi không chịu trách nhiệm đối với việc chậm trễ do thiên tai, hỏa hoạn, dịch bệnh, chiến tranh, bạo loạn, sự cố điện, viễn thông, internet.',
          'Khi sự kiện bất khả kháng kéo dài từ 02 ngày làm việc trở lên, mỗi bên có quyền chấm dứt hợp đồng bằng thông báo văn bản.',
        ],
      },
      {
        heading: '10. Quyền sở hữu trí tuệ',
        content: 'Nội dung trên website (logo, hình ảnh, văn bản, thiết kế, mã nguồn) thuộc quyền sở hữu của chúng tôi hoặc bên cấp phép. Quý khách không được sao chép, phân phối hoặc sử dụng cho mục đích thương mại khi chưa có sự đồng ý bằng văn bản.',
      },
      {
        heading: '11. Giới hạn trách nhiệm',
        content: 'Chúng tôi không chịu trách nhiệm đối với thiệt hại phát sinh do Quý khách vi phạm Điều khoản này, do để lộ thông tin tài khoản, hoặc do sự kiện bất khả kháng.',
      },
      {
        heading: '12. Giải quyết khiếu nại và tranh chấp',
        list: [
          'Mọi khiếu nại được giải quyết theo Chính sách giải quyết khiếu nại.',
          'Các bên ưu tiên thương lượng, hòa giải. Nếu không đạt được thỏa thuận, tranh chấp được giải quyết tại Tòa án có thẩm quyền theo quy định pháp luật Việt Nam.',
          'Điều khoản này được điều chỉnh bởi pháp luật Việt Nam.',
        ],
      },
    ],
  },

  'chinh-sach-bao-mat': {
    title: 'Chính sách bảo mật thông tin',
    effective: '1/12/2026',
    intro: 'Chính sách này giải thích cách 8ThreadTech thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân của khách hàng khi truy cập, đăng ký tài khoản hoặc đặt hàng tại website 8threadtech.xxx. Chúng tôi xử lý dữ liệu cá nhân theo quy định của pháp luật Việt Nam, bao gồm Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.',
    sections: [
      {
        heading: '1. Đơn vị thu thập và xử lý dữ liệu cá nhân',
        list: [
          'Tên đơn vị: CÔNG TY TNHH ĐẦU TƯ VÀ THƯƠNG MẠI 8THREADS (thương hiệu 8ThreadTech)',
          'Địa chỉ: Số 12 Nguyễn Văn Bảo, Phường Hạnh Thông, TPHCM',
          'Email: 8threadtech.dev@gmail.com · Điện thoại: 0999999999',
        ],
      },
      {
        heading: '2. Mục đích và phạm vi thu thập',
        content: 'Dữ liệu chúng tôi có thể thu thập:',
        list: [
          'Thông tin định danh và liên hệ: họ tên, số điện thoại, email, địa chỉ giao hàng.',
          'Thông tin giao dịch: mã đơn hàng, sản phẩm đã mua, phương thức thanh toán, lịch sử bảo hành, đổi trả.',
          'Thông tin tài khoản: tên đăng nhập, mật khẩu (được mã hóa).',
          'Dữ liệu kỹ thuật: địa chỉ IP, loại thiết bị, trình duyệt, hành vi sử dụng website (thông qua cookie).',
        ],
        listExtra: {
          title: 'Mục đích sử dụng:',
          items: [
            'Xử lý đơn hàng, giao hàng, thanh toán, xuất hóa đơn.',
            'Thực hiện bảo hành, đổi trả, hoàn tiền và hỗ trợ khách hàng.',
            'Giải đáp thắc mắc, giải quyết khiếu nại.',
            'Thực hiện khảo sát khách hàng, cải thiện sản phẩm và dịch vụ.',
            'Gửi thông tin kỹ thuật, bảo mật, thay đổi chính sách.',
            'Gửi thông tin khuyến mãi (chỉ khi khách hàng đồng ý).',
          ],
        },
      },
      {
        heading: '3. Sự đồng ý của khách hàng',
        list: [
          'Khi đăng ký tài khoản hoặc đặt hàng, khách hàng được yêu cầu tích chọn đồng ý với Chính sách bảo mật này.',
          'Việc nhận thông tin khuyến mãi là lựa chọn riêng. Khách hàng có thể từ chối bằng cách tắt tính năng trong cài đặt tài khoản.',
          'Khách hàng có quyền rút lại sự đồng ý bất kỳ lúc nào.',
          'Khách hàng cam kết cung cấp thông tin chính xác và chịu trách nhiệm về thông tin đã khai báo.',
        ],
      },
      {
        heading: '4. Thời gian lưu trữ',
        content: 'Chúng tôi lưu trữ dữ liệu trong suốt thời gian cung cấp dịch vụ, hoặc đến khi hoàn thành mục đích thu thập, hoặc đến khi khách hàng yêu cầu xóa. Dữ liệu mà pháp luật yêu cầu lưu giữ được lưu trong thời hạn luật định.',
      },
      {
        heading: '5. Những bên có thể tiếp cận dữ liệu',
        content: 'Chúng tôi không bán dữ liệu cá nhân của khách hàng. Dữ liệu chỉ được chia sẻ trong phạm vi cần thiết:',
        list: [
          'Đơn vị vận chuyển (Grab, Giao Hàng Nhanh, GHT, ViettelPost): họ tên, SĐT, địa chỉ để giao hàng.',
          'Đối tác thanh toán (MoMo, VNPay, ngân hàng): thông tin giao dịch để xử lý thanh toán.',
          'Cơ quan nhà nước có thẩm quyền: khi có yêu cầu theo quy định pháp luật.',
        ],
      },
      {
        heading: '6. Quyền của khách hàng',
        content: 'Khách hàng có quyền: được biết về việc xử lý dữ liệu; đồng ý hoặc không đồng ý; truy cập, xem và chỉnh sửa dữ liệu; yêu cầu xóa dữ liệu; yêu cầu hạn chế xử lý; phản đối việc xử lý; rút lại sự đồng ý; khiếu nại theo quy định pháp luật.',
      },
      {
        heading: '7. Biện pháp bảo mật',
        list: [
          'Áp dụng các biện pháp kỹ thuật và quản lý phù hợp để bảo vệ dữ liệu khỏi truy cập trái phép.',
          'Chỉ nhân viên có nhiệm vụ liên quan mới được truy cập dữ liệu cá nhân.',
          'Khi xảy ra sự cố lộ lọt dữ liệu, chúng tôi sẽ thông báo cho cơ quan có thẩm quyền và khách hàng bị ảnh hưởng.',
          'Khách hàng nên giữ bí mật mật khẩu và đăng xuất khi dùng máy tính chung.',
        ],
      },
      {
        heading: '8. Cookie',
        content: 'Website sử dụng cookie để ghi nhớ đăng nhập, giỏ hàng và phân tích lượng truy cập. Khách hàng có thể tắt cookie trong trình duyệt, tuy nhiên một số chức năng có thể không hoạt động đầy đủ.',
      },
      {
        heading: '9. Tiếp nhận và giải quyết khiếu nại về dữ liệu cá nhân',
        content: 'Khách hàng có thể phản ánh qua email 8threadtech.dev@gmail.com hoặc điện thoại 0999999999, hoặc trực tiếp tại Số 12 Nguyễn Văn Bảo, Phường Hạnh Thông, TPHCM. Chúng tôi phản hồi trong tối đa 07 ngày làm việc.',
      },
      {
        heading: '10. Thay đổi chính sách',
        content: 'Chúng tôi có thể cập nhật chính sách này và sẽ đăng phiên bản mới cùng ngày hiệu lực trên website. Việc tiếp tục sử dụng dịch vụ sau ngày hiệu lực được hiểu là chấp nhận chính sách mới.',
      },
    ],
  },

  'chinh-sach-doi-tra-va-hoan-tien': {
    title: 'Chính sách đổi trả và hoàn tiền',
    effective: '1/12/2026',
    intro: 'Việc kiểm hàng khi nhận được quy định tại Chính sách vận chuyển và kiểm hàng. Chính sách này áp dụng cho việc đổi trả và hoàn tiền sau khi Quý khách đã nhận hàng.',
    sections: [
      { groupTitle: 'PHẦN A. ĐỔI TRẢ SẢN PHẨM' },
      {
        heading: '1. Trường hợp được đổi trả',
        list: [
          'Sản phẩm bị trục trặc, lỗi do nhà sản xuất.',
          'Sản phẩm giao sai hàng, thiếu hàng, hư hỏng do vận chuyển (phản hồi trong 24 giờ kể từ khi ký nhận).',
        ],
      },
      {
        heading: '2. Điều kiện đổi trả',
        list: [
          'Sản phẩm được mua online qua kênh chính thức hoặc mua trực tiếp tại 8threadtech.xxx.',
          'Còn trong thời hạn bảo hành và thời hạn đổi mới.',
          'Sản phẩm còn nguyên vẹn, không nứt vỡ, không biến dạng.',
          'Còn nguyên thông tin S/N và tem của nhà phân phối.',
          'Còn nguyên hộp, đầy đủ phụ kiện, phiếu bảo hành, hướng dẫn kỹ thuật, quà tặng kèm (nếu có).',
          'Có hóa đơn mua hàng.',
          'Mỗi sản phẩm trong đơn hàng được hỗ trợ đổi mới 01 lần.',
        ],
      },
      {
        heading: '3. Thời hạn đổi trả',
        content: 'Các trường hợp giao sai, thiếu, hư hỏng do vận chuyển: phản hồi trong 24 giờ kể từ khi ký nhận.',
      },
      {
        heading: '4. Phương án đổi',
        list: [
          'Chúng tôi đổi sản phẩm mới cùng mẫu mã (cùng mã sản phẩm, kích thước, màu sắc…).',
          'Nếu hết mã sản phẩm, chúng tôi đổi sản phẩm khác có giá trị tương đương theo mong muốn của Quý khách.',
          'Nếu Quý khách không muốn sản phẩm thay thế, chúng tôi hoàn tiền theo Phần B.',
        ],
      },
      {
        heading: '5. Chi phí vận chuyển khi đổi trả',
        list: [
          'Với các trường hợp được đổi trả, chúng tôi chịu cước vận chuyển hai chiều.',
          'Quý khách vui lòng đóng gói cẩn thận khi gửi về. Sản phẩm hư hỏng do đóng gói không đảm bảo có thể bị từ chối đổi trả.',
        ],
      },
      {
        heading: '6. Quy trình đổi trả',
        list: [
          'Bước 1: Quý khách đối chiếu điều kiện đổi trả ở trên.',
          'Bước 2: Gửi yêu cầu qua email 8threadtech.dev@gmail.com hoặc Zalo/điện thoại 0999999999 với thông tin: họ tên, mã đơn hàng, lý do đổi trả (kèm hình ảnh/video).',
          'Bước 3: Đóng gói sản phẩm bằng hộp ban đầu, gồm sản phẩm, phụ kiện và hóa đơn.',
          'Bước 4: Gửi hàng về Số 12 Nguyễn Văn Bảo, Phường Hạnh Thông, TPHCM, hoặc để nhân viên đến lấy hàng.',
          'Bước 5: Chúng tôi đánh giá và thông báo kết quả trong vòng 07 ngày làm việc kể từ ngày nhận được sản phẩm.',
        ],
      },
      { groupTitle: 'PHẦN B. HOÀN TIỀN' },
      {
        heading: '1. Trường hợp được hoàn tiền',
        list: [
          'Yêu cầu đổi trả được chấp nhận nhưng không có sản phẩm thay thế và Quý khách không muốn sản phẩm khác.',
          'Đơn hàng bị hủy khi đã thanh toán.',
          'Giao hàng không thành công, đơn hết hiệu lực khi đã thanh toán.',
          'Giao hàng chậm và Quý khách chọn hủy đơn.',
          'Giao dịch thanh toán bị lỗi (trừ tiền nhưng không ghi nhận đơn, thanh toán trùng).',
        ],
      },
      {
        heading: '2. Số tiền hoàn',
        content: 'Hoàn giá trị sản phẩm theo hóa đơn. Phí vận chuyển ban đầu được hoàn nếu lỗi thuộc về chúng tôi hoặc nhà sản xuất.',
      },
      {
        heading: '3. Hình thức và thời gian hoàn',
        list: [
          'Hoàn về đúng phương thức Quý khách đã thanh toán (ví MoMo, VNPay, tài khoản ngân hàng). Với đơn COD, hoàn bằng chuyển khoản.',
          'Thời gian hoàn: trong vòng 07 ngày làm việc kể từ khi chúng tôi xác nhận hoàn tiền.',
        ],
      },
      { groupTitle: 'PHẦN C. TRƯỜNG HỢP KHÔNG ĐƯỢC ĐỔI TRẢ' },
      {
        list: [
          'Hết thời hạn đổi trả hoặc hết hạn bảo hành.',
          'Sản phẩm nứt vỡ, biến dạng, vào nước, ẩm, gỉ sét; hư hỏng do dùng sai hướng dẫn hoặc điện áp.',
          'Mất hoặc rách tem, mất thông tin S/N; thiếu hộp, phụ kiện, hóa đơn.',
          'Sản phẩm đã được đổi mới 01 lần theo chính sách này.',
          'Các trường hợp từ chối bảo hành tại Quy định bảo hành.',
        ],
      },
    ],
  },

  'chinh-sach-giai-quyet-khieu-nai': {
    title: 'Chính sách giải quyết khiếu nại',
    effective: '1/12/2026',
    sections: [
      {
        heading: '1. Phạm vi áp dụng',
        content: 'Áp dụng cho khiếu nại của khách hàng về sản phẩm, giao hàng, thanh toán, đổi trả, hoàn tiền, bảo hành, thái độ phục vụ và dữ liệu cá nhân.',
      },
      {
        heading: '2. Kênh tiếp nhận',
        list: [
          'Email: 8threadtech.dev@gmail.com',
          'Điện thoại / Zalo: 0999999999',
          'Trực tiếp tại showroom: Số 12 Nguyễn Văn Bảo, Phường Hạnh Thông, TPHCM',
        ],
      },
      {
        heading: '3. Thông tin cần cung cấp',
        list: [
          'Họ tên và số điện thoại người đặt hàng.',
          'Mã đơn hàng hoặc phiếu bảo hành.',
          'Nội dung khiếu nại, mong muốn giải quyết.',
          'Hình ảnh, video, chứng từ liên quan (nếu có).',
        ],
      },
      {
        heading: '4. Quy trình và thời hạn giải quyết',
        content: 'Với vụ việc phức tạp cần thêm thời gian, chúng tôi sẽ thông báo lý do và thời gian dự kiến cho Quý khách.',
      },
      {
        heading: '5. Hòa giải và giải quyết tranh chấp',
        content: 'Hai bên ưu tiên thương lượng, hòa giải. Nếu không đạt được thỏa thuận, Quý khách có quyền đề nghị tổ chức bảo vệ quyền lợi người tiêu dùng, cơ quan nhà nước có thẩm quyền hoặc Tòa án giải quyết theo quy định pháp luật Việt Nam.',
      },
      {
        heading: '6. Khiếu nại về dữ liệu cá nhân',
        content: 'Thực hiện theo mục 9 của Chính sách bảo mật thông tin, thời gian phản hồi tối đa 07 ngày làm việc.',
      },
    ],
  },

  'chinh-sach-thanh-toan': {
    title: 'Chính sách thanh toán',
    effective: '1/12/2026',
    sections: [
      {
        heading: '1. Phương thức thanh toán',
        list: [
          'Thanh toán khi nhận hàng (COD): Quý khách thanh toán cho nhân viên giao nhận sau khi kiểm tra hàng.',
          'Ví điện tử MoMo và cổng thanh toán VNPay.',
        ],
        content: 'Quý khách chỉ nên chuyển khoản theo thông tin do 8ThreadTech cung cấp chính thức trên website. Khi nghi ngờ, vui lòng liên hệ 0999999999 để xác minh trước khi chuyển tiền.',
      },
      {
        heading: '2. Giá, đồng tiền và hóa đơn',
        list: [
          'Mọi giao dịch thực hiện bằng Việt Nam Đồng (VNĐ). Giá đã bao gồm thuế VAT (nếu có).',
          'Chi phí vận chuyển được hiển thị riêng ở bước thanh toán trước khi Quý khách xác nhận.',
          'Nếu cần xuất hóa đơn VAT, quý khách vui lòng cung cấp thông tin (tên đơn vị, mã số thuế, địa chỉ) và liên hệ chúng tôi sớm nhất sau khi mua.',
        ],
      },
      {
        heading: '3. Thời điểm thanh toán',
        list: [
          'Đơn COD: thanh toán khi nhận hàng.',
          'Đơn chuyển khoản, ví điện tử, VNPay: thanh toán trước; đơn hàng được xử lý khi thanh toán thành công.',
          'Đơn chưa được thanh toán trong thời gian thông báo bị hủy tự động sau 15 phút.',
        ],
      },
      {
        heading: '4. Giao dịch bị lỗi',
        content: 'Nếu Quý khách bị trừ tiền nhưng đơn hàng không được ghi nhận, hoặc bị thanh toán trùng, vui lòng liên hệ 8threadtech.dev@gmail.com / 0999999999, cung cấp mã đơn hàng, mã giao dịch và ảnh chụp màn hình. Chúng tôi kiểm tra và phản hồi trong vòng 24 giờ làm việc.',
      },
      {
        heading: '5. An toàn thanh toán',
        list: [
          'Thông tin thanh toán điện tử được xử lý qua hệ thống của đối tác thanh toán (MoMo, VNPay, ngân hàng).',
          '8ThreadTech không bao giờ yêu cầu Quý khách cung cấp mã OTP, mật khẩu ứng dụng ngân hàng hoặc ví điện tử.',
        ],
      },
    ],
  },

  'chinh-sach-van-chuyen-va-kiem-hang': {
    title: 'Chính sách vận chuyển và kiểm hàng',
    effective: '1/12/2026',
    sections: [
      { groupTitle: 'PHẦN A. CHÍNH SÁCH VẬN CHUYỂN' },
      {
        heading: '1. Phạm vi và đơn vị vận chuyển',
        content: '8ThreadTech giao hàng trên toàn quốc, phối hợp với các đơn vị vận chuyển: Grab, Giao Hàng Nhanh, Giao Hàng Tiết Kiệm, ViettelPost. Quý khách có thể tra cứu lộ trình đơn hàng bằng mã vận đơn trong email xác nhận.',
      },
      {
        heading: '2. Thời gian giao hàng',
        list: [
          'Thời gian giao hàng tính từ khi thanh toán thành công (chuyển khoản, ví điện tử) hoặc từ khi đơn hàng được xác nhận (COD).',
          'Thời gian có thể thay đổi trong trường hợp bất khả kháng (thời tiết xấu, giao thông, sự cố phương tiện). Chúng tôi sẽ chủ động thông báo cho Quý khách.',
        ],
      },
      {
        heading: '3. Phí vận chuyển',
        content: 'Phí vận chuyển được tính theo đơn vị vận chuyển, địa chỉ nhận hàng và được hiển thị ở bước thanh toán, trước khi Quý khách xác nhận đơn hàng.',
      },
      {
        heading: '4. Quy trình giao nhận',
        list: [
          'Đơn hàng được liên hệ giao tối đa 02 lần.',
          'Nếu không liên lạc được hoặc không có phản hồi, đơn hàng sẽ hết hiệu lực. Với đơn đã thanh toán trước, chúng tôi hoàn tiền theo Chính sách đổi trả.',
          'Để kiểm tra đơn hàng, Quý khách liên hệ 8threadtech.dev@gmail.com hoặc 0999999999 kèm mã đơn hàng.',
        ],
      },
      {
        heading: '5. Giao hàng chậm',
        content: 'Khi giao hàng chậm, chúng tôi sẽ thông báo kịp thời và Quý khách có quyền hủy đơn hàng. Tiền đã thanh toán sẽ được hoàn lại theo Chính sách đổi trả và hoàn tiền.',
      },
      {
        heading: '6. Trách nhiệm đối với hàng hóa trong quá trình vận chuyển',
        content: 'Với đơn vị vận chuyển do 8ThreadTech lựa chọn: chúng tôi chịu trách nhiệm đối với hàng hóa, bao gồm rủi ro mất mát, hư hỏng từ kho đến khi giao cho Quý khách.',
      },
      {
        heading: '7. Quyền và nghĩa vụ của các bên',
        content: '8ThreadTech: đóng gói cẩn thận; cung cấp chứng từ hàng hóa; giao đúng sản phẩm đã xác nhận; thông báo khi có thay đổi hoặc chậm trễ. Quý khách: cung cấp thông tin nhận hàng chính xác; có mặt hoặc cử người nhận đúng hẹn; kiểm hàng khi nhận; thanh toán đủ theo đơn hàng.',
      },
      { groupTitle: 'PHẦN B. QUY ĐỊNH KIỂM HÀNG' },
      {
        heading: '1. Kiểm hàng khi nhận',
        list: [
          'Quý khách được kiểm tra ngoại quan, số lượng, mẫu mã sản phẩm trước khi thanh toán (COD) và trước khi ký nhận.',
          'Quý khách nên quay video quá trình mở hộp, thể hiện rõ mã vận đơn và tình trạng sản phẩm.',
        ],
      },
      {
        heading: '2. Khi phát hiện hư hại, sai hoặc thiếu hàng',
        list: [
          'Tạm dừng nhận hàng hoặc ký xác nhận tình trạng hàng hóa với nhân viên giao nhận.',
          'Thông báo ngay cho chúng tôi qua 0999999999 hoặc 8threadtech.dev@gmail.com, kèm hình ảnh/video.',
          'Chúng tôi xem xét dựa trên video, hình ảnh và xác nhận của đơn vị giao nhận.',
        ],
      },
      {
        heading: '3. Thời hạn phản hồi',
        content: 'Quý khách vui lòng phản hồi trong vòng 24 giờ kể từ khi ký nhận đối với các trường hợp hư hỏng ngoại quan, sai hàng, thiếu hàng. Quá thời hạn này, chúng tôi không nhận các yêu cầu đổi trả thuộc nhóm trên.',
      },
      {
        heading: '4. Chi phí xử lý',
        content: 'Nếu sự cố do lỗi của 8ThreadTech hoặc đơn vị vận chuyển do chúng tôi lựa chọn, chúng tôi chịu toàn bộ chi phí xử lý (đổi hàng, gửi bổ sung hoặc hoàn tiền).',
      },
    ],
  },

  'quy-dinh-bao-hanh': {
    title: 'Quy định bảo hành',
    effective: '1/12/2026',
    sections: [
      {
        heading: '1. Chính sách bảo hành chung',
        content: 'Sau thời gian đổi mới 100%, sản phẩm còn trong thời hạn bảo hành ghi trên phiếu hoặc tem bảo hành sẽ được sửa chữa hoặc thay linh kiện đối với lỗi do nhà sản xuất.',
        note: 'Lưu ý: Chính sách đổi mới 100% trong 3–6 tháng đầu chỉ áp dụng với sản phẩm lỗi do nhà sản xuất. Sản phẩm cần giữ vỏ hộp, đầy đủ phụ kiện; ngoại hình không bị va đập, xước dăm.',
      },
      {
        heading: '2. Điều kiện bảo hành hợp lệ',
        list: [
          'Sản phẩm còn nguyên vẹn, không nứt vỡ, không biến dạng do tác động ngoại lực.',
          'Không có dấu hiệu ẩm, vào nước gây chạm mạch.',
          'Còn nguyên thông tin S/N và tem của nhà phân phối với đầy đủ thông tin thời gian bảo hành.',
          'Còn trong thời gian bảo hành; có hóa đơn mua hàng.',
          'Sản phẩm giao sai, thiếu, hư hại trong quá trình vận chuyển được khách hàng liên hệ trong vòng 24h.',
        ],
      },
      {
        heading: '3. Trường hợp từ chối bảo hành',
        list: [
          'Sản phẩm hư do thiên tai, hỏa hoạn, lụt lội, sét đánh, côn trùng, động vật vào.',
          'Sản phẩm đặt nơi bụi bẩn, ẩm ướt, bị vào nước, thấm nước.',
          'Sản phẩm biến dạng do tác động nhiệt hoặc tác động bên ngoài.',
          'Sản phẩm có vết mốc, gỉ sét, bị ăn mòn, oxy hóa bởi hóa chất.',
          'Sản phẩm hư do dùng sai điện thế, dòng điện chỉ định.',
          'Khách hàng gây khuyết tật như biến dạng, nứt vỡ, trầy xước (nhiều vết xước dăm).',
          'Sản phẩm bị tự ý tháo, sửa chữa bởi đơn vị không được ủy quyền.',
          'Sản phẩm hết hạn bảo hành.',
        ],
      },
      {
        heading: '4. Nơi tiếp nhận và quy trình bảo hành',
        content: 'Showroom 8ThreadTech: Số 12 Nguyễn Văn Bảo, Phường Hạnh Thông, TPHCM',
        list: [
          'Quý khách mang sản phẩm trực tiếp đến showroom, hoặc liên hệ 0999999999 / 8threadtech.dev@gmail.com để được hướng dẫn gửi sản phẩm.',
          'Chúng tôi tiếp nhận, kiểm tra điều kiện bảo hành và lập phiếu tiếp nhận.',
          'Chúng tôi thông báo tiến độ và kết quả, sau đó Quý khách nhận lại sản phẩm và ký xác nhận.',
        ],
      },
      {
        heading: '5. Thời gian xử lý',
        list: [
          'Thời gian bảo hành trung bình là 07 ngày làm việc (không tính Chủ Nhật và ngày lễ).',
          'Trường hợp phải gửi hãng hoặc chờ linh kiện, thời gian có thể lâu hơn; chúng tôi sẽ thông báo trước.',
        ],
      },
      {
        heading: '6. Khi không thể sửa chữa hoặc thay thế',
        content: 'Nếu sản phẩm bảo hành không còn hàng, không thể thay thế hoặc sửa chữa, chúng tôi đổi sang sản phẩm tương đương hoặc hoàn tiền theo Chính sách đổi trả và hoàn tiền.',
      },
      {
        heading: '7. Sản phẩm mượn tạm',
        content: 'Trong thời gian bảo hành, nếu Quý khách có nhu cầu mượn sản phẩm để sử dụng, chúng tôi sẽ đáp ứng trong khả năng có thể (tùy tình trạng hàng).',
      },
      {
        heading: '8. Chi phí bảo hành',
        list: [
          'Sản phẩm được xác nhận lỗi do nhà sản xuất và đủ điều kiện bảo hành: miễn phí linh kiện và công sửa chữa; chúng tôi chịu cước vận chuyển hai chiều.',
          'Sản phẩm hết bảo hành hoặc bị từ chối bảo hành: chúng tôi báo giá sửa chữa (nếu có) và chỉ thực hiện khi Quý khách đồng ý.',
        ],
      },
      {
        heading: '9. Dữ liệu và phần mềm',
        content: '8ThreadTech không chịu trách nhiệm về dữ liệu và phần mềm của Quý khách. Quý khách vui lòng tự sao lưu dữ liệu, cấu hình trước khi gửi bảo hành.',
      },
    ],
  },
};

export default function PolicyDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const policy = POLICIES_DATA[slug];

  if (!policy) {
    return (
      <main className="policy-detail-page">
        <Navbar />
        <div className="navbar-spacer" aria-hidden="true" />
        <div className="policy-not-found">
          <p>Không tìm thấy chính sách.</p>
          <Link to="/chinh-sach" className="policy-back-btn">← Quay lại danh sách</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="policy-detail-page">
      <Navbar />
      <div className="navbar-spacer" aria-hidden="true" />

      <div className="policy-detail-inner">
        {/* Breadcrumb */}
        <nav className="policy-breadcrumb" aria-label="Breadcrumb">
          <Link to="/chinh-sach">Chính sách &amp; Điều khoản</Link>
          <span aria-hidden="true">›</span>
          <span>{policy.title}</span>
        </nav>

        {/* Header */}
        <header className="policy-detail-header">
          <p className="policy-detail-eyebrow">VĂN BẢN PHÁP LÝ · HIỆU LỰC {policy.effective}</p>
          <h1 className="policy-detail-title">{policy.title}</h1>
        </header>

        {/* Intro */}
        {policy.intro && (
          <p className="policy-detail-intro">{policy.intro}</p>
        )}

        {/* Sections */}
        <div className="policy-detail-body">
          {policy.sections.map((sec, i) => {
            if (sec.groupTitle) {
              return <div key={i} className="policy-group-title">{sec.groupTitle}</div>;
            }
            return (
              <section key={i} className="policy-section">
                {sec.heading && <h2 className="policy-section-heading">{sec.heading}</h2>}
                {sec.content && <p className="policy-section-content">{sec.content}</p>}
                {sec.note && <p className="policy-section-note">{sec.note}</p>}
                {sec.list && (
                  <ul className="policy-list">
                    {sec.list.map((item, j) => <li key={j}>{item}</li>)}
                  </ul>
                )}
                {sec.listExtra && (
                  <>
                    <p className="policy-section-content">{sec.listExtra.title}</p>
                    <ul className="policy-list">
                      {sec.listExtra.items.map((item, j) => <li key={j}>{item}</li>)}
                    </ul>
                  </>
                )}
              </section>
            );
          })}
        </div>

        {/* Contact */}
        <div className="policy-detail-contact">
          <p className="policy-detail-contact-label">THÔNG TIN LIÊN HỆ</p>
          <p className="policy-detail-contact-company">CÔNG TY TNHH ĐẦU TƯ VÀ THƯƠNG MẠI 8THREADS (thương hiệu 8ThreadTech)</p>
          <ul>
            <li>Địa chỉ: Số 12 Nguyễn Văn Bảo, Phường Hạnh Thông, TPHCM</li>
            <li>Email: <a href="mailto:8threadtech.dev@gmail.com">8threadtech.dev@gmail.com</a></li>
            <li>Điện thoại / Zalo: <a href="tel:0999999999">0999 999 999</a></li>
            <li>Website: 8threadtech.xxx</li>
          </ul>
        </div>

        {/* Back */}
        <button className="policy-back-btn" onClick={() => navigate('/chinh-sach')}>
          ← Quay lại danh sách chính sách
        </button>
      </div>
    </main>
  );
}
