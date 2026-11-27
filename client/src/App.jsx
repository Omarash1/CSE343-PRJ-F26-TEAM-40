import { Routes, Route } from "react-router";
import Header from "./components/Header.jsx";
import HomePage from "./pages/HomePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

// Each member adds the routes for their own pages here, e.g.
//   <Route path="/r/:name" element={<CommunityPage />} />          Member 4
//   <Route path="/r/:name/comments/:postId" element={<PostPage />} />  Member 2
//   <Route path="/search" element={<SearchPage />} />              Member 5
function App() {
  return (
    <>
      <Header />
      <main className="page">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
