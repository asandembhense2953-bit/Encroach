// All calls to the backend go through here.
// Set VITE_API_URL (for example https://api.example.com/api) when you build for the live site.
const BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const KEY = "encroach_token";

export const getToken = () => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};
export const setToken = (token) => {
  try {
    if (token) sessionStorage.setItem(KEY, token);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the user simply has to sign in again after a refresh */
  }
};

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || "Something went wrong. Please try again.");
    this.status = status;
    this.code = body?.code;
    this.fields = body?.fields || {};
    this.body = body || {};
  }
}

export async function request(method, path, { body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError(0, { error: "Cannot reach the server. Check your internet connection and try again.", code: "NETWORK" });
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

export const get = (path) => request("GET", path);
export const post = (path, body) => request("POST", path, { body });
export const put = (path, body) => request("PUT", path, { body });
export const patch = (path, body) => request("PATCH", path, { body });

// Documents need the sign in token, so they are fetched and then opened in a new tab.
export async function openDocument(id) {
  const win = window.open("", "_blank");
  try {
    const res = await fetch(`${BASE}/documents/${id}/download`, { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) throw new Error("download failed");
    const url = URL.createObjectURL(await res.blob());
    if (win) win.location.href = url;
  } catch {
    if (win) win.close();
    alert("Could not open the document.");
  }
}
