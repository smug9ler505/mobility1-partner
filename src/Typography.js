// App fonts: Poppins for readable text, Josefin Sans for highlights (titles, big numbers,
// the "Mobility 1" wordmark). Screens keep writing fontWeight / fontStyle as usual; this
// <Text> picks the matching font file, because custom fonts on Android don't switch
// weight by themselves.
//   weight 800–900          → Josefin Sans Bold (highlight)
//   weight 700 / 600 / 500  → Poppins Bold / SemiBold / Medium
//   anything else           → Poppins Regular
// fontStyle: 'italic' picks the italic file of the same font.
import React, { createContext, forwardRef, useContext } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput } from 'react-native';
import {
  Poppins_400Regular,
  Poppins_400Regular_Italic,
  Poppins_500Medium,
  Poppins_500Medium_Italic,
  Poppins_600SemiBold,
  Poppins_600SemiBold_Italic,
  Poppins_700Bold,
  Poppins_700Bold_Italic,
} from '@expo-google-fonts/poppins';
import { JosefinSans_700Bold, JosefinSans_700Bold_Italic } from '@expo-google-fonts/josefin-sans';

// Passed to useFonts() in App.js.
export const FONT_FILES = {
  Poppins_400Regular,
  Poppins_400Regular_Italic,
  Poppins_500Medium,
  Poppins_500Medium_Italic,
  Poppins_600SemiBold,
  Poppins_600SemiBold_Italic,
  Poppins_700Bold,
  Poppins_700Bold_Italic,
  JosefinSans_700Bold,
  JosefinSans_700Bold_Italic,
};

const FAMILY = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  highlight: 'JosefinSans_700Bold',
};

/** The font for a style, or null when the style already names a font (e.g. icon fonts). */
export function fontFor(style) {
  const s = StyleSheet.flatten(style) || {};
  if (s.fontFamily) return null;
  const w = String(s.fontWeight ?? '400');
  const key =
    w === '800' || w === '900'
      ? 'highlight'
      : w === '700' || w === 'bold'
      ? 'bold'
      : w === '600'
      ? 'semibold'
      : w === '500'
      ? 'medium'
      : 'regular';
  const italic = s.fontStyle === 'italic';
  // The weight and slant are in the font file itself, so reset them to avoid faux bold/italic.
  return { fontFamily: italic ? `${FAMILY[key]}_Italic` : FAMILY[key], fontWeight: 'normal', fontStyle: 'normal' };
}

// Nested <Text> without its own weight or slant inherits the parent's font.
const InText = createContext(false);

export const Text = forwardRef(function Text({ style, ...props }, ref) {
  const nested = useContext(InText);
  const flat = StyleSheet.flatten(style) || {};
  const ownsFont = !nested || flat.fontWeight != null || flat.fontStyle != null;
  const f = ownsFont ? fontFor(flat) : null;
  return (
    <InText.Provider value>
      <RNText ref={ref} {...props} style={f ? [style, f] : style} />
    </InText.Provider>
  );
});

export const TextInput = forwardRef(function TextInput({ style, ...props }, ref) {
  const f = fontFor(style);
  return <RNTextInput ref={ref} {...props} style={f ? [style, f] : style} />;
});
