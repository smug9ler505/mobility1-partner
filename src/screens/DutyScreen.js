import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Text } from '../Typography';
import { Button, Card, notify } from '../components';
import { colors, font, radius } from '../theme';
import { api } from '../api/client';
import { useApp } from '../store';
import { money, tr } from '../format';

// Tow trucks and drivers: go on duty to receive job offers. Each offer must be accepted
// within its time limit (60 s); otherwise it goes to the next nearest partner.
export default function DutyScreen({ nav, sharing }) {
  const { staff, partner, setOnDuty, lang } = useApp();
  const onDuty = !!staff?.onDuty;
  const [busy, setBusy] = useState(false);
  const [offers, setOffers] = useState([]);
  const [, tick] = useState(0);
  const answering = useRef(new Set());

  const loadOffers = useCallback(async () => {
    try {
      setOffers(await api.get('/partner/offers'));
    } catch {
      // keep the last list; the next poll tries again
    }
  }, []);

  useEffect(() => {
    if (!onDuty) {
      setOffers([]);
      return;
    }
    loadOffers();
    const poll = setInterval(loadOffers, 4000);
    const clock = setInterval(() => tick((n) => n + 1), 1000); // countdown
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [onDuty, loadOffers]);

  const toggle = async () => {
    setBusy(true);
    try {
      await setOnDuty(!onDuty);
    } catch (e) {
      notify('Couldn’t change duty', e.message);
    } finally {
      setBusy(false);
    }
  };

  const answer = async (offer, accept) => {
    if (answering.current.has(offer.id)) return;
    answering.current.add(offer.id);
    try {
      const res = await api.post(`/partner/offers/${offer.id}/${accept ? 'accept' : 'decline'}`);
      setOffers((list) => list.filter((o) => o.id !== offer.id));
      if (accept) nav.push('Job', { id: res?.booking?.id || offer.bookingId });
    } catch (e) {
      notify(accept ? 'Couldn’t accept' : 'Couldn’t decline', e.message);
      loadOffers();
    } finally {
      answering.current.delete(offer.id);
    }
  };

  const live = offers.filter((o) => new Date(o.expiresAt) > new Date());

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
      <Text style={font.h1}>Duty</Text>
      <Text style={[font.small, { marginTop: 2 }]}>{partner?.brandName}</Text>

      <Pressable onPress={busy ? undefined : toggle} style={[styles.switch, onDuty ? styles.switchOn : null]}>
        <View style={[styles.knob, onDuty ? styles.knobOn : null]}>
          <Icon name={onDuty ? 'steering' : 'power'} size={30} color={onDuty ? colors.black : colors.gray} />
        </View>
        <View style={{ flex: 1, marginLeft: 16 }}>
          <Text style={[styles.switchTitle, onDuty && { color: colors.yellow }]}>{onDuty ? 'On duty' : 'Off duty'}</Text>
          <Text style={[font.small, onDuty && { color: '#D8D8D8' }]}>
            {onDuty ? 'You’ll get job offers near you. Tap to go off duty.' : 'Tap to go on duty and start receiving job offers.'}
          </Text>
        </View>
      </Pressable>

      {onDuty ? (
        <Text style={[font.small, { textAlign: 'center', marginTop: 10 }]}>
          {sharing === 'on'
            ? '📍 Sharing your location with AMAK every 10 seconds.'
            : sharing === 'denied'
            ? '⚠️ Location is off: allow location access so AMAK can send you the nearest jobs.'
            : '📍 Getting your location…'}
        </Text>
      ) : null}

      {onDuty && live.length === 0 ? (
        <View style={styles.waiting}>
          <Icon name="radar" size={44} color={colors.grayLight} />
          <Text style={[font.body, { color: colors.gray, marginTop: 8, textAlign: 'center' }]}>Waiting for job offers…</Text>
        </View>
      ) : null}

      {live.map((o) => {
        const left = Math.max(0, Math.round((new Date(o.expiresAt) - new Date()) / 1000));
        const b = o.booking || {};
        return (
          <View key={o.id} style={styles.offer}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.offerKicker}>NEW JOB OFFER</Text>
              <View style={styles.timer}>
                <Text style={styles.timerText}>{left}s</Text>
              </View>
            </View>
            <Text style={styles.offerTitle}>{tr(b.package?.name, lang) || tr(b.service?.name, lang)}</Text>
            <OfferLine icon="map-marker" text={b.pickupAddress || 'Pick-up location on the map'} />
            {b.dropoffAddress ? <OfferLine icon="flag-checkered" text={b.dropoffAddress} /> : null}
            <View style={{ flexDirection: 'row', marginTop: 12 }}>
              <Stat n={o.distanceKm != null ? `${o.distanceKm.toFixed(1)} km` : '—'} label="from you" />
              <Stat n={b.distanceKm != null ? `${Math.round(b.distanceKm)} km` : '—'} label="trip" />
              <Stat n={money((b.basePrice || 0) + (b.extras || 0))} label="your fee" />
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Button title="Decline" variant="outline" style={{ flex: 1, backgroundColor: colors.white }} onPress={() => answer(o, false)} />
              <Button title="Accept" icon="check" variant="yellow" style={{ flex: 1.6 }} onPress={() => answer(o, true)} />
            </View>
          </View>
        );
      })}

      {!onDuty ? (
        <Card style={{ marginTop: 20 }}>
          <Text style={font.h3}>How it works</Text>
          <Text style={[font.small, { marginTop: 6, lineHeight: 20 }]}>
            When a customer needs a tow or a driver, AMAK offers the job to the nearest partner on duty. You have 60 seconds to accept;
            if you don’t, it goes to the next one. Accepted jobs appear in Jobs.
          </Text>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const OfferLine = ({ icon, text }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 6 }}>
    <Icon name={icon} size={18} color={colors.yellow} style={{ marginTop: 2 }} />
    <Text style={{ color: colors.white, fontSize: 15, marginLeft: 8, flex: 1 }}>{text}</Text>
  </View>
);

const Stat = ({ n, label }) => (
  <View style={{ flex: 1 }}>
    <Text style={{ color: colors.yellow, fontSize: 20, fontWeight: '800' }}>{n}</Text>
    <Text style={{ color: '#BDBDBD', fontSize: 12 }}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, marginTop: 18, borderWidth: 1, borderColor: colors.line },
  switchOn: { backgroundColor: colors.black, borderColor: colors.black },
  knob: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  knobOn: { backgroundColor: colors.yellow },
  switchTitle: { fontSize: 24, fontWeight: '800', color: colors.black },
  waiting: { alignItems: 'center', marginTop: 40 },
  offer: { backgroundColor: colors.black, borderRadius: radius.lg, padding: 18, marginTop: 18, borderWidth: 3, borderColor: colors.yellow },
  offerKicker: { flex: 1, color: colors.yellow, fontSize: 12, fontWeight: '700', letterSpacing: 1.5 },
  timer: { backgroundColor: colors.yellow, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
  timerText: { fontSize: 16, fontWeight: '800', color: colors.black },
  offerTitle: { color: colors.white, fontSize: 24, fontWeight: '800', marginTop: 8 },
});
