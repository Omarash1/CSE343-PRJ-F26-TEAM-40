import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { LockIcon } from "../components/Icons.jsx";
import "../styles/searchresults.css";

const TABS = [
  { label: "Communities", type: "community" },
  { label: "People", type: "user" },
];

export default function SearchResults({ user }) {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const type = params.get("type") || "community";
  const page = parseInt(params.get("page")) || 1;

  const [data, setData] = useState({ results: [], total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!q) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetch(
      `/api/search?q=${encodeURIComponent(q)}&type=${type}&page=${page}&limit=10`,
      { signal: controller.signal }
    )
      .then((res) => {
        if (!res.ok) throw new Error("Search failed");
        return res.json();
      })
      .then(setData)
      .catch((err) => {
        if (err.name !== "AbortError") setError("Something went wrong. Try again.");
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [q, type, page]);

  const update = (changes) => setParams({ q, type, page, ...changes });

  return (
    <div className="search-results">
      <h2>Results for “{q}”</h2>

      <div className="search-results__tabs">
        {TABS.map((t) => (
          <button
            key={t.type}
            className={type === t.type ? "active" : ""}
            onClick={() => update({ type: t.type, page: 1 })}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <p className="muted">Searching…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && data.results.length === 0 && (
        <p className="muted">No {type === "user" ? "people" : "communities"} found.</p>
      )}

      <ul className="search-results__list">
        {data.results.map((item) => (
          <li key={`${item.type}-${item.id}`} className="search-results__item">
            <Link to={item.type === "community" ? `/r/${item.name}` : `/user/${item.name}`}>
              {item.title}
            </Link>
            {item.isPrivate && <span className="private-badge"><LockIcon size={12} /> Private</span>}
            <p>{item.content}</p>
            {item.type === "community" && (
              <p className="search-results__meta">
                {item.memberCount} {item.memberCount === 1 ? "member" : "members"}
                {item.isPrivate && " · Ask to join to see posts"}
              </p>
            )}
            {item.type === "user" && item.id !== user?.id && (
              <Link to={`/chat/${item.id}?name=${encodeURIComponent(item.name)}`}>Message</Link>
            )}
          </li>
        ))}
      </ul>

      {data.totalPages > 1 && (
        <div className="search-results__pager">
          <button disabled={page <= 1} onClick={() => update({ page: page - 1 })}>Prev</button>
          <span>Page {page} of {data.totalPages}</span>
          <button disabled={page >= data.totalPages} onClick={() => update({ page: page + 1 })}>Next</button>
        </div>
      )}
    </div>
  );
}