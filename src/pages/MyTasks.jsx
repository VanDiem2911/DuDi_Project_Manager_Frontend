import { ClipboardList, Edit, RefreshCw, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatApiError } from "../api/client";
import { employeeApi } from "../api/employees";
import { projectApi } from "../api/projects";
import { taskApi } from "../api/tasks";
import Field from "../components/Field";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { TASK_STATUSES } from "../constants/options";
import { useRole } from "../context/RoleContext";
import { dateVNToInput, inputToDateVN, isOverdue } from "../utils/date";
import { validateProject } from "../utils/validators";

export default function MyTasks() {
  const { employeeId } = useRole();
  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [editingProject, setEditingProject] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedEmployee = useMemo(() => employees.find((employee) => employee.id === employeeId), [employees, employeeId]);
  const projectMap = useMemo(() => new Map(projects.map((project) => [project._id, project])), [projects]);
  const pmProjects = useMemo(() => {
    if (!employeeId) return [];

    return projects.filter((project) =>
      (project.members || []).some((member) =>
        member.employeeId === employeeId &&
        (member.roles?.length ? member.roles : [member.roleInProject].filter(Boolean)).includes("PM (Project Manager)")
      )
    );
  }, [projects, employeeId]);

  const loadEmployees = async () => {
    try {
      setEmployees(await employeeApi.list());
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  const loadTasks = async () => {
    if (!employeeId) {
      setTasks([]);
      setProjects([]);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [taskList, projectList] = await Promise.all([
        taskApi.list({ assigneeId: employeeId, status }),
        projectApi.list()
      ]);
      setTasks(taskList);
      setProjects(projectList);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    loadTasks();
  }, [employeeId, status]);

  const updateStatus = async (task, nextStatus) => {
    try {
      await taskApi.updateStatus(task._id, nextStatus);
      loadTasks();
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  return (
    <div className="page-stack">
      <section className="employee-hero">
        <div className="employee-hero-main">
          <div className="hero-icon"><ClipboardList size={24} /></div>
          <div>
            <p className="eyebrow">Employee</p>
            <h2>{selectedEmployee ? selectedEmployee.name : "Chọn nhân viên để xem việc được giao"}</h2>
            <p>{selectedEmployee ? `${selectedEmployee.job || "Chưa có job"} · ${selectedEmployee.dept || "Chưa có phòng ban"}` : "Nhân viên chỉ xem task được gán cho mình và cập nhật trạng thái."}</p>
          </div>
        </div>
        {selectedEmployee?.avatarUrl && <img className="hero-avatar" src={selectedEmployee.avatarUrl} alt={selectedEmployee.name} />}
      </section>

      <div className="toolbar">
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {TASK_STATUSES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <button onClick={loadTasks}><RefreshCw size={18} /> Tải lại</button>
      </div>

      {error && <p className="state error">{error}</p>}
      {!employeeId && <p className="state">Đăng nhập tài khoản nhân viên để xem danh sách task được giao.</p>}
      {loading && <p className="state">Đang tải task...</p>}

      {employeeId && !loading && pmProjects.length > 0 && (
        <section className="panel">
          <div className="section-head">
            <h2>Dự án phụ trách PM</h2>
            <strong>{pmProjects.length} dự án</strong>
          </div>
          <div className="pm-project-grid">
            {pmProjects.map((project) => (
              <article className="pm-project-card" key={project._id}>
                <div className="task-card-head">
                  <strong>{project.projectName}</strong>
                  <StatusBadge status={project.status} />
                  <button className="icon-button" type="button" onClick={() => setEditingProject(project)} aria-label="Sửa dự án" title="Sửa dự án">
                    <Edit size={16} />
                  </button>
                  <Link
                    className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-red-600 hover:text-red-600 shadow-sm"
                    to={`/projects/${project._id}`}
                  >
                    Quản lý dự án <ArrowRight size={14} />
                  </Link>
                </div>
                <div className="project-info-grid">
                  <span>Mã: {project.projectCode}</span>
                  <span>Khách hàng: {project.customerName || "-"}</span>
                  <span>SĐT: {project.customerPhone || "-"}</span>
                  <span>Email: {project.customerEmail || "-"}</span>
                  <span>Bắt đầu: {project.startDate || "-"}</span>
                  <span>Deadline: {project.deadline || "-"}</span>
                  <span>Ngân sách: {Number(project.budget || 0).toLocaleString("vi-VN")}đ</span>
                  <span>Thành viên: {(project.members || []).length}</span>
                </div>
                {project.description && <p>{project.description}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {employeeId && !loading && (
        <div className="panel">
          {tasks.length === 0 ? (
            <p className="state">Chưa có task nào được giao cho nhân viên này.</p>
          ) : (
            <div className="table-wrap">
              <table className="dense-table">
                <thead>
                  <tr>
                    <th style={{ width: "40px" }}>STT</th>
                    <th style={{ width: "120px" }}>Dự án</th>
                    <th style={{ width: "120px" }}>Nhóm</th>
                    <th style={{ width: "150px" }}>Tên công việc</th>
                    <th style={{ width: "120px" }}>Task chi tiết</th>
                    <th style={{ width: "150px" }}>Mô tả công việc</th>
                    <th style={{ width: "80px" }}>Loại</th>
                    <th style={{ width: "115px" }}>Deadline</th>
                    <th style={{ width: "80px" }}>Tài liệu</th>
                    <th style={{ width: "95px" }}>Trạng thái</th>
                    <th style={{ width: "140px" }}>Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task, index) => {
                    const project = projectMap.get(String(task.projectId));
                    return (
                      <tr key={task._id} className={`${isOverdue(task.deadline, task.status) ? "bg-orange-50/70" : "hover:bg-slate-50/50"} transition-colors`}>
                        <td className="text-center font-medium text-slate-500">{index + 1}</td>
                        <td className="font-semibold text-slate-800 whitespace-normal break-words" style={{ maxWidth: "120px" }}>{project?.projectName || "Dự án khác"}</td>
                        <td className="text-slate-600 whitespace-normal break-words" style={{ maxWidth: "120px" }}>{task.groupName || "-"}</td>
                        <td className="font-semibold text-slate-800 whitespace-normal break-words" style={{ maxWidth: "150px" }}>
                          <div>{task.taskName}</div>
                          {isOverdue(task.deadline, task.status) && (
                            <span className="text-xs text-orange-600 font-bold bg-orange-100/80 px-1.5 py-0.5 rounded mt-0.5 inline-block">
                              Quá hạn
                            </span>
                          )}
                        </td>
                        <td className="text-slate-600 whitespace-normal break-words" style={{ maxWidth: "120px" }} title={task.detail}>{task.detail || "-"}</td>
                        <td className="text-slate-600 whitespace-normal break-words" style={{ maxWidth: "150px" }} title={task.description}>{task.description || "-"}</td>
                        <td>
                          <span className="badge status-gray text-xs font-medium px-2 py-0.5">{task.taskType}</span>
                        </td>
                        <td className="text-slate-600 whitespace-nowrap" style={{ fontSize: "12px" }}>
                          {task.deadline || "-"}
                        </td>
                        <td>
                          {task.documentLink ? (
                            <a
                              href={task.documentLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-red-600 hover:underline inline-flex items-center gap-1 text-xs font-medium"
                            >
                              Link
                            </a>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td>
                          <select
                            value={task.status}
                            onChange={(event) => updateStatus(task, event.target.value)}
                            className="w-full rounded border border-slate-200 bg-white outline-none focus:border-red-500 focus:ring-1 focus:ring-red-100"
                            style={{ width: "95px" }}
                          >
                            {TASK_STATUSES.map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="text"
                            defaultValue={task.note || ""}
                            placeholder="Ghi chú..."
                            onBlur={async (event) => {
                              const newNote = event.target.value;
                              if (newNote !== (task.note || "")) {
                                try {
                                  await taskApi.update(task._id, { note: newNote });
                                  loadTasks();
                                } catch (err) {
                                  setError(formatApiError(err));
                                }
                              }
                            }}
                            onKeyDown={async (event) => {
                              if (event.key === "Enter") {
                                event.target.blur();
                              }
                            }}
                            className="w-full rounded border border-slate-200 bg-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-100 px-2 py-1"
                            style={{ width: "130px", fontSize: "12px", height: "28px" }}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {editingProject && (
        <ProjectEditModal
          project={editingProject}
          onClose={() => setEditingProject(null)}
          onSaved={() => {
            setEditingProject(null);
            loadTasks();
          }}
        />
      )}
    </div>
  );
}

function ProjectEditModal({ project, onClose, onSaved }) {
  const [values, setValues] = useState(project);
  const [error, setError] = useState("");
  const change = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const errors = validateProject(values);
    if (errors.length) {
      setError(errors.join(". "));
      return;
    }

    try {
      await projectApi.update(project._id, values);
      onSaved();
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  return (
    <Modal title="PM sửa thông tin dự án" onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        {error && <p className="state error full">{error}</p>}
        <Field label="Mã dự án"><input placeholder="VD: PRJ001" value={values.projectCode || ""} onChange={(event) => change("projectCode", event.target.value.toUpperCase())} /></Field>
        <Field label="Tên dự án"><input placeholder="VD: Website bán hàng" value={values.projectName || ""} onChange={(event) => change("projectName", event.target.value)} /></Field>
        <Field label="Khách hàng"><input placeholder="VD: Nguyễn Văn A" value={values.customerName || ""} onChange={(event) => change("customerName", event.target.value)} /></Field>
        <Field label="Số điện thoại"><input placeholder="VD: 0342827606" value={values.customerPhone || ""} onChange={(event) => change("customerPhone", event.target.value)} /></Field>
        <Field label="Email"><input placeholder="VD: customer@gmail.com" value={values.customerEmail || ""} onChange={(event) => change("customerEmail", event.target.value)} /></Field>
        <Field label="Ngày bắt đầu"><input type="date" value={dateVNToInput(values.startDate)} max={dateVNToInput(values.deadline)} onChange={(event) => change("startDate", inputToDateVN(event.target.value))} /></Field>
        <Field label="Deadline"><input type="date" value={dateVNToInput(values.deadline)} min={dateVNToInput(values.startDate)} onChange={(event) => change("deadline", inputToDateVN(event.target.value))} /></Field>
        <Field label="Trạng thái"><select value={values.status || "Đang làm"} onChange={(event) => change("status", event.target.value)}>{TASK_STATUSES.map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Ngân sách"><input type="number" placeholder="VD: 10000000" value={values.budget || 0} onChange={(event) => change("budget", Number(event.target.value))} /></Field>
        <Field label="Hợp đồng"><input placeholder="VD: https://drive.google.com/..." value={values.contractUrl || ""} onChange={(event) => change("contractUrl", event.target.value)} /></Field>
        <Field label="Proposal"><input placeholder="VD: https://drive.google.com/..." value={values.proposalUrl || ""} onChange={(event) => change("proposalUrl", event.target.value)} /></Field>
        <Field label="Mô tả"><textarea placeholder="VD: Dự án thiết kế website bán hàng" value={values.description || ""} onChange={(event) => change("description", event.target.value)} /></Field>
        <div className="form-actions">
          <button type="button" onClick={onClose}>Hủy</button>
          <button className="primary" type="submit">Lưu</button>
        </div>
      </form>
    </Modal>
  );
}
