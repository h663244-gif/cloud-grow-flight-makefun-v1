// plane-render.js — the aircraft, drawn in a side-chase view so the mouth
// that swallows clouds is always visible. Five forms share one silhouette
// language and morph as the plane grows: paper dart, prop pup, twin gull,
// cloud liner, and finally a sky whale with flippers and a spout.

function roundedPath(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const [px, py] = points[i - 1];
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
  }
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, rotation, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function planeLengthForStage(stage) {
  return 178 * stage.bodyScale;
}

export function planeMouthPosition(state, planeX, planeY) {
  const length = planeLengthForStage(state.stage);
  return { x: planeX + length * 0.52, y: planeY - length * 0.04, length };
}

function drawPaperDart(ctx, length, time) {
  const flutter = Math.sin(time * 9) * length * 0.02;
  // Folded paper: bright top wing, shaded lower fold, blue crease lines.
  ctx.beginPath();
  ctx.moveTo(length * 0.55, 0);
  ctx.lineTo(-length * 0.5, -length * 0.3 + flutter);
  ctx.lineTo(-length * 0.28, length * 0.02);
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#9fc7e8";
  ctx.lineWidth = Math.max(1.5, length * 0.02);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(length * 0.55, 0);
  ctx.lineTo(-length * 0.28, length * 0.02);
  ctx.lineTo(-length * 0.42, length * 0.3 - flutter);
  ctx.closePath();
  ctx.fillStyle = "#cfe6f7";
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(length * 0.55, 0);
  ctx.lineTo(-length * 0.34, length * 0.05);
  ctx.strokeStyle = "#5b9bd5";
  ctx.stroke();
  // A tiny open beak-mouth at the nose: even paper wants clouds.
  ellipse(ctx, length * 0.5, length * 0.03, length * 0.07, length * 0.1, 0.3, "#ff8a5c");
}

function drawPropPlane(ctx, length, time, twin) {
  const body = twin ? "#fdf3e3" : "#fff7ea";
  const accent = twin ? "#2a9d8f" : "#e76f51";
  // Far wing and tailplane behind the fuselage.
  roundedPath(ctx, [[-length * 0.05, -length * 0.06], [length * 0.16, -length * 0.34],
    [length * 0.3, -length * 0.32], [length * 0.2, -length * 0.02]]);
  ctx.fillStyle = accent;
  ctx.fill();
  roundedPath(ctx, [[-length * 0.46, -length * 0.02], [-length * 0.58, -length * 0.3],
    [-length * 0.4, -length * 0.3], [-length * 0.3, -length * 0.04]]);
  ctx.fillStyle = accent;
  ctx.fill();
  // Fuselage with a warm belly shade.
  ellipse(ctx, 0, 0, length * 0.52, length * 0.17, -0.03, body);
  ellipse(ctx, length * 0.02, length * 0.09, length * 0.44, length * 0.1, -0.02, "#f2d8b8");
  // Stripe and windows.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, length * 0.52, length * 0.17, -0.03, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(-length * 0.55, length * 0.02, length * 1.1, length * 0.07);
  ctx.restore();
  const windows = twin ? 7 : 4;
  for (let i = 0; i < windows; i++) {
    ellipse(ctx, -length * 0.3 + i * length * 0.11, -length * 0.06,
      length * 0.032, length * 0.042, 0, "#274156");
  }
  // Cockpit bubble.
  ellipse(ctx, length * 0.3, -length * 0.12, length * 0.1, length * 0.075, -0.25, "#bfe7ff");
  ellipse(ctx, length * 0.33, -length * 0.145, length * 0.04, length * 0.028, -0.25, "#ffffff");
  // Near wing sweeping toward the viewer, engine nacelle(s) on it.
  roundedPath(ctx, [[length * 0.14, length * 0.08], [-length * 0.28, length * 0.44],
    [-length * 0.02, length * 0.47], [length * 0.3, length * 0.14]]);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.strokeStyle = "rgba(39,65,86,0.35)";
  ctx.lineWidth = Math.max(1.5, length * 0.012);
  ctx.stroke();
  const engines = twin ? [[0.04, 0.2], [-0.14, 0.33]] : [[0.02, 0.24]];
  for (const [offsetX, offsetY] of engines) {
    ellipse(ctx, length * offsetX, length * offsetY, length * 0.11, length * 0.07, 0.5, "#274156");
    ellipse(ctx, length * (offsetX + 0.05), length * (offsetY - 0.035),
      length * 0.04, length * 0.045, 0.5, "#0e2233");
  }
  // Spinning prop blur at the nose, around the cloud-swallowing intake.
  ctx.save();
  ctx.translate(length * 0.53, -length * 0.02);
  ctx.rotate(time * 28);
  ctx.fillStyle = "rgba(39,65,86,0.28)";
  ellipse(ctx, 0, -length * 0.2, length * 0.035, length * 0.2, 0, "rgba(39,65,86,0.28)");
  ellipse(ctx, 0, length * 0.2, length * 0.035, length * 0.2, 0, "rgba(39,65,86,0.28)");
  ctx.restore();
  ellipse(ctx, length * 0.52, -length * 0.02, length * 0.055, length * 0.085, 0, "#ff8a5c");
  ellipse(ctx, length * 0.535, -length * 0.02, length * 0.03, length * 0.05, 0, "#7a2d12");
}

function drawAirliner(ctx, length, time) {
  // Swept far wing and tall tail fin with a cloud badge.
  roundedPath(ctx, [[length * 0.02, -length * 0.08], [length * 0.34, -length * 0.42],
    [length * 0.44, -length * 0.4], [length * 0.26, -length * 0.03]]);
  ctx.fillStyle = "#4361ee";
  ctx.fill();
  roundedPath(ctx, [[-length * 0.42, -length * 0.05], [-length * 0.6, -length * 0.46],
    [-length * 0.38, -length * 0.44], [-length * 0.26, -length * 0.08]]);
  ctx.fillStyle = "#4361ee";
  ctx.fill();
  ellipse(ctx, -length * 0.44, -length * 0.32, length * 0.07, length * 0.05, 0, "#ffffff");
  ellipse(ctx, -length * 0.38, -length * 0.29, length * 0.055, length * 0.04, 0, "#ffffff");
  // Long fuselage, blue belly, gold cheatline.
  ellipse(ctx, 0, 0, length * 0.55, length * 0.155, -0.02, "#ffffff");
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, length * 0.55, length * 0.155, -0.02, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#4361ee";
  ctx.fillRect(-length * 0.58, length * 0.07, length * 1.16, length * 0.12);
  ctx.fillStyle = "#ffb703";
  ctx.fillRect(-length * 0.58, length * 0.045, length * 1.16, length * 0.028);
  ctx.restore();
  for (let i = 0; i < 11; i++) {
    ellipse(ctx, -length * 0.38 + i * length * 0.072, -length * 0.045,
      length * 0.024, length * 0.034, 0, "#274156");
  }
  // Cockpit visor.
  roundedPath(ctx, [[length * 0.34, -length * 0.11], [length * 0.5, -length * 0.05],
    [length * 0.48, length * 0.01], [length * 0.33, -length * 0.01]]);
  ctx.fillStyle = "#16324a";
  ctx.fill();
  // Near swept wing with two big intakes.
  roundedPath(ctx, [[length * 0.16, length * 0.07], [-length * 0.34, length * 0.5],
    [-length * 0.06, length * 0.52], [length * 0.34, length * 0.13]]);
  ctx.fillStyle = "#3a0ca3";
  ctx.fill();
  for (const [offsetX, offsetY] of [[0.12, 0.22], [-0.1, 0.36]]) {
    ellipse(ctx, length * offsetX, length * offsetY, length * 0.1, length * 0.07, 0.45, "#9db8cc");
    ellipse(ctx, length * (offsetX + 0.05), length * (offsetY - 0.035),
      length * 0.042, length * 0.045, 0.45, "#0e2233");
  }
  // The nose intake-mouth, ringed in gold: this liner eats weather.
  ellipse(ctx, length * 0.535, length * 0.02, length * 0.045, length * 0.075, 0, "#ffb703");
  ellipse(ctx, length * 0.545, length * 0.02, length * 0.028, length * 0.052, 0, "#7a2d12");
  void time;
}

function drawSkyWhale(ctx, length, time) {
  const sway = Math.sin(time * 1.7) * length * 0.02;
  // Tail fluke, gently beating.
  roundedPath(ctx, [[-length * 0.42, sway], [-length * 0.66, -length * 0.26 + sway * 1.6],
    [-length * 0.56, sway], [-length * 0.66, length * 0.24 + sway * 1.6]]);
  ctx.fillStyle = "#2b6cb0";
  ctx.fill();
  // Far flipper.
  roundedPath(ctx, [[length * 0.05, -length * 0.1], [length * 0.3, -length * 0.4],
    [length * 0.42, -length * 0.36], [length * 0.24, -length * 0.04]]);
  ctx.fillStyle = "#2b6cb0";
  ctx.fill();
  // Dorsal fin.
  roundedPath(ctx, [[-length * 0.18, -length * 0.2], [-length * 0.3, -length * 0.42],
    [-length * 0.02, -length * 0.24]]);
  ctx.fillStyle = "#2b6cb0";
  ctx.fill();
  // Great rounded body with a cream belly and throat pleats.
  ellipse(ctx, 0, 0, length * 0.54, length * 0.27, -0.02, "#3d8bfd");
  ellipse(ctx, length * 0.04, length * 0.13, length * 0.46, length * 0.17, -0.02, "#fdf0d5");
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, length * 0.54, length * 0.27, -0.02, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = "rgba(43,108,176,0.4)";
  ctx.lineWidth = Math.max(2, length * 0.012);
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(length * (0.08 + i * 0.07), length * 0.3, length * (0.2 - i * 0.012), Math.PI * 1.15, Math.PI * 1.75);
    ctx.stroke();
  }
  // Sunlit sheen along the back.
  ellipse(ctx, -length * 0.08, -length * 0.17, length * 0.36, length * 0.09, -0.06, "rgba(255,255,255,0.35)");
  ctx.restore();
  // Cabin windows along the flank: passengers ride the whale.
  for (let i = 0; i < 8; i++) {
    ellipse(ctx, -length * 0.32 + i * length * 0.085, -length * 0.05,
      length * 0.026, length * 0.036, 0, "#fff3bf");
  }
  // Near flipper-wing sweeping toward the viewer.
  roundedPath(ctx, [[length * 0.12, length * 0.14], [-length * 0.3, length * 0.52],
    [-length * 0.02, length * 0.54], [length * 0.3, length * 0.2]]);
  ctx.fillStyle = "#2b6cb0";
  ctx.fill();
  ctx.strokeStyle = "rgba(14,34,51,0.35)";
  ctx.lineWidth = Math.max(2, length * 0.01);
  ctx.stroke();
  // Eye, cheerful and huge.
  ellipse(ctx, length * 0.36, -length * 0.12, length * 0.045, length * 0.055, 0, "#ffffff");
  ellipse(ctx, length * 0.375, -length * 0.115, length * 0.026, length * 0.034, 0, "#102a43");
  ellipse(ctx, length * 0.385, -length * 0.13, length * 0.01, length * 0.013, 0, "#ffffff");
  // The great open mouth at the nose, mid-swallow: dark throat, pink
  // tongue, little white teeth along the upper lip.
  ctx.save();
  ctx.translate(length * 0.47, length * 0.03);
  ctx.rotate(0.12);
  ellipse(ctx, 0, 0, length * 0.11, length * 0.16, 0, "#5c1a1a");
  ellipse(ctx, length * 0.01, length * 0.09, length * 0.085, length * 0.07, 0, "#ff8fa3");
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 5; i++) {
    const tx = -length * 0.07 + i * length * 0.035;
    ctx.beginPath();
    ctx.moveTo(tx, -length * 0.145);
    ctx.lineTo(tx + length * 0.018, -length * 0.09);
    ctx.lineTo(tx + length * 0.036, -length * 0.145);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Cloud-spout from the blowhole: swallowed weather, exhaled as puffs.
  for (let i = 0; i < 4; i++) {
    const puffAge = (time * 0.55 + i * 0.25) % 1;
    const px = length * 0.18 - puffAge * length * 0.16;
    const py = -length * 0.27 - puffAge * length * 0.3;
    const pr = length * (0.035 + puffAge * 0.07);
    ctx.globalAlpha = 0.75 * (1 - puffAge);
    ellipse(ctx, px, py, pr, pr * 0.72, 0, "#ffffff");
  }
  ctx.globalAlpha = 1;
}

const FORM_DRAWERS = {
  paper: (ctx, length, time) => drawPaperDart(ctx, length, time),
  prop: (ctx, length, time) => drawPropPlane(ctx, length, time, false),
  twin: (ctx, length, time) => drawPropPlane(ctx, length, time, true),
  airliner: (ctx, length, time) => drawAirliner(ctx, length, time),
  skywhale: (ctx, length, time) => drawSkyWhale(ctx, length, time),
};

// Draw the player's plane. options: { form, length, alpha, label }
export function drawPlane(ctx, x, y, state, time, options = {}) {
  const form = options.form || state.stage.form;
  const length = options.length || planeLengthForStage(state.stage);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.06 - state.pitch * 0.35 + state.bank * 0.1);
  if (options.alpha !== undefined) ctx.globalAlpha = options.alpha;
  // Soft shadow-glow so the plane pops off sky and sea alike.
  ctx.shadowColor = "rgba(10,40,70,0.45)";
  ctx.shadowBlur = Math.max(6, length * 0.06);
  ctx.shadowOffsetY = length * 0.05;
  FORM_DRAWERS[form](ctx, length, time);
  ctx.restore();
  if (options.label) {
    ctx.save();
    ctx.font = `800 ${Math.max(13, length * 0.11)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(10,40,70,0.75)";
    ctx.strokeText(options.label, x, y + length * 0.42);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(options.label, x, y + length * 0.42);
    ctx.restore();
  }
}

// The growth trail: smaller earlier forms trailing behind, each labelled,
// so a glance reads PAPER -> PROP -> LINER -> WHALE. Shown on the cover,
// on the title, and for a few seconds after every form-up.
export function drawGrowthTrail(ctx, planeX, planeY, state, time) {
  const trail = [
    { form: "paper", length: 70, dx: -478, dy: 52, label: "PAPER" },
    { form: "prop", length: 116, dx: -356, dy: 14, label: "PROP" },
    { form: "airliner", length: 176, dx: -206, dy: -16, label: "LINER" },
  ];
  ctx.save();
  // Dashed growth path threading the forms.
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 4;
  ctx.setLineDash([2, 14]);
  ctx.lineCap = "round";
  ctx.beginPath();
  const points = trail.map((t) => [planeX + t.dx, planeY + t.dy]);
  points.push([planeX - planeLengthForStage(state.stage) * 0.55, planeY]);
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const [px, py] = points[i - 1];
    ctx.quadraticCurveTo(px + 40, py - 46, x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  for (const ghost of trail) {
    drawPlane(ctx, planeX + ghost.dx, planeY + ghost.dy, state, time, {
      form: ghost.form, length: ghost.length, alpha: 0.96, label: ghost.label,
    });
  }
  // Plus-signs between forms: eating is what connects them.
  ctx.save();
  ctx.font = "900 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd60a";
  ctx.strokeStyle = "rgba(10,40,70,0.8)";
  ctx.lineWidth = 5;
  for (const [x, y] of [[planeX - 416, planeY - 6], [planeX - 282, planeY - 40], [planeX - 104, planeY - 58]]) {
    ctx.strokeText("+", x, y);
    ctx.fillText("+", x, y);
  }
  ctx.restore();
}

// Suction streaks spiralling from a cloud into the plane's mouth.
export function drawSuction(ctx, mouthX, mouthY, cloudX, cloudY, cloudRadius, time) {
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const phase = (time * 1.6 + i / 9) % 1;
    const angle = i * 2.4 + phase * 5.2;
    const spread = cloudRadius * (1 - phase) * 0.85;
    const sx = cloudX + (mouthX - cloudX) * phase + Math.cos(angle) * spread;
    const sy = cloudY + (mouthY - cloudY) * phase + Math.sin(angle) * spread * 0.62;
    const ex = cloudX + (mouthX - cloudX) * Math.min(1, phase + 0.14) +
      Math.cos(angle + 0.7) * spread * 0.8;
    const ey = cloudY + (mouthY - cloudY) * Math.min(1, phase + 0.14) +
      Math.sin(angle + 0.7) * spread * 0.5;
    ctx.strokeStyle = phase > 0.5
      ? `rgba(255,158,0,${0.45 + phase * 0.55})`
      : `rgba(72,202,228,${0.4 + phase * 0.6})`;
    ctx.lineWidth = 3.5 + phase * 5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
  // Mouth glow ring.
  ctx.strokeStyle = "rgba(255,214,10,0.9)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(mouthX, mouthY, 16 + Math.sin(time * 10) * 3, 24 + Math.sin(time * 10) * 4, 0.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
