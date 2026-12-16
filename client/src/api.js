// One small helper that every page uses to talk to the backend.
// - credentials: "include" sends the login cookie with every request (needed once Member 1 adds JWT cookies)
// - throws an Error with the server's message when the response is not OK, so pages can show it
export async function api(path, options = {}) {
  const response = await fetch("/api" + path, {
    method: options.method || "GET",
    headers: { "Content-Type": "application/json", ...testUserHeader(), ...options.headers },
    body: options.body ? JSON.stringify(options.body) : undefined,
    credentials: "include",
  });
  return readResponse(response);
}

// Sends a file (FormData) instead of JSON, e.g. an image for an image post.
// No Content-Type here: the browser sets the right multipart one by itself.
export async function apiUpload(path, formData) {
  const response = await fetch("/api" + path, {
    method: "POST",
    headers: testUserHeader(),
    body: formData,
    credentials: "include",
  });
  return readResponse(response);
}

async function readResponse(response) {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }

  return data;
}

// TEMPORARY, until real login is merged: the fake requireAuth reads the x-user-id header.
// To act as a test user, run this once in the browser console:
//   localStorage.setItem("testUserId", "64b000000000000000000001")
// Real login (cookies) ignores this header, so it can stay until then.
function testUserHeader() {
  const id = localStorage.getItem("testUserId");
  return id ? { "x-user-id": id } : {};
}
