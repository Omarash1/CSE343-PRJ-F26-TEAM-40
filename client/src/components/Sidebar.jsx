import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../api.js";

function Sidebar() {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/communities")
      .then(setCommunities)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const joinedCommunities = communities.filter((community) => community.isMember);
  const publicCommunities = communities.filter((community) => !community.isPrivate);
  const privateCommunities = communities.filter((community) => community.isPrivate);

  const communityLinks = (items, emptyMessage) => items.length === 0
    ? <p className="muted sidebar-empty">{emptyMessage}</p>
    : items.map((community) => (
      <Link className="community-link" to={`/r/${community.name}`} key={community._id}>r/{community.name}</Link>
    ));

  return <aside className="sidebar card">
    <h3>Your communities</h3>
    {loading && <p className="muted sidebar-empty">Loading communities...</p>}
    {error && <p className="error sidebar-empty">{error}</p>}
    {!loading && !error && <>
    {communityLinks(joinedCommunities, "You have not joined any communities yet.")}
    <div className="sidebar-section">
      <h3>Public</h3>
      {communityLinks(publicCommunities, "No public communities yet.")}
    </div>
    <div className="sidebar-section">
      <h3>Private</h3>
      {communityLinks(privateCommunities, "No joined private communities yet.")}
    </div>
    </>}
  </aside>;
}

export default Sidebar;
