import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: Error) {
    // A page file can be missing just after an update: one reload fetches the new version.
    if (/dynamically imported module|Importing a module|preload/i.test(e.message) && !sessionStorage.getItem('erp-reloaded')) { sessionStorage.setItem('erp-reloaded', '1'); location.reload(); } else console.error(e);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="grid min-h-dvh place-items-center p-6 text-center"><div><h1 className="text-xl font-extrabold text-brand">This page stopped working</h1><p className="mt-2 text-muted">Saved records are not affected.</p><button type="button" className="mt-4 min-h-11 rounded-[10px] bg-brand px-5 font-semibold text-white" onClick={() => location.assign(import.meta.env.BASE_URL)}>Reload</button></div></div>;
  }
}
