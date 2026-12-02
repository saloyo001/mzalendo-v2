import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X, Compass, Languages, UserRound, LogOut, Settings as SettingsIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { signOutAccount } from "../services/authService.js";
import { useToast } from "../context/ToastContext.jsx";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, profile, signedIn, emailVerified } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const dashboardPath = profile?.role === "artist" ? "/artist/dashboard" : profile?.role === "customer" ? "/customer/dashboard" : "/login";

  async function handleSignOut() {
    try {
      await signOutAccount();
      notify("You have signed out.", "success");
      navigate("/");
    } catch (error) { notify(error.message || "Could not sign out.", "error"); }
  }

  const closeMenu = () => setMenuOpen(false);
  return <>
    <div className="announcement"><span>🇰🇪</span> Rooted in Kenya. Made to be seen. <span className="announcement-extra">A space for artists, collectors and curious minds.</span></div>
    <header className="site-header">
      <Link to="/" className="brand" onClick={closeMenu} aria-label="Mzalendo home">
        <span className="brand-mark">M</span>
        <span><strong>Mzalendo</strong><small>MADE WITH HEART</small></span>
      </Link>
      <button className="menu-toggle" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X/> : <Menu/>}</button>
      <nav className={`nav-links ${menuOpen ? "nav-open" : ""}`} aria-label="Main navigation">
        <NavLink to="/collection" onClick={closeMenu}>Explore art</NavLink>
        <NavLink to="/artists" onClick={closeMenu}>Artists</NavLink>
        <NavLink to="/discover" onClick={closeMenu}><Compass size={15}/> Discover</NavLink>
        <NavLink to="/language" onClick={closeMenu}><Languages size={15}/> Language help</NavLink>
        <a href="/#about" onClick={closeMenu}>Our story</a>
      </nav>
      <div className="header-actions">
        <Link className="settings-link" to="/settings" title="Settings" aria-label="Settings"><SettingsIcon size={17}/><span>Settings</span></Link>
        {signedIn ? <>
          {emailVerified ? <Link className="header-dashboard" to={dashboardPath} title="Open your dashboard"><UserRound size={16}/><span>{profile?.role === "artist" ? "Artist studio" : "My collection"}</span></Link> : <Link className="header-dashboard" to="/verify-email"><UserRound size={16}/><span>Verify email</span></Link>}
          <button className="icon-button" onClick={handleSignOut} title={`Sign out ${user?.email || ""}`} aria-label="Sign out"><LogOut size={18}/></button>
        </> : <>
          <Link className="header-login" to="/login">Log in</Link>
          <Link className="button button-dark small" to="/signup">Join Mzalendo</Link>
        </>}
      </div>
    </header>
  </>;
}

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-brand"><Link className="brand" to="/"><span className="brand-mark">M</span><span><strong>Mzalendo</strong><small>MADE WITH HEART</small></span></Link><p>A home for Kenyan creativity, the people behind it and the stories that deserve to be seen.</p></div>
      <div><h3>Explore</h3><Link to="/collection">The collection</Link><Link to="/artists">Artists</Link><Link to="/discover">Discover for you</Link></div>
      <div><h3>Community</h3><Link to="/signup/artist">Join as an artist</Link><Link to="/signup/customer">Join as an art lover</Link><Link to="/language">Language companion</Link></div>
      <div><h3>Information</h3><a href="/#about">About Mzalendo</a><Link to="/settings">Settings</Link><Link to="/artisan-participation-agreement">Artisan Participation Agreement</Link><Link to="/collection">Contact an artist</Link></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} Mzalendo. Made in Kenya.</span><span>Artists own their work. We help their stories travel.</span></div>
  </footer>;
}

export function SiteLayout({ children }) {
  return <div className="site-shell"><SiteHeader/>{children}<SiteFooter/></div>;
}

export function PageIntro({ eyebrow, title, description, action }) {
  return <section className="page-intro"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="page-intro-action">{action}</div>}</section>;
}

export function FirebaseSetupNotice() {
  return <div className="setup-notice"><strong>Firebase connection needed</strong><p>The public gallery preview works locally. To create accounts, save artwork or publish artist profiles, add your Firebase Web App settings to <code>.env</code> and restart Vite. See the README for exact steps.</p></div>;
}
