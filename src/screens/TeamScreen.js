import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Text } from '../Typography';
import { Button, Card, Chip, Header, SectionTitle, TextField, confirmDialog, notify } from '../components';
import { colors, font, radius } from '../theme';
import { api } from '../api/client';
import { useApp } from '../store';
import { STAFF_ROLE_LABEL, isOnDemand, prettyPhone, toE164 } from '../format';

// Owner: add staff by phone number and remove them. Managers can see the team.
export default function TeamScreen({ nav }) {
  const { staff, partner } = useApp();
  const isOwner = staff?.role === 'owner';
  const [team, setTeam] = useState(null);
  const [error, setError] = useState(null);
  const roles = isOnDemand(partner) ? ['driver', 'manager'] : ['technician', 'manager'];
  const [form, setForm] = useState({ phone: '', name: '', role: roles[0] });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setTeam(await api.get('/partner/team'));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const invite = async () => {
    setBusy(true);
    try {
      await api.post('/partner/team', {
        phone: toE164(form.phone),
        role: form.role,
        ...(form.name.trim() ? { name: form.name.trim() } : null),
        ...(partner?.locations?.[0] ? { locationId: partner.locations[0].id } : null),
      });
      setForm({ phone: '', name: '', role: roles[0] });
      notify('Added to your team', 'They can now sign in to the partner app with this number.');
      load();
    } catch (e) {
      notify('Couldn’t add', e.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = (m) =>
    confirmDialog('Remove from team?', `${m.user?.name || prettyPhone(m.user?.phone)} won’t be able to use the partner app any more.`, 'Remove', async () => {
      try {
        await api.del(`/partner/team/${m.id}`);
        load();
      } catch (e) {
        notify('Couldn’t remove', e.message);
      }
    });

  return (
    <View style={{ flex: 1 }}>
      <Header title="Team" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        {error ? (
          <Text style={font.body}>{error}</Text>
        ) : !team ? (
          <ActivityIndicator color={colors.black} />
        ) : (
          <Card>
            {team.map((m, i) => (
              <View key={m.id} style={[styles.row, i < team.length - 1 && styles.border]}>
                <View style={styles.avatar}>
                  <Text style={{ fontWeight: '800', color: colors.black }}>{(m.user?.name || '?').slice(0, 1)}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={font.h3}>
                    {m.user?.name || 'No name yet'}
                    {m.id === staff?.id ? ' (you)' : ''}
                  </Text>
                  <Text style={font.small}>
                    {STAFF_ROLE_LABEL[m.role]} · {prettyPhone(m.user?.phone)}
                    {m.onDuty ? ' · on duty' : ''}
                  </Text>
                </View>
                {isOwner && m.id !== staff?.id ? (
                  <Icon name="account-remove-outline" size={22} color={colors.red} onPress={() => remove(m)} />
                ) : null}
              </View>
            ))}
          </Card>
        )}

        {isOwner ? (
          <>
            <SectionTitle>Add a team member</SectionTitle>
            <View style={styles.phoneRow}>
              <Text style={styles.prefix}>🇦🇿 +994</Text>
              <TextField style={styles.phoneInput} focusStyle={{}} value={form.phone} onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))} placeholder="50 123 45 67" keyboardType="phone-pad" maxLength={12} />
            </View>
            <TextField style={[styles.input, { marginTop: 10 }]} value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} placeholder="Name (optional)" autoCapitalize="words" maxLength={80} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              {roles.map((r) => (
                <Chip key={r} label={STAFF_ROLE_LABEL[r]} selected={form.role === r} onPress={() => setForm((f) => ({ ...f, role: r }))} />
              ))}
            </View>
            <Text style={[font.small, { marginTop: 8 }]}>Managers can confirm and assign jobs and change opening hours. Only you can change prices and the team.</Text>
            <Button title={busy ? 'Adding…' : 'Add to team'} icon="account-plus-outline" disabled={busy || form.phone.replace(/\D/g, '').length < 9} style={{ marginTop: 12 }} onPress={invite} />
          </>
        ) : (
          <Text style={[font.small, { marginTop: 12 }]}>Only the owner can add or remove team members.</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  border: { borderBottomWidth: 1, borderBottomColor: colors.line },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  phoneRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, height: 50 },
  prefix: { fontSize: 16, fontWeight: '600', color: colors.black, marginRight: 10 },
  phoneInput: { flex: 1, fontSize: 16, color: colors.black, height: 48 },
  input: { backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, height: 50, fontSize: 16, color: colors.black },
});
