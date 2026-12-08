import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../api.js";

function CommunityPage() {
  const { name } = useParams();
  const [community, setCommunity] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/communities/${name}`).then(setCommunity).catch((err) => setError(err.message));
  }, [name]);

  async function toggleMembership() {
    const path = `/communities/${name}/join`;
    const next = community.isMember
      ? await api(path, { method: "DELETE" })
      : await api(path, { method: "POST" });
    setCommunity(next);
  }

  if (error) return <div className="card error">{error}</div>;
  if (!community) return <div className="card muted">Loading community...</div>;

  return <div className="community-layout">
    <section className="community-main">
      <div className="community-banner" />
      <div className="community-title-row">
        <div><p className="eyebrow">r/{community.name}</p><h1>{community.name}</h1><p className="muted">{community.description || "A new community on reddit."}</p></div>
        <button className={community.isMember ? "" : "primary"} onClick={toggleMembership}>{community.isMember ? "Leave" : "Join"}</button>
      </div>
      <div className="card empty-feed"><h2>Welcome to r/{community.name}</h2><p className="muted">Posts from this community will appear here.</p></div>
    </section>
    <aside className="community-sidebar card"><h3>About community</h3><p className="muted">{community.description || "No description yet."}</p><div className="stat"><strong>{community.memberCount}</strong><span>members</span></div><Link to="/" className="muted">Back to home</Link></aside>
  </div>;
}

export default CommunityPage;
