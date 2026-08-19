import { io, Socket } from 'socket.io-client';

const socketUrl = import.meta.env.VITE_BASE_URL || window.location.origin;

export const socket: Socket = io(socketUrl);

export default socket;
