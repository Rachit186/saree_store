import { Component } from 'react';

/**
 * React error boundaries must be CLASS components (hooks cannot catch render errors).
 * Without this, one bug in any component would blank the entire site.
 */
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error, info) { console.error('UI crashed:', error, info.componentStack); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <h1 className="font-display text-3xl">Something went wrong</h1>
        <p className="mt-2 text-ink/60">Please refresh the page. If it keeps happening, tell the store.</p>
        <button onClick={() => window.location.assign('/')} className="mt-4 rounded-full bg-ink px-6 py-2 text-white">Back to home</button>
      </div>
    );
  }
}
