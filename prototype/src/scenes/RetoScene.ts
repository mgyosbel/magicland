import Phaser from 'phaser';
import { AprendizaRig, CuervoRig, DinosaurioRig } from '../art/characters';
import {
  createMagicButton,
  drawFivePointStar,
  drawNocturnalBackdrop,
  ensureSharedTextures,
} from '../art/textures';
import { getTheme, notifyProtoState, protoState } from '../theme';

interface SumChallenge {
  a: number;
  b: number;
  hint: string;
}

const SUM_CHALLENGES: SumChallenge[] = [
  { a: 247, b: 135, hint: 'Pista del Cuervo: empieza por las unidades (7 + 5 = 12, ¡nos llevamos 1 a las decenas!).' },
  { a: 318, b: 246, hint: 'Pista del Cuervo: 8 + 6 = 14. Pon 4 en unidades y lleva 1 a las decenas.' },
  { a: 452, b: 129, hint: 'Pista del Cuervo: 2 + 9 = 11, ¡sube 1 a las decenas y suma con calma!' },
];

const OIDO_NUMBERS = [235, 492, 1987, 74];

export class RetoScene extends Phaser.Scene {
  private aprendiza!: AprendizaRig;
  private cuervo!: CuervoRig;
  private dino!: DinosaurioRig;
  private bridgeStonesGfx!: Phaser.GameObjects.Graphics;
  private hintText!: Phaser.GameObjects.Text;
  private inputText!: Phaser.GameObjects.Text;
  private carryBtnLabels: Phaser.GameObjects.Text[] = [];
  private carryState = [false, false];
  private entered = '';
  private solvedCount = 0;
  private challengeIdx = 0;
  private ecoRings!: Phaser.GameObjects.Graphics;
  private starCounterText!: Phaser.GameObjects.Text;
  private progressDotsGfx!: Phaser.GameObjects.Graphics;

  constructor() {
    super('reto');
  }

  create(): void {
    ensureSharedTextures(this);
    const theme = getTheme();
    this.entered = '';
    this.carryState = [false, false];
    this.carryBtnLabels = [];

    drawNocturnalBackdrop(this, theme, 1280, 720, true);

    // 1. Top light HUD (no timer, no lives!)
    this.buildTopHud();

    // 2. Left side (~45%): Live integrated island bridge scene
    this.buildLiveStage();

    // 3. Right side (~55%): High-contrast tactile Mecánica board
    this.buildMecanicaBoard();

    notifyProtoState(
      protoState.activeRetoMode === 'suma'
        ? 'Reto integrado · Escudo de Suma (vertical 3 cifras con llevadas)'
        : 'Reto integrado · Oído de Mago (Eco del Mago oral sin lápiz)'
    );
  }

  private buildTopHud(): void {
    const theme = getTheme();
    createMagicButton(this, 108, 38, 170, 40, '← Volver a la Isla', theme, {
      fill: 0x342b6e,
      fontSize: '14px',
      onClick: () => {
        protoState.scene = 'isla';
        notifyProtoState();
        this.scene.start('isla');
      },
    });

    // Mission progress beads (3-5 brief Retos, zero timer, zero lives)
    this.add
      .text(320, 26, 'Retos de la Misión:', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: theme.creamCss,
      })
      .setOrigin(0, 0.5);
    this.progressDotsGfx = this.add.graphics();
    this.redrawProgressBeads();

    // Mode toggle inside prototype (Escudo de Suma vs Oído de Mago)
    createMagicButton(
      this,
      795,
      38,
      200,
      38,
      protoState.activeRetoMode === 'suma' ? 'Cambiar a Oído de Mago' : 'Cambiar a Escudo de Suma',
      theme,
      {
        fill: 0x3b357d,
        border: theme.starBlue,
        fontSize: '13.5px',
        onClick: () => {
          protoState.activeRetoMode = protoState.activeRetoMode === 'suma' ? 'oido' : 'suma';
          this.scene.restart();
        },
      }
    );

    // Estrellas Azules pill
    const pill = this.add.graphics();
    pill.fillStyle(theme.panelBg, 0.9);
    pill.lineStyle(2.5, theme.starBlue, 1);
    pill.fillRoundedRect(1080, 18, 165, 40, 20);
    pill.strokeRoundedRect(1080, 18, 165, 40, 20);
    drawFivePointStar(pill, 1108, 38, 12, 5.5, theme.starBlue, theme.ink, 2);
    this.starCounterText = this.add.text(1132, 27, `${protoState.starsBlue} Azules`, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      color: theme.starBlueCss,
    });
  }

  private redrawProgressBeads(): void {
    const theme = getTheme();
    const g = this.progressDotsGfx;
    g.clear();
    for (let i = 0; i < 4; i++) {
      const x = 472 + i * 32;
      const done = i < this.solvedCount;
      g.fillStyle(done ? theme.starBlue : 0x343269, 1);
      g.lineStyle(2.5, done ? theme.firefly : theme.sealedLilac, 1);
      g.fillCircle(x, 28, 9);
      g.strokeCircle(x, 28, 9);
    }
  }

  private buildLiveStage(): void {
    const theme = getTheme();
    const g = this.add.graphics();
    const lw = theme.outlineWidth;

    // Stage framing card (soft storybook window on the left)
    g.fillStyle(theme.water, 0.52);
    g.fillRoundedRect(28, 86, 560, 560, 24);
    g.lineStyle(3, theme.gold, 0.45);
    g.strokeRoundedRect(28, 86, 560, 560, 24);

    // Left bank & right bank inside stage
    g.fillStyle(theme.jungleLeaf, 1);
    g.lineStyle(lw, theme.ink, 1);
    g.fillRoundedRect(32, 415, 195, 226, 28);
    g.strokeRoundedRect(32, 415, 195, 226, 28);
    g.fillRoundedRect(408, 395, 176, 246, 28);
    g.strokeRoundedRect(408, 395, 176, 246, 28);

    // Stone bridge frame between banks
    g.fillStyle(theme.stone, 0.85);
    g.fillRoundedRect(205, 442, 215, 42, 10);
    g.strokeRoundedRect(205, 442, 215, 42, 10);

    // Dynamic glowing bridge runestones (light up as Retos are solved!)
    this.bridgeStonesGfx = this.add.graphics();
    this.redrawBridgeStones();

    // Characters integrated directly in the living scene
    this.aprendiza = new AprendizaRig(this, 128, 378, theme, 1.02);
    this.cuervo = new CuervoRig(this, 192, 294, theme, 0.82);
    this.dino = new DinosaurioRig(this, 495, 368, theme, 0.92);

    // If Oído de Mago, draw floating glowing Eco del Mago runic bell above bridge
    if (protoState.activeRetoMode === 'oido') {
      this.ecoRings = this.add.graphics();
      const bell = this.add.graphics();
      bell.fillStyle(theme.starBlue, 0.9);
      bell.lineStyle(3, theme.ink, 1);
      bell.fillCircle(312, 215, 34);
      bell.strokeCircle(312, 215, 34);
      drawFivePointStar(bell, 312, 215, 16, 7.5, theme.cream, theme.ink, 2);
      this.aprendiza.setExpression('escuchando');
    }

    // Friendly Cuervo Guía hint speech bubble at bottom of stage
    const bubble = this.add.graphics();
    bubble.fillStyle(theme.panelBg, 0.94);
    bubble.lineStyle(2.5, theme.firefly, 0.9);
    bubble.fillRoundedRect(46, 540, 524, 88, 16);
    bubble.strokeRoundedRect(46, 540, 524, 88, 16);

    this.hintText = this.add.text(
      66,
      556,
      protoState.activeRetoMode === 'suma'
        ? '🐦 Cuervo Guía: ¡Enciende las piedras del puente resolviendo la suma con calma!'
        : '🐦 Cuervo Guía: Pulsa el Eco del Mago para escuchar el número y escríbelo sin lápiz.',
      {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '15px',
        color: theme.creamCss,
        wordWrap: { width: 486 },
      }
    );
  }

  private redrawBridgeStones(): void {
    const theme = getTheme();
    const g = this.bridgeStonesGfx;
    g.clear();
    for (let i = 0; i < 4; i++) {
      const x = 222 + i * 48;
      const lit = i < this.solvedCount;
      g.fillStyle(lit ? theme.starBlue : 0x3b3d69, 1);
      g.lineStyle(2.5, lit ? theme.cream : theme.ink, 1);
      g.fillRoundedRect(x, 450, 36, 24, 6);
      g.strokeRoundedRect(x, 450, 36, 24, 6);
    }
  }

  private buildMecanicaBoard(): void {
    const theme = getTheme();
    const g = this.add.graphics();
    g.fillStyle(theme.panelBg, 0.95);
    g.lineStyle(3.5, theme.panelBorder, 0.95);
    g.fillRoundedRect(618, 86, 634, 560, 24);
    g.strokeRoundedRect(618, 86, 634, 560, 24);

    if (protoState.activeRetoMode === 'suma') {
      this.buildVerticalSumBoard();
    } else {
      this.buildOidoMagoBoard();
    }
  }

  private buildVerticalSumBoard(): void {
    const theme = getTheme();
    const ch = SUM_CHALLENGES[this.challengeIdx % SUM_CHALLENGES.length];

    this.add
      .text(935, 118, 'Escudo de Suma · Grado 2', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: theme.fireflyCss,
      })
      .setOrigin(0.5);

    // Column headers: C · D · U
    const colX = [855, 935, 1015];
    ['C', 'D', 'U'].forEach((c, idx) => {
      this.add
        .text(colX[idx], 152, c, {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: theme.starBlueCss,
        })
        .setOrigin(0.5);
    });

    // Optional carry annotation boxes above C and D (per requirements!)
    [0, 1].forEach((idx) => {
      const bx = colX[idx];
      const by = 186;
      const box = this.add.container(bx, by);
      const bg = this.add.graphics();
      const redrawCarry = () => {
        bg.clear();
        bg.fillStyle(this.carryState[idx] ? theme.starBlue : 0x303269, 0.9);
        bg.lineStyle(2, theme.firefly, 0.85);
        bg.fillRoundedRect(-20, -16, 40, 32, 8);
        bg.strokeRoundedRect(-20, -16, 40, 32, 8);
      };
      redrawCarry();
      const lbl = this.add
        .text(0, 0, '+1?', {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: theme.creamCss,
        })
        .setOrigin(0.5);
      this.carryBtnLabels.push(lbl);
      box.add([bg, lbl]);
      box.setSize(40, 32).setInteractive({ useHandCursor: true });
      box.on('pointerdown', () => {
        this.carryState[idx] = !this.carryState[idx];
        redrawCarry();
        lbl.setText(this.carryState[idx] ? '+1' : '+1?');
      });
    });

    // Aligned 3-digit numbers
    const drawDigits = (num: number, y: number, prefix = '') => {
      const s = String(num).padStart(3, ' ');
      if (prefix) {
        this.add
          .text(780, y, prefix, {
            fontFamily: 'Trebuchet MS, sans-serif',
            fontSize: '42px',
            fontStyle: 'bold',
            color: theme.fireflyCss,
          })
          .setOrigin(0.5);
      }
      for (let i = 0; i < 3; i++) {
        this.add
          .text(colX[i], y, s[i], {
            fontFamily: 'Trebuchet MS, sans-serif',
            fontSize: '44px',
            fontStyle: 'bold',
            color: theme.creamCss,
          })
          .setOrigin(0.5);
      }
    };

    drawDigits(ch.a, 234);
    drawDigits(ch.b, 286, '+');

    // Horizontal sum bar + result box
    const line = this.add.graphics();
    line.lineStyle(4, theme.gold, 1);
    line.lineBetween(790, 318, 1065, 318);
    line.fillStyle(0x16183b, 1);
    line.lineStyle(3, theme.starBlue, 1);
    line.fillRoundedRect(810, 330, 250, 56, 14);
    line.strokeRoundedRect(810, 330, 250, 56, 14);

    this.inputText = this.add
      .text(935, 358, '___', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '40px',
        fontStyle: 'bold',
        color: theme.starBlueCss,
        letterSpacing: 16,
      })
      .setOrigin(0.5);

    this.buildTactileKeypad(424, () => this.checkAnswer(ch.a + ch.b, ch.hint));
  }

  private buildOidoMagoBoard(): void {
    const theme = getTheme();
    const targetNum = OIDO_NUMBERS[this.challengeIdx % OIDO_NUMBERS.length];

    this.add
      .text(935, 122, 'Oído de Mago · Eco del Mago', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: theme.starBlueCss,
      })
      .setOrigin(0.5);

    createMagicButton(this, 935, 206, 330, 66, '🔊 Escuchar al Eco del Mago', theme, {
      fill: 0x226a99,
      border: theme.starBlue,
      fontSize: '19px',
      onClick: () => this.speakNumber(targetNum),
    });

    this.add
      .text(935, 266, `(Ayuda visual del prototipo: número dictado = ${targetNum})`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '13px',
        color: theme.sealedLilacCss,
      })
      .setOrigin(0.5);

    const box = this.add.graphics();
    box.fillStyle(0x16183b, 1);
    box.lineStyle(3, theme.starBlue, 1);
    box.fillRoundedRect(790, 304, 290, 62, 16);
    box.strokeRoundedRect(790, 304, 290, 62, 16);

    this.inputText = this.add
      .text(935, 335, '____', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: theme.fireflyCss,
        letterSpacing: 12,
      })
      .setOrigin(0.5);

    this.buildTactileKeypad(424, () =>
      this.checkAnswer(
        targetNum,
        'Pista del Cuervo: vuelve a pulsar el Eco del Mago y escucha cuántas cifras suenan.'
      )
    );
  }

  private speakNumber(num: number): void {
    const theme = getTheme();
    this.aprendiza.setExpression('escuchando');
    // Visual concentric cyan ripples on the Eco bell
    if (this.ecoRings) {
      let radius = 34;
      this.time.addEvent({
        delay: 40,
        repeat: 12,
        callback: () => {
          radius += 6;
          this.ecoRings.clear();
          this.ecoRings.lineStyle(3, theme.starBlue, Math.max(0, 1 - radius / 120));
          this.ecoRings.strokeCircle(312, 215, radius);
        },
      });
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(num));
      u.lang = 'es-ES';
      u.rate = 0.88;
      window.speechSynthesis.speak(u);
    }
    this.hintText.setText('🔊 El Eco del Mago susurra el número... ¡escríbelo en el teclado mágico!');
  }

  private buildTactileKeypad(startY: number, onConfirm: () => void): void {
    const theme = getTheme();
    const keys = [
      ['1', '2', '3', '4', '5'],
      ['6', '7', '8', '9', '0'],
    ];

    keys.forEach((row, rIdx) => {
      row.forEach((digit, cIdx) => {
        createMagicButton(this, 735 + cIdx * 100, startY + rIdx * 72, 84, 58, digit, theme, {
          fill: 0x313673,
          border: theme.sealedLilac,
          fontSize: '26px',
          onClick: () => {
            if (this.entered.length < 4) {
              this.entered += digit;
              this.inputText.setText(this.entered);
            }
          },
        });
      });
    });

    createMagicButton(this, 785, startY + 148, 184, 56, '⌫ Borrar', theme, {
      fill: 0x4a3d73,
      border: theme.sealedLilac,
      fontSize: '18px',
      onClick: () => {
        this.entered = this.entered.slice(0, -1);
        this.inputText.setText(this.entered || '___');
      },
    });

    createMagicButton(this, 1035, startY + 148, 286, 56, '✨ Lanzar Hechizo', theme, {
      fill: 0x22788f,
      border: theme.firefly,
      fontSize: '20px',
      onClick: onConfirm,
    });
  }

  private checkAnswer(expected: number, hint: string): void {
    const val = Number(this.entered);
    if (this.entered && val === expected) {
      this.solvedCount = Math.min(4, this.solvedCount + 1);
      protoState.starsBlue += 1;
      this.starCounterText.setText(`${protoState.starsBlue} Azules`);
      this.redrawProgressBeads();
      this.redrawBridgeStones();
      this.aprendiza.playSpellCast();
      this.dino.celebrateHop();
      this.hintText.setText('✨ ¡Genial! Tu hechizo iluminó una piedra del puente y ganaste una Estrella Azul.');
      notifyProtoState(`¡Acierto! +1 Estrella Azul (total ${protoState.starsBlue})`);

      this.time.delayedCall(1250, () => {
        this.challengeIdx += 1;
        this.scene.restart();
      });
    } else {
      // Confianza protegida: never lose stars, gentle lilac puff + warm Cuervo hint
      this.aprendiza.playGentlePuff();
      this.cuervo.playHintPulse();
      this.hintText.setText(`🐦 ${hint}`);
      notifyProtoState('Confianza protegida: puf lila suave y pista del Cuervo Guía (sin penalización)');
    }
  }
}
