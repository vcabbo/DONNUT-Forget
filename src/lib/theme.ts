export const colors = {
  bg: '#FFF6EC',
  surface: '#FFFFFF',
  ink: '#4A2C2A',
  inkSoft: '#8A6B66',
  line: '#F0DCCB',
  frosting: '#FF6FA8',
  frostingDark: '#E2508C',
  dough: '#F5C27A',
  doughDark: '#D99A4E',
  danger: '#E0524D',
  ok: '#3FAE7A',
};

/** Pastel "frosting" flavours a list card can have. */
export const listColors = ['#FFD3E4', '#FFE6B8', '#CDEFE0', '#D6E4FF', '#EBDDFF', '#FFD9C7'];

export const radius = { sm: 10, md: 16, lg: 24 };

export const font = {
  title: { fontSize: 28, fontWeight: '900' as const, color: colors.ink, letterSpacing: 0.5 },
  h2: { fontSize: 18, fontWeight: '800' as const, color: colors.ink },
  body: { fontSize: 16, color: colors.ink },
  small: { fontSize: 13, color: colors.inkSoft },
};
