import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin } from "lucide-react";
import { SiteLayout } from "../components/SiteLayout.jsx";
import ArtworkCard from "../components/ArtworkCard.jsx";
import { getPublicArtistProfile, getArtistArtworks } from "../services/artworkService.js";

export default function ArtistProfile() {
  const { artistId } = useParams();
  const [artist, setArtist] = useState(null);
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([getPublicArtistProfile(artistId), getArtistArtworks(artistId, { includeUnpublished: false })]).then(([profile, items]) => {
      if (active) { setArtist(profile); setArtworks(items); }
    }).catch((err) => { if (active) setError(err.message || "Could not load this artist profile."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [artistId]);
  if (loading) return <SiteLayout><div className="page-loading">Opening artist profile…</div></SiteLayout>;
  if (error || !artist) return <SiteLayout><main className="page-container"><div className="empty-state"><h1>Artist profile not found.</h1><p>{error || "This artist profile may not be public."}</p><Link className="button button-dark" to="/artists">Back to artists</Link></div></main></SiteLayout>;
  return <SiteLayout><main className="page-container">
    <Link to="/artists" className="back-link"><ArrowLeft size={15}/> All artists</Link>
    <section className="artist-profile-hero"><div className="artist-profile-avatar">{artist.artistName.slice(0,1).toUpperCase()}</div><div><span className="eyebrow">MZALENDO ARTIST</span><h1>{artist.artistName}</h1>{artist.location && <p className="artist-location"><MapPin size={14}/>{artist.location}</p>}<p>{artist.bio}</p><div className="tag-list">{(artist.specialties || []).map((item) => <span key={item}>{item}</span>)}</div></div></section>
    <section className="section section-flush"><div className="section-heading"><div><span className="eyebrow">THEIR PRACTICE</span><h2>Work by <em>{artist.artistName}.</em></h2><p>Artworks this artist has chosen to share with the Mzalendo community.</p></div></div>{artworks.length ? <div className="artwork-grid">{artworks.map((item) => <ArtworkCard artwork={{...item, artistName: artist.artistName}} key={item.id}/>)}</div> : <div className="empty-state"><p>This artist hasn't published any artworks yet.</p></div>}</section>
  </main></SiteLayout>;
}
