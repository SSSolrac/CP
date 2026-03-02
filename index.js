const express = require("express");
require("dotenv").config();
const pool = require("./db"); // This assumes you have a db.js file

const app = express();
const PORT = 3000;

// Health check to verify DB connection (SCRUM-22/23)
app.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      status: "OK",
      dbTime: result.rows[0].now
    });
  } catch (err) {
    res.status(500).json({ error: "Database not connected" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Loyalty app running at http://localhost:${PORT}`);
});