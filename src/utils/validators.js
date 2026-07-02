export const REGEX = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phoneVN: /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/,
  cccd: /^[0-9]{9,12}$/,
  dateVN: /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/[0-9]{4}$/,
  projectCode: /^[A-Z0-9_-]{3,20}$/,
  url: /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w\-._~:/?#[\]@!$&'()*+,;=]*)?$/
};

const optional = (value, regex) => !value || regex.test(value);

function parseDateVN(value) {
  if (!value || !REGEX.dateVN.test(value)) return null;
  const [day, month, year] = value.split("/").map(Number);
  return new Date(year, month - 1, day);
}

export function validateProject(values) {
  const errors = [];
  if (!values.projectName?.trim()) errors.push("Tên dự án không được rỗng");
  if (!values.projectCode?.trim()) errors.push("Mã dự án không được rỗng");
  else if (!REGEX.projectCode.test(values.projectCode)) errors.push("Mã dự án không đúng định dạng");
  if (!optional(values.customerPhone, REGEX.phoneVN)) errors.push("Số điện thoại không đúng định dạng");
  if (!optional(values.customerEmail, REGEX.email)) errors.push("Email không đúng định dạng");
  if (!optional(values.startDate, REGEX.dateVN)) errors.push("Ngày bắt đầu phải là dd/MM/yyyy");
  if (!optional(values.deadline, REGEX.dateVN)) errors.push("Deadline phải là dd/MM/yyyy");
  const startDate = parseDateVN(values.startDate);
  const deadline = parseDateVN(values.deadline);
  if (startDate && deadline && startDate > deadline) errors.push("Ngày bắt đầu không được sau deadline");
  if (!optional(values.contractUrl, REGEX.url)) errors.push("Link hợp đồng không đúng định dạng");
  if (!optional(values.proposalUrl, REGEX.url)) errors.push("Link proposal không đúng định dạng");
  return errors;
}

export function validateTask(values) {
  const errors = [];
  if (!values.taskName?.trim()) errors.push("Tên task không được rỗng");
  if (!values.taskType?.trim()) errors.push("Loại công việc không được rỗng");
  if (!optional(values.deadline, REGEX.dateVN)) errors.push("Deadline phải là dd/MM/yyyy");
  if (!optional(values.documentLink, REGEX.url)) errors.push("Link tài liệu không đúng định dạng");
  return errors;
}

export function validateEmployee(values) {
  const errors = [];
  if (!values.id?.trim()) errors.push("Mã nhân viên không được rỗng");
  if (!values.name?.trim()) errors.push("Tên nhân viên không được rỗng");
  if (!optional(values.email, REGEX.email)) errors.push("Email không đúng định dạng");
  if (!optional(values.phone, REGEX.phoneVN)) errors.push("Số điện thoại không đúng định dạng");
  if (!optional(values.cccd, REGEX.cccd)) errors.push("CCCD phải có 9 đến 12 số");
  return errors;
}
