import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
const socket = io('http://localhost:4000', { autoConnect: false });
export default function App() {
  const [name, setName] = useState('');
  const [room, setRoom] = useState('general');
  const [joined, setJoined] = useState(null);
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState([]);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(socket.connected);
  const bottom = useRef(null);
  const typingTimer = useRef(null);
  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => { setConnected(false); setTyping([]); };
    const onMessage = msg => setMessages(old => [...old, msg]);
    const onUsers = list => setUsers(list);
    const onNotice = text => setMessages(old => [...old, { id: crypto.randomUUID(), notice: text }]);
    const onTyping = ({ id, name, typing }) => setTyping(old => typing ? [...old.filter(x => x.id !== id), { id, name }] : old.filter(x => x.id !== id));
    socket.on('connect', onConnect); socket.on('disconnect', onDisconnect);
    socket.on('chat:message', onMessage); socket.on('room:users', onUsers);
    socket.on('room:notice', onNotice); socket.on('chat:typing', onTyping);
    socket.connect();
    return () => { socket.off('connect', onConnect); socket.off('disconnect', onDisconnect); socket.off('chat:message', onMessage); socket.off('room:users', onUsers); socket.off('room:notice', onNotice); socket.off('chat:typing', onTyping); socket.disconnect(); clearTimeout(typingTimer.current); };
  }, []);
  useEffect(() => bottom.current?.scrollIntoView({ behavior: 'smooth' }), [messages, typing]);
  function join(e) {
    e.preventDefault(); setError('');
    if (!socket.connected) return setError('Server offline. Start the backend first.');
    socket.emit('room:join', { name, room }, response => {
      if (!response?.ok) return setError(response?.error || 'Could not join room');
      setJoined({ name: response.name, room: response.room });
      setMessages(response.messages); setTyping([]);
    });
  }
  function send(e) {
    e.preventDefault(); if (!text.trim() || !connected) return;
    socket.emit('chat:send', text, response => { if (!response?.ok) setError('Message not sent.'); });
    socket.emit('chat:typing', false); clearTimeout(typingTimer.current); setText('');
  }
  function changeText(value) {
    setText(value); socket.emit('chat:typing', Boolean(value.trim()));
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket.emit('chat:typing', false), 900);
  }
  return <div className="app">
    <header><div className="brand"><span className="logo">✦</span><div><strong>ChatConnect</strong><small>Conversations, live.</small></div></div><span className={'status ' + (connected ? 'online' : '')}>● {connected ? 'Connected' : 'Offline'}</span></header>
    {!joined ? <main className="welcome"><div className="welcome-icon">💬</div><h1>Let's get talking.</h1><p>Pick a name and join a room to start chatting in real time.</p><form onSubmit={join}><label>Your display name<input maxLength="24" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alex" required /></label><label>Room name<input maxLength="32" value={room} onChange={e => setRoom(e.target.value)} placeholder="general" required /></label><button>Join conversation →</button>{error && <p className="error" role="alert">{error}</p>}</form></main> :
    <div className="workspace"><aside><div className="section-title">YOUR SPACE</div><div className="room-chip"># {joined.room}</div><div className="section-title people">ONLINE · {users.length}</div>{users.map((u, i) => <div className="person" key={i}><span className="avatar">{u[0]?.toUpperCase()}</span>{u}</div>)}<button className="leave" onClick={() => { setJoined(null); setMessages([]); setUsers([]); }}>↩ Switch room</button></aside>
    <section className="chat"><div className="chat-heading"><div><h2># {joined.room}</h2><p>A place to connect and share</p></div><span className="members">{users.length} online</span></div><div className="messages" aria-live="polite">{messages.length === 0 && <div className="empty">✨ This is the beginning of <b>#{joined.room}</b>. Say hello!</div>}{messages.map(m => m.notice ? <div className="notice" key={m.id}>{m.notice}</div> : <div className={'message ' + (m.senderId === socket.id ? 'mine' : '')} key={m.id}><div className="message-top"><b>{m.name}</b><time>{new Date(m.time).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</time></div><div className="bubble">{m.text}</div></div>)}{typing.length > 0 && <div className="typing">{typing.map(x => x.name).join(', ')} typing...</div>}<div ref={bottom}/></div><form className="composer" onSubmit={send}><input value={text} maxLength="1000" onChange={e => changeText(e.target.value)} placeholder={'Message #' + joined.room} aria-label="Message"/><button disabled={!text.trim() || !connected}>Send ➤</button></form>{error && <div className="error" role="alert">{error}</div>}</section></div>}
  </div>;
}
