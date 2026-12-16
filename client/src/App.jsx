import { Routes, Route } from "react-router";
import Header from "./components/Header.jsx";
import HomePage from "./pages/HomePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import CreatePostPage from "./pages/CreatePostPage.jsx";
import PostPage from "./pages/PostPage.jsx";
import SavedPostsPage from "./pages/SavedPostsPage.jsx";

// Each member adds the routes for their own pages here, e.g.
//   <Route path="/r/:name" element={<CommunityPage />} />          Member 4
//   <Route path="/search" element={<SearchPage />} />              Member 5
function App() {
  return (
    <>
      <Header />
      <main className="page">
        <Routes>
          <Route path="/" element={<HomePage />} />
          {/* Member 2: posts */}
          <Route path="/submit" element={<CreatePostPage />} />
          <Route path="/r/:name/submit" element={<CreatePostPage />} />
          <Route path="/r/:name/comments/:postId" element={<PostPage />} />
          <Route path="/saved" element={<SavedPostsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
