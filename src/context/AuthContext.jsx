import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "../lib/firebase.js";
import { readGuestLikes, toggleGuestLike, migrateGuestLikesToAccount } from "../services/socialService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(firebaseConfigured);
  const [likes, setLikes] = useState(readGuestLikes());
  const [profileError, setProfileError] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const initialAuthEventSeen = useRef(false);
  const lastAuthUid = useRef(null);

  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setAuthLoading(false);
      return undefined;
    }

    // onIdTokenChanged also fires after a forced token refresh. That matters
    // because email_verified is a token claim and must unlock verified routes.
    return onIdTokenChanged(auth, (firebaseUser) => {
      const nextUid = firebaseUser?.uid || null;
      if (!initialAuthEventSeen.current) {
        initialAuthEventSeen.current = true;
        setAuthLoading(Boolean(firebaseUser));
      }
      if (lastAuthUid.current !== nextUid) {
        lastAuthUid.current = nextUid;
        setProfile(null);
        setProfileError("");
      }
      setUser(firebaseUser || null);
      setEmailVerified(Boolean(firebaseUser?.emailVerified));
      if (!firebaseUser) {
        setLikes(readGuestLikes());
        setAuthLoading(false);
      }
    });
  }, []);

  // Subscribe to the profile document instead of reading it once. This avoids a
  // signup race where Auth emits before the profile write has committed.
  useEffect(() => {
    const uid = user?.uid;
    if (!firebaseConfigured || !db || !uid) {
      setProfile(null);
      setProfileError("");
      setAuthLoading(false);
      return undefined;
    }

    setAuthLoading(true);
    let firstSnapshot = true;
    return onSnapshot(doc(db, "profiles", uid), (snapshot) => {
      if (!snapshot.exists()) {
        setProfile(null);
        setProfileError("Your account profile could not be found. Please contact Mzalendo support.");
      } else {
        setProfile({ uid, ...snapshot.data() });
        setProfileError("");
      }
      if (firstSnapshot) {
        firstSnapshot = false;
        setAuthLoading(false);
      }
    }, (error) => {
      console.error("Could not load account profile:", error);
      setProfileError("We couldn't load your account profile. Check your connection and try again.");
      setAuthLoading(false);
    });
  }, [user?.uid]);

  useEffect(() => {
    if (!user || !db || !emailVerified) {
      setLikes(user ? [] : readGuestLikes());
      return undefined;
    }
    return onSnapshot(collection(db, "userLikes", user.uid, "artworks"), (snapshot) => {
      setLikes(snapshot.docs.map((item) => item.id));
    }, (error) => {
      console.error("Could not load saved artworks:", error);
      setLikes([]);
    });
  }, [user?.uid, emailVerified]);

  useEffect(() => {
    if (!user || !emailVerified) return;
    migrateGuestLikesToAccount(user.uid).catch((error) => {
      console.warn("Guest saves could not be moved into the signed-in collection:", error);
    });
  }, [user?.uid, emailVerified]);

  const toggleLike = useCallback(async (artworkId) => {
    const key = String(artworkId);
    const isSaved = likes.includes(key);
    if (!user || !db) {
      setLikes((current) => toggleGuestLike(current, key));
      return { saved: !isSaved, localOnly: true };
    }
    if (!emailVerified) throw new Error("Verify your email before saving artworks to your account.");
    const { setDoc, deleteDoc, serverTimestamp } = await import("firebase/firestore");
    const ref = doc(db, "userLikes", user.uid, "artworks", key);
    if (isSaved) await deleteDoc(ref);
    else await setDoc(ref, { artworkId: key, userId: user.uid, createdAt: serverTimestamp() });
    return { saved: !isSaved, localOnly: false };
  }, [likes, user, emailVerified]);

  const refreshProfile = useCallback(async () => {
    if (!user || !db) return;
    const { getDoc } = await import("firebase/firestore");
    const snapshot = await getDoc(doc(db, "profiles", user.uid));
    if (snapshot.exists()) setProfile({ uid: user.uid, ...snapshot.data() });
  }, [user]);

  const syncVerifiedStatus = useCallback(() => {
    setEmailVerified(Boolean(auth?.currentUser?.emailVerified));
  }, []);

  const value = useMemo(() => ({
    user, profile, likes, authLoading, profileError,
    signedIn: Boolean(user), emailVerified,
    role: profile?.role || null, toggleLike, refreshProfile, syncVerifiedStatus
  }), [user, profile, likes, authLoading, profileError, emailVerified, toggleLike, refreshProfile, syncVerifiedStatus]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
