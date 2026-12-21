import PostList from "../components/PostList.jsx";
import "../styles/posts.css";

// The posts you saved, newest saved first (like Reddit's "Saved" tab)
function SavedPostsPage() {
  return (
    <div className="feed">
      <h1 className="page-title">Saved posts</h1>
      <PostList source="/posts/saved" sortable={false} emptyText="Posts you save will show up here." />
    </div>
  );
}

export default SavedPostsPage;
