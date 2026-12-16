import { api } from "../api.js";

// The id of the logged-in user, or null.
// Uses Member 1's GET /api/auth/me; until that is merged, falls back to the test user id.
export async function getCurrentUserId() {
  try {
    const data = await api("/auth/me");
    return String(data.user.id);
  } catch {
    return localStorage.getItem("testUserId");
  }
}
