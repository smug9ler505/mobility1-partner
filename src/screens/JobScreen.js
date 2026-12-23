import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Text } from '../Typography';
import { Button, Card, Header, SectionTitle, StatusPill, WazeButton, confirmDialog, notify } from '../components';
import { colors, font, radius } from '../theme';
import { api } from '../api/client';
import { useApp } from '../store';
import { ACTION_LABEL, STATUS_LABEL, bakuTime, dayLabel, isManager, money, nextActions, prettyPhone, tr } from '../format';

export default function JobScreen({ nav, params }) {
  const { staff, lang } = useApp();
  const [job, setJob] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [team, setTeam] = useState(null);
  const [picking, setPicking] = useState(false);

  const load = useCallback(async () => {
    try {
      setJob(await api.get(`/partner/jobs/${params.id}`));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [params.id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const setStatus = async (status) => {
    setBusy(true);
    try {
      await api.post(`/partner/jobs/${job.id}/status`, { status });
      await load();
      params.onChange && params.onChange();
    } catch (e) {
      notify('Couldn’t update the job', e.message);
    } finally {
      setBusy(false);
    }
  };

  const act = (status) => {
    if (status === 'cancelled') {
      confirmDialog('Cancel this job?', 'The customer is told, and any card payment is refunded.', 'Cancel job', () => setStatus('cancelled'));
    } else if (status === 'completed' && job.paymentMethod === 'cash' && job.paymentStatus !== 'paid') {
      confirmDialog('Complete the job?', `Collect ${money(job.total)} in cash from the customer.`, 'Cash collected · Complete', () => setStatus('completed'));
    } else {
      setStatus(status);
    }
  };

  const openPicker = async () => {
    setPicking(true);
    if (!team) {
      try {
        setTeam(await api.get('/partner/team'));
      } catch (e) {
        notify('Couldn’t load the team', e.message);
        setPicking(false);
      }
    }
  };
  const assign = async (member) => {
    setPicking(false);
    try {
      await api.post(`/partner/jobs/${job.id}/assign`, { staffId: member.id });
      await load();
      params.onChange && params.onChange();
    } catch (e) {
      notify('Couldn’t assign', e.message);
    }
  };

  if (error && !job) {
    return (
      <View style={{ flex: 1 }}>
        <Header title="Job" onBack={nav.pop} />
        <Card style={{ margin: 20 }} onPress={load}>
          <Text style={font.h3}>Couldn’t load this job</Text>
          <Text style={font.small}>{error} Tap to try again.</Text>
        </Card>
      </View>
    );
  }
  if (!job) {
    return (
      <View style={{ flex: 1 }}>
        <Header title="Job" onBack={nav.pop} />
        <ActivityIndicator color={colors.black} style={{ marginTop: 40 }} />
      </View>
    );
  }

  const actions = nextActions(job);
  const [main, ...others] = actions.filter((a) => a !== 'cancelled');
  const canCancel = actions.includes('cancelled');
  // Where to drive: the customer for tow, driver and at-home jobs; the drop-off once the car is loaded.
  const target =
    job.status === 'in_progress' && job.dropoffLat != null
      ? { lat: job.dropoffLat, lng: job.dropoffLng }
      : job.pickupLat != null
      ? { lat: job.pickupLat, lng: job.pickupLng }
      : null;
  const phone = job.customer?.phone;

  return (
    <View style={{ flex: 1 }}>
      <Header title={job.code} onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <StatusPill status={job.status} />
          <Text style={font.small}>{job.scheduledAt ? `${dayLabel(job.scheduledAt)} · ${bakuTime(job.scheduledAt)}` : 'Requested now'}</Text>
        </View>
        <Text style={[font.h2, { marginTop: 10 }]}>{tr(job.package?.name, lang)}</Text>
        <Text style={font.small}>{tr(job.service?.name, lang)}</Text>

        <Card style={{ marginTop: 16 }}>
          <Line icon="account" label="Customer" value={job.customer?.name || 'Customer'} />
          {job.vehicle ? (
            <Line icon="car" label="Car" value={`${job.vehicle.make} ${job.vehicle.model} · ${job.vehicle.plate}${job.vehicle.colour ? ` · ${job.vehicle.colour}` : ''}`} />
          ) : null}
          {job.pickupAddress ? <Line icon="map-marker" label={job.atCustomer ? 'Address' : 'Pick-up'} value={job.pickupAddress} /> : null}
          {job.dropoffAddress ? <Line icon="flag-checkered" label="Drop-off" value={job.dropoffAddress} /> : null}
          {job.notes ? <Line icon="note-text-outline" label="Notes" value={job.notes} /> : null}
          {job.staff?.user?.name ? <Line icon="account-hard-hat" label="Assigned to" value={job.staff.user.name} last /> : <Line icon="account-hard-hat" label="Assigned to" value="Nobody yet" last />}
        </Card>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          {phone ? (
            <Button title="Call customer" icon="phone" variant="outline" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${phone}`)} />
          ) : null}
          {target ? <WazeButton location={target} style={{ flex: 1 }} /> : null}
        </View>
        {phone ? <Text style={[font.small, { textAlign: 'center', marginTop: 6 }]}>{prettyPhone(phone)}</Text> : null}

        <SectionTitle>Payment</SectionTitle>
        <Card>
          <Line label="Your price" value={money(job.basePrice + (job.extras || 0))} />
          {job.benefitDiscount ? <Line label="Paid by AMAK membership" value={money(job.benefitDiscount)} /> : null}
          <Line label="Customer pays" value={money(job.total)} />
          <Line
            label="How"
            value={job.paymentMethod === 'cash' ? (job.paymentStatus === 'paid' ? 'Cash · collected' : 'Cash · collect on completion') : job.paymentStatus === 'paid' ? 'Card · paid' : 'Card · not paid yet'}
            last
          />
        </Card>

        {isManager(staff) && !['completed', 'cancelled', 'no_partner_found'].includes(job.status) ? (
          <>
            <SectionTitle>Team</SectionTitle>
            {picking ? (
              <Card>
                {!team ? (
                  <ActivityIndicator color={colors.black} />
                ) : (
                  team.map((m) => (
                    <Pressable key={m.id} onPress={() => assign(m)} style={styles.member}>
                      <Icon name={m.id === job.staffId ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={colors.black} />
                      <Text style={[font.body, { marginLeft: 10, flex: 1 }]}>{m.user?.name || prettyPhone(m.user?.phone)}</Text>
                      <Text style={font.small}>{m.role}</Text>
                    </Pressable>
                  ))
                )}
              </Card>
            ) : (
              <Button title={job.staffId ? 'Assign someone else' : 'Assign to a team member'} icon="account-switch-outline" variant="outline" onPress={openPicker} />
            )}
          </>
        ) : null}

        {job.events?.length ? (
          <>
            <SectionTitle>History</SectionTitle>
            <Card>
              {job.events.map((e, i) => (
                <View key={i} style={styles.event}>
                  <View style={styles.dot} />
                  <Text style={[font.body, { flex: 1 }]}>
                    {STATUS_LABEL[e.status] || e.status}
                    {e.note ? ` · ${e.note}` : ''}
                  </Text>
                  <Text style={font.small}>{`${dayLabel(e.createdAt)} ${bakuTime(e.createdAt)}`}</Text>
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </ScrollView>

      {main || canCancel ? (
        <View style={styles.footer}>
          {main ? <Button title={busy ? 'Saving…' : ACTION_LABEL[main]} disabled={busy} onPress={() => act(main)} /> : null}
          {others.map((s) => (
            <Button key={s} title={ACTION_LABEL[s]} variant="outline" disabled={busy} style={{ marginTop: 8 }} onPress={() => act(s)} />
          ))}
          {canCancel ? <Text style={styles.cancel} onPress={busy ? undefined : () => act('cancelled')}>Cancel job</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

function Line({ icon, label, value, last }) {
  return (
    <View style={[styles.line, !last && styles.lineBorder]}>
      {icon ? <Icon name={icon} size={18} color={colors.gray} style={{ marginRight: 10, marginTop: 2 }} /> : null}
      <Text style={[font.small, { width: 100 }]}>{label}</Text>
      <Text style={[font.body, { flex: 1, textAlign: 'right' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 9 },
  lineBorder: { borderBottomWidth: 1, borderBottomColor: colors.line },
  member: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  event: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.yellow, borderWidth: 1, borderColor: colors.black },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 24, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  cancel: { textAlign: 'center', color: colors.red, fontWeight: '600', marginTop: 12 },
});
