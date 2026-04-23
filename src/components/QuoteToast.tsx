interface QuoteToastProps {
  message: string;
  tone?: "success" | "fail" | "info";
}

export function QuoteToast({ message, tone = "info" }: QuoteToastProps) {
  return (
    <div className={`quote-toast ${message ? "show" : ""} ${tone}`} role="status" aria-live="polite">
      <span className="quote-mascot">AI</span>
      <p>{message}</p>
    </div>
  );
}
