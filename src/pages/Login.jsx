import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { SiteLayout } from "../components/SiteLayout.jsx";
import { signInAccount } from "../services/authService.js";
import { firebaseConfigured } from "../lib/firebase.js";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function handleSubmit(event) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const result = await signInAccount(email, password);
      if (result.needsVerification) navigate("/verify-email", { replace: true, state: { verificationEmailSent: result.verificationEmailSent } });
      else navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (err) {
      setError(err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found" ? "Email or password wasn't recognised. Check your details and try again." : err.message || "We couldn't log you in.");
    } finally { setBusy(false); }
  }
  return <SiteLayout><main className="auth-page"><section className="auth-card auth-login-card">
    <Link className="auth-brand" to="/">Mzalendo</Link><span className="eyebrow">WELCOME BACK</span><h1>Your art community is here.</h1><p>Log in to continue discovering, sharing and connecting.</p>
    {!firebaseConfigured && <div className="form-alert warning">Connect Firebase to enable real accounts. The form is ready for your Firebase project.</div>}
    <form className="auth-form-fields" onSubmit={handleSubmit}>
      <label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required/></label>
      <label>Password<div className="password-field"><input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
      <div className="auth-form-row"><Link to="/forgot-password">Forgot password?</Link><span>Secure Firebase sign-in</span></div>
      {error && <div className="form-alert error" role="alert">{error}</div>}
      <button className="button button-green full" type="submit" disabled={busy || !firebaseConfigured}>{busy ? "Logging in…" : "Log in"} <ArrowRight size={16}/></button>
    </form>
    <div className="auth-footnote">New to Mzalendo? <Link to="/signup">Choose how to join</Link></div><Link className="auth-back" to="/">Back to Mzalendo</Link>
  </section></main></SiteLayout>;
}
