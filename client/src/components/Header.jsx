import { Link } from "react-router";

// Placeholder header. Member 4 owns the real header + sidebar layout,
// Member 5 adds the search bar, Member 1 adds log in / profile buttons.
function Header() {
  return (
    <header className="header">
      <Link to="/" className="logo">reddit</Link>
    </header>
  );
}

export default Header;
