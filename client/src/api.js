// One small helper that every page uses to talk to the backend.
// - credentials: "include" sends the login cookies with every request
// - if the access token expired (401), it asks /auth/refresh for new tokens once and retries (Member 1)
// - throws an Error with the server's message when the response is not OK, so pages can show it

// these routes must NOT trigger a refresh when they return 401
const NO_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout","/auth/google"];

function send(path, options) {
  const isForm = options.body instanceof FormData; // a file upload, not JSON

  return fetch("/api" + path, {
    method: options.method || "GET",
    headers: isForm ? {} : { "Content-Type": "application/json", ...options.headers },
    body: isForm ? options.body : options.body ? JSON.stringify(options.body) : undefined,
    credentials: "include",
  });
}
export async function api(path, options = {}) {
  let response = await send(path, options);

  if (response.status === 401 && !NO_REFRESH.includes(path)) {
    const refreshResponse = await send("/auth/refresh", { method: "POST" });

    if (refreshResponse.ok) {
      response = await send(path, options);
    }
  }

  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }

  return data;
}

// Sends a file (FormData) instead of JSON, e.g. an image for an image post (Member 2).
// send() leaves out Content-Type for FormData, so the browser sets the multipart one.
export function apiUpload(path, formData) {
  return api(path, { method: "POST", body: formData });
}
