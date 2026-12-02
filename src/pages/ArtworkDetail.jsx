import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Heart, MapPin, MessageCircle } from "lucide-react";
import { SiteLayout } from "../components/SiteLayout.jsx";
import { getArtworkById, getPublicArtistProfile } from "../services/artworkService.js";
import { ART_CATEGORIES } from "../data/categories.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function ArtworkDetail() {
  const { artworkId } = useParams();
  const navigate = useNavigate();
  const { likes, toggleLike } = useAuth();
  const notify = useToast();
  const [artwork, setArtwork] = useState(null);
  const [artist, setArtist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getArtworkById(artworkId).then(async (item) => {
      if (!active) return;
      setArtwork(item);
      if (item?.artistId && !item.isDemo) {
        const profile = await getPublicArtistProfile(item.artistId).catch(() => null);
        if (active) setArtist(profile);
      }
    }).catch((err) => { if (active) setError(err.message || "Could not load this artwork."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [artworkId]);

  async function handleSave() {
    try { const result = await toggleLike(artwork.id); notify(result.saved ? "Saved to your collection." : "Removed from your collection.", "success"); }
    catch (err) { notify(err.message || "Could not save artwork.", "error"); }
  }

  if (loading) return <SiteLayout><div className="page-loading">Opening the artwork…</div></SiteLayout>;
  if (error || !artwork) return <SiteLayout><main className="page-container"><div className="empty-state"><h1>Artwork not found.</h1><p>{error || "This artwork may have been removed or is not available."}</p><Link className="button button-dark" to="/collection">Return to the collection</Link></div></main></SiteLayout>;
  const category = ART_CATEGORIES.find((item) => item.id === artwork.category)?.label || artwork.category;
  return <SiteLayout><main className="page-container artwork-detail-page">
    <Link to="/collection" className="back-link"><ArrowLeft size={15}/> Back to the collection</Link>
    <div className="artwork-detail-layout">
      <div className="artwork-detail-image"><img src={artwork.imageUrl} alt={artwork.title}/>{artwork.isDemo && <span className="preview-tag">Preview artwork</span>}</div>
      <article className="artwork-detail-copy">
        <span className="eyebrow">{category}</span>
        <h1>{artwork.title}</h1>
        <p className="detail-artist">By {artist && !artwork.isDemo ? <Link to={`/artists/${artwork.artistId}`}>{artist.artistName}</Link> : (artwork.artistName || "Mzalendo artist")}</p>
        <div className="artwork-meta artwork-meta-large"><span>{artwork.medium || category}</span>{artwork.location && <span><MapPin size={14}/>{artwork.location}</span>}</div>
        <div className="detail-divider"/>
        <h2>About this work</h2><p>{artwork.description}</p>
        {artwork.story && <><h2>The story behind it</h2><p>{artwork.story}</p></>}
        {artwork.tags?.length > 0 && <div className="tag-list">{artwork.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
        <div className="artwork-detail-actions"><button className="button button-outline" onClick={handleSave}><Heart size={17} fill={likes.includes(String(artwork.id)) ? "currentColor" : "none"}/>{likes.includes(String(artwork.id)) ? "Saved" : "Save this work"}</button>{!artwork.isDemo && <button className="button button-red" onClick={() => navigate(`/contact?artwork=${artwork.id}`)}>Get in touch about this artwork <MessageCircle size={16}/></button>}</div>
        {artwork.isDemo && <p className="preview-explainer">This is sample content for the local preview. Real artist listings will include a direct connection pathway.</p>}
        {artist && <div className="artist-mini-profile"><div className="artist-avatar">{(artist.artistName || "A").slice(0,1).toUpperCase()}</div><div><strong>{artist.artistName}</strong><span>{artist.location || "Kenya"}</span><Link to={`/artists/${artwork.artistId}`}>View artist profile <ArrowUpRight size={13}/></Link></div></div>}
      </article>
    </div>
  </main></SiteLayout>;
}
