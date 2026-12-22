/** Paper & ballpoint theme. Everything should feel like a real notepad on a desk. */

export const colors = {
  // desk
  bg: '#D8B98F', // wooden desk
  deskDark: '#B8936A',
  deskGrain: 'rgba(110,70,35,0.13)',
  // paper
  paper: '#FCF5A5', // legal pad yellow
  paperShade: '#EFE58C',
  paperWhite: '#FBFAF4',
  rule: '#A9CFD8', // blue-green rule lines
  margin: '#E79C9C', // red margin lines
  // ink
  ink: '#22348F', // blue ballpoint
  inkSoft: '#5665A8',
  hint: '#5F6DA6', // "write something…": lighter than ink, still easy to read
  pencil: '#5B5B5B',
  surface: '#FBFAF4',
  line: '#E6DDB0',
  // accents (donut)
  frosting: '#EE6FA4',
  frostingDark: '#C94C83',
  dough: '#F4CF8E',
  doughDark: '#D79E55',
  danger: '#D8423D', // red pen
  ok: '#3FAE7A',
};

export const fonts = {
  hand: 'Caveat_400Regular',
  handBold: 'Caveat_700Bold',
  print: 'PatrickHand_400Regular', // neat handwriting for UI text
};

/** Paper colours a list can be written on. */
export const listColors = ['#FCF5A5', '#FBFAF4', '#FFD8E6', '#D6EDF7', '#DFF3D6', '#FFE2C4'];
/** Their names, for screen readers (same order). */
export const listColorNames = ['yellow', 'white', 'pink', 'blue', 'green', 'orange'];

export const LINE = 36; // distance between rule lines on a page

export const radius = { sm: 6, md: 10, lg: 14 };

export const font = {
  title: { fontFamily: fonts.handBold, fontSize: 40, color: colors.ink },
  h2: { fontFamily: fonts.handBold, fontSize: 28, color: colors.ink },
  body: { fontFamily: fonts.print, fontSize: 19, color: colors.ink },
  small: { fontFamily: fonts.print, fontSize: 16, color: colors.inkSoft },
  item: { fontFamily: fonts.hand, fontSize: 30, color: colors.ink },
};
