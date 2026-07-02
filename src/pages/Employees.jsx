import { Edit, Plus, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { formatApiError } from "../api/client";
import { employeeApi } from "../api/employees";
import Field from "../components/Field";
import Modal from "../components/Modal";
import { dateVNToInput, inputToDateVN } from "../utils/date";
import { validateEmployee } from "../utils/validators";

const emptyEmployee = {
  id: "",
  name: "",
  email: "",
  phone: "",
  cccd: "",
  cccdIssueDate: "",
  dob: "",
  start: "",
  resignDate: "",
  dept: "",
  job: "",
  status: "Đang làm việc",
  avatarUrl: "",
  note: ""
};

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [filters, setFilters] = useState({ search: "", dept: "", job: "", status: "" });
  const [editing, setEditing] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importErrors, setImportErrors] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const employeeList = await employeeApi.list(filters);
      setEmployees(Array.isArray(employeeList) ? employeeList : []);
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  useEffect(() => {
    load();
  }, [filters.search, filters.dept, filters.job, filters.status]);

  const remove = async (employee) => {
    if (!confirm(`Xóa nhân viên ${employee.name}?`)) return;
    try {
      await employeeApi.remove(employee.id);
      load();
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  return (
    <div className="page-stack">
      <div className="toolbar">
        <input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Tìm tên, email, SĐT, job..." />
        <input value={filters.dept} onChange={(event) => setFilters({ ...filters, dept: event.target.value })} placeholder="Phòng ban" />
        <input value={filters.job} onChange={(event) => setFilters({ ...filters, job: event.target.value })} placeholder="Job" />
        <input value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} placeholder="Trạng thái" />
        <button onClick={() => { setImportErrors([]); setError(""); setImporting(true); }}><Upload size={18} /> Import</button>
        <button className="primary" onClick={() => setEditing(emptyEmployee)}><Plus size={18} /> Nhân viên</button>
      </div>

      {message && <p className={`state ${importErrors.length ? "warning" : "success"}`}>{message}</p>}
      {importErrors.length > 0 && (
        <div className="state warning">
          <strong>Chi tiết lỗi import</strong>
          <ul className="error-list">
            {importErrors.map((item) => (
              <li key={`${item.index}-${item.id || "no-id"}`}>
                Dòng {item.index + 1}{item.id ? ` - ${item.id}` : ""}: {item.errors.join(", ")}
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <p className="state error">{error}</p>}

      <div className="employee-grid">
        {employees.map((employee) => (
          <article className="employee-card" key={employee.id}>
            <div className="employee-card-actions">
              <button className="icon-button" onClick={() => setEditing(employee)} aria-label="Sửa" title="Sửa"><Edit size={16} /></button>
              <button className="icon-button danger" onClick={() => remove(employee)} aria-label="Xóa" title="Xóa"><Trash2 size={16} /></button>
            </div>
            <div className="employee-card-main">
              <img src={employee.avatarUrl} alt={employee.name} />
              <div className="employee-card-info">
                <strong>{employee.name}</strong>
                <span>{employee.id}</span>
                <small>{employee.email || employee.phone || "Chưa có liên hệ"}</small>
              </div>
            </div>
            <div className="employee-card-meta">
              <span>{employee.job || "Chưa có job"}</span>
              <span>{employee.dept || "Chưa có phòng ban"}</span>
              <span>{employee.status || "Chưa có trạng thái"}</span>
            </div>
          </article>
        ))}
      </div>
      {employees.length === 0 && <p className="state">Chưa có nhân viên phù hợp.</p>}

      {editing && (
        <EmployeeForm
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={async (values) => {
            if (employees.some((item) => item.id === values.id)) await employeeApi.update(values.id, values);
            else await employeeApi.create(values);
            setEditing(null);
            load();
          }}
        />
      )}

      {importing && (
        <ImportModal
          onClose={() => setImporting(false)}
          onImport={async (payload) => {
            try {
              const result = await employeeApi.importJson(payload);
              setMessage(`Import xong: thêm ${result.created}, cập nhật ${result.updated}, lỗi ${result.errors.length}`);
              setImportErrors(result.errors || []);
              setImporting(false);
              load();
            } catch (err) {
              setError(formatApiError(err));
            }
          }}
        />
      )}
    </div>
  );
}

function EmployeeForm({ initial, onClose, onSubmit }) {
  const [values, setValues] = useState(initial);
  const [formError, setFormError] = useState("");
  const change = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");

    const errors = validateEmployee(values);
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
    <Modal title={values.createdAt ? "Sửa nhân viên" : "Thêm nhân viên"} onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        {formError && <p className="state error full">{formError}</p>}
        <Field label="Mã nhân viên"><input placeholder="VD: 2026061535" value={values.id} onChange={(event) => change("id", event.target.value)} /></Field>
        <Field label="Họ tên"><input placeholder="VD: Phạm Quang Hiền" value={values.name} onChange={(event) => change("name", event.target.value)} /></Field>
        <Field label="Email"><input placeholder="VD: nhanvien@gmail.com" value={values.email} onChange={(event) => change("email", event.target.value)} /></Field>
        <Field label="Số điện thoại"><input placeholder="VD: 0342827606" value={values.phone} onChange={(event) => change("phone", event.target.value)} /></Field>
        <Field label="CCCD"><input placeholder="VD: 213423456" value={values.cccd} onChange={(event) => change("cccd", event.target.value)} /></Field>
        <Field label="Ngày cấp CCCD"><input type="date" value={dateVNToInput(values.cccdIssueDate)} onChange={(event) => change("cccdIssueDate", inputToDateVN(event.target.value))} /></Field>
        <Field label="Ngày sinh"><input type="date" value={dateVNToInput(values.dob)} onChange={(event) => change("dob", inputToDateVN(event.target.value))} /></Field>
        <Field label="Ngày bắt đầu"><input type="date" value={dateVNToInput(values.start)} onChange={(event) => change("start", inputToDateVN(event.target.value))} /></Field>
        <Field label="Ngày nghỉ"><input type="date" value={dateVNToInput(values.resignDate)} onChange={(event) => change("resignDate", inputToDateVN(event.target.value))} /></Field>
        <Field label="Phòng ban"><input placeholder="VD: Kinh doanh - Marketing" value={values.dept} onChange={(event) => change("dept", event.target.value)} /></Field>
        <Field label="Job"><input placeholder="VD: Sale, FE, BE, QA" value={values.job} onChange={(event) => change("job", event.target.value)} /></Field>
        <Field label="Trạng thái"><input placeholder="VD: Đang làm việc" value={values.status} onChange={(event) => change("status", event.target.value)} /></Field>
        <Field label="Avatar"><input placeholder="VD: https://res.cloudinary.com/..." value={values.avatarUrl} onChange={(event) => change("avatarUrl", event.target.value)} /></Field>
        <Field label="Ghi chú"><textarea placeholder="VD: Ghi chú về nhân viên" value={values.note} onChange={(event) => change("note", event.target.value)} /></Field>
        <div className="form-actions">
          <button type="button" onClick={onClose}>Hủy</button>
          <button className="primary" type="submit">Lưu</button>
        </div>
      </form>
    </Modal>
  );
}

function ImportModal({ onClose, onImport }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  return (
    <Modal title="Import JSON nhân viên" onClose={onClose}>
      <form className="import-form" onSubmit={(event) => {
        event.preventDefault();
        setError("");
        try {
          Promise.resolve(onImport(JSON.parse(text))).catch((err) => {
            setError(formatApiError(err));
          });
        } catch {
          setError("JSON không hợp lệ");
        }
      }}>
        {error && <p className="state error">{error}</p>}
        <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder='VD: {"id":"2026061535","name":"Nguyễn Văn A","phone":"0342827606","job":"FE"}' />
        <div className="form-actions">
          <button type="button" onClick={onClose}>Hủy</button>
          <button className="primary" type="submit">Import</button>
        </div>
      </form>
    </Modal>
  );
}
