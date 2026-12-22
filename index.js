import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.get('/health', (_req, res) => res.json({ ok: true }));
const server = createServer(app);
const io = new Server(server, { cors: { origin: 'http://localhost:5173' } });
const users = new Map();
const history = new Map();
const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
function members(room) { return [...users.values()].filter(u => u.room === room).map(u => u.name); }
function update(room) { io.to(room).emit('room:users', members(room)); }

io.on('connection', socket => {
  socket.on('room:join', (payload, ack) => {
    const name = clean(payload?.name, 24);
    const room = clean(payload?.room, 32).toLowerCase();
    if (!name || !/^[a-z0-9_-]{2,32}$/.test(room)) return ack?.({ ok: false, error: 'Enter a name and a room (2-32 letters, numbers, _ or -).' });
    const old = users.get(socket.id);
    if (old) { socket.leave(old.room); users.delete(socket.id); update(old.room); }
    users.set(socket.id, { name, room });
    socket.join(room);
    ack?.({ ok: true, name, room, messages: history.get(room) || [] });
    update(room);
    socket.to(room).emit('room:notice', `${name} joined the room`);
  });
  socket.on('chat:send', (value, ack) => {
    const user = users.get(socket.id);
    const text = clean(value, 1000);
    if (!user || !text) return ack?.({ ok: false });
    const message = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, name: user.name, text, time: new Date().toISOString(), senderId: socket.id };
    const messages = history.get(user.room) || [];
    messages.push(message);
    history.set(user.room, messages.slice(-100));
    io.to(user.room).emit('chat:message', message);
    ack?.({ ok: true });
  });
  socket.on('chat:typing', typing => {
    const user = users.get(socket.id);
    if (user) socket.to(user.room).emit('chat:typing', { id: socket.id, name: user.name, typing: Boolean(typing) });
  });
  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (!user) return;
    users.delete(socket.id);
    update(user.room);
    socket.to(user.room).emit('room:notice', `${user.name} left the room`);
  });
});
server.listen(4000, () => console.log('Chat server running at http://localhost:4000'));
