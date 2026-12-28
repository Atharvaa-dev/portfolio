// Offline artwork generator for gestures.js. Never imported by the page.
import { makeModel } from './models.js';

export function renderGestures(renderer) {
  const draw = makeModel(renderer, 'developer');
  const poses = [
    {}, { blink: .52 }, { blink: 1 },
    ...[.32, .65, 1, 1, 1].map((type, i) => ({
      type, time: i*.169, breath: .95*Math.sin(i*1.66)
    })),
    ...[.18, .4, .64, .86].map(wave => ({ wave })),
    ...[-1, -.53, 0, .53, 1].map(swing => ({ wave: 1, swing })),
    ...[-1.15, -.75, -.37, .37, .75, 1.15].map(x => ({ x, y: .02 })),
    ...[.32, .66, 1].map(t => ({ tilt: t, bounce: t, wink: t })),
    ...[.5, 1].map(point => ({ point, slope: .08 }))
  ];
  const frame = document.createElement('canvas');
  frame.width = 500;
  frame.height = 400;
  const ctx = frame.getContext('2d', { willReadFrequently: true });
  const sheet = document.createElement('canvas');
  sheet.width = 176 * 6;
  sheet.height = 236 * 5;
  const output = sheet.getContext('2d');
  poses.forEach((pose, i) => {
    draw(ctx, 0, 0, pose);
    // The last two poses include the outstretched arm.
    const x = i < 26 ? 176 : 72;
    const width = 352 - x;
    const dx = i < 26 ? (i % 6)*176 : 352 + (i-26)*280;
    output.drawImage(frame, x, 0, width, 236, dx, Math.floor(i/6)*236, width, 236);
  });
  return sheet;
}
