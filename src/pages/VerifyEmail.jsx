import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { MailCheck, RefreshCw } from "lucide-react";
import { SiteLayout } from "../components/SiteLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { resendVerificationEmail, refreshVerificationStatus } from "../services/authService.js";

export default function VerifyEmail() {
  const { user, refreshProfile, syncVerifiedStatus } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const verificationEmailSent = location.state?.verificationEmailSent !== false;
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function resend() {
    setBusy(true); setMessage(""); setError("");
    try { await resendVerificationEmail(); setMessage("A fresh verification email has been sent. Check your inbox and spam folder."); }
    catch (err) { setError(err.message || "Could not send the email. Sign in again and retry."); }
    finally { setBusy(false); }
  }
  async function checkStatus() {
    setBusy(true); setMessage(""); setError("");
    try {
      const verified = await refreshVerificationStatus();
      if (verified) { syncVerifiedStatus(); await refreshProfile(); navigate("/dashboard", { replace: true }); }
      else setMessage("Your email is not verified yet. Open the verification link in your email, then check again.");
    } catch (err) { setError(err.message || "Could not check verification status."); }
    finally { setBusy(false); }
  }
  return <SiteLayout><main className="auth-page"><section className="auth-card verify-card">
    <Link className="auth-brand" to="/">Mzalendo</Link><div className="auth-feature-icon"><MailCheck size={28}/></div><span className="eyebrow">ONE QUICK SECURITY STEP</span><h1>Check your inbox.</h1><p>{verificationEmailSent ? "We sent a verification link to" : "Your account is created, but the verification email could not be sent yet. Use the resend button below. The address on your account is"} <strong>{user?.email || "your email address"}</strong>. Verify your email before opening your Mzalendo dashboard.</p>
    <button className="button button-green full" type="button" onClick={checkStatus} disabled={busy}>I've verified my email <RefreshCw size={15}/></button>
    <button className="button button-outline full" type="button" onClick={resend} disabled={busy}>Resend verification email</button>
    {message && <div className="form-alert success">{message}</div>}{error && <div className="form-alert error">{error}</div>}
    <p className="auth-footnote">Wrong email? <Link to="/login">Return to login</Link></p>
  </section></main></SiteLayout>;
}
