import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  reload,
  deleteUser
} from "firebase/auth";
import { doc, writeBatch, serverTimestamp } from "firebase/firestore";
import { auth, db, requireFirebase } from "../lib/firebase.js";

export const ARTIST_AGREEMENT_VERSION = "2026-10-30-v1";

export async function createAccount({ role, fullName, email, password, artistName, location, bio, specialties, agreementAccepted, interests }) {
  requireFirebase();
  if (!["artist", "customer"].includes(role)) throw new Error("Choose whether you are joining as an artist or an art lover.");
  if (!fullName?.trim() || fullName.trim().length > 80) throw new Error("Enter your name using no more than 80 characters.");
  if (role === "artist" && !artistName?.trim()) throw new Error("Enter the artist or studio name you want visitors to see.");
  if (role === "artist" && agreementAccepted !== true) throw new Error("You must read and accept the Artisan Participation Agreement before creating an artist account.");

  const credential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  const user = credential.user;

  try {
    await updateProfile(user, { displayName: fullName.trim() });

    // Profile + role-specific documents are committed atomically. This prevents
    // partially created accounts when one of the role documents fails rules.
    const batch = writeBatch(db);
    batch.set(doc(db, "profiles", user.uid), {
      uid: user.uid,
      email: user.email,
      displayName: fullName.trim(),
      role,
      accountStatus: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    if (role === "artist") {
      batch.set(doc(db, "artistProfiles", user.uid), {
        ownerId: user.uid,
        artistName: artistName.trim().slice(0, 80),
        displayName: fullName.trim(),
        bio: (bio || "").trim().slice(0, 1200),
        location: (location || "").trim().slice(0, 120),
        specialties: [...new Set(specialties || [])].slice(0, 7),
        contactPreference: "Mzalendo messages",
        isPublic: false,
        verificationStatus: "not_requested",
        agreementAccepted: true,
        agreementVersion: ARTIST_AGREEMENT_VERSION,
        agreementAcceptedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      batch.set(doc(db, "userPreferences", user.uid), {
        categories: [...new Set(interests || [])].slice(0, 7),
        themes: [],
        mediums: [],
        updatedAt: serverTimestamp()
      });
    }

    await batch.commit();
  } catch (error) {
    // The Auth account was just created, so remove it if its Firestore profile
    // could not be committed. Never leave an account that cannot enter the app.
    try {
      if (auth.currentUser?.uid === user.uid) await deleteUser(user);
    } catch (cleanupError) {
      console.error("Could not remove a failed account creation:", cleanupError);
      try { await signOut(auth); } catch { /* keep the original error */ }
    }
    throw error;
  }

  // If email delivery has a temporary problem, the account remains valid and
  // the verification page offers a resend action.
  let verificationEmailSent = true;
  try {
    await sendEmailVerification(user, { url: `${window.location.origin}/verify-email` });
  } catch (error) {
    verificationEmailSent = false;
    console.warn("Account created but the verification email could not be sent:", error);
  }
  return { user, verificationEmailSent };
}

export async function signInAccount(email, password) {
  requireFirebase();
  const credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  await reload(credential.user);
  if (!credential.user.emailVerified) {
    let verificationEmailSent = true;
    try { await sendEmailVerification(credential.user, { url: `${window.location.origin}/verify-email` }); }
    catch { verificationEmailSent = false; /* user can resend from verification page */ }
    return { user: credential.user, needsVerification: true, verificationEmailSent };
  }
  await credential.user.getIdToken(true);
  return { user: credential.user, needsVerification: false };
}

export async function resendVerificationEmail() {
  requireFirebase();
  if (!auth.currentUser) throw new Error("Sign in first to request a verification email.");
  await sendEmailVerification(auth.currentUser, { url: `${window.location.origin}/verify-email` });
}

export async function refreshVerificationStatus() {
  requireFirebase();
  if (!auth.currentUser) return false;
  await reload(auth.currentUser);
  if (auth.currentUser.emailVerified) await auth.currentUser.getIdToken(true);
  return auth.currentUser.emailVerified;
}

export async function signOutAccount() {
  requireFirebase();
  await signOut(auth);
}

export async function requestPasswordReset(email) {
  requireFirebase();
  await sendPasswordResetEmail(auth, email.trim().toLowerCase(), { url: `${window.location.origin}/login` });
}
