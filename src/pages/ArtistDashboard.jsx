import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ImagePlus, Pencil, Trash2, Globe, EyeOff, MessageCircle, UserRound, Save, ExternalLink } from "lucide-react";
import { SiteLayout } from "../components/SiteLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { ART_CATEGORIES } from "../data/categories.js";
import { getArtistArtworks, saveArtwork, updateArtworkStatus, removeArtwork, getArtistProfile, saveArtistProfile, getArtistEnquiries, updateEnquiryStatus } from "../services/artworkService.js";

const emptyArtwork = { title: "", category: "painting", medium: "", location: "", description: "", story: "", tags: "", status: "draft" };

export default function ArtistDashboard() {
  const { user, profile } = useAuth();
  const notify = useToast();
  const [artistProfile, setArtistProfile] = useState(null);
  const [artworks, setArtworks] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [activeTab, setActiveTab] = useState("artworks");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyArtwork);
  const [imageFile, setImageFile] = useState(null);
  const [profileForm, setProfileForm] = useState({ artistName: "", bio: "", location: "", specialties: [], isPublic: true });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    const [artist, items, messages] = await Promise.all([getArtistProfile(user.uid), getArtistArtworks(user.uid), getArtistEnquiries(user.uid)]);
    setArtistProfile(artist);
    setProfileForm({ artistName: artist?.artistName || "", bio: artist?.bio || "", location: artist?.location || "", specialties: artist?.specialties || [], isPublic: artist?.isPublic === true });
    setArtworks(items);
    setEnquiries(messages);
  }, [user.uid]);

  useEffect(() => {
    let active = true;
    reload().catch((err) => { if (active) setError(err.message || "Could not load your artist studio."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  function beginNew() { setEditing(null); setForm(emptyArtwork); setImageFile(null); setError(""); setActiveTab("artworks"); document.getElementById("artwork-editor")?.scrollIntoView({ behavior: "smooth" }); }
  function beginEdit(artwork) {
    setEditing(artwork); setForm({ title: artwork.title || "", category: artwork.category || "painting", medium: artwork.medium || "", location: artwork.location || "", description: artwork.description || "", story: artwork.story || "", tags: (artwork.tags || []).join(", "), status: artwork.status || "draft" }); setImageFile(null); setError(""); setActiveTab("artworks"); document.getElementById("artwork-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  async function submitArtwork(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await saveArtwork({ uid: user.uid, existing: editing, imageFile, fields: { ...form, artistName: artistProfile?.artistName || profile?.displayName || "Mzalendo artist", tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean) } });
      await reload(); setEditing(null); setForm(emptyArtwork); setImageFile(null); notify("Your artwork has been saved.", "success");
    } catch (err) { setError(err.message || "Could not save your artwork."); }
    finally { setBusy(false); }
  }

  async function changeStatus(artwork, status) {
    try { await updateArtworkStatus(artwork.id, status); await reload(); notify(`Artwork moved to ${status}.`, "success"); }
    catch (err) { notify(err.message || "Could not update artwork status.", "error"); }
  }
  async function deleteListing(artwork) {
    if (!window.confirm(`Remove “${artwork.title}” from your studio?`)) return;
    try { await removeArtwork(artwork); await reload(); notify("Artwork removed from your studio.", "success"); }
    catch (err) { notify(err.message || "Could not remove artwork.", "error"); }
  }

  function updateSpecialty(id) { setProfileForm((current) => ({ ...current, specialties: current.specialties.includes(id) ? current.specialties.filter((item) => item !== id) : [...current.specialties, id] })); }
  async function saveProfile(event) {
    event.preventDefault(); setBusy(true);
    try { await saveArtistProfile(user.uid, profileForm); await reload(); notify("Your artist profile has been updated.", "success"); }
    catch (err) { notify(err.message || "Could not update your profile.", "error"); }
    finally { setBusy(false); }
  }
  async function markEnquiry(enquiry) {
    try { await updateEnquiryStatus(enquiry.id, enquiry.status === "new" ? "read" : "closed"); await reload(); }
    catch (err) { notify(err.message || "Could not update the message.", "error"); }
  }

  const publishedCount = artworks.filter((item) => item.status === "published").length;
  return <SiteLayout><main className="dashboard-container">
    <div className="dashboard-welcome"><div><span className="eyebrow">YOUR CREATIVE SPACE</span><h1>Welcome to your studio, <em>{artistProfile?.artistName || profile?.displayName?.split(" ")[0] || "artist"}.</em></h1><p>Manage your portfolio, share new work and hear from people who connect with it.</p></div><button className="button button-green" onClick={beginNew}><ImagePlus size={17}/> Add artwork</button></div>
    {error && <div className="form-alert error">{error}</div>}
    <div className="dashboard-stats"><div><span>Published artworks</span><strong>{publishedCount}</strong></div><div><span>Drafts</span><strong>{artworks.filter((item) => item.status === "draft").length}</strong></div><div><span>Messages from art lovers</span><strong>{enquiries.length}</strong></div></div>
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar"><div className="dashboard-user"><div className="dashboard-avatar">{(artistProfile?.artistName || profile?.displayName || "A").slice(0,1).toUpperCase()}</div><div><strong>{artistProfile?.artistName || profile?.displayName}</strong><small>Artist account</small></div></div><button className={activeTab === "artworks" ? "dashboard-nav active" : "dashboard-nav"} onClick={() => setActiveTab("artworks")}><ImagePlus size={17}/> My artworks</button><button className={activeTab === "messages" ? "dashboard-nav active" : "dashboard-nav"} onClick={() => setActiveTab("messages")}><MessageCircle size={17}/> Messages <span>{enquiries.length}</span></button><button className={activeTab === "profile" ? "dashboard-nav active" : "dashboard-nav"} onClick={() => setActiveTab("profile")}><UserRound size={17}/> Artist profile</button><div className="dashboard-sidebar-note"><strong>Your work stays yours.</strong><p>You keep ownership of your original art. Mzalendo helps you present it and connect with people who appreciate it.</p><Link to="/artisan-participation-agreement">Read the artist agreement</Link></div></aside>
      <div className="dashboard-content">
        {activeTab === "artworks" && <>
          <section className="dashboard-section" id="artwork-editor"><div className="section-heading compact-heading"><div><span className="eyebrow">PORTFOLIO</span><h2>{editing ? "Edit artwork" : "Add to your collection."}</h2><p>Tell the story of the work. No public prices or checkout details are needed.</p></div></div>
            <form className="dashboard-form" onSubmit={submitArtwork}>
              <label>Artwork title<input value={form.title} onChange={(e) => setForm({...form,title:e.target.value})} required maxLength={100} placeholder="e.g. The rhythm of home"/></label>
              <label>Art form<select value={form.category} onChange={(e) => setForm({...form,category:e.target.value})} required>{ART_CATEGORIES.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>
              <label>Medium or materials<input value={form.medium} onChange={(e) => setForm({...form,medium:e.target.value})} maxLength={120} placeholder="e.g. Acrylic, recycled paper, wood"/></label>
              <label>Location<input value={form.location} onChange={(e) => setForm({...form,location:e.target.value})} maxLength={120} placeholder="Town or county, Kenya"/></label>
              <label className="field-wide">Artwork description<textarea rows={4} value={form.description} onChange={(e) => setForm({...form,description:e.target.value})} required maxLength={2500} placeholder="Describe what people are looking at. What should they notice?"/></label>
              <label className="field-wide">The story behind the work <span className="field-optional">Optional</span><textarea rows={4} value={form.story} onChange={(e) => setForm({...form,story:e.target.value})} maxLength={2500} placeholder="Share the inspiration, process or meaning behind this artwork."/></label>
              <label className="field-wide">Themes and tags<input value={form.tags} onChange={(e) => setForm({...form,tags:e.target.value})} placeholder="identity, heritage, colour, community"/><small>Separate tags with commas. These help visitors discover your work.</small></label>
              <label className="field-wide upload-field">Artwork image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] || null)} required={!editing?.imageUrl}/><small>Use JPG, PNG or WebP. Maximum file size: 5 MB. Upload only work you own or are authorised to share.</small>{editing?.imageUrl && <span className="current-image-note">A current image is saved. Choose another file only if you want to replace it.</span>}</label>
              <label>Visibility<select value={form.status} onChange={(e) => setForm({...form,status:e.target.value})}><option value="draft">Save as draft</option><option value="published">Publish to the gallery</option></select></label>
              <div className="form-actions field-wide"><button type="submit" className="button button-green" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Save artwork"}</button>{editing && <button type="button" className="button button-outline" onClick={() => {setEditing(null);setForm(emptyArtwork);setImageFile(null);}}>Cancel edit</button>}</div>
            </form>
          </section>
          <section className="dashboard-section"><div className="section-heading compact-heading"><div><span className="eyebrow">YOUR PORTFOLIO</span><h2>Your artworks.</h2><p>Manage drafts and the work currently visible in the public collection.</p></div><span className="item-count">{artworks.length} pieces</span></div>
            {loading ? <div className="page-loading">Loading your portfolio…</div> : artworks.length ? <div className="artist-artwork-list">{artworks.map((item) => <article className="artist-artwork-row" key={item.id}><img src={item.imageUrl} alt={item.title}/><div className="artist-artwork-info"><strong>{item.title}</strong><span>{ART_CATEGORIES.find((category) => category.id === item.category)?.shortLabel || item.category} · {item.medium || "Medium not specified"}</span><span className={`status-pill status-${item.status}`}>{item.status}</span></div><div className="artist-artwork-actions"><button onClick={() => beginEdit(item)} title="Edit artwork"><Pencil size={16}/></button>{item.status === "published" ? <button onClick={() => changeStatus(item,"draft")} title="Unpublish"><EyeOff size={16}/></button> : <button onClick={() => changeStatus(item,"published")} title="Publish"><Globe size={16}/></button>}<button className="danger-action" onClick={() => deleteListing(item)} title="Remove artwork"><Trash2 size={16}/></button></div></article>)}</div> : <div className="empty-state"><ImagePlus size={32}/><h3>Your gallery starts here.</h3><p>Publish your first artwork and tell its story in your own words.</p><button className="button button-green" onClick={beginNew}>Add your first artwork</button></div>}
          </section>
        </>}
        {activeTab === "messages" && <section className="dashboard-section"><span className="eyebrow">COMMUNITY CONNECTIONS</span><h2>Messages about your work.</h2><p className="section-supporting-text">People can send a message when an artwork speaks to them. You can follow up with them directly by email.</p>{enquiries.length ? <div className="enquiry-list">{enquiries.map((item) => <article className="enquiry-card" key={item.id}><div className="enquiry-heading"><strong>{item.senderName || "Mzalendo visitor"}</strong><span className={`status-pill status-${item.status}`}>{item.status}</span></div><p className="enquiry-about">About: {item.artworkTitle || "Your artwork"}</p><p>{item.message}</p><div className="enquiry-actions"><a className="text-link" href={`mailto:${encodeURIComponent(item.senderEmail || "")}?subject=${encodeURIComponent(`About ${item.artworkTitle || "your artwork"}`)}`}>Reply by email <ExternalLink size={13}/></a><button className="text-link" onClick={() => markEnquiry(item)}>{item.status === "new" ? "Mark as read" : "Close message"}</button></div></article>)}</div> : <div className="empty-state"><MessageCircle size={30}/><h3>No messages yet.</h3><p>When someone wants to talk about your work, their message will appear here.</p></div>}</section>}
        {activeTab === "profile" && <section className="dashboard-section"><span className="eyebrow">YOUR PUBLIC PRESENCE</span><h2>Artist profile.</h2><p className="section-supporting-text">Tell visitors who you are and what you make. Your profile stays out of the public directory until you choose to publish it. Only your artist name, biography, location and specialties appear publicly; account email and agreement acceptance stay private.</p><form className="dashboard-form" onSubmit={saveProfile}><label>Artist or studio name<input value={profileForm.artistName} onChange={(e)=>setProfileForm({...profileForm,artistName:e.target.value})} required maxLength={80}/></label><label>Location<input value={profileForm.location} onChange={(e)=>setProfileForm({...profileForm,location:e.target.value})} maxLength={120}/></label><label className="field-wide">Artist biography<textarea rows={5} value={profileForm.bio} onChange={(e)=>setProfileForm({...profileForm,bio:e.target.value})} maxLength={1200} placeholder="Tell visitors about your practice and creative journey."/></label><fieldset className="choice-fieldset field-wide"><legend>Your practice</legend><div className="checkbox-chip-list">{ART_CATEGORIES.map((item) => <label className={profileForm.specialties.includes(item.id) ? "checkbox-chip checked" : "checkbox-chip"} key={item.id}><input type="checkbox" checked={profileForm.specialties.includes(item.id)} onChange={()=>setProfileForm({...profileForm,specialties:profileForm.specialties.includes(item.id)?profileForm.specialties.filter((x)=>x!==item.id):[...profileForm.specialties,item.id]})}/>{item.shortLabel}</label>)}</div></fieldset><label className="toggle-row field-wide"><input type="checkbox" checked={profileForm.isPublic} onChange={(e)=>setProfileForm({...profileForm,isPublic:e.target.checked})}/> Show my artist profile in the public directory</label><div className="form-actions field-wide"><button className="button button-green" disabled={busy}><Save size={16}/> {busy ? "Saving…" : "Save artist profile"}</button>{profileForm.isPublic && artistProfile?.uid && <Link className="button button-outline" to={`/artists/${artistProfile.uid}`}>View public profile</Link>}</div></form></section>}
      </div>
    </div>
  </main></SiteLayout>;
}
