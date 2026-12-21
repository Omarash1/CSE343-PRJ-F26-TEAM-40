import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../api.js";
import PostList from "../components/PostList.jsx";
import { PlusIcon } from "../components/Icons.jsx";

function CommunityPage({ user }) {
  const { name } = useParams();
  const navigate = useNavigate();
  const [community, setCommunity] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPrivate, setEditPrivate] = useState(false);
  const [moderatorId, setModeratorId] = useState("");
  const [memberName, setMemberName] = useState("");
  const [panelMessage, setPanelMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    setError("");
    api(`/communities/${name}`).then(setCommunity).catch((err) => setError(err.message));
  }, [name]);

  async function toggleMembership() {
    if (!user) return navigate("/login"); // guests log in first
    setActionLoading(true);
    setActionError("");
    const path = `/communities/${name}/join`;
    try {
      const next = community.isMember
        ? await api(path, { method: "DELETE" })
        : await api(path, { method: "POST" });
      setCommunity(next);
    } catch (err) {
      setActionError(err.message);
    }
    setActionLoading(false);
  }

  function startEditing() {
    setEditName(community.name);
    setEditDescription(community.description || "");
    setEditPrivate(community.isPrivate);
    setEditing(true);
  }

  async function saveChanges(event) {
    event.preventDefault();
    const next = await api(`/communities/${name}`, {
      method: "PATCH",
      body: { name: editName, description: editDescription, isPrivate: editPrivate },
    });
    setCommunity({ ...next, isMember: community.isMember, isModerator: true });
    setEditing(false);
    if (next.name !== name) window.location.href = `/r/${next.name}`;
  }

  async function addModerator(event) {
    event.preventDefault();
    const next = await api(`/communities/${name}/moderators`, {
      method: "POST",
      body: { userId: moderatorId },
    });
    setCommunity((current) => ({ ...current, moderators: next.moderators }));
    setModeratorId("");
  }

  // Moderators add people to the community by username (the only way into a private one)
  async function addMember(event) {
    event.preventDefault();
    setPanelMessage("");
    try {
      const next = await api(`/communities/${name}/members`, { method: "POST", body: { username: memberName } });
      setCommunity((current) => ({ ...current, memberCount: next.memberCount }));
      setPanelMessage(`u/${memberName} was added.`);
      setMemberName("");
    } catch (err) {
      setPanelMessage(err.message);
    }
  }

  async function removeModerator(userId) {
    const next = await api(`/communities/${name}/moderators/${userId}`, { method: "DELETE" });
    setCommunity((current) => ({ ...current, moderators: next.moderators }));
  }

  async function deleteCurrentCommunity() {
    if (!window.confirm(`Delete r/${community.name}? This cannot be undone.`)) return;
    await api(`/communities/${name}`, { method: "DELETE" });
    window.location.href = "/";
  }

  if (error) return <div className="card"><p className="error">{error}</p></div>;
  if (!community) return <div className="card muted">Loading community...</div>;

  return <div className="community-layout">
    <section className="community-main">
      <div className="community-banner" />
      <div className="community-title-row">
        <div><p className="eyebrow">r/{community.name}</p><h1>{community.name}</h1><p className="muted">{community.description || "A new community on reddit."}</p></div>
        <div className="community-actions">
          {!community.isCreator && <button disabled={actionLoading} className={community.isMember ? "" : "primary"} onClick={toggleMembership}>{actionLoading ? "Working..." : community.isMember ? "Leave" : "Join"}</button>}
          {community.isModerator && <><button onClick={startEditing}>Edit</button><button className="danger-button" onClick={deleteCurrentCommunity}>Delete</button></>}
        </div>
        {actionError && <p className="error">{actionError}</p>}
      </div>
      {editing && <form className="card edit-community" onSubmit={saveChanges}>
        <h2>Edit community</h2>
        <label>Name<input value={editName} onChange={(event) => setEditName(event.target.value)} required /></label>
        <label>Description<textarea value={editDescription} onChange={(event) => setEditDescription(event.target.value)} rows="3" /></label>
        <label className="checkbox"><input type="checkbox" checked={editPrivate} onChange={(event) => setEditPrivate(event.target.checked)} /> Private community</label>
        <button className="primary" type="submit">Save changes</button>
      </form>}
      {community.isModerator && <section className="card moderator-panel">
        <h2>Add a member</h2>
        <form className="moderator-form" onSubmit={addMember}>
          <input value={memberName} onChange={(event) => setMemberName(event.target.value)} placeholder="Username" required />
          <button className="primary" type="submit">Add member</button>
        </form>
        {panelMessage && <p className="muted">{panelMessage}</p>}
      </section>}
      {community.isCreator && <section className="card moderator-panel">
        <h2>Manage moderators</h2>
        <form className="moderator-form" onSubmit={addModerator}>
          <input value={moderatorId} onChange={(event) => setModeratorId(event.target.value)} placeholder="Username or user ID" required />
          <button className="primary" type="submit">Add moderator</button>
        </form>
        {(community.moderators || []).map((userId) => <div className="moderator-row" key={userId}>
          <code>{userId}</code>
          {String(userId) !== String(community.creator) && <button onClick={() => removeModerator(userId)}>Remove</button>}
        </div>)}
      </section>}
      <PostList
        community={community.name}
        toolbarExtra={<Link to={`/r/${community.name}/submit`} className="pill"><PlusIcon /> Create Post</Link>}
        emptyText={`No posts in r/${community.name} yet.`}
      />
    </section>
    <aside className="community-sidebar card"><h3>About community</h3><p className="muted">{community.description || "No description yet."}</p><div className="stat"><strong>{community.memberCount}</strong><span>members</span></div><Link to="/" className="muted">Back to home</Link></aside>
  </div>;
}

export default CommunityPage;
