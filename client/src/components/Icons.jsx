// Small outline icons drawn with SVG, sized like Reddit's (16-20px).
// Every icon uses currentColor, so it takes the text color of its button.
function Icon({ size = 16, children, ...props }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {children}
    </svg>
  );
}

export const UpIcon = (p) => <Icon {...p}><path d="M10 3 3.5 10H7v6.5h6V10h3.5z" /></Icon>;
export const DownIcon = (p) => <Icon {...p}><path d="M10 17 3.5 10H7V3.5h6V10h3.5z" /></Icon>;
export const CommentIcon = (p) => <Icon {...p}><path d="M10 3c4 0 7 2.7 7 6.2s-3 6.2-7 6.2c-.9 0-1.8-.1-2.6-.4L3.5 17l1-3.4C3.6 12.5 3 11 3 9.2 3 5.7 6 3 10 3z" /></Icon>;
export const ShareIcon = (p) => <Icon {...p}><path d="M11 4h5v5M16 4l-7 7M14 12v3.5H4.5V6H8" /></Icon>;
export const SaveIcon = (p) => <Icon {...p}><path d="M5.5 3h9v14L10 13.5 5.5 17z" /></Icon>;
export const MoreIcon = (p) => <Icon {...p}><circle cx="4.5" cy="10" r=".9" /><circle cx="10" cy="10" r=".9" /><circle cx="15.5" cy="10" r=".9" /></Icon>;
export const ChevronDownIcon = (p) => <Icon {...p}><path d="m5 8 5 5 5-5" /></Icon>;
export const BackIcon = (p) => <Icon {...p}><path d="M16 10H4m5-5-5 5 5 5" /></Icon>;
export const TextIcon = (p) => <Icon {...p}><path d="M4 5h12M4 10h12M4 15h7" /></Icon>;
export const ImageIcon = (p) => <Icon {...p}><rect x="3" y="4" width="14" height="12" rx="2" /><circle cx="7.5" cy="8.5" r="1.3" /><path d="m3.5 14.5 4-4 3 3 2-2 4 4" /></Icon>;
export const LinkIcon = (p) => <Icon {...p}><path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9" /></Icon>;
export const EditIcon = (p) => <Icon {...p}><path d="M12.5 4.5 15.5 7.5 7 16H4v-3z" /></Icon>;
export const TrashIcon = (p) => <Icon {...p}><path d="M4 6h12M8 6V4h4v2M5.5 6l.8 10h7.4l.8-10" /></Icon>;
export const PlusIcon = (p) => <Icon {...p}><path d="M10 4v12M4 10h12" /></Icon>;
export const BellIcon = (p) => <Icon {...p}><path d="M5 14V9a5 5 0 0 1 10 0v5l1.5 2h-13zM8.5 16.5a1.5 1.5 0 0 0 3 0" /></Icon>;
export const ChatIcon = (p) => <Icon {...p}><path d="M4 4.5h12a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z" /></Icon>;
export const LockIcon = (p) => <Icon {...p}><rect x="4.5" y="9" width="11" height="8" rx="1.5" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></Icon>;
