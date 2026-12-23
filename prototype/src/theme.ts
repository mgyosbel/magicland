// Throwaway visual prototype theme variants & in-memory state (no persistence)

export type VariantKey = 'A' | 'B' | 'C';
export type SceneKey = 'archipielago' | 'personajes' | 'isla' | 'reto';
export type ExpressionKey = 'curiosa' | 'pensando' | 'celebrando' | 'escuchando';

export interface ThemePalette {
  key: VariantKey;
  name: string;
  subtitle: string;
  ink: number;
  inkCss: string;
  skyTop: number;
  skyMid: number;
  skyBottom: number;
  starlightCurrent: number;
  firefly: number;
  fireflyCss: string;
  cream: number;
  creamCss: string;
  starBlue: number;
  starBlueCss: string;
  starRed: number;
  starRedCss: string;
  turquoise: number;
  sealedLilac: number;
  sealedLilacCss: string;
  gold: number;
  goldCss: string;
  panelBg: number;
  panelBorder: number;
  jungleLeaf: number;
  jungleLeafLight: number;
  terracotta: number;
  stone: number;
  stoneLight: number;
  water: number;
  outlineWidth: number;
  glowAlpha: number;
}

export const VARIANTS: Record<VariantKey, ThemePalette> = {
  A: {
    key: 'A',
    name: 'A · Noche Cálida (Base)',
    subtitle: 'Paleta nocturna azul-violeta con luces cálidas de luciérnaga',
    ink: 0x1b1638,
    inkCss: '#1B1638',
    skyTop: 0x161942,
    skyMid: 0x242159,
    skyBottom: 0x342b6e,
    starlightCurrent: 0x7c6ae6,
    firefly: 0xffd65a,
    fireflyCss: '#FFD65A',
    cream: 0xfff4cc,
    creamCss: '#FFF4CC',
    starBlue: 0x3bc9ff,
    starBlueCss: '#3BC9FF',
    starRed: 0xff5a79,
    starRedCss: '#FF5A79',
    turquoise: 0x2ed3b7,
    sealedLilac: 0x9d93c8,
    sealedLilacCss: '#9D93C8',
    gold: 0xf6b73c,
    goldCss: '#F6B73C',
    panelBg: 0x222554,
    panelBorder: 0xf6b73c,
    jungleLeaf: 0x2b8f68,
    jungleLeafLight: 0x4bc48a,
    terracotta: 0xd97d4a,
    stone: 0x7f82a8,
    stoneLight: 0xb6b2d4,
    water: 0x2a8fb8,
    outlineWidth: 3.5,
    glowAlpha: 0.35,
  },
  B: {
    key: 'B',
    name: 'B · Crepúsculo Vivo',
    subtitle: 'Más luminoso y saturado al estilo clásico de MathLand',
    ink: 0x211b47,
    inkCss: '#211B47',
    skyTop: 0x23337a,
    skyMid: 0x3b3e96,
    skyBottom: 0x5c4bb0,
    starlightCurrent: 0xa494ff,
    firefly: 0xffe066,
    fireflyCss: '#FFE066',
    cream: 0xfff8dc,
    creamCss: '#FFF8DC',
    starBlue: 0x3cd5ff,
    starBlueCss: '#3CD5FF',
    starRed: 0xff6685,
    starRedCss: '#FF6685',
    turquoise: 0x36e6c4,
    sealedLilac: 0xb8aee6,
    sealedLilacCss: '#B8AEE6',
    gold: 0xffc440,
    goldCss: '#FFC440',
    panelBg: 0x2e3373,
    panelBorder: 0xffe066,
    jungleLeaf: 0x33ad74,
    jungleLeafLight: 0x5ce099,
    terracotta: 0xeb8c54,
    stone: 0x989bc4,
    stoneLight: 0xd2cff0,
    water: 0x38add9,
    outlineWidth: 4,
    glowAlpha: 0.28,
  },
  C: {
    key: 'C',
    name: 'C · Noche Estelar Profunda',
    subtitle: 'Mayor contraste nocturno y destellos bioluminiscentes intensos',
    ink: 0x100c24,
    inkCss: '#100C24',
    skyTop: 0x0d102e,
    skyMid: 0x181645,
    skyBottom: 0x271e5c,
    starlightCurrent: 0x6f60f0,
    firefly: 0xffcf40,
    fireflyCss: '#FFCF40',
    cream: 0xfff1bf,
    creamCss: '#FFF1BF',
    starBlue: 0x2be0ff,
    starBlueCss: '#2BE0FF',
    starRed: 0xff4d73,
    starRedCss: '#FF4D73',
    turquoise: 0x20f0cc,
    sealedLilac: 0x8f82cc,
    sealedLilacCss: '#8F82CC',
    gold: 0xffb82e,
    goldCss: '#FFB82E',
    panelBg: 0x171940,
    panelBorder: 0x2be0ff,
    jungleLeaf: 0x1e755a,
    jungleLeafLight: 0x39b584,
    terracotta: 0xc96c3e,
    stone: 0x666a94,
    stoneLight: 0x9f9cc7,
    water: 0x1e74a3,
    outlineWidth: 3.5,
    glowAlpha: 0.48,
  },
};

export const VARIANT_ORDER: VariantKey[] = ['A', 'B', 'C'];

export const SKIN_TONES = [0xf7cfb4, 0xe8b08e, 0xc98b63, 0x99603f, 0xffdfca];
export const HAIR_COLORS = [0x6b3e26, 0x2a1d3d, 0xc97b2d, 0x9c324a, 0x3d2c2e];

export interface HatOption {
  id: 'clasico' | 'astronomico' | 'luciernagas';
  label: string;
  color: number;
  bandColor: number;
}

export const HAT_OPTIONS: HatOption[] = [
  { id: 'clasico', label: 'Sombrero del Club', color: 0x4a4388, bandColor: 0x7b568a },
  { id: 'astronomico', label: 'Gorro Astronómico', color: 0x234c8c, bandColor: 0xf6b73c },
  { id: 'luciernagas', label: 'Corona Luciérnaga', color: 0x2b6e68, bandColor: 0xffd65a },
];

export interface CapeOption {
  id: 'club' | 'estelar' | 'solsticio';
  label: string;
  outer: number;
  inner: number;
  trim: number;
}

export const CAPE_OPTIONS: CapeOption[] = [
  { id: 'club', label: 'Capa del Club', outer: 0x4b428a, inner: 0x2e6f82, trim: 0xf6b73c },
  { id: 'estelar', label: 'Capa Estelar Azul', outer: 0x25569c, inner: 0x193769, trim: 0x3bc9ff },
  { id: 'solsticio', label: 'Capa del Solsticio', outer: 0x8f335c, inner: 0x572047, trim: 0xffd65a },
];

export interface WandOption {
  id: 'estrella' | 'runica' | 'hielo';
  label: string;
  wood: number;
  gem: number;
}

export const WAND_OPTIONS: WandOption[] = [
  { id: 'estrella', label: 'Varita Estelar', wood: 0x9c6639, gem: 0xffd65a },
  { id: 'runica', label: 'Varita Rúnica (Jefe)', wood: 0x7a5743, gem: 0x3bc9ff },
  { id: 'hielo', label: 'Varita de Cristal', wood: 0x5c729c, gem: 0x2ed3b7 },
];

export interface ProtoState {
  variant: VariantKey;
  scene: SceneKey;
  skinIndex: number;
  hairColorIndex: number;
  hatIndex: number;
  capeIndex: number;
  wandIndex: number;
  expression: ExpressionKey;
  bikeWings: boolean;
  bikeTrailBlue: boolean;
  showFutureGrimorios: boolean;
  starsBlue: number;
  starsRed: number;
  activeRetoMode: 'suma' | 'oido';
  statusNote: string;
}

export const protoState: ProtoState = {
  variant: 'A',
  scene: 'archipielago',
  skinIndex: 0,
  hairColorIndex: 0,
  hatIndex: 0,
  capeIndex: 0,
  wandIndex: 0,
  expression: 'curiosa',
  bikeWings: true,
  bikeTrailBlue: false,
  showFutureGrimorios: false,
  starsBlue: 12,
  starsRed: 8,
  activeRetoMode: 'suma',
  statusNote: 'Toca una Isla para volar en la Bicicleta Voladora',
};

export function getTheme(): ThemePalette {
  return VARIANTS[protoState.variant];
}

type StateListener = () => void;
const listeners = new Set<StateListener>();

export function onProtoStateChange(fn: StateListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notifyProtoState(note?: string): void {
  if (note !== undefined) {
    protoState.statusNote = note;
  }
  for (const fn of listeners) fn();
}
