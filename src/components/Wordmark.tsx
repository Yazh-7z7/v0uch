/** v0uch wordmark: the zero is set in mono so it never reads as an "O". */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline font-semibold tracking-tight ${className}`} aria-label="v0uch">
      <span aria-hidden>v</span>
      <span aria-hidden className="font-mono font-medium">0</span>
      <span aria-hidden>uch</span>
    </span>
  );
}
