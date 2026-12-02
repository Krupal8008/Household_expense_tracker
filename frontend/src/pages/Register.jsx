import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// DRF returns errors per field like {username:["username already exists."]}.
function formatErrors(data) {
  if (!data || typeof data !== "object") return "Something went wrong. Please try again.";
  return Object.entries(data)
    //adds all individual errors into a key-pain array 
    .map(([field, messages]) => `${field}: ${[].concat(messages).join(" ")}`)
    .join(" | ");
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      // creates the account, then logs in
      await register(username, email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(formatErrors(err.response?.data));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-card">
      <h1>Create account</h1>
      {/* only load when error occurs */}
      {error && <div className="error">{error}</div>}

      <form onSubmit={handleSubmit} autoComplete="off">
        <label htmlFor="username">Username</label>
        <input
          id="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          autoFocus
        />

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password">Password (at least 8 characters)</label>
        <input
          id="password"
          type="password"
          value={password}
          autoComplete="off"
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit" disabled={submitting}>
          {submitting ? "Creating..." : "Sign up"}
        </button>
      </form>

      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
