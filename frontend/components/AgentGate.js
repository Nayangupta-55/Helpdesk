"use client";

import { useState } from "react";

export default function AgentGate({ onSubmit }) {
  const [name, setName] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (clean) onSubmit(clean);
  };

  return (
    <main className="gate">
      <form className="gate__card" onSubmit={submit}>
        <h1>Live Ops Helpdesk</h1>
        <p>Enter your name so other agents can see who is working a ticket.</p>
        <label htmlFor="agent">Agent name</label>
        <input
          id="agent"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Priya Raman"
          autoFocus
          maxLength={40}
        />
        <button className="btn btn--primary" type="submit" disabled={!name.trim()}>
          Join dashboard
        </button>
      </form>
    </main>
  );
}
