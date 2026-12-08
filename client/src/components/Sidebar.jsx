import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../api.js";

function Sidebar() {
  const [communities, setCommunities] = useState([]);

  useEffect(() => {
    api("/communities").then(setCommunities).catch(() => setCommunities([]));
  }, []);

  return <aside className="sidebar card">
    <h3>Your communities</h3>
    {communities.length === 0 ? <p className="muted">Join a community to see it here.</p> : communities.map((community) => (
      <Link className="community-link" to={`/r/${community.name}`} key={community._id}>r/{community.name}</Link>
    ))}
  </aside>;
}

export default Sidebar;
