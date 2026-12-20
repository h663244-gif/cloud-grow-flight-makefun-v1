// sky-terrain-render.js — the world the plane eats its way across: a dawn
// sky, layered mountain ridges, a sparkling sea, palm islands, the runway
// island, the glowing finish ring, and the clouds themselves in four kinds.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export function planeScreenPosition(state) {
  return {
    x: 640 + state.lateral * 0.55,
    y: 462 - (state.altitude - 52) * 3.1,
  };
}

export function horizonYFor(state) {
  return Math.max(296, Math.min(438, 378 - (state.altitude - 52) * 1.15));
}

// Project a world point (lateral, altitude, distance ahead of the plane)
// to screen space. The camera follows most of the plane's lateral motion,
// so lining up on a cloud reads as steering the plane onto it.
export function projectWorld(state, lateral, altitude, distanceAhead) {
  const plane = planeScreenPosition(state);
  const scale = 520 / (520 + Math.max(0, distanceAhead));
  return {
    x: 640 + (lateral - state.lateral * 0.72) * scale * 2.05,
    y: plane.y - (altitude - state.altitude) * scale * 2.5,
    scale,
  };
}

export function drawSky(ctx, state, time) {
  const horizon = horizonYFor(state);
  const gradient = ctx.createLinearGradient(0, 0, 0, horizon + 60);
  gradient.addColorStop(0, "#1e40af");
  gradient.addColorStop(0.38, "#2f80ed");
  gradient.addColorStop(0.72, "#7fd4f7");
  gradient.addColorStop(1, "#ffd9a0");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, horizon + 2);

  // Fading stars up top, still out at dawn.
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 46; i++) {
    const sx = (i * 173 + 41) % VIEW_WIDTH;
    const sy = (i * 67 + 13) % 150;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.3 + i));
    ctx.globalAlpha = twinkle * (1 - sy / 190);
    ctx.fillRect(sx, sy, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;

  // Low sun with a warm halo, drifting slowly against the lateral motion.
  const sunX = 1046 - state.lateral * 0.22;
  const sunY = horizon - 128;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, "rgba(255,236,170,0.95)");
  halo.addColorStop(0.32, "rgba(255,183,3,0.5)");
  halo.addColorStop(1, "rgba(255,140,66,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fillStyle = "#fff3bf";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sunX, sunY, 38, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd60a";
  ctx.fill();

  // Distant cloud bands, parallax-slow.
  for (let band = 0; band < 7; band++) {
    const drift = ((state.distance * (0.012 + band * 0.006) + band * 340) % 1500) - 120;
    const bx = VIEW_WIDTH - drift;
    const by = 62 + band * 44 + Math.sin(band * 2.7) * 12;
    drawCloudPuffs(ctx, bx, by, 40 + band * 7, "rgba(255,255,255,0.34)", "rgba(190,220,245,0.34)", band * 7 + 3);
  }
  return horizon;
}

function ridgePoints(seed, baseY, amplitude, offset) {
  const points = [];
  for (let x = -80; x <= VIEW_WIDTH + 80; x += 64) {
    const wave =
      Math.sin((x + offset) * 0.006 + seed) * amplitude +
      Math.sin((x + offset) * 0.017 + seed * 2.3) * amplitude * 0.45;
    points.push([x, baseY - Math.abs(wave)]);
  }
  return points;
}

export function drawMountainRidges(ctx, state, horizon) {
  const layers = [
    { seed: 1.7, base: horizon + 6, amp: 118, color: "#5b7fb8", snow: "rgba(255,255,255,0.85)", parallax: 0.05 },
    { seed: 4.2, base: horizon + 16, amp: 84, color: "#2f6690", snow: "rgba(255,255,255,0.7)", parallax: 0.11 },
    { seed: 8.9, base: horizon + 30, amp: 52, color: "#1d7874", snow: "rgba(255,255,255,0.45)", parallax: 0.2 },
  ];
  for (const layer of layers) {
    const offset = state.distance * layer.parallax - state.lateral * layer.parallax * 2.4;
    const points = ridgePoints(layer.seed, layer.base, layer.amp, offset);
    ctx.beginPath();
    ctx.moveTo(-80, horizon + 40);
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.lineTo(VIEW_WIDTH + 80, horizon + 40);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
    // Snow caps on the sharpest peaks.
    ctx.fillStyle = layer.snow;
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i];
      if (y < points[i - 1][1] - 14 && y < points[i + 1][1] - 14) {
        ctx.beginPath();
        ctx.moveTo(x - 17, y + 19);
        ctx.lineTo(x, y);
        ctx.lineTo(x + 17, y + 19);
        ctx.lineTo(x + 6, y + 13);
        ctx.lineTo(x, y + 18);
        ctx.lineTo(x - 7, y + 12);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

export function drawSea(ctx, state, horizon, time) {
  const gradient = ctx.createLinearGradient(0, horizon, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, "#48cae4");
  gradient.addColorStop(0.25, "#0096c7");
  gradient.addColorStop(1, "#023e8a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, horizon, VIEW_WIDTH, VIEW_HEIGHT - horizon);

  // Sun glitter column.
  const sunX = 1046 - state.lateral * 0.22;
  const glitter = ctx.createLinearGradient(sunX - 90, 0, sunX + 90, 0);
  glitter.addColorStop(0, "rgba(255,214,10,0)");
  glitter.addColorStop(0.5, "rgba(255,214,10,0.34)");
  glitter.addColorStop(1, "rgba(255,214,10,0)");
  ctx.fillStyle = glitter;
  ctx.fillRect(sunX - 90, horizon, 180, VIEW_HEIGHT - horizon);

  // Moving sparkle dashes, denser and longer toward the viewer.
  ctx.lineCap = "round";
  for (let row = 0; row < 15; row++) {
    const depth = row / 15;
    const y = horizon + 8 + depth * depth * (VIEW_HEIGHT - horizon - 16);
    const speed = 26 + depth * 150;
    const shift = (state.distance * 0.9 + time * speed * 0.14) % 190;
    ctx.strokeStyle = `rgba(255,255,255,${0.16 + depth * 0.4})`;
    ctx.lineWidth = 1.6 + depth * 3;
    for (let col = -1; col < 8; col++) {
      const x = col * 190 + ((row * 83) % 120) - shift + Math.sin(row * 3 + col) * 22;
      const len = 20 + depth * 58 + ((row * 31 + col * 17) % 26);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
  }
}

// One fluffy cloud body: overlapping puffs with a shaded belly.
export function drawCloudPuffs(ctx, x, y, radius, topColor, bellyColor, seed) {
  const puffs = [
    [0, 0, 0.62], [-0.52, 0.14, 0.46], [0.52, 0.14, 0.48],
    [-0.26, -0.24, 0.44], [0.28, -0.26, 0.46], [0, 0.24, 0.52],
    [-0.78, 0.3, 0.3], [0.8, 0.3, 0.32],
  ];
  ctx.fillStyle = bellyColor;
  for (const [dx, dy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(x + dx * radius, y + dy * radius + radius * 0.14, r * radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = topColor;
  for (let i = 0; i < puffs.length; i++) {
    const [dx, dy, r] = puffs[i];
    const wobble = Math.sin(seed * 1.7 + i * 2.1) * radius * 0.03;
    ctx.beginPath();
    ctx.arc(x + dx * radius, y + dy * radius + wobble, r * radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

const CLOUD_STYLE = {
  puff: { top: "#ffffff", belly: "#bcd9f2" },
  golden: { top: "#ffe66d", belly: "#f4a261" },
  storm: { top: "#5a5a7a", belly: "#33334d" },
  feather: { top: "rgba(255,255,255,0.82)", belly: "rgba(180,220,245,0.7)" },
};

// Draw one edible cloud. options: { sucked, tooBig, showSize }
export function drawEdibleCloud(ctx, cloud, screen, time, options = {}) {
  const radius = Math.max(7, cloud.size * screen.scale * 1.55);
  const bob = Math.sin(time * 1.4 + cloud.wobblePhase) * radius * 0.05;
  const x = screen.x;
  const y = screen.y + bob;
  const style = CLOUD_STYLE[cloud.kind] || CLOUD_STYLE.puff;

  if (cloud.kind === "golden") {
    const glow = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 1.9);
    glow.addColorStop(0, "rgba(255,214,10,0.55)");
    glow.addColorStop(1, "rgba(255,214,10,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius * 2, y - radius * 2, radius * 4, radius * 4);
  }
  if (options.tooBig) {
    ctx.save();
    ctx.strokeStyle = "rgba(239,35,60,0.9)";
    ctx.lineWidth = Math.max(2.5, radius * 0.05);
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.18, radius * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawCloudPuffs(ctx, x, y, radius, style.top, style.belly, cloud.id || 1);

  if (cloud.kind === "storm") {
    // Rain streaks and a flickering lightning bolt under the belly.
    ctx.strokeStyle = "rgba(160,200,255,0.65)";
    ctx.lineWidth = Math.max(1.6, radius * 0.035);
    ctx.lineCap = "round";
    for (let i = -3; i <= 3; i++) {
      const rx = x + i * radius * 0.24 + Math.sin(time * 7 + i * 2) * 3;
      ctx.beginPath();
      ctx.moveTo(rx, y + radius * 0.52);
      ctx.lineTo(rx - radius * 0.1, y + radius * 0.92);
      ctx.stroke();
    }
    if (Math.sin(time * 5.3 + (cloud.id || 0)) > 0.25) {
      ctx.beginPath();
      const bx = x + radius * 0.08;
      const by = y + radius * 0.34;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - radius * 0.2, by + radius * 0.42);
      ctx.lineTo(bx - radius * 0.02, by + radius * 0.42);
      ctx.lineTo(bx - radius * 0.24, by + radius * 0.86);
      ctx.lineTo(bx + radius * 0.22, by + radius * 0.34);
      ctx.lineTo(bx + radius * 0.03, by + radius * 0.34);
      ctx.lineTo(bx + radius * 0.26, by - radius * 0.02);
      ctx.closePath();
      ctx.fillStyle = "#ffd60a";
      ctx.fill();
      ctx.strokeStyle = "#f77f00";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  if (cloud.kind === "feather") {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    for (let i = 0; i < 4; i++) {
      const angle = time * 2 + i * 1.7 + (cloud.id || 0);
      const sx = x + Math.cos(angle) * radius * 0.95;
      const sy = y + Math.sin(angle) * radius * 0.6;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2, radius * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // A face on the bigger clouds: calm normally, alarmed while being sucked in.
  if (radius > 26) {
    const eyeY = y - radius * 0.08;
    const eyeDX = radius * 0.3;
    ctx.fillStyle = cloud.kind === "storm" ? "#ffd60a" : "#274156";
    if (options.sucked) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + side * eyeDX, eyeY, radius * 0.1, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + side * eyeDX + radius * 0.04, eyeY, radius * 0.05, 0, Math.PI * 2);
        ctx.fillStyle = "#102a43";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(x, y + radius * 0.22, radius * 0.11, radius * 0.15, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#7a2d12";
      ctx.fill();
    } else {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + side * eyeDX, eyeY, radius * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = cloud.kind === "storm" ? "#ffd60a" : "#274156";
      ctx.lineWidth = Math.max(2, radius * 0.04);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(x, y + radius * 0.08, radius * 0.16, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      // Rosy cheeks on plain puffs.
      if (cloud.kind === "puff") {
        ctx.fillStyle = "rgba(255,150,170,0.55)";
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(x + side * radius * 0.52, y + radius * 0.12, radius * 0.13, radius * 0.08, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  if (options.showSize && radius > 20) {
    const label = options.tooBig ? `${Math.round(cloud.size)} TOO BIG` : `${Math.round(cloud.size)}`;
    ctx.save();
    ctx.font = `800 ${Math.max(13, radius * 0.3)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    const width = ctx.measureText(label).width + 16;
    const ly = y - radius * 0.86;
    ctx.fillStyle = options.tooBig ? "rgba(160,10,30,0.88)" : "rgba(10,40,70,0.72)";
    ctx.beginPath();
    ctx.roundRect(x - width / 2, ly - radius * 0.24, width, radius * 0.42, 9);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, x, ly + radius * 0.08);
    ctx.restore();
  }
  return { x, y, radius };
}

export function drawIsland(ctx, island, screen, state) {
  const width = island.shoreWidth * screen.scale * 1.9;
  const peak = island.peakHeight * screen.scale * 2.1;
  const x = screen.x;
  const y = screen.y;
  if (width < 14) return;
  // Sand rim and green mound.
  ctx.beginPath();
  ctx.ellipse(x, y, width * 0.62, width * 0.13, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#f4e1a6";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - width * 0.55, y);
  ctx.quadraticCurveTo(x - width * 0.2, y - peak, x + width * 0.04, y - peak * 1.04);
  ctx.quadraticCurveTo(x + width * 0.34, y - peak * 0.72, x + width * 0.55, y);
  ctx.closePath();
  const green = ctx.createLinearGradient(0, y - peak, 0, y);
  green.addColorStop(0, "#74c69d");
  green.addColorStop(1, "#1b7a43");
  ctx.fillStyle = green;
  ctx.fill();
  // Rocky peak with a snow kiss on tall islands.
  if (island.peakHeight > 52) {
    ctx.beginPath();
    ctx.moveTo(x - width * 0.1, y - peak * 0.82);
    ctx.lineTo(x + width * 0.04, y - peak * 1.04);
    ctx.lineTo(x + width * 0.16, y - peak * 0.8);
    ctx.lineTo(x + width * 0.05, y - peak * 0.88);
    ctx.closePath();
    ctx.fillStyle = "#eef6fb";
    ctx.fill();
  }
  // Palms: curved trunks with frond fans.
  const palms = Math.min(island.palmCount, 7);
  for (let i = 0; i < palms; i++) {
    const px = x - width * 0.42 + (i / Math.max(1, palms - 1)) * width * 0.84;
    const py = y - peak * (0.18 + 0.3 * Math.sin((i / palms) * Math.PI));
    const trunk = width * 0.09;
    ctx.strokeStyle = "#8a5a33";
    ctx.lineWidth = Math.max(1.6, width * 0.012);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + trunk * 0.2, py - trunk * 0.7, px + trunk * 0.45, py - trunk);
    ctx.stroke();
    ctx.strokeStyle = "#2d9d5f";
    for (let frond = 0; frond < 5; frond++) {
      const angle = -2.7 + frond * 0.62;
      ctx.beginPath();
      ctx.moveTo(px + trunk * 0.45, py - trunk);
      ctx.quadraticCurveTo(
        px + trunk * 0.45 + Math.cos(angle) * trunk * 0.7,
        py - trunk + Math.sin(angle) * trunk * 0.7 - trunk * 0.18,
        px + trunk * 0.45 + Math.cos(angle) * trunk * 1.05,
        py - trunk + Math.sin(angle) * trunk * 0.55 + trunk * 0.22);
      ctx.stroke();
    }
  }
  void state;
}

export function drawRunwayIsland(ctx, screen, state, time) {
  const width = Math.max(60, 330 * screen.scale * 1.9);
  const x = screen.x;
  const y = screen.y;
  // Island base.
  ctx.beginPath();
  ctx.ellipse(x, y, width * 0.66, width * 0.15, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#f4e1a6";
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - width * 0.02, width * 0.58, width * 0.12, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#2d9d5f";
  ctx.fill();
  // Runway strip in perspective, threshold stripes and edge lights.
  const nearHalf = width * 0.3;
  const farHalf = width * 0.09;
  const runwayTop = y - width * 0.2;
  ctx.beginPath();
  ctx.moveTo(x - nearHalf, y + width * 0.05);
  ctx.lineTo(x - farHalf, runwayTop);
  ctx.lineTo(x + farHalf, runwayTop);
  ctx.lineTo(x + nearHalf, y + width * 0.05);
  ctx.closePath();
  ctx.fillStyle = "#343a40";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2, width * 0.012);
  ctx.beginPath();
  ctx.moveTo(x - nearHalf, y + width * 0.05);
  ctx.lineTo(x - farHalf, runwayTop);
  ctx.moveTo(x + nearHalf, y + width * 0.05);
  ctx.lineTo(x + farHalf, runwayTop);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 5; i++) {
    const t = i / 5;
    const cy = y + width * 0.03 - t * width * 0.21;
    const dashW = width * (0.035 - t * 0.02);
    const dashH = width * (0.035 - t * 0.018);
    ctx.fillRect(x - dashW / 2, cy - dashH / 2, dashW, dashH);
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const cy = y + width * 0.05 - t * width * 0.25;
    const half = nearHalf + (farHalf - nearHalf) * t;
    const blink = Math.sin(time * 4 - i * 0.9) > 0 ? "#ffd60a" : "#ff8a5c";
    ctx.fillStyle = blink;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + side * (half + width * 0.015), cy, Math.max(2.2, width * 0.014), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Control tower with a lit cab.
  const towerX = x + width * 0.42;
  const towerBase = y - width * 0.03;
  const towerH = width * 0.3;
  ctx.fillStyle = "#e8f2fb";
  ctx.fillRect(towerX - width * 0.035, towerBase - towerH, width * 0.07, towerH);
  ctx.fillStyle = "#274156";
  ctx.fillRect(towerX - width * 0.07, towerBase - towerH - width * 0.07, width * 0.14, width * 0.075);
  ctx.fillStyle = "#ffe66d";
  ctx.fillRect(towerX - width * 0.055, towerBase - towerH - width * 0.055, width * 0.11, width * 0.045);
  ctx.fillStyle = Math.sin(time * 3) > 0 ? "#ef233c" : "#7a1020";
  ctx.beginPath();
  ctx.arc(towerX, towerBase - towerH - width * 0.1, Math.max(2.4, width * 0.016), 0, Math.PI * 2);
  ctx.fill();
  void state;
}

// The glowing finish ring: double torus, rotating chevrons, label above.
export function drawTargetRing(ctx, x, y, radius, time, label, ready) {
  ctx.save();
  const pulse = 1 + Math.sin(time * 3.2) * 0.03;
  const r = radius * pulse;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 1.7);
  glow.addColorStop(0, ready ? "rgba(80,255,170,0.34)" : "rgba(255,214,10,0.3)");
  glow.addColorStop(1, "rgba(255,214,10,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 1.8, y - r * 1.8, r * 3.6, r * 3.6);
  for (const [ringRadius, width, color] of [
    [r, Math.max(5, r * 0.13), ready ? "#2ee59d" : "#ffd60a"],
    [r * 0.82, Math.max(3, r * 0.06), "#ffffff"],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x, y, ringRadius, ringRadius * 0.92, 0, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  // Chevrons marching around the ring.
  ctx.fillStyle = ready ? "#2ee59d" : "#ff9e00";
  for (let i = 0; i < 8; i++) {
    const angle = time * 0.9 + (i / 8) * Math.PI * 2;
    const cx = x + Math.cos(angle) * r;
    const cy = y + Math.sin(angle) * r * 0.92;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle + Math.PI / 2);
    const s = Math.max(6, r * 0.13);
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.75, s * 0.6);
    ctx.lineTo(-s * 0.75, s * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (label) {
    ctx.font = `900 ${Math.max(15, r * 0.3)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(10,40,70,0.85)";
    ctx.strokeText(label, x, y - r - 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, x, y - r - 14);
  }
  ctx.restore();
}
