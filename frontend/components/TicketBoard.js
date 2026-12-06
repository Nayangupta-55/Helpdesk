"use client";

import TicketRow from "./TicketRow";

export default function TicketBoard({ tickets, locks, mySocketId, offline, onEdit }) {
  if (!tickets.length) {
    return <p className="empty">No active tickets. New tickets appear here the moment they are created.</p>;
  }
  return (
    <ul className="board">
      {tickets.map((t) => (
        <TicketRow
          key={t.id}
          ticket={t}
          lock={locks[t.id]}
          isMine={locks[t.id]?.socketId === mySocketId}
          offline={offline}
          onEdit={onEdit}
        />
      ))}
    </ul>
  );
}
