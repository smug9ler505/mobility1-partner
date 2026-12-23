import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Text } from '../Typography';
import { Card, StatusPill } from '../components';
import { colors, font, radius } from '../theme';
import { api } from '../api/client';
import { useApp } from '../store';
import { bakuTime, dayLabel, isOnDemand, money, tr } from '../format';

// Shops: new requests to confirm, today's jobs, upcoming and done.
// Tow and driver companies: active jobs (offers arrive on the Duty tab) and done.
export default function JobsScreen({ nav }) {
  const { partner, lang } = useApp();
  const onDemand = isOnDemand(partner);
  const tabs = onDemand
    ? [
        ['active', 'Active'],
        ['history', 'Done'],
      ]
    : [
        ['today', 'Today'],
        ['upcoming', 'Upcoming'],
        ['history', 'Done'],
      ];
  const [scope, setScope] = useState(tabs[0][0]);
  const [jobs, setJobs] = useState(null);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, active] = await Promise.all([api.get(`/partner/jobs?scope=${scope}`), onDemand ? [] : api.get('/partner/jobs?scope=active')]);
      setJobs(list.filter((j) => onDemand || j.status !== 'pending' || scope === 'history'));
      setRequests(active.filter((j) => j.status === 'pending'));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [scope, onDemand]);

  useEffect(() => {
    setJobs(null);
    load();
    const t = setInterval(load, 20000); // new bookings appear without pulling down
    return () => clearInterval(t);
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const open = (j) => nav.push('Job', { id: j.id, onChange: load });

  return (
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <Text style={font.h1}>Jobs</Text>
      <Text style={[font.small, { marginTop: 2 }]}>{partner?.brandName}</Text>

      {!onDemand && requests.length > 0 ? (
        <View style={styles.requests}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Icon name="bell-ring-outline" size={20} color={colors.black} />
            <Text style={[font.h3, { marginLeft: 8, flex: 1 }]}>
              {requests.length} new request{requests.length > 1 ? 's' : ''} to confirm
            </Text>
          </View>
          {requests.map((j) => (
            <JobRow key={j.id} job={j} lang={lang} onPress={() => open(j)} compact />
          ))}
          <Text style={[font.small, { marginTop: 6 }]}>Unconfirmed requests are cancelled automatically after 2 hours.</Text>
        </View>
      ) : null}

      <View style={styles.segments}>
        {tabs.map(([key, label]) => (
          <Pressable key={key} onPress={() => setScope(key)} style={[styles.segment, scope === key && styles.segmentOn]}>
            <Text style={[styles.segmentText, scope === key && { color: colors.yellow }]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {error ? (
        <Card onPress={load}>
          <Text style={font.h3}>Couldn’t load jobs</Text>
          <Text style={font.small}>{error} Tap to try again.</Text>
        </Card>
      ) : jobs === null ? (
        <ActivityIndicator color={colors.black} style={{ marginTop: 30 }} />
      ) : jobs.length === 0 ? (
        <View style={styles.empty}>
          <Icon name="calendar-blank-outline" size={40} color={colors.grayLight} />
          <Text style={[font.body, { marginTop: 8, color: colors.gray }]}>
            {scope === 'history' ? 'No finished jobs yet.' : onDemand ? 'No active jobs. Go on duty to receive offers.' : 'Nothing booked here yet.'}
          </Text>
        </View>
      ) : (
        jobs.map((j) => <JobRow key={j.id} job={j} lang={lang} onPress={() => open(j)} />)
      )}
    </ScrollView>
  );
}

export function JobRow({ job, lang, onPress, compact }) {
  const when = job.scheduledAt ? `${dayLabel(job.scheduledAt)} · ${bakuTime(job.scheduledAt)}` : 'Now';
  return (
    <Card onPress={onPress} style={{ marginBottom: 10, padding: compact ? 12 : 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={styles.time}>
          <Text style={styles.timeText}>{job.scheduledAt ? bakuTime(job.scheduledAt) : 'NOW'}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={font.h3} numberOfLines={1}>
            {tr(job.package?.name, lang)}
          </Text>
          <Text style={font.small} numberOfLines={1}>
            {job.vehicle ? `${job.vehicle.make} ${job.vehicle.model} · ${job.vehicle.plate}` : job.code}
          </Text>
          {job.pickupAddress ? (
            <Text style={font.small} numberOfLines={1}>
              📍 {job.pickupAddress}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 }}>
            <StatusPill status={job.status} />
            <Text style={[font.small, { flex: 1 }]} numberOfLines={1}>
              {when}
              {job.staff?.user?.name ? ` · ${job.staff.user.name}` : ''}
            </Text>
            <Text style={styles.price}>{money(job.basePrice + (job.extras || 0))}</Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 120 },
  requests: { backgroundColor: colors.cream, borderWidth: 1.5, borderColor: colors.yellow, borderRadius: radius.lg, padding: 14, marginTop: 16 },
  segments: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.pill, padding: 4, marginVertical: 16, borderWidth: 1, borderColor: colors.line },
  segment: { flex: 1, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: colors.black },
  segmentText: { fontSize: 14, fontWeight: '600', color: colors.black },
  empty: { alignItems: 'center', marginTop: 40 },
  time: { width: 56, height: 40, borderRadius: radius.sm, backgroundColor: colors.yellowSoft, alignItems: 'center', justifyContent: 'center' },
  timeText: { fontSize: 15, fontWeight: '800', color: colors.black },
  price: { fontSize: 15, fontWeight: '700', color: colors.black },
});
