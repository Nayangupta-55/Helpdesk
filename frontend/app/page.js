"use client";

import { useEffect, useState } from "react";
import { getSocket } from "@/lib/socket";
import { useTicketSocket } from "@/hooks/useTicketSocket";
import AgentGate from "@/components/AgentGate";
import ConnectionBanner from "@/components/ConnectionBanner";
import NewTicketForm from "@/components/NewTicketForm";
import TicketBoard from "@/components/TicketBoard";
import EditPanel from "@/components/EditPanel";

export default function Page() {
  const [agentName, setAgentName] = useState(null);

  useEffect(() => {
    setAgentName(sessionStorage.getItem("agentName"));
  }, []);

  const join = (name) => {
    sessionStorage.setItem("agentName", name);
    setAgentName(name);
  };

  if (!agentName) return <AgentGate onSubmit={join} />;
  return <Dashboard agentName={agentName} />;
}

function Dashboard({ agentName }) {
  const { status, tickets, locks, myLockId, notice, lockTicket, unlockTicket, createTicket } =
    useTicketSocket(agentName);

  const offline = status !== "connected";
  const mySocketId = status === "connected" ? getSocket().id : null;
  const editing = tickets.find((t) => t.id === myLockId);

  // While offline we keep treating our last known lock as ours.
  const resolvedMySocketId = mySocketId ?? (myLockId ? locks[myLockId]?.socketId : null);

  return (
    <>
      <ConnectionBanner status={status} />
      <div className={`shell ${offline ? "shell--offline" : ""}`}>
        <header className="top">
          <h1>Live Ops Helpdesk</h1>
          <div className="top__who">
            <span className={`pulse pulse--${status}`} aria-hidden="true" />
            {agentName}
            <span className="top__status">{status === "connected" ? "Live" : status}</span>
          </div>
        </header>

        {notice && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}

        <NewTicketForm onCreate={createTicket} disabled={offline} />

        <div className={`layout ${editing ? "layout--split" : ""}`}>
          <TicketBoard
            tickets={tickets}
            locks={locks}
            mySocketId={resolvedMySocketId}
            offline={offline}
            onEdit={lockTicket}
          />
          {editing && (
            <EditPanel
              key={editing.id}
              ticket={editing}
              offline={offline}
              onSave={unlockTicket}
              onClose={(id) => unlockTicket(id)}
            />
          )}
        </div>
      </div>
    </>
  );
}
