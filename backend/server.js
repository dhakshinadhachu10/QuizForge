const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const app = require('./app');
const connectDB = require('./config/db');
require("dotenv").config()
const PORT = process.env.PORT || 5000;

// Connect Database then Start Server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`🔥 QuizForge Server running on http://localhost:${PORT}`);
    console.log(`==================================================`);
  });
});
