import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Compass, Languages, Palette, Users, HeartHandshake } from "lucide-react";
import IntroScreen from "../components/IntroScreen.jsx";
import ArtworkCard from "../components/ArtworkCard.jsx";
import { SiteLayout, FirebaseSetupNotice } from "../components/SiteLayout.jsx";
import { ART_CATEGORIES } from "../data/categories.js";
import { getPublishedArtworks } from "../services/artworkService.js";
import { firebaseConfigured } from "../lib/firebase.js";

export default function Home() {
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getPublishedArtworks().then((items) => { if (active) setArtworks(items); }).catch((err) => { if (active) setError(err.message || "We could not load the collection."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const featured = useMemo(() => artworks.slice(0, 3), [artworks]);

  return <SiteLayout>
    <IntroScreen/>
    {!firebaseConfigured && <div className="preview-banner">You're viewing a local preview collection. Connect Firebase to allow artists to join and publish their own work.</div>}
    <main>
      <section className="hero" id="home">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot"/> THE HOME OF KENYAN CREATIVITY</span>
          <h1>Art with a story.<br/><em>Made in Kenya.</em></h1>
          <p>Meet the artists behind the work, discover new perspectives and explore the stories woven into Kenya's creative landscape.</p>
          <div className="hero-actions"><Link className="button button-red" to="/collection">Explore the collection <ArrowUpRight size={17} aria-hidden="true" focusable="false"/></Link><Link className="button button-outline" to="/signup/artist">I'm an artist <ArrowRight size={16} aria-hidden="true" focusable="false"/></Link></div>
          <div className="hero-proof"><div className="avatar-stack"><span>A</span><span>K</span><span>M</span><span>+</span></div><p><strong>Local hands. Original expression.</strong><br/><small>A place for art, artists and the people who love it.</small></p></div>
        </div>
        <div className="hero-art" aria-label="Kenyan visual art and street culture">
          <div className="hero-photo hero-photo-main"><img src="/images/home-art.png" alt="Colourful artwork from the Mzalendo preview collection"/><span className="photo-label">ART THAT SPEAKS</span></div>
          <div className="hero-photo hero-photo-small"><img src="/images/beadwork.png" alt="Beadwork detail"/></div>
          <div className="floating-note"><span><HeartHandshake size={19} aria-hidden="true" focusable="false"/></span><div><strong>People before products</strong><small>Stories, culture and connection</small></div></div>
          <div className="hero-stamp">LOCAL<br/><b>LOVE</b><br/>✳</div>
        </div>
        <div className="hero-bottom-line"><span>01 — DISCOVER</span><span>02 — CONNECT</span><span>03 — APPRECIATE</span></div>
      </section>

      <section className="section category-section" id="categories">
        <div className="section-heading"><div><span className="eyebrow">A WORLD OF FORMS</span><h2>Explore by <em>expression.</em></h2><p>Follow a material, a feeling or an idea. There is more than one way into art.</p></div><Link className="text-link" to="/collection" aria-label="View all art categories">All categories <span aria-hidden="true">↗</span></Link></div>
        <div className="category-grid" aria-label="Browse all artwork categories">
          {ART_CATEGORIES.map((category, index) => <Link to={`/collection?category=${category.id}`} className={`category-card category-card-${index + 1}`} key={category.id} aria-label={`Explore ${category.label}`}>
            <img src={category.image} alt={`${category.label} artwork preview`} loading="lazy"/><div className="category-card-overlay"><span>{String(index + 1).padStart(2, "0")} / {category.shortLabel.toUpperCase()}</span><strong>{category.label}</strong><small>{category.description}</small><b>Explore category <span aria-hidden="true">↗</span></b></div>
          </Link>)}
        </div>
      </section>

      <section className="section collection-section" id="collection">
        <div className="section-heading"><div><span className="eyebrow">THE COLLECTION</span><h2>Work worth <em>discovering.</em></h2><p>Explore selected work and meet the people behind it.</p></div><Link to="/collection" className="text-link">View all artworks <ArrowUpRight size={15} aria-hidden="true" focusable="false"/></Link></div>
        {loading ? <div className="loading-grid"><span/><span/><span/></div> : error ? <div className="empty-state"><p>{error}</p><button className="button button-outline" onClick={() => window.location.reload()}>Try again</button></div> : featured.length ? <div className="artwork-grid">{featured.map((artwork) => <ArtworkCard artwork={artwork} key={artwork.id}/>)}</div> : <div className="empty-state"><h3>The gallery is getting ready.</h3><p>When artists publish their first pieces, you'll find them here.</p></div>}
      </section>

      <section className="trust-strip">
        <div><span><Palette size={24} aria-hidden="true" focusable="false"/></span><p><strong>Artist-led</strong><small>Creators own their stories and work.</small></p></div>
        <div><span><Users size={24} aria-hidden="true" focusable="false"/></span><p><strong>Community-minded</strong><small>For makers, art lovers and curious minds.</small></p></div>
        <div><span><HeartHandshake size={24} aria-hidden="true" focusable="false"/></span><p><strong>Connection over checkout</strong><small>Discover work and start a conversation.</small></p></div>
      </section>

      <section className="artist-feature section" id="about">
        <div className="artist-feature-image"><img src="/images/artist-studio.png" alt="Artist at work in a studio"/><span className="artist-image-note">CREATIVITY<br/>GROWS HERE ✳</span></div>
        <div className="artist-feature-copy"><span className="eyebrow">BEHIND EVERY PIECE</span><h2>Meet the hands.<br/><em>Hear the story.</em></h2><p>Mzalendo exists to make room for Kenyan artists and the people who care about what they create. We want artists to be seen for their process, their perspective and the ideas that move them.</p><ul className="check-list"><li>Build a home for your portfolio.</li><li>Share the story and process behind each artwork.</li><li>Connect with people who appreciate your work.</li></ul><Link to="/signup/artist" className="button button-green">Create an artist profile <ArrowUpRight size={16} aria-hidden="true" focusable="false"/></Link></div>
      </section>

      <section className="discovery-band">
        <div><span className="eyebrow light">YOUR TASTE. YOUR ART TRAIL.</span><h2>Let curiosity<br/><em>lead the way.</em></h2><p>Save the work you love, choose the themes that move you and let Mzalendo introduce you to something unexpected.</p><Link to="/discover" className="button button-white">Discover for you <Compass size={16} aria-hidden="true" focusable="false"/></Link></div>
        <div className="discovery-band-image"><img src="/images/kenyan-art-detail-2.png" alt="Art detail from the Mzalendo preview collection"/></div>
      </section>

      <section className="language-promo section">
        <div><span className="eyebrow">LANGUAGE IS PART OF THE STORY</span><h2>Every story deserves<br/><em>to be understood.</em></h2><p>Our Swahili–English companion helps art lovers understand artist statements and descriptions while keeping cultural context in view.</p><Link to="/language" className="text-link">Meet the language companion <ArrowUpRight size={15} aria-hidden="true" focusable="false"/></Link></div>
        <div className="translation-preview"><span className="translation-label">SWAHILI / ORIGINAL</span><p>“Kazi hii inaonyesha nguvu ya jamii.”</p><span className="translation-label english-label">ENGLISH / TRANSLATION</span><p>“This work shows the strength of community.”</p><Link to="/language">Translate a story <Languages size={14} aria-hidden="true" focusable="false"/></Link></div>
      </section>

      <section className="community-cta"><div><span className="eyebrow light">A GALLERY THAT GROWS WITH ITS COMMUNITY</span><h2>There is room for<br/><em>your point of view.</em></h2><p>Whether you make art, collect it, study it or simply love discovering it, you belong here.</p></div><div className="community-cta-actions"><Link className="button button-white" to="/signup/customer">Join as an art lover</Link><Link className="button button-outline-light" to="/signup/artist">Join as an artist</Link></div></section>
    </main>
  </SiteLayout>;
}
