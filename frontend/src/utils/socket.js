import { io } from "socket.io-client";

const configuredUrl =
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000";

const SOCKET_URL = configuredUrl.replace(/\/api\/?$/, "");

let socket = null;

export const getSocket = () => {
  const token = localStorage.getItem("token");

  if (!socket || socket.auth?.token !== token) {
    socket?.disconnect();
    socket = io(SOCKET_URL, {
      auth: { token },
      autoConnect: false,
      withCredentials: true,
    });
  }

  return socket;
};
