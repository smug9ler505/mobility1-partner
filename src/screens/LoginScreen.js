import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../Typography';
import { Button, Logo, TextField, notify } from '../components';
import { colors, radius } from '../theme';
import { useApp } from '../store';

// Seeded test partners (backend prisma/seed.ts). In development the backend accepts code 1234 for
// these numbers without sending WhatsApp. Shown only in development builds.
const TEST_CODE = '1234';
const TEST_PARTNERS = [
  ['LubeExpress', '50 111 01 01'],
  ['Usta Garage', '50 111 01 02'],
  ['Shine Car Spa', '50 111 01 03'],
  ['Baku Tow', '50 111 01 04'],
  ['SafeRide', '50 111 01 05'],
];
const digits = (p) => p.replace(/\D/g, '');
const isTestPhone = (p) => TEST_PARTNERS.some(([, n]) => digits(n) === digits(p));

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { live, requestCode, verifyCode, setDemoKind } = useApp();
  const [step, setStep] = useState('phone'); // phone | code
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      notify(e.notPartner ? 'Not a partner account' : 'Sorry', e.message);
    } finally {
      setBusy(false);
    }
  };
  const sendCode = () =>
    run(async () => {
      await requestCode(phone);
      setCode('');
      setStep('code');
    });
  const verify = () => run(() => verifyCode(phone, code));
  const demo = (kind) =>
    run(async () => {
      setDemoKind(kind);
      await verifyCode('501234567', '0000');
    });

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.hero}>
        <Logo size={200} />
        <Text style={styles.title}>Mobility 1</Text>
        <Text style={styles.kicker}>PARTNER</Text>
        <Text style={styles.sub}>Receive and run jobs from AMAK customers: bookings for your shop, or live tow and driver requests.</Text>
      </View>

      {!live ? (
        <View>
          <Text style={styles.label}>Demo mode: sample data, nothing is saved.</Text>
          <Button title="Try as a service shop" icon="store-outline" onPress={() => demo('shop')} disabled={busy} />
          <Button title="Try as a tow company" icon="tow-truck" variant="yellow" style={{ marginTop: 10 }} onPress={() => demo('tow')} disabled={busy} />
        </View>
      ) : step === 'phone' ? (
        <View>
          <Text style={styles.label}>Sign in with the phone number your owner or AMAK registered</Text>
          <View style={styles.inputRow}>
            <Text style={styles.prefix}>🇦🇿 +994</Text>
            <TextField
              style={styles.input}
              focusStyle={{}}
              value={phone}
              onChangeText={setPhone}
              placeholder="50 123 45 67"
              keyboardType="phone-pad"
              maxLength={12}
              autoFocus
            />
          </View>
          <Button title={busy ? 'Sending…' : 'Send code on WhatsApp'} icon="whatsapp" onPress={sendCode} disabled={busy || phone.replace(/\D/g, '').length < 9} />
          {__DEV__ && (
            <View style={styles.testBox}>
              <Text style={styles.testTitle}>Test partners · code {TEST_CODE}</Text>
              <View style={styles.testRow}>
                {TEST_PARTNERS.map(([name, number]) => (
                  <Text key={number} style={styles.testChip} onPress={() => setPhone(number)}>
                    {name}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </View>
      ) : (
        <View>
          <Text style={styles.label}>Enter the 4-digit code we sent on WhatsApp to +994 {phone}</Text>
          <View style={styles.inputRow}>
            <TextField
              style={[styles.input, styles.code]}
              focusStyle={{}}
              value={code}
              onChangeText={setCode}
              placeholder="• • • •"
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
            />
          </View>
          {__DEV__ && isTestPhone(phone) && (
            <Text style={[styles.link, { marginTop: 0, marginBottom: 12 }]} onPress={() => setCode(TEST_CODE)}>
              Test partner: fill in code {TEST_CODE}
            </Text>
          )}
          <Button title={busy ? 'Checking…' : 'Sign in'} onPress={verify} disabled={busy || code.length < 4} />
          <Text style={styles.link} onPress={busy ? undefined : () => setStep('phone')}>
            Change number or send again
          </Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream, paddingHorizontal: 24, justifyContent: 'space-between' },
  hero: { alignItems: 'center' },
  testBox: { marginTop: 16, alignItems: 'center' },
  testTitle: { fontSize: 12, fontWeight: '600', color: colors.ink, marginBottom: 8 },
  testRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  testChip: { fontSize: 12, fontWeight: '600', color: colors.black, textDecorationLine: 'underline', paddingHorizontal: 6, paddingVertical: 4 },
  title: { fontSize: 40, fontWeight: '900', fontStyle: 'italic', color: colors.black, marginTop: 16, letterSpacing: -1 },
  kicker: { fontSize: 14, fontWeight: '700', letterSpacing: 6, color: colors.black, marginTop: 2 },
  sub: { fontSize: 15, color: colors.ink, textAlign: 'center', marginTop: 12, lineHeight: 22, maxWidth: 320 },
  label: { fontSize: 14, fontWeight: '600', color: colors.black, marginBottom: 10, textAlign: 'center' },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.md,
    borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: 16, height: 56, marginBottom: 14,
  },
  prefix: { fontSize: 17, fontWeight: '700', marginRight: 10, color: colors.black },
  input: { flex: 1, fontSize: 18, color: colors.black, height: 52 },
  code: { textAlign: 'center', letterSpacing: 10, fontSize: 24 },
  link: { marginTop: 14, textAlign: 'center', fontWeight: '600', textDecorationLine: 'underline', color: colors.black },
});
