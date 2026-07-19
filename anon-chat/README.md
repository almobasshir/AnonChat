# Anonymous Chat — Minor Project

A simple full-stack web app where two strangers get randomly paired and can
chat in real time — neither person ever sees a name, email, or profile.
Each session gets a random codename (e.g. `ShadowFox-8f21`) that only exists
for the duration of that one chat.

---

## Tech Stack

| Layer     | Technology                     |
|-----------|---------------------------------|
| Backend   | Node.js + Express               |
| Real-time | Socket.io (WebSockets)          |
| Frontend  | Plain HTML, CSS, JavaScript     |
| Storage   | A small JSON file (`data/stats.json`) — stores only counts (total chats, total messages), **never the actual chat text** |

No database server (MySQL/MongoDB) is needed, which keeps setup very simple
for a minor project — but it still demonstrates a real backend that persists
data across restarts.

---

## How It Works (for your viva / report)

1. **Connection**: When a browser opens the site, the server (via Socket.io)
   generates a random anonymous tag for that visitor (e.g. `QuietOwl-a13c`)
   and sends it to the browser. This tag lives only in server memory.

2. **Matchmaking (queue system)**: When a user clicks **"Begin Transmission"**,
   the server checks if another user is already waiting:
   - If yes → the two are paired into a private "room" and both are told
     each other's anonymous tag.
   - If no → this user is marked as "waiting" until the next person arrives.

3. **Messaging**: Every message a user sends is emitted to the server via a
   Socket.io event (`send-message`). The server looks up who that user's
   current partner is and relays the message only to that partner
   (`receive-message`). Messages are never stored on disk.

4. **Typing indicator**: A lightweight `typing` event tells the partner's
   browser to show "stranger is typing…".

5. **Disconnect handling**: If either user closes the tab or clicks **END**,
   the server notifies the partner ("stranger has disconnected") and cleans
   up the pairing so both can start a new anonymous chat.

6. **Stats**: The landing page shows how many users are online and how many
   chats have been started in total — read from `/api/stats`, which is
   backed by `data/stats.json` on the server.

---

## Project Structure

```
anon-chat/
├── server.js          # Express + Socket.io backend (all logic lives here)
├── package.json
├── data/
│   └── stats.json     # auto-created counters (no chat content stored)
└── public/
    ├── index.html      # landing screen + chat screen (both in one page)
    ├── style.css        # "declassified case file" visual theme
    └── script.js        # client-side Socket.io logic
```

---

## How to Run It

1. Make sure **Node.js** (v16 or newer) is installed on your machine.
2. Open a terminal in this folder and install dependencies:
   ```
   npm install
   ```
3. Start the server:
   ```
   npm start
   ```
4. Open your browser at:
   ```
   http://localhost:3000
   ```
5. To test the "two strangers" flow, open the same URL in **two separate
   browser tabs/windows** (or one normal + one incognito window) and click
   "Begin Transmission" in both. They'll be matched with each other.

---

## Possible Extensions (for "future scope" in your report)

- Add a report/block button for misuse.
- Add a message character limit warning in the UI.
- Deploy it online (Render/Railway/Vercel + a small VM) so classmates can
  test it from different devices.
- Add interest-based matching (e.g., match people who type the same topic
  tag) instead of pure random pairing — similar to how Omegle used to work.
- Add end-to-end encryption of messages for an added security angle.
