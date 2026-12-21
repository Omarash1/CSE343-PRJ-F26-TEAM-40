import { api } from "./api.js";
import { useState, useEffect } from "react";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import { Routes, Route } from "react-router";
import Header from "./components/Header.jsx";
import HomePage from "./pages/HomePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";

// Each member adds the routes for their own pages here, e.g.
//   <Route path="/r/:name" element={<CommunityPage />} />          Member 4
//   <Route path="/r/:name/comments/:postId" element={<PostPage />} />  Member 2
//   <Route path="/search" element={<SearchPage />} />              Member 5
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
      <main className="page">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage setUser={setUser} />} />
          <Route path="/register" element={<RegisterPage setUser={setUser} />} />
          <Route path="/user/:username" element={<ProfilePage user={user} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
