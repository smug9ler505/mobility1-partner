import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Text } from '../Typography';
import { Card, Logo, confirmDialog } from '../components';
import { colors, font, radius } from '../theme';
import { useApp } from '../store';
import { PARTNER_TYPE_LABEL, STAFF_ROLE_LABEL, isManager } from '../format';

export default function MoreScreen({ nav }) {
  const { staff, partner, logout, language, setLanguage, live } = useApp();
  const manager = isManager(staff);
  const items = [
    ...(manager ? [{ icon: 'cash-multiple', label: 'Earnings', onPress: () => nav.push('Earnings') }] : []),
    ...(manager ? [{ icon: 'account-group-outline', label: 'Team', onPress: () => nav.push('Team') }] : []),
    { icon: 'email-lock-outline', label: 'Email sign-in', onPress: () => nav.push('EmailLogin') },
    { icon: 'headset', label: 'AMAK partner support', value: '*1111', onPress: () => Linking.openURL('tel:*1111') },
    { icon: 'information-outline', label: 'About', value: `Partner app v0.1${live ? '' : ' · demo'}` },
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
      <Text style={font.h1}>More</Text>

      <View style={styles.partner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>{PARTNER_TYPE_LABEL[partner?.type] || 'Partner'}</Text>
          <Text style={styles.brand}>{partner?.brandName}</Text>
          <Text style={font.small}>
            You: {STAFF_ROLE_LABEL[staff?.role]}
            {partner?.status === 'applied' ? ' · awaiting AMAK approval' : ''}
          </Text>
        </View>
        <Logo size={72} />
      </View>

      {partner?.locations?.map((l) => (
        <Text key={l.id} style={[font.small, { marginTop: 8 }]}>
          📍 {l.name} · {l.address}, {l.area}
        </Text>
      ))}

      <Card style={{ marginTop: 18, paddingVertical: 4 }}>
        {items.map((it, i) => (
          <Pressable key={it.label} onPress={it.onPress} disabled={!it.onPress} style={[styles.item, i < items.length - 1 && styles.border]}>
            <Icon name={it.icon} size={22} color={colors.black} />
            <Text style={[font.body, { flex: 1, marginLeft: 12 }]}>{it.label}</Text>
            {it.value ? <Text style={font.small}>{it.value}</Text> : null}
            {it.onPress ? <Icon name="chevron-right" size={20} color={colors.grayLight} /> : null}
          </Pressable>
        ))}
      </Card>

      <Text style={[font.label, { marginTop: 22, marginBottom: 8 }]}>Language</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {['AZ', 'EN', 'RU'].map((l) => (
          <Pressable key={l} onPress={() => setLanguage(l)} style={[styles.lang, language === l && styles.langOn]}>
            <Text style={[{ fontWeight: '700', color: colors.black }, language === l && { color: colors.yellow }]}>{l}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={styles.logout}
        onPress={() =>
          confirmDialog('Log out?', staff?.onDuty ? 'You’ll go off duty and stop receiving job offers.' : 'You can log in again with your phone number or email.', 'Log out', logout)
        }
      >
        <Icon name="logout" size={20} color={colors.red} />
        <Text style={{ color: colors.red, fontWeight: '700', marginLeft: 8 }}>Log out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  partner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cream, borderWidth: 1.5, borderColor: colors.yellow, borderRadius: radius.lg, padding: 18, marginTop: 16 },
  kicker: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: colors.gray, textTransform: 'uppercase' },
  brand: { fontSize: 24, fontWeight: '900', fontStyle: 'italic', color: colors.black, marginVertical: 2 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 6 },
  border: { borderBottomWidth: 1, borderBottomColor: colors.line },
  lang: { flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  langOn: { backgroundColor: colors.black, borderColor: colors.black },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 30, padding: 14 },
});
