import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../api.js";
import PostList from "../components/PostList.jsx";
import { PlusIcon, LockIcon } from "../components/Icons.jsx";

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
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsLoaded, setRequestsLoaded] = useState(false); // shows "No pending requests" only after a load
  const [reviewing, setReviewing] = useState(null);             // { userId, status } while approving/rejecting
  const [requestsMessage, setRequestsMessage] = useState("");
  const [modSaving, setModSaving] = useState(false);
  const [modMessage, setModMessage] = useState("");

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
    setModSaving(true);
    setModMessage("");
    try {
      const next = await api(`/communities/${name}/moderators`, {
        method: "POST",
        body: { userId: moderatorId.trim() },
      });
      setCommunity((current) => ({ ...current, moderators: next.moderators }));
      setModMessage(`u/${moderatorId.trim()} is now a moderator.`);
      setModeratorId("");
    } catch (err) {
      setModMessage(err.message);
    }
    setModSaving(false);
  }

  async function removeModerator(moderator) {
    setModMessage("");
    try {
      const next = await api(`/communities/${name}/moderators/${moderator._id}`, { method: "DELETE" });
      setCommunity((current) => ({ ...current, moderators: next.moderators }));
      setModMessage(`u/${moderator.username} is no longer a moderator.`);
    } catch (err) {
      setModMessage(err.message);
    }
  }

  async function deleteCurrentCommunity() {
    if (!window.confirm(`Delete r/${community.name}? This cannot be undone.`)) return;
    await api(`/communities/${name}`, { method: "DELETE" });
    window.location.href = "/";
  }

  async function requestJoin() {
    if (!user) return navigate("/login"); // guests log in first
    setActionLoading(true);
    setActionError("");
    try {
      await api(`/communities/${name}/join-request`, { method: "POST" });
      setCommunity((current) => ({ ...current, hasPendingJoinRequest: true }));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function loadJoinRequests() {
    setRequestsLoading(true);
    setRequestsMessage("");
    try {
      setJoinRequests(await api(`/communities/${name}/join-requests`));
      setRequestsLoaded(true);
    } catch (err) {
      setRequestsMessage(err.message);
    }
    setRequestsLoading(false);
  }

  async function reviewJoinRequest(request, status) {
    const userId = request.user?._id || request.user;
    const username = request.user?.username || "the user";
    setReviewing({ userId, status });
    setRequestsMessage("");
    try {
      await api(`/communities/${name}/join-requests/${userId}`, { method: "PATCH", body: { status } });
      setJoinRequests((current) => current.filter((item) => String(item.user?._id || item.user) !== String(userId)));
      if (status === "approved") {
        setCommunity((current) => ({ ...current, memberCount: current.memberCount + 1 }));
        setRequestsMessage(`u/${username} was approved and is now a member.`);
      } else {
        setRequestsMessage(`u/${username}'s request was rejected.`);
      }
    } catch (err) {
      setRequestsMessage(err.message);
    }
    setReviewing(null);
  }

  if (error) return <div className="card"><p className="error">{error}</p></div>;
  if (!community) return <div className="card muted">Loading community...</div>;

  return <div className="community-layout">
    <section className="community-main">
      <div className="community-banner" />
      <div className="community-title-row">
        <div><p className="eyebrow">r/{community.name}{community.isPrivate && <span className="private-badge"><LockIcon size={12} /> Private</span>}</p><h1>{community.name}</h1><p className="muted">{community.description || "A new community on reddit."}</p></div>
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
        <p className="muted panel-note">Moderators can edit the community, remove posts and comments, and approve join requests. They must be members first.</p>
        <form className="moderator-form" onSubmit={addModerator}>
          <input className="panel-input" value={moderatorId} onChange={(event) => setModeratorId(event.target.value)} placeholder="Username" aria-label="Username of the new moderator" required disabled={modSaving} />
          <button className="primary" type="submit" disabled={modSaving || !moderatorId.trim()}>{modSaving ? "Adding..." : "Add moderator"}</button>
        </form>
        {modMessage && <p className="muted panel-note">{modMessage}</p>}
        {(community.moderators || []).map((moderator) => <div className="moderator-row" key={moderator._id || moderator}>
          <span className="moderator-name">u/{moderator.username || moderator}</span>
          {String(moderator._id || moderator) === String(community.creator)
            ? <span className="muted panel-note">creator</span>
            : <button onClick={() => removeModerator(moderator)}>Remove</button>}
        </div>)}
      </section>}
      {community.isModerator && community.isPrivate && <section className="card moderator-panel">
        <h2>Join requests</h2>
        <button onClick={loadJoinRequests} disabled={requestsLoading}>
          {requestsLoading ? "Loading..." : requestsLoaded ? "Refresh" : "Load pending requests"}
        </button>
        {requestsMessage && <p className="muted panel-note">{requestsMessage}</p>}
        {requestsLoaded && !requestsLoading && joinRequests.length === 0 && <p className="muted panel-note">No pending requests right now.</p>}
        {joinRequests.map((request) => {
          const userId = request.user?._id || request.user;
          const busy = reviewing && String(reviewing.userId) === String(userId);
          return <div className="moderator-row" key={request._id}>
            <span className="moderator-name">u/{request.user?.username || request.user}</span>
            <span className="request-buttons">
              <button className="primary" disabled={busy} onClick={() => reviewJoinRequest(request, "approved")}>{busy && reviewing.status === "approved" ? "Approving..." : "Approve"}</button>
              <button disabled={busy} onClick={() => reviewJoinRequest(request, "rejected")}>{busy && reviewing.status === "rejected" ? "Rejecting..." : "Reject"}</button>
            </span>
          </div>;
        })}
      </section>}
      {community.canViewContent ? <PostList
          community={community.name}
          toolbarExtra={<Link to={`/r/${community.name}/submit`} className="pill"><PlusIcon /> Create Post</Link>}
          emptyText={`No posts in r/${community.name} yet.`}
          canModerate={community.isModerator}
        /> : <div className="locked-card">
          <div className="locked-icon"><LockIcon size={30} /></div>
          <h3>r/{community.name} is private</h3>
          <p className="muted">Only approved members can see its posts. Ask to join and a moderator will review your request.</p>
          {community.hasPendingJoinRequest
            ? <p className="locked-pending">Request sent. You'll get in once a moderator approves it.</p>
            : <button className="primary" disabled={actionLoading} onClick={requestJoin}>{!user ? "Log in to request" : actionLoading ? "Sending..." : "Request to join"}</button>}
        </div>}
    </section>
    <aside className="community-sidebar card"><h3>About community</h3><p className="muted">{community.description || "No description yet."}</p><div className="stat"><strong>{community.memberCount}</strong><span>members</span></div><Link to="/" className="muted">Back to home</Link></aside>
  </div>;
}

export default CommunityPage;
