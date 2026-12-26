/** The throw styles to choose from in Settings (no drawing code here, so Settings opens fast). */
export type ThrowStyle = 'mix' | 'room' | 'sling';

export const THROW_STYLES: { id: ThrowStyle; label: string; hint: string }[] = [
  { id: 'mix', label: 'Mix them up', hint: 'room and slingshot take turns' },
  { id: 'room', label: '🏠 3D room', hint: 'throw into a room, 3 aiming dots' },
  { id: 'sling', label: '🎯 Slingshot', hint: 'side view: springs, bumpers, portals…' },
];
