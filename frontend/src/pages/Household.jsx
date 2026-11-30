import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
 
// Turns whatever shape of error Django sent into one readable line:
//   ["You already belong..."]            (a plain list)
//   { detail: "..." }                    (permission errors)
//   { house_name: ["This field..."] }    (per-field errors)
function formatErrors(data) {
  if (!data) return "Something went wrong. Please try again.";
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(" ");
  if (data.detail) return data.detail;
  return Object.entries(data)
    .map(([field, messages]) => `${field}: ${[].concat(messages).join(" ")}`)
    .join(" | ");
}
 
export default function Household() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
 
  const [houseName, setHouseName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
 
  const household = user.profile?.household; // null if the user has not joined one yet
 
  // Create a new household (the creator becomes the owner)
  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/household/", { house_name: houseName });
      await refreshUser(); // reload /me/ so the app knows we now have a household
      navigate("/dashboard");
    } catch (err) {
      setError(formatErrors(err.response?.data));
    } finally {
      setSubmitting(false);
    }
  }
 
  // Join an existing household with its invite code
  async function handleJoin(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/household/join/", { invite_code: inviteCode.trim() });
      await refreshUser();
      navigate("/dashboard");
    } catch (err) {
      setError(formatErrors(err.response?.data));
    } finally {
      setSubmitting(false);
    }
  }
 
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(household.invite_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000); // hide "Copied!" after 2 seconds
    } catch {
      // clipboard blocked: the code is still visible on screen to copy by hand
    }
  }
 
  // CASE 1: already in a household, so show its details and the invite code to share
  if (household) {
    return (
      <div className="page">
        <h1>{household.house_name}</h1>
        <div className="card">
          <p>Your role: {user.profile.role}</p>
          <p>Share this code so others can join your household:</p>
          <span className="invite">{household.invite_code}</span>
          <button className="secondary" onClick={copyCode}>
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <button onClick={() => navigate("/dashboard")}>Go to dashboard</button>
      </div>
    );
  }
 
  // CASE 2: no household yet, so offer to create one or join one
  return (
    <div className="page">
      <h1>Set up your household</h1>
      <p>Hi {user.username}! Create a new household, or join one with an invite code.</p>
      {error && <div className="error">{error}</div>}
 
      <div className="card">
        <h2>Create a household</h2>
        <form onSubmit={handleCreate}>
          <label htmlFor="houseName">Household name</label>
          <input
            id="houseName"
            value={houseName}
            onChange={(e) => setHouseName(e.target.value)}
            placeholder="e.g. Patel Home"
            required
          />
          <button type="submit" disabled={submitting} style={{ marginTop: 16 }}>
            Create
          </button>
        </form>
      </div>
 
      <div className="card">
        <h2>Join with an invite code</h2>
        <form onSubmit={handleJoin}>
          <label htmlFor="inviteCode">Invite code</label>
          <input
            id="inviteCode"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            required
          />
          <button type="submit" disabled={submitting} style={{ marginTop: 16 }}>
            Join
          </button>
        </form>
      </div>
 
      <button className="secondary" onClick={logout}>
        Log out
      </button>
    </div>
  );
}
 