const normalise = (value) => String(value || "").trim().toLowerCase();

function artworkTags(artwork) {
  return new Set([...(artwork.tags || []), artwork.category, artwork.medium].map(normalise).filter(Boolean));
}

function countLikedSignals(likedArtworks, getSignal) {
  const counts = new Map();
  for (const artwork of likedArtworks) {
    for (const signal of getSignal(artwork)) {
      const key = normalise(signal);
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

/**
 * A transparent recommendation score: explicit interests carry the most weight;
 * saved artworks add secondary signals from their category, tags and medium.
 * No artwork receives a paid or promoted position.
 */
export function rankArtworkForViewer(artworks, preferences = {}, likedIds = [], recentlySeen = []) {
  const liked = new Set(likedIds.map(String));
  const seen = new Set(recentlySeen.map(String));
  const preferredCategories = new Set((preferences.categories || []).map(normalise));
  const preferredThemes = new Set((preferences.themes || []).map(normalise));
  const preferredMediums = new Set((preferences.mediums || []).map(normalise));
  const likedArtworks = artworks.filter((artwork) => liked.has(String(artwork.id)));

  const likedCategoryCounts = countLikedSignals(likedArtworks, (artwork) => [artwork.category]);
  const likedThemeCounts = countLikedSignals(likedArtworks, (artwork) => artwork.tags || []);
  const likedMediumCounts = countLikedSignals(likedArtworks, (artwork) => [artwork.medium]);

  return artworks
    .filter((artwork) => artwork.status === "published" && !liked.has(String(artwork.id)))
    .map((artwork) => {
      const tags = artworkTags(artwork);
      let score = 0;
      for (const category of preferredCategories) if (tags.has(category)) score += 5;
      for (const theme of preferredThemes) if (tags.has(theme)) score += 3;
      for (const medium of preferredMediums) if (tags.has(medium)) score += 2;

      score += Math.min(3, likedCategoryCounts.get(normalise(artwork.category)) || 0) * 2.5;
      score += (artwork.tags || []).reduce((sum, tag) => sum + Math.min(3, likedThemeCounts.get(normalise(tag)) || 0) * 1.5, 0);
      score += Math.min(3, likedMediumCounts.get(normalise(artwork.medium)) || 0) * 1.25;
      score += (artwork.tags || []).filter((tag) => preferredThemes.has(normalise(tag))).length;
      if (seen.has(String(artwork.id))) score -= 4;
      // Small jitter keeps the top recommendations from becoming repetitive.
      score += Math.random() * 1.25;
      return { artwork, score };
    })
    .sort((a, b) => b.score - a.score);
}

export function pickDiscoveryArtwork(artworks, preferences, likedIds, recentlySeen = []) {
  const ranked = rankArtworkForViewer(artworks, preferences, likedIds, recentlySeen);
  if (!ranked.length) return null;
  const pool = ranked.slice(0, Math.min(5, ranked.length));
  const weights = pool.map((item, index) => Math.max(1, 6 - index));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let needle = Math.random() * total;
  for (let i = 0; i < pool.length; i += 1) {
    needle -= weights[i];
    if (needle <= 0) return pool[i].artwork;
  }
  return pool[0].artwork;
}

export function getReasonForRecommendation(artwork, preferences = {}, allArtworks = [], likedIds = []) {
  const preferred = new Set([...(preferences.themes || []), ...(preferences.categories || []), ...(preferences.mediums || [])].map(normalise));
  const preferenceMatch = [...(artwork.tags || []), artwork.category, artwork.medium].find((tag) => preferred.has(normalise(tag)));
  if (preferenceMatch) return `Suggested because you chose ${preferenceMatch} as an interest.`;

  const liked = new Set(likedIds.map(String));
  const likedSignals = new Set(allArtworks.filter((item) => liked.has(String(item.id))).flatMap((item) => [...(item.tags || []), item.category, item.medium]).map(normalise));
  const likeMatch = [...(artwork.tags || []), artwork.category, artwork.medium].find((tag) => likedSignals.has(normalise(tag)));
  if (likeMatch) return `Suggested because it shares ${likeMatch} with artwork you have saved.`;
  return "A fresh discovery from the Mzalendo collection.";
}
