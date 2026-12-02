import { DEMO_ARTWORKS } from "../data/demoArtworks.js";
import { firebaseConfigured, db, storage, requireFirebase } from "../lib/firebase.js";
import {
  collection, doc, getDoc, getDocs, query, where, orderBy, limit,
  setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";

function mapArtwork(snapshot) {
  return { id: snapshot.id, ...snapshot.data(), isDemo: false };
}

export async function getPublishedArtworks() {
  if (!firebaseConfigured) return DEMO_ARTWORKS;
  const request = query(
    collection(db, "artworks"),
    where("status", "==", "published"),
    orderBy("createdAt", "desc"),
    limit(100)
  );
  const snapshot = await getDocs(request);
  return snapshot.docs.map(mapArtwork);
}

export async function getArtworkById(id) {
  if (String(id).startsWith("preview-")) return DEMO_ARTWORKS.find((item) => item.id === id) || null;
  if (!firebaseConfigured) return null;
  const snapshot = await getDoc(doc(db, "artworks", id));
  return snapshot.exists() ? mapArtwork(snapshot) : null;
}

export async function getArtistArtworks(uid, { includeUnpublished = true } = {}) {
  requireFirebase();
  const constraints = [where("artistId", "==", uid), orderBy("createdAt", "desc"), limit(100)];
  if (!includeUnpublished) constraints.unshift(where("status", "==", "published"));
  const snapshot = await getDocs(query(collection(db, "artworks"), ...constraints));
  return snapshot.docs.map(mapArtwork);
}

export async function saveArtwork({ uid, existing, fields, imageFile }) {
  requireFirebase();
  if (!uid) throw new Error("You must be signed in as an artist to publish artwork.");
  if (!fields.title?.trim() || !fields.description?.trim() || !fields.category) throw new Error("Add a title, category and description before saving.");
  const artworkRef = existing?.id ? doc(db, "artworks", existing.id) : doc(collection(db, "artworks"));
  let imageUrl = existing?.imageUrl || "";
  let imagePath = existing?.imagePath || "";
  let newlyUploadedPath = "";

  if (imageFile) {
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowedTypes.has(imageFile.type)) throw new Error("Use a JPG, PNG or WebP image.");
    if (imageFile.size > 5 * 1024 * 1024) throw new Error("Artwork images must be 5 MB or smaller.");
    const safeName = imageFile.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").slice(-80);
    newlyUploadedPath = `artwork-images/${uid}/${artworkRef.id}/${Date.now()}-${safeName}`;
    const fileRef = ref(storage, newlyUploadedPath);
    try {
      await uploadBytes(fileRef, imageFile, { contentType: imageFile.type, cacheControl: "public,max-age=3600" });
      imagePath = newlyUploadedPath;
      imageUrl = await getDownloadURL(fileRef);
    } catch (error) {
      try { await deleteObject(fileRef); } catch (cleanupError) {
        // A failed upload can leave no object; a failed URL lookup can leave an
        // object behind, so make a best-effort cleanup either way.
        console.warn("Could not clean up the new artwork upload:", cleanupError);
      }
      throw error;
    }
  }

  if (!imageUrl) throw new Error("Add an artwork image before publishing.");

  const payload = {
    artistId: uid,
    artistName: String(fields.artistName || "").trim().slice(0, 80) || "Mzalendo artist",
    title: fields.title.trim().slice(0, 100),
    description: fields.description.trim().slice(0, 2500),
    story: (fields.story || "").trim().slice(0, 2500),
    category: fields.category,
    medium: (fields.medium || "").trim().slice(0, 120),
    location: (fields.location || "").trim().slice(0, 120),
    tags: [...new Set((fields.tags || []).map((item) => String(item).trim().toLowerCase()).filter(Boolean))].slice(0, 12),
    imageUrl,
    imagePath,
    status: fields.status === "published" ? "published" : "draft",
    updatedAt: serverTimestamp()
  };

  try {
    if (existing?.id) await updateDoc(artworkRef, payload);
    else await setDoc(artworkRef, { ...payload, createdAt: serverTimestamp() });
  } catch (error) {
    // If Firestore rejects the write, remove the just-uploaded file and leave
    // the previously saved artwork image untouched.
    if (newlyUploadedPath) {
      try { await deleteObject(ref(storage, newlyUploadedPath)); }
      catch (cleanupError) { console.warn("Failed to clean up an unreferenced artwork image:", cleanupError); }
    }
    throw error;
  }

  // Delete the replaced image only after the new artwork record is committed.
  if (newlyUploadedPath && existing?.imagePath && existing.imagePath !== newlyUploadedPath) {
    try { await deleteObject(ref(storage, existing.imagePath)); }
    catch (error) { console.warn("The previous artwork image could not be removed:", error); }
  }

  return { id: artworkRef.id, ...payload };
}

export async function updateArtworkStatus(id, status) {
  requireFirebase();
  if (!["draft", "published", "archived"].includes(status)) throw new Error("Invalid artwork status.");
  await updateDoc(doc(db, "artworks", id), { status, updatedAt: serverTimestamp() });
}

export async function removeArtwork(artwork) {
  requireFirebase();
  await deleteDoc(doc(db, "artworks", artwork.id));
  if (artwork.imagePath) {
    try { await deleteObject(ref(storage, artwork.imagePath)); } catch (error) { console.warn("Artwork image cleanup failed:", error); }
  }
}

export async function getArtistProfile(uid) {
  if (!firebaseConfigured) return null;
  const snapshot = await getDoc(doc(db, "artistProfiles", uid));
  return snapshot.exists() ? { uid, ...snapshot.data() } : null;
}

export async function getPublicArtistProfile(uid) {
  if (!firebaseConfigured) return null;
  const snapshot = await getDoc(doc(db, "publicArtists", uid));
  return snapshot.exists() ? { uid, ...snapshot.data() } : null;
}

export async function getPublicArtistProfiles() {
  if (!firebaseConfigured) return [];
  const snapshot = await getDocs(query(collection(db, "publicArtists"), where("isPublic", "==", true), limit(100)));
  return snapshot.docs.map((item) => ({ uid: item.id, ...item.data() }));
}

export async function saveArtistProfile(uid, profile) {
  requireFirebase();
  const artistName = String(profile.artistName || "").trim().slice(0, 80);
  const bio = String(profile.bio || "").trim().slice(0, 1200);
  const location = String(profile.location || "").trim().slice(0, 120);
  const specialties = [...new Set(profile.specialties || [])].slice(0, 7);
  const isPublic = Boolean(profile.isPublic);
  const batch = writeBatch(db);
  const privateRef = doc(db, "artistProfiles", uid);
  batch.update(privateRef, {
    artistName, bio, location, specialties, isPublic, updatedAt: serverTimestamp()
  });
  const publicRef = doc(db, "publicArtists", uid);
  if (isPublic) {
    // This is a deliberately separate, minimal document. The public directory
    // never reads agreement acceptance, private account fields or owner email.
    batch.set(publicRef, {
      artistName, bio, location, specialties, isPublic: true, updatedAt: serverTimestamp()
    });
  } else {
    batch.delete(publicRef);
  }
  await batch.commit();
}

export async function sendArtworkEnquiry({ senderId, senderName, senderEmail, artistId, artworkId, artworkTitle, message }) {
  requireFirebase();
  if (!senderId) throw new Error("Sign in to send an artwork message.");
  if (!message?.trim() || message.trim().length < 8) throw new Error("Write a little more so the artist understands your message.");
  const { addDoc } = await import("firebase/firestore");
  const enquiry = await addDoc(collection(db, "artworkEnquiries"), {
    senderId,
    senderName: String(senderName || "").trim().slice(0, 80),
    senderEmail: String(senderEmail || "").trim().slice(0, 160),
    artistId,
    artworkId,
    artworkTitle: String(artworkTitle || "").trim().slice(0, 100),
    message: message.trim().slice(0, 2000),
    status: "new",
    createdAt: serverTimestamp()
  });
  return enquiry.id;
}

export async function getArtistEnquiries(uid) {
  requireFirebase();
  const snapshot = await getDocs(query(collection(db, "artworkEnquiries"), where("artistId", "==", uid), orderBy("createdAt", "desc"), limit(100)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function updateEnquiryStatus(enquiryId, status) {
  requireFirebase();
  if (!["new", "read", "closed"].includes(status)) throw new Error("Invalid enquiry status.");
  await updateDoc(doc(db, "artworkEnquiries", enquiryId), { status, updatedAt: serverTimestamp() });
}
