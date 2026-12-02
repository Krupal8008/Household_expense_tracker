
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Get the logged-in user's username
  const username = user?.username || "User";

  // Get household name safely
  const householdName =
    user?.profile?.household?.house_name || "Expense Tracker";

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <nav className="navbar">

      {/* Household name */}
      <strong className="navbar-brand">
        {householdName}
      </strong>

      {/* Navigation links */}
      <div className="nav-links">
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/expenses">Expenses</NavLink>
        <NavLink to="/budgets">Budgets</NavLink>
        <NavLink to="/household">Household</NavLink>
      </div>

      {/* Logged-in user and logout */}
      <div className="navbar-right">

        <div className="navbar-user">
          

          <span className="navbar-username">
            {username}
          </span>
        </div>

        <button
          className="secondary"
          onClick={handleLogout}
        >
          Log out
        </button>

      </div>

    </nav>
  );
}
