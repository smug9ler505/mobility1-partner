// AMAK brand palette — from the logo (assets/source/amak-logo.svg)
export const colors = {
  yellow: '#FCCD07', // AMAK yellow (main colour)
  yellowSoft: '#FEEB9C',
  yellowTint: '#FFF9E1',
  cream: '#FFF9E1', // background wherever the logo sits: its yellow band and black gears both stand out
  black: '#0B0B0B',
  ink: '#1A1A1A',
  gray: '#6B6B6B',
  grayLight: '#A3A3A3',
  line: '#E8E8E4',
  bg: '#F1F2F2', // app background, rgb(241, 242, 242)
  white: '#FFFFFF',
  green: '#1E9E5A',
  red: '#D93A2B',
  orange: '#F08A00',
};

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 };

export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};

export const font = {
  h1: { fontSize: 28, fontWeight: '800', color: colors.black, letterSpacing: -0.5 },
  h2: { fontSize: 22, fontWeight: '800', color: colors.black, letterSpacing: -0.3 },
  h3: { fontSize: 17, fontWeight: '700', color: colors.black },
  body: { fontSize: 15, color: colors.ink },
  small: { fontSize: 13, color: colors.gray },
  label: { fontSize: 12, fontWeight: '700', color: colors.gray, letterSpacing: 0.8, textTransform: 'uppercase' },
};
