export type PaintId = 'carmin' | 'perla' | 'grafito'
export const PAINTS: { id: PaintId; name: string; note: string; swatch: string; room: string; ink: string }[] = [
  { id: 'carmin', name: 'Carmín', note: 'Laca translúcida sobre base metálica. Al sol, naranja; a la sombra, vino.', swatch: 'linear-gradient(120deg,#e0251f,#7a0a10)', room: '#8c1019', ink: '#fff3ee' },
  { id: 'perla', name: 'Perla', note: 'Blanco frío que vira a verde y malva según dónde te coloques.', swatch: 'linear-gradient(120deg,#e9e2f2,#a9c4bd 55%,#d3a9cc)', room: '#cbc7d5', ink: '#1c1826' },
  { id: 'grafito', name: 'Grafito', note: 'Satinado oscuro, casi sin brillo. Deja que hable la forma.', swatch: 'linear-gradient(120deg,#77726d,#201e1c)', room: '#4a4540', ink: '#f7f2ec' },
]
