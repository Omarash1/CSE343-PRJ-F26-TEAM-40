import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { api, apiUpload } from "../api.js";
import { postUrl } from "../components/PostCard.jsx";
import { TextIcon, ImageIcon, LinkIcon } from "../components/Icons.jsx";
import "../styles/posts.css";

const TABS = [
  { value: "text", label: "Text", icon: TextIcon },
  { value: "image", label: "Images", icon: ImageIcon },
  { value: "link", label: "Link", icon: LinkIcon },
];
const TITLE_MAX = 300;

// Reddit's "Create post" page.
// /submit            -> the user types the community
// /r/gaming/submit   -> the community is already filled in
function CreatePostPage() {
  const { name } = useParams();
  const navigate = useNavigate();

  const [community, setCommunity] = useState(name ?? "");
  const [type, setType] = useState("text");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [communities, setCommunities] = useState([]);

  // Community names to suggest while typing (Member 4's GET /api/communities).
  // If that route isn't available yet, the user can still type a name.
  useEffect(() => {
    api("/communities")
      .then((list) => setCommunities(list.filter((c) => !c.isPrivate || c.isMember)))
      .catch(() => setCommunities([]));
  }, []);

  // The Post button only works when everything needed for this type is filled in
  const canPost =
    community.trim() &&
    title.trim() &&
    (type !== "image" || imageUrl) &&
    (type !== "link" || linkUrl.trim()) &&
    !uploading &&
    !posting;

  async function submit(e) {
    e.preventDefault();
    if (!canPost) return;
    setPosting(true);
    setError("");
    try {
      const post = await api("/posts", {
        method: "POST",
        body: { title, communityId: community.trim(), type, body, imageUrl, linkUrl: linkUrl.trim() },
      });
      navigate(postUrl(post)); // go to the new post's page
    } catch (err) {
      setError(err.message);
      setPosting(false);
    }
  }

  return (
    <div className="create-page">
      <h1>Create post</h1>

      <form onSubmit={submit}>
        <label className="community-picker">
          <span className="community-avatar">r/</span>
          <input
            value={community}
            onChange={(e) => setCommunity(e.target.value.replace(/^r\//, ""))}
            placeholder="Select a community"
            aria-label="Community"
            list="community-options"
          />
          <datalist id="community-options">
            {communities.map((c) => <option key={c._id} value={c.name} />)}
          </datalist>
        </label>

        <div className="tabs" role="tablist">
          {TABS.map(({ value, label, icon: Icon }) => (
            <button
              type="button"
              key={value}
              role="tab"
              aria-selected={type === value}
              className={type === value ? "tab active" : "tab"}
              onClick={() => setType(value)}
            >
              <Icon /> {label}
            </button>
          ))}
        </div>

        <div className="field">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value.slice(0, TITLE_MAX))}
            placeholder="Title*"
            aria-label="Title"
          />
          <span className="counter">{title.length}/{TITLE_MAX}</span>
        </div>

        {type === "text" && (
          <textarea
            className="field-box"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Body text (optional)"
            rows={8}
          />
        )}

        {type === "image" && (
          <ImageUploader
            imageUrl={imageUrl}
            onUploaded={setImageUrl}
            uploading={uploading}
            setUploading={setUploading}
            setError={setError}
          />
        )}

        {type === "link" && (
          <input
            className="field-box"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="Link URL*"
            type="url"
          />
        )}

        {error && <p className="error">{error}</p>}

        <div className="form-buttons">
          <button type="button" className="pill" onClick={() => navigate(-1)}>Cancel</button>
          <button type="submit" className="pill primary" disabled={!canPost}>
            {posting ? "Posting..." : "Post"}
          </button>
        </div>
      </form>
    </div>
  );
}

// Drag and drop (or click) an image. It's uploaded right away and a preview is shown.
function ImageUploader({ imageUrl, onUploaded, uploading, setUploading, setError }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  async function upload(file) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("image", file); // "image" = the field name multer expects
      const data = await apiUpload("/posts/images", formData);
      onUploaded(data.imageUrl);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  if (imageUrl) {
    return (
      <div className="upload-preview">
        <img src={imageUrl} alt="Your upload" />
        <button type="button" className="pill" onClick={() => onUploaded("")}>Remove</button>
      </div>
    );
  }

  return (
    <div
      className={dragging ? "dropzone dragging" : "dropzone"}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); upload(e.dataTransfer.files[0]); }}
    >
      {uploading ? (
        <span className="spinner" />
      ) : (
        <>
          <span>Drag and drop or upload media</span>
          <button type="button" className="pill" onClick={() => inputRef.current.click()}>
            <ImageIcon /> Upload
          </button>
        </>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png, image/jpeg, image/gif, image/webp"
        hidden
        onChange={(e) => upload(e.target.files[0])}
      />
    </div>
  );
}

export default CreatePostPage;
