import { Link } from "react-router-dom";
import { Sun, ShieldCheck, Accessibility } from "lucide-react";
import { SiteLayout, PageIntro } from "../components/SiteLayout.jsx";
import { useTheme } from "../context/ThemeContext.jsx";

export default function Settings() {
  const { theme } = useTheme();

  return <SiteLayout><main className="page-container settings-page">
    <PageIntro eyebrow="YOUR MZALENDO EXPERIENCE" title={<>Make yourself<br/><em>at home.</em></>} description="Adjust the way Mzalendo appears on this device. Your preference is saved in this browser."/>
    <section className="settings-card">
      <div className="settings-section-icon"><Sun size={20}/></div>
      <div className="settings-section-copy">
        <h2>Appearance</h2>
        <p>Current appearance: <strong>{theme === "dark" ? "Dark" : "Light"}.</strong> Use the small moon/sun button at the bottom-right of any page to switch instantly. Your choice is saved on this device, and the artwork itself is never recoloured.</p>
      </div>
    </section>
    <section className="settings-card">
      <div className="settings-section-icon"><Accessibility size={20}/></div>
      <div className="settings-section-copy">
        <h2>Motion and accessibility</h2>
        <p>Mzalendo respects your device's reduced-motion setting. You can also disable most animations in your operating system's accessibility preferences.</p>
        <small className="settings-note">Keyboard focus outlines, form labels and text descriptions are kept available in both appearances.</small>
      </div>
    </section>
    <section className="settings-card">
      <div className="settings-section-icon"><ShieldCheck size={20}/></div>
      <div className="settings-section-copy">
        <h2>Account and privacy</h2>
        <p>Account security, email verification and saved artwork are managed separately from appearance.</p>
        <div className="settings-links"><Link to="/dashboard">Open my dashboard</Link><Link to="/artisan-participation-agreement">Read the Artisan Participation Agreement</Link></div>
      </div>
    </section>
  </main></SiteLayout>;
}
