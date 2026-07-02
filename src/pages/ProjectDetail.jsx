import { ChevronDown, ChevronRight, Edit, Plus, Trash2, Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { formatApiError } from "../api/client";
import { employeeApi } from "../api/employees";
import { projectApi } from "../api/projects";
import { taskApi } from "../api/tasks";
import Field from "../components/Field";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { PROJECT_ROLES, TASK_STATUSES, TASK_TYPES } from "../constants/options";
import { useRole } from "../context/RoleContext";
import { dateVNToInput, inputToDateVN, isOverdue } from "../utils/date";
import { validateTask } from "../utils/validators";

const TASK_TYPE_KEYWORDS = [
  { types: ["Sale", "Sales", "Sales / BA", "BA/Sale", "Sale / PM"], keywords: ["sale", "sales", "kinh doanh", "marketing", "ba"] },
  { types: ["BA", "BA / PM", "PM / BA", "BA/TL"], keywords: ["ba", "pm", "business analyst"] },
  { types: ["PM", "PM/QA"], keywords: ["pm", "project manager"] },
  { types: ["FE"], keywords: ["fe", "frontend", "front-end"] },
  { types: ["BE"], keywords: ["be", "backend", "back-end"] },
  { types: ["FS"], keywords: ["fullstack", "fe", "be"] },
  { types: ["QA"], keywords: ["qa", "tester"] },
  { types: ["DES"], keywords: ["designer", "ui/ux"] },
  { types: ["DevOps"], keywords: ["devops"] },
  { types: ["Support"], keywords: ["support", "cskh"] },
  { types: ["Tech Lead", "TL"], keywords: ["tech lead", "tl"] },
  { types: ["Dev", "Dev / PM", "Dev / Tech Lead", "Dev / DevOps"], keywords: ["dev", "developer", "fe", "be", "fullstack"] }
];

function getTaskTypeKeywords(taskType = "") {
  const normalized = taskType.trim().toLowerCase();
  const match = TASK_TYPE_KEYWORDS.find((item) =>
    item.types.some((type) => type.toLowerCase() === normalized)
  );
  return match?.keywords || [normalized].filter(Boolean);
}

function filterEmployeesByTaskType(employees, taskType, projectMembers = []) {
  const keywords = getTaskTypeKeywords(taskType);
  const textIncludes = (value, keywords) => {
    const normalized = String(value || "").toLowerCase();
    return keywords.some((keyword) => normalized.includes(keyword));
  };
  return employees.filter((employee) => {
    const member = projectMembers.find((m) => m.employeeId === employee.id);
    if (member) {
      const memberRoles = member.roles?.length ? member.roles : [member.roleInProject].filter(Boolean);
      const hasMatchingProjectRole = memberRoles.some((role) => textIncludes(role, keywords));
      if (hasMatchingProjectRole) return true;
    }
    return (
      textIncludes(employee.job, keywords) ||
      textIncludes(employee.dept, keywords) ||
      textIncludes(employee.role, keywords)
    );
  });
}

function isPmRole(role) {
  return role === "PM (Project Manager)";
}

function normalizeProjectRole(role) {
  return role === "PM" || role === "PM (Project Manager)" ? "PM (Project Manager)" : role;
}

const exportToExcel = (project, tasks) => {
  const headers = [
    "STT",
    "Nhóm công việc",
    "Tên công việc",
    "Task chi tiết",
    "Mô tả công việc",
    "Loại công việc",
    "Người phụ trách",
    "Deadline",
    "Tài liệu / Link",
    "Trạng thái",
    "Ghi chú"
  ];

  const rows = tasks.map((task, index) => [
    index + 1,
    task.groupName || "",
    task.taskName || "",
    task.detail || "",
    task.description || "",
    task.taskType || "",
    task.assigneeName || "",
    task.deadline || "",
    task.documentLink || "",
    task.status || "",
    task.note || ""
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map(row => row.map(val => `"${String(val || "").replace(/"/g, '""')}"`).join(","))
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  const safeProjectName = (project.projectName || "DuAn").replace(/[^a-zA-Z0-9\u00C0-\u1EF9]/g, "_");
  link.setAttribute("download", `Tasks_${safeProjectName}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const emptyTask = (projectId) => ({
  projectId,
  groupIndex: 99,
  groupName: "Khác",
  taskName: "",
  detail: "",
  description: "",
  taskType: "BA",
  assigneeId: "",
  assigneeName: "",
  deadline: "",
  documentLink: "",
  status: "Chưa làm",
  note: ""
});

export default function ProjectDetail() {
  const { id } = useParams();
  const { role, employeeId } = useRole();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [openGroups, setOpenGroups] = useState({});
  const [editingTask, setEditingTask] = useState(null);
  const [memberModal, setMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const [projectData, taskData, employeeData] = await Promise.all([
        projectApi.get(id),
        projectApi.tasks(id),
        employeeApi.list()
      ]);
      setProject(projectData);
      setTasks(taskData);
      setEmployees(employeeData);
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const grouped = useMemo(() => {
    return tasks.reduce((groups, task) => {
      const key = `${task.groupIndex}-${task.groupName}`;
      groups[key] ||= { groupIndex: task.groupIndex, groupName: task.groupName, tasks: [] };
      groups[key].tasks.push(task);
      return groups;
    }, {});
  }, [tasks]);

  const done = tasks.filter((task) => task.status === "Hoàn thành").length;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  if (error) return <p className="state error">{error}</p>;
  if (!project) return <p className="state">Đang tải chi tiết dự án...</p>;

  const canManageProject = role === "admin" || (project.members || []).some((member) => {
    const roles = member.roles?.length ? member.roles : [member.roleInProject].filter(Boolean);
    return member.employeeId === employeeId && roles.some(isPmRole);
  });

  const visibleMembers = (project.members || []).filter((member) => {
    const roles = member.roles?.length ? member.roles : [member.roleInProject].filter(Boolean);
    return !(role === "employee" && member.employeeId === employeeId && roles.some(isPmRole));
  });

  if (!canManageProject) {
    return <p className="state error">Bạn không có quyền quản lý dự án này.</p>;
  }

  const updateStatus = async (task, status) => {
    try {
      await taskApi.updateStatus(task._id, status);
      load();
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  return (
    <div className="page-stack">
      <section className="detail-hero">
        <div>
          <p className="eyebrow">{project.projectCode}</p>
          <h2>{project.projectName}</h2>
          <p>{project.customerName || "Chưa có khách hàng"} · Deadline {project.deadline || "-"}</p>
        </div>
        <StatusBadge status={project.status} />
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>Tiến độ dự án</h2>
          <strong>{done}/{tasks.length} task</strong>
        </div>
        <div className="progress"><span style={{ width: `${progress}%` }} /></div>
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>Thành viên</h2>
          <button className="primary" onClick={() => setMemberModal(true)}><Plus size={18} /> Thêm</button>
        </div>
        <div className="member-grid">
          {visibleMembers.map((member) => {
            const roles = member.roles?.length ? member.roles : [member.roleInProject].filter(Boolean);
            const canChangeMemberRole = role === "admin" || member.employeeId !== employeeId;
            return (
              <article className="member" key={member.employeeId}>
                <img src={member.avatarUrl} alt={member.name} />
                <div>
                  <strong>{member.name}</strong>
                  <span>{roles.join(", ")}</span>
                </div>
                <div className="actions">
                  <button className="icon-button" disabled={!canChangeMemberRole} onClick={() => setEditingMember(member)} aria-label="Sửa quyền" title="Sửa quyền">
                    <Edit size={16} />
                  </button>
                  <button
                    className="icon-button danger"
                    disabled={!canChangeMemberRole}
                    onClick={async () => {
                      if (!confirm(`Xóa thành viên ${member.name} khỏi dự án?`)) return;
                      try {
                        await projectApi.removeMember(id, member.employeeId, "", { actorRole: role, actorEmployeeId: employeeId });
                        load();
                      } catch (err) {
                        alert(formatApiError(err));
                      }
                    }}
                    aria-label="Xóa"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <h2>Task theo nhóm</h2>
          <div style={{ display: "flex", gap: "8px" }}>
            <button className="flex items-center gap-1.5" onClick={() => exportToExcel(project, tasks)}>
              <Download size={16} /> Xuất Excel
            </button>
            <button className="primary" onClick={() => setEditingTask(emptyTask(id))}><Plus size={18} /> Task</button>
          </div>
        </div>
        {Object.values(grouped).map((group) => {
          const key = `${group.groupIndex}-${group.groupName}`;
          const open = openGroups[key] ?? true;
          return (
            <div className="task-group" key={key}>
              <button className="group-title" onClick={() => setOpenGroups({ ...openGroups, [key]: !open })}>
                {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                <span>{group.groupIndex}. {group.groupName}</span>
                <small>{group.tasks.length} task</small>
              </button>
              {open && (
                <div className="table-wrap mt-2.5">
                  <table className="dense-table">
                    <thead>
                      <tr>
                        <th className="text-center" style={{ minWidth: "30px", width: "30px" }}>STT</th>
                        <th style={{ minWidth: "120px", maxWidth: "150px" }}>Tên công việc</th>
                        <th style={{ minWidth: "100px", maxWidth: "120px" }}>Task chi tiết</th>
                        <th style={{ minWidth: "120px", maxWidth: "150px" }}>Mô tả công việc</th>
                        <th style={{ minWidth: "70px", width: "70px" }}>Loại công việc</th>
                        <th style={{ minWidth: "125px", width: "125px" }}>Người phụ trách</th>
                        <th style={{ minWidth: "120px", width: "120px" }}>Deadline</th>
                        <th style={{ minWidth: "80px", width: "80px" }}>Tài liệu / Link</th>
                        <th style={{ minWidth: "100px", width: "100px" }}>Trạng thái</th>
                        <th style={{ minWidth: "100px", maxWidth: "130px" }}>Ghi chú</th>
                        <th style={{ minWidth: "40px", width: "40px" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.tasks.map((task, index) => (
                        <tr key={task._id} className={`${isOverdue(task.deadline, task.status) ? "bg-orange-50/70" : "hover:bg-slate-50/50"} transition-colors`}>
                          <td className="text-center font-medium text-slate-500">{index + 1}</td>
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
                          <td>
                            <select
                              value={task.assigneeId || ""}
                              onChange={async (event) => {
                                const selectedId = event.target.value;
                                const selectedEmployee = employees.find((emp) => emp.id === selectedId);
                                await taskApi.update(task._id, {
                                  assigneeId: selectedId,
                                  assigneeName: selectedEmployee ? selectedEmployee.name : ""
                                });
                                load();
                              }}
                              className="w-full rounded border border-slate-200 bg-white outline-none focus:border-red-500 focus:ring-1 focus:ring-red-100"
                              style={{ width: "120px" }}
                            >
                              <option value="">Chưa gán</option>
                              {(() => {
                                const matched = filterEmployeesByTaskType(employees, task.taskType, project.members || []);
                                const currentAssignee = task.assigneeId && !matched.some((emp) => emp.id === task.assigneeId)
                                  ? employees.find((emp) => emp.id === task.assigneeId)
                                  : null;

                                if (matched.length === 0 && !currentAssignee) {
                                  return <option disabled value="">Chưa có nhân viên {task.taskType}</option>;
                                }

                                return (
                                  <>
                                    {currentAssignee && (
                                      <option value={currentAssignee.id}>
                                        {currentAssignee.name} (Hiện tại)
                                      </option>
                                    )}
                                    {matched.map((emp) => (
                                      <option key={emp.id} value={emp.id}>
                                        {emp.name}
                                      </option>
                                    ))}
                                  </>
                                );
                              })()}
                            </select>
                          </td>
                          <td>
                            <input
                              type="date"
                              value={dateVNToInput(task.deadline)}
                              min={dateVNToInput(project.startDate)}
                              max={dateVNToInput(project.deadline)}
                              onChange={async (event) => {
                                const newDeadline = event.target.value;
                                if (project.startDate) {
                                  const startVal = dateVNToInput(project.startDate);
                                  if (startVal && newDeadline < startVal) {
                                    alert(`Hạn chót của task không thể trước ngày bắt đầu dự án (${project.startDate})`);
                                    return;
                                  }
                                }
                                if (project.deadline) {
                                  const endVal = dateVNToInput(project.deadline);
                                  if (endVal && newDeadline > endVal) {
                                    alert(`Hạn chót của task không thể sau ngày kết thúc dự án (${project.deadline})`);
                                    return;
                                  }
                                }
                                await taskApi.update(task._id, { deadline: inputToDateVN(newDeadline) });
                                load();
                              }}
                              className="w-full rounded border border-slate-200 bg-white outline-none focus:border-red-500 focus:ring-1 focus:ring-red-100"
                              style={{ width: "115px" }}
                            />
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
                          <td className="text-slate-500 whitespace-normal break-words" style={{ maxWidth: "130px" }} title={task.note}>{task.note || "-"}</td>
                          <td className="actions">
                            <button
                              className="icon-button"
                              onClick={() => setEditingTask(task)}
                              title="Sửa"
                              style={{ height: "26px", width: "26px" }}
                            >
                              <Edit size={12} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {editingTask && (
        <TaskForm
          initial={editingTask}
          projectStartDate={project.startDate}
          projectDeadline={project.deadline}
          existingTasks={tasks}
          employees={employees}
          projectMembers={project.members || []}
          onClose={() => setEditingTask(null)}
          onSaved={() => { setEditingTask(null); load(); }}
        />
      )}
      {memberModal && <ProjectMemberForm projectId={id} employees={employees} projectMembers={project.members || []} actorRole={role} actorEmployeeId={employeeId} onClose={() => setMemberModal(false)} onSaved={() => { setMemberModal(false); load(); }} />}
      {editingMember && <ProjectMemberForm projectId={id} employees={employees} projectMembers={project.members || []} initial={editingMember} actorRole={role} actorEmployeeId={employeeId} onClose={() => setEditingMember(null)} onSaved={() => { setEditingMember(null); load(); }} />}
    </div>
  );
}

function TaskForm({ initial, projectStartDate, projectDeadline, existingTasks = [], onClose, onSaved, employees = [], projectMembers = [] }) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState("");
  const change = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  const existingGroups = useMemo(() => {
    const map = new Map();
    for (const t of existingTasks) {
      if (t.groupName) {
        map.set(t.groupName, t.groupIndex);
      }
    }
    return Array.from(map.entries()).map(([name, index]) => ({ name, index }));
  }, [existingTasks]);

  const assignees = useMemo(() => {
    const matched = filterEmployeesByTaskType(employees, values.taskType, projectMembers);
    return {
      employees: matched.length ? matched : employees,
      fallback: matched.length === 0,
      warning: matched.length === 0 ? "Không tìm thấy nhân viên đúng phòng ban, đang hiển thị toàn bộ nhân viên" : ""
    };
  }, [employees, values.taskType, projectMembers]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const errors = validateTask(values);
    if (projectStartDate) {
      const startVal = dateVNToInput(projectStartDate);
      const deadlineVal = dateVNToInput(values.deadline);
      if (startVal && deadlineVal && deadlineVal < startVal) {
        errors.push(`Hạn chót không thể trước ngày bắt đầu dự án (${projectStartDate})`);
      }
    }
    if (projectDeadline) {
      const endVal = dateVNToInput(projectDeadline);
      const deadlineVal = dateVNToInput(values.deadline);
      if (endVal && deadlineVal && deadlineVal > endVal) {
        errors.push(`Hạn chót không thể sau ngày kết thúc dự án (${projectDeadline})`);
      }
    }
    if (errors.length) return setError(errors.join(". "));

    try {
      if (values._id) await taskApi.update(values._id, values);
      else await taskApi.create(values);
      onSaved();
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  return (
    <Modal title={values._id ? "Sửa task" : "Thêm task"} onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        {error && <p className="state error full">{error}</p>}
        <Field label="Nhóm">
          <input
            list="group-names-list"
            placeholder="VD: Ghi nhận yêu cầu"
            value={values.groupName}
            onChange={(event) => {
              const val = event.target.value;
              change("groupName", val);
              const matchedGrp = existingGroups.find((g) => g.name === val);
              if (matchedGrp) {
                change("groupIndex", matchedGrp.index);
              }
            }}
          />
          <datalist id="group-names-list">
            {existingGroups.map((grp) => (
              <option key={grp.name} value={grp.name} />
            ))}
          </datalist>
        </Field>
        <Field label="Thứ tự nhóm"><input type="number" placeholder="VD: 2" value={values.groupIndex} onChange={(event) => change("groupIndex", Number(event.target.value))} /></Field>
        <Field label="Tên task"><input placeholder="VD: Soạn file Proposal" value={values.taskName} onChange={(event) => change("taskName", event.target.value)} /></Field>
        <Field label="Loại công việc"><select value={values.taskType} onChange={(event) => change("taskType", event.target.value)}>{TASK_TYPES.map((type) => <option key={type}>{type}</option>)}</select></Field>
        <Field label="Người phụ trách">
          <select value={values.assigneeId} onChange={(event) => {
            const employee = assignees.employees.find((item) => item.id === event.target.value);
            change("assigneeId", event.target.value);
            change("assigneeName", employee?.name || (event.target.value === values.assigneeId ? values.assigneeName : ""));
          }}>
            <option value="">Chưa gán</option>
            {values.assigneeId && values.assigneeName && (
              <option value={values.assigneeId}>{values.assigneeName} (Hiện tại)</option>
            )}
            {assignees.fallback ? (
              <option disabled value="">Chưa có nhân viên {values.taskType}</option>
            ) : (
              assignees.employees
                .filter((emp) => emp.id !== values.assigneeId)
                .map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name} · {employee.job}
                  </option>
                ))
            )}
          </select>
        </Field>
        {assignees.warning && <p className="warning full">{assignees.warning}</p>}
        <Field label="Deadline">
          <input
            type="date"
            value={dateVNToInput(values.deadline)}
            min={dateVNToInput(projectStartDate)}
            max={dateVNToInput(projectDeadline)}
            onChange={(event) => change("deadline", inputToDateVN(event.target.value))}
          />
        </Field>
        <Field label="Trạng thái"><select value={values.status} onChange={(event) => change("status", event.target.value)}>{TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></Field>
        <Field label="Tài liệu"><input placeholder="VD: https://drive.google.com/..." value={values.documentLink} onChange={(event) => change("documentLink", event.target.value)} /></Field>
        <Field label="Ghi chú"><textarea placeholder="VD: Cần khách xác nhận nội dung" value={values.note} onChange={(event) => change("note", event.target.value)} /></Field>
        <Field label="Mô tả"><textarea placeholder="VD: Mô tả chi tiết công việc cần thực hiện" value={values.description} onChange={(event) => change("description", event.target.value)} /></Field>
        <div className="form-actions">
          {values._id && <button className="danger-text" type="button" onClick={async () => { await taskApi.remove(values._id); onSaved(); }}>Xóa</button>}
          <button type="button" onClick={onClose}>Hủy</button>
          <button className="primary" type="submit">Lưu</button>
        </div>
      </form>
    </Modal>
  );
}


function ProjectMemberForm({ projectId, employees, projectMembers = [], initial, actorRole, actorEmployeeId, onClose, onSaved }) {
  const initialRoles = initial ? (initial.roles?.length ? initial.roles : [initial.roleInProject].filter(Boolean)).map(normalizeProjectRole) : [];
  const existingPm = projectMembers.find((member) => {
    const roles = member.roles?.length ? member.roles : [member.roleInProject].filter(Boolean);
    return member.employeeId !== initial?.employeeId && roles.some(isPmRole);
  });
  const [values, setValues] = useState({
    employeeId: initial?.employeeId || "",
    roles: initialRoles
  });
  const [error, setError] = useState("");

  const filteredEmployees = useMemo(() => {
    if (initial) return employees;
    const memberIds = new Set(projectMembers.map((m) => m.employeeId));
    return employees.filter((emp) => !memberIds.has(emp.id));
  }, [employees, projectMembers, initial]);

  const toggleRole = (role) => {
    setValues((current) => {
      const exists = current.roles.includes(role);
      const roles = exists ? current.roles.filter((item) => item !== role) : [...current.roles, role];
      return { ...current, roles };
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    try {
      const payload = { ...values, actorRole, actorEmployeeId };
      if (initial) await projectApi.updateMember(projectId, initial.employeeId, payload);
      else await projectApi.addMember(projectId, payload);
      onSaved();
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  return (
    <Modal title={initial ? "Sửa quyền thành viên" : "Thêm thành viên dự án"} onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        {error && <p className="state error full">{error}</p>}
        <Field label="Nhân viên">
          <select disabled={Boolean(initial)} value={values.employeeId} onChange={(event) => setValues({ ...values, employeeId: event.target.value })}>
            <option value="">Chọn nhân viên</option>
            {filteredEmployees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.job}</option>)}
          </select>
        </Field>
        <div className="field full">
          <span>Quyền / vai trò trong dự án</span>
          <div className="role-check-grid">
            {PROJECT_ROLES.map((role) => (
              <label className="role-check" key={role}>
                <input type="checkbox" disabled={isPmRole(role) && Boolean(existingPm)} checked={values.roles.includes(role)} onChange={() => toggleRole(role)} />
                <span>{role}</span>
              </label>
            ))}
          </div>
          {existingPm && <p className="warning">Dự án đã có PM: {existingPm.name}</p>}
        </div>
        <div className="form-actions">
          <button type="button" onClick={onClose}>Hủy</button>
          <button className="primary" type="submit">Lưu</button>
        </div>
      </form>
    </Modal>
  );
}
