const express = require("express");
const cors = require("cors");
const cookies = require("cookie-parser");
const morgan = require("morgan");
const userRoutes = require("./Controllers/userController");
const postRoutes = require("./Controllers/postController");

const app = express();

const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173,http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(morgan("dev"));
app.use(cookies());

app.get("/", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/v1/api/users", userRoutes);
app.use("/v1/api/posts", postRoutes);

module.exports = app;
