import Phaser from 'phaser';
import { BicicletaRig } from '../art/characters';
import {
  addAmbientFireflies,
  applyVariantAtmosphere,
  createMagicButton,
  drawFivePointStar,
} from '../art/textures';
import { getTheme, notifyProtoState, protoState, SceneKey } from '../theme';

interface IslandHotspot {
  id: string;
  name: string;
  subject: string;
  x: number;
  y: number;
  ringColor: 'blue' | 'amber' | 'ice' | 'teal';
  playable: boolean;
}

// Coordinates aligned directly onto the 4 painted islands of archipelago-bg.jpg (scaled to 1280x720)
const ISLAND_SPOTS: IslandHotspot[] = [
  {
    id: 'dinosaurios',
    name: 'La Isla de los Dinosaurios Numéricos',
    subject: 'Matemáticas · Estrellas Azules · Rebanada Vertical',
    x: 268,
    y: 512,
    ringColor: 'blue',
    playable: true,
  },
  {
    id: 'luciernagas',
    name: 'El Bosque de las Luciérnagas',
    subject: 'Lengua · Palabras, Sílabas y Máquina del Tiempo',
    x: 312,
    y: 215,
    ringColor: 'amber',
    playable: false,
  },
  {
    id: 'observatorio',
    name: 'El Observatorio del Sol y el Hielo',
    subject: 'Ciencias · Materia, 365 Días e Hibernación',
    x: 966,
    y: 215,
    ringColor: 'ice',
    playable: false,
  },
  {
    id: 'portal',
    name: 'La Torre del Portal Inglés',
    subject: 'Inglés · Amuleto Traductor (sin presión)',
    x: 992,
    y: 512,
    ringColor: 'teal',
    playable: false,
  },
];

export class ArchipelagoScene extends Phaser.Scene {
  private bike!: BicicletaRig;
  private bikeEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private currentIslandIndex = 0;
  private infoCard!: Phaser.GameObjects.Container;
  private futureBadges!: Phaser.GameObjects.Container;
  private isFlying = false;

  constructor() {
    super('archipielago');
  }

  create(): void {
    this.isFlying = false;
    const theme = getTheme();

    // 1. Full-bleed illustrated concept map backdrop
    this.add.image(640, 360, 'archipelago-bg').setDisplaySize(1280, 720).setDepth(0);

    // 2. Live shimmering core glow over El Gran Reloj del Sol (center)
    const clockGlow = this.add
      .image(640, 355, 'glow-dot')
      .setScale(5.2)
      .setTint(theme.firefly)
      .setAlpha(theme.glowAlpha * 0.75)
      .setBlendMode('ADD')
      .setDepth(5);
    this.tweens.add({
      targets: clockGlow,
      scale: 6.4,
      alpha: theme.glowAlpha * 1.1,
      duration: 2300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Subtle rotating sparkle ring around the central orb
    const orbit = this.add.container(640, 352).setDepth(6);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const sp = this.add
        .image(Math.cos(a) * 145, Math.sin(a) * 86, 'star-4pt')
        .setScale(0.45)
        .setTint(theme.firefly)
        .setAlpha(0.75)
        .setBlendMode('ADD');
      orbit.add(sp);
    }
    this.tweens.add({
      targets: orbit,
      angle: 360,
      duration: 32000,
      repeat: -1,
    });

    // 3. Interactive glowing hotspots & nameplates on each painted Island
    ISLAND_SPOTS.forEach((spot, idx) => this.createIslandHotspot(spot, idx));

    // 4. Outer future Grimorio badges (matching the 2 faint cloud-veiled islands on left & right)
    this.futureBadges = this.add.container(0, 0).setDepth(20);
    this.renderFutureGrimorios();

    // 5. Real illustrated Bicicleta Voladora sprite flying between Islands with firefly trail!
    const startSpot = ISLAND_SPOTS[this.currentIslandIndex];
    this.bike = new BicicletaRig(this, startSpot.x + 125, startSpot.y - 68, theme, 0.25);
    this.bike.setDepth(35);

    this.bikeEmitter = this.add.particles(0, 0, 'glow-dot', {
      follow: this.bike,
      followOffset: { x: 26, y: 12 },
      speed: { min: 4, max: 18 },
      scale: { start: 0.28, end: 0 },
      alpha: { start: 0.85, end: 0 },
      lifespan: 760,
      frequency: 40,
      tint: [protoState.bikeTrailBlue ? theme.starBlue : theme.firefly, theme.cream],
      blendMode: 'ADD',
    });
    this.bikeEmitter.setDepth(32);

    // 6. Ambient fireflies + variant atmosphere grading
    addAmbientFireflies(this, theme, 1280, 720, 42);
    applyVariantAtmosphere(this, theme, 1280, 720);

    // 7. Clean HUD & contextual Island card
    this.buildHeader();
    this.infoCard = this.add.container(640, 628).setDepth(60);
    this.renderInfoCard(ISLAND_SPOTS[this.currentIslandIndex]);

    notifyProtoState('Archipiélago ilustrado · Toca una Isla para volar en la Bicicleta Voladora');
  }

  private createIslandHotspot(spot: IslandHotspot, index: number): void {
    const theme = getTheme();
    const colorMap = {
      blue: theme.starBlue,
      amber: theme.firefly,
      ice: 0xa8e0ff,
      teal: theme.turquoise,
    };
    const accent = colorMap[spot.ringColor];

    const c = this.add.container(spot.x, spot.y).setDepth(18);
    const hoverHalo = this.add
      .image(0, 0, 'glow-dot')
      .setScale(5.5)
      .setTint(accent)
      .setAlpha(0.14)
      .setBlendMode('ADD');

    // Compact readable storybook ribbon beneath each painted island
    const ribbon = this.add.graphics();
    const labelW = spot.name.length * 7.6 + 24;
    ribbon.fillStyle(theme.panelBg, 0.86);
    ribbon.lineStyle(2.2, accent, 0.9);
    ribbon.fillRoundedRect(-labelW / 2, 92, labelW, 28, 14);
    ribbon.strokeRoundedRect(-labelW / 2, 92, labelW, 28, 14);

    const lbl = this.add
      .text(0, 106, spot.name, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: theme.creamCss,
      })
      .setOrigin(0.5);

    c.add([hoverHalo, ribbon, lbl]);
    c.setSize(270, 210).setInteractive({ useHandCursor: true });

    c.on('pointerover', () => {
      this.tweens.add({ targets: hoverHalo, alpha: 0.42, scale: 6.4, duration: 150 });
      this.tweens.add({ targets: lbl, scale: 1.06, duration: 130 });
    });
    c.on('pointerout', () => {
      this.tweens.add({ targets: hoverHalo, alpha: 0.14, scale: 5.5, duration: 150 });
      this.tweens.add({ targets: lbl, scale: 1, duration: 130 });
    });
    c.on('pointerdown', () => this.flyToIsland(index));
  }

  private renderFutureGrimorios(): void {
    this.futureBadges.removeAll(true);
    const theme = getTheme();
    const spots = [
      { x: 96, y: 365, label: 'Grimorio 1\nArchipiélago de Tablas', color: theme.starBlue },
      { x: 1188, y: 365, label: 'Grimorio 2\nIsla de la Primavera', color: theme.jungleLeafLight },
    ];

    for (const s of spots) {
      if (protoState.showFutureGrimorios) {
        const glow = this.add
          .image(s.x, s.y - 25, 'glow-dot')
          .setScale(3.6)
          .setTint(s.color)
          .setAlpha(0.45)
          .setBlendMode('ADD');
        const pill = this.add.graphics();
        pill.fillStyle(theme.panelBg, 0.9);
        pill.lineStyle(2, s.color, 1);
        pill.fillRoundedRect(s.x - 76, s.y + 18, 152, 42, 12);
        pill.strokeRoundedRect(s.x - 76, s.y + 18, 152, 42, 12);
        const txt = this.add
          .text(s.x, s.y + 39, s.label, {
            fontFamily: 'Trebuchet MS, sans-serif',
            fontSize: '11.5px',
            fontStyle: 'bold',
            align: 'center',
            color: theme.creamCss,
          })
          .setOrigin(0.5);
        this.futureBadges.add([glow, pill, txt]);
      }
    }
  }

  private flyToIsland(index: number): void {
    if (this.isFlying) return;
    const target = ISLAND_SPOTS[index];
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
    const endX = target.x + (target.x < 640 ? 125 : -125);
    const endY = target.y - 68;
    const ctrlX = (startX + endX) / 2;
    const ctrlY = Math.min(startY, endY) - 85;

    const curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(startX, startY),
      new Phaser.Math.Vector2(ctrlX, ctrlY),
      new Phaser.Math.Vector2(endX, endY)
    );

    // Flip bicycle cleanly toward travel direction (source illustration faces left)
    this.bike.setScale(endX < startX ? 0.25 : -0.25, 0.25);

    const follower = { t: 0 };
    this.tweens.add({
      targets: follower,
      t: 1,
      duration: 1100,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const pt = curve.getPoint(follower.t);
        this.bike.setPosition(pt.x, pt.y);
      },
      onComplete: () => {
        this.currentIslandIndex = index;
        this.isFlying = false;
        notifyProtoState(`Llegaste a ${target.name}`);
      },
    });
  }

  private renderInfoCard(spot: IslandHotspot): void {
    this.infoCard.removeAll(true);
    const theme = getTheme();
    const bg = this.add.graphics();
    bg.fillStyle(theme.panelBg, 0.93);
    bg.lineStyle(3, spot.playable ? theme.starBlue : theme.gold, 1);
    bg.fillRoundedRect(-290, -34, 580, 68, 18);
    bg.strokeRoundedRect(-290, -34, 580, 68, 18);

    const title = this.add.text(-268, -20, spot.name, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '17.5px',
      fontStyle: 'bold',
      color: theme.creamCss,
    });
    const sub = this.add.text(-268, 5, spot.subject, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: theme.sealedLilacCss,
    });
    this.infoCard.add([bg, title, sub]);

    const btn = createMagicButton(
      this,
      195,
      0,
      158,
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
    const headerBg = this.add.graphics().setDepth(52);
    headerBg.fillStyle(theme.ink, 0.55);
    headerBg.fillRoundedRect(18, 12, 470, 62, 16);

    this.add
      .text(32, 18, 'El Reino de los Saberes Mágicos', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: theme.fireflyCss,
        stroke: theme.inkCss,
        strokeThickness: 5,
      })
      .setDepth(54);
    this.add
      .text(32, 48, 'Toca cualquier Isla para volar · Haz clic de nuevo para entrar', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '13px',
        color: theme.creamCss,
      })
      .setDepth(54);

    // Stars counter pill
    const pill = this.add.graphics().setDepth(54);
    pill.fillStyle(theme.panelBg, 0.9);
    pill.lineStyle(2.5, theme.gold, 0.9);
    pill.fillRoundedRect(1030, 16, 224, 42, 21);
    pill.strokeRoundedRect(1030, 16, 224, 42, 21);
    drawFivePointStar(pill, 1058, 37, 12, 5.5, theme.starBlue, theme.ink, 2);
    drawFivePointStar(pill, 1154, 37, 12, 5.5, theme.starRed, theme.ink, 2);

    this.add
      .text(1078, 27, `${protoState.starsBlue}`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: theme.starBlueCss,
      })
      .setDepth(55);
    this.add
      .text(1174, 27, `${protoState.starsRed}`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: theme.starRedCss,
      })
      .setDepth(55);

    createMagicButton(
      this,
      138,
      98,
      235,
      34,
      protoState.showFutureGrimorios ? 'Ocultar Grimorios extra' : 'Revelar Grimorios extra',
      theme,
      {
        fill: 0x342b6e,
        border: theme.sealedLilac,
        fontSize: '13px',
        onClick: () => {
          protoState.showFutureGrimorios = !protoState.showFutureGrimorios;
          this.renderFutureGrimorios();
          this.scene.restart();
        },
      }
    ).setDepth(55);
  }

  private switchToScene(target: SceneKey): void {
    protoState.scene = target;
    notifyProtoState();
    this.scene.start(target);
  }
}
