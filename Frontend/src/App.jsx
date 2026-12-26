import { useEffect, useState } from "react";
import { Home, LogIn, LogOut, Moon, PlusSquare, Search, Sun, User, X } from "lucide-react";
import { api, getStoredToken, setStoredToken } from "./api";
import AuthModal from "./components/AuthModal";
import CreatePostBox from "./components/CreatePostBox";
import PostCard from "./components/PostCard";

export default function App() {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalPosts, setTotalPosts] = useState(0);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState("");
  const [filter, setFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [theme, setTheme] = useState("dark");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("signin");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    async function bootstrap() {
      const token = getStoredToken();
      if (token) {
        try {
          const meRes = await api.getMe();
          setUser(meRes.data);
        } catch {
          setStoredToken(null);
        }
      }
      await loadPosts(1, false, "all", "");
    }

    bootstrap();
  }, []);

  function buildFilterParams(targetFilter, targetSearch, currentUser = user) {
    const params = {};
    if (targetSearch) params.q = targetSearch;
    if (targetFilter === "most_liked") params.sort = "most_liked";
    if (targetFilter === "most_commented") params.sort = "most_commented";
    if (targetFilter === "media") params.media = true;
    if (targetFilter === "mine" && currentUser) params.userId = currentUser._id;
    return params;
  }

  async function loadPosts(targetPage = 1, append = false, targetFilter = filter, targetSearch = searchQuery, currentUser = user) {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoadingFeed(true);
    }
    setFeedError("");

    try {
      const response = await api.getPosts(
        targetPage,
        8,
        buildFilterParams(targetFilter, targetSearch, currentUser)
      );
      setPosts((prev) => (append ? [...prev, ...response.posts] : response.posts));
      setPage(response.pagination.page);
      setHasMore(response.pagination.hasMore);
      setTotalPosts(response.pagination.totalPosts);
    } catch (err) {
      setFeedError(err.message);
    } finally {
      setLoadingFeed(false);
      setLoadingMore(false);
    }
  }

  function handleChangeFilter(nextFilter) {
    setFilter(nextFilter);
    loadPosts(1, false, nextFilter, searchQuery);
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    const trimmed = searchInput.trim();
    setSearchQuery(trimmed);
    loadPosts(1, false, filter, trimmed);
  }

  function clearSearch() {
    setSearchInput("");
    setSearchQuery("");
    loadPosts(1, false, filter, "");
  }

  function openAuth(mode = "signin") {
    setAuthMode(mode);
    setAuthModalOpen(true);
  }

  async function handleSignOut() {
    try {
      await api.signout();
    } catch {
    }
    setStoredToken(null);
    setUser(null);
    if (filter === "mine") {
      setFilter("all");
      loadPosts(1, false, "all", searchQuery, null);
    }
  }

  function handlePostCreated(newPost) {
    if (filter === "all" || filter === "mine" || (filter === "media" && newPost.image)) {
      setPosts((prev) => [newPost, ...prev]);
      setTotalPosts((prev) => prev + 1);
    } else {
      setFilter("all");
      loadPosts(1, false, "all", searchQuery);
    }
  }

  function handlePostUpdated(updatedPost) {
    setPosts((prev) =>
      prev.map((item) => (item._id === updatedPost._id ? updatedPost : item))
    );
  }

  function handlePostDeleted(postId) {
    setPosts((prev) => prev.filter((item) => item._id !== postId));
    setTotalPosts((prev) => Math.max(prev - 1, 0));
  }

  function scrollToComposer() {
    if (!user) {
      openAuth("signin");
      return;
    }
    document.getElementById("create-post-section")?.scrollIntoView({ behavior: "smooth" });
    document.getElementById("post-content-input")?.focus();
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <h1>Social</h1>
            <span className="count-pill">{totalPosts} posts</span>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-circle-btn"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {user ? (
              <>
                <span className="user-pill">@{user.username}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut}>
                  <LogOut size={15} />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openAuth("signin")}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => openAuth("signup")}
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="feed-container">
        <search>
          <form className="search-bar" onSubmit={handleSearchSubmit}>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search users, posts..."
              aria-label="Search users and posts"
            />
            {searchQuery && (
              <button
                type="button"
                className="icon-btn"
                aria-label="Clear search"
                onClick={clearSearch}
              >
                <X size={16} />
              </button>
            )}
            <button type="submit" className="search-submit-btn" aria-label="Search">
              <Search size={17} />
            </button>
          </form>
        </search>

        <CreatePostBox
          user={user}
          filter={filter}
          onChangeFilter={handleChangeFilter}
          onPostCreated={handlePostCreated}
          onRequireAuth={() => openAuth("signin")}
        />

        <div className="filter-bar" role="tablist" aria-label="Feed filters">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            className={`filter-pill ${filter === "all" ? "active" : ""}`}
            onClick={() => handleChangeFilter("all")}
          >
            All Post
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "most_liked"}
            className={`filter-pill ${filter === "most_liked" ? "active" : ""}`}
            onClick={() => handleChangeFilter("most_liked")}
          >
            Most Liked
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "most_commented"}
            className={`filter-pill ${filter === "most_commented" ? "active" : ""}`}
            onClick={() => handleChangeFilter("most_commented")}
          >
            Most Commented
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "media"}
            className={`filter-pill ${filter === "media" ? "active" : ""}`}
            onClick={() => handleChangeFilter("media")}
          >
            Photos
          </button>
          {user && (
            <button
              type="button"
              role="tab"
              aria-selected={filter === "mine"}
              className={`filter-pill ${filter === "mine" ? "active" : ""}`}
              onClick={() => handleChangeFilter("mine")}
            >
              My Posts
            </button>
          )}
        </div>

        {feedError && (
          <div className="card error-banner" role="alert">
            <p>{feedError}</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadPosts(1, false)}
            >
              Retry
            </button>
          </div>
        )}

        {loadingFeed ? (
          <div className="feed-loading">
            <div className="card skeleton-card" />
            <div className="card skeleton-card" />
          </div>
        ) : posts.length === 0 ? (
          <div className="card empty-feed">
            <h3>No posts found</h3>
            <p>
              {searchQuery
                ? `No posts matched "${searchQuery}".`
                : "Be the first to share a thought or image with everyone."}
            </p>
          </div>
        ) : (
          <div className="posts-list">
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                currentUser={user}
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
                onRequireAuth={() => openAuth("signin")}
              />
            ))}
          </div>
        )}

        {hasMore && !loadingFeed && (
          <div className="pagination-wrap">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loadingMore}
              onClick={() => loadPosts(page + 1, true)}
            >
              {loadingMore ? "Loading..." : "Load more posts"}
            </button>
          </div>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Bottom navigation">
        <button
          type="button"
          className={`bottom-nav-item ${filter === "all" ? "active" : ""}`}
          onClick={() => {
            handleChangeFilter("all");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <Home size={20} />
          <span>Social</span>
        </button>
        <button type="button" className="bottom-nav-item" onClick={scrollToComposer}>
          <PlusSquare size={20} />
          <span>Create</span>
        </button>
        {user ? (
          <button
            type="button"
            className={`bottom-nav-item ${filter === "mine" ? "active" : ""}`}
            onClick={() => handleChangeFilter("mine")}
          >
            <User size={20} />
            <span>@{user.username}</span>
          </button>
        ) : (
          <button type="button" className="bottom-nav-item" onClick={() => openAuth("signin")}>
            <LogIn size={20} />
            <span>Sign In</span>
          </button>
        )}
      </nav>

      <AuthModal
        open={authModalOpen}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(loggedInUser) => setUser(loggedInUser)}
      />
    </div>
  );
}
