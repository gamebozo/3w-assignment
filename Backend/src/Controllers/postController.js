const express = require("express");
const Post = require("../Models/postModel");
const authMiddleware = require("../Middlewares/authMiddleware");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const skip = (page - 1) * limit;
    const queryText = req.query.q?.trim();
    const sortBy = req.query.sort || "latest";

    const matchStage = {};
    if (queryText) {
      const escaped = queryText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      matchStage.$or = [{ postContent: regex }, { username: regex }];
    }
    if (req.query.media === "true") {
      matchStage.image = { $nin: [null, ""] };
    }
    if (req.query.userId) {
      const mongoose = require("mongoose");
      if (mongoose.Types.ObjectId.isValid(req.query.userId)) {
        matchStage.userId = new mongoose.Types.ObjectId(req.query.userId);
      }
    }

    let posts;
    let totalPosts;

    if (sortBy === "most_liked" || sortBy === "most_commented") {
      const sortField = sortBy === "most_liked" ? "likesCount" : "commentsCount";
      const [aggResult, count] = await Promise.all([
        Post.aggregate([
          { $match: matchStage },
          {
            $addFields: {
              likesCount: { $size: { $ifNull: ["$likes", []] } },
              commentsCount: { $size: { $ifNull: ["$comments", []] } },
            },
          },
          { $sort: { [sortField]: -1, createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
        ]),
        Post.countDocuments(matchStage),
      ]);
      posts = aggResult;
      totalPosts = count;
    } else {
      const [docs, count] = await Promise.all([
        Post.find(matchStage).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Post.countDocuments(matchStage),
      ]);
      posts = docs;
      totalPosts = count;
    }

    const totalPages = Math.max(Math.ceil(totalPosts / limit), 1);

    return res.json({
      posts,
      pagination: {
        page,
        limit,
        totalPosts,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch posts" });
  }
});

router.post("/", authMiddleware, async (req, res) => {
  try {
    const postContent = req.body.postContent?.trim() || "";
    const image = req.body.image?.trim() || null;

    if (!postContent && !image) {
      return res
        .status(400)
        .json({ message: "Please provide text or an image for your post" });
    }

    const post = await Post.create({
      userId: req.user._id,
      username: req.user.username,
      postContent,
      image,
    });

    return res.status(201).json({
      message: "Post created",
      post,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message || error.message;
      return res.status(400).json({ message: firstError });
    }
    return res.status(500).json({ message: "Failed to create post" });
  }
});

router.post("/:id/like", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const existingIndex = post.likes.findIndex(
      (like) => like.userId.toString() === req.user._id.toString()
    );

    if (existingIndex >= 0) {
      post.likes.splice(existingIndex, 1);
    } else {
      post.likes.push({
        userId: req.user._id,
        username: req.user.username,
      });
    }

    await post.save();
    return res.json({ post });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update like" });
  }
});

router.post("/:id/comment", authMiddleware, async (req, res) => {
  try {
    const text = req.body.text?.trim();
    if (!text) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.comments.push({
      userId: req.user._id,
      username: req.user.username,
      text,
    });

    await post.save();
    return res.status(201).json({ post });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message || error.message;
      return res.status(400).json({ message: firstError });
    }
    return res.status(500).json({ message: "Failed to add comment" });
  }
});

router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not allowed to delete this post" });
    }

    await post.deleteOne();
    return res.json({ message: "Post deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete post" });
  }
});

module.exports = router;
