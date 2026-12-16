import { useState } from "react";
import { ChevronDownIcon } from "./Icons.jsx";

const SORTS = [
  { value: "hot", label: "Hot" },
  { value: "new", label: "New" },
  { value: "top", label: "Top" },
];

// For "Top": how far back to look
const TIME_RANGES = [
  { value: "hour", label: "Now" },
  { value: "day", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "year", label: "This Year" },
  { value: "all", label: "All Time" },
];

// Reddit-style "Hot ▾" dropdown (and "Today ▾" when sorting by Top)
function SortMenu({ sort, t, onChange }) {
  return (
    <>
      <Dropdown options={SORTS} value={sort} onSelect={(value) => onChange(value, t)} />
      {sort === "top" && (
        <Dropdown options={TIME_RANGES} value={t} onSelect={(value) => onChange(sort, value)} />
      )}
    </>
  );
}

function Dropdown({ options, value, onSelect }) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <div className="menu-wrap">
      <button className="sort-button" onClick={() => setOpen(!open)} aria-haspopup="listbox">
        {current.label} <ChevronDownIcon size={14} />
      </button>
      {open && (
        <div className="menu" role="listbox" onMouseLeave={() => setOpen(false)}>
          <div className="menu-title">Sort by</div>
          {options.map((o) => (
            <button
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={o.value === value ? "selected" : ""}
              onClick={() => { onSelect(o.value); setOpen(false); }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default SortMenu;
