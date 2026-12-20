// One small helper that every page uses to talk to the backend.
// - credentials: "include" sends the login cookie with every request (needed once Member 1 adds JWT cookies)
// - throws an Error with the server's message when the response is not OK, so pages can show it
export async function api(path, options = {}) {
  const testUserId = import.meta.env.VITE_TEST_USER_ID;
  const response = await fetch("/api" + path, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(testUserId ? { "x-user-id": testUserId } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    credentials: "include",
  });

  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }

  return data;
}
