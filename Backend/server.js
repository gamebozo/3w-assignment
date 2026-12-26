require("dotenv").config();
const connectDB = require("./src/Configs/db");
const app = require("./src/App");

const port = process.env.PORT || 5000;

app.listen(port, async () => {
  try {
    await connectDB();
    console.log(`Server is running on port ${port}`);
  } catch (error) {
    console.error("Failed to connect to the database:", error);
    process.exit(1);
  }
});
