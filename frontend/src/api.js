const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function api(path, options = {}) {
  const token = localStorage.getItem("accessToken");
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (response.status === 401 && localStorage.getItem("refreshToken") && !path.includes("/auth/")) {
    const refreshResponse = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: localStorage.getItem("refreshToken") })
    });
    if (refreshResponse.ok) {
      const tokens = await refreshResponse.json();
      localStorage.setItem("accessToken", tokens.accessToken);
      localStorage.setItem("refreshToken", tokens.refreshToken);
      headers.Authorization = `Bearer ${tokens.accessToken}`;
      response = await fetch(`${API_URL}${path}`, { ...options, headers });
    }
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}
