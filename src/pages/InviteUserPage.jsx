import { useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import { createInvitation, isValidEmail } from "../features/auth/authService";
import "./invite-user.css";

export default function InviteUserPage() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("engineer");
  const [invitation, setInvitation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) return;

    setInvitation(null);
    setCopyStatus("");
    if (!isValidEmail(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const result = await createInvitation(email, role);
      if (!result.invitationToken) {
        setError("The server did not return an invitation token.");
        return;
      }
      setInvitation(result);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || "Could not create invitation.");
    } finally {
      setIsLoading(false);
    }
  }

  async function copyToken() {
    try {
      await navigator.clipboard.writeText(invitation.invitationToken);
      setCopyStatus("Invitation token copied.");
    } catch {
      setCopyStatus("Select the token and copy it manually.");
    }
  }

  return (
    <AppLayout>
      <div className="invite-user-page">
        <Link to="/manager">Back to dashboard</Link>
        <h1>Invite a user</h1>
        <form onSubmit={handleSubmit} noValidate>
          <p>Invite the intended person to join your company and department.</p>
          <label>
            New user email
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} disabled={isLoading} />
          </label>
          <label>
            Role
            <select value={role} onChange={(event) => setRole(event.target.value)} disabled={isLoading}>
              <option value="engineer">Employee</option>
              <option value="manager">Manager</option>
            </select>
          </label>
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={isLoading}>
            {isLoading ? "Creating invitation…" : "Create invitation"}
          </button>
          {invitation && (
            <div className="invite-user-result">
              <p role="status">
                {invitation.emailDelivery?.sent === true
                  ? "Invitation email sent."
                  : invitation.emailDelivery?.sent === false
                    ? "Invitation created, but email delivery failed. Share the token manually."
                    : "Email delivery status is unavailable. Share the token manually if needed."}
              </p>
              <label>
                Invitation token
                <input type="text" readOnly value={invitation.invitationToken} />
              </label>
              <button type="button" onClick={copyToken}>Copy token</button>
              {invitation.expiresAt && <p>Expires {new Date(invitation.expiresAt).toLocaleString()}</p>}
              <div role="status">{copyStatus}</div>
            </div>
          )}
        </form>
      </div>
    </AppLayout>
  );
}
