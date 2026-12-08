import { useState } from "react";
import { Link } from "react-router";
import { api } from "../api.js";

// Placeholder header. Member 4 owns the real header + sidebar layout,
// Member 5 adds the search bar, Member 1 adds log in / profile buttons.
function Header() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [error, setError] = useState("");

  async function createCommunity(event) {
    event.preventDefault();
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
      <button className="create-button" onClick={() => setOpen(true)}>Create community</button>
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
