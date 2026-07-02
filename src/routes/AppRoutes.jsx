import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "../components/Layout";
import { useRole } from "../context/RoleContext";
import Dashboard from "../pages/Dashboard";
import Employees from "../pages/Employees";
import Login from "../pages/Login";
import MyTasks from "../pages/MyTasks";
import ProjectDetail from "../pages/ProjectDetail";
import Projects from "../pages/Projects";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/" element={<AdminOnly><Dashboard /></AdminOnly>} />
        <Route path="/projects" element={<AdminOnly><Projects /></AdminOnly>} />
        <Route path="/projects/:id" element={<ProjectDetail />} />
        <Route path="/employees" element={<AdminOnly><Employees /></AdminOnly>} />
        <Route path="/my-tasks" element={<EmployeeOnly><MyTasks /></EmployeeOnly>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function AdminOnly({ children }) {
  const { role } = useRole();
  return role === "admin" ? children : <Navigate to="/my-tasks" replace />;
}

function EmployeeOnly({ children }) {
  const { role } = useRole();
  return role === "employee" ? children : <Navigate to="/" replace />;
}

function RequireAuth({ children }) {
  const { isAuthenticated } = useRole();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { isAuthenticated, role } = useRole();
  if (!isAuthenticated) return children;
  return <Navigate to={role === "employee" ? "/my-tasks" : "/"} replace />;
}
