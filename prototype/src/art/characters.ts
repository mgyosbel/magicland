import Phaser from 'phaser';
import {
  CAPE_OPTIONS,
  ExpressionKey,
  HAIR_COLORS,
  HAT_OPTIONS,
  protoState,
  SKIN_TONES,
  ThemePalette,
  WAND_OPTIONS,
} from '../theme';
import { drawFivePointStar } from './textures';

/**
 * Modular Phaser 3 rig for La Aprendiza:
 * Separate layers (backCloak, body, head, frontCloak, wandArm, hat) allow procedural
 * breathing, cape sway, eye blinks, expression swaps, and Accesorio customization.
 */
export class AprendizaRig extends Phaser.GameObjects.Container {
  private backCloak: Phaser.GameObjects.Graphics;
  private bodyGfx: Phaser.GameObjects.Graphics;
  private headGroup: Phaser.GameObjects.Container;
  private headGfx: Phaser.GameObjects.Graphics;
  private eyesGfx: Phaser.GameObjects.Graphics;
  private frontCloak: Phaser.GameObjects.Graphics;
  private wandArm: Phaser.GameObjects.Container;
  private wandArmGfx: Phaser.GameObjects.Graphics;
  private wandGlow: Phaser.GameObjects.Image;
  private hatGroup: Phaser.GameObjects.Container;
  private hatGfx: Phaser.GameObjects.Graphics;
  private theme: ThemePalette;
  private blinking = false;

  constructor(scene: Phaser.Scene, x: number, y: number, theme: ThemePalette, scale = 1) {
    super(scene, x, y);
    this.theme = theme;
    this.setScale(scale);

    // Shadow under boots
    const shadow = scene.add.graphics();
    shadow.fillStyle(theme.ink, 0.35);
    shadow.fillEllipse(0, 72, 74, 18);

    this.backCloak = scene.add.graphics();
    this.bodyGfx = scene.add.graphics();
    this.headGroup = scene.add.container(0, -34);
    this.headGfx = scene.add.graphics();
    this.eyesGfx = scene.add.graphics();
    this.headGroup.add([this.headGfx, this.eyesGfx]);

    this.frontCloak = scene.add.graphics();

    this.wandArm = scene.add.container(26, 2);
    this.wandArmGfx = scene.add.graphics();
    this.wandGlow = scene.add.image(42, -46, 'glow-dot').setScale(0.95).setBlendMode('ADD');
    this.wandArm.add([this.wandGlow, this.wandArmGfx]);

    this.hatGroup = scene.add.container(0, -68);
    this.hatGfx = scene.add.graphics();
    this.hatGroup.add(this.hatGfx);

    this.add([
      shadow,
      this.backCloak,
      this.bodyGfx,
      this.frontCloak,
      this.headGroup,
      this.wandArm,
      this.hatGroup,
    ]);

    this.redraw();
    this.startIdleAnimations();
    scene.add.existing(this);
  }

  public redraw(theme = this.theme): void {
    this.theme = theme;
    const ink = theme.ink;
    const lw = theme.outlineWidth;
    const skin = SKIN_TONES[protoState.skinIndex % SKIN_TONES.length];
    const hair = HAIR_COLORS[protoState.hairColorIndex % HAIR_COLORS.length];
    const hat = HAT_OPTIONS[protoState.hatIndex % HAT_OPTIONS.length];
    const cape = CAPE_OPTIONS[protoState.capeIndex % CAPE_OPTIONS.length];
    const wand = WAND_OPTIONS[protoState.wandIndex % WAND_OPTIONS.length];

    // 1. Back cloak
    this.backCloak.clear();
    this.backCloak.fillStyle(cape.outer, 1);
    this.backCloak.lineStyle(lw, ink, 1);
    this.backCloak.beginPath();
    this.backCloak.moveTo(-26, -6);
    this.backCloak.lineTo(-56, 56);
    this.backCloak.lineTo(-20, 62);
    this.backCloak.lineTo(24, 62);
    this.backCloak.lineTo(54, 54);
    this.backCloak.lineTo(26, -6);
    this.backCloak.closePath();
    this.backCloak.fillPath();
    this.backCloak.strokePath();

    // Inner cloak shadow + golden trim
    this.backCloak.fillStyle(cape.inner, 0.85);
    this.backCloak.fillTriangle(-44, 52, -20, 58, -22, 10);
    this.backCloak.fillTriangle(42, 50, 20, 58, 22, 10);
    this.backCloak.lineStyle(3, cape.trim, 0.9);
    this.backCloak.lineBetween(-52, 52, -20, 58);
    this.backCloak.lineBetween(50, 50, 20, 58);

    // 2. Body (boots, leggings, cozy explorer tunic, belt, pouch)
    this.bodyGfx.clear();
    // Legs
    this.bodyGfx.fillStyle(0x3a3759, 1);
    this.bodyGfx.lineStyle(lw, ink, 1);
    this.bodyGfx.fillRoundedRect(-18, 36, 13, 24, 5);
    this.bodyGfx.strokeRoundedRect(-18, 36, 13, 24, 5);
    this.bodyGfx.fillRoundedRect(5, 36, 13, 24, 5);
    this.bodyGfx.strokeRoundedRect(5, 36, 13, 24, 5);

    // Boots
    this.bodyGfx.fillStyle(0x7c4e32, 1);
    this.bodyGfx.fillRoundedRect(-22, 52, 20, 18, 7);
    this.bodyGfx.strokeRoundedRect(-22, 52, 20, 18, 7);
    this.bodyGfx.fillRoundedRect(3, 52, 20, 18, 7);
    this.bodyGfx.strokeRoundedRect(3, 52, 20, 18, 7);
    // Boot cuffs
    this.bodyGfx.fillStyle(0xa6704b, 1);
    this.bodyGfx.fillRoundedRect(-21, 50, 17, 6, 3);
    this.bodyGfx.strokeRoundedRect(-21, 50, 17, 6, 3);
    this.bodyGfx.fillRoundedRect(4, 50, 17, 6, 3);
    this.bodyGfx.strokeRoundedRect(4, 50, 17, 6, 3);

    // Tunic
    this.bodyGfx.fillStyle(0x2d8a8a, 1);
    this.bodyGfx.beginPath();
    this.bodyGfx.moveTo(-22, -6);
    this.bodyGfx.lineTo(22, -6);
    this.bodyGfx.lineTo(30, 44);
    this.bodyGfx.lineTo(-30, 44);
    this.bodyGfx.closePath();
    this.bodyGfx.fillPath();
    this.bodyGfx.strokePath();

    // Tunic trim & buttons
    this.bodyGfx.lineStyle(2.5, cape.trim, 1);
    this.bodyGfx.lineBetween(-28, 40, 28, 40);
    this.bodyGfx.fillStyle(theme.gold, 1);
    this.bodyGfx.fillCircle(0, 6, 2.5);
    this.bodyGfx.fillCircle(0, 14, 2.5);

    // Belt + explorer pouch
    this.bodyGfx.fillStyle(0x6e4328, 1);
    this.bodyGfx.lineStyle(lw * 0.85, ink, 1);
    this.bodyGfx.fillRoundedRect(-25, 20, 50, 9, 3);
    this.bodyGfx.strokeRoundedRect(-25, 20, 50, 9, 3);
    this.bodyGfx.fillStyle(theme.gold, 1);
    this.bodyGfx.fillRoundedRect(-6, 19, 12, 11, 2);
    this.bodyGfx.strokeRoundedRect(-6, 19, 12, 11, 2);
    this.bodyGfx.fillStyle(0x965e3b, 1);
    this.bodyGfx.fillRoundedRect(-26, 24, 15, 14, 4);
    this.bodyGfx.strokeRoundedRect(-26, 24, 15, 14, 4);

    // Left resting arm
    this.bodyGfx.fillStyle(0x2d8a8a, 1);
    this.bodyGfx.lineStyle(lw, ink, 1);
    this.bodyGfx.fillRoundedRect(-36, 0, 14, 28, 7);
    this.bodyGfx.strokeRoundedRect(-36, 0, 14, 28, 7);
    this.bodyGfx.fillStyle(skin, 1);
    this.bodyGfx.fillCircle(-29, 31, 7);
    this.bodyGfx.strokeCircle(-29, 31, 7);

    // 3. Front cloak collar + star clasp
    this.frontCloak.clear();
    this.frontCloak.fillStyle(cape.outer, 1);
    this.frontCloak.lineStyle(lw, ink, 1);
    this.frontCloak.fillRoundedRect(-30, -12, 60, 18, 9);
    this.frontCloak.strokeRoundedRect(-30, -12, 60, 18, 9);
    drawFivePointStar(this.frontCloak, 0, -3, 9, 4.5, theme.firefly, ink, 2);

    // 4. Head + Hair + Face
    this.headGfx.clear();
    // Back hair volume
    this.headGfx.fillStyle(hair, 1);
    this.headGfx.lineStyle(lw, ink, 1);
    this.headGfx.fillRoundedRect(-34, -22, 68, 48, 22);
    this.headGfx.strokeRoundedRect(-34, -22, 68, 48, 22);

    // Ears
    this.headGfx.fillStyle(skin, 1);
    this.headGfx.fillCircle(-28, 4, 7);
    this.headGfx.strokeCircle(-28, 4, 7);
    this.headGfx.fillCircle(28, 4, 7);
    this.headGfx.strokeCircle(28, 4, 7);

    // Face circle
    this.headGfx.fillStyle(skin, 1);
    this.headGfx.fillCircle(0, 0, 29);
    this.headGfx.strokeCircle(0, 0, 29);

    // Cozy rosy cheeks
    this.headGfx.fillStyle(0xff8a8a, 0.42);
    this.headGfx.fillEllipse(-15, 10, 10, 6);
    this.headGfx.fillEllipse(15, 10, 10, 6);

    // Front hair bangs
    this.headGfx.fillStyle(hair, 1);
    this.headGfx.lineStyle(lw, ink, 1);
    this.headGfx.beginPath();
    this.headGfx.moveTo(-29, -8);
    this.headGfx.lineTo(-22, -29);
    this.headGfx.lineTo(22, -29);
    this.headGfx.lineTo(29, -8);
    this.headGfx.lineTo(15, -14);
    this.headGfx.lineTo(4, -5);
    this.headGfx.lineTo(-8, -14);
    this.headGfx.lineTo(-19, -5);
    this.headGfx.closePath();
    this.headGfx.fillPath();
    this.headGfx.strokePath();

    this.redrawFaceExpression();

    // 5. Wand arm + Wand
    this.wandArmGfx.clear();
    this.wandArmGfx.fillStyle(0x2d8a8a, 1);
    this.wandArmGfx.lineStyle(lw, ink, 1);
    this.wandArmGfx.fillRoundedRect(-6, -4, 24, 14, 7);
    this.wandArmGfx.strokeRoundedRect(-6, -4, 24, 14, 7);
    // Hand
    this.wandArmGfx.fillStyle(skin, 1);
    this.wandArmGfx.fillCircle(20, 2, 7.5);
    this.wandArmGfx.strokeCircle(20, 2, 7.5);

    // Wand shaft
    this.wandArmGfx.lineStyle(7, ink, 1);
    this.wandArmGfx.lineBetween(18, 10, 40, -40);
    this.wandArmGfx.lineStyle(4, wand.wood, 1);
    this.wandArmGfx.lineBetween(18, 10, 40, -40);

    // Wand star tip
    drawFivePointStar(this.wandArmGfx, 42, -46, 13, 6, wand.gem, ink, 2.5);
    this.wandGlow.setTint(wand.gem);
    this.wandGlow.setAlpha(theme.glowAlpha + 0.3);

    // 6. Hat (Accesorio)
    this.hatGfx.clear();
    this.hatGfx.lineStyle(lw, ink, 1);
    // Brim
    this.hatGfx.fillStyle(hat.color, 1);
    this.hatGfx.fillEllipse(0, 14, 108, 26);
    this.hatGfx.strokeEllipse(0, 14, 108, 26);

    if (hat.id === 'clasico') {
      this.hatGfx.fillStyle(hat.color, 1);
      this.hatGfx.beginPath();
      this.hatGfx.moveTo(-34, 12);
      this.hatGfx.lineTo(-14, -34);
      this.hatGfx.lineTo(-30, -44);
      this.hatGfx.lineTo(10, -46);
      this.hatGfx.lineTo(34, 12);
      this.hatGfx.closePath();
      this.hatGfx.fillPath();
      this.hatGfx.strokePath();

      // Hat band + star buckle
      this.hatGfx.fillStyle(hat.bandColor, 1);
      this.hatGfx.fillRoundedRect(-30, 0, 60, 11, 4);
      this.hatGfx.strokeRoundedRect(-30, 0, 60, 11, 4);
      drawFivePointStar(this.hatGfx, -10, 5, 10, 5, theme.firefly, ink, 2.2);
    } else if (hat.id === 'astronomico') {
      // Pointed starry dome + golden orbital ring
      this.hatGfx.fillStyle(hat.color, 1);
      this.hatGfx.beginPath();
      this.hatGfx.moveTo(-32, 12);
      this.hatGfx.lineTo(0, -46);
      this.hatGfx.lineTo(32, 12);
      this.hatGfx.closePath();
      this.hatGfx.fillPath();
      this.hatGfx.strokePath();
      this.hatGfx.lineStyle(4, theme.gold, 1);
      this.hatGfx.strokeEllipse(0, -10, 86, 18);
      this.hatGfx.fillStyle(theme.starBlue, 1);
      this.hatGfx.fillCircle(36, -12, 6);
      this.hatGfx.lineStyle(2, ink, 1);
      this.hatGfx.strokeCircle(36, -12, 6);
    } else {
      // Firefly crown hat
      this.hatGfx.fillStyle(hat.color, 1);
      this.hatGfx.beginPath();
      this.hatGfx.moveTo(-32, 12);
      this.hatGfx.lineTo(-6, -40);
      this.hatGfx.lineTo(32, 12);
      this.hatGfx.closePath();
      this.hatGfx.fillPath();
      this.hatGfx.strokePath();
      // Glowing firefly orbs around crown
      for (const ox of [-22, 0, 22]) {
        this.hatGfx.fillStyle(theme.firefly, 1);
        this.hatGfx.fillCircle(ox, 4, 6);
        this.hatGfx.lineStyle(2, ink, 1);
        this.hatGfx.strokeCircle(ox, 4, 6);
      }
    }
  }

  public setExpression(expr: ExpressionKey): void {
    protoState.expression = expr;
    this.redrawFaceExpression();
  }

  private redrawFaceExpression(): void {
    const g = this.eyesGfx;
    const ink = this.theme.ink;
    const expr = protoState.expression;
    g.clear();

    if (this.blinking || expr === 'celebrando') {
      // Happy curved arcs
      g.lineStyle(3.2, ink, 1);
      g.beginPath();
      g.arc(-11, 2, 6, Math.PI * 1.1, Math.PI * 1.9);
      g.strokePath();
      g.beginPath();
      g.arc(11, 2, 6, Math.PI * 1.1, Math.PI * 1.9);
      g.strokePath();
    } else {
      const lookY = expr === 'pensando' ? -2 : 0;
      const lookX = expr === 'pensando' ? 2 : 0;
      for (const ex of [-11, 11]) {
        g.fillStyle(0xffffff, 1);
        g.fillCircle(ex, 1, 7);
        g.fillStyle(0x472d21, 1);
        g.fillCircle(ex + lookX, 1 + lookY, 5);
        g.fillStyle(ink, 1);
        g.fillCircle(ex + lookX, 1 + lookY, 2.7);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(ex - 2, -2, 2.2);
        g.lineStyle(2.4, ink, 1);
        g.strokeCircle(ex, 1, 7);
      }
    }

    // Mouth
    g.lineStyle(2.8, ink, 1);
    if (expr === 'celebrando') {
      g.fillStyle(0xe86c7a, 1);
      g.beginPath();
      g.arc(0, 12, 7, 0, Math.PI);
      g.closePath();
      g.fillPath();
      g.strokePath();
    } else if (expr === 'pensando') {
      g.beginPath();
      g.moveTo(-4, 15);
      g.lineTo(5, 14);
      g.strokePath();
    } else if (expr === 'escuchando') {
      g.fillStyle(0xe86c7a, 0.85);
      g.fillCircle(0, 15, 4);
      g.strokeCircle(0, 15, 4);
      // Tiny sound waves near ear
      g.lineStyle(2.5, this.theme.starBlue, 0.9);
      g.beginPath();
      g.arc(36, 4, 7, -0.7, 0.7);
      g.strokePath();
      g.beginPath();
      g.arc(36, 4, 13, -0.7, 0.7);
      g.strokePath();
    } else {
      g.beginPath();
      g.arc(0, 11, 6.5, 0.25, Math.PI - 0.25);
      g.strokePath();
    }
  }

  public playSpellCast(color?: number): void {
    const wand = WAND_OPTIONS[protoState.wandIndex % WAND_OPTIONS.length];
    const burstColor = color ?? wand.gem;
    this.setExpression('celebrando');
    this.scene.tweens.add({
      targets: this.wandArm,
      angle: -28,
      duration: 180,
      yoyo: true,
      ease: 'Back.easeOut',
      onComplete: () => this.setExpression('curiosa'),
    });

    const worldPoint = this.getWorldTransformMatrix().transformPoint(68, -44);
    const emitter = this.scene.add.particles(worldPoint.x, worldPoint.y, 'star-4pt', {
      speed: { min: 45, max: 145 },
      scale: { start: 0.65, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 650,
      tint: [burstColor, this.theme.cream],
      blendMode: 'ADD',
      emitting: false,
    });
    emitter.setDepth(80);
    emitter.explode(16);
    this.scene.time.delayedCall(750, () => emitter.destroy());
  }

  public playGentlePuff(): void {
    this.setExpression('pensando');
    const worldPoint = this.getWorldTransformMatrix().transformPoint(68, -44);
    const emitter = this.scene.add.particles(worldPoint.x, worldPoint.y, 'soft-puff', {
      speed: { min: 20, max: 65 },
      scale: { start: 0.4, end: 1.1 },
      alpha: { start: 0.75, end: 0 },
      lifespan: 700,
      tint: [this.theme.sealedLilac, this.theme.cream],
      emitting: false,
    });
    emitter.setDepth(80);
    emitter.explode(9);
    this.scene.time.delayedCall(800, () => emitter.destroy());
  }

  private startIdleAnimations(): void {
    this.scene.tweens.add({
      targets: this.headGroup,
      y: -36.5,
      duration: 1650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.scene.tweens.add({
      targets: this.hatGroup,
      y: -70.5,
      angle: 1.6,
      duration: 1650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.scene.tweens.add({
      targets: this.backCloak,
      scaleX: 1.03,
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.scene.tweens.add({
      targets: this.wandGlow,
      scale: 1.25,
      alpha: 0.85,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.scene.time.addEvent({
      delay: 3600,
      loop: true,
      callback: () => {
        if (!this.active) return;
        this.blinking = true;
        this.redrawFaceExpression();
        this.scene.time.delayedCall(140, () => {
          if (!this.active) return;
          this.blinking = false;
          this.redrawFaceExpression();
        });
      },
    });
  }
}

/**
 * Modular Phaser 3 rig for El Cuervo Guía: friendly cartoon raven with warm amber eyes,
 * iridescent teal wing tips, Club neckerchief, and supportive hint animation.
 */
export class CuervoRig extends Phaser.GameObjects.Container {
  private wingBack: Phaser.GameObjects.Graphics;
  private bodyGfx: Phaser.GameObjects.Graphics;
  private wingFront: Phaser.GameObjects.Graphics;
  private halo: Phaser.GameObjects.Image;
  private theme: ThemePalette;

  constructor(scene: Phaser.Scene, x: number, y: number, theme: ThemePalette, scale = 1) {
    super(scene, x, y);
    this.theme = theme;
    this.setScale(scale);

    this.halo = scene.add
      .image(0, -6, 'glow-dot')
      .setScale(2.1)
      .setTint(theme.firefly)
      .setAlpha(0)
      .setBlendMode('ADD');
    this.wingBack = scene.add.graphics();
    this.bodyGfx = scene.add.graphics();
    this.wingFront = scene.add.graphics();

    this.add([this.halo, this.wingBack, this.bodyGfx, this.wingFront]);
    this.redraw();
    this.startIdleAnimations();
    scene.add.existing(this);
  }

  public redraw(theme = this.theme): void {
    this.theme = theme;
    const ink = theme.ink;
    const lw = theme.outlineWidth;

    this.wingBack.clear();
    this.wingBack.fillStyle(0x1f224f, 1);
    this.wingBack.lineStyle(lw, ink, 1);
    this.wingBack.fillEllipse(-14, 6, 36, 20);
    this.wingBack.strokeEllipse(-14, 6, 36, 20);

    this.bodyGfx.clear();
    // Little feet
    this.bodyGfx.lineStyle(3.5, 0x5c5b7a, 1);
    this.bodyGfx.lineBetween(-8, 26, -10, 38);
    this.bodyGfx.lineBetween(8, 26, 10, 38);
    // Tail feathers
    this.bodyGfx.fillStyle(0x232554, 1);
    this.bodyGfx.lineStyle(lw, ink, 1);
    this.bodyGfx.fillTriangle(16, 12, 46, 26, 24, 30);
    this.bodyGfx.strokeTriangle(16, 12, 46, 26, 24, 30);

    // Plump body
    this.bodyGfx.fillStyle(0x28295c, 1);
    this.bodyGfx.fillEllipse(0, 6, 48, 44);
    this.bodyGfx.strokeEllipse(0, 6, 48, 44);

    // Head
    this.bodyGfx.fillStyle(0x2e2f68, 1);
    this.bodyGfx.fillCircle(-6, -18, 21);
    this.bodyGfx.strokeCircle(-6, -18, 21);

    // Friendly rounded beak
    this.bodyGfx.fillStyle(0x4c4d70, 1);
    this.bodyGfx.beginPath();
    this.bodyGfx.moveTo(-22, -21);
    this.bodyGfx.lineTo(-40, -14);
    this.bodyGfx.lineTo(-22, -9);
    this.bodyGfx.closePath();
    this.bodyGfx.fillPath();
    this.bodyGfx.strokePath();

    // Big warm amber eye
    this.bodyGfx.fillStyle(0xffc857, 1);
    this.bodyGfx.fillCircle(-12, -21, 7.5);
    this.bodyGfx.fillStyle(ink, 1);
    this.bodyGfx.fillCircle(-13, -21, 4.4);
    this.bodyGfx.fillStyle(0xffffff, 1);
    this.bodyGfx.fillCircle(-15, -23.5, 2.1);
    this.bodyGfx.lineStyle(2.2, ink, 1);
    this.bodyGfx.strokeCircle(-12, -21, 7.5);

    // Club neckerchief (warm coral + gold)
    this.bodyGfx.fillStyle(0xe87b48, 1);
    this.bodyGfx.lineStyle(lw * 0.85, ink, 1);
    this.bodyGfx.fillRoundedRect(-20, -4, 32, 9, 4);
    this.bodyGfx.strokeRoundedRect(-20, -4, 32, 9, 4);
    this.bodyGfx.fillStyle(theme.firefly, 1);
    this.bodyGfx.fillTriangle(-14, 3, -24, 17, -10, 14);
    this.bodyGfx.strokeTriangle(-14, 3, -24, 17, -10, 14);

    // Front wing with iridescent teal sheen
    this.wingFront.clear();
    this.wingFront.fillStyle(0x2d326b, 1);
    this.wingFront.lineStyle(lw, ink, 1);
    this.wingFront.fillEllipse(8, 8, 36, 22);
    this.wingFront.strokeEllipse(8, 8, 36, 22);
    this.wingFront.fillStyle(theme.turquoise, 0.35);
    this.wingFront.fillEllipse(14, 11, 18, 8);
  }

  public playHintPulse(): void {
    this.scene.tweens.add({
      targets: this.halo,
      alpha: { from: 0.75, to: 0 },
      scale: { from: 1.8, to: 2.8 },
      duration: 900,
      ease: 'Quad.easeOut',
    });
    this.scene.tweens.add({
      targets: this.wingFront,
      angle: -26,
      duration: 160,
      yoyo: true,
      repeat: 2,
    });
    this.scene.tweens.add({
      targets: this,
      y: this.y - 12,
      duration: 240,
      yoyo: true,
      ease: 'Sine.easeOut',
    });
  }

  private startIdleAnimations(): void {
    this.scene.tweens.add({
      targets: this.wingFront,
      angle: 4,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}

/**
 * Whimsical vintage magical flying bicycle with rotating glowing spoked wheels,
 * wicker basket holding the Libro de Hechizos, rear wings, and firefly contrail.
 */
export class BicicletaRig extends Phaser.GameObjects.Container {
  private wheelLeft: Phaser.GameObjects.Container;
  private wheelRight: Phaser.GameObjects.Container;
  private frameGfx: Phaser.GameObjects.Graphics;
  private wingsGfx: Phaser.GameObjects.Graphics;
  private theme: ThemePalette;

  constructor(scene: Phaser.Scene, x: number, y: number, theme: ThemePalette, scale = 1) {
    super(scene, x, y);
    this.theme = theme;
    this.setScale(scale);

    this.wheelLeft = scene.add.container(-44, 24);
    this.wheelRight = scene.add.container(44, 24);
    this.wingsGfx = scene.add.graphics();
    this.frameGfx = scene.add.graphics();

    this.add([this.wheelLeft, this.wheelRight, this.wingsGfx, this.frameGfx]);
    this.redraw();

    scene.tweens.add({
      targets: [this.wheelLeft, this.wheelRight],
      angle: 360,
      duration: 2600,
      repeat: -1,
    });
    scene.tweens.add({
      targets: this.wingsGfx,
      scaleY: 0.82,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.add.existing(this);
  }

  public redraw(theme = this.theme): void {
    this.theme = theme;
    const ink = theme.ink;
    const lw = theme.outlineWidth;

    const buildWheel = (container: Phaser.GameObjects.Container) => {
      container.removeAll(true);
      const glow = this.scene.add
        .image(0, 0, 'glow-dot')
        .setScale(1.8)
        .setTint(protoState.bikeTrailBlue ? theme.starBlue : theme.firefly)
        .setAlpha(0.32)
        .setBlendMode('ADD');
      const g = this.scene.add.graphics();
      g.lineStyle(7, ink, 1);
      g.strokeCircle(0, 0, 28);
      g.lineStyle(3.5, theme.gold, 1);
      g.strokeCircle(0, 0, 26);
      g.lineStyle(2, theme.cream, 0.8);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        g.lineBetween(0, 0, Math.cos(a) * 24, Math.sin(a) * 24);
      }
      g.fillStyle(theme.firefly, 1);
      g.fillCircle(0, 0, 5);
      container.add([glow, g]);
    };

    buildWheel(this.wheelLeft);
    buildWheel(this.wheelRight);

    // Rear feathered starlight wings (toggleable Accesorio)
    this.wingsGfx.clear();
    if (protoState.bikeWings) {
      this.wingsGfx.fillStyle(theme.cream, 0.95);
      this.wingsGfx.lineStyle(lw * 0.8, ink, 1);
      this.wingsGfx.beginPath();
      this.wingsGfx.moveTo(32, -8);
      this.wingsGfx.lineTo(70, -34);
      this.wingsGfx.lineTo(60, -8);
      this.wingsGfx.lineTo(74, -10);
      this.wingsGfx.lineTo(44, 6);
      this.wingsGfx.closePath();
      this.wingsGfx.fillPath();
      this.wingsGfx.strokePath();
    }

    // Frame, wicker basket & Libro de Hechizos
    const g = this.frameGfx;
    g.clear();
    // Vintage curved frame
    g.lineStyle(8, ink, 1);
    g.lineBetween(-44, 24, -22, -24);
    g.lineBetween(-22, -16, 4, 20);
    g.lineBetween(4, 20, 44, 24);
    g.lineBetween(4, 20, 24, -18);
    g.lineBetween(24, -14, 44, 24);

    g.lineStyle(4.5, 0xc7894c, 1);
    g.lineBetween(-44, 24, -22, -24);
    g.lineBetween(-22, -16, 4, 20);
    g.lineBetween(4, 20, 44, 24);
    g.lineBetween(4, 20, 24, -18);
    g.lineBetween(24, -14, 44, 24);

    // Handlebars + cozy saddle
    g.lineStyle(lw, ink, 1);
    g.lineBetween(-22, -24, -6, -32);
    g.fillStyle(0x8a5836, 1);
    g.fillRoundedRect(12, -24, 24, 9, 4);
    g.strokeRoundedRect(12, -24, 24, 9, 4);

    // Wicker front basket
    g.fillStyle(0xb57b45, 1);
    g.beginPath();
    g.moveTo(-58, -28);
    g.lineTo(-24, -28);
    g.lineTo(-28, -4);
    g.lineTo(-54, -4);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.lineStyle(1.8, ink, 0.45);
    g.lineBetween(-56, -20, -26, -20);
    g.lineBetween(-55, -12, -27, -12);

    // Libro de Hechizos peeking out of basket
    g.fillStyle(0x7d3f6b, 1);
    g.lineStyle(2.5, ink, 1);
    g.fillRoundedRect(-52, -44, 22, 18, 3);
    g.strokeRoundedRect(-52, -44, 22, 18, 3);
    drawFivePointStar(g, -41, -35, 6, 3, theme.firefly, ink, 1.5);
  }
}

/**
 * Friendly terracotta & emerald Dinosaurio Guardián for La Isla de los Dinosaurios Numéricos.
 */
export class DinosaurioRig extends Phaser.GameObjects.Container {
  private bodyGfx: Phaser.GameObjects.Graphics;
  private theme: ThemePalette;

  constructor(scene: Phaser.Scene, x: number, y: number, theme: ThemePalette, scale = 1) {
    super(scene, x, y);
    this.theme = theme;
    this.setScale(scale);

    this.bodyGfx = scene.add.graphics();
    this.add(this.bodyGfx);
    this.redraw();

    scene.tweens.add({
      targets: this,
      scaleY: scale * 1.03,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.add.existing(this);
  }

  public redraw(theme = this.theme): void {
    this.theme = theme;
    const g = this.bodyGfx;
    const ink = theme.ink;
    const lw = theme.outlineWidth;
    g.clear();

    // Shadow
    g.fillStyle(ink, 0.35);
    g.fillEllipse(0, 48, 118, 22);

    // Tail
    g.fillStyle(theme.terracotta, 1);
    g.lineStyle(lw, ink, 1);
    g.beginPath();
    g.moveTo(32, 12);
    g.lineTo(68, 2);
    g.lineTo(54, 26);
    g.lineTo(28, 26);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Back legs
    g.fillStyle(0xb86237, 1);
    g.fillRoundedRect(-22, 22, 18, 24, 7);
    g.strokeRoundedRect(-22, 22, 18, 24, 7);
    g.fillRoundedRect(16, 22, 18, 24, 7);
    g.strokeRoundedRect(16, 22, 18, 24, 7);

    // Chubby body
    g.fillStyle(theme.terracotta, 1);
    g.fillEllipse(4, 12, 82, 54);
    g.strokeEllipse(4, 12, 82, 54);

    // Warm cream belly + emerald playful spots
    g.fillStyle(0xf5c89a, 0.8);
    g.fillEllipse(2, 24, 52, 22);
    g.fillStyle(theme.jungleLeafLight, 0.9);
    g.fillCircle(16, 4, 7);
    g.fillCircle(28, 12, 5);
    g.fillCircle(24, -4, 4.5);

    // Emerald back plates
    g.fillStyle(theme.jungleLeaf, 1);
    g.lineStyle(lw * 0.8, ink, 1);
    for (const [px, py] of [
      [4, -14],
      [18, -11],
      [31, -4],
    ]) {
      g.fillTriangle(px - 6, py + 6, px, py - 8, px + 6, py + 6);
      g.strokeTriangle(px - 6, py + 6, px, py - 8, px + 6, py + 6);
    }

    // Front legs
    g.fillStyle(theme.terracotta, 1);
    g.lineStyle(lw, ink, 1);
    g.fillRoundedRect(-30, 24, 18, 24, 7);
    g.strokeRoundedRect(-30, 24, 18, 24, 7);
    g.fillRoundedRect(8, 24, 18, 24, 7);
    g.strokeRoundedRect(8, 24, 18, 24, 7);

    // Frill (triceratops crest with glowing cyan runes!)
    g.fillStyle(theme.terracotta, 1);
    g.fillCircle(-24, -12, 29);
    g.strokeCircle(-24, -12, 29);
    g.fillStyle(theme.starBlue, 0.85);
    g.fillCircle(-34, -30, 4);
    g.fillCircle(-18, -33, 4);
    g.fillCircle(-6, -24, 4);

    // Friendly head & snout
    g.fillStyle(0xe68d57, 1);
    g.fillEllipse(-38, -4, 44, 34);
    g.strokeEllipse(-38, -4, 44, 34);

    // Cute rounded cream horns
    g.fillStyle(theme.cream, 1);
    g.fillTriangle(-44, -22, -52, -35, -36, -24);
    g.strokeTriangle(-44, -22, -52, -35, -36, -24);
    g.fillTriangle(-24, -23, -26, -37, -16, -24);
    g.strokeTriangle(-24, -23, -26, -37, -16, -24);
    g.fillTriangle(-56, -8, -64, -15, -52, -13);
    g.strokeTriangle(-56, -8, -64, -15, -52, -13);

    // Expressive big friendly eye & smile
    g.fillStyle(ink, 1);
    g.fillCircle(-40, -9, 4.5);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(-41.5, -10.5, 1.8);
    g.lineStyle(2.8, ink, 1);
    g.beginPath();
    g.arc(-44, 2, 10, 0.2, Math.PI * 0.85);
    g.strokePath();
  }

  public celebrateHop(): void {
    this.scene.tweens.add({
      targets: this,
      y: this.y - 22,
      duration: 210,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
    });
  }
}
