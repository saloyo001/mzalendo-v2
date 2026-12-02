import { initializeApp, getApps } from "firebase/app";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID
};

export const firebaseConfigured = Object.values(config).every(
  (value) => typeof value === "string" && value.trim().length > 0
);

export const firebaseApp = firebaseConfigured
  ? (getApps().length ? getApps()[0] : initializeApp(config))
  : null;

export const auth = firebaseApp ? getAuth(firebaseApp) : null;
export const db = firebaseApp ? getFirestore(firebaseApp) : null;
export const storage = firebaseApp ? getStorage(firebaseApp) : null;
export const functions = firebaseApp
  ? getFunctions(firebaseApp, env.VITE_FIREBASE_FUNCTIONS_REGION || "us-central1")
  : null;

export let appCheckReady = false;
if (firebaseApp && env.VITE_FIREBASE_APPCHECK_SITE_KEY) {
  try {
    if (env.DEV && env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN === "true") {
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    initializeAppCheck(firebaseApp, {
      provider: new ReCaptchaEnterpriseProvider(env.VITE_FIREBASE_APPCHECK_SITE_KEY),
      isTokenAutoRefreshEnabled: true
    });
    appCheckReady = true;
  } catch (error) {
    console.error("Firebase App Check could not be initialised:", error);
  }
}

if (auth) {
  setPersistence(auth, browserLocalPersistence).catch((error) => {
    console.error("Could not set Firebase authentication persistence:", error);
  });
}

export function requireFirebase() {
  if (!firebaseConfigured) {
    throw new Error("Firebase is not connected yet. Copy .env.example to .env, add your Firebase Web App settings, and restart the development server.");
  }
  return { auth, db, storage, functions };
}
