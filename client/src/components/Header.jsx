import { Link, useNavigate } from "react-router";            
import { api } from "../api.js";                              

function Header({ user, setUser }) {                          
  const navigate = useNavigate();                             
  async function handleLogout() {                             
    try {
      await api("/auth/logout", { method: "POST" });
    } catch (err) {
      console.error(err);
    }
    setUser(null);
    navigate("/");
  }

  return (
    <header className="header">
      <Link to="/" className="logo">reddit</Link>

      <div className="header-right">
        {user ? (
          <>
            <Link to={`/user/${user.username}`}>u/{user.username}</Link>
            <button onClick={handleLogout}>Log Out</button>
          </>
        ) : (
          <Link to="/login" className="login-button">Log In</Link>
        )}
      </div>
    </header>
  );
}

export default Header;