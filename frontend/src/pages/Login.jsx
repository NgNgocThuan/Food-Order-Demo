import { useState } from 'react';
import api from '../services/api';

export default function Login({ setUser }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await api.post('/auth/login', { email, password });
      setUser(res.data.user);
    } catch (error) {
      alert(error?.response?.data?.message || 'Sai tài khoản hoặc mật khẩu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        <div className="login-side">
          <div className="login-side__badge">Food Order Demo 2.0</div>
          <h1>Food delivery UI nâng cấp kiểu app thật</h1>
          <p>
            Bản nâng cấp có giao diện khách hàng đẹp hơn, dashboard nhà hàng, dashboard tài xế,
            ảnh món, rating, voucher, ETA giả lập và lịch sử sự kiện cho từng đơn hàng.
          </p>
          <div className="demo-list">
            <div><strong>Khách hàng</strong><span>customer@test.com / 123456</span></div>
            <div><strong>Nhà hàng</strong><span>owner@test.com / 123456</span></div>
            <div><strong>Tài xế</strong><span>driver@test.com / 123456</span></div>
          </div>
        </div>

        <form className="login-card" onSubmit={handleLogin}>
          <h2>Đăng nhập</h2>
          <p className="muted">Đăng nhập theo đúng vai trò để trải nghiệm từng dashboard.</p>
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Nhập email" />
          <label>Mật khẩu</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Nhập mật khẩu" />
          <button type="submit" disabled={loading}>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</button>
        </form>
      </div>
    </div>
  );
}
