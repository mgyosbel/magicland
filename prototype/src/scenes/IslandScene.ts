import Phaser from 'phaser';
import { AprendizaRig, CuervoRig, DinosaurioRig } from '../art/characters';
import {
  createMagicButton,
  drawFivePointStar,
  drawNocturnalBackdrop,
  ensureSharedTextures,
} from '../art/textures';
import { getTheme, notifyProtoState, protoState } from '../theme';

type NodeStatus = 'dominada' | 'aprendizaje' | 'sellada' | 'repaso' | 'jefe';

interface MissionNode {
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

const NODES: MissionNode[] = [
  {
    id: 'tablas',
    label: 'Tablas Mágicas I',
    subtitle: 'Dominada · En el Libro de Hechizos (×2 y ×3)',
    status: 'dominada',
    x: 205,
    y: 545,
  },
  {
    id: 'suma',
    label: 'Escudo de Suma',
    subtitle: 'En Aprendizaje · Grado 2 de 4 (Sumas de 3 cifras)',
    status: 'aprendizaje',
    x: 415,
    y: 445,
    gradosDone: 2,
    gradosTotal: 4,
    retoMode: 'suma',
  },
  {
    id: 'oido',
    label: 'Oído de Mago',
    subtitle: 'En Aprendizaje · Grado 1 de 3 (Eco del Mago oral)',
    status: 'aprendizaje',
    x: 610,
    y: 515,
    gradosDone: 1,
    gradosTotal: 3,
    retoMode: 'oido',
  },
  {
    id: 'multiplicacion',
    label: 'Multiplicación Mágica',
    subtitle: 'Sellada · Se abre al dominar Escudo de Suma + Tablas I',
    status: 'sellada',
    x: 745,
    y: 382,
  },
  {
    id: 'repaso',
    label: 'Desafío de Repaso',
    subtitle: 'Opcional · Claro de luciérnagas al cierre de la Isla',
    status: 'repaso',
    x: 940,
    y: 530,
  },
  {
    id: 'jefe',
    label: 'Jefe Guardián',
    subtitle: 'Reto final en Grado alto · Otorga Varita Rúnica única',
    status: 'jefe',
    x: 1050,
    y: 315,
    retoMode: 'suma',
  },
];

export class IslandScene extends Phaser.Scene {
  private aprendiza!: AprendizaRig;
  private cuervo!: CuervoRig;
  private dino!: DinosaurioRig;
  private prereqLine!: Phaser.GameObjects.Graphics;
  private bannerCard!: Phaser.GameObjects.Container;

  constructor() {
    super('isla');
  }

  create(): void {
    ensureSharedTextures(this);
    const theme = getTheme();
    drawNocturnalBackdrop(this, theme, 1280, 720, true);

    // 1. Illustrated twilight tropical island environment (inspired by island-dinosaurios-concept.jpg)
    this.drawIslandEnvironment();

    // 2. Prerequisite indicator graphics (drawn gently when tapping a Sellada node)
    this.prereqLine = this.add.graphics().setDepth(28);

    // 3. Mission nodes along the winding trail
    for (const node of NODES) {
      this.drawMissionNode(node);
    }

    // 4. Boss Dinosaurio + overflowing chest of Estrellas Azules at the archway
    this.dino = new DinosaurioRig(this, 1045, 245, theme, 0.95);
    this.dino.setDepth(26);
    this.drawBlueStarChest(1168, 272);

    // 5. La Aprendiza & El Cuervo Guía positioned on active node (Escudo de Suma)
    this.aprendiza = new AprendizaRig(this, 415, 390, theme, 0.72);
    this.aprendiza.setDepth(35);
    this.cuervo = new CuervoRig(this, 474, 386, theme, 0.62);
    this.cuervo.setDepth(36);

    // 6. Header & contextual bottom banner
    this.add.text(28, 18, 'La Isla de los Dinosaurios Numéricos', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '25px',
      fontStyle: 'bold',
      color: theme.starBlueCss,
      stroke: theme.inkCss,
      strokeThickness: 5,
    });
    this.add.text(
      28,
      50,
      'Recorrido de Misiones · Toca una parada para moverte, ver Prerrequisitos o iniciar un Reto',
      {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '14px',
        color: theme.creamCss,
      }
    );

    createMagicButton(this, 1148, 38, 210, 40, '← Volver al Archipiélago', theme, {
      fill: 0x342b6e,
      fontSize: '14px',
      onClick: () => {
        protoState.scene = 'archipielago';
        notifyProtoState();
        this.scene.start('archipielago');
      },
    });

    this.bannerCard = this.add.container(640, 628).setDepth(55);
    this.renderBanner(NODES[1]);

    notifyProtoState('Isla de los Dinosaurios Numéricos · 3 estados de Habilidad visibles');
  }

  private drawIslandEnvironment(): void {
    const theme = getTheme();
    const g = this.add.graphics();
    const lw = theme.outlineWidth;

    // Distant twilight mountains & horizon water glow
    g.fillStyle(0x282766, 0.85);
    g.fillEllipse(650, 290, 900, 150);
    g.fillStyle(theme.water, 0.65);
    g.fillRect(0, 295, 1280, 425);

    // Sparkling starlight river curving under the stone bridge
    g.fillStyle(theme.starBlue, 0.2);
    g.fillEllipse(760, 460, 280, 110);
    g.fillEllipse(840, 580, 340, 120);

    // Left lush cliff & grassy island landmass
    g.fillStyle(theme.terracotta, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.fillRoundedRect(-40, 345, 760, 390, 80);
    g.strokeRoundedRect(-40, 345, 760, 390, 80);

    g.fillStyle(theme.jungleLeaf, 1);
    g.fillEllipse(340, 445, 780, 310);
    g.strokeEllipse(340, 445, 780, 310);
    g.fillStyle(theme.jungleLeafLight, 0.32);
    g.fillEllipse(300, 415, 580, 180);

    // Right elevated Jefe cliff across the river
    g.fillStyle(theme.terracotta, 1);
    g.fillRoundedRect(860, 240, 460, 480, 72);
    g.strokeRoundedRect(860, 240, 460, 480, 72);
    g.fillStyle(theme.jungleLeaf, 1);
    g.fillEllipse(1090, 325, 450, 200);
    g.strokeEllipse(1090, 325, 450, 200);

    // Cozy side clearing for optional Desafío de Repaso
    g.fillStyle(theme.jungleLeaf, 1);
    g.fillEllipse(940, 535, 230, 118);
    g.strokeEllipse(940, 535, 230, 118);

    // Winding warm cobblestone path connecting nodes
    const pathCurve = new Phaser.Curves.Spline([
      new Phaser.Math.Vector2(140, 590),
      new Phaser.Math.Vector2(205, 545),
      new Phaser.Math.Vector2(315, 485),
      new Phaser.Math.Vector2(415, 445),
      new Phaser.Math.Vector2(525, 495),
      new Phaser.Math.Vector2(610, 515),
      new Phaser.Math.Vector2(705, 435),
      new Phaser.Math.Vector2(745, 382),
    ]);
    g.lineStyle(42, theme.ink, 0.75);
    pathCurve.draw(g, 40);
    g.lineStyle(34, 0xcab596, 1);
    pathCurve.draw(g, 40);

    // Ancient stone arch bridge across the sparkling river
    g.fillStyle(theme.stone, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.beginPath();
    g.moveTo(740, 365);
    g.lineTo(955, 295);
    g.lineTo(980, 352);
    g.lineTo(765, 422);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Glowing cyan bridge runestones
    for (let i = 0; i < 4; i++) {
      const rx = 785 + i * 48;
      const ry = 376 - i * 16;
      g.fillStyle(theme.starBlue, 0.85);
      g.fillRoundedRect(rx - 10, ry - 6, 20, 12, 4);
    }

    // Monumental Boss / Jefe stone archway with cyan carved runes
    g.lineStyle(22, theme.ink, 1);
    g.beginPath();
    g.arc(1050, 255, 92, Math.PI, 0);
    g.strokePath();
    g.lineStyle(15, theme.stoneLight, 1);
    g.beginPath();
    g.arc(1050, 255, 92, Math.PI, 0);
    g.strokePath();
    // Archway pillars
    g.fillStyle(theme.stoneLight, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.fillRoundedRect(946, 248, 24, 64, 5);
    g.strokeRoundedRect(946, 248, 24, 64, 5);
    g.fillRoundedRect(1130, 248, 24, 64, 5);
    g.strokeRoundedRect(1130, 248, 24, 64, 5);
    // Glowing runes on archway
    for (const a of [Math.PI * 1.18, Math.PI * 1.35, Math.PI * 1.5, Math.PI * 1.65, Math.PI * 1.82]) {
      g.fillStyle(theme.starBlue, 0.95);
      g.fillCircle(1050 + Math.cos(a) * 92, 255 + Math.sin(a) * 92, 5.5);
    }

    // Stylized jungle trees & glowing lanterns
    this.drawJungleTree(g, 95, 345, theme);
    this.drawJungleTree(g, 255, 295, theme);
    this.drawJungleTree(g, 1215, 365, theme);
    this.drawLantern(g, 122, 475, theme);
    this.drawLantern(g, 520, 395, theme);

    // Bioluminescent twilight flowers
    for (const [fx, fy] of [
      [115, 565],
      [335, 555],
      [530, 560],
      [1190, 445],
    ]) {
      g.fillStyle(theme.starBlue, 0.75);
      g.fillCircle(fx, fy, 7);
      g.fillStyle(theme.cream, 1);
      g.fillCircle(fx, fy, 3);
    }
  }

  private drawJungleTree(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    theme: ReturnType<typeof getTheme>
  ): void {
    g.fillStyle(0x6e472f, 1);
    g.lineStyle(theme.outlineWidth, theme.ink, 1);
    g.fillRoundedRect(x - 14, y - 85, 28, 95, 8);
    g.strokeRoundedRect(x - 14, y - 85, 28, 95, 8);
    g.fillStyle(theme.jungleLeaf, 1);
    g.fillCircle(x, y - 108, 48);
    g.strokeCircle(x, y - 108, 48);
    g.fillCircle(x - 36, y - 86, 34);
    g.strokeCircle(x - 36, y - 86, 34);
    g.fillCircle(x + 36, y - 86, 34);
    g.strokeCircle(x + 36, y - 86, 34);
  }

  private drawLantern(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    theme: ReturnType<typeof getTheme>
  ): void {
    g.lineStyle(5, theme.ink, 1);
    g.lineBetween(x, y + 36, x, y - 18);
    g.lineBetween(x, y - 18, x + 16, y - 18);
    g.fillStyle(theme.firefly, 1);
    g.lineStyle(2.5, theme.ink, 1);
    g.fillRoundedRect(x + 9, y - 14, 14, 20, 4);
    g.strokeRoundedRect(x + 9, y - 14, 14, 20, 4);

    this.add
      .image(x + 16, y - 4, 'glow-dot')
      .setScale(1.6)
      .setTint(theme.firefly)
      .setAlpha(theme.glowAlpha)
      .setBlendMode('ADD');
  }

  private drawBlueStarChest(x: number, y: number): void {
    const theme = getTheme();
    const g = this.add.graphics().setDepth(27);
    g.fillStyle(0x9e6331, 1);
    g.lineStyle(theme.outlineWidth, theme.ink, 1);
    g.fillRoundedRect(x - 30, y - 18, 60, 38, 8);
    g.strokeRoundedRect(x - 30, y - 18, 60, 38, 8);
    g.lineStyle(3, theme.gold, 1);
    g.strokeRoundedRect(x - 27, y - 15, 54, 32, 6);
    drawFivePointStar(g, x - 12, y - 24, 12, 5.5, theme.starBlue, theme.ink, 2);
    drawFivePointStar(g, x + 6, y - 28, 14, 6.5, theme.starBlue, theme.ink, 2);
    drawFivePointStar(g, x + 20, y - 20, 10, 4.5, theme.starBlue, theme.ink, 2);
  }

  private drawMissionNode(node: MissionNode): void {
    const theme = getTheme();
    const container = this.add.container(node.x, node.y).setDepth(24);
    const g = this.add.graphics();
    const lw = theme.outlineWidth;

    let fill = theme.stoneLight;
    let ring = theme.gold;
    if (node.status === 'dominada') {
      fill = 0xf5d47a;
      ring = theme.gold;
    } else if (node.status === 'aprendizaje') {
      fill = 0xffe494;
      ring = theme.firefly;
    } else if (node.status === 'sellada') {
      fill = 0x5c5585;
      ring = theme.sealedLilac;
    } else if (node.status === 'repaso') {
      fill = 0x3b6e68;
      ring = theme.turquoise;
    } else if (node.status === 'jefe') {
      fill = 0x416ea6;
      ring = theme.starBlue;
    }

    // Soft ambient halo for active / completed / boss
    if (node.status === 'aprendizaje' || node.status === 'jefe') {
      const aura = this.add
        .image(0, 0, 'glow-dot')
        .setScale(2.4)
        .setTint(node.status === 'jefe' ? theme.starBlue : theme.firefly)
        .setAlpha(0.45)
        .setBlendMode('ADD');
      container.add(aura);
      this.tweens.add({
        targets: aura,
        scale: 3,
        alpha: 0.22,
        duration: 1300,
        yoyo: true,
        repeat: -1,
      });
    }

    // Circular stone pad
    g.fillStyle(fill, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.fillEllipse(0, 0, 88, 46);
    g.strokeEllipse(0, 0, 88, 46);
    g.lineStyle(3, ring, 0.95);
    g.strokeEllipse(0, 0, 72, 34);

    // Status emblem inside or floating above pad
    if (node.status === 'dominada') {
      const starGfx = this.add.graphics();
      drawFivePointStar(starGfx, 0, -28, 19, 8.5, theme.starBlue, theme.ink, 2.5);
      container.add(starGfx);
      this.tweens.add({ targets: starGfx, y: -7, duration: 1500, yoyo: true, repeat: -1 });
    } else if (node.status === 'sellada') {
      // Soft frosted lilac magic wax seal (never harsh red lock)
      g.fillStyle(theme.sealedLilac, 0.85);
      g.lineStyle(2.5, theme.ink, 1);
      g.fillCircle(0, -10, 14);
      g.strokeCircle(0, -10, 14);
      g.lineStyle(2, theme.cream, 0.9);
      g.strokeCircle(0, -10, 8);
    } else if (node.status === 'aprendizaje' && node.gradosTotal) {
      // Grado progress gems around front rim
      for (let i = 0; i < node.gradosTotal; i++) {
        const gx = -((node.gradosTotal - 1) * 14) / 2 + i * 14;
        const earned = i < (node.gradosDone ?? 0);
        g.fillStyle(earned ? theme.starBlue : 0x383666, 1);
        g.lineStyle(2, theme.ink, 1);
        g.fillCircle(gx, 18, 5);
        g.strokeCircle(gx, 18, 5);
      }
    } else if (node.status === 'repaso') {
      // Warm cozy campfire/firefly circle
      g.fillStyle(theme.firefly, 1);
      g.fillCircle(0, -8, 9);
    }

    const label = this.add
      .text(0, 34, node.label, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '13.5px',
        fontStyle: 'bold',
        color: node.status === 'sellada' ? theme.sealedLilacCss : theme.creamCss,
        stroke: theme.inkCss,
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    container.add([g, label]);
    container.setSize(96, 68);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerover', () => {
      this.tweens.add({ targets: container, scale: 1.08, duration: 100 });
    });
    container.on('pointerout', () => {
      this.tweens.add({ targets: container, scale: 1, duration: 100 });
    });
    container.on('pointerdown', () => this.onNodeTap(node));
  }

  private onNodeTap(node: MissionNode): void {
    const theme = getTheme();
    this.prereqLine.clear();
    this.renderBanner(node);

    if (node.status === 'sellada') {
      // Gently show soft dotted prerequisite link back to Escudo de Suma & Tablas I
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(node.x, node.y),
        new Phaser.Math.Vector2(540, 320),
        new Phaser.Math.Vector2(NODES[1].x, NODES[1].y)
      );
      const pts = curve.getSpacedPoints(18);
      this.prereqLine.fillStyle(theme.sealedLilac, 0.95);
      for (const p of pts) {
        this.prereqLine.fillCircle(p.x, p.y, 4);
      }
      this.cuervo.playHintPulse();
      notifyProtoState('Habilidad Sellada: muestra el Prerrequisito con suavidad (sin candados)');
      return;
    }

    // Move Aprendiza & Cuervo to the tapped node
    this.tweens.add({
      targets: this.aprendiza,
      x: node.x,
      y: node.y - 55,
      duration: 500,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: this.cuervo,
      x: node.x + 56,
      y: node.y - 58,
      duration: 540,
      ease: 'Sine.easeInOut',
    });

    if (node.status === 'jefe') {
      this.dino.celebrateHop();
    }
    notifyProtoState(`Parada seleccionada: ${node.label}`);
  }

  private renderBanner(node: MissionNode): void {
    this.bannerCard.removeAll(true);
    const theme = getTheme();
    const borderColor =
      node.status === 'sellada'
        ? theme.sealedLilac
        : node.status === 'dominada'
          ? theme.gold
          : theme.starBlue;

    const bg = this.add.graphics();
    bg.fillStyle(theme.panelBg, 0.94);
    bg.lineStyle(3, borderColor, 1);
    bg.fillRoundedRect(-330, -34, 660, 68, 18);
    bg.strokeRoundedRect(-330, -34, 660, 68, 18);

    const t = this.add.text(-306, -20, node.label, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: theme.creamCss,
    });
    const sub = this.add.text(-306, 5, node.subtitle, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13.5px',
      color: theme.sealedLilacCss,
    });
    this.bannerCard.add([bg, t, sub]);

    if (node.status !== 'sellada') {
      const btn = createMagicButton(this, 224, 0, 178, 44, 'Iniciar Misión ✨', theme, {
        fill: 0x226a99,
        border: theme.starBlue,
        fontSize: '15px',
        onClick: () => {
          protoState.activeRetoMode = node.retoMode ?? 'suma';
          protoState.scene = 'reto';
          notifyProtoState();
          this.scene.start('reto');
        },
      });
      this.bannerCard.add(btn);
    }
  }
}
