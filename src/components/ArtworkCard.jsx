import { Heart, MapPin, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { ART_CATEGORIES } from "../data/categories.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function ArtworkCard({ artwork, compact = false }) {
  const { likes, toggleLike, signedIn } = useAuth();
  const notify = useToast();
  const isSaved = likes.includes(String(artwork.id));
  const category = ART_CATEGORIES.find((item) => item.id === artwork.category)?.shortLabel || artwork.category || "Artwork";

  async function handleLike(event) {
    event.preventDefault();
    event.stopPropagation();
    try {
      const result = await toggleLike(artwork.id);
      notify(result.saved ? (result.localOnly ? "Saved on this device. Sign in to keep it across devices." : "Added to your saved artworks.") : "Removed from your saved artworks.", "success");
    } catch (error) { notify(error.message || "Could not save this artwork.", "error"); }
  }

  return <article className={`artwork-card ${compact ? "artwork-card-compact" : ""}`}>
    <div className="artwork-card-image">
      <Link to={`/artwork/${artwork.id}`} aria-label={`View ${artwork.title}`}>
        <img src={artwork.imageUrl || "/images/home-art.png"} alt={artwork.title} loading="lazy" onError={(event) => { event.currentTarget.src = "/images/home-art.png"; }}/>
      </Link>
      <span className="artwork-category-tag">{category}</span>
      <button type="button" className={`save-artwork ${isSaved ? "is-saved" : ""}`} onClick={handleLike} aria-label={isSaved ? "Remove from saved artworks" : "Save artwork"} aria-pressed={isSaved}><Heart size={18} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" focusable="false"/></button>
      {artwork.isDemo && <span className="preview-tag">Preview</span>}
    </div>
    <div className="artwork-card-body">
      <div className="artwork-card-heading"><Link to={`/artwork/${artwork.id}`}><h3>{artwork.title}</h3></Link><Link to={`/artwork/${artwork.id}`} className="card-open" aria-label="View artwork"><ArrowUpRight size={17} aria-hidden="true" focusable="false"/></Link></div>
      <p className="artwork-artist">{artwork.artistName || "Mzalendo artist"}</p>
      <div className="artwork-meta"><span>{artwork.medium || category}</span>{artwork.location && <span><MapPin size={12} aria-hidden="true" focusable="false"/>{artwork.location}</span>}</div>
      {!compact && <p className="artwork-card-description">{artwork.description}</p>}
      <Link to={`/artwork/${artwork.id}`} className="text-link">Discover this work <ArrowUpRight size={14} aria-hidden="true" focusable="false"/></Link>
    </div>
  </article>;
}
