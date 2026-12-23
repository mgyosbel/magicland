import Phaser from 'phaser';
import { BicicletaRig } from '../art/characters';
import {
  createMagicButton,
  drawFivePointStar,
  drawNocturnalBackdrop,
  ensureSharedTextures,
} from '../art/textures';
import { getTheme, notifyProtoState, protoState, SceneKey } from '../theme';

interface IslandSpot {
  id: string;
  name: string;
  subject: string;
  x: number;
  y: number;
  starType: 'blue' | 'red' | 'none';
  playable: boolean;
}

const ISLANDS: IslandSpot[] = [
  {
    id: 'dinosaurios',
    name: 'Isla de los Dinosaurios Numéricos',
    subject: 'Matemáticas · Rebanada Vertical',
    x: 270,
    y: 505,
    starType: 'blue',
    playable: true,
  },
  {
    id: 'luciernagas',
    name: 'El Bosque de las Luciérnagas',
    subject: 'Lengua · Palabras y Tiempo',
    x: 280,
    y: 215,
    starType: 'red',
    playable: false,
  },
  {
    id: 'observatorio',
    name: 'Observatorio del Sol y el Hielo',
    subject: 'Ciencias · Materia y 365 Días',
    x: 1005,
    y: 205,
    starType: 'red',
    playable: false,
  },
  {
    id: 'portal',
    name: 'La Torre del Portal Inglés',
    subject: 'Inglés · Amuleto Traductor',
    x: 1005,
    y: 505,
    starType: 'none',
    playable: false,
  },
];

export class ArchipelagoScene extends Phaser.Scene {
  private bike!: BicicletaRig;
  private bikeEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private currentIslandIndex = 0;
  private infoCard!: Phaser.GameObjects.Container;
  private futureCloudGroup!: Phaser.GameObjects.Container;
  private isFlying = false;

  constructor() {
    super('archipielago');
  }

  create(): void {
    this.isFlying = false;
    ensureSharedTextures(this);
    const theme = getTheme();
    drawNocturnalBackdrop(this, theme, 1280, 720, true);

    // 1. Swirling golden/lavender starlight currents holding the Archipelago aloft
    this.drawStarlightCurrents();

    // 2. Dotted curved flight paths between Islands
    this.drawFlightRoutes();

    // 3. Central anchor: El Gran Reloj del Sol
    this.drawGranRelojDelSol(640, 360);

    // 4. Outer cloud-veiled future Grimorios (toggleable)
    this.futureCloudGroup = this.add.container(0, 0);
    this.buildFutureGrimorios();

    // 5. Four Base Game Islands
    this.drawDinosauriosIsland(ISLANDS[0]);
    this.drawLuciernagasIsland(ISLANDS[1]);
    this.drawObservatorioIsland(ISLANDS[2]);
    this.drawPortalInglesIsland(ISLANDS[3]);

    // 6. Flying Bicicleta Voladora with live firefly trail
    const startSpot = ISLANDS[this.currentIslandIndex];
    this.bike = new BicicletaRig(this, startSpot.x + 88, startSpot.y - 54, theme, 0.52);
    this.bike.setDepth(40);
    this.bikeEmitter = this.add.particles(0, 0, 'glow-dot', {
      follow: this.bike,
      followOffset: { x: 22, y: 12 },
      speed: { min: 4, max: 16 },
      scale: { start: 0.25, end: 0 },
      alpha: { start: 0.8, end: 0 },
      lifespan: 750,
      frequency: 45,
      tint: [protoState.bikeTrailBlue ? theme.starBlue : theme.firefly, theme.cream],
      blendMode: 'ADD',
    });
    this.bikeEmitter.setDepth(35);

    this.tweens.add({
      targets: this.bike,
      y: this.bike.y - 7,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 7. Top title & HUD controls
    this.buildHeader();

    // 8. Selected Island floating info card
    this.infoCard = this.add.container(640, 628).setDepth(60);
    this.renderInfoCard(ISLANDS[0]);

    notifyProtoState('Archipiélago · Toca cualquier Isla para volar en la Bicicleta Voladora');
  }

  private drawStarlightCurrents(): void {
    const theme = getTheme();
    const g = this.add.graphics();
    g.lineStyle(26, theme.starlightCurrent, 0.14);
    g.strokeEllipse(640, 365, 860, 420);
    g.lineStyle(12, theme.firefly, 0.12);
    g.strokeEllipse(640, 365, 760, 340);

    // Sweeping vertical river of starlight behind the clock
    const curve = new Phaser.Curves.Spline([
      new Phaser.Math.Vector2(760, -10),
      new Phaser.Math.Vector2(650, 120),
      new Phaser.Math.Vector2(700, 260),
      new Phaser.Math.Vector2(620, 420),
      new Phaser.Math.Vector2(540, 590),
      new Phaser.Math.Vector2(450, 740),
    ]);
    g.lineStyle(34, theme.starlightCurrent, 0.13);
    curve.draw(g, 48);
    g.lineStyle(10, theme.firefly, 0.22);
    curve.draw(g, 48);
  }

  private drawFlightRoutes(): void {
    const theme = getTheme();
    const g = this.add.graphics();
    const pairs: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ];
    for (const [a, b] of pairs) {
      const p1 = ISLANDS[a];
      const p2 = ISLANDS[b];
      const midX = (p1.x + p2.x) / 2 + (a === 1 ? 0 : a === 3 ? 0 : a === 0 ? -50 : 50);
      const midY = (p1.y + p2.y) / 2 + (a === 1 ? -45 : a === 3 ? 45 : 0);
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(p1.x, p1.y),
        new Phaser.Math.Vector2(midX, midY),
        new Phaser.Math.Vector2(p2.x, p2.y)
      );
      const pts = curve.getSpacedPoints(26);
      g.fillStyle(theme.firefly, 0.65);
      for (const pt of pts) {
        g.fillCircle(pt.x, pt.y, 3);
      }
    }
  }

  private drawGranRelojDelSol(cx: number, cy: number): void {
    const theme = getTheme();
    const glow = this.add
      .image(cx, cy, 'glow-dot')
      .setScale(7.5)
      .setTint(theme.firefly)
      .setAlpha(theme.glowAlpha * 0.85)
      .setBlendMode('ADD');

    this.tweens.add({
      targets: glow,
      scale: 8.4,
      alpha: theme.glowAlpha,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Floating rocky base beneath clock
    const base = this.add.graphics();
    base.fillStyle(0x5b5078, 1);
    base.lineStyle(theme.outlineWidth, theme.ink, 1);
    base.fillTriangle(cx - 115, cy + 28, cx + 115, cy + 28, cx, cy + 125);
    base.strokeTriangle(cx - 115, cy + 28, cx + 115, cy + 28, cx, cy + 125);

    // Outer rotating brass gear ring
    const outerRing = this.add.container(cx, cy);
    const og = this.add.graphics();
    og.fillStyle(0xc98c2c, 1);
    og.lineStyle(theme.outlineWidth, theme.ink, 1);
    og.fillCircle(0, 0, 118);
    og.strokeCircle(0, 0, 118);
    // 12 solstice gear teeth
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      og.fillStyle(theme.gold, 1);
      og.fillCircle(Math.cos(a) * 121, Math.sin(a) * 121, 9);
      og.strokeCircle(Math.cos(a) * 121, Math.sin(a) * 121, 9);
    }
    og.fillStyle(0x2d2459, 1);
    og.fillCircle(0, 0, 92);
    og.strokeCircle(0, 0, 92);
    // Compass ticks
    og.lineStyle(2.5, theme.firefly, 0.85);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      og.lineBetween(Math.cos(a) * 96, Math.sin(a) * 96, Math.cos(a) * 112, Math.sin(a) * 112);
    }
    outerRing.add(og);
    outerRing.setScale(1, 0.78);

    // Inner counter-rotating astrolabe gear
    const innerRing = this.add.container(cx, cy - 4);
    const ig = this.add.graphics();
    ig.lineStyle(5, theme.gold, 1);
    ig.strokeCircle(0, 0, 62);
    ig.lineStyle(3, theme.firefly, 0.85);
    ig.strokeCircle(0, 0, 42);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ig.lineBetween(Math.cos(a) * 24, Math.sin(a) * 24, Math.cos(a) * 62, Math.sin(a) * 62);
    }
    // Orbiting mini sun & moon
    ig.fillStyle(theme.firefly, 1);
    ig.lineStyle(2.5, theme.ink, 1);
    ig.fillCircle(62, 0, 10);
    ig.strokeCircle(62, 0, 10);
    ig.fillStyle(theme.starBlue, 1);
    ig.fillCircle(-62, 0, 8);
    ig.strokeCircle(-62, 0, 8);
    innerRing.add(ig);
    innerRing.setScale(1, 0.78);

    // Core star orb
    const core = this.add.graphics();
    core.fillStyle(theme.cream, 1);
    core.lineStyle(3, theme.ink, 1);
    core.fillCircle(cx, cy - 6, 22);
    core.strokeCircle(cx, cy - 6, 22);
    core.fillStyle(theme.starBlue, 0.55);
    core.fillCircle(cx - 4, cy - 10, 10);

    this.tweens.add({ targets: outerRing, angle: 360, duration: 48000, repeat: -1 });
    this.tweens.add({ targets: innerRing, angle: -360, duration: 22000, repeat: -1 });

    this.add
      .text(cx, cy + 114, 'El Gran Reloj del Sol · 365 Días', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: theme.fireflyCss,
        stroke: theme.inkCss,
        strokeThickness: 4,
      })
      .setOrigin(0.5);
  }

  private createInteractiveIslandBase(spot: IslandSpot, index: number): Phaser.GameObjects.Container {
    const theme = getTheme();
    const container = this.add.container(spot.x, spot.y);
    container.setSize(220, 165);
    container.setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: container,
      y: spot.y - 6,
      duration: 2400 + index * 350,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    container.on('pointerover', () => {
      this.tweens.add({ targets: container, scale: 1.06, duration: 130 });
    });
    container.on('pointerout', () => {
      this.tweens.add({ targets: container, scale: 1, duration: 130 });
    });
    container.on('pointerdown', () => this.flyToIsland(index));

    return container;
  }

  private drawDinosauriosIsland(spot: IslandSpot): void {
    const theme = getTheme();
    const c = this.createInteractiveIslandBase(spot, 0);
    const g = this.add.graphics();
    const lw = theme.outlineWidth;

    // Floating terracotta rock crag
    g.fillStyle(0x9e5d40, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.beginPath();
    g.moveTo(-105, 8);
    g.lineTo(-70, 74);
    g.lineTo(0, 92);
    g.lineTo(75, 68);
    g.lineTo(106, 8);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Lush emerald island plateau
    g.fillStyle(theme.jungleLeaf, 1);
    g.fillEllipse(0, 6, 218, 86);
    g.strokeEllipse(0, 6, 218, 86);
    g.fillStyle(theme.jungleLeafLight, 0.65);
    g.fillEllipse(-15, -2, 160, 48);

    // Sparkling waterfall
    g.fillStyle(theme.water, 0.92);
    g.fillRoundedRect(-76, 18, 22, 68, 8);
    g.lineStyle(2, theme.cream, 0.7);
    g.lineBetween(-68, 24, -68, 80);

    // Ancient stone bridge + glowing blue runic tiles
    g.fillStyle(theme.stoneLight, 1);
    g.lineStyle(lw * 0.9, theme.ink, 1);
    g.fillRoundedRect(-44, -6, 88, 24, 9);
    g.strokeRoundedRect(-44, -6, 88, 24, 9);
    for (const rx of [-26, 0, 26]) {
      g.fillStyle(theme.starBlue, 0.95);
      g.fillRoundedRect(rx - 7, 0, 14, 12, 3);
    }

    // Tiny smiling green dinosaur silhouette
    g.fillStyle(theme.jungleLeafLight, 1);
    g.lineStyle(2.5, theme.ink, 1);
    g.fillCircle(-56, -30, 16);
    g.strokeCircle(-56, -30, 16);
    g.fillCircle(-46, -48, 11);
    g.strokeCircle(-46, -48, 11);
    g.fillStyle(theme.ink, 1);
    g.fillCircle(-43, -50, 2.2);

    // Glowing Estrella Azul over chest
    g.fillStyle(0xa86c36, 1);
    g.lineStyle(2.5, theme.ink, 1);
    g.fillRoundedRect(38, -32, 32, 22, 5);
    g.strokeRoundedRect(38, -32, 32, 22, 5);
    drawFivePointStar(g, 54, -46, 15, 7, theme.starBlue, theme.ink, 2.5);

    const lbl = this.add
      .text(0, 108, 'Isla de los Dinosaurios Numéricos', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: theme.starBlueCss,
        stroke: theme.inkCss,
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    c.add([g, lbl]);
  }

  private drawLuciernagasIsland(spot: IslandSpot): void {
    const theme = getTheme();
    const c = this.createInteractiveIslandBase(spot, 1);
    const g = this.add.graphics();
    const lw = theme.outlineWidth;

    g.fillStyle(0x4f4578, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.fillTriangle(-95, 10, 95, 10, 0, 86);
    g.strokeTriangle(-95, 10, 95, 10, 0, 86);

    g.fillStyle(0x2d5e66, 1);
    g.fillEllipse(0, 8, 200, 76);
    g.strokeEllipse(0, 8, 200, 76);

    // Pointy fairy-tale rooftop cottage
    g.fillStyle(0xb58665, 1);
    g.fillRoundedRect(-44, -26, 40, 34, 4);
    g.strokeRoundedRect(-44, -26, 40, 34, 4);
    g.fillStyle(0x52418a, 1);
    g.fillTriangle(-54, -24, -24, -68, 6, -24);
    g.strokeTriangle(-54, -24, -24, -68, 6, -24);
    // Warm lit window
    g.fillStyle(theme.firefly, 1);
    g.fillRoundedRect(-30, -14, 12, 14, 4);

    // Máquina del Tiempo hourglass gazebo
    g.fillStyle(theme.gold, 1);
    g.fillRoundedRect(24, -42, 26, 42, 6);
    g.strokeRoundedRect(24, -42, 26, 42, 6);
    g.fillStyle(theme.firefly, 0.9);
    g.fillTriangle(28, -36, 46, -36, 37, -20);
    g.fillTriangle(28, -6, 46, -6, 37, -20);

    // Glowing fireflies & Estrella Roja
    for (const [fx, fy] of [
      [-68, -28],
      [8, -50],
      [66, -18],
    ]) {
      g.fillStyle(theme.firefly, 1);
      g.fillCircle(fx, fy, 4.5);
    }
    drawFivePointStar(g, 64, -46, 13, 6, theme.starRed, theme.ink, 2.5);

    const lbl = this.add
      .text(0, 98, 'El Bosque de las Luciérnagas', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: theme.fireflyCss,
        stroke: theme.inkCss,
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    c.add([g, lbl]);
  }

  private drawObservatorioIsland(spot: IslandSpot): void {
    const theme = getTheme();
    const c = this.createInteractiveIslandBase(spot, 2);
    const g = this.add.graphics();
    const lw = theme.outlineWidth;

    // Soft aurora ribbon behind dome
    g.fillStyle(theme.turquoise, 0.25);
    g.fillEllipse(0, -54, 150, 34);

    // Ice crag
    g.fillStyle(0x6379a8, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.fillTriangle(-95, 10, 95, 10, 0, 86);
    g.strokeTriangle(-95, 10, 95, 10, 0, 86);

    // Snowy plateau
    g.fillStyle(0xdce8ff, 1);
    g.fillEllipse(0, 8, 200, 76);
    g.strokeEllipse(0, 8, 200, 76);

    // Crystal & brass observatory dome
    g.fillStyle(0xc9964c, 1);
    g.fillRoundedRect(-30, -34, 60, 38, 8);
    g.strokeRoundedRect(-30, -34, 60, 38, 8);
    g.fillStyle(0x7bc8f5, 0.95);
    g.fillCircle(0, -34, 30);
    g.strokeCircle(0, -34, 30);
    // Telescope tube
    g.fillStyle(theme.gold, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.lineBetween(8, -46, 36, -68);

    // Cozy hibernation burrow light
    g.fillStyle(theme.firefly, 0.9);
    g.fillCircle(-52, 8, 10);
    g.strokeCircle(-52, 8, 10);

    // Mini orbiting ringed planet
    g.fillStyle(theme.starRed, 1);
    g.fillCircle(-48, -56, 9);
    g.strokeCircle(-48, -56, 9);
    g.lineStyle(2.5, theme.firefly, 1);
    g.strokeEllipse(-48, -56, 30, 8);

    const lbl = this.add
      .text(0, 98, 'Observatorio del Sol y el Hielo', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#CFE8FF',
        stroke: theme.inkCss,
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    c.add([g, lbl]);
  }

  private drawPortalInglesIsland(spot: IslandSpot): void {
    const theme = getTheme();
    const c = this.createInteractiveIslandBase(spot, 3);
    const g = this.add.graphics();
    const lw = theme.outlineWidth;

    g.fillStyle(0x876c5d, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.fillTriangle(-95, 10, 95, 10, 0, 86);
    g.strokeTriangle(-95, 10, 95, 10, 0, 86);

    g.fillStyle(0xd9ba84, 1);
    g.fillEllipse(0, 8, 200, 76);
    g.strokeEllipse(0, 8, 200, 76);

    // Lighthouse tower
    g.fillStyle(0xede0c8, 1);
    g.beginPath();
    g.moveTo(8, 2);
    g.lineTo(18, -62);
    g.lineTo(44, -62);
    g.lineTo(54, 2);
    g.closePath();
    g.fillPath();
    g.strokePath();
    // Lighthouse lamp room + glowing beam
    g.fillStyle(theme.firefly, 1);
    g.fillRoundedRect(18, -78, 26, 18, 4);
    g.strokeRoundedRect(18, -78, 26, 18, 4);
    g.fillStyle(theme.starRed, 1);
    g.fillTriangle(14, -78, 31, -96, 48, -78);
    g.strokeTriangle(14, -78, 31, -96, 48, -78);

    // Glowing turquoise bilingual portal arch
    g.fillStyle(theme.stoneLight, 1);
    g.fillRoundedRect(-58, -42, 42, 48, 20);
    g.strokeRoundedRect(-58, -42, 42, 48, 20);
    g.fillStyle(theme.turquoise, 0.9);
    g.fillRoundedRect(-50, -34, 26, 38, 13);

    // Floating warm paper lanterns
    for (const [lx, ly] of [
      [74, -42],
      [84, -22],
      [66, -16],
    ]) {
      g.fillStyle(theme.firefly, 0.95);
      g.fillRoundedRect(lx - 5, ly - 7, 10, 14, 4);
    }

    const lbl = this.add
      .text(0, 100, 'La Torre del Portal Inglés', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#8FF5E4',
        stroke: theme.inkCss,
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    c.add([g, lbl]);
  }

  private buildFutureGrimorios(): void {
    this.futureCloudGroup.removeAll(true);
    const theme = getTheme();
    const spots = [
      { x: 90, y: 360, label: 'Grimorio 1:\nArchipiélago de las Tablas', color: theme.starBlue },
      { x: 1190, y: 360, label: 'Grimorio 2:\nIsla de la Primavera', color: theme.jungleLeafLight },
    ];

    for (const s of spots) {
      const g = this.add.graphics();
      if (protoState.showFutureGrimorios) {
        g.fillStyle(s.color, 0.85);
        g.lineStyle(3, theme.ink, 1);
        g.fillEllipse(s.x, s.y, 120, 56);
        g.strokeEllipse(s.x, s.y, 120, 56);
        g.fillStyle(theme.cream, 0.9);
        g.fillTriangle(s.x - 18, s.y - 12, s.x, s.y - 54, s.x + 18, s.y - 12);
        g.strokeTriangle(s.x - 18, s.y - 12, s.x, s.y - 54, s.x + 18, s.y - 12);
        const t = this.add
          .text(s.x, s.y + 46, s.label, {
            fontFamily: 'Trebuchet MS, sans-serif',
            fontSize: '12px',
            fontStyle: 'bold',
            align: 'center',
            color: theme.creamCss,
            stroke: theme.inkCss,
            strokeThickness: 3,
          })
          .setOrigin(0.5);
        this.futureCloudGroup.add([g, t]);
      } else {
        // Soft cloud veil hinting at future discoverable islands
        g.fillStyle(theme.sealedLilac, 0.22);
        g.fillEllipse(s.x, s.y, 118, 48);
        g.fillCircle(s.x - 28, s.y - 12, 24);
        g.fillCircle(s.x + 22, s.y - 10, 26);
        const t = this.add
          .text(s.x, s.y + 38, 'Nubes de\nfuturos Grimorios', {
            fontFamily: 'Trebuchet MS, sans-serif',
            fontSize: '11px',
            align: 'center',
            color: theme.sealedLilacCss,
          })
          .setOrigin(0.5);
        this.futureCloudGroup.add([g, t]);
      }
    }
  }

  private flyToIsland(index: number): void {
    if (this.isFlying) return;
    const target = ISLANDS[index];
    this.renderInfoCard(target);
    if (index === this.currentIslandIndex) {
      if (target.playable) {
        this.switchToScene('isla');
      }
      return;
    }

    this.isFlying = true;
    const startX = this.bike.x;
    const startY = this.bike.y;
    const endX = target.x + (target.x < 640 ? 88 : -88);
    const endY = target.y - 54;
    const ctrlX = (startX + endX) / 2;
    const ctrlY = Math.min(startY, endY) - 95;

    const curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(startX, startY),
      new Phaser.Math.Vector2(ctrlX, ctrlY),
      new Phaser.Math.Vector2(endX, endY)
    );

    this.bike.setScale(endX < startX ? 0.52 : -0.52, 0.52);

    const follower = { t: 0 };
    this.tweens.add({
      targets: follower,
      t: 1,
      duration: 1150,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const pt = curve.getPoint(follower.t);
        this.bike.setPosition(pt.x, pt.y);
      },
      onComplete: () => {
        this.currentIslandIndex = index;
        this.isFlying = false;
        notifyProtoState(`En ${target.name}`);
      },
    });
  }

  private renderInfoCard(spot: IslandSpot): void {
    this.infoCard.removeAll(true);
    const theme = getTheme();
    const bg = this.add.graphics();
    bg.fillStyle(theme.panelBg, 0.94);
    bg.lineStyle(3, spot.playable ? theme.starBlue : theme.gold, 1);
    bg.fillRoundedRect(-270, -34, 540, 68, 18);
    bg.strokeRoundedRect(-270, -34, 540, 68, 18);

    const title = this.add.text(-248, -20, spot.name, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: theme.creamCss,
    });
    const sub = this.add.text(-248, 4, spot.subject, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13.5px',
      color: theme.sealedLilacCss,
    });

    this.infoCard.add([bg, title, sub]);

    const btn = createMagicButton(
      this,
      178,
      0,
      154,
      44,
      spot.playable ? 'Entrar a la Isla →' : 'Ver Personajes',
      theme,
      {
        fill: spot.playable ? 0x226a99 : 0x453b82,
        border: spot.playable ? theme.starBlue : theme.gold,
        fontSize: '14.5px',
        onClick: () => this.switchToScene(spot.playable ? 'isla' : 'personajes'),
      }
    );
    this.infoCard.add(btn);
  }

  private buildHeader(): void {
    const theme = getTheme();
    this.add.text(28, 20, 'El Reino de los Saberes Mágicos', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: theme.fireflyCss,
      stroke: theme.inkCss,
      strokeThickness: 5,
    });
    this.add.text(28, 52, 'Mapa del Archipiélago · Toca una Isla para volar en la Bicicleta Voladora', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '14px',
      color: theme.creamCss,
    });

    // Stars counter pill
    const pill = this.add.graphics();
    pill.fillStyle(theme.panelBg, 0.9);
    pill.lineStyle(2.5, theme.gold, 0.9);
    pill.fillRoundedRect(1020, 18, 232, 42, 21);
    pill.strokeRoundedRect(1020, 18, 232, 42, 21);
    drawFivePointStar(pill, 1048, 39, 12, 5.5, theme.starBlue, theme.ink, 2);
    drawFivePointStar(pill, 1148, 39, 12, 5.5, theme.starRed, theme.ink, 2);

    this.add
      .text(1068, 29, `${protoState.starsBlue}`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: theme.starBlueCss,
      });
    this.add
      .text(1168, 29, `${protoState.starsRed}`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: theme.starRedCss,
      });

    createMagicButton(
      this,
      146,
      102,
      235,
      36,
      protoState.showFutureGrimorios ? 'Ocultar Grimorios extra' : 'Simular Grimorios extra',
      theme,
      {
        fill: 0x342b6e,
        border: theme.sealedLilac,
        fontSize: '13.5px',
        onClick: () => {
          protoState.showFutureGrimorios = !protoState.showFutureGrimorios;
          this.scene.restart();
        },
      }
    );
  }

  private switchToScene(target: SceneKey): void {
    protoState.scene = target;
    notifyProtoState();
    this.scene.start(target);
  }
}
