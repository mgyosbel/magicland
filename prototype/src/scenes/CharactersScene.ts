import Phaser from 'phaser';
import { AprendizaRig, BicicletaRig, CuervoRig } from '../art/characters';
import {
  applyVariantAtmosphere,
  createMagicButton,
  drawNocturnalBackdrop,
} from '../art/textures';
import { getTheme, notifyProtoState, protoState, WAND_OPTIONS } from '../theme';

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
    const theme = getTheme();
    drawNocturnalBackdrop(this, theme, 1280, 720, true);
    applyVariantAtmosphere(this, theme, 1280, 720);

    // Header
    this.add
      .text(32, 20, 'Taller del Club de la Varita · Personajes Ilustrados', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '25px',
        fontStyle: 'bold',
        color: theme.fireflyCss,
        stroke: theme.inkCss,
        strokeThickness: 5,
      })
      .setDepth(50);
    this.add
      .text(
        32,
        52,
        'Ilustraciones del concepto con animaciones procedurales, partículas y brillo en Phaser 3',
        {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '14px',
          color: theme.creamCss,
        }
      )
      .setDepth(50);

    // Three glowing rune pedestals
    const g = this.add.graphics().setDepth(5);
    for (const [px, py, rx, label] of [
      [255, 452, 132, 'La Aprendiza'],
      [635, 452, 122, 'El Cuervo Guía'],
      [1015, 452, 152, 'La Bicicleta Voladora'],
    ] as [number, number, number, string][]) {
      g.fillStyle(theme.panelBg, 0.72);
      g.lineStyle(3, theme.gold, 0.65);
      g.fillEllipse(px, py, rx * 2, 46);
      g.strokeEllipse(px, py, rx * 2, 46);
      this.add
        .text(px, py + 40, label, {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: theme.creamCss,
          stroke: theme.inkCss,
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(20);
    }

    // Real concept-art character sprites with procedural Phaser animations
    this.aprendiza = new AprendizaRig(this, 255, 446, theme, 0.54).setDepth(25);
    this.cuervo = new CuervoRig(this, 635, 434, theme, 0.72).setDepth(25);
    this.bici = new BicicletaRig(this, 1015, 326, theme, 0.76).setDepth(25);

    // Live firefly sparkle trail streaming behind the illustrated Bicicleta Voladora
    this.bikeTrail = this.add.particles(0, 0, 'glow-dot', {
      follow: this.bici,
      followOffset: { x: 108, y: 42 },
      speedX: { min: 18, max: 56 },
      speedY: { min: -16, max: 14 },
      scale: { start: 0.36, end: 0 },
      alpha: { start: 0.85, end: 0 },
      lifespan: 960,
      frequency: 55,
      tint: [protoState.bikeTrailBlue ? theme.starBlue : theme.firefly, theme.cream],
      blendMode: 'ADD',
    });
    this.bikeTrail.setDepth(22);

    this.feedbackText = this.add
      .text(640, 96, 'Prueba las animaciones procedurales y brillos mágicos de Accesorios', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: theme.starBlueCss,
      })
      .setOrigin(0.5)
      .setDepth(50);

    this.buildControlsPanel();
    notifyProtoState('Personajes ilustrados · Sprites del concepto + animación procedural');
  }

  private buildControlsPanel(): void {
    const theme = getTheme();
    const panel = this.add.graphics().setDepth(48);
    panel.fillStyle(theme.panelBg, 0.92);
    panel.lineStyle(3, theme.panelBorder, 0.88);
    panel.fillRoundedRect(46, 525, 1188, 122, 20);
    panel.strokeRoundedRect(46, 525, 1188, 122, 20);

    const wand = WAND_OPTIONS[protoState.wandIndex % WAND_OPTIONS.length];
    const rowY = 586;

    createMagicButton(this, 185, rowY, 224, 52, '✨ Lanzar Hechizo', theme, {
      fill: 0x226a99,
      border: theme.starBlue,
      fontSize: '16px',
      onClick: () => {
        this.aprendiza.playSpellCast();
        this.setFeedback('Acierto: destello de varita y partículas cálidas sobre la ilustración');
      },
    }).setDepth(52);

    createMagicButton(this, 425, rowY, 224, 52, '🐦 Pista del Cuervo', theme, {
      fill: 0x6b4d2a,
      border: theme.firefly,
      fontSize: '16px',
      onClick: () => {
        this.cuervo.playHintPulse();
        this.setFeedback('Cuervo Guía: halo ámbar cálido y salto de apoyo amable');
      },
    }).setDepth(52);

    createMagicButton(this, 665, rowY, 224, 52, '💜 Fallo Amable (Puf)', theme, {
      fill: 0x4b3e7d,
      border: theme.sealedLilac,
      fontSize: '16px',
      onClick: () => {
        this.aprendiza.playGentlePuff();
        this.cuervo.playHintPulse();
        this.setFeedback('Confianza protegida: puf lila suave + pista del Cuervo sin castigo');
      },
    }).setDepth(52);

    createMagicButton(this, 905, rowY, 224, 52, `Varita: ${wand.label}`, theme, {
      fill: 0x2f4378,
      border: wand.gem,
      fontSize: '14.5px',
      onClick: () => {
        protoState.wandIndex = (protoState.wandIndex + 1) % WAND_OPTIONS.length;
        this.aprendiza.applyAccessories(theme);
        this.scene.restart();
      },
    }).setDepth(52);

    createMagicButton(
      this,
      1128,
      rowY,
      180,
      52,
      protoState.bikeTrailBlue ? 'Estela: Celeste' : 'Estela: Oro',
      theme,
      {
        fill: 0x3b357d,
        border: protoState.bikeTrailBlue ? theme.starBlue : theme.firefly,
        fontSize: '15px',
        onClick: () => {
          protoState.bikeTrailBlue = !protoState.bikeTrailBlue;
          this.bici.applyTrailColor(theme);
          this.bikeTrail.setParticleTint([
            protoState.bikeTrailBlue ? theme.starBlue : theme.firefly,
            theme.cream,
          ]);
          this.scene.restart();
        },
      }
    ).setDepth(52);
  }

  private setFeedback(msg: string): void {
    this.feedbackText.setText(msg);
    notifyProtoState(msg);
  }
}
