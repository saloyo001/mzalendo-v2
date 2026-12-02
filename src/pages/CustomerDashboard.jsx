import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, SlidersHorizontal, Users } from "lucide-react";
import { SiteLayout } from "../components/SiteLayout.jsx";
import ArtworkCard from "../components/ArtworkCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { ART_CATEGORIES, ART_THEMES } from "../data/categories.js";
import { getArtworkById, getPublicArtistProfiles } from "../services/artworkService.js";
import { loadUserPreferences, saveUserPreferences, getFollowedArtistIds, toggleFollowArtist } from "../services/socialService.js";

export default function CustomerDashboard() {
  const { user, profile, likes } = useAuth();
  const notify = useToast();
  const [savedArtworks, setSavedArtworks] = useState([]);
  const [artists, setArtists] = useState([]);
  const [followed, setFollowed] = useState([]);
  const [preferences, setPreferences] = useState({ categories: [], themes: [], mediums: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([Promise.all(likes.map((id) => getArtworkById(id).catch(() => null))), loadUserPreferences(user.uid), getPublicArtistProfiles(), getFollowedArtistIds(user.uid)]).then(([saved, prefs, publicArtists, followIds]) => {
      if (!active) return;
      setSavedArtworks(saved.filter(Boolean)); setPreferences(prefs); setArtists(publicArtists); setFollowed(followIds);
    }).catch((err) => notify(err.message || "Could not load your collection.", "error")).finally(() => setLoading(false));
    return () => { active = false; };
  }, [user.uid, likes, notify]);

  function toggle(key, value) { setPreferences((current) => ({...current,[key]:current[key].includes(value)?current[key].filter((item)=>item!==value):[...current[key],value]})); }
  async function savePreferences(event) {
    event.preventDefault(); setSaving(true);
    try { await saveUserPreferences(user.uid, preferences); notify("Your preferences have been saved.", "success"); }
    catch (err) { notify(err.message || "Could not save preferences.", "error"); }
    finally { setSaving(false); }
  }
  async function follow(artistId) {
    try { const next = await toggleFollowArtist(user.uid, artistId, followed.includes(artistId)); setFollowed((current) => next ? [...current, artistId] : current.filter((id) => id !== artistId)); }
    catch (err) { notify(err.message || "Could not update followed artists.", "error"); }
  }

  return <SiteLayout><main className="dashboard-container">
    <div className="dashboard-welcome"><div><span className="eyebrow">YOUR PERSONAL COLLECTION</span><h1>Welcome back, <em>{profile?.displayName?.split(" ")[0] || "art lover"}.</em></h1><p>Keep the work you love close and find new artists to follow.</p></div><Link className="button button-red" to="/discover">Discover something new</Link></div>
    <div className="dashboard-stats"><div><span>Saved artworks</span><strong>{likes.length}</strong></div><div><span>Artists followed</span><strong>{followed.length}</strong></div><div><span>Your interests</span><strong>{preferences.categories.length + preferences.themes.length}</strong></div></div>
    <section className="dashboard-section"><div className="section-heading compact-heading"><div><span className="eyebrow">YOUR PERSONAL COLLECTION</span><h2>Artworks you saved.</h2><p>Things you want to revisit, remember or learn more about.</p></div><Heart size={22}/></div>
      {loading ? <div className="page-loading">Loading your collection…</div> : savedArtworks.length ? <div className="artwork-grid">{savedArtworks.map((item)=><ArtworkCard artwork={item} key={item.id}/>)}</div> : <div className="empty-state"><Heart size={30}/><h3>Your collection is waiting.</h3><p>Tap the heart on any artwork to save it here. You can save pieces from the public gallery as you explore.</p><Link className="button button-dark" to="/collection">Explore artworks</Link></div>}
    </section>
    <section className="dashboard-section preferences-dashboard"><div className="section-heading compact-heading"><div><span className="eyebrow">MAKE DISCOVERY PERSONAL</span><h2>Your interests.</h2><p>These choices help Mzalendo suggest work related to what you enjoy.</p></div><SlidersHorizontal size={22}/></div>
      <form className="dashboard-form" onSubmit={savePreferences}><fieldset className="choice-fieldset field-wide"><legend>Art forms you enjoy</legend><div className="checkbox-chip-list">{ART_CATEGORIES.map((item)=><label key={item.id} className={preferences.categories.includes(item.id)?"checkbox-chip checked":"checkbox-chip"}><input type="checkbox" checked={preferences.categories.includes(item.id)} onChange={()=>toggle("categories",item.id)}/>{item.shortLabel}</label>)}</div></fieldset><fieldset className="choice-fieldset field-wide"><legend>Themes that speak to you</legend><div className="checkbox-chip-list">{ART_THEMES.map((item)=><label key={item} className={preferences.themes.includes(item.toLowerCase())?"checkbox-chip checked":"checkbox-chip"}><input type="checkbox" checked={preferences.themes.includes(item.toLowerCase())} onChange={()=>toggle("themes",item.toLowerCase())}/>{item}</label>)}</div></fieldset><div className="form-actions field-wide"><button className="button button-green" disabled={saving}>{saving?"Saving…":"Save my interests"}</button><Link className="button button-outline" to="/discover">Open my art trail</Link></div></form>
    </section>
    <section className="dashboard-section"><div className="section-heading compact-heading"><div><span className="eyebrow">ARTISTS YOU CAN FOLLOW</span><h2>Stay close to their work.</h2></div><Users size={22}/></div>{artists.length ? <div className="follow-artist-list">{artists.slice(0,6).map((artist)=><article key={artist.uid}><div className="artist-avatar">{(artist.artistName||"A").slice(0,1).toUpperCase()}</div><div><strong>{artist.artistName}</strong><span>{artist.location || "Kenya"}</span></div><button className={followed.includes(artist.uid)?"button button-outline small":"button button-dark small"} onClick={()=>follow(artist.uid)}>{followed.includes(artist.uid)?"Following":"Follow"}</button><Link to={`/artists/${artist.uid}`} className="text-link">View profile</Link></article>)}</div> : <p className="muted-copy">Artist profiles will appear here as creators join Mzalendo.</p>}</section>
  </main></SiteLayout>;
}
