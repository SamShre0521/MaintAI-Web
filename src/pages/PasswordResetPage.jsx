import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { isValidEmail, requestPasswordReset, resetPassword } from "../features/auth/authService";
import { logout } from "../features/auth/authSlice";
import styles from "./authPageStyles";

function requestError(error, resetting) {
  const response = error.response;
  if (!response) return "Could not connect. Check your connection and try again.";
  if (response.status === 429) {
    const seconds = Number(response.headers?.["retry-after"]);
    return Number.isInteger(seconds) && seconds > 0
      ? `Too many attempts. Try again in ${seconds} seconds.`
      : "Too many attempts. Please wait before trying again.";
  }
  if (response.status === 400) {
    return resetting
      ? "The code is invalid, expired or already used. Request a new code and try again."
      : "Enter a valid email address.";
  }
  if (response.status >= 500) return "The service is unavailable. Please try again later.";
  return "Something went wrong. Please try again.";
}

export default function PasswordResetPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [email, setEmail] = useState(location.state?.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [codeRequested, setCodeRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function requestCode() {
    if (busy) return;
    if (!isValidEmail(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await requestPasswordReset(email);
      setCode("");
      setCodeRequested(true);
    } catch (error) {
      setError(requestError(error, false));
    } finally {
      setBusy(false);
    }
  }

  async function changePassword() {
    if (!/^[a-f0-9]{64}$/.test(code.trim())) {
      setError("Enter the 64-character code from your email.");
      return;
    }
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError("Use at least 8 characters and at most 72 UTF-8 bytes.");
      return;
    }
    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await resetPassword(code.trim(), password);
    } catch (error) {
      setError(requestError(error, true));
      setBusy(false);
      return;
    }

    dispatch(logout());
    navigate("/", {
      replace: true,
      state: { email, from: location.state?.from, passwordReset: true },
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    if (codeRequested) void changePassword();
    else void requestCode();
  }

  return (
    <div style={styles.page}>
      <form style={styles.card} onSubmit={handleSubmit} noValidate>
        <h1 style={styles.title}>Reset password</h1>
        {codeRequested ? (
          <>
            <p role="status">
              If an account exists for this email, reset instructions will be sent.
              Check your inbox and spam folder. The code expires after 30 minutes.
            </p>
            <div style={styles.inputBox}>
              <input style={styles.input} aria-label="Reset code" placeholder="Reset code"
                value={code} onChange={(event) => setCode(event.target.value)}
                autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} disabled={busy} />
            </div>
            <div style={styles.inputBox}>
              <input style={styles.input} type="password" aria-label="New password" placeholder="New password"
                value={password} onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password" disabled={busy} />
            </div>
            <div style={styles.inputBox}>
              <input style={styles.input} type="password" aria-label="Confirm new password" placeholder="Confirm new password"
                value={confirmation} onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="new-password" disabled={busy} />
            </div>
          </>
        ) : (
          <>
            <p>Enter your email address to request a reset code.</p>
            <div style={styles.inputBox}>
              <input style={styles.input} type="email" aria-label="Email" placeholder="Email"
                value={email} onChange={(event) => setEmail(event.target.value)}
                autoComplete="email" disabled={busy} />
            </div>
          </>
        )}
        {error && <p role="alert" style={styles.error}>{error}</p>}
        <button style={styles.button} type="submit" disabled={busy}>
          {codeRequested ? "Reset password" : "Request reset code"}
        </button>
        {busy && <p role="status">Please wait…</p>}
        {codeRequested && (
          <div>
            <button type="button" style={styles.textButton} onClick={requestCode} disabled={busy}>
              Request another code
            </button>
            <button type="button" style={styles.textButton} disabled={busy} onClick={() => {
              setCodeRequested(false);
              setCode("");
              setPassword("");
              setConfirmation("");
              setError("");
            }}>
              Change email address
            </button>
          </div>
        )}
        {!busy && (
          <Link to="/" replace state={{ email, from: location.state?.from }} style={styles.textButton}>
            Back to login
          </Link>
        )}
      </form>
    </div>
  );
}
