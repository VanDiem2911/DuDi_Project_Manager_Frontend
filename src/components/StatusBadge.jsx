import { STATUS_COLORS } from "../constants/options";

export default function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_COLORS[status] || "status-gray"}`}>{status || "Chưa rõ"}</span>;
}
