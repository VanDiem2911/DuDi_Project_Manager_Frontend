import { ClipboardList, FolderKanban, LayoutDashboard, LogOut, Search, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { employeeApi } from "../api/employees";
import { useRole } from "../context/RoleContext";
import dudiLogo from "../assets/dudi-logo.png";

const adminNav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/employees", label: "Employees", icon: Users }
];

const employeeNav = [
  { to: "/my-tasks", label: "Việc của tôi", icon: ClipboardList }
];

export default function Layout() {
  const navigate = useNavigate();
  const { role, employeeId, logout } = useRole();
  const [currentEmployee, setCurrentEmployee] = useState(null);
  const navItems = role === "admin" ? adminNav : employeeNav;

  useEffect(() => {
    if (role !== "employee" || !employeeId) {
      setCurrentEmployee(null);
      return;
    }

    employeeApi.get(employeeId).then(setCurrentEmployee).catch(() => setCurrentEmployee(null));
  }, [role, employeeId]);

  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-logo" src={dudiLogo} alt="DUDI software" />
          <span>DUDI software</span>
        </div>
        <nav>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className="nav-link">
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">{role === "admin" ? "Admin workspace" : "Employee workspace"}</p>
            <h1>{role === "admin" ? "Quản lý dự án" : "Việc được giao"}</h1>
          </div>
          <div className="topbar-tools">
            <div className="global-search">
              <Search size={18} />
              <input placeholder="Tìm dự án, task, nhân viên..." />
            </div>
            <div className="current-user">
              {role === "employee" && currentEmployee?.avatarUrl && <img src={currentEmployee.avatarUrl} alt={currentEmployee.name} />}
              <span>{role === "admin" ? "Admin" : currentEmployee?.name || employeeId}</span>
            </div>
            <button className="icon-button" onClick={signOut} aria-label="Đăng xuất" title="Đăng xuất">
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <main>
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} className="bottom-link">
              <Icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
