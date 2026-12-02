import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Brush, Heart, CheckCircle2 } from "lucide-react";
import { SiteLayout } from "../components/SiteLayout.jsx";
import { ART_CATEGORIES } from "../data/categories.js";
import { createAccount } from "../services/authService.js";
import { firebaseConfigured } from "../lib/firebase.js";

function SignupChoice() {
  return <SiteLayout><main className="auth-page"><section className="auth-card auth-choice-card">
    <Link className="auth-brand" to="/">Mzalendo</Link><span className="eyebrow">JOIN THE COMMUNITY</span><h1>How would you like to be part of Mzalendo?</h1><p>Both paths lead to the same community. Choose the one that best describes how you want to take part.</p>
    <div className="signup-choice-grid">
      <Link to="/signup/customer" className="signup-choice"><span className="signup-choice-icon"><Heart/></span><h2>I'm an art lover</h2><p>Discover artworks, save your favourites, follow artists and build a collection of stories that inspire you.</p><b>Create an art lover account <ArrowRight size={15}/></b></Link>
      <Link to="/signup/artist" className="signup-choice artist-choice"><span className="signup-choice-icon"><Brush/></span><h2>I'm an artist</h2><p>Create your artist profile, share your practice, publish artwork and connect with people who appreciate it.</p><b>Create an artist account <ArrowRight size={15}/></b></Link>
    </div>
    <p className="auth-footnote">Already part of Mzalendo? <Link to="/login">Log in</Link></p><Link className="auth-back" to="/">Back to Mzalendo</Link>
  </section></main></SiteLayout>;
}

function SignupForm({ role }) {
  const navigate = useNavigate();
  const isArtist = role === "artist";
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirmPassword: "", artistName: "", location: "", bio: "", specialties: [], interests: [], agreementAccepted: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const toggleChoice = (key, value) => setForm((current) => ({ ...current, [key]: current[key].includes(value) ? current[key].filter((item) => item !== value) : [...current[key], value] }));

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (form.password.length < 10) { setError("Use at least 10 characters for a stronger password."); return; }
    if (form.password !== form.confirmPassword) { setError("Your passwords do not match."); return; }
    if (isArtist && !form.agreementAccepted) { setError("Read and accept the Artisan Participation Agreement to continue."); return; }
    setBusy(true);
    try {
      const result = await createAccount({ ...form, role, specialties: form.specialties, interests: form.interests });
      navigate("/verify-email", { replace: true, state: { newAccount: true, verificationEmailSent: result.verificationEmailSent } });
    } catch (err) {
      setError(err.code === "auth/email-already-in-use" ? "An account already uses this email. Try logging in instead." : err.code === "auth/weak-password" ? "Choose a stronger password." : err.message || "We couldn't create your account.");
    } finally { setBusy(false); }
  }

  return <SiteLayout><main className="auth-page"><section className="auth-card signup-form-card">
    <Link className="auth-brand" to="/">Mzalendo</Link>
    <span className="eyebrow">{isArtist ? "FOR KENYAN CREATORS" : "FOR ART LOVERS & COLLECTORS"}</span>
    <h1>{isArtist ? "Give your work a home." : "Make room for more art."}</h1>
    <p>{isArtist ? "Create your artist profile and start sharing the work and stories that matter to you. You decide when your profile becomes public." : "Build a personal collection, follow artists and discover work you might never have found otherwise."}</p>
    {!firebaseConfigured && <div className="form-alert warning">Firebase isn't connected yet. You can review this signup flow, but account creation becomes available after setup.</div>}
    <form className="auth-form-fields" onSubmit={handleSubmit}>
      <label>Your name<input value={form.fullName} onChange={(e) => update("fullName", e.target.value)} autoComplete="name" maxLength={80} required placeholder="Your full name"/></label>
      {isArtist && <>
        <label>Artist or studio name<input value={form.artistName} onChange={(e) => update("artistName", e.target.value)} maxLength={80} required placeholder="The name you create under"/></label>
        <label>Where are you based?<input value={form.location} onChange={(e) => update("location", e.target.value)} maxLength={120} placeholder="Town or county, Kenya"/></label>
        <label>Tell us a little about your practice<textarea value={form.bio} onChange={(e) => update("bio", e.target.value)} maxLength={1200} rows={3} placeholder="What do you make? What inspires your work?"/></label>
        <fieldset className="choice-fieldset"><legend>What kind of work do you create?</legend><div className="checkbox-chip-list">{ART_CATEGORIES.map((item) => <label key={item.id} className={form.specialties.includes(item.id) ? "checkbox-chip checked" : "checkbox-chip"}><input type="checkbox" checked={form.specialties.includes(item.id)} onChange={() => toggleChoice("specialties", item.id)}/>{item.shortLabel}</label>)}</div></fieldset>
      </>}
      <label>Email address<input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} autoComplete="email" required placeholder="you@example.com"/></label>
      <label>Create a password<input type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => update("password", e.target.value)} autoComplete="new-password" minLength={10} required placeholder="At least 10 characters"/></label>
      <label>Confirm your password<input type={showPassword ? "text" : "password"} value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)} autoComplete="new-password" minLength={10} required placeholder="Enter the password again"/></label>
      <label className="show-password-control"><input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)}/> Show passwords</label>
      {!isArtist && <fieldset className="choice-fieldset"><legend>What would you like to explore? <span>Optional</span></legend><div className="checkbox-chip-list">{ART_CATEGORIES.map((item) => <label key={item.id} className={form.interests.includes(item.id) ? "checkbox-chip checked" : "checkbox-chip"}><input type="checkbox" checked={form.interests.includes(item.id)} onChange={() => toggleChoice("interests", item.id)}/>{item.shortLabel}</label>)}</div><small>These choices help us get your first art recommendations started.</small></fieldset>}
      {isArtist && <div className="agreement-check"><label><input type="checkbox" checked={form.agreementAccepted} onChange={(e) => update("agreementAccepted", e.target.checked)}/><span>I have read and agree to the <Link to="/artisan-participation-agreement" target="_blank">Artisan Participation Agreement</Link>.</span></label><small>The full agreement stays within the application and is recorded with the version you accept.</small></div>}
      {error && <div className="form-alert error" role="alert">{error}</div>}
      <button className="button button-green full" type="submit" disabled={busy || !firebaseConfigured}>{busy ? "Creating your account…" : isArtist ? "Create artist account" : "Create art lover account"} <ArrowRight size={16}/></button>
    </form>
    <div className="auth-footnote">Already have an account? <Link to="/login">Log in</Link></div>
    <Link className="auth-back" to="/signup">Choose a different account type</Link>
  </section></main></SiteLayout>;
}

export default function SignUp() {
  const { role } = useParams();
  if (role !== "artist" && role !== "customer") return <SignupChoice/>;
  return <SignupForm role={role}/>;
}
