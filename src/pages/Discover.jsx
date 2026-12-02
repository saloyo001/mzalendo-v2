import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, RefreshCw, Sparkles } from "lucide-react";
import { SiteLayout, PageIntro } from "../components/SiteLayout.jsx";
import ArtworkCard from "../components/ArtworkCard.jsx";
import { ART_CATEGORIES, ART_THEMES } from "../data/categories.js";
import { getPublishedArtworks } from "../services/artworkService.js";
import { saveUserPreferences, readGuestPreferences, saveGuestPreferences, migrateGuestPreferencesToAccount } from "../services/socialService.js";
import { getReasonForRecommendation, pickDiscoveryArtwork, rankArtworkForViewer } from "../services/discoveryService.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

const SEEN_KEY = "mzalendo.discover.seen.v1";

export default function Discover() {
  const { user, likes, signedIn, emailVerified } = useAuth();
  const notify = useToast();
  const [artworks, setArtworks] = useState([]);
  const [preferences, setPreferences] = useState(readGuestPreferences);
  const [recommended, setRecommended] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [hasPreferences, setHasPreferences] = useState(false);

  useEffect(() => {
    let active = true;
    const preferenceRequest = user && emailVerified
      ? migrateGuestPreferencesToAccount(user.uid)
      : Promise.resolve(readGuestPreferences());
    Promise.all([getPublishedArtworks(), preferenceRequest]).then(([items, savedPreferences]) => {
      if (!active) return;
      setArtworks(items);
      setPreferences(savedPreferences);
      setHasPreferences(Boolean(savedPreferences.categories?.length || savedPreferences.themes?.length || savedPreferences.mediums?.length));
    }).catch((err) => { if (active) setError(err.message || "Could not prepare your art trail."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.uid, emailVerified]);

  const seen = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"); } catch { return []; }
  }, [recommended]);

  useEffect(() => {
    if (!loading && artworks.length && !recommended) {
      const item = pickDiscoveryArtwork(artworks, preferences, likes, seen);
      setRecommended(item || null);
    }
  }, [loading, artworks, preferences, likes, recommended, seen]);

  function toggleList(key, value) {
    setPreferences((current) => ({ ...current, [key]: current[key].includes(value) ? current[key].filter((item) => item !== value) : [...current[key], value] }));
  }

  async function persistPreferences() {
    if (!user || !emailVerified) {
      const saved = saveGuestPreferences(preferences);
      setPreferences(saved);
      setHasPreferences(true);
      notify("Your preferences have been saved on this device. Sign in to sync them across devices.", "success");
      return;
    }
    setSaving(true);
    try {
      await saveUserPreferences(user.uid, preferences);
      setHasPreferences(true);
      notify("Your art preferences have been saved.", "success");
    } catch (err) { notify(err.message || "Could not save your preferences.", "error"); }
    finally { setSaving(false); }
  }

  function surpriseAgain() {
    const recent = (() => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"); } catch { return []; } })();
    if (recommended) recent.unshift(recommended.id);
    const trimmed = recent.slice(0, 12);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(trimmed)); } catch { /* recommendations still work without browser storage */ }
    const next = pickDiscoveryArtwork(artworks, preferences, likes, trimmed);
    setRecommended(next || pickDiscoveryArtwork(artworks, preferences, likes, []));
  }

  const related = rankArtworkForViewer(artworks, preferences, likes, seen).filter((item) => item.artwork.id !== recommended?.id).slice(0, 3).map((item) => item.artwork);

  return <SiteLayout><main className="page-container">
    <PageIntro eyebrow="YOUR PERSONAL ART TRAIL" title={<>A little like you.<br/><em>A little unexpected.</em></>} description="Choose the themes and art forms you love. Your saved artworks help Mzalendo bring you a thoughtful mix of familiar favourites and new discoveries." action={<span className="discovery-note"><Sparkles size={15}/> Preference-led, not paid promotion</span>}/>
    <div className="discover-layout">
      <aside className="preference-panel">
        <div className="panel-heading"><div><span className="eyebrow">MAKE IT YOURS</span><h2>Tune your discovery.</h2></div><Compass size={22}/></div>
        <p>Choose what you want to see more of. You can change these anytime.</p>
        <h3>Art forms</h3><div className="preference-chips">{ART_CATEGORIES.map((item) => <button type="button" key={item.id} className={preferences.categories.includes(item.id) ? "preference-chip selected" : "preference-chip"} onClick={() => toggleList("categories", item.id)}>{item.shortLabel}</button>)}</div>
        <h3>Themes</h3><div className="preference-chips">{ART_THEMES.map((item) => <button type="button" key={item} className={preferences.themes.includes(item.toLowerCase()) ? "preference-chip selected" : "preference-chip"} onClick={() => toggleList("themes", item.toLowerCase())}>{item}</button>)}</div>
        <div className="preference-footer"><span>{likes.length} saved artworks shaping your taste</span><button className="button button-dark full" type="button" onClick={persistPreferences} disabled={saving}>{saving ? "Saving…" : "Save my preferences"}</button></div>
        {(!signedIn || !emailVerified) && <p className="sign-in-nudge">{signedIn ? <Link to="/verify-email">Verify your email</Link> : <Link to="/login">Sign in</Link>} to sync your choices and saved artwork across devices.</p>}
      </aside>
      <section className="recommendation-panel">
        {loading ? <div className="empty-state">Building your art trail…</div> : error ? <div className="form-alert error">{error}</div> : recommended ? <>
          <div className="recommendation-label"><span><Sparkles size={14}/> A MZALENDO PICK</span><span>NOT A STORE. A DISCOVERY.</span></div>
          <ArtworkCard artwork={recommended}/>
          <p className="recommendation-reason">{hasPreferences || likes.length ? getReasonForRecommendation(recommended, preferences, artworks, likes) : "A fresh starting point. Save artworks and choose themes to make future discoveries more personal."}</p>
          <button className="button button-red" onClick={surpriseAgain}><RefreshCw size={16}/> Surprise me again</button>
        </> : <div className="empty-state"><h2>No new recommendation right now.</h2><p>{artworks.length && likes.length ? "You've saved every artwork currently available in this collection. Explore the gallery for more work, or revisit your saved pieces." : "Once artists publish their work, your personal art trail will appear here."}</p><Link to="/collection" className="button button-dark">Explore the collection</Link></div>}
      </section>
    </div>
    {related.length > 0 && <section className="section section-flush"><div className="section-heading"><div><span className="eyebrow">KEEP EXPLORING</span><h2>More along <em>your lines.</em></h2><p>Other works that connect with your chosen interests.</p></div></div><div className="artwork-grid">{related.map((item) => <ArtworkCard artwork={item} key={item.id}/>)}</div></section>}
  </main></SiteLayout>;
}
