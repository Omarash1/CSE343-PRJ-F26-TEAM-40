import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from "../api.js";
import SearchBar from "./SearchBar.jsx";
import NotificationBell from "./NotificationBell.jsx";
import { ChatIcon } from "./Icons.jsx";

// Top bar: logo (everyone), search (Member 5), create community (Member 4),
// log in / profile / log out (Member 1), messages and the notification bell (Member 5)
function Header({ user, setUser }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch (err) {
      console.error(err);
    }
    setUser(null);
    navigate("/");
  }

  async function createCommunity(event) {
    event.preventDefault();
    setError("");
    try {
      const community = await api("/communities", { method: "POST", body: { name, description, isPrivate } });
      setOpen(false);
      window.location.href = `/r/${community.name}`;
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <header className="header">
      <Link to="/" className="logo">reddit<span>.</span></Link>
      <SearchBar />

      <div className="header-right">
        {user ? (
          <>
            <button className="create-button" onClick={() => setOpen(true)}>Create community</button>
            <Link to="/chat" className="header-icon" aria-label="Messages" title="Messages"><ChatIcon size={20} /></Link>
            <NotificationBell key={user.id} />
            <Link to={`/user/${user.username}`} className="header-user">u/{user.username}</Link>
            <button onClick={handleLogout}>Log Out</button>
          </>
        ) : (
          <Link to="/login" className="login-button">Log In</Link>
        )}
      </div>

      {open && <div className="modal-backdrop" onClick={() => setOpen(false)}>
        <form className="modal card" onSubmit={createCommunity} onClick={(event) => event.stopPropagation()}>
          <div className="modal-heading"><h2>Create a community</h2><button type="button" onClick={() => setOpen(false)}>×</button></div>
          <label>Name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="community-name" required /></label>
          <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows="3" /></label>
          <label className="checkbox"><input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} /> Private community</label>
          {error && <p className="error">{error}</p>}
          <button className="primary" type="submit">Create community</button>
        </form>
      </div>}
    </header>
  );
}

export default Header;
