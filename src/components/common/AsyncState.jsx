import "./async-state.css";

function AsyncState({ variant, children, className = "" }) {
  return (
    <div
      className={`async-state async-state--${variant} ${className}`.trim()}
      role={variant === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}

export function LoadingState({ children = "Loading...", className }) {
  return (
    <AsyncState variant="loading" className={className}>
      <span className="async-state__spinner" aria-hidden="true" />
      <span>{children}</span>
    </AsyncState>
  );
}

export function ErrorState({ children, className }) {
  return (
    <AsyncState variant="error" className={className}>
      {children}
    </AsyncState>
  );
}

export function EmptyState({ children, className }) {
  return (
    <AsyncState variant="empty" className={className}>
      {children}
    </AsyncState>
  );
}
