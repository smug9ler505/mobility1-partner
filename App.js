import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useFonts } from 'expo-font';

import { FONT_FILES, Text } from './src/Typography';
import { AppProvider, currentPosition, useApp } from './src/store';
import { api } from './src/api/client';
import { colors } from './src/theme';
import { isManager, isOnDemand } from './src/format';
import LoginScreen from './src/screens/LoginScreen';
import JobsScreen from './src/screens/JobsScreen';
import JobScreen from './src/screens/JobScreen';
import DutyScreen from './src/screens/DutyScreen';
import ShopScreen from './src/screens/ShopScreen';
import EarningsScreen from './src/screens/EarningsScreen';
import TeamScreen from './src/screens/TeamScreen';
import EmailLoginScreen from './src/screens/EmailLoginScreen';
import MoreScreen from './src/screens/MoreScreen';

const STACK_SCREENS = { Job: JobScreen, Earnings: EarningsScreen, Team: TeamScreen, EmailLogin: EmailLoginScreen };

// Tabs depend on the kind of partner: shops run a schedule, tow and driver companies go on duty.
function tabsFor(partner, staff) {
  if (isOnDemand(partner)) {
    return [
      { key: 'duty', label: 'Duty', icon: 'steering', Screen: DutyScreen },
      { key: 'jobs', label: 'Jobs', icon: 'clipboard-list-outline', Screen: JobsScreen },
      { key: 'more', label: 'More', icon: 'dots-horizontal-circle-outline', Screen: MoreScreen },
    ];
  }
  return [
    { key: 'jobs', label: 'Jobs', icon: 'calendar-check', Screen: JobsScreen },
    ...(isManager(staff) ? [{ key: 'shop', label: 'Shop', icon: 'store-cog-outline', Screen: ShopScreen }] : []),
    { key: 'more', label: 'More', icon: 'dots-horizontal-circle-outline', Screen: MoreScreen },
  ];
}

// While on duty, sends the staff member's position every 10 seconds, so AMAK can offer them
// the nearest jobs and the customer can follow them on a map.
function useLocationSharing(active) {
  const [state, setState] = useState('off'); // off | waiting | on | denied
  useEffect(() => {
    if (!active) {
      setState('off');
      return;
    }
    let stopped = false;
    setState('waiting');
    const send = async () => {
      const pos = await currentPosition();
      if (stopped) return;
      if (!pos) return setState('denied');
      setState('on');
      api.post('/partner/location', pos).catch(() => {});
    };
    send();
    const t = setInterval(send, 10000);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [active]);
  return state;
}

// On another tab while on duty: a banner when a job offer arrives.
function useOfferAlert(active) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) {
      setCount(0);
      return;
    }
    const check = () =>
      api
        .get('/partner/offers')
        .then((list) => setCount(list.filter((o) => new Date(o.expiresAt) > new Date()).length))
        .catch(() => {});
    check();
    const t = setInterval(check, 5000);
    return () => clearInterval(t);
  }, [active]);
  return count;
}

function Shell() {
  const insets = useSafeAreaInsets();
  const { ready, session, staff, partner } = useApp();
  const tabs = useMemo(() => tabsFor(partner, staff), [partner, staff]);
  const [tab, setTab] = useState(tabs[0].key);
  const [stack, setStack] = useState([]);
  const onDemand = isOnDemand(partner);
  const sharing = useLocationSharing(!!session && onDemand && !!staff?.onDuty);
  const offers = useOfferAlert(!!session && onDemand && !!staff?.onDuty && (tab !== 'duty' || stack.length > 0));

  useEffect(() => {
    // Signed out or switched account: start again from the first tab.
    setStack([]);
    setTab(tabs[0].key);
  }, [session?.staff?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const nav = useMemo(
    () => ({
      push: (name, params = {}) => setStack((s) => [...s, { name, params }]),
      pop: () => setStack((s) => s.slice(0, -1)),
      setTab: (t) => {
        setStack([]);
        setTab(t);
      },
    }),
    []
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) {
        nav.pop();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, nav]);

  if (!ready) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator size="large" color={colors.black} />
      </View>
    );
  }
  if (!session) return <LoginScreen />;

  const top = stack[stack.length - 1];
  const current = tabs.find((t) => t.key === tab) || tabs[0];
  const Active = top ? STACK_SCREENS[top.name] : current.Screen;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      {offers > 0 ? (
        <Pressable style={styles.offerBanner} onPress={() => nav.setTab('duty')}>
          <Icon name="bell-ring" size={20} color={colors.black} />
          <Text style={styles.offerText}>New job offer · tap to answer</Text>
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Active nav={nav} params={top?.params || {}} sharing={sharing} />
      </View>
      {!top ? (
        <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {tabs.map((t) => {
            const on = t.key === current.key;
            return (
              <Pressable key={t.key} onPress={() => setTab(t.key)} style={styles.tabItem}>
                <View style={[styles.tabIcon, on && styles.tabIconOn]}>
                  <Icon name={t.icon} size={22} color={on ? colors.black : colors.grayLight} />
                  {t.key === 'duty' && staff?.onDuty ? <View style={styles.dutyDot} /> : null}
                </View>
                <Text style={[styles.tabLabel, on && { color: colors.black }]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

export default function App() {
  // Poppins and Josefin Sans load before the first screen; if loading fails, the app still opens.
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  if (!fontsLoaded && !fontError) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator size="large" color={colors.black} />
      </View>
    );
  }
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Shell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream },
  offerBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.yellow, paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  offerText: { fontSize: 15, fontWeight: '700', color: colors.black },
  tabBar: { flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 },
  tabItem: { flex: 1, alignItems: 'center' },
  tabIcon: { width: 56, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tabIconOn: { backgroundColor: colors.yellow },
  tabLabel: { fontSize: 12, fontWeight: '600', color: colors.grayLight, marginTop: 4 },
  dutyDot: { position: 'absolute', top: 4, right: 12, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.green, borderWidth: 1.5, borderColor: colors.white },
});
