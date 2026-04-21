const API = import.meta.env.VITE_API_URL || "/api";
console.log("API URL:", API);
class ApiClient {
  constructor() {
    this.baseUrl = API + "/api";
  }

  getToken() {
    return localStorage.getItem("token");
  }

  async request(path, options = {}) {
    const token = this.getToken();
    const headers = { ...options.headers };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }
    console.log("FULL URL:", `${this.baseUrl}${path}`);
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
      throw new Error("Unauthorized");
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Request failed" }));
      throw new Error(err.detail || "Request failed");
    }

    return res.json();
  }

  get(path) {
    return this.request(path);
  }

  post(path, data) {
    if (data instanceof FormData) {
      return this.request(path, { method: "POST", body: data });
    }
    return this.request(path, { method: "POST", body: JSON.stringify(data) });
  }

  put(path, data) {
    return this.request(path, { method: "PUT", body: JSON.stringify(data) });
  }

  delete(path) {
    return this.request(path, { method: "DELETE" });
  }
}

export const api = new ApiClient();
export default api;
