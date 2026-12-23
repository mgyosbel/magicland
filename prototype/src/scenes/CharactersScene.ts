import Phaser from 'phaser';
import { AprendizaRig, BicicletaRig, CuervoRig } from '../art/characters';
import { createMagicButton, drawNocturnalBackdrop, ensureSharedTextures } from '../art/textures';
import {
  CAPE_OPTIONS,
  ExpressionKey,
  getTheme,
  HAIR_COLORS,
  HAT_OPTIONS,
  notifyProtoState,
  protoState,
  SKIN_TONES,
  WAND_OPTIONS,
} from '../theme';

export class CharactersScene extends Phaser.Scene {
  private aprendiza!: AprendizaRig;
  private cuervo!: CuervoRig;
  private bici!: BicicletaRig;
  private feedbackText!: Phaser.GameObjects.Text;
  private bikeTrail!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super('personajes');
  }

  create(): void {
    ensureSharedTextures(this);
    const theme = getTheme();
    drawNocturnalBackdrop(this, theme, 1280, 720, true);

    // Header
    this.add.text(32, 22, 'Taller del Club de la Varita · Personajes y Accesorios', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '25px',
      fontStyle: 'bold',
      color: theme.fireflyCss,
      stroke: theme.inkCss,
      strokeThickness: 5,
    });
    this.add.text(
      32,
      54,
      'Prueba capas modulares, animaciones procedurales y Accesorios en tiempo real',
      {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '14px',
        color: theme.creamCss,
      }
    );

    // Three cozy spotlight pedestals
    const g = this.add.graphics();
    for (const [px, py, rx, label] of [
      [250, 425, 130, 'La Aprendiza'],
      [620, 425, 115, 'El Cuervo Guía'],
      [1010, 425, 145, 'La Bicicleta Voladora'],
    ] as [number, number, number, string][]) {
      g.fillStyle(theme.panelBg, 0.72);
      g.lineStyle(3, theme.gold, 0.55);
      g.fillEllipse(px, py, rx * 2, 46);
      g.strokeEllipse(px, py, rx * 2, 46);
      this.add
        .text(px, py + 42, label, {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: theme.creamCss,
          stroke: theme.inkCss,
          strokeThickness: 4,
        })
        .setOrigin(0.5);
    }

    // Cozy mossy branch for Cuervo Guía
    g.fillStyle(0x6b4b34, 1);
    g.lineStyle(theme.outlineWidth, theme.ink, 1);
    g.fillRoundedRect(548, 360, 145, 16, 8);
    g.strokeRoundedRect(548, 360, 145, 16, 8);
    g.fillStyle(theme.jungleLeafLight, 1);
    g.fillEllipse(564, 355, 22, 10);
    g.fillEllipse(670, 358, 28, 12);

    // Instantiate the 3 modular Phaser rigs
    this.aprendiza = new AprendizaRig(this, 250, 310, theme, 1.5);
    this.cuervo = new CuervoRig(this, 622, 314, theme, 1.45);
    this.bici = new BicicletaRig(this, 1010, 330, theme, 1.45);

    this.tweens.add({
      targets: this.bici,
      y: 318,
      duration: 1700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.bikeTrail = this.add.particles(0, 0, 'glow-dot', {
      follow: this.bici,
      followOffset: { x: 64, y: 18 },
      speedX: { min: 20, max: 58 },
      speedY: { min: -16, max: 16 },
      scale: { start: 0.35, end: 0 },
      alpha: { start: 0.85, end: 0 },
      lifespan: 950,
      frequency: 65,
      tint: [protoState.bikeTrailBlue ? theme.starBlue : theme.firefly, theme.cream],
      blendMode: 'ADD',
    });

    // Feedback caption
    this.feedbackText = this.add
      .text(640, 104, 'Haz clic en las opciones de abajo para personalizar y probar animaciones', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: theme.starBlueCss,
      })
      .setOrigin(0.5);

    this.buildControlsPanel();
    notifyProtoState('Taller de Personajes · Personalización de Perfil + Accesorios');
  }

  private buildControlsPanel(): void {
    const theme = getTheme();
    const panel = this.add.graphics();
    panel.fillStyle(theme.panelBg, 0.92);
    panel.lineStyle(3, theme.panelBorder, 0.85);
    panel.fillRoundedRect(36, 495, 1208, 165, 20);
    panel.strokeRoundedRect(36, 495, 1208, 165, 20);

    // Row 1: Perfil & Accesorios
    const row1Y = 538;
    const hat = HAT_OPTIONS[protoState.hatIndex % HAT_OPTIONS.length];
    const cape = CAPE_OPTIONS[protoState.capeIndex % CAPE_OPTIONS.length];
    const wand = WAND_OPTIONS[protoState.wandIndex % WAND_OPTIONS.length];

    createMagicButton(this, 130, row1Y, 155, 42, 'Cambiar Piel', theme, {
      fontSize: '14px',
      onClick: () => {
        protoState.skinIndex = (protoState.skinIndex + 1) % SKIN_TONES.length;
        this.aprendiza.redraw();
        this.setFeedback('Tono de piel actualizado (personalización libre del Perfil)');
      },
    });

    createMagicButton(this, 295, row1Y, 155, 42, 'Cambiar Pelo', theme, {
      fontSize: '14px',
      onClick: () => {
        protoState.hairColorIndex = (protoState.hairColorIndex + 1) % HAIR_COLORS.length;
        this.aprendiza.redraw();
        this.setFeedback('Color de pelo actualizado');
      },
    });

    createMagicButton(this, 495, row1Y, 220, 42, `Sombrero: ${hat.label}`, theme, {
      fill: 0x3b357d,
      fontSize: '13.5px',
      onClick: () => {
        protoState.hatIndex = (protoState.hatIndex + 1) % HAT_OPTIONS.length;
        this.scene.restart();
      },
    });

    createMagicButton(this, 730, row1Y, 220, 42, `Capa: ${cape.label}`, theme, {
      fill: 0x3b357d,
      fontSize: '13.5px',
      onClick: () => {
        protoState.capeIndex = (protoState.capeIndex + 1) % CAPE_OPTIONS.length;
        this.scene.restart();
      },
    });

    createMagicButton(this, 965, row1Y, 220, 42, `Varita: ${wand.label}`, theme, {
      fill: 0x265b80,
      border: theme.starBlue,
      fontSize: '13.5px',
      onClick: () => {
        protoState.wandIndex = (protoState.wandIndex + 1) % WAND_OPTIONS.length;
        this.scene.restart();
      },
    });

    createMagicButton(this, 1155, row1Y, 136, 42, protoState.bikeWings ? 'Alas: Sí' : 'Alas: No', theme, {
      fill: 0x57407a,
      fontSize: '13.5px',
      onClick: () => {
        protoState.bikeWings = !protoState.bikeWings;
        this.bici.redraw();
        this.scene.restart();
      },
    });

    // Row 2: Expressions & Procedural Animation Demos
    const row2Y = 608;
    const expressions: { key: ExpressionKey; label: string }[] = [
      { key: 'curiosa', label: 'Curiosa' },
      { key: 'pensando', label: 'Pensando' },
      { key: 'celebrando', label: 'Celebrando' },
      { key: 'escuchando', label: 'Oído de Mago' },
    ];

    expressions.forEach((ex, i) => {
      createMagicButton(this, 126 + i * 145, row2Y, 134, 42, ex.label, theme, {
        fill: protoState.expression === ex.key ? 0x4f4399 : 0x282a5e,
        border: protoState.expression === ex.key ? theme.firefly : theme.sealedLilac,
        fontSize: '13.5px',
        onClick: () => {
          this.aprendiza.setExpression(ex.key);
          this.setFeedback(`Expresión de la Aprendiza: ${ex.label}`);
        },
      });
    });

    createMagicButton(this, 735, row2Y, 164, 42, '✨ Lanzar Hechizo', theme, {
      fill: 0x256b8f,
      border: theme.starBlue,
      fontSize: '14px',
      onClick: () => {
        this.aprendiza.playSpellCast();
        this.setFeedback('Acierto: destello cálido de varita sin estrés');
      },
    });

    createMagicButton(this, 914, row2Y, 168, 42, '🐦 Pista del Cuervo', theme, {
      fill: 0x6b4d2a,
      border: theme.firefly,
      fontSize: '14px',
      onClick: () => {
        this.aprendiza.playGentlePuff();
        this.cuervo.playHintPulse();
        this.setFeedback('Confianza protegida: puf lila suave + pista amable del Cuervo Guía');
      },
    });

    createMagicButton(this, 1110, row2Y, 198, 42, protoState.bikeTrailBlue ? 'Estela: Celeste' : 'Estela: Luciérnaga', theme, {
      fill: 0x3b357d,
      fontSize: '13.5px',
      onClick: () => {
        protoState.bikeTrailBlue = !protoState.bikeTrailBlue;
        this.bici.redraw();
        this.bikeTrail.setParticleTint([
          protoState.bikeTrailBlue ? theme.starBlue : theme.firefly,
          theme.cream,
        ]);
        this.scene.restart();
      },
    });
  }

  private setFeedback(msg: string): void {
    this.feedbackText.setText(msg);
    notifyProtoState(msg);
  }
}
