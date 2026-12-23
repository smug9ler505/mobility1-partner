import React, { useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, View, Image } from 'react-native';
import { Text, TextInput } from './Typography';
import { STATUS_LABEL, STATUS_TONE, wazeUrl } from './format';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { colors, radius, shadow, font } from './theme';

// AMAK logo (rendered from assets/source/amak-logo.svg), used unchanged. Place it on
// colors.cream (or white): on the brand yellow its band blends in, and on black its gears do.
export const Logo = ({ size = 120 }) => (
  <Image source={require('../assets/logo.png')} style={{ width: size, height: size * (170.08 / 212.51) }} resizeMode="contain" />
);

export function Button({ title, onPress, variant = 'primary', icon, disabled, style }) {
  const v = variants[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: v.bg, borderColor: v.border },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={v.fg} style={{ marginRight: 8 }} /> : null}
      <Text style={[styles.btnText, { color: v.fg }]}>{title}</Text>
    </Pressable>
  );
}

const WAZE_BLUE = '#33CCFF';

const variants = {
  primary: { bg: colors.black, fg: colors.yellow, border: colors.black },
  yellow: { bg: colors.yellow, fg: colors.black, border: colors.yellow },
  outline: { bg: 'transparent', fg: colors.black, border: colors.line },
  danger: { bg: 'transparent', fg: colors.red, border: '#F3C9C4' },
  waze: { bg: WAZE_BLUE, fg: colors.black, border: WAZE_BLUE },
};

export function Header({ title, onBack, right }) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable onPress={onBack} style={styles.iconBtn} hitSlop={10}>
          <Icon name="chevron-left" size={26} color={colors.black} />
        </Pressable>
      ) : (
        <View style={{ width: 40 }} />
      )}
      <Text style={font.h3} numberOfLines={1}>
        {title}
      </Text>
      <View style={{ width: 40, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export const Card = ({ children, style, onPress }) =>
  onPress ? (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
    >
      {children}
    </Pressable>
  ) : (
    <View style={[styles.card, style]}>{children}</View>
  );

export const SectionTitle = ({ children, action, onAction }) => (
  <View style={styles.sectionRow}>
    <Text style={font.label}>{children}</Text>
    {action ? (
      <Pressable onPress={onAction} hitSlop={8}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.black }}>{action}</Text>
      </Pressable>
    ) : null}
  </View>
);

export const ServiceIcon = ({ name, size = 26, bg = colors.yellow, fg = colors.black, box = 52 }) => (
  <View style={{ width: box, height: box, borderRadius: box / 3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
    <Icon name={name} size={size} color={fg} />
  </View>
);

export const Radio = ({ selected }) => (
  <View style={[styles.radio, selected && { borderColor: colors.black }]}>
    {selected ? <View style={styles.radioDot} /> : null}
  </View>
);

export const Chip = ({ label, selected, onPress, icon, style }) => (
  <Pressable onPress={onPress} style={[styles.chip, selected && styles.chipOn, style]}>
    {icon ? <Icon name={icon} size={16} color={selected ? colors.yellow : colors.ink} style={{ marginRight: 6 }} /> : null}
    <Text style={[styles.chipText, selected && { color: colors.yellow }]}>{label}</Text>
  </Pressable>
);

const TONES = {
  warn: { bg: colors.yellowSoft, fg: colors.black },
  info: { bg: '#E3ECFA', fg: '#2456A6' },
  active: { bg: '#FFE7C2', fg: colors.orange },
  done: { bg: '#DDF3E6', fg: colors.green },
  off: { bg: '#F8DEDB', fg: colors.red },
};

// Booking status badge, using the server's status names.
export const StatusPill = ({ status }) => {
  const t = TONES[STATUS_TONE[status]] || TONES.info;
  return (
    <View style={{ backgroundColor: t.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' }}>
      <Text style={{ color: t.fg, fontSize: 12, fontWeight: '700' }}>{STATUS_LABEL[status] || status}</Text>
    </View>
  );
};

export const Row = ({ icon, label, value }) => (
  <View style={styles.row}>
    <Icon name={icon} size={18} color={colors.gray} />
    <Text style={[font.small, { flex: 1, marginLeft: 10 }]}>{label}</Text>
    <Text style={[font.body, { fontWeight: '600', flexShrink: 1, textAlign: 'right' }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  btn: {
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  btnText: { fontSize: 16, fontWeight: '800', letterSpacing: 0.2 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, ...shadow },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 12,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.black },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipOn: { backgroundColor: colors.black, borderColor: colors.black },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  inputFocus: { borderColor: colors.black },
  wazePill: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: WAZE_BLUE,
    paddingHorizontal: 10, height: 30, borderRadius: radius.pill,
  },
  wazePillText: { color: colors.black, fontWeight: '800', fontSize: 12 },
});

// Cross-platform confirm dialog (Alert.alert is a no-op on web)
export function confirmDialog(title, message, confirmText, onConfirm) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}

// Simple message box (errors, notices) that also works on web.
export function notify(title, message) {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

// "Navigate with Waze" button. compact = small pill for lists.
export function WazeButton({ location, compact, style }) {
  if (!location?.lat) return null;
  const open = () => Linking.openURL(wazeUrl(location.lat, location.lng));
  if (compact) {
    return (
      <Pressable onPress={open} hitSlop={8} style={[styles.wazePill, style]}>
        <Icon name="waze" size={16} color={colors.black} />
        <Text style={styles.wazePillText}>Waze</Text>
      </Pressable>
    );
  }
  return <Button title="Navigate with Waze" icon="waze" variant="waze" onPress={open} style={style} />;
}

// Text input used everywhere in the app.
// - On web: removes the browser focus outline (it was drawn outside the rounded box)
//   and lets the field shrink inside rows (minWidth 0) so it never overflows its container.
// - Shows our own focus state instead: a black border (override with focusStyle; pass {} for none).
const webInputReset = Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0, minWidth: 0 } : null;

export function TextField({ style, focusStyle, onFocus, onBlur, placeholderTextColor, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      {...props}
      placeholderTextColor={placeholderTextColor || colors.grayLight}
      style={[webInputReset, style, focused && (focusStyle || styles.inputFocus)]}
      onFocus={(e) => {
        setFocused(true);
        onFocus && onFocus(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur && onBlur(e);
      }}
    />
  );
}
