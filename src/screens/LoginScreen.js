import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../Typography';
import { Button, Logo, TextField, notify } from '../components';
import { colors, radius } from '../theme';
import { useApp } from '../store';

// Seeded test partners (backend prisma/seed.ts). In development the backend accepts code 1234 for
// these numbers without sending WhatsApp, and password 12345678 for their emails. Shown only in
// development builds.
const TEST_CODE = '1234';
const TEST_PASSWORD = '12345678';
const TEST_PARTNERS = [
  ['LubeExpress', '50 111 01 01', 'lubeexpress@partner.test'],
  ['Usta Garage', '50 111 01 02', 'ustagarage@partner.test'],
  ['Shine Car Spa', '50 111 01 03', 'shine@partner.test'],
  ['Baku Tow', '50 111 01 04', 'bakutow@partner.test'],
  ['SafeRide', '50 111 01 05', 'saferide@partner.test'],
];
const digits = (p) => p.replace(/\D/g, '');
const isTestPhone = (p) => TEST_PARTNERS.some(([, n]) => digits(n) === digits(p));
const looksLikeEmail = (e) => /^\S+@\S+\.\S+$/.test(e.trim());

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { live, requestCode, verifyCode, loginWithEmail, setDemoKind } = useApp();
  const [method, setMethod] = useState('phone'); // phone | email
  const [step, setStep] = useState('phone'); // phone | code (phone sign-in)
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
  const signInWithEmail = () => run(() => loginWithEmail(email, password));
  const demo = (kind) =>
    run(async () => {
      setDemoKind(kind);
      await verifyCode('501234567', '0000');
    });
  const pickTest = ([, number, mail]) => {
    if (method === 'phone') setPhone(number);
    else {
      setEmail(mail);
      setPassword(TEST_PASSWORD);
    }
  };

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
      ) : method === 'phone' && step === 'code' ? (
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
      ) : (
        <View>
          <View style={styles.switch}>
            {[
              ['phone', 'Phone', 'cellphone'],
              ['email', 'Email', 'email-outline'],
            ].map(([key, label, icon]) => (
              <Pressable key={key} onPress={() => setMethod(key)} style={[styles.switchItem, method === key && styles.switchOn]} accessibilityRole="tab" accessibilityState={{ selected: method === key }}>
                <Icon name={icon} size={18} color={method === key ? colors.yellow : colors.black} />
                <Text style={[styles.switchText, method === key && { color: colors.yellow }]}>{label}</Text>
              </Pressable>
            ))}
          </View>

          {method === 'phone' ? (
            <>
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
            </>
          ) : (
            <>
              <Text style={styles.label}>Sign in with your email and password</Text>
              <View style={styles.inputRow}>
                <TextField
                  style={styles.input}
                  focusStyle={{}}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@company.az"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="username"
                  autoFocus
                />
              </View>
              <View style={styles.inputRow}>
                <TextField
                  style={styles.input}
                  focusStyle={{}}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="password"
                  textContentType="password"
                  onSubmitEditing={signInWithEmail}
                />
              </View>
              <Button title={busy ? 'Signing in…' : 'Sign in'} icon="login" onPress={signInWithEmail} disabled={busy || !looksLikeEmail(email) || !password} />
              <Text style={styles.help}>No password yet? Sign in with your phone, then set one up under More → Email sign-in.</Text>
            </>
          )}

          {__DEV__ && (
            <View style={styles.testBox}>
              <Text style={styles.testTitle}>Test partners · {method === 'phone' ? `code ${TEST_CODE}` : `password ${TEST_PASSWORD}`}</Text>
              <View style={styles.testRow}>
                {TEST_PARTNERS.map((t) => (
                  <Text key={t[1]} style={styles.testChip} onPress={() => pickTest(t)}>
                    {t[0]}
                  </Text>
                ))}
              </View>
            </View>
          )}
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
  switch: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, padding: 4, marginBottom: 16 },
  switchItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 40, borderRadius: radius.md - 4 },
  switchOn: { backgroundColor: colors.black },
  switchText: { fontSize: 15, fontWeight: '700', color: colors.black },
  help: { fontSize: 12, color: colors.ink, textAlign: 'center', marginTop: 12, lineHeight: 18 },
  link: { marginTop: 14, textAlign: 'center', fontWeight: '600', textDecorationLine: 'underline', color: colors.black },
});
