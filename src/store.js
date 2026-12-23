import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LIVE, api, auth } from './api/client';
import { setDemoKind } from './api/demo';
import { toE164 } from './format';

// Session for the partner app: who's signed in (their staff record) and which partner they work for.

const PARTNER_ROLES = ['partner_owner', 'partner_staff'];
const AppContext = createContext(null);

// The staff member's position, for live tracking. Uses the browser's location where available.
// TODO: `npx expo install expo-location` for phones (also needed for background tracking).
export function currentPosition() {
  const geo = typeof navigator !== 'undefined' && navigator.geolocation;
  if (!geo) return Promise.resolve(null);
  return new Promise((resolve) =>
    geo.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { timeout: 8000, maximumAge: 5000 }
    )
  );
}

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState(null); // { staff, partner }
  const [language, setLanguage] = useState('EN');

  const loadMe = useCallback(async () => {
    const me = await api.get('/partner/me');
    setSession(me);
    return me;
  }, []);

  const signedOut = useCallback(() => setSession(null), []);

  // Only people the owner or AMAK added as partner staff can use this app.
  const startSession = useCallback(
    async (res, what) => {
      if (!res.user.roles.some((r) => PARTNER_ROLES.includes(r))) {
        api.post('/auth/logout', { refreshToken: res.refreshToken }).catch(() => {});
        const e = new Error(`This ${what} isn’t registered as AMAK partner staff. Ask your shop owner or AMAK to add you.`);
        e.notPartner = true;
        throw e;
      }
      await auth.save(res);
      try {
        await loadMe();
      } catch (e) {
        await auth.save(null);
        throw e;
      }
    },
    [loadMe]
  );

  useEffect(() => {
    auth.onSignedOut(signedOut);
    (async () => {
      try {
        if (LIVE && (await auth.load())) await loadMe();
      } catch {
        await auth.save(null);
      }
      setReady(true);
    })();
  }, [loadMe, signedOut]);

  const value = useMemo(
    () => ({
      live: LIVE,
      ready,
      session,
      staff: session?.staff,
      partner: session?.partner,
      language,
      setLanguage,
      lang: language.toLowerCase(),
      setDemoKind,
      requestCode: (phone) => api.post('/auth/code', { phone: toE164(phone) }),
      verifyCode: async (phone, code) =>
        startSession(await api.post('/auth/verify', { phone: toE164(phone), code, deviceName: 'Partner app' }), 'number'),
      loginWithEmail: async (email, password) =>
        startSession(await api.post('/auth/login', { email: email.trim(), password, deviceName: 'Partner app' }), 'account'),
      // Email sign-in for the signed-in person: { loginEmail, hasPassword } and setting it up or changing it.
      getEmailLogin: async () => {
        const me = await api.get('/me');
        return { loginEmail: me.loginEmail || null, hasPassword: !!me.hasPassword, phone: me.phone };
      },
      // proof: { currentPassword } or, if forgotten, { phoneCode } from a code sent to the account's own phone.
      setEmailLogin: (email, password, proof = {}) => api.put('/me/login', { email: email.trim(), password, ...proof }),
      sendOwnPhoneCode: (phone) => api.post('/auth/code', { phone }),
      refreshMe: loadMe,
      setOnDuty: async (onDuty) => {
        const staff = await api.post('/partner/duty', { onDuty });
        setSession((s) => ({ ...s, staff: { ...s.staff, onDuty: staff.onDuty } }));
      },
      logout: async () => {
        const refreshToken = auth.refreshToken;
        if (session?.staff?.onDuty) await api.post('/partner/duty', { onDuty: false }).catch(() => {});
        await auth.save(null);
        signedOut();
        if (refreshToken) api.post('/auth/logout', { refreshToken }).catch(() => {});
      },
    }),
    [ready, session, language, loadMe, signedOut, startSession]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
