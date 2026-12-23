import Phaser from 'phaser';
import { protoState, ThemePalette, WAND_OPTIONS } from '../theme';

/**
 * Illustrated Phaser 3 character wrapper for La Aprendiza using the real concept-art sprite
 * with procedural animations (breathing squash/stretch, gentle sway, glowing wand bloom,
 * spell-cast burst & beam, and Confianza protegida gentle lilac puff).
 */
export class AprendizaRig extends Phaser.GameObjects.Container {
  private sprite: Phaser.GameObjects.Image;
  private wandGlow: Phaser.GameObjects.Image;
  private auraRing: Phaser.GameObjects.Image;
  private shadow: Phaser.GameObjects.Graphics;
  private theme: ThemePalette;

  // Wand tip offset in unscaled sprite space (origin 0.5, 0.92 on 428x628 image)
  private readonly wandOffsetX = 114;
  private readonly wandOffsetY = -362;

  constructor(scene: Phaser.Scene, x: number, y: number, theme: ThemePalette, scale = 0.5) {
    super(scene, x, y);
    this.theme = theme;
    this.setScale(scale);

    this.shadow = scene.add.graphics();
    this.shadow.fillStyle(theme.ink, 0.42);
    this.shadow.fillEllipse(-18, 6, 220, 44);

    this.auraRing = scene.add
      .image(0, -240, 'glow-dot')
      .setScale(9.5)
      .setAlpha(0)
      .setBlendMode('ADD');

    this.sprite = scene.add.image(0, 0, 'aprendiza').setOrigin(0.5, 0.92);

    this.wandGlow = scene.add
      .image(this.wandOffsetX, this.wandOffsetY, 'glow-dot')
      .setScale(3.2)
      .setBlendMode('ADD');

    this.add([this.shadow, this.auraRing, this.sprite, this.wandGlow]);
    this.applyAccessories(theme);
    this.startIdleAnimations();
    scene.add.existing(this);
  }

  public applyAccessories(theme = this.theme): void {
    this.theme = theme;
    const wand = WAND_OPTIONS[protoState.wandIndex % WAND_OPTIONS.length];
    this.wandGlow.setTint(wand.gem);
    this.wandGlow.setAlpha(0.55 + theme.glowAlpha * 0.5);

    // Subtle magical rim tint preview when switching non-base wands/auras
    if (protoState.wandIndex === 0) {
      this.auraRing.setAlpha(0.08).setTint(theme.firefly);
    } else {
      this.auraRing.setAlpha(0.24).setTint(wand.gem);
    }
  }

  public getWandWorldPosition(): Phaser.Math.Vector2 {
    const m = this.getWorldTransformMatrix();
    return new Phaser.Math.Vector2(
      m.tx + this.wandOffsetX * m.scaleX,
      m.ty + this.wandOffsetY * m.scaleY
    );
  }

  public playSpellCast(targetX?: number, targetY?: number, color?: number): void {
    const wand = WAND_OPTIONS[protoState.wandIndex % WAND_OPTIONS.length];
    const burstColor = color ?? wand.gem;

    // Joyful procedural bounce + slight lean forward
    this.scene.tweens.add({
      targets: this.sprite,
      angle: 5,
      scaleY: 1.05,
      scaleX: 0.96,
      duration: 160,
      yoyo: true,
      ease: 'Back.easeOut',
    });

    const origin = this.getWandWorldPosition();
    const emitter = this.scene.add.particles(origin.x, origin.y, 'star-4pt', {
      speed: { min: 55, max: 165 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 700,
      tint: [burstColor, this.theme.cream],
      blendMode: 'ADD',
      emitting: false,
    });
    emitter.setDepth(90);
    emitter.explode(18);
    this.scene.time.delayedCall(800, () => emitter.destroy());

    // Optional flying starlight orb toward a target (e.g., stone bridge runestone!)
    if (targetX !== undefined && targetY !== undefined) {
      const orb = this.scene.add
        .image(origin.x, origin.y, 'star-4pt')
        .setScale(1.1)
        .setTint(burstColor)
        .setBlendMode('ADD')
        .setDepth(92);

      const trail = this.scene.add.particles(0, 0, 'glow-dot', {
        follow: orb,
        scale: { start: 0.45, end: 0 },
        alpha: { start: 0.9, end: 0 },
        lifespan: 360,
        frequency: 22,
        tint: [burstColor, this.theme.cream],
        blendMode: 'ADD',
      });
      trail.setDepth(91);

      this.scene.tweens.add({
        targets: orb,
        x: targetX,
        y: targetY,
        angle: 360,
        duration: 460,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          const hit = this.scene.add.particles(targetX, targetY, 'star-4pt', {
            speed: { min: 40, max: 130 },
            scale: { start: 0.75, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 600,
            tint: [burstColor, this.theme.firefly],
            blendMode: 'ADD',
            emitting: false,
          });
          hit.setDepth(92);
          hit.explode(16);
          orb.destroy();
          trail.stop();
          this.scene.time.delayedCall(650, () => {
            trail.destroy();
            hit.destroy();
          });
        },
      });
    }
  }

  public playGentlePuff(): void {
    // Confianza protegida: playful lilac magic puff + gentle thinking tilt (never scary)
    this.scene.tweens.add({
      targets: this.sprite,
      angle: -4,
      duration: 240,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
    const origin = this.getWandWorldPosition();
    const emitter = this.scene.add.particles(origin.x, origin.y, 'soft-puff', {
      speed: { min: 20, max: 70 },
      scale: { start: 0.45, end: 1.2 },
      alpha: { start: 0.8, end: 0 },
      lifespan: 750,
      tint: [this.theme.sealedLilac, this.theme.cream],
      emitting: false,
    });
    emitter.setDepth(90);
    emitter.explode(10);
    this.scene.time.delayedCall(820, () => emitter.destroy());
  }

  private startIdleAnimations(): void {
    // Subtle breathing squash-and-stretch anchored at boots
    this.scene.tweens.add({
      targets: this.sprite,
      scaleY: 1.022,
      scaleX: 0.988,
      duration: 1850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.scene.tweens.add({
      targets: this.wandGlow,
      scale: 4.1,
      alpha: 0.9,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}

/**
 * Illustrated Phaser 3 wrapper for El Cuervo Guía using the real concept-art sprite
 * with curious perch bob, gentle sway, and warm golden hint halo.
 */
export class CuervoRig extends Phaser.GameObjects.Container {
  private sprite: Phaser.GameObjects.Image;
  private halo: Phaser.GameObjects.Image;
  private theme: ThemePalette;

  constructor(scene: Phaser.Scene, x: number, y: number, theme: ThemePalette, scale = 0.5) {
    super(scene, x, y);
    this.theme = theme;
    this.setScale(scale);

    this.halo = scene.add
      .image(0, -170, 'glow-dot')
      .setScale(7.5)
      .setTint(theme.firefly)
      .setAlpha(0)
      .setBlendMode('ADD');

    this.sprite = scene.add.image(0, 0, 'cuervo').setOrigin(0.5, 0.88);
    this.add([this.halo, this.sprite]);

    // Gentle alert breathing & curious tilt
    scene.tweens.add({
      targets: this.sprite,
      scaleY: 1.025,
      angle: 2.2,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.add.existing(this);
  }

  public playHintPulse(): void {
    this.scene.tweens.add({
      targets: this.halo,
      alpha: { from: 0.8, to: 0 },
      scale: { from: 6.5, to: 10 },
      duration: 950,
      ease: 'Quad.easeOut',
    });
    this.scene.tweens.add({
      targets: this.sprite,
      y: -18,
      angle: -6,
      duration: 210,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeOut',
    });

    const m = this.getWorldTransformMatrix();
    const emitter = this.scene.add.particles(m.tx, m.ty - 90 * m.scaleY, 'star-4pt', {
      speed: { min: 30, max: 85 },
      scale: { start: 0.5, end: 0 },
      alpha: { start: 0.95, end: 0 },
      lifespan: 700,
      tint: [this.theme.firefly, this.theme.turquoise],
      blendMode: 'ADD',
      emitting: false,
    });
    emitter.setDepth(90);
    emitter.explode(10);
    this.scene.time.delayedCall(750, () => emitter.destroy());
  }
}

/**
 * Illustrated Phaser 3 wrapper for La Bicicleta Voladora using the real concept-art sprite
 * with hovering levitation, flight pitch, glowing wheel/wing aura, and starlight contrail.
 */
export class BicicletaRig extends Phaser.GameObjects.Container {
  private sprite: Phaser.GameObjects.Image;
  private frontGlow: Phaser.GameObjects.Image;
  private rearGlow: Phaser.GameObjects.Image;
  private theme: ThemePalette;

  constructor(scene: Phaser.Scene, x: number, y: number, theme: ThemePalette, scale = 0.5) {
    super(scene, x, y);
    this.theme = theme;
    this.setScale(scale);

    this.frontGlow = scene.add
      .image(-92, 56, 'glow-dot')
      .setScale(3.4)
      .setBlendMode('ADD');
    this.rearGlow = scene.add
      .image(96, 18, 'glow-dot')
      .setScale(3.1)
      .setBlendMode('ADD');

    this.sprite = scene.add.image(0, 0, 'bicicleta').setOrigin(0.5, 0.5);
    this.add([this.frontGlow, this.rearGlow, this.sprite]);
    this.applyTrailColor(theme);

    scene.tweens.add({
      targets: this.sprite,
      y: -10,
      angle: 2,
      duration: 1550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.add.existing(this);
  }

  public applyTrailColor(theme = this.theme): void {
    this.theme = theme;
    const tint = protoState.bikeTrailBlue ? theme.starBlue : theme.firefly;
    this.frontGlow.setTint(tint).setAlpha(0.32 + theme.glowAlpha * 0.4);
    this.rearGlow.setTint(tint).setAlpha(0.32 + theme.glowAlpha * 0.4);
  }
}
