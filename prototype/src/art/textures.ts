import Phaser from 'phaser';
import { ThemePalette } from '../theme';

/**
 * Generates shared soft-glow and star textures once for Phaser particle emitters & FX.
 */
export function ensureSharedTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists('glow-dot')) {
    const g = scene.add.graphics();
    g.fillStyle(0xffffff, 0.14);
    g.fillCircle(24, 24, 22);
    g.fillStyle(0xffffff, 0.35);
    g.fillCircle(24, 24, 13);
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(24, 24, 6);
    g.generateTexture('glow-dot', 48, 48);
    g.destroy();
  }

  if (!scene.textures.exists('star-4pt')) {
    const g = scene.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.beginPath();
    g.moveTo(16, 1);
    g.lineTo(20, 12);
    g.lineTo(31, 16);
    g.lineTo(20, 20);
    g.lineTo(16, 31);
    g.lineTo(12, 20);
    g.lineTo(1, 16);
    g.lineTo(12, 12);
    g.closePath();
    g.fillPath();
    g.generateTexture('star-4pt', 32, 32);
    g.destroy();
  }

  if (!scene.textures.exists('soft-puff')) {
    const g = scene.add.graphics();
    g.fillStyle(0xffffff, 0.45);
    g.fillCircle(24, 24, 20);
    g.fillStyle(0xffffff, 0.75);
    g.fillCircle(20, 20, 12);
    g.generateTexture('soft-puff', 48, 48);
    g.destroy();
  }
}

/**
 * Draws the smooth nocturnal sky gradient + twinkling background stars + floating fireflies.
 */
export function drawNocturnalBackdrop(
  scene: Phaser.Scene,
  theme: ThemePalette,
  width = 1280,
  height = 720,
  withFireflies = true
): void {
  const sky = scene.add.graphics();
  sky.fillGradientStyle(theme.skyTop, theme.skyTop, theme.skyMid, theme.skyMid, 1);
  sky.fillRect(0, 0, width, height * 0.58);
  sky.fillGradientStyle(theme.skyMid, theme.skyMid, theme.skyBottom, theme.skyBottom, 1);
  sky.fillRect(0, height * 0.58, width, height * 0.42);

  // Subtle decorative stars
  const starCount = 65;
  for (let i = 0; i < starCount; i++) {
    const x = ((i * 197 + 43) % (width - 40)) + 20;
    const y = ((i * 131 + 29) % Math.floor(height * 0.75)) + 16;
    const size = i % 7 === 0 ? 0.42 : 0.22;
    const star = scene.add.image(x, y, i % 5 === 0 ? 'star-4pt' : 'glow-dot');
    star.setScale(size);
    star.setTint(i % 4 === 0 ? theme.firefly : theme.cream);
    star.setAlpha(0.35 + (i % 5) * 0.12);

    scene.tweens.add({
      targets: star,
      alpha: { from: star.alpha, to: Math.min(0.95, star.alpha + 0.35) },
      duration: 1800 + (i % 6) * 450,
      yoyo: true,
      repeat: -1,
      delay: (i * 170) % 2400,
    });
  }

  if (withFireflies) {
    const emitter = scene.add.particles(0, 0, 'glow-dot', {
      x: { min: 40, max: width - 40 },
      y: { min: 70, max: height - 60 },
      lifespan: { min: 4500, max: 7500 },
      speedX: { min: -14, max: 14 },
      speedY: { min: -16, max: 8 },
      scale: { start: 0.16, end: 0.04 },
      alpha: { start: 0, end: 0.75, ease: 'Sine.easeInOut' },
      tint: [theme.firefly, theme.cream],
      quantity: 1,
      frequency: 520,
      blendMode: 'ADD',
    });
    emitter.setDepth(50);
  }
}

/**
 * Draws a thick-outline cartoon 5-pointed star (Estrella Azul / Estrella Roja / Gold).
 */
export function drawFivePointStar(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fillColor: number,
  inkColor: number,
  lineWidth = 3
): void {
  const points: Phaser.Types.Math.Vector2Like[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
  }
  g.fillStyle(fillColor, 1);
  g.lineStyle(lineWidth, inkColor, 1);
  g.beginPath();
  g.moveTo(points[0].x!, points[0].y!);
  for (let i = 1; i < points.length; i++) {
    g.lineTo(points[i].x!, points[i].y!);
  }
  g.closePath();
  g.fillPath();
  g.strokePath();

  // Warm inner highlight
  g.fillStyle(0xffffff, 0.45);
  g.fillCircle(cx - outerR * 0.18, cy - outerR * 0.18, outerR * 0.22);
}

/**
 * Reusable pill/rounded button built in Phaser for tactile kid-friendly UI.
 */
export function createMagicButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  theme: ThemePalette,
  options: {
    fill?: number;
    border?: number;
    textColor?: string;
    fontSize?: string;
    onClick: () => void;
  }
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const bg = scene.add.graphics();
  const fill = options.fill ?? theme.panelBg;
  const border = options.border ?? theme.gold;

  const drawBg = (hover: boolean) => {
    bg.clear();
    bg.fillStyle(theme.ink, 0.55);
    bg.fillRoundedRect(-width / 2 + 2, -height / 2 + 4, width, height, 16);
    bg.fillStyle(hover ? Phaser.Display.Color.IntegerToColor(fill).brighten(16).color : fill, 1);
    bg.lineStyle(3, hover ? theme.firefly : border, 1);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, 16);
    bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 16);
  };

  drawBg(false);
  const txt = scene.add
    .text(0, 0, label, {
      fontFamily: 'Trebuchet MS, Nunito, sans-serif',
      fontSize: options.fontSize ?? '18px',
      fontStyle: 'bold',
      color: options.textColor ?? theme.creamCss,
    })
    .setOrigin(0.5);

  container.add([bg, txt]);
  container.setSize(width, height);
  container.setInteractive({ useHandCursor: true });

  container.on('pointerover', () => {
    drawBg(true);
    scene.tweens.add({ targets: container, scale: 1.04, duration: 90 });
  });
  container.on('pointerout', () => {
    drawBg(false);
    scene.tweens.add({ targets: container, scale: 1, duration: 90 });
  });
  container.on('pointerdown', () => {
    scene.tweens.add({
      targets: container,
      scale: 0.96,
      duration: 60,
      yoyo: true,
      onComplete: () => options.onClick(),
    });
  });

  return container;
}
