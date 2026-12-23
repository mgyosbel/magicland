import Phaser from 'phaser';
import { AprendizaRig, CuervoRig } from '../art/characters';
import {
  addAmbientFireflies,
  applyVariantAtmosphere,
  createMagicButton,
  drawFivePointStar,
  drawNocturnalBackdrop,
} from '../art/textures';
import { getTheme, notifyProtoState, protoState } from '../theme';

interface SumChallenge {
  a: number;
  b: number;
  hint: string;
}

const SUM_CHALLENGES: SumChallenge[] = [
  {
    a: 247,
    b: 135,
    hint: 'Pista del Cuervo: empieza por las unidades (7 + 5 = 12, ¡nos llevamos 1 a las decenas!).',
  },
  {
    a: 318,
    b: 246,
    hint: 'Pista del Cuervo: 8 + 6 = 14. Pon 4 en unidades y lleva 1 a las decenas.',
  },
  {
    a: 452,
    b: 129,
    hint: 'Pista del Cuervo: 2 + 9 = 11, ¡sube 1 a las decenas y suma con calma!',
  },
];

const OIDO_NUMBERS = [235, 492, 1987, 74];

// Bridge stone rune coordinates aligned along the painted stone bridge in reto-stage-bg.jpg
const BRIDGE_RUNES = [
  { x: 256, y: 398 },
  { x: 304, y: 382 },
  { x: 354, y: 374 },
  { x: 404, y: 376 },
];

export class RetoScene extends Phaser.Scene {
  private aprendiza!: AprendizaRig;
  private cuervo!: CuervoRig;
  private bridgeStonesGfx!: Phaser.GameObjects.Graphics;
  private hintText!: Phaser.GameObjects.Text;
  private inputText?: Phaser.GameObjects.Text;
  private sumSlots: [string, string, string] = ['', '', ''];
  private activeSumCol = 2; // Right-to-left: 2 = U, 1 = D, 0 = C
  private sumSlotBgs: Phaser.GameObjects.Graphics[] = [];
  private sumSlotTexts: Phaser.GameObjects.Text[] = [];
  private colHeaderTexts: Phaser.GameObjects.Text[] = [];
  private activeColBand?: Phaser.GameObjects.Graphics;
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
    const theme = getTheme();
    this.entered = '';
    this.sumSlots = ['', '', ''];
    this.activeSumCol = 2;
    this.sumSlotBgs = [];
    this.sumSlotTexts = [];
    this.colHeaderTexts = [];
    this.activeColBand = undefined;
    this.inputText = undefined;
    this.carryState = [false, false];

    drawNocturnalBackdrop(this, theme, 1280, 720, false);

    // 1. Top light HUD (no timer, no lives!)
    this.buildTopHud();

    // 2. Left side (~45%): Illustrated twilight bridge stage with real Aprendiza & Cuervo sprites
    this.buildLiveStage();

    // 3. Right side (~55%): High-contrast tactile Mecánica board
    this.buildMecanicaBoard();

    addAmbientFireflies(this, theme, 1280, 720, 44);
    applyVariantAtmosphere(this, theme, 1280, 720);

    notifyProtoState(
      protoState.activeRetoMode === 'suma'
        ? 'Reto integrado · Escudo de Suma sobre escena ilustrada'
        : 'Reto integrado · Oído de Mago (Eco del Mago oral)'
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
    }).setDepth(55);

    this.add
      .text(286, 38, 'Retos de la Misión:', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '14.5px',
        fontStyle: 'bold',
        color: theme.creamCss,
      })
      .setOrigin(0, 0.5)
      .setDepth(55);
    this.progressDotsGfx = this.add.graphics().setDepth(55);
    this.redrawProgressBeads();

    createMagicButton(
      this,
      785,
      38,
      212,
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
    ).setDepth(55);

    const pill = this.add.graphics().setDepth(55);
    pill.fillStyle(theme.panelBg, 0.92);
    pill.lineStyle(2.5, theme.starBlue, 1);
    pill.fillRoundedRect(1080, 18, 168, 40, 20);
    pill.strokeRoundedRect(1080, 18, 168, 40, 20);
    drawFivePointStar(pill, 1108, 38, 12, 5.5, theme.starBlue, theme.ink, 2);
    this.starCounterText = this.add
      .text(1132, 27, `${protoState.starsBlue} Azules`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: theme.starBlueCss,
      })
      .setDepth(56);
  }

  private redrawProgressBeads(): void {
    const theme = getTheme();
    const g = this.progressDotsGfx;
    g.clear();
    for (let i = 0; i < 4; i++) {
      const x = 446 + i * 32;
      const done = i < this.solvedCount;
      g.fillStyle(done ? theme.starBlue : 0x343269, 1);
      g.lineStyle(2.5, done ? theme.firefly : theme.sealedLilac, 1);
      g.fillCircle(x, 38, 9);
      g.strokeCircle(x, 38, 9);
    }
  }

  private buildLiveStage(): void {
    const theme = getTheme();

    // Masked rounded storybook window showing the painted stone bridge, glowing archway & triceratops
    const stageImg = this.add
      .image(308, 366, 'reto-stage-bg')
      .setDisplaySize(560, 560)
      .setDepth(5);
    const maskShape = this.make.graphics({});
    maskShape.fillStyle(0xffffff);
    maskShape.fillRoundedRect(28, 86, 560, 560, 24);
    stageImg.setMask(maskShape.createGeometryMask());

    // Golden storybook frame border around live stage
    const frame = this.add.graphics().setDepth(38);
    frame.lineStyle(3.5, theme.gold, 0.8);
    frame.strokeRoundedRect(28, 86, 560, 560, 24);

    // Dynamic glowing cyan runestones overlaid right on the painted stone bridge!
    this.bridgeStonesGfx = this.add.graphics().setDepth(18);
    this.redrawBridgeStones();

    // Real concept-art Aprendiza & Cuervo Guía sprites standing in the foreground!
    this.aprendiza = new AprendizaRig(this, 134, 526, theme, 0.36).setDepth(28);
    this.cuervo = new CuervoRig(this, 224, 514, theme, 0.34).setDepth(29);

    // If Oído de Mago, float a glowing cyan Eco del Mago runic bell above the river
    if (protoState.activeRetoMode === 'oido') {
      this.ecoRings = this.add.graphics().setDepth(24);
      const bellGlow = this.add
        .image(280, 220, 'glow-dot')
        .setScale(2.8)
        .setTint(theme.starBlue)
        .setAlpha(0.55)
        .setBlendMode('ADD')
        .setDepth(23);
      this.tweens.add({
        targets: bellGlow,
        scale: 3.4,
        alpha: 0.8,
        duration: 1300,
        yoyo: true,
        repeat: -1,
      });

      const bell = this.add.graphics().setDepth(25);
      bell.fillStyle(theme.starBlue, 0.95);
      bell.lineStyle(3, theme.ink, 1);
      bell.fillCircle(280, 220, 30);
      bell.strokeCircle(280, 220, 30);
      drawFivePointStar(bell, 280, 220, 14, 6.5, theme.cream, theme.ink, 2);
    }

    // Friendly Cuervo Guía hint speech bubble at bottom of live stage
    const bubble = this.add.graphics().setDepth(35);
    bubble.fillStyle(theme.panelBg, 0.94);
    bubble.lineStyle(2.5, theme.firefly, 0.92);
    bubble.fillRoundedRect(46, 544, 524, 84, 16);
    bubble.strokeRoundedRect(46, 544, 524, 84, 16);

    this.hintText = this.add
      .text(
        64,
        559,
        protoState.activeRetoMode === 'suma'
          ? '🐦 Cuervo Guía: ¡Ilumina las runas del puente resolviendo la suma con calma!'
          : '🐦 Cuervo Guía: Pulsa el Eco del Mago para escuchar el número y escríbelo sin lápiz.',
        {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '14.5px',
          color: theme.creamCss,
          wordWrap: { width: 490 },
        }
      )
      .setDepth(36);
  }

  private redrawBridgeStones(): void {
    const theme = getTheme();
    const g = this.bridgeStonesGfx;
    g.clear();
    BRIDGE_RUNES.forEach((pt, idx) => {
      const lit = idx < this.solvedCount;
      g.fillStyle(lit ? theme.starBlue : 0x262854, lit ? 0.95 : 0.72);
      g.lineStyle(2.5, lit ? theme.cream : theme.ink, 1);
      g.fillCircle(pt.x, pt.y, lit ? 13 : 10);
      g.strokeCircle(pt.x, pt.y, lit ? 13 : 10);
      if (lit) {
        g.fillStyle(theme.cream, 0.85);
        g.fillCircle(pt.x, pt.y, 5);
      }
    });
  }

  private buildMecanicaBoard(): void {
    const theme = getTheme();
    const g = this.add.graphics().setDepth(20);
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
      .setOrigin(0.5)
      .setDepth(25);

    const colX = [855, 935, 1015];
    this.activeColBand = this.add.graphics().setDepth(21);

    ['C', 'D', 'U'].forEach((c, idx) => {
      const hdr = this.add
        .text(colX[idx], 152, c, {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: theme.starBlueCss,
        })
        .setOrigin(0.5)
        .setDepth(25);
      this.colHeaderTexts.push(hdr);
    });

    // Optional carry toggle boxes (+1)
    [0, 1].forEach((idx) => {
      const bx = colX[idx];
      const by = 186;
      const box = this.add.container(bx, by).setDepth(26);
      const bg = this.add.graphics();
      const redrawCarry = () => {
        bg.clear();
        bg.fillStyle(this.carryState[idx] ? theme.starBlue : 0x303269, 0.92);
        bg.lineStyle(2, theme.firefly, 0.88);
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
      box.add([bg, lbl]);
      box.setSize(40, 32).setInteractive({ useHandCursor: true });
      box.on('pointerdown', () => {
        this.carryState[idx] = !this.carryState[idx];
        redrawCarry();
        lbl.setText(this.carryState[idx] ? '+1' : '+1?');
      });
    });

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
          .setOrigin(0.5)
          .setDepth(25);
      }
      for (let i = 0; i < 3; i++) {
        this.add
          .text(colX[i], y, s[i], {
            fontFamily: 'Trebuchet MS, sans-serif',
            fontSize: '44px',
            fontStyle: 'bold',
            color: theme.creamCss,
          })
          .setOrigin(0.5)
          .setDepth(25);
      }
    };

    drawDigits(ch.a, 234);
    drawDigits(ch.b, 286, '+');

    const line = this.add.graphics().setDepth(24);
    line.lineStyle(4, theme.gold, 1);
    line.lineBetween(790, 318, 1065, 318);

    // Three aligned right-to-left result boxes directly below C, D, U
    colX.forEach((cx, idx) => {
      const boxContainer = this.add.container(cx, 358).setDepth(26);
      const bg = this.add.graphics();
      const txt = this.add
        .text(0, 0, '', {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '42px',
          fontStyle: 'bold',
          color: theme.starBlueCss,
        })
        .setOrigin(0.5);
      boxContainer.add([bg, txt]);
      boxContainer.setSize(66, 56).setInteractive({ useHandCursor: true });
      boxContainer.on('pointerdown', () => {
        this.activeSumCol = idx;
        this.redrawSumSlots();
      });
      this.sumSlotBgs.push(bg);
      this.sumSlotTexts.push(txt);
    });

    this.redrawSumSlots();
    this.buildTactileKeypad(424, () => this.checkAnswer(ch.a + ch.b, ch.hint));
  }

  private redrawSumSlots(): void {
    const theme = getTheme();
    const colX = [855, 935, 1015];

    if (this.activeColBand) {
      this.activeColBand.clear();
      this.activeColBand.fillStyle(theme.firefly, 0.08);
      this.activeColBand.fillRoundedRect(colX[this.activeSumCol] - 34, 140, 68, 250, 14);
    }

    this.colHeaderTexts.forEach((hdr, idx) => {
      hdr.setColor(idx === this.activeSumCol ? theme.fireflyCss : theme.starBlueCss);
      hdr.setScale(idx === this.activeSumCol ? 1.18 : 1);
    });

    this.sumSlotBgs.forEach((bg, idx) => {
      const isActive = idx === this.activeSumCol;
      const filled = this.sumSlots[idx] !== '';
      bg.clear();
      bg.fillStyle(isActive ? 0x242863 : 0x16183b, 1);
      bg.lineStyle(isActive ? 3.5 : 2.5, isActive ? theme.firefly : filled ? theme.starBlue : theme.sealedLilac, 1);
      bg.fillRoundedRect(-33, -28, 66, 56, 14);
      bg.strokeRoundedRect(-33, -28, 66, 56, 14);
      this.sumSlotTexts[idx].setText(this.sumSlots[idx] || (isActive ? '·' : ''));
      this.sumSlotTexts[idx].setColor(filled ? theme.starBlueCss : theme.fireflyCss);
    });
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
      .setOrigin(0.5)
      .setDepth(25);

    createMagicButton(this, 935, 206, 330, 66, '🔊 Escuchar al Eco del Mago', theme, {
      fill: 0x226a99,
      border: theme.starBlue,
      fontSize: '19px',
      onClick: () => this.speakNumber(targetNum),
    }).setDepth(26);

    this.add
      .text(935, 266, `(Ayuda del prototipo: número dictado = ${targetNum})`, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '13px',
        color: theme.sealedLilacCss,
      })
      .setOrigin(0.5)
      .setDepth(25);

    const box = this.add.graphics().setDepth(24);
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
      .setOrigin(0.5)
      .setDepth(26);

    this.buildTactileKeypad(424, () =>
      this.checkAnswer(
        targetNum,
        'Pista del Cuervo: vuelve a pulsar el Eco del Mago y escucha cuántas cifras suenan.'
      )
    );
  }

  private speakNumber(num: number): void {
    const theme = getTheme();
    if (this.ecoRings) {
      let radius = 30;
      this.time.addEvent({
        delay: 40,
        repeat: 12,
        callback: () => {
          radius += 6;
          this.ecoRings.clear();
          this.ecoRings.lineStyle(3, theme.starBlue, Math.max(0, 1 - radius / 115));
          this.ecoRings.strokeCircle(280, 220, radius);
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

  private handleDigitInput(digit: string): void {
    if (protoState.activeRetoMode === 'suma') {
      // Fill right-to-left: Unidades (2) -> Decenas (1) -> Centenas (0)
      this.sumSlots[this.activeSumCol] = digit;
      if (this.activeSumCol > 0) {
        this.activeSumCol -= 1;
      }
      this.redrawSumSlots();
    } else if (this.inputText && this.entered.length < 4) {
      this.entered += digit;
      this.inputText.setText(this.entered);
    }
  }

  private handleBackspace(): void {
    if (protoState.activeRetoMode === 'suma') {
      if (this.sumSlots[this.activeSumCol] !== '') {
        this.sumSlots[this.activeSumCol] = '';
      } else if (this.activeSumCol < 2) {
        this.activeSumCol += 1;
        this.sumSlots[this.activeSumCol] = '';
      }
      this.redrawSumSlots();
    } else if (this.inputText) {
      this.entered = this.entered.slice(0, -1);
      this.inputText.setText(this.entered || '____');
    }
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
          onClick: () => this.handleDigitInput(digit),
        }).setDepth(26);
      });
    });

    createMagicButton(this, 785, startY + 148, 184, 56, '⌫ Borrar', theme, {
      fill: 0x4a3d73,
      border: theme.sealedLilac,
      fontSize: '18px',
      onClick: () => this.handleBackspace(),
    }).setDepth(26);

    createMagicButton(this, 1035, startY + 148, 286, 56, '✨ Lanzar Hechizo', theme, {
      fill: 0x22788f,
      border: theme.firefly,
      fontSize: '20px',
      onClick: onConfirm,
    }).setDepth(26);

    // Optional physical keyboard support (0-9, Backspace, Enter)
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (ev.key >= '0' && ev.key <= '9') {
        this.handleDigitInput(ev.key);
      } else if (ev.key === 'Backspace') {
        this.handleBackspace();
      } else if (ev.key === 'Enter') {
        onConfirm();
      }
    });
  }

  private checkAnswer(expected: number, hint: string): void {
    const theme = getTheme();
    let hasAnswer = false;
    let val = NaN;
    if (protoState.activeRetoMode === 'suma') {
      const joined = this.sumSlots.join('');
      hasAnswer = this.sumSlots.every((d) => d !== '');
      val = Number(joined);
    } else {
      hasAnswer = this.entered.length > 0;
      val = Number(this.entered);
    }

    if (hasAnswer && val === expected) {
      const targetStone = BRIDGE_RUNES[Math.min(BRIDGE_RUNES.length - 1, this.solvedCount)];
      this.aprendiza.playSpellCast(targetStone.x, targetStone.y, theme.starBlue);

      this.time.delayedCall(460, () => {
        this.solvedCount = Math.min(4, this.solvedCount + 1);
        protoState.starsBlue += 1;
        this.starCounterText.setText(`${protoState.starsBlue} Azules`);
        this.redrawProgressBeads();
        this.redrawBridgeStones();
      });

      this.hintText.setText(
        '✨ ¡Genial! Tu hechizo iluminó una runa del puente y ganaste una Estrella Azul.'
      );
      notifyProtoState(`¡Acierto! +1 Estrella Azul (total ${protoState.starsBlue + 1})`);

      this.time.delayedCall(1350, () => {
        this.challengeIdx += 1;
        this.scene.restart();
      });
    } else {
      this.aprendiza.playGentlePuff();
      this.cuervo.playHintPulse();
      this.hintText.setText(`🐦 ${hint}`);
      notifyProtoState('Confianza protegida: puf lila suave y pista del Cuervo Guía');
    }
  }
}
