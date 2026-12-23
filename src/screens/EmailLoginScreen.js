import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Text } from '../Typography';
import { Button, Card, Header, TextField, notify } from '../components';
import { colors, font, radius } from '../theme';
import { useApp } from '../store';

const MIN_PASSWORD = 8;
const looksLikeEmail = (e) => /^\S+@\S+\.\S+$/.test(e.trim());

// More → Email sign-in: lets the signed-in person sign in with email and password as well as by phone.
export default function EmailLoginScreen({ nav }) {
  const { getEmailLogin, setEmailLogin, sendOwnPhoneCode } = useApp();
  const [state, setState] = useState(null); // { loginEmail, hasPassword }
  const [error, setError] = useState(null);
  const [email, setEmail] = useState('');
  const [current, setCurrent] = useState('');
  const [forgot, setForgot] = useState(false); // confirming with a WhatsApp code instead of the current password
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getEmailLogin()
      .then((s) => {
        setState(s);
        setEmail(s.loginEmail || '');
      })
      .catch((e) => setError(e.message));
  }, [getEmailLogin]);

  const problem = !looksLikeEmail(email)
    ? 'Enter your email address'
    : state?.hasPassword && !forgot && !current
      ? 'Enter your current password'
      : state?.hasPassword && forgot && code.length < 4
        ? 'Enter the code we sent on WhatsApp'
      : password.length < MIN_PASSWORD
        ? `The new password needs at least ${MIN_PASSWORD} characters`
        : password !== repeat
          ? 'The two new passwords don’t match'
          : null;

  const save = async () => {
    if (problem) return notify('Check the form', problem);
    setBusy(true);
    try {
      const proof = !state?.hasPassword ? {} : forgot ? { phoneCode: code } : { currentPassword: current };
      const res = await setEmailLogin(email, password, proof);
      setState((s) => ({ ...s, loginEmail: res.loginEmail, hasPassword: true }));
      setCurrent('');
      setCode('');
      setForgot(false);
      setPassword('');
      setRepeat('');
      notify('Saved', `You can now sign in with ${res.loginEmail} and your password, or with your phone.`);
    } catch (e) {
      notify('Couldn’t save', e.message);
    } finally {
      setBusy(false);
    }
  };

  const startForgot = async () => {
    setBusy(true);
    try {
      await sendOwnPhoneCode(state.phone);
      setForgot(true);
      setCode('');
      notify('Code sent', 'We sent a code on WhatsApp to your phone. Enter it instead of your current password.');
    } catch (e) {
      notify('Couldn’t send the code', e.message);
    } finally {
      setBusy(false);
    }
  };

  const field = (label, props) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextField style={styles.input} autoCapitalize="none" autoCorrect={false} {...props} />
    </>
  );

  return (
    <View style={{ flex: 1 }}>
      <Header title="Email sign-in" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        {error ? (
          <Text style={[font.body, { color: colors.red }]}>{error}</Text>
        ) : !state ? (
          <ActivityIndicator color={colors.black} style={{ marginTop: 40 }} />
        ) : (
          <>
            <Card style={styles.status}>
              <Icon name={state.hasPassword ? 'check-circle' : 'email-outline'} size={24} color={state.hasPassword ? colors.green : colors.black} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={font.h3}>{state.hasPassword ? 'Email sign-in is on' : 'Not set up yet'}</Text>
                <Text style={font.small}>
                  {state.hasPassword
                    ? `Sign in with ${state.loginEmail} and your password, or with your phone.`
                    : 'Add an email and password to sign in without a WhatsApp code.'}
                </Text>
              </View>
            </Card>

            <Text style={[font.label, { marginTop: 22, marginBottom: 4 }]}>{state.hasPassword ? 'Change email or password' : 'Set up'}</Text>
            {field('Email', { value: email, onChangeText: setEmail, placeholder: 'you@company.az', keyboardType: 'email-address', autoComplete: 'email', textContentType: 'username' })}
            {state.hasPassword && !forgot && field('Current password', { value: current, onChangeText: setCurrent, secureTextEntry: true, autoComplete: 'current-password', textContentType: 'password' })}
            {state.hasPassword && !forgot && (
              <Text style={styles.link} onPress={busy ? undefined : startForgot}>
                Forgot it? Confirm with a WhatsApp code instead
              </Text>
            )}
            {state.hasPassword && forgot && field('Code from WhatsApp', { value: code, onChangeText: setCode, keyboardType: 'number-pad', maxLength: 6, placeholder: '• • • •', autoComplete: 'one-time-code', textContentType: 'oneTimeCode' })}
            {field(state.hasPassword ? 'New password' : 'Password', {
              value: password,
              onChangeText: setPassword,
              secureTextEntry: true,
              placeholder: `At least ${MIN_PASSWORD} characters`,
              autoComplete: 'new-password',
              textContentType: 'newPassword',
            })}
            {field('Repeat password', { value: repeat, onChangeText: setRepeat, secureTextEntry: true, autoComplete: 'new-password', textContentType: 'newPassword', onSubmitEditing: save })}

            <Button title={busy ? 'Saving…' : state.hasPassword ? 'Save changes' : 'Turn on email sign-in'} icon="lock-outline" onPress={save} disabled={busy} style={{ marginTop: 20 }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center' },
  link: { fontSize: 13, fontWeight: '600', color: colors.black, textDecorationLine: 'underline', marginTop: 8 },
  label: { fontSize: 13, fontWeight: '600', color: colors.black, marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line,
    paddingHorizontal: 14, height: 50, fontSize: 16, color: colors.black,
  },
});
