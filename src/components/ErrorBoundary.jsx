import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Mzalendo encountered a rendering error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return <main className="auth-page"><section className="auth-card">
        <span className="eyebrow">A TEMPORARY INTERRUPTION</span>
        <h1>Let's get you back to the gallery.</h1>
        <p>Something unexpected stopped this page from loading. Your saved account data is not deleted by refreshing.</p>
        <button className="button button-green full" type="button" onClick={() => window.location.reload()}>Reload Mzalendo</button>
      </section></main>;
    }
    return this.props.children;
  }
}
