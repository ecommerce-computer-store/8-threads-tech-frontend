import { Link } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import '../styles/policies.css';

const POLICIES = [
  {
    slug: 'dieu-khoan-su-dung',
    title: 'Điều khoản sử dụng và mua bán',
    desc: 'Quy định về quyền và nghĩa vụ của người dùng, hình thành hợp đồng, đơn hàng, giá cả và các điều kiện sử dụng website.',
    tag: 'Điều khoản',
    effective: '1/12/2026',
  },
  {
    slug: 'chinh-sach-bao-mat',
    title: 'Chính sách bảo mật thông tin',
    desc: 'Cách 8ThreadTech thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân theo quy định pháp luật Việt Nam.',
    tag: 'Bảo mật',
    effective: '1/12/2026',
  },
  {
    slug: 'chinh-sach-doi-tra-va-hoan-tien',
    title: 'Chính sách đổi trả và hoàn tiền',
    desc: 'Điều kiện, thời hạn đổi trả sản phẩm và quy trình hoàn tiền cho khách hàng sau khi nhận hàng.',
    tag: 'Đổi trả',
    effective: '1/12/2026',
  },
  {
    slug: 'chinh-sach-giai-quyet-khieu-nai',
    title: 'Chính sách giải quyết khiếu nại',
    desc: 'Kênh tiếp nhận, quy trình và thời hạn giải quyết khiếu nại về sản phẩm, giao hàng, thanh toán và dịch vụ.',
    tag: 'Khiếu nại',
    effective: '1/12/2026',
  },
  {
    slug: 'chinh-sach-thanh-toan',
    title: 'Chính sách thanh toán',
    desc: 'Các phương thức thanh toán được chấp nhận, đồng tiền giao dịch, an toàn thanh toán và xử lý giao dịch lỗi.',
    tag: 'Thanh toán',
    effective: '1/12/2026',
  },
  {
    slug: 'chinh-sach-van-chuyen-va-kiem-hang',
    title: 'Chính sách vận chuyển và kiểm hàng',
    desc: 'Phạm vi giao hàng, thời gian, phí vận chuyển và quy định kiểm hàng khi nhận, xử lý hư hỏng và sai thiếu hàng.',
    tag: 'Vận chuyển',
    effective: '1/12/2026',
  },
  {
    slug: 'quy-dinh-bao-hanh',
    title: 'Quy định bảo hành',
    desc: 'Chính sách bảo hành chung, điều kiện bảo hành hợp lệ, các trường hợp từ chối và quy trình tiếp nhận bảo hành.',
    tag: 'Bảo hành',
    effective: '1/12/2026',
  },
];

export default function PoliciesPage() {
  return (
    <main className="policies-page">
      <Navbar />
      <div className="navbar-spacer" aria-hidden="true" />

      <div className="policies-inner">
        {/* Hero */}
        <div className="policies-hero">
          <p className="policies-eyebrow">HỆ THỐNG VĂN BẢN PHÁP LÝ</p>
          <h1 className="policies-heading">Chính sách &amp; Điều khoản</h1>
          <p className="policies-sub">
            8ThreadTech cam kết minh bạch trong mọi giao dịch. Dưới đây là toàn bộ
            các chính sách và điều khoản điều chỉnh hoạt động mua bán trên website.
          </p>
        </div>

        {/* Grid */}
        <div className="policies-grid">
          {POLICIES.map((p) => (
            <Link key={p.slug} to={`/chinh-sach/${p.slug}`} className="policy-card">
              <div className="policy-card-top">
                <span className="policy-tag">{p.tag}</span>
                <span className="policy-date">Hiệu lực: {p.effective}</span>
              </div>
              <h2 className="policy-card-title">{p.title}</h2>
              <p className="policy-card-desc">{p.desc}</p>
              <span className="policy-card-cta">Xem chi tiết ↗</span>
            </Link>
          ))}
        </div>

        {/* Contact */}
        <div className="policies-contact">
          <span>Thắc mắc về chính sách?</span>
          <a href="mailto:8threadtech.dev@gmail.com">8threadtech.dev@gmail.com</a>
          <span className="policies-contact-sep">·</span>
          <a href="tel:0999999999">0999 999 999</a>
        </div>
      </div>
    </main>
  );
}
