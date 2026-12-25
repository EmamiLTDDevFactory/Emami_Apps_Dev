'use client';
/**
 * Keeps the app usable when something goes wrong:
 *   ScreenGuard - if one screen fails to draw, only that screen shows a friendly message with "Try again";
 *                 the menu and every other screen keep working. The key resets it when the user moves on.
 *   OfflineBar  - says plainly when the device has lost its network, and when it is back.
 */
import { Component, useEffect, useState, type ReactNode } from 'react';
import { WifiOff } from 'lucide-react';

export class ScreenGuard extends Component<{ children: ReactNode; name: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error('[mt-command-centre] screen failed:', this.props.name, e instanceof Error ? e.message : e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="rounded-2xl border border-line bg-panel p-6 text-center">
        <p className="text-base font-bold">This screen could not be shown</p>
        <p className="mt-1 text-[13px] text-muted">The rest of the app works. Try again, or open another screen from the menu.</p>
        <button type="button" onClick={() => this.setState({ failed: false })} className="mt-3 h-9 rounded-full bg-accent px-4 text-[13px] font-semibold text-white">Try again</button>
      </div>
    );
  }
}

export function OfflineBar() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const up = () => setOnline(true), down = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener('online', up); window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="no-print flex items-center justify-center gap-2 bg-warn px-3 py-1.5 text-[13px] font-semibold text-white">
      <WifiOff size={14} /> You are offline. What is on screen stays; changes and new data need the network.
    </div>
  );
}
