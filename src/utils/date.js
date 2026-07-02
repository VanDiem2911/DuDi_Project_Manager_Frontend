export function parseDateVN(value) {
  if (!value) return null;
  const [day, month, year] = value.split("/").map(Number);
  if (!day || !month || !year) return null;
  return new Date(year, month - 1, day);
}

export function dateVNToInput(value) {
  const date = parseDateVN(value);
  if (!date) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function inputToDateVN(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return "";
  return `${day}/${month}/${year}`;
}

export function isOverdue(deadline, status) {
  const date = parseDateVN(deadline);
  if (!date || status === "Hoàn thành" || status === "Hủy") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}
