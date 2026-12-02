import { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { SiteLayout } from "../components/SiteLayout.jsx";
import { ProtectedRoute } from "../components/ProtectedRoute.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getArtworkById, sendArtworkEnquiry } from "../services/artworkService.js";

function ContactForm() {
  const [params] = useSearchParams();
  const artworkId = params.get("artwork");
  const { user, profile } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [artwork, setArtwork] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(Boolean(artworkId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!artworkId) return;
    let active = true;
    getArtworkById(artworkId).then((item) => { if (active) setArtwork(item); }).catch((err) => { if (active) setError(err.message || "Could not open artwork details."); }).finally(() => setLoading(false));
    return () => { active = false; };
  }, [artworkId]);

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      if (!artwork || artwork.isDemo) throw new Error("This preview artwork isn't connected to a real artist yet. Open a published artist listing to send a message.");
      await sendArtworkEnquiry({ senderId: user.uid, senderName: profile?.displayName || user.displayName, senderEmail: user.email, artistId: artwork.artistId, artworkId: artwork.id, artworkTitle: artwork.title, message });
      notify("Your message has been sent to the artist.", "success");
      navigate("/customer/dashboard", { replace: true });
    } catch (err) { setError(err.message || "Could not send your message."); }
    finally { setBusy(false); }
  }

  return <SiteLayout><main className="auth-page"><section className="auth-card contact-card">
    <Link to={artwork ? `/artwork/${artwork.id}` : "/collection"} className="back-link"><ArrowLeft size={15}/> Back</Link>
    <div className="auth-feature-icon"><MessageCircle size={26}/></div><span className="eyebrow">START A CONVERSATION</span><h1>Let the artist hear from you.</h1>
    {!artworkId ? <div className="empty-state"><h2>Choose a work to start a conversation.</h2><p>Open an artwork in the collection and select “Get in touch about this artwork” to send its artist a message.</p><Link className="button button-dark" to="/collection">Explore the collection</Link></div> : loading ? <p>Loading artwork details…</p> : artwork ? <div className="contact-artwork-reference"><img src={artwork.imageUrl} alt=""/><div><strong>{artwork.title}</strong><span>{artwork.artistName || "Mzalendo artist"}</span></div></div> : <div className="form-alert error">This artwork is no longer available. Return to the collection to choose another work.</div>}
    {artworkId && artwork && !artwork.isDemo && <form className="auth-form-fields" onSubmit={submit}>
      <label>Your message<textarea rows={6} value={message} onChange={(e)=>setMessage(e.target.value)} required minLength={8} maxLength={2000} placeholder="Hello, I came across your artwork and would love to know more about…"/></label>
      <p className="privacy-hint">Your email address and message are shared with the artist so they can respond. Mzalendo does not process payments or negotiate a price for you.</p>
      {error && <div className="form-alert error">{error}</div>}
      <button className="button button-green full" disabled={busy || loading || !artwork}>{busy ? "Sending…" : "Send message"}</button>
    </form>}
  </section></main></SiteLayout>;
}

export default function Contact() { return <ProtectedRoute><ContactForm/></ProtectedRoute>; }
