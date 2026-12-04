"use client";

export default function AuditError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div role="alert" className="border-t border-[var(--bad)] pt-8">
      <h1 className="display text-4xl">This reading did not open.</h1>
      <p className="mt-3 max-w-xl leading-relaxed">{error.message || "The desk hit an error while loading the audit."}</p>
      <button type="button" className="btn-ink mt-6" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
