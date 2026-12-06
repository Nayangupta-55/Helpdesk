"use client";

import { useState } from "react";

export default function NewTicketForm({ onCreate, disabled }) {
  const [title, setTitle] = useState("");
  const [customer, setCustomer] = useState("");
  const [priority, setPriority] = useState("normal");

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim() || !customer.trim()) return;
    onCreate({ title: title.trim(), customer: customer.trim(), priority });
    setTitle("");
    setCustomer("");
    setPriority("normal");
  };

  return (
    <form className="newticket" onSubmit={submit}>
      <input
        aria-label="Issue"
        placeholder="Issue, e.g. Truck 4471 broke down on I-35"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        aria-label="Customer"
        placeholder="Customer"
        value={customer}
        onChange={(e) => setCustomer(e.target.value)}
      />
      <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
        <option value="low">Low</option>
        <option value="normal">Normal</option>
        <option value="urgent">Urgent</option>
      </select>
      <button className="btn btn--primary" type="submit" disabled={disabled}>
        Create ticket
      </button>
    </form>
  );
}
