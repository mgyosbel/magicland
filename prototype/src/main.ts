import Phaser from 'phaser';
import { ArchipelagoScene } from './scenes/ArchipelagoScene';
import { CharactersScene } from './scenes/CharactersScene';
import { IslandScene } from './scenes/IslandScene';
import { RetoScene } from './scenes/RetoScene';
import {
  getTheme,
  notifyProtoState,
  onProtoStateChange,
  protoState,
  SceneKey,
  VARIANT_ORDER,
  VariantKey,
  VARIANTS,
} from './theme';

// Throwaway visual prototype entry point:
// Switch scenes (?scene=archipielago|personajes|isla|reto) and aesthetic palette variants (?variant=A|B|C)

const SCENES: { key: SceneKey; label: string }[] = [
  { key: 'archipielago', label: '1 · Archipiélago' },
  { key: 'personajes', label: '2 · Personajes' },
  { key: 'isla', label: '3 · Isla Dinosaurios' },
  { key: 'reto', label: '4 · Escena Reto' },
];

// Read initial URL search params
const params = new URLSearchParams(window.location.search);
const initialScene = params.get('scene') as SceneKey | null;
const initialVariant = params.get('variant')?.toUpperCase() as VariantKey | null;

if (initialScene && SCENES.some((s) => s.key === initialScene)) {
  protoState.scene = initialScene;
}
if (initialVariant && initialVariant in VARIANTS) {
  protoState.variant = initialVariant;
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-root',
  width: 1280,
  height: 720,
  backgroundColor: '#161942',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [ArchipelagoScene, CharactersScene, IslandScene, RetoScene],
});

function syncUrl(): void {
  const url = new URL(window.location.href);
  url.searchParams.set('scene', protoState.scene);
  url.searchParams.set('variant', protoState.variant);
  window.history.replaceState({}, '', url.toString());
}

function goToScene(key: SceneKey): void {
  protoState.scene = key;
  syncUrl();
  for (const s of SCENES) {
    if (s.key !== key && game.scene.isActive(s.key)) {
      game.scene.stop(s.key);
    }
  }
  if (game.scene.isActive(key)) {
    game.scene.getScene(key)?.scene.restart();
  } else {
    game.scene.start(key);
  }
  notifyProtoState();
}

function cycleVariant(delta: number): void {
  const idx = VARIANT_ORDER.indexOf(protoState.variant);
  const next = VARIANT_ORDER[(idx + delta + VARIANT_ORDER.length) % VARIANT_ORDER.length];
  protoState.variant = next;
  syncUrl();
  const activeScene = game.scene.getScene(protoState.scene);
  if (activeScene && game.scene.isActive(protoState.scene)) {
    activeScene.scene.restart();
  } else {
    game.scene.start(protoState.scene);
  }
  notifyProtoState(`Variante estética: ${VARIANTS[next].name}`);
}

// Build floating bottom prototype switcher bar
const sceneButtonsEl = document.getElementById('scene-buttons')!;
const variantLabelEl = document.getElementById('variant-label')!;
const statePillEl = document.getElementById('proto-state-pill')!;

const btnMap = new Map<SceneKey, HTMLButtonElement>();
for (const s of SCENES) {
  const btn = document.createElement('button');
  btn.className = 'proto-btn';
  btn.textContent = s.label;
  btn.addEventListener('click', () => goToScene(s.key));
  sceneButtonsEl.appendChild(btn);
  btnMap.set(s.key, btn);
}

document.getElementById('variant-prev')!.addEventListener('click', () => cycleVariant(-1));
document.getElementById('variant-next')!.addEventListener('click', () => cycleVariant(1));

window.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable) {
    return;
  }
  if (e.key === 'ArrowLeft') cycleVariant(-1);
  if (e.key === 'ArrowRight') cycleVariant(1);
});

function renderBarState(): void {
  const theme = getTheme();
  variantLabelEl.textContent = theme.name;
  for (const [k, btn] of btnMap) {
    btn.classList.toggle('active', k === protoState.scene);
  }
  statePillEl.textContent = `Variante ${protoState.variant} · ${protoState.statusNote}`;
  syncUrl();
}

onProtoStateChange(renderBarState);

// Boot into requested initial scene once Phaser is ready
game.events.once('ready', () => {
  if (protoState.scene !== 'archipielago') {
    goToScene(protoState.scene);
  } else {
    renderBarState();
  }
});
