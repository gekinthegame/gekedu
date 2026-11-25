// The picture set for the student's picture sign-in. The student's secret is an ordered sequence of
// PICTURE_COUNT of these. The set itself is not secret; the sequence is, and it only works on a
// device the parent has approved.
export const PICTURE_COUNT = 4;

export const PICTURES = Object.freeze([
  { id: 'sun', label: 'Sun', glyph: '☀️' },
  { id: 'moon', label: 'Moon', glyph: '🌙' },
  { id: 'star', label: 'Star', glyph: '⭐' },
  { id: 'tree', label: 'Tree', glyph: '🌳' },
  { id: 'flower', label: 'Flower', glyph: '🌻' },
  { id: 'apple', label: 'Apple', glyph: '🍎' },
  { id: 'fish', label: 'Fish', glyph: '🐟' },
  { id: 'cat', label: 'Cat', glyph: '🐱' },
  { id: 'dog', label: 'Dog', glyph: '🐶' },
  { id: 'boat', label: 'Boat', glyph: '⛵' },
  { id: 'rocket', label: 'Rocket', glyph: '🚀' },
  { id: 'kite', label: 'Kite', glyph: '🪁' },
]);

export const PICTURE_IDS = new Set(PICTURES.map((p) => p.id));
