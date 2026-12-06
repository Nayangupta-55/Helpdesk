"use client";

export default function ConnectionBanner({ status }) {
  if (status !== "disconnected") return null;
  return (
    <div className="banner" role="alert">
      <span className="banner__dot" aria-hidden="true" />
      Connection Lost: Reconnecting...
      <span className="banner__sub">Changes you make now may not be saved.</span>
    </div>
  );
}
