// script.js — client-side logic for the anonymous chat app

const socket = io();

// ---- element refs ----
const coverScreen = document.getElementById("cover-screen");
const chatScreen = document.getElementById("chat-screen");
const beginBtn = document.getElementById("begin-btn");
const fileNumberEl = document.getElementById("file-number");
const statOnline = document.getElementById("stat-online");
const statChats = document.getElementById("stat-chats");

const myTagEl = document.getElementById("my-tag");
const connectionStatus = document.getElementById("connection-status");
const statusText = document.getElementById("status-text");
const leaveBtn = document.getElementById("leave-btn");
const messageLog = document.getElementById("message-log");
const typingIndicator = document.getElementById("typing-indicator");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");

let myTag = "";
let partnerTag = "";
let typingTimeout = null;

// random file number for the cover screen flavor text
fileNumberEl.textContent = Math.floor(100000 + Math.random() * 899999);

// ---- fetch + poll public stats for the landing screen ----
async function refreshStats() {
  try {
    const res = await fetch("/api/stats");
    const data = await res.json();
    statOnline.textContent = data.onlineNow;
    statChats.textContent = data.totalChatsStarted;
  } catch (e) {
    /* silent — stats are cosmetic, not critical */
  }
}
refreshStats();
setInterval(refreshStats, 4000);

// ---- screen switching ----
function showScreen(screen) {
  coverScreen.classList.remove("active");
  chatScreen.classList.remove("active");
  screen.classList.add("active");
}

// ---- begin transmission ----
beginBtn.addEventListener("click", () => {
  beginBtn.classList.add("pending");
  beginBtn.querySelector("span").textContent = "OPENING LINE…";
  socket.emit("find-partner");
});

socket.on("your-tag", (tag) => {
  myTag = tag;
  myTagEl.textContent = tag;
});

socket.on("waiting", () => {
  showScreen(chatScreen);
  setStatus("searching", "searching for a stranger…");
});

socket.on("matched", ({ partnerTag: pTag }) => {
  partnerTag = pTag;
  showScreen(chatScreen);
  setStatus("online", `connected to ${pTag}`);
  addSystemLine(`stranger connected — you are speaking with ${pTag}`);
  enableInput(true);
});

socket.on("receive-message", ({ text }) => {
  addLine(text, "stranger");
});

socket.on("partner-typing", (isTyping) => {
  typingIndicator.classList.toggle("show", !!isTyping);
});

socket.on("partner-left", () => {
  addSystemLine("stranger has disconnected.");
  setStatus("", "stranger left · line closed");
  enableInput(false);
  partnerTag = "";
});

// ---- sending messages ----
messageForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;
  socket.emit("send-message", text);
  addLine(text, "me");
  messageInput.value = "";
  socket.emit("typing", false);
});

let typingSent = false;
messageInput.addEventListener("input", () => {
  if (!typingSent) {
    socket.emit("typing", true);
    typingSent = true;
  }
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    socket.emit("typing", false);
    typingSent = false;
  }, 1200);
});

// ---- leave / find new stranger ----
leaveBtn.addEventListener("click", () => {
  socket.emit("leave-chat");
  addSystemLine("you closed the line.");
  setStatus("", "line closed");
  enableInput(false);
  partnerTag = "";

  leaveBtn.textContent = "NEW";
  leaveBtn.onclick = () => {
    messageLog.innerHTML = '<div class="log-line system-line">— secure anonymous line opened —</div>';
    setStatus("searching", "searching for a stranger…");
    socket.emit("find-partner");
    leaveBtn.textContent = "END";
    leaveBtn.onclick = null;
    leaveBtn.addEventListener("click", leaveHandler);
  };
});

function leaveHandler() {
  socket.emit("leave-chat");
  addSystemLine("you closed the line.");
  setStatus("", "line closed");
  enableInput(false);
}

// ---- helpers ----
function setStatus(mode, text) {
  connectionStatus.classList.remove("online", "searching");
  if (mode) connectionStatus.classList.add(mode);
  statusText.textContent = text;
}

function enableInput(enabled) {
  messageInput.disabled = !enabled;
  sendBtn.disabled = !enabled;
  if (enabled) messageInput.focus();
}

function addLine(text, who) {
  const div = document.createElement("div");
  div.className = `log-line ${who}`;
  div.textContent = text;
  messageLog.appendChild(div);
  messageLog.scrollTop = messageLog.scrollHeight;
}

function addSystemLine(text) {
  const div = document.createElement("div");
  div.className = "log-line system-line";
  div.textContent = `— ${text} —`;
  messageLog.appendChild(div);
  messageLog.scrollTop = messageLog.scrollHeight;
}
