import { Link } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import { TASK_STATUSES } from "../constants/options";
import { useAsync } from "../hooks/useAsync";
import { projectApi } from "../api/projects";
import { taskApi } from "../api/tasks";
import { isOverdue } from "../utils/date";

export default function Dashboard() {
  const { data, loading, error } = useAsync(async () => {
    const [projects, tasks] = await Promise.all([projectApi.list(), taskApi.list()]);
    return { projects, tasks };
  }, []);

  if (loading) return <p className="state">Đang tải dashboard...</p>;
  if (error) return <p className="state error">{error}</p>;

  const projects = data.projects || [];
  const tasks = data.tasks || [];
  const nearDeadline = projects.filter((project) => isOverdue(project.deadline, project.status)).slice(0, 5);
  const done = tasks.filter((task) => task.status === "Hoàn thành").length;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <div className="page-stack">
      <section className="metric-grid">
        <Metric label="Tổng dự án" value={projects.length} />
        <Metric label="Tổng task" value={tasks.length} />
        <Metric label="Chưa làm" value={tasks.filter((task) => task.status === "Chưa làm").length} />
        <Metric label="Đang làm" value={tasks.filter((task) => task.status === "Đang làm").length} />
        <Metric label="Chờ duyệt" value={tasks.filter((task) => task.status === "Chờ duyệt").length} />
        <Metric label="Hoàn thành" value={done} />
      </section>

      <section className="split">
        <div className="panel">
          <div className="section-head">
            <h2>Tiến độ task</h2>
            <strong>{progress}%</strong>
          </div>
          <div className="progress"><span style={{ width: `${progress}%` }} /></div>
          <div className="status-bars">
            {TASK_STATUSES.map((status) => {
              const count = tasks.filter((task) => task.status === status).length;
              return (
                <div key={status} className="status-row">
                  <StatusBadge status={status} />
                  <div className="mini-bar"><span style={{ width: `${tasks.length ? (count / tasks.length) * 100 : 0}%` }} /></div>
                  <span>{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel">
          <div className="section-head">
            <h2>Dự án cần chú ý</h2>
            <Link to="/projects">Xem tất cả</Link>
          </div>
          {nearDeadline.length === 0 ? (
            <p className="muted">Chưa có dự án quá hạn hoặc gần deadline.</p>
          ) : (
            nearDeadline.map((project) => (
              <Link className="list-card" key={project._id} to={`/projects/${project._id}`}>
                <strong>{project.projectName}</strong>
                <span>{project.projectCode} · {project.deadline}</span>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
