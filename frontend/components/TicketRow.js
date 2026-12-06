"use client";

export default function TicketRow({ ticket, lock, isMine, offline, onEdit }) {
  const lockedByOther = Boolean(lock) && !isMine;
  const editDisabled = lockedByOther || offline;

  const classes = [
    "row",
    `row--${ticket.priority}`,
    lockedByOther ? "row--locked" : "",
    isMine ? "row--mine" : "",
    ticket.fresh ? "row--fresh" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <li className={classes} aria-disabled={lockedByOther}>
      <div className="row__main">
        <div className="row__title">
          <span className="row__id">#{ticket.id}</span>
          <span>{ticket.title}</span>
        </div>
        <div className="row__meta">
          {ticket.customer} · {ticket.priority} · {ticket.status}
        </div>
        {lock && (
          <div className="row__lock">
            <span aria-hidden="true">🔒</span>{" "}
            {isMine ? "Locked by you" : `Locked by ${lock.agentName}`}
          </div>
        )}
      </div>
      <button
        className="btn"
        disabled={editDisabled}
        onClick={() => onEdit(ticket.id)}
        title={lockedByOther ? `Locked by ${lock.agentName}` : undefined}
      >
        Edit
      </button>
    </li>
  );
}
