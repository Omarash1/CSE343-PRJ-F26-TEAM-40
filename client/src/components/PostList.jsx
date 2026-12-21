import { Fragment, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { api } from "../api.js";
import PostCard from "./PostCard.jsx";
import SortMenu from "./SortMenu.jsx";

const PAGE_SIZE = 10;
const VALID_SORTS = ["hot", "new", "top"];

// A list of posts that loads more as you scroll down (infinite scroll).
//   Home feed:       <PostList feed="home" />
//   Community page:  <PostList community="gaming" />      (Member 4)
//   Profile page:    <PostList author="shahd" />          (Member 1)
//   Saved posts:     <PostList source="/posts/saved" sortable={false} />
// The sort is kept in the URL (?sort=top&t=week), so refreshing or sharing keeps it.
function PostList({ source = "/posts", feed, community, author, sortable = true, toolbarExtra = null, emptyText, canModerate = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const sort = VALID_SORTS.includes(searchParams.get("sort")) ? searchParams.get("sort") : "hot";
  const t = searchParams.get("t") || "day";

  const [posts, setPosts] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestId = useRef(0);    // which request is the latest one
  const bottomRef = useRef(null); // an empty div at the end of the list

  // Loads one page. cursor = null means "first page".
  async function loadPage(cursor) {
    const id = ++requestId.current;
    setLoading(true);
    setError("");

    const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
    if (sortable) params.set("sort", sort);
    if (sortable && sort === "top") params.set("t", t);
    if (feed) params.set("feed", feed);
    if (community) params.set("community", community);
    if (author) params.set("author", author);
    if (cursor) params.set("cursor", cursor);

    try {
      const data = await api(`${source}?${params}`);
      if (id !== requestId.current) return; // the user changed the sort meanwhile: ignore this old answer
      setPosts((old) => (cursor ? [...old, ...data.items] : data.items));
      setNextCursor(data.nextCursor);
      setHasMore(Boolean(data.nextCursor));
    } catch (err) {
      if (id === requestId.current) setError(err.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  // Start again from the first page whenever what we're listing changes
  useEffect(() => {
    setPosts([]);
    setNextCursor(null);
    setHasMore(true);
    loadPage(null);
  }, [source, feed, community, author, sort, t]);

  // When the empty div at the bottom comes into view, load the next page
  useEffect(() => {
    const bottom = bottomRef.current;
    if (!bottom || !hasMore || loading || error || !nextCursor) return;

    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadPage(nextCursor); },
      { rootMargin: "600px" } // start loading a bit before the user reaches the end
    );
    observer.observe(bottom);
    return () => observer.disconnect();
  }, [nextCursor, hasMore, loading, error]);

  function changeSort(newSort, newT) {
    const params = { sort: newSort };
    if (newSort === "top") params.t = newT;
    setSearchParams(params);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="feed">
      {(sortable || toolbarExtra) && (
        <div className="feed-toolbar">
          {sortable && <SortMenu sort={sort} t={t} onChange={changeSort} />}
          <div className="toolbar-spacer" />
          {toolbarExtra}
        </div>
      )}

      {posts.map((post) => (
        <Fragment key={post._id}>
          <hr className="post-divider" />
          <PostCard
            post={post}
            showCommunity={!community}
            canModerate={canModerate}
            onRemoved={(id) => setPosts((current) => current.filter((item) => item._id !== id))}
          />
        </Fragment>
      ))}

      <div ref={bottomRef} />

      {loading && <div className="feed-status"><span className="spinner" /></div>}

      {error && (
        <div className="feed-status">
          <p className="error">{error}</p>
          <button className="pill" onClick={() => loadPage(nextCursor)}>Try again</button>
        </div>
      )}

      {!loading && !error && posts.length === 0 && (
        <div className="feed-status">
          <h3>No posts yet</h3>
          <p>{emptyText ?? "Be the first to post here."}</p>
        </div>
      )}

      {!loading && !error && posts.length > 0 && !hasMore && (
        <div className="feed-status small">You've reached the end</div>
      )}
    </div>
  );
}

export default PostList;
