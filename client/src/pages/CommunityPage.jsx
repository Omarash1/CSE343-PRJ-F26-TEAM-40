import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../api.js";

function CommunityPage() {
  const { name } = useParams();
  const [community, setCommunity] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPrivate, setEditPrivate] = useState(false);
  const [moderatorId, setModeratorId] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    api(`/communities/${name}`).then(setCommunity).catch((err) => setError(err.message));
  }, [name]);

  async function toggleMembership() {
    setActionLoading(true);
    try {
      const path = `/communities/${name}/join`;
      const next = community.isMember
        ? await api(path, { method: "DELETE" })
        : await api(path, { method: "POST" });
      setCommunity(next);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  function startEditing() {
    setEditName(community.name);
    setEditDescription(community.description || "");
    setEditPrivate(community.isPrivate);
    setEditing(true);
  }

  async function saveChanges(event) {
    event.preventDefault();
    try {
      const next = await api(`/communities/${name}`, {
        method: "PATCH",
        body: { name: editName, description: editDescription, isPrivate: editPrivate },
      });
      setCommunity({ ...next, isMember: community.isMember, isModerator: true });
      setEditing(false);
      if (next.name !== name) window.location.href = `/r/${next.name}`;
    } catch (err) {
      setError(err.message);
    }
  }

  async function addModerator(event) {
    event.preventDefault();
    try {
      const next = await api(`/communities/${name}/moderators`, {
        method: "POST",
        body: { userId: moderatorId },
      });
      setCommunity((current) => ({ ...current, moderators: next.moderators }));
      setModeratorId("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeModerator(userId) {
    try {
      const next = await api(`/communities/${name}/moderators/${userId}`, { method: "DELETE" });
      setCommunity((current) => ({ ...current, moderators: next.moderators }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteCurrentCommunity() {
    if (!window.confirm(`Delete r/${community.name}? This cannot be undone.`)) return;
    try {
      await api(`/communities/${name}`, { method: "DELETE" });
      window.location.href = "/";
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <div className="card error">{error}</div>;
  if (!community) return <div className="card muted">Loading community...</div>;

  return <div className="community-layout">
    <section className="community-main">
      <div className="community-banner" />
      <div className="community-title-row">
        <div><p className="eyebrow">r/{community.name}</p><h1>{community.name}</h1><p className="muted">{community.description || "A new community on reddit."}</p></div>
        <div className="community-actions">
          <button disabled={actionLoading} className={community.isMember ? "" : "primary"} onClick={toggleMembership}>{actionLoading ? "Working..." : community.isMember ? "Leave" : "Join"}</button>
          {community.isModerator && <><button onClick={startEditing}>Edit</button><button className="danger-button" onClick={deleteCurrentCommunity}>Delete</button></>}
        </div>
      </div>
      {editing && <form className="card edit-community" onSubmit={saveChanges}>
        <h2>Edit community</h2>
        <label>Name<input value={editName} onChange={(event) => setEditName(event.target.value)} required /></label>
        <label>Description<textarea value={editDescription} onChange={(event) => setEditDescription(event.target.value)} rows="3" /></label>
        <label className="checkbox"><input type="checkbox" checked={editPrivate} onChange={(event) => setEditPrivate(event.target.checked)} /> Private community</label>
        <button className="primary" type="submit">Save changes</button>
      </form>}
      {community.isCreator && <section className="card moderator-panel">
        <h2>Manage moderators</h2>
        <form className="moderator-form" onSubmit={addModerator}>
          <input value={moderatorId} onChange={(event) => setModeratorId(event.target.value)} placeholder="User ID" required />
          <button className="primary" type="submit">Add moderator</button>
        </form>
        {(community.moderators || []).map((userId) => <div className="moderator-row" key={userId}>
          <code>{userId}</code>
          {String(userId) !== String(community.creator) && <button onClick={() => removeModerator(userId)}>Remove</button>}
        </div>)}
      </section>}
      <div className="card empty-feed"><h2>Welcome to r/{community.name}</h2><p className="muted">Posts from this community will appear here.</p></div>
    </section>
    <aside className="community-sidebar card"><h3>About community</h3><p className="muted">{community.description || "No description yet."}</p><div className="stat"><strong>{community.memberCount}</strong><span>members</span></div><Link to="/" className="muted">Back to home</Link></aside>
  </div>;
}

export default CommunityPage;
