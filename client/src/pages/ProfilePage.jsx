import { useState, useEffect } from "react";
import { useParams } from "react-router";
import { api } from "../api.js";
import PostList from "../components/PostList.jsx";
import UserComments from "../components/UserComments.jsx";

function ProfilePage({ user }) {
  const { username } = useParams();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [saveError, setSaveError] = useState("");
  const [tab, setTab] = useState("posts");
  const [avatarError, setAvatarError] = useState("");

  useEffect(() => {
    api("/users/" + username)
      .then((data) => setProfile(data.user))
      .catch((err) => setError(err.message));
  }, [username]);

  if (error) return <p className="error">{error}</p>;
  if (!profile) return <p className="muted">Loading...</p>;

  const isMe = user && user.username === profile.username; 
  function startEditing() {
    setDisplayName(profile.displayName);
    setBio(profile.bio);
    setSaveError("");
    setEditing(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaveError("");

    try {
      const data = await api("/users/me", {
        method: "PUT",
        body: { displayName, bio },
      });
      setProfile(data.user);
      setEditing(false);
    } catch (err) {
      setSaveError(err.message);
    }
  }

  async function handleAvatar(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = ""; // forget the choice, so the same photo can be picked again

    setAvatarError("");
    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const data = await api("/users/me/avatar", {
        method: "POST",
        body: formData,
      });
      setProfile(data.user);
    } catch (err) {
      setAvatarError(err.message);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarError("");

    try {
      const data = await api("/users/me/avatar", { method: "DELETE" });
      setProfile(data.user);
    } catch (err) {
      setAvatarError(err.message);
    }
  }

  const cakeDay = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="profile-page">
      <div>
        <div className="profile-top">
          <div className="avatar">
            {profile.avatarUrl ? (
              <img className="avatar-img" src={profile.avatarUrl} alt="" />
            ) : (
              profile.username[0].toUpperCase()
            )}
          </div>
          <div>
            <h1 className="profile-name">{profile.displayName || profile.username}</h1>
            <p className="muted">u/{profile.username}</p>
            {isMe && (
              <label className="avatar-button">
                Change photo
                <input type="file" accept="image/png, image/jpeg, image/webp" onChange={handleAvatar} hidden />
              </label>
            )}
            {isMe && profile.avatarUrl && (
              <button onClick={handleRemoveAvatar}>Remove photo</button>
            )}
            {avatarError && <p className="error">{avatarError}</p>}
          </div>
        </div>

        <div className="profile-tabs">
          <span
            className={tab === "posts" ? "tab active" : "tab"}
            onClick={() => setTab("posts")}
          >Posts</span>
          <span
            className={tab === "comments" ? "tab active" : "tab"}
            onClick={() => setTab("comments")}
          >Comments</span>
        </div>

        {tab === "posts" ? (
          <PostList author={profile.username} emptyText={`u/${profile.username} hasn't posted yet`} />
        ) : (
          <UserComments username={profile.username} />
        )}
      </div>

      <aside className="card">
        {editing ? (
          <form onSubmit={handleSave}>
            <input
              className="auth-input"
              placeholder="Display name"
              maxLength={30}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <textarea
              className="auth-input profile-bio-input"
              placeholder="About (optional)"
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />

            {saveError && <p className="error">{saveError}</p>}

            <button className="auth-button" type="submit">Save</button>
            <button type="button" onClick={() => setEditing(false)}>Cancel</button>
          </form>
        ) : (
          <>
            <h2>{profile.displayName || profile.username}</h2>
            {profile.bio && <p>{profile.bio}</p>}
            <p className="muted">Cake day</p>
            <p>{cakeDay}</p>
            {isMe && <button onClick={startEditing}>Edit Profile</button>}
          </>
        )}
      </aside>
    </div>
  );
}

export default ProfilePage;
