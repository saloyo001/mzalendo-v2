import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { SiteLayout, PageIntro } from "../components/SiteLayout.jsx";
import ArtworkCard from "../components/ArtworkCard.jsx";
import { ART_CATEGORIES } from "../data/categories.js";
import { getPublishedArtworks } from "../services/artworkService.js";

export default function Collection() {
  const [params, setParams] = useSearchParams();
  const [artworks, setArtworks] = useState([]);
  const [queryText, setQueryText] = useState("");
  const [category, setCategory] = useState(params.get("category") || "all");
  const [theme, setTheme] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setCategory(params.get("category") || "all");
  }, [params]);

  useEffect(() => {
    let active = true;
    getPublishedArtworks().then((items) => { if (active) setArtworks(items); }).catch((err) => { if (active) setError(err.message || "Could not load the collection."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function chooseCategory(value) {
    setCategory(value);
    const next = new URLSearchParams(params);
    if (value === "all") next.delete("category"); else next.set("category", value);
    setParams(next, { replace: true });
  }

  const filtered = useMemo(() => artworks.filter((artwork) => {
    const matchesCategory = category === "all" || artwork.category === category;
    const terms = [artwork.title, artwork.artistName, artwork.description, artwork.medium, artwork.location, ...(artwork.tags || [])].join(" ").toLowerCase();
    const matchesSearch = !queryText.trim() || terms.includes(queryText.trim().toLowerCase());
    const matchesTheme = theme === "all" || (artwork.tags || []).some((tag) => String(tag).toLowerCase() === theme);
    return matchesCategory && matchesSearch && matchesTheme;
  }), [artworks, category, queryText, theme]);

  return <SiteLayout><main className="page-container">
    <PageIntro eyebrow="THE COLLECTION" title={<>Find a piece that<br/><em>speaks to you.</em></>} description="Browse by art form, theme or artist. Every artwork has a story; every artist has a point of view." action={<Link to="/discover" className="button button-dark">Surprise me ↗</Link>}/>
    <section className="collection-controls" aria-label="Filter artworks">
      <label className="search-box"><Search size={18}/><input type="search" value={queryText} onChange={(event) => setQueryText(event.target.value)} placeholder="Search artists, artworks, places or ideas…" aria-label="Search collection"/>{queryText && <button type="button" onClick={() => setQueryText("")} aria-label="Clear search"><X size={16}/></button>}</label>
      <div className="category-filters" aria-label="Artwork categories">
        <button className={category === "all" ? "filter active" : "filter"} onClick={() => chooseCategory("all")}>All artworks</button>
        {ART_CATEGORIES.map((item) => <button key={item.id} className={category === item.id ? "filter active" : "filter"} onClick={() => chooseCategory(item.id)}>{item.shortLabel}</button>)}
      </div>
      <div className="theme-filter"><SlidersHorizontal size={16}/><label htmlFor="theme-select">Theme</label><select id="theme-select" value={theme} onChange={(event) => setTheme(event.target.value)}><option value="all">All themes</option>{["identity","heritage","community","nature","everyday life","colour","memory","city life","spirituality","experimentation","family","movement"].map((item) => <option value={item} key={item}>{item.replace(/\b\w/g, (letter) => letter.toUpperCase())}</option>)}</select></div>
    </section>
    <div className="collection-results"><span>{loading ? "Loading the collection…" : `${filtered.length} ${filtered.length === 1 ? "artwork" : "artworks"}`}</span><span>Artist stories, materials and ideas</span></div>
    {error && <div className="form-alert error">{error}</div>}
    {loading ? <div className="loading-grid"><span/><span/><span/></div> : filtered.length ? <div className="artwork-grid">{filtered.map((artwork) => <ArtworkCard key={artwork.id} artwork={artwork}/>)}</div> : <div className="empty-state"><h2>No artwork found.</h2><p>Try a different search or remove one of the filters.</p><button className="button button-outline" onClick={() => { setQueryText(""); setTheme("all"); chooseCategory("all"); }}>Clear filters</button></div>}
  </main></SiteLayout>;
}
