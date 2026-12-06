const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const PORT = process.env.PORT || 4000;
const ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";

const app = express();
app.use(cors({ origin: ORIGIN }));
app.get("/health", (_req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ORIGIN } });

// ---- In-memory state (source of truth for locks) ----
const tickets = [
  { id: 101, title: "Truck 4471 broke down on I-35", customer: "Acme Foods", priority: "urgent", status: "open", createdAt: Date.now(), resolution: "" },
  { id: 102, title: "Delivery missed: Dock 6, Fort Worth", customer: "Lone Star Retail", priority: "normal", status: "open", createdAt: Date.now(), resolution: "" },
  { id: 103, title: "Duplicate invoice email", customer: "Nova Pharma", priority: "low", status: "open", createdAt: Date.now(), resolution: "" },
];
let nextId = 104;

// ticketId -> { socketId, agentName }
const locks = new Map();
// socketId -> agentName
const agents = new Map();

const locksObject = () => Object.fromEntries(locks);

io.on("connection", (socket) => {
  socket.on("join_dashboard", ({ agentName } = {}) => {
    agents.set(socket.id, String(agentName || "Unknown").slice(0, 40));
    socket.emit("dashboard_state", { tickets, locks: locksObject() });
  });

  socket.on("lock_ticket", ({ ticketId } = {}) => {
    const agentName = agents.get(socket.id);
    if (!agentName || !tickets.some((t) => t.id === ticketId)) return;

    const existing = locks.get(ticketId);
    if (existing) {
      if (existing.socketId !== socket.id) {
        socket.emit("lock_rejected", { ticketId, agentName: existing.agentName });
      }
      return;
    }
    locks.set(ticketId, { socketId: socket.id, agentName });
    io.emit("ticket_locked", { ticketId, socketId: socket.id, agentName });
  });

  socket.on("unlock_ticket", ({ ticketId, resolution } = {}) => {
    const lock = locks.get(ticketId);
    if (!lock || lock.socketId !== socket.id) return; // only the holder may release

    if (typeof resolution === "string") {
      const ticket = tickets.find((t) => t.id === ticketId);
      if (ticket) {
        ticket.resolution = resolution;
        io.emit("ticket_updated", ticket);
      }
    }
    locks.delete(ticketId);
    io.emit("ticket_unlocked", { ticketId });
  });

  socket.on("create_ticket", ({ title, customer, priority } = {}) => {
    if (!title || !customer) return;
    const ticket = {
      id: nextId++,
      title: String(title).slice(0, 140),
      customer: String(customer).slice(0, 80),
      priority: ["low", "normal", "urgent"].includes(priority) ? priority : "normal",
      status: "open",
      createdAt: Date.now(),
      resolution: "",
    };
    tickets.unshift(ticket);
    io.emit("ticket_created", ticket);
  });

  // Ghost disconnect: release every lock held by this socket.
  socket.on("disconnect", () => {
    agents.delete(socket.id);
    for (const [ticketId, lock] of locks) {
      if (lock.socketId === socket.id) {
        locks.delete(ticketId);
        io.emit("ticket_unlocked", { ticketId });
      }
    }
  });
});

server.listen(PORT, () => console.log(`Live Ops server on :${PORT} (client origin ${ORIGIN})`));
