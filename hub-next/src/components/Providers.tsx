'use client';

import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { FavoritesProvider } from '../context/FavoritesContext';
import { AppStagesProvider } from '../context/AppStagesContext';
import PwaRuntime from './PwaRuntime';
import SigningInScreen from './SigningInScreen';

function Gate({ children }: { children: React.ReactNode }) {
  // Mirrors the pre-conversion App.tsx's `ready` gate (fontsLoaded && authChecked) — holds the
  // very first paint until the persisted-session check has resolved, so the app never flashes the
  // login screen (or Home, for someone not actually logged in) before that's known for sure.
  // Until then show the branded loader instead of a blank white page. A Microsoft SSO / magic-link
  // callback (?ssoToken= / ?magicToken=) keeps `ready` false while the token is verified, so that
  // case gets the full "Signing you in" steps; any other cold start gets the plain branded loader.
  // The URL is read after mount (not during the static export's prerender) to avoid a hydration mismatch.
  const { ready, verifyingAuth } = useAuth();
  const [callback, setCallback] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setCallback(q.has('ssoToken') || q.has('magicToken'));
  }, []);
  if (!ready) return <SigningInScreen mode={verifyingAuth || callback ? 'verify' : 'boot'} />;
  return <>{children}</>;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>
        <AppStagesProvider>
          <PwaRuntime />
          <Gate>{children}</Gate>
        </AppStagesProvider>
      </FavoritesProvider>
    </AuthProvider>
  );
}
