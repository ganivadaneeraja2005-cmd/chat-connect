# ChatConnect - Real-time React + Node.js Chat

A beginner-friendly JavaScript chat project using React, Vite, Express, and Socket.IO.

## Requirements
- Node.js 20.19+ and npm

## Run locally
Open TWO terminals in the extracted project folder.

**Terminal 1 (backend):**
```bash
cd server
npm install
npm run dev
```
Backend listens on http://localhost:4000

**Terminal 2 (frontend):**
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173 in your browser.

Open two browser tabs, enter different names and the same room (for example `general`), and send messages to test real-time chat.

## Features
- Join a named room
- Real-time messaging
- Online user list
- Typing indicator
- Last 100 messages per room (server memory only)
- Responsive layout

## Notes
- No authentication or database in this beginner version.
- Messages disappear when the backend restarts.
- Server allows only localhost:5173; adjust CORS and client server URL before deploying.
- This is a learning project, not a production-hardened chat service.
