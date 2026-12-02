import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Palette } from "lucide-react";
import { SiteLayout, PageIntro } from "../components/SiteLayout.jsx";
import { getPublicArtistProfiles } from "../services/artworkService.js";
import { firebaseConfigured } from "../lib/firebase.js";

export default function Artists() {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getPublicArtistProfiles().then((items) => { if (active) setArtists(items); }).catch((err) => { if (active) setError(err.message || "Could not load artist profiles."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <SiteLayout><main className="page-container">
    <PageIntro eyebrow="THE PEOPLE BEHIND THE WORK" title={<>Meet the artists.<br/><em>Discover their worlds.</em></>} description="Get to know the people shaping Kenya's creative landscape — their practice, influences, materials and stories." action={<Link className="button button-green" to="/signup/artist">Join as an artist <ArrowUpRight size={16}/></Link>}/>
    {!firebaseConfigured && <div className="preview-banner">Artist profiles will appear here after Firebase is connected and artists create public profiles.</div>}
    {error && <div className="form-alert error">{error}</div>}
    {loading ? <div className="loading-grid"><span/><span/><span/></div> : artists.length ? <div className="artist-directory-grid">{artists.map((artist) => <article className="artist-directory-card" key={artist.uid}>
      <div className="artist-directory-art"><div className="artist-avatar-large">{(artist.artistName || "A").slice(0,1).toUpperCase()}</div><span>{artist.specialties?.slice(0,2).join(" · ") || "Kenyan artist"}</span></div>
      <div className="artist-directory-info"><h2>{artist.artistName}</h2><p className="artist-location">{artist.location || "Kenya"}</p><p>{artist.bio || "An artist sharing their work and creative practice with the Mzalendo community."}</p><Link className="text-link" to={`/artists/${artist.uid}`}>Explore profile <ArrowUpRight size={14}/></Link></div>
    </article>)}</div> : <div className="artist-empty-state"><Palette size={34}/><h2>The artist directory is waiting for its first voices.</h2><p>Artists can create a profile, publish their work and tell their stories here.</p><Link className="button button-green" to="/signup/artist">Create an artist profile</Link></div>}
  </main></SiteLayout>;
}
