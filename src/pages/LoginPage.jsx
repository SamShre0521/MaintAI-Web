import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bot, Mail, Lock, User, KeyRound, Eye, EyeOff } from "lucide-react";

import styles from "./authPageStyles";
import { getDefaultAuthenticatedPath } from "../routes/routeAccess";
import { isValidEmail, login, signup } from "../features/auth/authService";
import {
  loginStart,
  loginSuccess,
  loginFailure,
} from "../features/auth/authSlice";

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { isLoading, error } = useSelector((state) => state.auth);

  const passwordReset = location.state?.passwordReset === true;

  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [invitationToken, setInvitationToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState(location.state?.email ?? "");
  const [password, setPassword] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isLoading) return;

    if (!isValidEmail(email.trim())) {
      dispatch(loginFailure("Enter a valid email address."));
      return;
    }
    if (!password || (!isLogin && (!name.trim() || !invitationToken.trim()))) {
      dispatch(loginFailure("Please complete all fields."));
      return;
    }
    if (!isLogin && password.length < 8) {
      dispatch(loginFailure("Use a password with at least 8 characters."));
      return;
    }

    try {
      dispatch(loginStart());

      const data = isLogin
        ? await login(email.trim(), password)
        : await signup({ name, email, password, invitationToken });

      if (!data?.token || !data.user?.role) {
        throw new Error("Missing session in authentication response");
      }

      dispatch(
        loginSuccess({
          token: data.token,
          user: data.user,
        })
      );

      const from = location.state?.from?.pathname;
      const destination = /^\/notifications(?:\/[A-Za-z0-9_-]{1,128})?$/.test(from ?? "")
        ? from : getDefaultAuthenticatedPath(data.user);
      navigate(destination, { replace: true });
    } catch (err) {
      dispatch(
        loginFailure(
          err.response?.data?.message ||
            err.response?.data?.error ||
            (isLogin ? "Login failed" : "Signup failed")
        )
      );
    }
  };

  return (
    <div style={styles.page}>
      <form style={styles.card} onSubmit={handleSubmit} noValidate>
        <div style={styles.logoCircle}>
          <Bot size={34} color="white" />
        </div>

        <h1 style={styles.title}>Welcome to MaintAI</h1>

        <p style={styles.subtitle}>
          Your Knowledge Assistant
        </p>

        {!isLogin && (
          <>
            <div style={styles.inputBox}>
              <User size={20} color="#6B7280" />
              <input style={styles.input} aria-label="Name" placeholder="Name" autoComplete="name"
                value={name} onChange={(event) => setName(event.target.value)} disabled={isLoading} />
            </div>
            <div style={styles.inputBox}>
              <KeyRound size={20} color="#6B7280" />
              <input style={styles.input} aria-label="Invitation token" placeholder="Invitation token from your manager"
                autoComplete="off" value={invitationToken} onChange={(event) => setInvitationToken(event.target.value)}
                disabled={isLoading} />
            </div>
            <p>Your invitation sets your role, company and department.</p>
          </>
        )}

        <div style={styles.inputBox}>
          <Mail size={20} color="#6B7280" />
          <input
            style={styles.input}
            type="email"
            placeholder="Email"
            aria-label="Email"
            autoComplete="email"
            disabled={isLoading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div style={styles.inputBox}>
          <Lock size={20} color="#6B7280" />
          <input
            style={styles.input}
            type={showPassword ? "text" : "password"}
            aria-label="Password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            disabled={isLoading}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="button" style={styles.textButton} onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}>
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        {isLogin && passwordReset && !error && <p role="status">Password changed. Sign in with your new password.</p>}
        {error && <p role="alert" style={styles.error}>{error}</p>}

        <button
          style={{
            ...styles.button,
            opacity: isLoading ? 0.7 : 1,
          }}
          type="submit"
          disabled={isLoading}
        >
          {isLogin ? (isLoading ? "Logging in..." : "Login") : (isLoading ? "Creating account..." : "Sign up")}
        </button>

        {isLogin && (
          <div>
            <Link to="/forgot-password" state={{ email, from: location.state?.from }} style={styles.textButton}>
              Forgot password?
            </Link>
          </div>
        )}

        <button type="button" style={styles.textButton} disabled={isLoading} onClick={() => {
          setIsLogin(!isLogin);
          setPassword("");
          setShowPassword(false);
          dispatch(loginFailure(null));
        }}>
          {isLogin ? "Have an invitation? Sign up" : "Already have an account? Log in"}
        </button>

        <p style={styles.footerText}>
          Smart industrial troubleshooting for teams
        </p>
      </form>
    </div>
  );
}
