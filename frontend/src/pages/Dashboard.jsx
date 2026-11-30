import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

 
// TEMPORARY placeholder: it only proves that login and protected routes work.
// We will replace it with the real dashboard (budget cards, totals) later.
export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  //homeless users are asked to get a house 
  if (!user.profile?.household) return <Navigate to="/household" replace />;

  function handleLogout() {
    logout();
    navigate("/login");
  }
 
  return (
    <div className="page">
      <h1>Dashboard</h1>
      <p>Logged in as {user.username}</p>
      <p>Household: {user.profile?.household?.house_name ?? "none yet"}</p>
      <button onClick={handleLogout}>Log out</button>
    </div>
  );
}
