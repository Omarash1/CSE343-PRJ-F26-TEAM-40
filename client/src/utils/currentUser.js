import { api } from "../api.js";

// The id of the logged-in user, or null for a guest (uses Member 1's GET /api/auth/me)
export async function getCurrentUserId() {
  try {
    const data = await api("/auth/me");
    return String(data.user.id);
  } catch {
    return null;
  }
}
