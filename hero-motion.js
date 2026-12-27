const ease = x => {
  const t = Math.max(0, Math.min(1, x));
  return t*t*(3 - 2*t);
};

// A movement has an approach, a hold and a return. The second interval can
// be longer, e.g. letting the mug settle back on the desk before releasing it.
function gesture(t, start, up, end, down) {
  return ease((t - start)/up) * (1 - ease((t - end)/down));
}

export function createMotion() {
  let time = 0, line = 0, attention = 0;
  return (pose, delta, waveTime, themeTime, reduced) => {
    if (reduced) {
      Object.assign(pose, { time: 0, wave: Number(waveTime >= 0), swing: 0, type: 0,
        stretch: 0, grip: 0, sip: 0, drink: 0, breath: 0, blink: 0, wink: 0, tilt: 0,
        bounce: 0, line: 0 });
      return;
    }
    const dt = Math.min(.1, delta / 1000);
    time += dt;
    const t = time % 24;
    const wave = gesture(waveTime, 0, .39, 1.23, .46);
    const reaction = gesture(themeTime, 0, .21, .35, .47);
    // A visitor interaction takes priority over an idle gesture.
    const busy = Math.max(pose.point, pose.screen, wave);
    attention += (busy - attention) * (1 - Math.exp(-dt*12));
    const interruption = Math.max(busy, attention);
    const idle = 1 - ease(interruption);
    const stretch = gesture(t, 15.2, .94, 17.14, 1.08) * idle;
    // An interrupted sip still lowers the drink before opening the fingers.
    const sip = gesture(t, 6.82, .98, 9.04, .98) * (1 - ease(interruption/.63));
    const grip = gesture(t, 6.17, .64, 10.03, .7) * (1 - ease((interruption-.63)/.37));
    const typing = gesture(t,.76,.62,4.25,.55) + gesture(t,10.97,.56,13.92,.55) +
      gesture(t,19.31,.53,22.14,.54);
    const working = Math.min(1, typing*idle + pose.screen);
    // Advance the UVs in short bursts as the keys are pressed. No texture uploads.
    line += dt * working * (1.72 + .78*Math.sin(time*5.1));
    pose.time = time;
    pose.line = line;
    pose.type = working;
    pose.wave = wave * (1-grip);
    pose.swing = Math.sin(waveTime*13.6);
    pose.breath = Math.sin(time*1.79) + .17*Math.sin(time*3.58);
    pose.stretch = stretch;
    pose.grip = grip;
    pose.sip = sip;
    pose.drink = gesture(t, 7.81, .42, 8.63, .4)*sip;
    pose.blink = Math.max(gesture(t, 3.07, .085, 3.18, .115),
      gesture(t, 12.29, .082, 12.4, .12), gesture(t, 20.64, .08, 20.75, .115),
      gesture(t, 23.42, .09, 23.54, .12),
      gesture(t, 15.85, .21, 17.29, .23)*idle, pose.drink);
    pose.wink = gesture(themeTime, .12, .13, .38, .15);
    pose.bounce = reaction - .23*gesture(themeTime,.4,.16,.66,.26);
    pose.tilt = reaction * (pose.night > .5 ? 1 : -1);
  };
}
