import { useEffect, useId, useRef, useState } from "react";
import { Heart, MessageCircle, Send, Trash2, Users, X } from "lucide-react";
import { api } from "../api";
import { formatRelativeTime } from "../utils/helpers";

export default function PostCard({ post, currentUser, onPostUpdated, onPostDeleted, onRequireAuth }) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [liking, setLiking] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const likesDialogRef = useRef(null);
  const likesTitleId = useId();

  const likes = post.likes || [];
  const comments = post.comments || [];
  const isLikedByMe = Boolean(
    currentUser && likes.some((item) => item.userId === currentUser._id)
  );
  const isOwner = Boolean(currentUser && post.userId === currentUser._id);

  useEffect(() => {
    const dialog = likesDialogRef.current;
    if (!dialog) return;
    if (showLikesModal && !dialog.open) {
      dialog.showModal();
    } else if (!showLikesModal && dialog.open) {
      dialog.close();
    }
  }, [showLikesModal]);

  async function handleLike() {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (liking) return;

    const optimisticLikes = isLikedByMe
      ? likes.filter((item) => item.userId !== currentUser._id)
      : [...likes, { userId: currentUser._id, username: currentUser.username }];

    onPostUpdated({ ...post, likes: optimisticLikes });
    setLiking(true);

    try {
      const response = await api.toggleLike(post._id);
      onPostUpdated(response.post);
    } catch {
      onPostUpdated(post);
    } finally {
      setLiking(false);
    }
  }

  async function handleAddComment(event) {
    event.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }

    const trimmed = commentText.trim();
    if (!trimmed || commenting) return;

    const tempComment = {
      _id: `temp-${Date.now()}`,
      userId: currentUser._id,
      username: currentUser.username,
      text: trimmed,
      createdAt: new Date().toISOString(),
    };

    onPostUpdated({ ...post, comments: [...comments, tempComment] });
    setCommentText("");
    setCommenting(true);

    try {
      const response = await api.addComment(post._id, trimmed);
      onPostUpdated(response.post);
    } catch {
      onPostUpdated(post);
      setCommentText(trimmed);
    } finally {
      setCommenting(false);
    }
  }

  async function handleDelete() {
    if (!isOwner || deleting) return;
    setDeleting(true);
    try {
      await api.deletePost(post._id);
      onPostDeleted(post._id);
    } finally {
      setDeleting(false);
    }
  }

  function formatLikesSummary() {
    if (likes.length === 0) return "";
    if (likes.length === 1) return `Liked by ${likes[0].username}`;
    if (likes.length === 2) return `Liked by ${likes[0].username} and ${likes[1].username}`;
    return `Liked by ${likes[0].username}, ${likes[1].username} and ${likes.length - 2} more`;
  }

  return (
    <article className="card post-card">
      <header className="post-header">
        <div className="post-author">
          <div className="avatar">{post.username.slice(0, 2).toUpperCase()}</div>
          <div>
            <div className="author-name">@{post.username}</div>
            <time className="post-time" dateTime={post.createdAt}>
              {formatRelativeTime(post.createdAt)}
            </time>
          </div>
        </div>

        {isOwner && (
          <button
            type="button"
            className="icon-btn danger"
            aria-label="Delete post"
            onClick={handleDelete}
            disabled={deleting}
          >
            <Trash2 size={17} />
          </button>
        )}
      </header>

      {post.postContent && <p className="post-body">{post.postContent}</p>}

      {post.image && (
        <div className="post-media">
          <img src={post.image} alt={`Post by ${post.username}`} loading="lazy" />
        </div>
      )}

      {likes.length > 0 && (
        <button
          type="button"
          className="likes-summary"
          onClick={() => setShowLikesModal(true)}
        >
          <Users size={14} />
          <span>{formatLikesSummary()}</span>
        </button>
      )}

      <div className="post-actions">
        <button
          type="button"
          className={`action-btn ${isLikedByMe ? "liked" : ""}`}
          onClick={handleLike}
          aria-pressed={isLikedByMe}
        >
          <Heart size={18} fill={isLikedByMe ? "currentColor" : "none"} />
          <span>
            {likes.length} {likes.length === 1 ? "Like" : "Likes"}
          </span>
        </button>

        <button
          type="button"
          className="action-btn"
          aria-expanded={showComments}
          onClick={() => setShowComments((prev) => !prev)}
        >
          <MessageCircle size={18} />
          <span>
            {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
          </span>
        </button>
      </div>

      {showComments && (
        <div className="comments-section">
          <form className="comment-form" onSubmit={handleAddComment}>
            <input
              type="text"
              value={commentText}
              maxLength={500}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={currentUser ? "Write a comment..." : "Sign in to write a comment"}
              aria-label="Write a comment"
              onFocus={() => {
                if (!currentUser) onRequireAuth();
              }}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={commenting || !commentText.trim()}
              aria-label="Send comment"
            >
              <Send size={15} />
            </button>
          </form>

          {comments.length === 0 ? (
            <p className="empty-comments">No comments yet. Be the first to reply.</p>
          ) : (
            <ul className="comments-list">
              {comments.map((comment) => (
                <li key={comment._id} className="comment-item">
                  <div className="avatar avatar-sm">
                    {comment.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="comment-bubble">
                    <div className="comment-meta">
                      <strong>@{comment.username}</strong>
                      <span>{formatRelativeTime(comment.createdAt)}</span>
                    </div>
                    <p>{comment.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <dialog
        ref={likesDialogRef}
        className="modal-dialog modal-sm"
        aria-labelledby={likesTitleId}
        onClose={() => setShowLikesModal(false)}
        onClick={(e) => {
          const rect = likesDialogRef.current?.getBoundingClientRect();
          if (
            rect &&
            (e.clientX < rect.left ||
              e.clientX > rect.right ||
              e.clientY < rect.top ||
              e.clientY > rect.bottom)
          ) {
            setShowLikesModal(false);
          }
        }}
      >
        <div className="modal-card">
          <div className="modal-header">
            <h1 id={likesTitleId} className="modal-title">
              Liked by ({likes.length})
            </h1>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close likes list"
              onClick={() => setShowLikesModal(false)}
            >
              <X size={18} />
            </button>
          </div>
          <ul className="likes-modal-list">
            {likes.map((like) => (
              <li key={like.userId} className="likes-modal-item">
                <div className="avatar avatar-sm">
                  {like.username.slice(0, 2).toUpperCase()}
                </div>
                <span>@{like.username}</span>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </article>
  );
}
