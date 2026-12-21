import { api } from "./api.js";
import { useState, useEffect } from "react";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import { Routes, Route } from "react-router";
import Header from "./components/Header.jsx";
import HomePage from "./pages/HomePage.jsx";
import SearchResults from "./pages/SearchResults.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import ChatList from "./pages/ChatList.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import CreatePostPage from "./pages/CreatePostPage.jsx";
import PostPage from "./pages/PostPage.jsx";
import SavedPostsPage from "./pages/SavedPostsPage.jsx";
import CommunityPage from "./pages/CommunityPage.jsx";
import Sidebar from "./components/Sidebar.jsx";

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    api("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  return (
    <>
      <Header user={user} setUser={setUser} />
      <div className="app-shell">
        <Sidebar user={user} />
        <main className="page">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchResults user={user} />} />
            <Route path="/login" element={<LoginPage setUser={setUser} />} />
            <Route path="/register" element={<RegisterPage setUser={setUser} />} />
            <Route path="/user/:username" element={<ProfilePage user={user} />} />
            <Route path="/r/:name" element={<CommunityPage user={user} />} />
            <Route path="/submit" element={<CreatePostPage />} />
            <Route path="/r/:name/submit" element={<CreatePostPage />} />
            <Route path="/r/:name/comments/:postId" element={<PostPage />} />
            <Route path="/saved" element={<SavedPostsPage />} />
            <Route path="/chat" element={<ChatList />} />
            <Route path="/chat/:userId" element={<ChatPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </>
  );
}

export default App;