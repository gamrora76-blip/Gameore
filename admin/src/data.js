export const sports = ["Cricket", "Football", "Badminton", "Tennis", "Basketball", "Volleyball"];
export const colors = ["#07985f","#4279ed","#ffad44","#9464e6","#19b9c7","#ef7289"];
export const money = value => "₹" + value.toLocaleString("en-IN");
export const number = value => value.toLocaleString("en-IN");
export const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);


export async function api(path, body) {
  const response = await fetch('/api/admin/' + path, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : {});
  if (response.status === 204) return;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if ([401,403].includes(response.status) && location.pathname === '/admin/dashboard') {
      location.replace('/admin/login');
    }
    throw Error(data.error || 'Admin service unavailable. Please retry.');
  }
  return data;
}
