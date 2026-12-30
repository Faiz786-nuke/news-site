"use client";

export default function StockError({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="wrap">
      <p className="empty">Prices for this stock did not load. <button type="button" className="link" onClick={reset}>Try again</button></p>
    </main>
  );
}
