import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Text } from '../Typography';
import { Button, Card, Chip, SectionTitle, TextField, notify } from '../components';
import { colors, font, radius } from '../theme';
import { api } from '../api/client';
import { useApp } from '../store';
import { WEEKDAYS, dayLabel, isManager, money, toQepik, tr } from '../format';

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;

// Shops: opening hours, days closed, and which packages they offer at what price.
export default function ShopScreen() {
  const { staff } = useApp();
  const [section, setSection] = useState('hours');
  const [locations, setLocations] = useState(null);
  const [locId, setLocId] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const list = await api.get('/partner/locations');
      setLocations(list);
      setLocId((id) => (list.some((l) => l.id === id) ? id : list[0]?.id));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const loc = locations?.find((l) => l.id === locId);
  const canEdit = isManager(staff);

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
      <Text style={font.h1}>Shop</Text>
      {locations && locations.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {locations.map((l) => (
            <Chip key={l.id} label={l.name} selected={l.id === locId} onPress={() => setLocId(l.id)} />
          ))}
        </View>
      ) : loc ? (
        <Text style={[font.small, { marginTop: 2 }]}>
          {loc.name} · {loc.address}
        </Text>
      ) : null}

      <View style={styles.segments}>
        {[
          ['hours', 'Hours'],
          ['prices', 'Prices'],
        ].map(([key, label]) => (
          <Pressable key={key} onPress={() => setSection(key)} style={[styles.segment, section === key && styles.segmentOn]}>
            <Text style={[styles.segmentText, section === key && { color: colors.yellow }]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {error ? (
        <Card onPress={load}>
          <Text style={font.h3}>Couldn’t load your shop</Text>
          <Text style={font.small}>{error} Tap to try again.</Text>
        </Card>
      ) : !loc ? (
        locations ? (
          <Text style={font.body}>No locations yet. AMAK adds your shop’s address when your account is set up.</Text>
        ) : (
          <ActivityIndicator color={colors.black} style={{ marginTop: 30 }} />
        )
      ) : section === 'hours' ? (
        <Hours key={loc.id} loc={loc} canEdit={canEdit} onSaved={load} />
      ) : (
        <Prices key={loc.id} loc={loc} canEdit={staff?.role === 'owner'} />
      )}
    </ScrollView>
  );
}

// ── Opening hours and days closed ──
function Hours({ loc, canEdit, onSaved }) {
  const first = loc.rules[0];
  const [days, setDays] = useState(() =>
    Object.fromEntries(
      ORDER.map((wd) => {
        const r = loc.rules.find((x) => x.weekday === wd);
        return [wd, { open: !!r, opensAt: r?.opensAt || '09:00', closesAt: r?.closesAt || '19:00' }];
      })
    )
  );
  const [slot, setSlot] = useState(String(first?.slotMinutes || 60));
  const [capacity, setCapacity] = useState(String(first?.capacity || 1));
  const [busy, setBusy] = useState(false);
  const [offDate, setOffDate] = useState('');
  const [offNote, setOffNote] = useState('');

  const set = (wd, patch) => setDays((d) => ({ ...d, [wd]: { ...d[wd], ...patch } }));

  const save = async () => {
    const rules = [];
    for (const wd of ORDER) {
      const d = days[wd];
      if (!d.open) continue;
      if (!HM.test(d.opensAt) || !HM.test(d.closesAt)) return notify('Check the times', `${WEEKDAYS[wd]}: use HH:MM, for example 09:00.`);
      if (d.opensAt >= d.closesAt) return notify('Check the times', `${WEEKDAYS[wd]}: opening must be before closing.`);
      rules.push({ weekday: wd, opensAt: d.opensAt, closesAt: d.closesAt, slotMinutes: Number(slot), capacity: Number(capacity) });
    }
    if (!(Number(slot) >= 15 && Number(slot) <= 480)) return notify('Check the slot length', 'Between 15 and 480 minutes.');
    if (!(Number(capacity) >= 1 && Number(capacity) <= 20)) return notify('Check the capacity', 'Between 1 and 20 cars at a time.');
    setBusy(true);
    try {
      await api.put(`/partner/locations/${loc.id}/rules`, { rules });
      notify('Opening hours saved');
      onSaved();
    } catch (e) {
      notify('Couldn’t save', e.message);
    } finally {
      setBusy(false);
    }
  };

  const addDayOff = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(offDate)) return notify('Check the date', 'Use YYYY-MM-DD, for example 2027-01-01.');
    try {
      await api.post(`/partner/locations/${loc.id}/exceptions`, { date: offDate, closed: true, ...(offNote.trim() ? { note: offNote.trim() } : null) });
      setOffDate('');
      setOffNote('');
      onSaved();
    } catch (e) {
      notify('Couldn’t add the day', e.message);
    }
  };
  const removeDayOff = async (date) => {
    try {
      await api.del(`/partner/locations/${loc.id}/exceptions/${date.slice(0, 10)}`);
      onSaved();
    } catch (e) {
      notify('Couldn’t remove the day', e.message);
    }
  };

  return (
    <>
      <Card>
        {ORDER.map((wd, i) => {
          const d = days[wd];
          return (
            <View key={wd} style={[styles.dayRow, i < 6 && styles.rowBorder]}>
              <Text style={[font.h3, { width: 48 }]}>{WEEKDAYS[wd]}</Text>
              <Switch value={d.open} onValueChange={(v) => set(wd, { open: v })} disabled={!canEdit} trackColor={{ true: colors.yellow }} thumbColor={colors.white} />
              {d.open ? (
                <View style={styles.times}>
                  <TextField style={styles.time} value={d.opensAt} onChangeText={(v) => set(wd, { opensAt: v })} editable={canEdit} maxLength={5} placeholder="09:00" />
                  <Text style={font.small}>–</Text>
                  <TextField style={styles.time} value={d.closesAt} onChangeText={(v) => set(wd, { closesAt: v })} editable={canEdit} maxLength={5} placeholder="19:00" />
                </View>
              ) : (
                <Text style={[font.small, { marginLeft: 12 }]}>Closed</Text>
              )}
            </View>
          );
        })}
      </Card>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={[font.label, { marginBottom: 6 }]}>Slot length (min)</Text>
          <TextField style={styles.input} value={slot} onChangeText={setSlot} keyboardType="number-pad" editable={canEdit} maxLength={3} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[font.label, { marginBottom: 6 }]}>Cars at a time</Text>
          <TextField style={styles.input} value={capacity} onChangeText={setCapacity} keyboardType="number-pad" editable={canEdit} maxLength={2} />
        </View>
      </View>
      {canEdit ? (
        <Button title={busy ? 'Saving…' : 'Save opening hours'} disabled={busy} style={{ marginTop: 14 }} onPress={save} />
      ) : (
        <Text style={[font.small, { marginTop: 10 }]}>Only the owner or a manager can change opening hours.</Text>
      )}

      <SectionTitle>Days closed</SectionTitle>
      {loc.exceptions.length === 0 ? <Text style={font.small}>No days off planned.</Text> : null}
      {loc.exceptions.map((e) => (
        <View key={e.id || e.date} style={styles.offRow}>
          <Icon name="calendar-remove-outline" size={20} color={colors.red} />
          <Text style={[font.body, { flex: 1, marginLeft: 8 }]}>
            {dayLabel(e.date)}
            {e.note ? ` · ${e.note}` : ''}
          </Text>
          {canEdit ? (
            <Text style={styles.remove} onPress={() => removeDayOff(e.date)}>
              Remove
            </Text>
          ) : null}
        </View>
      ))}
      {canEdit ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <TextField style={[styles.input, { flex: 1 }]} value={offDate} onChangeText={setOffDate} placeholder="2027-01-01" maxLength={10} />
          <TextField style={[styles.input, { flex: 1.3 }]} value={offNote} onChangeText={setOffNote} placeholder="Note (optional)" maxLength={200} />
          <Button title="Add" onPress={addDayOff} style={{ paddingHorizontal: 18 }} />
        </View>
      ) : null}
    </>
  );
}

// ── Packages and prices ──
function Prices({ loc, canEdit }) {
  const { lang } = useApp();
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get(`/partner/locations/${loc.id}/offerings`)
      .then((list) => setRows(list.map((o) => ({ ...o, input: o.priceOverride != null ? String(o.priceOverride / 100) : '' }))))
      .catch((e) => notify('Couldn’t load prices', e.message));
  }, [loc.id]);

  if (!rows) return <ActivityIndicator color={colors.black} style={{ marginTop: 30 }} />;

  const set = (id, patch) => setRows((list) => list.map((r) => (r.packageId === id ? { ...r, ...patch } : r)));

  const save = async () => {
    const offerings = [];
    for (const r of rows) {
      let priceOverride = null;
      if (r.input.trim()) {
        const q = toQepik(r.input);
        if (!Number.isFinite(q)) return notify('Check the prices', `${tr(r.name, lang)}: enter a number.`);
        if (q < r.minPrice || q > r.maxPrice) return notify('Price outside AMAK’s limits', `${tr(r.name, lang)}: between ${money(r.minPrice)} and ${money(r.maxPrice)}.`);
        priceOverride = q === r.basePrice ? null : q;
      }
      offerings.push({ packageId: r.packageId, active: r.active, priceOverride });
    }
    setBusy(true);
    try {
      const list = await api.put(`/partner/locations/${loc.id}/offerings`, { offerings });
      setRows(list.map((o) => ({ ...o, input: o.priceOverride != null ? String(o.priceOverride / 100) : '' })));
      notify('Prices saved');
    } catch (e) {
      notify('Couldn’t save', e.message);
    } finally {
      setBusy(false);
    }
  };

  const groups = [...new Set(rows.map((r) => r.service))];
  return (
    <>
      <Text style={[font.small, { marginBottom: 10 }]}>
        Turn on the packages you offer. Leave the price empty to use AMAK’s price, or set your own within the allowed range.
      </Text>
      {groups.map((g) => (
        <View key={g}>
          <Text style={[font.label, { marginTop: 10, marginBottom: 6 }]}>{g}</Text>
          {rows
            .filter((r) => r.service === g)
            .map((r) => (
              <Card key={r.packageId} style={{ marginBottom: 8, padding: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={font.h3}>{tr(r.name, lang)}</Text>
                    <Text style={font.small}>
                      AMAK price {money(r.basePrice)} · allowed {money(r.minPrice)}–{money(r.maxPrice)}
                    </Text>
                  </View>
                  <Switch value={r.active} onValueChange={(v) => set(r.packageId, { active: v })} disabled={!canEdit} trackColor={{ true: colors.yellow }} thumbColor={colors.white} />
                </View>
                {r.active ? (
                  <View style={styles.priceRow}>
                    <Text style={font.small}>Your price</Text>
                    <TextField
                      style={[styles.input, { width: 110, marginLeft: 'auto', textAlign: 'right' }]}
                      value={r.input}
                      onChangeText={(v) => set(r.packageId, { input: v })}
                      placeholder={String(r.basePrice / 100)}
                      keyboardType="decimal-pad"
                      editable={canEdit}
                      maxLength={8}
                    />
                    <Text style={[font.h3, { marginLeft: 6 }]}>₼</Text>
                  </View>
                ) : null}
              </Card>
            ))}
        </View>
      ))}
      {canEdit ? (
        <Button title={busy ? 'Saving…' : 'Save prices'} disabled={busy} style={{ marginTop: 10 }} onPress={save} />
      ) : (
        <Text style={[font.small, { marginTop: 10 }]}>Only the owner can change prices.</Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.pill, padding: 4, marginVertical: 16, borderWidth: 1, borderColor: colors.line },
  segment: { flex: 1, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: colors.black },
  segmentText: { fontSize: 14, fontWeight: '600', color: colors.black },
  dayRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, minHeight: 52 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.line },
  times: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto' },
  time: { width: 70, height: 38, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, textAlign: 'center', fontSize: 15, color: colors.black, backgroundColor: colors.white },
  input: { backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, height: 46, fontSize: 15, color: colors.black },
  offRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  remove: { color: colors.red, fontWeight: '600' },
  priceRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
});
