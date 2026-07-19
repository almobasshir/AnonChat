// server.js
// Anonymous Chat - backend
// Handles: random stranger-pairing, message relay, disconnect handling,
// and simple stats persistence (no chat content is ever saved to disk).

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const STATS_FILE = path.join(__dirname, "data", "stats.json");

// ---------- Simple stats persistence (counts only, never message content) ----------
function loadStats() {
  try {
    return JSON.parse(fs.readFileSync(STATS_FILE, "utf-8"));
  } catch (e) {
    return { totalChatsStarted: 0, totalMessages: 0 };
  }
}

let stats = loadStats();

function saveStats() {
  fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2));
}

// ---------- Anonymous tag generator ----------
const ADJECTIVES = ["Silent", "Hidden", "Shadow", "Quiet", "Masked", "Cipher", "Ghost", "Nomad", "Echo", "Blur"];
const NOUNS = ["Fox", "Wolf", "Raven", "Owl", "Wisp", "Drift", "Comet", "Ember", "Sparrow", "Static"];

function generateTag() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const hex = Math.floor(Math.random() * 0xffff).toString(16).padStart(4, "0");
  return `${adj}${noun}-${hex}`;
}

// ---------- Matchmaking ----------
let waitingSocketId = null; // holds the id of the one user currently waiting for a partner
const partnerOf = new Map(); // socket.id -> partner socket.id
const tagOf = new Map(); // socket.id -> anon tag

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/stats", (req, res) => {
  res.json({
    totalChatsStarted: stats.totalChatsStarted,
    totalMessages: stats.totalMessages,
    onlineNow: io.engine.clientsCount,
  });
});

io.on("connection", (socket) => {
  const myTag = generateTag();
  tagOf.set(socket.id, myTag);
  socket.emit("your-tag", myTag);
  io.emit("presence-update", { onlineNow: io.engine.clientsCount });

  socket.on("find-partner", () => {
    // If someone is already waiting (and it's not me), pair us up.
    if (waitingSocketId && waitingSocketId !== socket.id && io.sockets.sockets.get(waitingSocketId)) {
      const partnerId = waitingSocketId;
      waitingSocketId = null;

      partnerOf.set(socket.id, partnerId);
      partnerOf.set(partnerId, socket.id);

      stats.totalChatsStarted += 1;
      saveStats();

      socket.emit("matched", { partnerTag: tagOf.get(partnerId) });
      io.to(partnerId).emit("matched", { partnerTag: myTag });
    } else {
      // Nobody waiting -> I become the one waiting
      waitingSocketId = socket.id;
      socket.emit("waiting");
    }
  });

  socket.on("send-message", (text) => {
    const partnerId = partnerOf.get(socket.id);
    if (!partnerId) return;
    const clean = String(text).slice(0, 1000); // basic length guard
    stats.totalMessages += 1;
    saveStats();
    io.to(partnerId).emit("receive-message", { text: clean, at: Date.now() });
  });

  socket.on("typing", (isTyping) => {
    const partnerId = partnerOf.get(socket.id);
    if (partnerId) io.to(partnerId).emit("partner-typing", isTyping);
  });

  socket.on("leave-chat", () => {
    disconnectPartner(socket.id);
  });

  socket.on("disconnect", () => {
    if (waitingSocketId === socket.id) waitingSocketId = null;
    disconnectPartner(socket.id);
    tagOf.delete(socket.id);
    io.emit("presence-update", { onlineNow: io.engine.clientsCount });
  });

  function disconnectPartner(id) {
    const partnerId = partnerOf.get(id);
    if (partnerId) {
      io.to(partnerId).emit("partner-left");
      partnerOf.delete(partnerId);
    }
    partnerOf.delete(id);
  }
});

server.listen(PORT, () => {
  console.log(`Anonymous Chat server running at http://localhost:${PORT}`);
});
