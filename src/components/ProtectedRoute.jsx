import { Navigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { firebaseConfigured } from "../lib/firebase.js";
import { FirebaseSetupNotice } from "./SiteLayout.jsx";

export function ProtectedRoute({ children, role }) {
  const { user, profile, authLoading, emailVerified, profileError } = useAuth();
  const location = useLocation();
  if (!firebaseConfigured) return <main className="auth-page"><FirebaseSetupNotice/></main>;
  if (authLoading) return <div className="page-loading">Checking your account…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!emailVerified) return <Navigate to="/verify-email" replace />;
  if (profileError) return <main className="auth-page"><div className="auth-card"><h1>Account needs attention</h1><p>{profileError}</p><a className="button button-dark" href="/">Return home</a></div></main>;
  if (!profile) return <div className="page-loading">Preparing your account…</div>;
  if (role && profile.role !== role) {
    return <Navigate to={profile.role === "artist" ? "/artist/dashboard" : "/customer/dashboard"} replace/>;
  }
  return children;
}

export function DashboardRedirect() {
  const { profile, authLoading, user, emailVerified, profileError } = useAuth();
  if (authLoading) return <div className="page-loading">Opening your dashboard…</div>;
  if (!user) return <Navigate to="/login" replace/>;
  if (!emailVerified) return <Navigate to="/verify-email" replace/>;
  if (profileError) return <main className="auth-page"><div className="auth-card"><h1>Account needs attention</h1><p>{profileError}</p><Link className="button button-dark" to="/">Return home</Link></div></main>;
  if (profile?.role === "artist") return <Navigate to="/artist/dashboard" replace/>;
  if (profile?.role === "customer") return <Navigate to="/customer/dashboard" replace/>;
  return <Navigate to="/" replace/>;
}
