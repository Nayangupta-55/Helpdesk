"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getSocket } from "@/lib/socket";

/*
 * Event contract (agree on this with Track B):
 *
 * Client -> Server
 *   join_dashboard  { agentName }
 *   lock_ticket     { ticketId }
 *   unlock_ticket   { ticketId, resolution? }   // resolution present when saving
 *   create_ticket   { title, customer, priority }
 *
 * Server -> Client
 *   dashboard_state { tickets: Ticket[], locks: { [ticketId]: { socketId, agentName } } }
 *   ticket_created  Ticket
 *   ticket_updated  Ticket
 *   ticket_locked   { ticketId, socketId, agentName }      (io.emit)
 *   ticket_unlocked { ticketId }                           (io.emit)
 *   lock_rejected   { ticketId, agentName }                (only to the requester)
 *
 * Ticket = { id, title, customer, priority, status, createdAt, resolution }
 */
export function useTicketSocket(agentName) {
  const [status, setStatus] = useState("connecting"); // connecting | connected | disconnected
  const [tickets, setTickets] = useState([]);
  const [locks, setLocks] = useState({});
  const [myLockId, setMyLockIdState] = useState(null);
  const [notice, setNotice] = useState(null);

  const myLockRef = useRef(null);
  const noticeTimer = useRef(null);

  const setMyLockId = useCallback((id) => {
    myLockRef.current = id;
    setMyLockIdState(id);
  }, []);

  const flash = useCallback((message) => {
    setNotice(message);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 5000);
  }, []);

  useEffect(() => {
    if (!agentName) return;
    const socket = getSocket();

    const onConnect = () => {
      setStatus("connected");
      // Server forgets who we are after every reconnect, so re-join each time.
      socket.emit("join_dashboard", { agentName });
    };
    const onDisconnect = () => setStatus("disconnected");
    const onConnectError = () => setStatus("disconnected");

    const onDashboardState = ({ tickets: list, locks: lockMap }) => {
      setTickets(list);
      setLocks(lockMap);

      // After a reconnect our socket.id is new. If the server no longer
      // shows us holding the lock we thought we had, it was released.
      const mine = Object.entries(lockMap).find(([, l]) => l.socketId === socket.id);
      if (myLockRef.current && !mine) {
        flash(`Your lock on ticket #${myLockRef.current} was released while you were offline. Reopen it to keep editing.`);
      }
      setMyLockId(mine ? mine[0] : null);
    };

    const onTicketCreated = (ticket) =>
      setTickets((prev) =>
        prev.some((t) => t.id === ticket.id) ? prev : [{ ...ticket, fresh: true }, ...prev]
      );

    const onTicketUpdated = (ticket) =>
      setTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, ...ticket } : t)));

    const onTicketLocked = ({ ticketId, socketId, agentName: holder }) => {
      setLocks((prev) => ({ ...prev, [ticketId]: { socketId, agentName: holder } }));
      if (socketId === socket.id) setMyLockId(ticketId);
    };

    const onTicketUnlocked = ({ ticketId }) => {
      setLocks((prev) => {
        const next = { ...prev };
        delete next[ticketId];
        return next;
      });
      if (myLockRef.current === ticketId) setMyLockId(null);
    };

    const onLockRejected = ({ ticketId, agentName: holder }) =>
      flash(`Ticket #${ticketId} is already locked by ${holder}.`);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("dashboard_state", onDashboardState);
    socket.on("ticket_created", onTicketCreated);
    socket.on("ticket_updated", onTicketUpdated);
    socket.on("ticket_locked", onTicketLocked);
    socket.on("ticket_unlocked", onTicketUnlocked);
    socket.on("lock_rejected", onLockRejected);

    if (socket.connected) onConnect();
    else socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("dashboard_state", onDashboardState);
      socket.off("ticket_created", onTicketCreated);
      socket.off("ticket_updated", onTicketUpdated);
      socket.off("ticket_locked", onTicketLocked);
      socket.off("ticket_unlocked", onTicketUnlocked);
      socket.off("lock_rejected", onLockRejected);
      clearTimeout(noticeTimer.current);
      socket.disconnect();
    };
  }, [agentName, flash, setMyLockId]);

  const lockTicket = useCallback(
    (ticketId) => {
      const socket = getSocket();
      // An agent holds one lock at a time: release the previous one first.
      if (myLockRef.current && myLockRef.current !== ticketId) {
        socket.emit("unlock_ticket", { ticketId: myLockRef.current });
      }
      socket.emit("lock_ticket", { ticketId });
    },
    []
  );

  const unlockTicket = useCallback(
    (ticketId, resolution) => {
      const payload = resolution === undefined ? { ticketId } : { ticketId, resolution };
      getSocket().emit("unlock_ticket", payload);
      // Re-enable the row immediately; the server broadcast confirms it.
      setLocks((prev) => {
        const next = { ...prev };
        delete next[ticketId];
        return next;
      });
      setMyLockId(null);
    },
    [setMyLockId]
  );

  const createTicket = useCallback((data) => {
    getSocket().emit("create_ticket", data);
  }, []);

  return { status, tickets, locks, myLockId, notice, lockTicket, unlockTicket, createTicket };
}
