import Phaser from 'phaser';
import {
  addAmbientFireflies,
  applyVariantAtmosphere,
  createMagicButton,
} from '../art/textures';
import { getTheme, notifyProtoState, protoState } from '../theme';

type NodeStatus = 'dominada' | 'aprendizaje' | 'sellada' | 'repaso' | 'jefe';

interface MissionSpot {
  id: string;
  label: string;
  subtitle: string;
  status: NodeStatus;
  x: number;
  y: number;
  gradosDone?: number;
  gradosTotal?: number;
  retoMode?: 'suma' | 'oido';
}

// Aligned directly onto the illustrated stone pads, lanterns & boss archway of island-dinosaurios-bg.jpg (1280x720)
const SPOTS: MissionSpot[] = [
  {
    id: 'tablas',
    label: 'Tablas Mágicas I',
    subtitle: 'Dominada · En el Libro de Hechizos (×2 y ×3)',
    status: 'dominada',
    x: 256,
    y: 590,
  },
  {
    id: 'suma',
    label: 'Escudo de Suma',
    subtitle: 'En Aprendizaje · Grado 2 de 4 (Sumas de 3 cifras)',
    status: 'aprendizaje',
    x: 492,
    y: 498,
    gradosDone: 2,
    gradosTotal: 4,
    retoMode: 'suma',
  },
  {
    id: 'oido',
    label: 'Oído de Mago',
    subtitle: 'En Aprendizaje · Grado 1 de 3 (Eco del Mago oral)',
    status: 'aprendizaje',
    x: 356,
    y: 266,
    gradosDone: 1,
    gradosTotal: 3,
    retoMode: 'oido',
  },
  {
    id: 'multiplicacion',
    label: 'Multiplicación Mágica',
    subtitle: 'Sellada · Se abre al dominar Escudo de Suma + Tablas I',
    status: 'sellada',
    x: 662,
    y: 405,
  },
  {
    id: 'jefe',
    label: 'Jefe Guardián',
    subtitle: 'Reto final en Grado alto · Otorga Varita Rúnica única',
    status: 'jefe',
    x: 1030,
    y: 265,
    retoMode: 'suma',
  },
];

export class IslandScene extends Phaser.Scene {
  private prereqLine!: Phaser.GameObjects.Graphics;
  private bannerCard!: Phaser.GameObjects.Container;

  constructor() {
    super('isla');
  }

  create(): void {
    const theme = getTheme();

    // 1. Full-bleed illustrated concept scene of La Isla de los Dinosaurios Numéricos
    this.add.image(640, 360, 'island-dinosaurios-bg').setDisplaySize(1280, 720).setDepth(0);

    // 2. Live subtle lighting pulses over key illustrated magical points
    // Cyan crystal above Dominada pad
    const crystalGlow = this.add
      .image(258, 520, 'glow-dot')
      .setScale(2.8)
      .setTint(theme.starBlue)
      .setAlpha(0.45)
      .setBlendMode('ADD')
      .setDepth(8);
    this.tweens.add({
      targets: crystalGlow,
      scale: 3.5,
      alpha: 0.72,
      duration: 1400,
      yoyo: true,
      repeat: -1,
    });

    // Overflowing blue-star chest shimmer beside the smiling triceratops
    const chestSparkles = this.add.particles(1135, 290, 'star-4pt', {
      x: { min: -35, max: 35 },
      y: { min: -25, max: 10 },
      speedY: { min: -25, max: -8 },
      scale: { start: 0.45, end: 0 },
      alpha: { start: 0.95, end: 0 },
      lifespan: 1200,
      frequency: 260,
      tint: [theme.starBlue, theme.cream],
      blendMode: 'ADD',
    });
    chestSparkles.setDepth(12);

    // Glowing rune archway top pulse
    const archGlow = this.add
      .image(1042, 74, 'glow-dot')
      .setScale(3.2)
      .setTint(theme.starBlue)
      .setAlpha(0.35)
      .setBlendMode('ADD')
      .setDepth(10);
    this.tweens.add({
      targets: archGlow,
      alpha: 0.65,
      scale: 4,
      duration: 1900,
      yoyo: true,
      repeat: -1,
    });

    // 3. Prerequisite indicator graphics (drawn gently when tapping a Sellada pad)
    this.prereqLine = this.add.graphics().setDepth(32);

    // 4. Interactive hotspots & storybook tags aligned to each painted Mission pad
    for (const spot of SPOTS) {
      this.createSpotOverlay(spot);
    }

    // 5. Ambient twilight fireflies & variant grading
    addAmbientFireflies(this, theme, 1280, 720, 42);
    applyVariantAtmosphere(this, theme, 1280, 720);

    // 6. Clean top HUD + contextual bottom mission card
    const headerBg = this.add.graphics().setDepth(52);
    headerBg.fillStyle(theme.ink, 0.56);
    headerBg.fillRoundedRect(18, 12, 540, 62, 16);

    this.add
      .text(32, 18, 'La Isla de los Dinosaurios Numéricos', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: theme.starBlueCss,
        stroke: theme.inkCss,
        strokeThickness: 5,
      })
      .setDepth(54);
    this.add
      .text(32, 48, 'Toca cualquier parada iluminada o sello lila para explorar la Isla', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '13px',
        color: theme.creamCss,
      })
      .setDepth(54);

    createMagicButton(this, 1148, 38, 210, 40, '← Volver al Archipiélago', theme, {
      fill: 0x342b6e,
      fontSize: '14px',
      onClick: () => {
        protoState.scene = 'archipielago';
        notifyProtoState();
        this.scene.start('archipielago');
      },
    }).setDepth(55);

    this.bannerCard = this.add.container(640, 628).setDepth(58);
    this.renderBanner(SPOTS[1]);

    notifyProtoState('Isla ilustrada · Nodos Dominada, En Aprendizaje, Sellada y Jefe');
  }

  private createSpotOverlay(spot: MissionSpot): void {
    const theme = getTheme();
    const accent =
      spot.status === 'dominada'
        ? theme.gold
        : spot.status === 'sellada'
          ? theme.sealedLilac
          : spot.status === 'jefe'
            ? theme.starBlue
            : theme.firefly;

    const c = this.add.container(spot.x, spot.y).setDepth(24);
    const halo = this.add
      .image(0, 0, 'glow-dot')
      .setScale(spot.status === 'jefe' ? 4.4 : 2.7)
      .setTint(accent)
      .setAlpha(spot.status === 'aprendizaje' ? 0.35 : 0.16)
      .setBlendMode('ADD');

    if (spot.status === 'aprendizaje') {
      this.tweens.add({
        targets: halo,
        scale: 3.3,
        alpha: 0.55,
        duration: 1350,
        yoyo: true,
        repeat: -1,
      });
    }

    // Compact storybook label + optional Grado crystal pips
    const pill = this.add.graphics();
    const w = spot.label.length * 7.8 + 26;
    const tagY = spot.status === 'jefe' ? 115 : 44;
    pill.fillStyle(theme.panelBg, 0.88);
    pill.lineStyle(2.2, accent, 0.95);
    pill.fillRoundedRect(-w / 2, tagY - 14, w, 28, 14);
    pill.strokeRoundedRect(-w / 2, tagY - 14, w, 28, 14);

    if (spot.status === 'aprendizaje' && spot.gradosTotal) {
      for (let i = 0; i < spot.gradosTotal; i++) {
        const gx = -((spot.gradosTotal - 1) * 14) / 2 + i * 14;
        const earned = i < (spot.gradosDone ?? 0);
        pill.fillStyle(earned ? theme.starBlue : 0x353363, 1);
        pill.lineStyle(2, theme.ink, 1);
        pill.fillCircle(gx, tagY + 21, 5);
        pill.strokeCircle(gx, tagY + 21, 5);
      }
    }

    const txt = this.add
      .text(0, tagY, spot.label, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: spot.status === 'sellada' ? theme.sealedLilacCss : theme.creamCss,
      })
      .setOrigin(0.5);

    c.add([halo, pill, txt]);
    c.setSize(150, 120).setInteractive({ useHandCursor: true });

    c.on('pointerover', () => {
      this.tweens.add({ targets: halo, alpha: 0.6, duration: 120 });
      this.tweens.add({ targets: txt, scale: 1.07, duration: 120 });
    });
    c.on('pointerout', () => {
      this.tweens.add({
        targets: halo,
        alpha: spot.status === 'aprendizaje' ? 0.35 : 0.16,
        duration: 120,
      });
      this.tweens.add({ targets: txt, scale: 1, duration: 120 });
    });
    c.on('pointerdown', () => this.onSpotTap(spot));
  }

  private onSpotTap(spot: MissionSpot): void {
    const theme = getTheme();
    this.prereqLine.clear();
    this.renderBanner(spot);

    if (spot.status === 'sellada') {
      // Gently show dotted lilac Prerrequisito curves back to Escudo de Suma & Tablas I
      const curve1 = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(spot.x, spot.y),
        new Phaser.Math.Vector2(560, 355),
        new Phaser.Math.Vector2(SPOTS[1].x, SPOTS[1].y)
      );
      const pts = curve1.getSpacedPoints(16);
      this.prereqLine.fillStyle(theme.sealedLilac, 0.95);
      for (const p of pts) {
        this.prereqLine.fillCircle(p.x, p.y, 4.5);
      }
      notifyProtoState('Habilidad Sellada: muestra su Prerrequisito con calma (sin candados)');
      return;
    }

    notifyProtoState(`Parada seleccionada: ${spot.label}`);
  }

  private renderBanner(spot: MissionSpot): void {
    this.bannerCard.removeAll(true);
    const theme = getTheme();
    const borderColor =
      spot.status === 'sellada'
        ? theme.sealedLilac
        : spot.status === 'dominada'
          ? theme.gold
          : theme.starBlue;

    const bg = this.add.graphics();
    bg.fillStyle(theme.panelBg, 0.94);
    bg.lineStyle(3, borderColor, 1);
    bg.fillRoundedRect(-335, -34, 670, 68, 18);
    bg.strokeRoundedRect(-335, -34, 670, 68, 18);

    const t = this.add.text(-310, -20, spot.label, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: theme.creamCss,
    });
    const sub = this.add.text(-310, 5, spot.subtitle, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13.5px',
      color: theme.sealedLilacCss,
    });
    this.bannerCard.add([bg, t, sub]);

    if (spot.status !== 'sellada') {
      const btn = createMagicButton(this, 226, 0, 178, 44, 'Iniciar Misión ✨', theme, {
        fill: 0x226a99,
        border: theme.starBlue,
        fontSize: '15px',
        onClick: () => {
          protoState.activeRetoMode = spot.retoMode ?? 'suma';
          protoState.scene = 'reto';
          notifyProtoState();
          this.scene.start('reto');
        },
      });
      this.bannerCard.add(btn);
    }
  }
}
