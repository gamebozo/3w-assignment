const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000/v1/api").replace(/\/$/, "");
const TOKEN_KEY = "tp_social_token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}

export const api = {
  signup(payload) {
    return request("/users/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  signin(payload) {
    return request("/users/signin", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  signout() {
    return request("/users/signout", { method: "POST" });
  },
  getMe() {
    return request("/users/me");
  },
  getPosts(page = 1, limit = 8, filters = {}) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (filters.q) params.set("q", filters.q);
    if (filters.sort) params.set("sort", filters.sort);
    if (filters.media) params.set("media", "true");
    if (filters.userId) params.set("userId", filters.userId);
    return request(`/posts?${params.toString()}`);
  },
  createPost(payload) {
    return request("/posts", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  toggleLike(postId) {
    return request(`/posts/${postId}/like`, { method: "POST" });
  },
  addComment(postId, text) {
    return request(`/posts/${postId}/comment`, {
      method: "POST",
      body: JSON.stringify({ text }),
    });
  },
  deletePost(postId) {
    return request(`/posts/${postId}`, { method: "DELETE" });
  },
};
