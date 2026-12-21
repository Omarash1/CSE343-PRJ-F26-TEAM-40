import { useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../api.js";
import "../styles/summarize.css";

export default function SummarizeButton({ postId }) {
  const navigate = useNavigate();
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleClick = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api(`/summary/${postId}`, { method: "POST" });
      setSummary(data.summary);
    } catch (err) {
      if (err.message === "Not logged in") return navigate("/login"); // guests log in first
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="summarize">
      {!summary && (
        <button className="summarize__btn" onClick={handleClick} disabled={loading}>
          {loading ? "Summarizing…" : "Summarize"}
        </button>
      )}

      {error && <p className="summarize__error">{error}</p>}

      {summary && (
        <div className="summarize__box">
          <strong>AI summary</strong>
          <p>{summary}</p>
        </div>
      )}
    </div>
  );
}