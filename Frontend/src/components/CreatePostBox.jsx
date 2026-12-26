import { useRef, useState } from "react";
import { ImagePlus, Link2, Send, X } from "lucide-react";
import { api } from "../api";
import { compressImageFile } from "../utils/helpers";

export default function CreatePostBox({ user, filter, onChangeFilter, onPostCreated, onRequireAuth }) {
  const fileInputRef = useRef(null);
  const [postContent, setPostContent] = useState("");
  const [image, setImage] = useState("");
  const [showUrlField, setShowUrlField] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleFileSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const compressed = await compressImageFile(file);
      setImage(compressed);
      setShowUrlField(false);
      setUrlInput("");
    } catch (err) {
      setError(err.message);
    } finally {
      event.target.value = "";
    }
  }

  function handleApplyUrl() {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setImage(trimmed);
    setShowUrlField(false);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }

    const trimmedText = postContent.trim();
    const trimmedImage = image.trim();
    if (!trimmedText && !trimmedImage) {
      setError("Write something or attach an image to post.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const response = await api.createPost({
        postContent: trimmedText,
        image: trimmedImage || null,
      });
      setPostContent("");
      setImage("");
      setUrlInput("");
      setShowUrlField(false);
      onPostCreated(response.post);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="create-post-section" className="card composer-card" aria-label="Create Post">
      <div className="composer-header">
        <h2 className="composer-title">Create Post</h2>
        <div className="composer-scope">
          <button
            type="button"
            className={`scope-pill ${filter === "all" ? "active" : ""}`}
            onClick={() => onChangeFilter("all")}
          >
            All Posts
          </button>
          {user && (
            <button
              type="button"
              className={`scope-pill ${filter === "mine" ? "active" : ""}`}
              onClick={() => onChangeFilter("mine")}
            >
              My Posts
            </button>
          )}
        </div>
      </div>

      {!user ? (
        <div className="composer-guest-inner">
          <p>Sign in or create an account to post updates, photos, likes, and comments.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={onRequireAuth}>
            Sign In to Post
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <textarea
            id="post-content-input"
            name="postContent"
            rows={3}
            maxLength={2000}
            value={postContent}
            onChange={(e) => {
              setPostContent(e.target.value);
              if (error) setError("");
            }}
            placeholder="What's on your mind?"
          />

          {showUrlField && (
            <div className="image-url-row">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Paste image URL (https://...)"
                aria-label="Image URL"
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleApplyUrl}>
                Attach
              </button>
            </div>
          )}

          {image && (
            <div className="image-preview-wrap">
              <img src={image} alt="Selected upload preview" className="image-preview" />
              <button
                type="button"
                className="remove-img-btn"
                aria-label="Remove image"
                onClick={() => setImage("")}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}

          <div className="composer-actions">
            <div className="composer-tools">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="visually-hidden"
                onChange={handleFileSelect}
              />
              <button
                type="button"
                className="tool-icon-btn"
                aria-label="Upload photo"
                title="Upload photo"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus size={19} />
                <span>Photo</span>
              </button>
              <button
                type="button"
                className="tool-icon-btn"
                aria-label="Attach image URL"
                title="Attach image URL"
                onClick={() => setShowUrlField((prev) => !prev)}
              >
                <Link2 size={19} />
                <span>URL</span>
              </button>
            </div>

            <button type="submit" className="btn btn-post" disabled={submitting}>
              <Send size={15} />
              <span>{submitting ? "Posting..." : "Post"}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
