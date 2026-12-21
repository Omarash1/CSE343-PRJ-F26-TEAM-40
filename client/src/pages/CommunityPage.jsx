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
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [joinRequests, setJoinRequests] = useState([]);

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

  async function removeModerator(userId) {
    const next = await api(`/communities/${name}/moderators/${userId}`, { method: "DELETE" });
    setCommunity((current) => ({ ...current, moderators: next.moderators }));
  }

  async function deleteCurrentCommunity() {
    if (!window.confirm(`Delete r/${community.name}? This cannot be undone.`)) return;
    await api(`/communities/${name}`, { method: "DELETE" });
    window.location.href = "/";
  }

  async function requestJoin() {
    setActionLoading(true);
    setActionError("");
    try {
      await api(`/communities/${name}/join-request`, { method: "POST" });
      setActionError("Join request sent.");
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function loadJoinRequests() {
    try {
      setJoinRequests(await api(`/communities/${name}/join-requests`));
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function reviewJoinRequest(userId, status) {
    await api(`/communities/${name}/join-requests/${userId}`, { method: "PATCH", body: { status } });
    setJoinRequests((current) => current.filter((request) => String(request.user?._id || request.user) !== String(userId)));
  }

  if (error) return <div className="card"><p className="error">{error}</p></div>;
  if (!community) return <div className="card muted">Loading community...</div>;

  return <div className="community-layout">
    <section className="community-main">
      <div className="community-banner" />
      <div className="community-title-row">
        <div><p className="eyebrow">r/{community.name}</p><h1>{community.name}</h1><p className="muted">{community.description || "A new community on reddit."}</p></div>
        <div className="community-actions">
          {!community.isCreator && !community.isMember && community.isPrivate && <button disabled={actionLoading || community.hasPendingJoinRequest} className="primary" onClick={requestJoin}>{community.hasPendingJoinRequest ? "Request pending" : actionLoading ? "Working..." : "Request to join"}</button>}
          {!community.isCreator && (!community.isPrivate || community.isMember) && <button disabled={actionLoading} className={community.isMember ? "" : "primary"} onClick={toggleMembership}>{actionLoading ? "Working..." : community.isMember ? "Leave" : "Join"}</button>}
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
      {community.isModerator && <section className="card moderator-panel">
        <h2>Join requests</h2>
        <button onClick={loadJoinRequests}>Load pending requests</button>
        {joinRequests.map((request) => <div className="moderator-row" key={request._id}>
          <span>{request.user?.username || request.user}</span>
          <button onClick={() => reviewJoinRequest(request.user?._id || request.user, "approved")}>Approve</button>
          <button onClick={() => reviewJoinRequest(request.user?._id || request.user, "rejected")}>Reject</button>
        </div>)}
      </section>}
      {community.canViewContent ? <PostList
          community={community.name}
          toolbarExtra={<Link to={`/r/${community.name}/submit`} className="pill"><PlusIcon /> Create Post</Link>}
          emptyText={`No posts in r/${community.name} yet.`}
          canModerate={community.isModerator}
        /> : <div className="card empty-feed"><h3>Private community</h3><p className="muted">Posts are visible after your join request is approved.</p></div>}
    </section>
    <aside className="community-sidebar card"><h3>About community</h3><p className="muted">{community.description || "No description yet."}</p><div className="stat"><strong>{community.memberCount}</strong><span>members</span></div><Link to="/" className="muted">Back to home</Link></aside>
  </div>;
}

export default CommunityPage;
