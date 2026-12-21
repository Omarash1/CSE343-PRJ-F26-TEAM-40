import { Link } from "react-router";
import SearchBar from "./SearchBar.jsx";


function Header() {
  return (
    <header className="header">
      <Link to="/" className="logo">reddit</Link>
      <SearchBar />
    </header>
  );
}

export default Header;