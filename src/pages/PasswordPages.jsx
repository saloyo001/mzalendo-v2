import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { auth } from "../lib/firebase.js";
import { requestPasswordReset } from "../services/authService.js";
import { SiteLayout } from "../components/SiteLayout.jsx";

export function ForgotPassword() {
  const [email, setEmail] = useState(""); const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try { await requestPasswordReset(email); setMessage("If an account exists for that email, a reset link has been sent. Check your inbox and spam folder."); }
    catch (err) { setError(err.message || "Could not send the reset email."); }
    finally { setBusy(false); }
  }
  return <SiteLayout><main className="auth-page"><section className="auth-card"><Link className="auth-brand" to="/">Mzalendo</Link><span className="eyebrow">ACCOUNT RECOVERY</span><h1>Reset your password.</h1><p>Enter the email connected to your account. We'll send a secure reset link.</p><form className="auth-form-fields" onSubmit={submit}><label>Email address<input value={email} onChange={(e)=>setEmail(e.target.value)} type="email" required autoComplete="email"/></label>{error && <div className="form-alert error">{error}</div>}{message && <div className="form-alert success">{message}</div>}<button className="button button-green full" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button></form><Link className="auth-back" to="/login">Back to login</Link></section></main></SiteLayout>;
}

export function ResetPassword() {
  const navigate = useNavigate(); const code = new URLSearchParams(window.location.search).get("oobCode");
  const [email, setEmail] = useState(""); const [ready, setReady] = useState(false); const [message, setMessage] = useState("Checking your reset link…"); const [error, setError] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!code || !auth) { setMessage("Open this page using the password reset link sent to your email. If the link expired, request a new one."); return; }
    verifyPasswordResetCode(auth, code).then((accountEmail) => { setEmail(accountEmail); setReady(true); setMessage("Choose a new password for your account."); }).catch(() => setMessage("This reset link is invalid or expired. Request another reset link."));
  }, [code]);
  async function submit(event) {
    event.preventDefault(); setError("");
    if (password.length < 10) { setError("Use at least 10 characters for your new password."); return; }
    if (password !== confirm) { setError("Your passwords do not match."); return; }
    setBusy(true);
    try { await confirmPasswordReset(auth, code, password); setMessage("Password updated. You can now log in with your new password."); setReady(false); }
    catch (err) { setError(err.message || "Could not update your password."); }
    finally { setBusy(false); }
  }
  return <SiteLayout><main className="auth-page"><section className="auth-card"><Link className="auth-brand" to="/">Mzalendo</Link><span className="eyebrow">ACCOUNT RECOVERY</span><h1>Choose a new password.</h1><p>{message}</p>{email && <p className="auth-muted">Account: {email}</p>}{ready && <form className="auth-form-fields" onSubmit={submit}><label>New password<input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} required minLength={10} autoComplete="new-password"/></label><label>Confirm new password<input type="password" value={confirm} onChange={(e)=>setConfirm(e.target.value)} required minLength={10} autoComplete="new-password"/></label>{error && <div className="form-alert error">{error}</div>}<button className="button button-green full" disabled={busy}>{busy ? "Updating…" : "Update password"}</button></form>}{!ready && error && <div className="form-alert error">{error}</div>}<Link className="auth-back" to="/login">Back to login</Link></section></main></SiteLayout>;
}
