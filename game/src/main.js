// main.js — Cloud-Grow Flight: game loop, cloud spawning, collisions,
// particles and screen flow. The mechanic in one line: every cloud you
// swallow makes your plane grow, from paper dart to sky whale.

import {
  CATALOG_COUNTS, CLOUD_CATALOG, ISLAND_CATALOG, laneByIndex, makeSeededRandom,
} from "./cloud-catalog.js";
import {
  applyCrash, checkFinish, createFlightState, flightSummary, resetForLane,
  respawnAfterCrash, say, stepFlight, trySwallowCloud,
} from "./flight-physics.js";
import { createInputController } from "./input-controls.js";
import { createAudioSynth } from "./audio-synth.js";
import {
  drawGrowthTrail, drawPlane, drawSuction, planeMouthPosition,
} from "./plane-render.js";
import {
  VIEW_HEIGHT, VIEW_WIDTH, drawEdibleCloud, drawIsland, drawMountainRidges,
  drawRunwayIsland, drawSea, drawSky, drawTargetRing, horizonYFor,
  planeScreenPosition, projectWorld,
} from "./sky-terrain-render.js";
import {
  drawCompleteScreen, drawCoverHeadline, drawCrashOverlay, drawGameOverScreen,
  drawHelpOverlay, drawHud, drawMessageBanner, drawPausedOverlay, drawTitleScreen,
} from "./hud-instruments.js";
import { applyScreenshotPose } from "./screenshot-poses.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const state = createFlightState(0);
const audio = createAudioSynth();
const world = {
  clouds: [],
  islands: [],
  particles: [],
  showGrowthTrail: false,
  showHeadline: false,
  stormy: false,
  suckedCloudId: null,
  ringOverride: null,
};
let spawnRandom = makeSeededRandom(4242);
let nextCloudAt = 500;
let nextIslandAt = 700;
let nextRingAt = 1400;
let cloudCycle = 0;
let islandCycle = 0;
let runCount = 0;
let previousMode = "title";
let elapsed = 0;

const shotPose = new URLSearchParams(window.location.search).get("shot");
const poseMode = Boolean(shotPose && applyScreenshotPose(state, world, shotPose));

function resetSpawning() {
  runCount += 1;
  spawnRandom = makeSeededRandom(90000 + state.laneIndex * 977 + runCount * 131);
  nextCloudAt = state.distance + 420;
  nextIslandAt = state.distance + 650;
  nextRingAt = state.distance + 1350;
  cloudCycle = Math.floor(spawnRandom() * 12);
  islandCycle = 0;
  world.clouds.length = 0;
  world.islands.length = 0;
  world.particles.length = 0;
  world.ringOverride = null;
  world.showGrowthTrail = false;
  world.showHeadline = false;
  world.stormy = false;
}

function spawnCloudsAhead() {
  while (nextCloudAt < state.distance + 2600) {
    const catalog = CLOUD_CATALOG[state.lane.cloudIds[cloudCycle % 12]];
    cloudCycle += 1;
    // Storm share rises with lane tier: re-roll some puffs into storms.
    let kind = catalog.kind;
    if (kind === "puff" && spawnRandom() < state.lane.stormShare) kind = "storm";
    const sizeScale = 0.75 + spawnRandom() * 0.85 + state.lane.tier * 0.05;
    world.clouds.push({
      id: 10000 + cloudCycle,
      kind,
      size: Math.round(catalog.size * sizeScale * 10) / 10,
      growthValue: Math.round(catalog.growthValue * sizeScale),
      lateral: Math.max(-285, Math.min(285,
        catalog.lateralOffset + (spawnRandom() * 2 - 1) * 70)),
      altitude: Math.max(12, Math.min(108,
        catalog.altitude + (spawnRandom() * 2 - 1) * 16)),
      absoluteDistance: nextCloudAt,
      wobblePhase: catalog.wobblePhase,
      eaten: false,
      bounced: false,
    });
    nextCloudAt += 150 + spawnRandom() * 170 - state.lane.tier * 6;
  }
  world.clouds = world.clouds.filter(
    (cloud) => !cloud.eaten && cloud.absoluteDistance > state.distance - 160);
}

function spawnIslandsAhead() {
  while (nextIslandAt < state.distance + 2800) {
    const catalog = ISLAND_CATALOG[state.laneIndex * 3 + (islandCycle % 3)];
    islandCycle += 1;
    world.islands.push({
      ...catalog,
      role: "midway",
      lateral: (spawnRandom() * 2 - 1) * 330,
      absoluteDistance: nextIslandAt,
      struck: false,
    });
    nextIslandAt += 780 + spawnRandom() * 520;
  }
  world.islands = world.islands.filter(
    (island) => island.absoluteDistance > state.distance - 200);
}

function cloudScreen(cloud) {
  const ahead = cloud.distanceAhead !== undefined
    ? cloud.distanceAhead
    : cloud.absoluteDistance - state.distance;
  return { ...projectWorld(state, cloud.lateral, cloud.altitude, ahead), ahead };
}

function burstParticles(x, y, color, count, speed, shape = "puff") {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const velocity = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 26,
      life: 0.9,
      maxLife: 0.9,
      size: 5 + Math.random() * 11,
      color,
      shape,
      rotation: Math.random() * 3,
    });
  }
}

function floatingText(x, y, text, color) {
  world.particles.push({
    x, y, vx: 0, vy: -58, life: 1.25, maxLife: 1.25,
    size: 30, color, shape: "text", text, rotation: 0,
  });
}

function confettiBurst() {
  const colors = ["#ffd60a", "#2ee59d", "#ff6b9d", "#48cae4", "#ff9e00"];
  for (let i = 0; i < 110; i++) {
    world.particles.push({
      x: 140 + Math.random() * 1000,
      y: 60 + Math.random() * 260,
      vx: (Math.random() * 2 - 1) * 42,
      vy: 40 + Math.random() * 70,
      life: 2.6,
      maxLife: 2.6,
      size: 4 + Math.random() * 7,
      color: colors[i % colors.length],
      shape: "confetti",
      rotation: Math.random() * 3,
    });
  }
}

function handleCrash(cause) {
  if (state.mode === "gameover" || state.mode === "complete") return;
  const outcome = applyCrash(state, cause);
  audio.crash();
  const plane = planeScreenPosition(state);
  burstParticles(plane.x, plane.y, "#ff9e00", 26, 190);
  burstParticles(plane.x, plane.y, "#5a5a7a", 18, 130);
  if (outcome === "gameover") audio.gameOver();
}

function updateCloudCollisions(deltaSeconds) {
  if (state.mode !== "flying") return;
  world.suckedCloudId = null;
  let nearestSuckDistance = Infinity;
  for (const cloud of world.clouds) {
    const ahead = cloud.absoluteDistance - state.distance;
    const lateralGap = Math.abs(cloud.lateral - state.lateral);
    const altitudeGap = Math.abs(cloud.altitude - state.altitude);
    const reach = state.stage.swallowRadius + cloud.size * 0.32;

    // The vacuum: edible clouds near the flight path stretch toward the
    // mouth, which is both the game's best feeling and its clearest signal.
    if (ahead > 0 && ahead < 430 && cloud.size <= state.stage.maxCloudSize &&
        lateralGap < reach + 78 && altitudeGap < reach * 0.8 + 40 &&
        ahead < nearestSuckDistance) {
      nearestSuckDistance = ahead;
      world.suckedCloudId = cloud.id;
      const pull = Math.min(1, deltaSeconds * (2.6 - ahead / 220));
      cloud.lateral += (state.lateral - cloud.lateral) * pull * 0.55;
      cloud.altitude += (state.altitude - cloud.altitude) * pull * 0.55;
    }

    if (ahead < 34 && ahead > -90 && !cloud.eaten && !cloud.bounced &&
        lateralGap < reach && altitudeGap < reach * 0.78) {
      const screen = cloudScreen(cloud);
      const outcome = trySwallowCloud(state, cloud);
      if (outcome === "too-big") {
        cloud.bounced = true;
        audio.tooBigBoing();
        burstParticles(screen.x, screen.y, "#ef233c", 12, 120);
        floatingText(screen.x, screen.y - 60, "TOO BIG!", "#ff8fa3");
        if (state.hull <= 0) handleCrash("hull");
      } else {
        cloud.eaten = true;
        audio.gulp(state.stage.stage, state.combo);
        const color = cloud.kind === "golden" ? "#ffd60a" :
          cloud.kind === "storm" ? "#b388ff" : "#ffffff";
        burstParticles(screen.x, screen.y, color, 22, 150);
        floatingText(screen.x, screen.y - 54,
          `+${cloud.growthValue} GROWTH`, cloud.kind === "golden" ? "#ffd60a" : "#2ee59d");
        if (outcome === "form-up") audio.formUp();
        else if (outcome === "stage-up") audio.stageUp();
        else if (cloud.kind === "golden") audio.goldenChime();
        else if (cloud.kind === "storm") audio.stormZap();
        if (state.hull <= 0) handleCrash("hull");
      }
    }
  }
}

function updateIslandCollisions() {
  if (state.invulnerableTimer > 0) return;
  for (const island of world.islands) {
    const ahead = island.absoluteDistance - state.distance;
    if (ahead < 36 && ahead > -70 && !island.struck &&
        Math.abs(island.lateral - state.lateral) < island.shoreWidth * 0.3 &&
        state.altitude < island.peakHeight * 0.72) {
      island.struck = true;
      handleCrash("mountain");
      return;
    }
  }
}

function updateRingPass() {
  if (state.distance < nextRingAt) return;
  const ringLateral = Math.sin(nextRingAt * 0.0011) * 150;
  const ringAltitude = 64 + Math.sin(nextRingAt * 0.0017) * 18;
  if (Math.abs(state.lateral - ringLateral) < 62 &&
      Math.abs(state.altitude - ringAltitude) < 34) {
    state.score += 750;
    state.fuel = Math.min(100, state.fuel + 9);
    say(state, "RING THREADED! +750, +fuel");
    audio.ringPass();
    const plane = planeScreenPosition(state);
    burstParticles(plane.x, plane.y, "#ffd60a", 20, 170, "spark");
  }
  nextRingAt += 1350;
}

function startLane(laneIndex) {
  resetForLane(state, laneIndex);
  resetSpawning();
  say(state, `Eat clouds to stage ${state.lane.targetStage}, then fly the finish ring!`);
  audio.unlock();
}

const input = createInputController(canvas, {
  onKeyPress(code) {
    audio.unlock();
    if (poseMode) return;
    if (code === "KeyM") {
      say(state, audio.toggleMute() ? "Sound off" : "Sound on");
      return;
    }
    if (code === "KeyH") {
      if (state.mode === "help") state.mode = previousMode;
      else if (state.mode === "flying" || state.mode === "title") {
        previousMode = state.mode;
        state.mode = "help";
      }
      return;
    }
    if (code === "KeyP") {
      if (state.mode === "flying") state.mode = "paused";
      else if (state.mode === "paused") state.mode = "flying";
      return;
    }
    if (code === "KeyR" && state.mode !== "title") {
      startLane(state.laneIndex);
      return;
    }
    if (code === "Enter" || code === "Space") {
      if (state.mode === "title" || state.mode === "gameover") startLane(state.laneIndex);
      else if (state.mode === "complete") startLane(state.laneIndex + 1);
      else if (state.mode === "paused") state.mode = "flying";
      else if (state.mode === "help") state.mode = previousMode;
    }
  },
  onPointerPress() {
    audio.unlock();
    if (poseMode) return;
    if (state.mode === "title" || state.mode === "gameover") startLane(state.laneIndex);
    else if (state.mode === "complete") startLane(state.laneIndex + 1);
  },
});

function updateGame(deltaSeconds) {
  elapsed += deltaSeconds;
  // Particles always drift, whatever the mode.
  for (const particle of world.particles) {
    particle.x += particle.vx * deltaSeconds;
    particle.y += particle.vy * deltaSeconds;
    particle.vy += (particle.shape === "confetti" ? 26 : -14) * deltaSeconds;
    particle.rotation += deltaSeconds * 3;
    particle.life -= deltaSeconds;
  }
  world.particles = world.particles.filter((particle) => particle.life > 0);

  if (state.mode === "title" || state.mode === "help") {
    state.distance += 26 * deltaSeconds;
    state.altitude = 52 + Math.sin(elapsed * 0.9) * 4;
    spawnCloudsAhead();
    spawnIslandsAhead();
    audio.setEngine(0.3, state.stage.stage, false);
    return;
  }
  if (state.mode === "paused") {
    audio.setEngine(0, state.stage.stage, false);
    return;
  }
  if (state.mode === "crashed") {
    state.respawnTimer -= deltaSeconds;
    state.distance += 18 * deltaSeconds;
    if (state.respawnTimer <= 0) respawnAfterCrash(state);
    audio.setEngine(0, state.stage.stage, false);
    return;
  }
  if (state.mode === "complete" || state.mode === "gameover") {
    state.distance += state.speed * 0.22 * deltaSeconds;
    state.altitude = Math.max(30, state.altitude - deltaSeconds * 1.5);
    spawnCloudsAhead();
    spawnIslandsAhead();
    audio.setEngine(0.2, state.stage.stage, false);
    return;
  }

  // Flying.
  const plane = planeScreenPosition(state);
  const flightInput = input.readFlightInput(plane);
  const event = stepFlight(state, flightInput, deltaSeconds);
  if (event === "sea-strike" && state.invulnerableTimer <= 0) {
    handleCrash("sea");
    return;
  }
  spawnCloudsAhead();
  spawnIslandsAhead();
  updateCloudCollisions(deltaSeconds);
  if (state.mode !== "flying") return;
  updateIslandCollisions();
  if (state.mode !== "flying") return;
  updateRingPass();

  if (state.fuel <= 0 || state.hull <= 0) {
    state.mode = "gameover";
    state.finishedAt = state.time;
    audio.gameOver();
    return;
  }
  const finish = checkFinish(state);
  if (finish === "complete") {
    audio.completeFanfare();
    confettiBurst();
  } else if (finish === "go-around") {
    audio.tooBigBoing();
    nextCloudAt = state.distance + 420;
    nextRingAt = state.distance + 1350;
  }
  audio.setEngine(state.throttle, state.stage.stage, true);
}

function drawParticles() {
  for (const particle of world.particles) {
    const alpha = Math.max(0, Math.min(1, particle.life / particle.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (particle.shape === "text") {
      ctx.font = `900 ${particle.size}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(8,32,56,0.85)";
      ctx.strokeText(particle.text, particle.x, particle.y);
      ctx.fillStyle = particle.color;
      ctx.fillText(particle.text, particle.x, particle.y);
    } else if (particle.shape === "confetti") {
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.fillStyle = particle.color;
      ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
    } else {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
      ctx.fillStyle = particle.color;
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawRainOverlay(time) {
  ctx.save();
  ctx.strokeStyle = "rgba(180,215,255,0.4)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = (i * 149 + time * 620) % 1340 - 30;
    const y = (i * 97 + time * 880) % 640;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + 30);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpeedStreaks(time) {
  if (state.speed < 128 && state.charge < 30) return;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? 0 : VIEW_WIDTH;
    const y = 60 + ((i * 83 + time * 540) % 500);
    const length = 46 + (i % 4) * 22;
    ctx.beginPath();
    ctx.moveTo(side, y);
    ctx.lineTo(side + (side === 0 ? length : -length), y + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function render(time) {
  const horizon = drawSky(ctx, state, time);
  drawMountainRidges(ctx, state, horizon);
  drawSea(ctx, state, horizon, time);

  // Islands far to near, on the sea surface.
  const islandViews = world.islands
    .map((island) => {
      const ahead = island.distanceAhead !== undefined
        ? island.distanceAhead
        : island.absoluteDistance - state.distance;
      return { island, ahead, screen: projectWorld(state, island.lateral, 0, ahead) };
    })
    .filter((view) => view.ahead > -120 && view.ahead < 3000)
    .sort((a, b) => b.ahead - a.ahead);
  for (const view of islandViews) {
    if (view.island.role === "runway") drawRunwayIsland(ctx, view.screen, state, time);
    else drawIsland(ctx, view.island, view.screen, state);
  }
  // The real runway island waits at the end of the lane.
  if (!poseMode) {
    const runwayAhead = state.lane.distance + 320 - state.distance;
    if (runwayAhead > -100 && runwayAhead < 3000) {
      drawRunwayIsland(ctx, projectWorld(state, 0, 0, runwayAhead), state, time);
    }
  }

  // Nearest ring: a milestone ring, or the finish ring when it is close.
  const finishAhead = state.lane.distance - state.distance;
  const ringAhead = nextRingAt - state.distance;
  let ring = null;
  if (world.ringOverride) {
    ring = world.ringOverride;
  } else if (finishAhead < 2400) {
    ring = {
      ahead: finishAhead, lateral: 0, altitude: 60,
      label: state.stage.stage >= state.lane.targetStage ? "FINISH — LAND!" : "FINISH RING",
      ready: state.stage.stage >= state.lane.targetStage,
    };
  } else if (ringAhead > 0 && ringAhead < 2400) {
    ring = {
      ahead: ringAhead,
      lateral: Math.sin(nextRingAt * 0.0011) * 150,
      altitude: 64 + Math.sin(nextRingAt * 0.0017) * 18,
      label: "RING +750",
      ready: false,
    };
  }
  if (ring && ring.ahead > -60) {
    const screen = projectWorld(state, ring.lateral, ring.altitude, ring.ahead);
    drawTargetRing(ctx, screen.x, screen.y,
      Math.max(26, 168 * screen.scale), time, ring.label, ring.ready);
  }

  // Clouds far to near; the sucked one is drawn last, stretched to the mouth.
  const plane = planeScreenPosition(state);
  const cloudViews = world.clouds
    .map((cloud) => ({ cloud, screen: cloudScreen(cloud) }))
    .filter((view) => view.screen.ahead > -140 && view.screen.ahead < 2800)
    .sort((a, b) => b.screen.ahead - a.screen.ahead);
  let suckedView = null;
  for (const view of cloudViews) {
    const isSucked = view.cloud.id === world.suckedCloudId;
    if (isSucked) {
      suckedView = view;
      continue;
    }
    drawEdibleCloud(ctx, view.cloud, view.screen, time, {
      tooBig: view.cloud.size > state.stage.maxCloudSize,
      showSize: view.screen.ahead < 1500,
    });
  }

  const showTrail = world.showGrowthTrail ||
    (state.mode === "flying" && state.time - state.formChangedAt < 4);
  if (showTrail) drawGrowthTrail(ctx, plane.x, plane.y, state, time);

  // Crash tumble: the plane drops and rolls while the overlay counts down.
  let planeY = plane.y;
  if (state.mode === "crashed") {
    planeY += (2.4 - Math.max(0, state.respawnTimer)) * 46;
  }
  const blinkOff = state.invulnerableTimer > 0 && Math.sin(time * 18) > 0.4;
  if (!blinkOff) drawPlane(ctx, plane.x, planeY, state, time);

  if (suckedView) {
    const drawn = drawEdibleCloud(ctx, suckedView.cloud, suckedView.screen, time, {
      sucked: true,
      tooBig: false,
      showSize: true,
    });
    const mouth = planeMouthPosition(state, plane.x, planeY);
    drawSuction(ctx, mouth.x, mouth.y, drawn.x, drawn.y, drawn.radius, time);
  }

  drawParticles();
  if (world.stormy) drawRainOverlay(time);
  drawSpeedStreaks(time);

  // Soft vignette to seat the scene.
  const vignette = ctx.createRadialGradient(640, 330, 420, 640, 360, 860);
  vignette.addColorStop(0, "rgba(0,20,50,0)");
  vignette.addColorStop(1, "rgba(0,20,50,0.28)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  drawHud(ctx, state, time, {
    hideObjective: world.showHeadline ||
      ["title", "help", "complete", "gameover"].includes(state.mode),
  });
  if (world.showHeadline) drawCoverHeadline(ctx);
  drawMessageBanner(ctx, state);
  if (state.mode === "title") drawTitleScreen(ctx, state);
  else if (state.mode === "help") drawHelpOverlay(ctx);
  else if (state.mode === "paused") drawPausedOverlay(ctx);
  else if (state.mode === "crashed") drawCrashOverlay(ctx, state);
  else if (state.mode === "complete") drawCompleteScreen(ctx, state);
  else if (state.mode === "gameover") drawGameOverScreen(ctx, state);
}

let lastTimestamp = performance.now();
function frame(now) {
  const deltaSeconds = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!poseMode) updateGame(deltaSeconds);
  render(poseMode ? 3.7 : now / 1000);
  if (poseMode) window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (!poseMode) {
  resetSpawning();
  spawnCloudsAhead();
  spawnIslandsAhead();
}
requestAnimationFrame(frame);

// Play-test hooks: read state, drive the real rules, count the catalog.
window.__cloudGrow = {
  state: () => ({ ...flightSummary(state), counts: { ...CATALOG_COUNTS } }),
  counts: () => ({ ...CATALOG_COUNTS }),
  start: (laneIndex = 0) => startLane(laneIndex),
  nextLane: () => startLane(state.laneIndex + 1),
  lane: (index) => laneByIndex(index),
  // Teleport a catalog cloud of the given kind/size right onto the mouth and
  // run one real collision tick, so tests exercise trySwallowCloud itself.
  feedCloud: (kind = "puff", size = 20) => {
    world.clouds.push({
      id: 777000 + Math.floor(Math.random() * 100000),
      kind,
      size,
      growthValue: Math.round(size * 0.6),
      lateral: state.lateral,
      altitude: state.altitude,
      absoluteDistance: state.distance + 10,
      wobblePhase: 1,
      eaten: false,
      bounced: false,
    });
    updateCloudCollisions(0.016);
    return flightSummary(state);
  },
  crashNow: (cause = "mountain") => {
    handleCrash(cause);
    return flightSummary(state);
  },
  finishNow: () => {
    state.distance = state.lane.distance + 1;
    const outcome = checkFinish(state);
    if (outcome === "complete") confettiBurst();
    return { outcome, ...flightSummary(state) };
  },
  setFuelHull: (fuel, hull) => {
    state.fuel = fuel;
    state.hull = hull;
    return flightSummary(state);
  },
};
window.__state = () => window.__cloudGrow.state();
