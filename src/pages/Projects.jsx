import { Edit, Eye, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatApiError } from "../api/client";
import { projectApi } from "../api/projects";
import { employeeApi } from "../api/employees";
import Field from "../components/Field";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { TASK_STATUSES } from "../constants/options";
import { dateVNToInput, inputToDateVN } from "../utils/date";
import { validateProject } from "../utils/validators";

const emptyProject = {
  pmEmployeeId: "",
  projectCode: "",
  projectName: "",
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  description: "",
  startDate: "",
  deadline: "",
  status: "Đang làm",
  budget: 0,
  contractUrl: "",
  proposalUrl: "",
  note: ""
};

export default function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [filters, setFilters] = useState({ search: "", status: "" });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setProjects(await projectApi.list(filters));
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filters.search, filters.status]);

  const remove = async (project) => {
    if (!confirm(`Xóa dự án ${project.projectName}? Task liên quan cũng sẽ bị xóa.`)) return;
    try {
      await projectApi.remove(project._id);
      load();
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  return (
    <div className="page-stack">
      <div className="toolbar">
        <input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Tìm mã, tên dự án, khách hàng" />
        <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
          <option value="">Tất cả trạng thái</option>
          {TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}
        </select>
        <button className="primary" onClick={() => setEditing(emptyProject)}><Plus size={18} /> Thêm dự án</button>
      </div>

      {error && <p className="state error">{error}</p>}
      {loading ? <p className="state">Đang tải dự án...</p> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã</th>
                <th>Dự án</th>
                <th>Khách hàng</th>
                <th>Deadline</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project._id}>
                  <td>{project.projectCode}</td>
                  <td><strong>{project.projectName}</strong></td>
                  <td>{project.customerName}</td>
                  <td>{project.deadline || "-"}</td>
                  <td><StatusBadge status={project.status} /></td>
                  <td className="actions">
                    <Link className="icon-button" to={`/projects/${project._id}`} aria-label="Xem"><Eye size={16} /></Link>
                    <button className="icon-button" onClick={() => setEditing(project)} aria-label="Sửa"><Edit size={16} /></button>
                    <button className="icon-button danger" onClick={() => remove(project)} aria-label="Xóa"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {projects.length === 0 && <p className="state">Chưa có dự án phù hợp.</p>}
        </div>
      )}

      {editing && (
        <ProjectForm
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={async (values) => {
            if (values._id) {
              await projectApi.update(values._id, values);
              setEditing(null);
              load();
            } else {
              const result = await projectApi.create(values);
              navigate(`/projects/${result.project._id}`);
            }
          }}
        />
      )}
    </div>
  );
}

function ProjectForm({ initial, onClose, onSubmit }) {
  const [values, setValues] = useState(initial);
  const [employees, setEmployees] = useState([]);
  const [formError, setFormError] = useState("");
  const change = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    employeeApi.list().then(setEmployees).catch(console.error);
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!values._id && !values.pmEmployeeId) {
      setFormError("Vui lòng chọn PM cho dự án");
      return;
    }

    const errors = validateProject(values);
    if (errors.length) {
      setFormError(errors.join(". "));
      return;
    }

    try {
      await onSubmit(values);
    } catch (err) {
      setFormError(formatApiError(err));
    }
  };

  return (
    <Modal title={values._id ? "Sửa dự án" : "Thêm dự án"} onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        {formError && <p className="state error full">{formError}</p>}
        <Field label="Mã dự án"><input placeholder="VD: PRJ001" value={values.projectCode} onChange={(event) => change("projectCode", event.target.value.toUpperCase())} /></Field>
        {!values._id && (
          <Field label="PM Dự án">
            <select value={values.pmEmployeeId} onChange={(event) => change("pmEmployeeId", event.target.value)}>
              <option value="">Chọn PM cho dự án</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} · {emp.job || emp.dept}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Tên dự án"><input placeholder="VD: Website bán hàng" value={values.projectName} onChange={(event) => change("projectName", event.target.value)} /></Field>
        <Field label="Khách hàng"><input placeholder="VD: Nguyễn Văn A" value={values.customerName} onChange={(event) => change("customerName", event.target.value)} /></Field>
        <Field label="Số điện thoại"><input placeholder="VD: 0342827606" value={values.customerPhone} onChange={(event) => change("customerPhone", event.target.value)} /></Field>
        <Field label="Email"><input placeholder="VD: customer@gmail.com" value={values.customerEmail} onChange={(event) => change("customerEmail", event.target.value)} /></Field>
        <Field label="Ngày bắt đầu"><input type="date" value={dateVNToInput(values.startDate)} max={dateVNToInput(values.deadline)} onChange={(event) => change("startDate", inputToDateVN(event.target.value))} /></Field>
        <Field label="Deadline"><input type="date" value={dateVNToInput(values.deadline)} min={dateVNToInput(values.startDate)} onChange={(event) => change("deadline", inputToDateVN(event.target.value))} /></Field>
        <Field label="Trạng thái"><select value={values.status} onChange={(event) => change("status", event.target.value)}>{TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></Field>
        <Field label="Ngân sách"><input type="number" placeholder="VD: 10000000" value={values.budget === 0 ? "" : values.budget} onChange={(event) => change("budget", Number(event.target.value))} /></Field>
        <Field label="Hợp đồng"><input placeholder="VD: https://drive.google.com/..." value={values.contractUrl} onChange={(event) => change("contractUrl", event.target.value)} /></Field>
        <Field label="Proposal"><input placeholder="VD: https://drive.google.com/..." value={values.proposalUrl} onChange={(event) => change("proposalUrl", event.target.value)} /></Field>
        <Field label="Mô tả"><textarea placeholder="VD: Dự án thiết kế website bán hàng" value={values.description} onChange={(event) => change("description", event.target.value)} /></Field>
        <div className="form-actions">
          <button type="button" onClick={onClose}>Hủy</button>
          <button className="primary" type="submit">Lưu</button>
        </div>
      </form>
    </Modal>
  );
}
