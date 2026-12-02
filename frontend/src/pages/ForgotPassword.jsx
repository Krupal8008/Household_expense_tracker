
import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";

export default function ForgotPassword() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [resetLink, setResetLink] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setMessage("");
    setResetLink("");
    setSubmitting(true);

    try {
      const response = await api.post("/auth/forgot-password/", {
        username: username.trim(),
        email: email.trim(),
      });

      setMessage(response.data.message);

      // The backend returns these only when DEBUG=True
      // and the username/email match an active account.
      if (response.data.uid && response.data.token) {
        const link =
          `/reset-password?uid=${encodeURIComponent(response.data.uid)}` +
          `&token=${encodeURIComponent(response.data.token)}`;

        setResetLink(link);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Could not process your request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-card">
      <h1>Forgot Password</h1>

      <p>
        Enter your username and registered email address
        to recover your account.
      </p>

      {error && <div className="error">{error}</div>}
      {message && <p>{message}</p>}

      <form onSubmit={handleSubmit}>
        <label htmlFor="username">Username</label>
        <input
          id="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        <label htmlFor="email">Registered Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <button type="submit" disabled={submitting}>
          {submitting ? "Checking..." : "Continue"}
        </button>
      </form>

      {resetLink && (
        <div className="card demo-reset-box">
          <strong>Temporary Demo Reset Link</strong>
          <p>
            This link is displayed here instead of being sent
            through email.
          </p>

          <Link to={resetLink}>Open Reset Password Page</Link>
        </div>
      )}

      <p>
        Remembered your password? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
