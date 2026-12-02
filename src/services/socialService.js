const GUEST_LIKES_KEY = "mzalendo.guest.likes.v1";
const GUEST_PREFERENCES_KEY = "mzalendo.guest.preferences.v1";

export function readGuestPreferences() {
  const empty = { categories: [], themes: [], mediums: [] };
  try {
    const value = JSON.parse(localStorage.getItem(GUEST_PREFERENCES_KEY) || "null");
    if (!value || typeof value !== "object") return empty;
    return {
      categories: Array.isArray(value.categories) ? value.categories.slice(0, 7) : [],
      themes: Array.isArray(value.themes) ? value.themes.slice(0, 20) : [],
      mediums: Array.isArray(value.mediums) ? value.mediums.slice(0, 20) : []
    };
  } catch {
    return empty;
  }
}

export function saveGuestPreferences(preferences) {
  const safe = {
    categories: [...new Set(preferences.categories || [])].slice(0, 7),
    themes: [...new Set(preferences.themes || [])].slice(0, 20),
    mediums: [...new Set(preferences.mediums || [])].slice(0, 20)
  };
  try { localStorage.setItem(GUEST_PREFERENCES_KEY, JSON.stringify(safe)); }
  catch (error) { console.warn("Guest preferences could not be saved in this browser:", error); }
  return safe;
}

function hasPreferences(preferences) {
  return Boolean(preferences.categories?.length || preferences.themes?.length || preferences.mediums?.length);
}

export function readGuestLikes() {
  try {
    const value = JSON.parse(localStorage.getItem(GUEST_LIKES_KEY) || "[]");
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

export function toggleGuestLike(current, artworkId) {
  const next = current.includes(artworkId)
    ? current.filter((id) => id !== artworkId)
    : [...current, artworkId];
  try { localStorage.setItem(GUEST_LIKES_KEY, JSON.stringify(next)); }
  catch (error) { console.warn("Guest saves could not be persisted in this browser:", error); }
  return next;
}

export async function loadUserPreferences(uid) {
  const { db, firebaseConfigured } = await import("../lib/firebase.js");
  if (!firebaseConfigured) return { categories: [], themes: [], mediums: [] };
  const { doc, getDoc } = await import("firebase/firestore");
  const snapshot = await getDoc(doc(db, "userPreferences", uid));
  return snapshot.exists() ? snapshot.data() : { categories: [], themes: [], mediums: [] };
}

export async function saveUserPreferences(uid, preferences) {
  const { db, requireFirebase } = await import("../lib/firebase.js");
  requireFirebase();
  const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
  await setDoc(doc(db, "userPreferences", uid), {
    categories: [...new Set(preferences.categories || [])].slice(0, 7),
    themes: [...new Set(preferences.themes || [])].slice(0, 20),
    mediums: [...new Set(preferences.mediums || [])].slice(0, 20),
    updatedAt: serverTimestamp()
  });
}

export async function migrateGuestPreferencesToAccount(uid) {
  const guest = readGuestPreferences();
  if (!hasPreferences(guest)) return null;
  const account = await loadUserPreferences(uid);
  if (hasPreferences(account)) {
    try { localStorage.removeItem(GUEST_PREFERENCES_KEY); } catch { /* keep the account copy */ }
    return account;
  }
  await saveUserPreferences(uid, guest);
  try { localStorage.removeItem(GUEST_PREFERENCES_KEY); } catch { /* account copy is already saved */ }
  return guest;
}

export async function getFollowedArtistIds(uid) {
  const { db, firebaseConfigured } = await import("../lib/firebase.js");
  if (!firebaseConfigured) return [];
  const { collection, getDocs } = await import("firebase/firestore");
  const snapshot = await getDocs(collection(db, "artistFollows", uid, "artists"));
  return snapshot.docs.map((item) => item.id);
}

export async function toggleFollowArtist(uid, artistId, isFollowing) {
  const { db, requireFirebase } = await import("../lib/firebase.js");
  requireFirebase();
  const { doc, setDoc, deleteDoc, serverTimestamp } = await import("firebase/firestore");
  const ref = doc(db, "artistFollows", uid, "artists", artistId);
  if (isFollowing) await deleteDoc(ref);
  else await setDoc(ref, { artistId, userId: uid, createdAt: serverTimestamp() });
  return !isFollowing;
}

export async function migrateGuestLikesToAccount(uid) {
  const guestIds = readGuestLikes();
  if (!guestIds.length) return 0;

  const { db, requireFirebase } = await import("../lib/firebase.js");
  requireFirebase();
  const { doc, getDoc, writeBatch, serverTimestamp } = await import("firebase/firestore");
  const ids = [...new Set(guestIds.filter((id) => !id.startsWith("preview-")))];
  let count = 0;

  // Process in small chunks so large local wishlists don't exceed Firestore's
  // batch limit or create an oversized burst of parallel reads.
  for (let offset = 0; offset < ids.length; offset += 40) {
    const chunk = ids.slice(offset, offset + 40);
    const checks = await Promise.all(chunk.map(async (id) => {
      const [artwork, saved] = await Promise.all([
        getDoc(doc(db, "artworks", id)),
        getDoc(doc(db, "userLikes", uid, "artworks", id))
      ]);
      return { id, valid: artwork.exists() && artwork.data().status === "published", alreadySaved: saved.exists() };
    }));

    const batch = writeBatch(db);
    let chunkWrites = 0;
    for (const item of checks) {
      if (!item.valid || item.alreadySaved) continue;
      batch.set(doc(db, "userLikes", uid, "artworks", item.id), {
        userId: uid, artworkId: item.id, createdAt: serverTimestamp()
      });
      chunkWrites += 1;
    }
    if (chunkWrites) await batch.commit();
    count += chunkWrites;
  }

  // Only clear local saves after every chunk has been checked/committed. If an
  // earlier step failed, the next sign-in attempt can safely retry idempotently.
  const remaining = guestIds.filter((id) => !id.startsWith("preview-"));
  try { localStorage.setItem(GUEST_LIKES_KEY, JSON.stringify(remaining)); }
  catch (error) { console.warn("Cloud saves completed, but local save cleanup failed:", error); }
  return count;
}
