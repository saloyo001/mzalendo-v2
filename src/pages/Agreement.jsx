import { Link } from "react-router-dom";
import { Printer } from "lucide-react";
import agreementMarkup from "../legal/agreement-content.html?raw";
import "../legal/agreement.css";

export default function Agreement() {
  function printAgreement() {
    window.print();
  }

  return <div className="agreement-route">
    <div className="agreement-toolbar">
      <Link className="auth-brand" to="/">Mzalendo</Link>
      <Link to="/signup/artist">Back to artist sign up</Link>
    </div>
    <article className="agreement-paper">
      <h1>Artisan Participation Agreement</h1>
      <p><strong>Version:</strong> 2026-10-30-v1</p>
      <div className="agreement-content-wrapper" dangerouslySetInnerHTML={{ __html: agreementMarkup }}/>
      <div className="agreement-actions">
        <Link className="button button-outline" to="/signup/artist">Return to artist sign up</Link>
        <button className="button button-dark" onClick={printAgreement} type="button"><Printer size={15}/> Print agreement</button>
      </div>
    </article>
  </div>;
}
