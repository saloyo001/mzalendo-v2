import { useState } from "react";
import { Languages, Send, Sparkles, Trash2 } from "lucide-react";
import { SiteLayout, PageIntro } from "../components/SiteLayout.jsx";
import { ProtectedRoute } from "../components/ProtectedRoute.jsx";
import { translateArtText } from "../services/translationService.js";
import { firebaseConfigured, appCheckReady } from "../lib/firebase.js";

function LanguageChat() {
  const [direction, setDirection] = useState("swahili-to-english");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (!input.trim()) return;
    const userText = input.trim();
    setInput(""); setError("");
    setMessages((items) => [...items, { id: `${Date.now()}-user`, role: "user", text: userText }]);
    setBusy(true);
    try {
      const history = messages.slice(-8).map(({ role, text }) => ({ role, text }));
      const result = await translateArtText({ text: userText, direction, history });
      setMessages((items) => [...items, { id: `${Date.now()}-assistant`, role: "assistant", text: result.translation, explanation: result.explanation || "", sourceLanguage: result.sourceLanguage, targetLanguage: result.targetLanguage }]);
    } catch (err) {
      setError(err.code === "functions/failed-precondition" ? "The language assistant needs Firebase App Check and its server-side AI key configured. Follow the setup guide in README.md." : err.message || "Translation failed. Please try again.");
    } finally { setBusy(false); }
  }

  return <SiteLayout><main className="page-container language-page">
    <PageIntro eyebrow="MZALENDO LANGUAGE COMPANION" title={<>Understand the words<br/><em>behind the work.</em></>} description="Translate Swahili artist statements and artwork descriptions into English, with a little cultural context when it helps. You can also translate English into Swahili."/>
    {!firebaseConfigured && <div className="form-alert warning">Connect Firebase, deploy the translation Cloud Function and add the server-side AI key before using the assistant.</div>}
    {firebaseConfigured && !appCheckReady && <div className="form-alert warning">App Check isn't configured in this local build yet. The translation function is protected and won't accept requests until you register your web app with Firebase App Check.</div>}
    <div className="language-layout">
      <aside className="language-info-panel"><div className="language-icon"><Languages size={25}/></div><span className="eyebrow light">LANGUAGE IS CULTURE</span><h2>More than word-for-word.</h2><p>The companion is designed to help visitors understand the artist's words while keeping meaning and uncertainty clear.</p><ul><li>Translate Swahili ↔ English.</li><li>Explain a phrase in simple language.</li><li>Point out when cultural context may matter.</li><li>Ask a follow-up question without losing the thread.</li></ul><small>AI translations can be imperfect. For important meanings, ask the artist to clarify.</small></aside>
      <section className="language-chat-panel">
        <div className="chat-header"><div className="chat-assistant-avatar"><Sparkles size={17}/></div><div><strong>Mzalendo Companion</strong><span>Swahili ↔ English · Art and culture</span></div><button type="button" onClick={() => setMessages([])} title="Clear conversation" aria-label="Clear conversation"><Trash2 size={17}/></button></div>
        <div className="chat-direction"><label htmlFor="translation-direction">Translation direction</label><select id="translation-direction" value={direction} onChange={(e)=>setDirection(e.target.value)}><option value="swahili-to-english">Swahili → English</option><option value="english-to-swahili">English → Swahili</option><option value="auto">Detect language automatically</option></select></div>
        <div className="chat-messages" aria-live="polite">
          {!messages.length && <div className="chat-welcome"><span className="eyebrow">TRY A FIRST TRANSLATION</span><h3>What does this story say?</h3><p>Paste a sentence from an artist statement or ask about a Swahili phrase.</p><div className="example-prompt">“Kazi hii inaonyesha nguvu ya jamii na umuhimu wa kukumbuka tulikotoka.”</div><button type="button" onClick={()=>setInput("Kazi hii inaonyesha nguvu ya jamii na umuhimu wa kukumbuka tulikotoka.")}>Use this example</button></div>}
          {messages.map((message) => <article className={`chat-message ${message.role}`} key={message.id}><span className="chat-message-label">{message.role === "user" ? "YOUR TEXT" : "MZALENDO COMPANION"}</span><p>{message.text}</p>{message.explanation && <div className="context-explanation"><strong>Context note</strong><p>{message.explanation}</p></div>}</article>)}
          {busy && <div className="chat-message assistant"><span className="typing-indicator">Translating…</span></div>}
        </div>
        <form className="chat-composer" onSubmit={submit}><textarea value={input} onChange={(e)=>setInput(e.target.value)} rows={3} maxLength={2500} placeholder="Paste text or ask a question…" disabled={busy}/><div className="chat-composer-footer"><span>{input.length}/2500 · Don't include private information.</span><button className="button button-green" type="submit" disabled={busy || !input.trim()}>{busy ? "Working…" : "Translate"} <Send size={15}/></button></div></form>
        {error && <div className="form-alert error chat-error">{error}</div>}
      </section>
    </div>
  </main></SiteLayout>;
}

export default function LanguageCompanion() { return <ProtectedRoute><LanguageChat/></ProtectedRoute>; }
