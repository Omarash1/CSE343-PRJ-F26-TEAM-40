import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from "../api.js";
import { GoogleLogin } from "@react-oauth/google";

function LoginPage({ setUser }) {
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: { emailOrUsername, password },
      });
      setUser(data.user);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleGoogle(response) {
    setError("");

    try {
      const data = await api("/auth/google", {
        method: "POST",
        body: { credential: response.credential },
      });
      setUser(data.user);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-card">
      <h1>Log In</h1>

      <form onSubmit={handleSubmit}>
        <input
          className="auth-input"
          placeholder="Email or username"
          value={emailOrUsername}
          onChange={(e) => setEmailOrUsername(e.target.value)}
        />
        <input
          className="auth-input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="error">{error}</p>}

        <button className="auth-button" type="submit">Log In</button>
      </form>

      {/* Google's button only works when client/.env has VITE_GOOGLE_CLIENT_ID */}
      {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
        <>
          <p className="muted">or</p>
          <GoogleLogin
            onSuccess={handleGoogle}
            onError={() => setError("Google sign-in failed")}
            theme="filled_black"
            shape="pill"
          />
        </>
      )}

      <p className="muted">
        New to Reddit? <Link to="/register" className="auth-link">Sign Up</Link>
      </p>
    </div>
  );
}

export default LoginPage;