const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api").replace(
  /\/+$/,
  "",
);

const TOKEN_STORAGE_KEY = "annyojak_access_token";

export function getStoredToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Session storage may be unavailable in restricted browsers.
  }
}

export async function apiRequest(path, options = {}) {
  const token = options.token ?? getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || data?.error || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = data;
    throw error;
  }

  return data;
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      search.set(key, String(value).trim());
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export function getHealthStatus() {
  return apiRequest("/health", { method: "GET", token: "" });
}

export function loginUser(email, password) {
  return apiRequest("/auth/login", {
    method: "POST",
    token: "",
    body: JSON.stringify({ email, password }),
  });
}

export function registerUser(payload) {
  return apiRequest("/auth/register", {
    method: "POST",
    token: "",
    body: JSON.stringify(payload),
  });
}

export function demoLogin(role) {
  return apiRequest("/auth/demo-login", {
    method: "POST",
    token: "",
    body: JSON.stringify({ role }),
  });
}

export function fetchMe(token) {
  return apiRequest("/me", { method: "GET", token });
}

export function listRecipients(params = {}) {
  return apiRequest(`/recipients${buildQuery(params)}`, { method: "GET" });
}

export function listBatches(params = {}) {
  return apiRequest(`/batches${buildQuery(params)}`, { method: "GET" });
}

export function getBatch(batchId) {
  return apiRequest(`/batches/${encodeURIComponent(batchId)}`, { method: "GET" });
}

export function createBatch(payload) {
  return apiRequest("/batches", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateBatch(batchId, payload) {
  return apiRequest(`/batches/${encodeURIComponent(batchId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getBatchTimeline(batchId) {
  return apiRequest(`/batches/${encodeURIComponent(batchId)}/timeline`, { method: "GET" });
}

export function getUrgencyRules() {
  return apiRequest("/urgency/rules", { method: "GET", token: "" });
}

export function findBatchMatches(batchId, includeExcluded = true) {
  return apiRequest(`/batches/${encodeURIComponent(batchId)}/matches`, {
    method: "POST",
    body: JSON.stringify({ include_excluded: includeExcluded }),
  });
}

export function createOffer(batchId, recipientId) {
  return apiRequest(`/batches/${encodeURIComponent(batchId)}/offers`, {
    method: "POST",
    body: JSON.stringify({ recipient_id: recipientId }),
  });
}

export function listBatchOffers(batchId) {
  return apiRequest(`/batches/${encodeURIComponent(batchId)}/offers`, { method: "GET" });
}

export function listRecipientOffers(params = {}) {
  return apiRequest(`/recipients/offers${buildQuery(params)}`, { method: "GET" });
}

export function respondToOffer(offerId, action, declineReason = "") {
  return apiRequest(`/offers/${encodeURIComponent(offerId)}/respond`, {
    method: "PATCH",
    body: JSON.stringify({
      action,
      ...(declineReason ? { decline_reason: declineReason } : {}),
    }),
  });
}

export function updateOfferStatus(offerId, status, notes = "") {
  return apiRequest(`/offers/${encodeURIComponent(offerId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, ...(notes ? { notes } : {}) }),
  });
}

export function updateMyRecipientProfile(payload) {
  return apiRequest("/recipients/me/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getActiveMapData(params = {}) {
  return apiRequest(`/map/active${buildQuery(params)}`, { method: "GET" });
}

export function getAdminSummary() {
  return apiRequest("/admin/summary", { method: "GET" });
}

export function updateAdminUserStatus(userId, isActive) {
  return apiRequest(`/admin/users/${encodeURIComponent(userId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: Boolean(isActive) }),
  });
}

export async function downloadAdminCsv(dataset) {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE_URL}/admin/export/${encodeURIComponent(dataset)}`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    throw new Error(data?.message || data?.error || `Export failed (${response.status})`);
  }

  const blob = await response.blob();
  const filename = `annyojak_${dataset}.csv`;
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
  return filename;
}

export function getAiStatus() {
  return apiRequest("/ai/status", { method: "GET" });
}

export function parseListingWithAi(text) {
  return apiRequest("/ai/parse-listing", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export function explainMatchWithAi(batchId, recipientId) {
  return apiRequest("/ai/explain-match", {
    method: "POST",
    body: JSON.stringify({ batch_id: batchId, recipient_id: recipientId }),
  });
}
