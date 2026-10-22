// Palette and type from the Purple Squad MVP flow design (Figma).
export const colors = {
  primary: '#5925DC', primaryPressed: '#4A1DBA', primarySoft: '#EEE8FF',
  deep: '#431073', ink: '#1F1830',
  accent: '#F58220', accentSoft: '#FFF1E5',
  white: '#FFFFFF', background: '#FFFFFF', heading: '#1F1830', body: '#5F5B6B',
  muted: '#8E8A99', border: '#E9E8EE', tile: '#F2F3F5', tileWarm: '#F0F0EC',
  success: '#17B26A', successSoft: '#E9F9F0',
  danger: '#D92D20', dangerSoft: '#FEF3F2', warning: '#B54708', warningSoft: '#FFFAEB',
  overlay: 'rgba(0,0,0,0.5)',
} as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { small: 8, button: 10, card: 12, sheet: 24, pill: 999 } as const;
export const typography = {
  regular: 'Roboto_400Regular', medium: 'Roboto_500Medium', semibold: 'Roboto_500Medium',
  bold: 'Roboto_700Bold', extrabold: 'Roboto_700Bold',
} as const;
