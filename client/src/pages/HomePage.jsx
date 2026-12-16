import { Link } from "react-router";
import PostList from "../components/PostList.jsx";
import { PlusIcon, SaveIcon } from "../components/Icons.jsx";

// The home feed: posts from the communities you joined
// (or from every community, if you're a guest or haven't joined any yet)
function HomePage() {
  return (
    <PostList
      feed="home"
      toolbarExtra={
        <>
          <Link to="/saved" className="pill"><SaveIcon /> Saved</Link>
          <Link to="/submit" className="pill"><PlusIcon /> Create Post</Link>
        </>
      }
    />
  );
}

export default HomePage;
