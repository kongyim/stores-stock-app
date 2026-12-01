"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="empty-state" role="alert">
      <h1>Something went wrong</h1>
      <p>We couldn’t complete that request. Please refresh and try again.</p>
      <button className="button primary" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
