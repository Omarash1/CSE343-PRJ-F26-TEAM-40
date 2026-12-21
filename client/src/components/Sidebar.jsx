import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../api.js";
import { LockIcon } from "./Icons.jsx";

function Sidebar({ user }) {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load again after logging in or out (guests can't list communities)
  useEffect(() => {
    api("/communities")
      .then(setCommunities)
      .catch(() => setCommunities([]))
      .finally(() => setLoading(false));
  }, [user]);

  const joinedCommunities = communities.filter((community) => community.isMember);
  const publicCommunities = communities.filter((community) => !community.isPrivate);
  const privateCommunities = communities.filter((community) => community.isPrivate);

  const communityLinks = (items, emptyMessage) => items.length === 0
    ? <p className="muted sidebar-empty">{emptyMessage}</p>
    : items.map((community) => (
      <Link className="community-link" to={`/r/${community.name}`} key={community._id}>
        r/{community.name}
        {community.isPrivate && <LockIcon size={13} className="lock-mark" />}
      </Link>
    ));

  return <aside className="sidebar card">
    <h3>Your communities</h3>
    {loading && <p className="muted sidebar-empty">Loading communities...</p>}
    {!loading && <>
    {communityLinks(joinedCommunities, "You have not joined any communities yet.")}
    <div className="sidebar-section">
      <h3>Public</h3>
      {communityLinks(publicCommunities, "No public communities yet.")}
    </div>
    <div className="sidebar-section">
      <h3>Private</h3>
      {communityLinks(privateCommunities, "No private communities yet.")}
    </div>
    </>}
  </aside>;
}

export default Sidebar;
