const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  ""
).replace(/\/$/, "");

function buildUrl(path) {
  if (!API_BASE_URL) {
    return path;
  }

  return `${API_BASE_URL}${path}`;
}

async function requestAuth(path, body) {
  const url = buildUrl(path);
  let response;

  try {
    response = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      `Unable to reach the API at ${url}. Check that the backend is running.`,
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message ||
        `API request failed (${response.status} ${response.statusText})`,
    );
  }

  return data;
}

export function register(data) {
  return requestAuth("/api/auth/register", data);
}

export function login(data) {
  return requestAuth("/api/auth/login", data);
}
