import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import "../styles/searchbar.css";

export default function SearchBar() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [value, setValue] = useState("");

  // Press "/" anywhere to jump to the search bar
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = value.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit} role="search">
      <svg className="search-bar__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="15.5" y1="15.5" x2="20" y2="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>       
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search communities and people"
        aria-label="Search"
      />
      <kbd className="search-bar__hint">/</kbd>
      <button type="submit" className="search-bar__btn">Search</button>
    </form>
  );
}







//svg ai