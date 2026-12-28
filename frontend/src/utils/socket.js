import { io } from 'socket.io-client';

// Dynamic backend URL so localhost / 127.0.0.1 both work offline.
// autoConnect is off — components connect lazily and tolerate failure.
const host = typeof window !== 'undefined' ? window.location.hostname || 'localhost' : 'localhost';
const SOCKET_URL = `${window?.location?.protocol === 'https:' ? 'https' : 'http'}://${host}:5000`;

const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  reconnectionAttempts: 3,
  timeout: 5000,
});

export function connectSocket(userId) {
  try {
    if (!socket.connected) socket.connect();
    if (userId) socket.emit('join', userId);
  } catch {
    // offline — pages fall back to polling, so sockets are best-effort only
  }
}

export default socket;
