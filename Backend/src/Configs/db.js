const mongoose = require("mongoose");

module.exports = () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not defined in environment variables");
  }
  return mongoose.connect(process.env.MONGO_URI);
};
