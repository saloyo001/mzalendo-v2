import { httpsCallable } from "firebase/functions";
import { functions, firebaseConfigured } from "../lib/firebase.js";

export async function translateArtText({ text, direction = "swahili-to-english", history = [] }) {
  if (!firebaseConfigured || !functions) throw new Error("Connect Firebase before using the language assistant.");
  const cleanText = String(text || "").trim();
  if (!cleanText) throw new Error("Enter text to translate.");
  if (cleanText.length > 2500) throw new Error("Please keep each message under 2,500 characters.");
  const safeHistory = (Array.isArray(history) ? history : []).slice(-8).map((message) => ({
    role: message.role === "assistant" ? "assistant" : "user",
    text: String(message.text || "").slice(0, 2500)
  })).filter((message) => message.text.trim());
  const callable = httpsCallable(functions, "translateArtText");
  const result = await callable({ text: cleanText, direction, history: safeHistory });
  return result.data;
}
