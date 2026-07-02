import { Lock, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api/auth";
import { formatApiError } from "../api/client";
import { useRole } from "../context/RoleContext";
import dudiLogo from "../assets/dudi-logo.png";

const quickAccounts = [
  { label: "Nhân viên mẫu", icon: UserRound, mode: "employee", username: "2026061535", password: "1234" },
  { label: "PM mẫu", icon: ShieldCheck, mode: "employee", username: "2026061034", password: "1234" },
  { label: "Admin mẫu", icon: Lock, mode: "admin", username: "2025081632", password: "456789" }
];

export default function Login() {
  const navigate = useNavigate();
  const { login } = useRole();
  const [mode, setMode] = useState("employee");
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fillQuickAccount = (account) => {
    setMode(account.mode);
    setForm({ username: account.username, password: account.password });
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await authApi.login(form);
      const user = result.user;
      login({ role: user.role, employeeId: user.employeeId || "", token: result.token || "" });
      navigate(user.role === "employee" ? "/my-tasks" : "/", { replace: true });
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-panel">
        <div className="login-brand">
          <img className="login-logo" src={dudiLogo} alt="DUDI software" />
          <div>
            <p className="eyebrow">DUDI software</p>
            <h1>Đăng nhập</h1>
          </div>
        </div>

        <div className="login-tabs">
          <button type="button" className={mode === "employee" ? "active" : ""} onClick={() => { setMode("employee"); setError(""); }}>
            <UserRound size={18} /> Nhân viên
          </button>
          <button type="button" className={mode === "admin" ? "active" : ""} onClick={() => { setMode("admin"); setError(""); }}>
            <Lock size={18} /> Admin
          </button>
        </div>

        <div className="quick-login">
          {quickAccounts.map((account) => {
            const Icon = account.icon;
            return (
              <button key={account.label} type="button" onClick={() => fillQuickAccount(account)}>
                <Icon size={16} /> {account.label}
              </button>
            );
          })}
        </div>

        {error && <p className="state error">{error}</p>}

        <form className="login-form" onSubmit={submit}>
          <label>
            <span>{mode === "employee" ? "Tên đăng nhập / mã nhân viên" : "Tên đăng nhập admin"}</span>
            <input placeholder={mode === "employee" ? "VD: 2026061535" : "VD: 2025081632"} value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
          </label>
          <label>
            <span>Mật khẩu</span>
            <input type="password" placeholder={mode === "employee" ? "VD: 1234" : "VD: 456789"} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </label>
          <button className="primary" type="submit" disabled={loading}>
            {loading ? "Đang đăng nhập..." : mode === "employee" ? "Vào tài khoản nhân viên" : "Vào trang quản trị"}
          </button>
        </form>
      </section>
    </main>
  );
}
