import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/client";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();

  const uid = searchParams.get("uid");
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await api.post("/auth/reset-password/", {
        uid,
        token,
        new_password: password,
      });

      setSuccess(response.data.message);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      const data = err.response?.data;
      const passwordErrors = data?.new_password;

      setError(
        Array.isArray(passwordErrors)
          ? passwordErrors.join(" ")
          : data?.detail || "Password reset failed. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!uid || !token) {
    return (
      <div className="auth-card">
        <h1>Invalid Reset Link</h1>
        <p>The reset link is missing or invalid.</p>
        <Link to="/forgot-password">Request another reset link</Link>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h1>Reset Password</h1>

      {error && <div className="error">{error}</div>}

      {success ? (
        <>
          <p>{success}</p>
          <Link to="/login">Go to Login</Link>
        </>
      ) : (
        <form onSubmit={handleSubmit}>
          <label htmlFor="password">New Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <label htmlFor="confirmPassword">Confirm Password</label>
          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={submitting}>
            {submitting ? "Updating..." : "Reset Password"}
          </button>
        </form>
      )}
    </div>
  );
}