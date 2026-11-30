import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "./Navbar";
 
// Wrap any page that needs a logged-in user:
//   <ProtectedRoute><Dashboard /></ProtectedRoute>
// It also shows the Navbar above every private page, so pages don't repeat it.
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
 
  // Still checking the saved token? Wait. Redirecting now would log you
  // out of the app every time you refresh the page.
  if (loading) return <p className="page">Loading...</p>;
 
  // Checked and nobody is logged in: go to the login page.
  if (!user) return <Navigate to="/login" replace />;
 
  return (
    <>
      <Navbar />
      {children}
    </>
  );
}
 