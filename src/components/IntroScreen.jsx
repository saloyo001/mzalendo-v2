import { useEffect, useState } from "react";

export default function IntroScreen() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reducedMotion) return undefined;

    try {
      if (sessionStorage.getItem("mzalendo.intro.seen")) return undefined;
    } catch {
      // If storage is unavailable, the intro can still run once for this mount.
    }

    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
      try { sessionStorage.setItem("mzalendo.intro.seen", "1"); } catch { /* visual only */ }
    }, 2200);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;
  return <div className="intro-screen" aria-label="Mzalendo introduction" role="presentation">
    <div className="intro-sun"/>
    <img className="intro-skyline" src="/images/nairobi-skyline.jpeg" alt=""/>
    <img className="intro-matatu" src="/images/nairobi-matatu.png" alt=""/>
    <div className="intro-wordmark">MZALENDO</div>
    <p>Rooted in Kenya. Made to be seen.</p>
  </div>;
}
