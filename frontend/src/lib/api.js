const base = import.meta.env.VITE_API_URL || "";
export const money = (cents) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    cents / 100,
  );
export const date = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
export const localDateInput = (value) => {
  const instant = new Date(value);
  return new Date(instant.getTime() - instant.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
export async function api(path, { token, method = "GET", body } = {}) {
  const response = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 401 && token && typeof window !== "undefined")
    window.dispatchEvent(new Event("eventora:session-expired"));
  if (response.status === 204) return null;
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(
      response.ok
        ? `Empty or invalid response from server (HTTP ${response.status})`
        : `Request failed (HTTP ${response.status})`,
    );
  }
  if (!response.ok)
    throw new Error(data?.error || `Request failed (HTTP ${response.status})`);
  if (data == null)
    throw new Error(`Empty response from server (HTTP ${response.status})`);
  return data;
}
