"use client";

import { useState } from "react";

// Mounted with key={ticket.id}, so the draft survives a brief disconnect.
export default function EditPanel({ ticket, offline, onSave, onClose }) {
  const [draft, setDraft] = useState(ticket.resolution || "");

  return (
    <aside className="panel" aria-label={`Editing ticket ${ticket.id}`}>
      <h2>
        #{ticket.id} {ticket.title}
      </h2>
      <p className="panel__meta">
        {ticket.customer} · {ticket.priority}
      </p>
      <label htmlFor="resolution">Resolution</label>
      <textarea
        id="resolution"
        rows={10}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Describe what you did and what the customer was told."
      />
      {offline && <p className="panel__warn">Offline. Save is unavailable until the connection returns.</p>}
      <div className="panel__actions">
        <button className="btn btn--primary" disabled={offline} onClick={() => onSave(ticket.id, draft)}>
          Save and release
        </button>
        <button className="btn" onClick={() => onClose(ticket.id)}>
          Close without saving
        </button>
      </div>
    </aside>
  );
}
