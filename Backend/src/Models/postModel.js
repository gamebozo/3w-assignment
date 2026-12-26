const mongoose = require("mongoose");

const likeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: [true, "Comment text is required"],
      trim: true,
      maxlength: [500, "Comment cannot exceed 500 characters"],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const postSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    postContent: {
      type: String,
      trim: true,
      default: "",
      maxlength: [2000, "Post content cannot exceed 2000 characters"],
    },
    image: {
      type: String,
      trim: true,
      default: null,
    },
    likes: [likeSchema],
    comments: [commentSchema],
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

postSchema.pre("validate", function () {
  const hasText = Boolean(this.postContent && this.postContent.trim());
  const hasImage = Boolean(this.image && this.image.trim());
  if (!hasText && !hasImage) {
    this.invalidate("postContent", "Please add text or an image to create a post");
  }
});

postSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Post", postSchema);
