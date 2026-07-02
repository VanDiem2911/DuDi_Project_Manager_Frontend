import { createContext, useContext, useMemo, useState } from "react";

const RoleContext = createContext(null);

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState(() => localStorage.getItem("pm_role") || "");
  const [employeeId, setEmployeeIdState] = useState(() => localStorage.getItem("pm_employee_id") || "");
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem("pm_logged_in") === "true");

  const login = ({ role: nextRole, employeeId: nextEmployeeId = "", token = "" }) => {
    setRoleState(nextRole);
    setEmployeeIdState(nextEmployeeId);
    setIsAuthenticated(true);
    localStorage.setItem("pm_role", nextRole);
    localStorage.setItem("pm_employee_id", nextEmployeeId);
    localStorage.setItem("pm_token", token);
    localStorage.setItem("pm_logged_in", "true");
  };

  const logout = () => {
    setRoleState("");
    setEmployeeIdState("");
    setIsAuthenticated(false);
    localStorage.removeItem("pm_role");
    localStorage.removeItem("pm_employee_id");
    localStorage.removeItem("pm_token");
    localStorage.removeItem("pm_logged_in");
  };

  const setEmployeeId = (value) => {
    setEmployeeIdState(value);
    localStorage.setItem("pm_employee_id", value);
  };

  const value = useMemo(
    () => ({ role, employeeId, isAuthenticated, login, logout, setEmployeeId }),
    [role, employeeId, isAuthenticated]
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const value = useContext(RoleContext);
  if (!value) throw new Error("useRole must be used inside RoleProvider");
  return value;
}
