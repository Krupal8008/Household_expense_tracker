
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

function formatErrors(data) {
  if (!data) return "Something went wrong. Please try again.";
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(" ");
  if (data.detail) return data.detail;

  return Object.entries(data)
    .map(([field, messages]) =>
      `${field}: ${[].concat(messages).join(" ")}`
    )
    .join(" | ");
}

export default function Household() {

  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const household = user.profile?.household;

  const [houseName, setHouseName] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  const [error, setError] = useState("");
  const [memberError, setMemberError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const [regenerating, setRegenerating] = useState(false);
  const [inviteError, setInviteError] = useState("");

  const [members, setMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Load members whenever the current household is available.
  useEffect(() => {

    if (!household?.id) {
      setMembers([]);
      return;
    }

    let active = true;

    async function loadMembers() {

      setLoadingMembers(true);
      setMemberError("");

      try {

        const response = await api.get("/household/members/");

        if (active) {
          setMembers(response.data);
        }

      } catch (err) {

        if (active) {
          setMemberError(
            formatErrors(err.response?.data)
          );
        }

      } finally {

        if (active) {
          setLoadingMembers(false);
        }
      }
    }

    loadMembers();

    return () => {
      active = false;
    };

  }, [household?.id]);


  async function handleCreate(e) {

    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {

      await api.post("/household/", {
        house_name: houseName.trim()
      });

      await refreshUser();
      navigate("/dashboard");

    } catch (err) {

      setError(formatErrors(err.response?.data));

    } finally {
      setSubmitting(false);
    }
  }


  async function handleJoin(e) {

    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {

      await api.post("/household/join/", {
        invite_code: inviteCode.trim()
      });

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

      await navigator.clipboard.writeText(
        household.invite_code
      );

      setCopied(true);
      setTimeout(() => setCopied(false), 2000);

    } catch {
      setMemberError(
        "Could not copy automatically. Please copy the code manually."
      );
    }
  }


  async function regenerateCode() {

    if (!window.confirm(
      "Create a new invite code? The current code will stop working."
    )) return;

    setInviteError("");
    setRegenerating(true);

    try {

      await api.post("/household/invite-code/");

      setCopied(false);
      await refreshUser();

    } catch (err) {
      setInviteError(formatErrors(err.response?.data));
    } finally {
      setRegenerating(false);
    }
  }


  // ----------------------------------
  // CASE 1: USER ALREADY HAS A HOUSEHOLD
  // ----------------------------------

  if (household) {

    return (

      <div className="page household-page">

        <div className="household-hero">

          <div>
            <span className="eyebrow">
              YOUR HOUSEHOLD
            </span>

            <h1>{household.house_name}</h1>

            <p>
              Manage your household and see everyone
              who is part of it.
            </p>
          </div>

          <span className={`role-pill ${user.profile.role}`}>
            {user.profile.role}
          </span>

        </div>


        <div className="household-layout">

          {/* INVITE SECTION */}

          <section className="card invite-card">

            <div className="section-heading">

              <div>
                <span className="section-icon invite-icon">
                  ✉
                </span>

                <h2>Invite members</h2>
              </div>

            </div>

            <p>
              Share this invite code with someone
              you want to add to your household.
            </p>

            <div className="invite-code-box">

              <span className="invite">
                {household.invite_code}
              </span>

              <button
                className="primary-button"
                onClick={copyCode}
              >
                {copied ? "✓ Copied!" : "Copy code"}
              </button>

            </div>

            <small>
              Anyone with this code can join your household.
            </small>

            {inviteError && (
              <div className="error">
                {inviteError}
              </div>
            )}

            {user.profile.role === "owner" && (
              <button
                type="button"
                className="secondary"
                onClick={regenerateCode}
                disabled={regenerating}
              >
                {regenerating ? "Generating..." : "Generate new code"}
              </button>
            )}

          </section>


          {/* MEMBERS SECTION */}

          <section className="card members-card">

            <div className="members-heading">

              <div>
                <span className="section-icon members-icon">
                  ♡
                </span>

                <h2>Household members</h2>
              </div>

              <span className="member-count">
                {members.length}{" "}
                {members.length === 1 ? "member" : "members"}
              </span>

            </div>

            {memberError && (
              <div className="error">
                {memberError}
              </div>
            )}

            {loadingMembers ? (

              <p>Loading household members...</p>

            ) : members.length === 0 ? (

              <p>No members found.</p>

            ) : (

              <div className="members-list">

                {members.map((member) => {

                  const isCurrentUser =
                    member.user_id === user.id;

                  const initials = member.username
                    .slice(0, 2)
                    .toUpperCase();

                  return (

                    <div
                      className="member-row"
                      key={member.user_id}
                    >

                      <div className="member-avatar">
                        {initials}
                      </div>

                      <div className="member-info">

                        <strong>
                          {member.username}
                          {isCurrentUser && (
                            <span className="you-label">
                              (You)
                            </span>
                          )}
                        </strong>

                        <small>
                          {member.role === "owner"
                            ? "Household owner"
                            : "Household member"}
                        </small>

                      </div>

                      <span
                        className={`member-role ${member.role}`}
                      >
                        {member.role === "owner"
                          ? "♛ Owner"
                          : "Member"}
                      </span>

                    </div>

                  );

                })}

              </div>

            )}

          </section>

        </div>


        <div className="household-footer">

          <button
            className="glass-button"
            onClick={() => navigate("/dashboard")}
          >
            ← Back to dashboard
          </button>

          <button
            className="glass-button logout-button"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Log out
          </button>

        </div>

      </div>

    );
  }


  // ----------------------------------
  // CASE 2: USER HAS NO HOUSEHOLD
  // ----------------------------------

  return (

    <div className="page household-page">

      <div className="household-hero">

        <div>
          <span className="eyebrow">
            GET STARTED
          </span>

          <h1>Set up your household</h1>

          <p>
            Hi {user.username}! Create a household
            or join one using an invite code.
          </p>
        </div>

      </div>


      {error && (
        <div className="error">
          {error}
        </div>
      )}


      <div className="setup-grid">

        <section className="card setup-card">

          <span className="section-icon invite-icon">
            +
          </span>

          <h2>Create a household</h2>

          <p>
            Start a new household and invite other
            people to manage expenses together.
          </p>

          <form onSubmit={handleCreate} autoComplete="off">

            <label htmlFor="houseName">
              Household name
            </label>

            <input
              id="houseName"
              value={houseName}
              onChange={(e) => setHouseName(e.target.value)}
              placeholder="e.g. Patel Home"
              autoComplete="off"
              spellCheck={false}
              autoCorrect="off"
              required
            />

            <button
              className="primary-button"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create household"}
            </button>

          </form>

        </section>


        <section className="card setup-card">

          <span className="section-icon members-icon">
            ↗
          </span>

          <h2>Join a household</h2>

          <p>
            Already have an invite code?
            Enter it to join your existing household.
          </p>

          <form onSubmit={handleJoin}>

            <label htmlFor="inviteCode">
              Invite code
            </label>

            <input
              id="inviteCode"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="Enter invite code"
              autoComplete="off"
              spellCheck={false}
              autoCorrect="off"
              required
            />

            <button
              className="primary-button"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Joining..." : "Join household"}
            </button>

          </form>

        </section>

      </div>


      <button
        className="glass-button"
        onClick={() => {
          logout();
          navigate("/login");
        }}
      >
        Log out
      </button>
    </div>
  );
}
