// hud-instruments.js — lit cockpit instruments over the chase view:
// altitude / speed / heading gauges, fuel-hull-charge bars, the growth
// meter, the lane objective, message banners and every overlay screen.

import { CATALOG_COUNTS, nextStageForGrowth } from "./cloud-catalog.js";

function panel(ctx, x, y, width, height, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

function gauge(ctx, x, y, radius, label, valueText, fraction, accent) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#0b2239";
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = accent;
  ctx.stroke();
  // Tick marks around the dial.
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineCap = "round";
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const inner = radius * (i % 5 === 0 ? 0.72 : 0.8);
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
    ctx.lineTo(x + Math.cos(angle) * radius * 0.9, y + Math.sin(angle) * radius * 0.9);
    ctx.stroke();
  }
  // Needle.
  const needleAngle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = "#ffd60a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needleAngle) * radius * 0.78, y + Math.sin(needleAngle) * radius * 0.78);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd60a";
  ctx.fill();
  ctx.textAlign = "center";
  ctx.font = `800 ${radius * 0.34}px system-ui, sans-serif`;
  ctx.fillStyle = "#7fd4f7";
  ctx.fillText(label, x, y - radius * 0.34);
  ctx.font = `900 ${radius * 0.42}px system-ui, sans-serif`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(valueText, x, y + radius * 0.62);
  ctx.restore();
}

function meterBar(ctx, x, y, width, label, fraction, color, valueText) {
  ctx.save();
  ctx.font = "800 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#bfe7ff";
  ctx.fillText(label, x, y - 5);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(valueText, x + width, y - 5);
  panel(ctx, x, y, width, 15, 7, "rgba(255,255,255,0.18)");
  const filled = Math.max(0, Math.min(1, fraction)) * width;
  if (filled > 4) panel(ctx, x, y, filled, 15, 7, color);
  ctx.restore();
}

export function drawHud(ctx, state, time, options = {}) {
  // Top-left: game name and lane. Top-right: score and combo.
  panel(ctx, 16, 14, 430, 66, 14, "rgba(8,32,56,0.66)");
  ctx.save();
  ctx.textAlign = "left";
  ctx.font = "900 25px system-ui, sans-serif";
  ctx.fillStyle = "#ffd60a";
  ctx.fillText("CLOUD-GROW FLIGHT", 32, 45);
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillStyle = "#eaf6ff";
  ctx.fillText(state.lane.name, 32, 69);
  ctx.restore();

  panel(ctx, 958, 14, 306, 66, 14, "rgba(8,32,56,0.66)");
  ctx.save();
  ctx.textAlign = "right";
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`SCORE ${state.score.toLocaleString("en-US")}`, 1246, 47);
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillStyle = state.combo >= 3 ? "#ffd60a" : "#bfe7ff";
  ctx.fillText(
    state.combo >= 2 ? `COMBO x${state.combo}  ·  ${state.cloudsEaten} clouds eaten` :
      `${state.cloudsEaten} clouds eaten`,
    1246, 71);
  ctx.restore();

  // Objective ribbon under the top panels (hidden under the cover headline).
  const stageDone = state.stage.stage >= state.lane.targetStage;
  const cloudsDone = state.cloudsEaten >= state.lane.targetClouds;
  if (!options.hideObjective) {
  panel(ctx, 386, 88, 508, 38, 19, "rgba(8,32,56,0.6)");
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.fillStyle = stageDone && cloudsDone ? "#2ee59d" : "#ffffff";
  ctx.fillText(
    stageDone && cloudsDone
      ? "BIG ENOUGH! Fly the finish ring over the runway"
      : `EAT CLOUDS: reach stage ${state.lane.targetStage} (${state.stage.stage}) · ${state.cloudsEaten}/${state.lane.targetClouds} clouds`,
    640, 113);
  ctx.restore();
  }

  // Bottom instrument deck.
  const deckY = 592;
  panel(ctx, 0, deckY, 1280, 128, 0, "rgba(6,26,46,0.88)");
  ctx.fillStyle = "#ffd60a";
  ctx.fillRect(0, deckY, 1280, 4);

  const altitudeFeet = Math.round(state.altitude * 95);
  gauge(ctx, 86, deckY + 64, 54, "ALT FT", `${altitudeFeet}`, state.altitude / 118, "#48cae4");
  gauge(ctx, 212, deckY + 64, 54, "SPD KT", `${Math.round(state.speed * 1.9)}`, state.speed / 175, "#ff9e00");
  gauge(ctx, 338, deckY + 64, 54, "HDG",
    `${String(Math.round(state.heading)).padStart(3, "0")}°`, state.heading / 360, "#2ee59d");

  // Artificial horizon mini-gauge.
  ctx.save();
  const hx = 452;
  const hy = deckY + 64;
  ctx.beginPath();
  ctx.arc(hx, hy, 44, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(hx, hy);
  ctx.rotate(-state.bank * 0.8);
  ctx.fillStyle = "#2f80ed";
  ctx.fillRect(-60, -60 + state.pitch * 40, 120, 60);
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(-60, state.pitch * 40, 120, 60);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, 44, 0, Math.PI * 2);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "#eaf6ff";
  ctx.stroke();
  ctx.strokeStyle = "#ffd60a";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(hx - 26, hy);
  ctx.lineTo(hx - 8, hy);
  ctx.moveTo(hx + 8, hy);
  ctx.lineTo(hx + 26, hy);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx, hy, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd60a";
  ctx.fill();
  ctx.restore();

  // Growth meter: the heart of the game, big and centre-deck.
  const next = nextStageForGrowth(state.growth);
  const growthFraction = next
    ? (state.growth - state.stage.growthNeeded) /
      Math.max(1, next.growthNeeded - state.stage.growthNeeded)
    : 1;
  ctx.save();
  ctx.textAlign = "left";
  ctx.font = "900 24px system-ui, sans-serif";
  ctx.fillStyle = "#ffd60a";
  ctx.fillText(`STAGE ${state.stage.stage}/60 · ${state.stage.formName}`, 524, deckY + 34);
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.fillStyle = "#bfe7ff";
  ctx.fillText(`mouth swallows clouds up to size ${Math.round(state.stage.maxCloudSize)}`, 524, deckY + 54);
  ctx.restore();
  meterBar(ctx, 524, deckY + 78, 330, "GROWTH", growthFraction, "#2ee59d",
    next ? `${state.growth}/${next.growthNeeded}` : "MAX SIZE");

  // Lane progress with a plane marker and the runway at the end.
  const progress = Math.max(0, Math.min(1, state.distance / state.lane.distance));
  meterBar(ctx, 524, deckY + 110, 330, `LANE TO ${state.lane.runwayIsland.toUpperCase()}`,
    progress, "#48cae4", `${Math.round(progress * 100)}%`);
  ctx.save();
  ctx.font = "16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✈", 524 + progress * 330, deckY + 106);
  ctx.restore();

  // Fuel / hull / charge.
  meterBar(ctx, 892, deckY + 34, 352, "FUEL", state.fuel / 100,
    state.fuel < 22 ? "#ef233c" : "#ff9e00", `${Math.max(0, Math.round(state.fuel))}%`);
  meterBar(ctx, 892, deckY + 70, 352, "HULL", state.hull / 100,
    state.hull < 30 ? "#ef233c" : "#2ee59d", `${Math.max(0, Math.round(state.hull))}%`);
  meterBar(ctx, 892, deckY + 106, 352, "STORM CHARGE", state.charge / 100,
    "#b388ff", `${Math.round(state.charge)}%`);

  // Growth flash ring around the deck edge when a cloud lands.
  if (state.growthFlash > 0.02) {
    ctx.save();
    ctx.strokeStyle = `rgba(46,229,157,${state.growthFlash * 0.8})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 1274, 714);
    ctx.restore();
  }
  void time;
}

export function drawMessageBanner(ctx, state) {
  if (state.messageTimer <= 0 || !state.message) return;
  const alpha = Math.min(1, state.messageTimer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "900 30px system-ui, sans-serif";
  const width = Math.min(1080, ctx.measureText(state.message).width + 56);
  panel(ctx, 640 - width / 2, 138, width, 52, 26, "rgba(8,32,56,0.82)");
  ctx.strokeStyle = "#ffd60a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(640 - width / 2, 138, width, 52, 26);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(state.message, 640, 174);
  ctx.restore();
}

// The cover headline: the mechanic in one shout, readable at thumbnail size.
export function drawCoverHeadline(ctx) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 57px system-ui, sans-serif";
  ctx.lineWidth = 11;
  ctx.strokeStyle = "rgba(8,32,56,0.9)";
  ctx.strokeText("EVERY CLOUD YOU SWALLOW", 640, 150);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("EVERY CLOUD YOU SWALLOW", 640, 150);
  ctx.font = "900 74px system-ui, sans-serif";
  ctx.lineWidth = 13;
  ctx.strokeText("MAKES YOUR PLANE GROW!", 640, 228);
  const gradient = ctx.createLinearGradient(240, 0, 1040, 0);
  gradient.addColorStop(0, "#ffd60a");
  gradient.addColorStop(0.55, "#ff9e00");
  gradient.addColorStop(1, "#ff6b35");
  ctx.fillStyle = gradient;
  ctx.fillText("MAKES YOUR PLANE GROW!", 640, 228);
  ctx.restore();
}

function centredLines(ctx, lines, startY, lineHeight, centreX = 640) {
  ctx.save();
  ctx.textAlign = "center";
  lines.forEach((line, index) => {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, centreX, startY + index * lineHeight);
  });
  ctx.restore();
}

export function drawTitleScreen(ctx, state) {
  panel(ctx, 250, 104, 700, 348, 26, "rgba(8,32,56,0.78)");
  ctx.save();
  ctx.strokeStyle = "#ffd60a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(250, 104, 700, 348, 26);
  ctx.stroke();
  ctx.restore();
  centredLines(ctx, [
    { text: "EVERY CLOUD YOU SWALLOW", font: "900 38px system-ui, sans-serif", color: "#ffffff" },
    { text: "MAKES YOUR PLANE GROW!", font: "900 47px system-ui, sans-serif", color: "#ffd60a" },
    { text: `Paper dart → sky whale · ${CATALOG_COUNTS.clouds} clouds · ${CATALOG_COUNTS.skyLanes} sky lanes · ${CATALOG_COUNTS.sizeStages} size stages`, font: "700 19px system-ui, sans-serif", color: "#bfe7ff" },
    { text: "Steer into clouds small enough to swallow. Grow, then eat bigger ones.", font: "600 19px system-ui, sans-serif", color: "#eaf6ff" },
    { text: "Storm clouds charge you but bite. Too-big clouds bounce you off.", font: "600 19px system-ui, sans-serif", color: "#eaf6ff" },
    { text: `Reach stage ${state.lane.targetStage} and eat ${state.lane.targetClouds} clouds, then fly the finish ring.`, font: "700 19px system-ui, sans-serif", color: "#2ee59d" },
    { text: "Arrows / A,D steer · mouse aims · W/S throttle · P pause · H help · M mute", font: "700 17px system-ui, sans-serif", color: "#8ecae6" },
    { text: "PRESS ENTER OR CLICK TO TAKE OFF", font: "900 27px system-ui, sans-serif", color: "#ffffff" },
  ], 164, 40);
}

export function drawHelpOverlay(ctx) {
  panel(ctx, 330, 120, 620, 380, 24, "rgba(8,32,56,0.88)");
  centredLines(ctx, [
    { text: "HOW TO GROW", font: "900 38px system-ui, sans-serif", color: "#ffd60a" },
    { text: "← → / A D — steer    ↑ ↓ — climb and dive", font: "700 20px system-ui, sans-serif", color: "#ffffff" },
    { text: "Mouse — aim the nose    W / S — throttle", font: "700 20px system-ui, sans-serif", color: "#ffffff" },
    { text: "Cloud numbers are their size. Your mouth limit is on the deck.", font: "600 19px system-ui, sans-serif", color: "#eaf6ff" },
    { text: "Golden clouds: huge growth. Feather clouds: fuel.", font: "600 19px system-ui, sans-serif", color: "#eaf6ff" },
    { text: "Storm clouds: charge and speed, but hull damage.", font: "600 19px system-ui, sans-serif", color: "#eaf6ff" },
    { text: "Mountains and the sea shed half your size. Bigger = slower turns.", font: "600 19px system-ui, sans-serif", color: "#eaf6ff" },
    { text: "P pause · H help · M mute · R restart lane", font: "700 18px system-ui, sans-serif", color: "#8ecae6" },
  ], 182, 42);
}

export function drawPausedOverlay(ctx) {
  panel(ctx, 470, 250, 340, 130, 22, "rgba(8,32,56,0.85)");
  centredLines(ctx, [
    { text: "PAUSED", font: "900 44px system-ui, sans-serif", color: "#ffffff" },
    { text: "P or Enter to keep flying", font: "700 18px system-ui, sans-serif", color: "#bfe7ff" },
  ], 312, 44);
}

export function drawCrashOverlay(ctx, state) {
  panel(ctx, 400, 216, 480, 150, 24, "rgba(90,10,24,0.82)");
  centredLines(ctx, [
    { text: "CRASHED!", font: "900 52px system-ui, sans-serif", color: "#ffffff" },
    { text: state.message || "You shed half your size", font: "700 19px system-ui, sans-serif", color: "#ffd9de" },
    { text: `Respawning… hull ${Math.max(0, Math.round(state.hull))}%`, font: "800 19px system-ui, sans-serif", color: "#ffd60a" },
  ], 282, 44);
}

export function drawCompleteScreen(ctx, state) {
  // Panel sits left so the whale and runway stay in frame beside it.
  panel(ctx, 64, 118, 640, 356, 26, "rgba(6,60,40,0.84)");
  ctx.save();
  ctx.strokeStyle = "#2ee59d";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(64, 118, 640, 356, 26);
  ctx.stroke();
  ctx.restore();
  const minutes = Math.floor(state.finishedAt / 60);
  const seconds = Math.round(state.finishedAt % 60);
  centredLines(ctx, [
    { text: "LANE COMPLETE!", font: "900 54px system-ui, sans-serif", color: "#2ee59d" },
    { text: `You landed on ${state.lane.runwayIsland} as a ${state.stage.formName}`, font: "800 23px system-ui, sans-serif", color: "#ffffff" },
    { text: `Stage ${state.stage.stage}/60 · ${state.cloudsEaten} clouds swallowed (${state.goldenEaten} golden, ${state.stormEaten} storm)`, font: "700 20px system-ui, sans-serif", color: "#eaf6ff" },
    { text: `Time ${minutes}:${String(seconds).padStart(2, "0")} · par ${state.lane.parSeconds}s · crashes ${state.crashes} · go-arounds ${state.laps}`, font: "700 20px system-ui, sans-serif", color: "#eaf6ff" },
    { text: `Hull ${Math.round(state.hull)}% · fuel ${Math.round(state.fuel)}% · SCORE ${state.score.toLocaleString("en-US")}`, font: "900 26px system-ui, sans-serif", color: "#ffd60a" },
    { text: "ENTER — next sky lane (harder, stormier)", font: "800 21px system-ui, sans-serif", color: "#ffffff" },
    { text: "R — fly this lane again", font: "700 18px system-ui, sans-serif", color: "#bfe7ff" },
  ], 192, 45, 384);
}

export function drawGameOverScreen(ctx, state) {
  panel(ctx, 320, 140, 640, 340, 26, "rgba(70,8,20,0.86)");
  centredLines(ctx, [
    { text: "FLIGHT OVER", font: "900 54px system-ui, sans-serif", color: "#ff8fa3" },
    { text: state.fuel <= 0 ? "Out of fuel — the sky keeps your clouds." : "Hull gone — too many storms and mountains.", font: "700 21px system-ui, sans-serif", color: "#ffffff" },
    { text: `Reached stage ${state.stage.stage}/60 (${state.stage.formName}) · ${state.cloudsEaten} clouds eaten`, font: "700 20px system-ui, sans-serif", color: "#eaf6ff" },
    { text: `SCORE ${state.score.toLocaleString("en-US")}`, font: "900 30px system-ui, sans-serif", color: "#ffd60a" },
    { text: "ENTER or R — take off again as a paper dart", font: "800 21px system-ui, sans-serif", color: "#ffffff" },
  ], 222, 50);
}
