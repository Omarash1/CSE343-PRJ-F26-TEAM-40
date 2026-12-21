import { useState, useEffect } from "react";
import { useParams } from "react-router";
import { api } from "../api.js";

function ProfilePage({ user }) {
  const { username } = useParams();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [saveError, setSaveError] = useState("");
  const [tab, setTab] = useState("posts");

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

  const cakeDay = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="profile-page">
      <div>
        <div className="profile-top">
          <div className="avatar">{profile.username[0].toUpperCase()}</div>
          <div>
            <h1 className="profile-name">{profile.displayName || profile.username}</h1>
            <p className="muted">u/{profile.username}</p>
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
          <p className="muted">u/{profile.username} hasn't posted yet</p>
        ) : (
          <p className="muted">u/{profile.username} hasn't commented yet</p>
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
