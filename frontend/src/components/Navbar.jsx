import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
 
export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
 
  function handleLogout() {
    logout();
    navigate("/login");
  }
 
  return (
    <nav className="navbar">
      <strong>{user.profile?.household?.house_name ?? "Expense Tracker"}</strong>
 
      {/* NavLink is a Link that knows when it is the current page (adds class "active") */}
      <div className="nav-links">
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/expenses">Expenses</NavLink>
        <NavLink to="/budgets">Budgets</NavLink>
        <NavLink to="/household">Household</NavLink>
      </div>
 
      <button className="secondary" onClick={handleLogout}>
        Log out
      </button>
    </nav>
  );
}
 