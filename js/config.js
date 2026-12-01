const API_BASE_URL = "https://your-api-domain.com/api/EmployeeApp";

const JSON_HEADERS = {
  "Content-Type": "application/json",
};

async function handleResponse(response) {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg =
      data?.message || `Request failed with status ${response.status}`;
    throw new Error(errorMsg);
  }

  if (data && typeof data === "object" && "result" in data && data.result === false) {
    throw new Error(data.message || "Operation failed");
  }

  return data;
}

async function apiGet(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);
  return handleResponse(response);
}

async function apiPost(endpoint, body) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
  return handleResponse(response);
}

async function apiPut(endpoint, body) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "PUT",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
  return handleResponse(response);
}

async function apiDelete(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "DELETE",
  });
  return handleResponse(response);
}