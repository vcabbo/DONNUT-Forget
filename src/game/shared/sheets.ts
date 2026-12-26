/** Photos of crumpled-and-opened sheets: the paper's own light and shadow, and where the ink cracked off. */
export const SHEETS = [
  { sheet: require('../../../assets/game/paper/sheet0.webp'), wear: require('../../../assets/game/paper/wear0.webp') },
  { sheet: require('../../../assets/game/paper/sheet1.webp'), wear: require('../../../assets/game/paper/wear1.webp') },
  { sheet: require('../../../assets/game/paper/sheet2.webp'), wear: require('../../../assets/game/paper/wear2.webp') },
  { sheet: require('../../../assets/game/paper/sheet3.webp'), wear: require('../../../assets/game/paper/wear3.webp') },
];
/** The sheet pictures are a 640 × 832 page with this much air around it. */
export const SHEET_W = 640;
export const SHEET_H = 832;
export const SHEET_AIR = 24;

/** The same list always gets the same creases. */
export function sheetFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return SHEETS[h % SHEETS.length];
}
