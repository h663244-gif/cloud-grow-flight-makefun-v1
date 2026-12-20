// screenshot-poses.js — deterministic poses for the entry screenshots.
// Each pose is a real game state rendered by the game's own code: the same
// clouds, islands, ring, runway, plane and HUD a player sees, arranged at
// the most readable instant. ?shot=cover|title|storm|win

import { ISLAND_CATALOG, SIZE_STAGES } from "./cloud-catalog.js";
import { say } from "./flight-physics.js";

function poseCloud(id, kind, size, lateral, altitude, distanceAhead) {
  return {
    id,
    kind,
    size,
    growthValue: Math.round(size * 0.5),
    lateral,
    altitude,
    distanceAhead,
    wobblePhase: id * 0.7,
    eaten: false,
  };
}

function poseIsland(laneIndex, slot, lateral, distanceAhead) {
  const catalog = ISLAND_CATALOG[laneIndex * 3 + slot];
  return { ...catalog, lateral, distanceAhead };
}

function setStage(state, stageNumber) {
  const stage = SIZE_STAGES[stageNumber - 1];
  state.growth = stage.growthNeeded + Math.round(stageNumber * 1.4);
  state.stage = stage;
  state.lastForm = stage.form;
}

function scatterClouds(state, specs) {
  return specs.map(([kind, size, lateral, altitude, ahead], index) =>
    poseCloud(5000 + index, kind, size, state.lateral + lateral, altitude, ahead));
}

export function applyScreenshotPose(state, world, poseName) {
  world.particles.length = 0;
  world.showGrowthTrail = false;
  world.showHeadline = false;
  world.stormy = false;
  world.suckedCloudId = null;

  if (poseName === "cover") {
    // The money instant: a sky whale mid-swallow, a huge cloud stretching
    // into its mouth, its paper-dart past trailing behind, ring and runway
    // ahead over the archipelago.
    state.mode = "flying";
    state.lateral = -6;
    state.altitude = 57;
    state.speed = 128;
    state.throttle = 0.72;
    state.heading = 47;
    state.distance = state.lane.distance - 1450;
    state.cloudsEaten = 41;
    state.goldenEaten = 5;
    state.stormEaten = 4;
    state.combo = 7;
    state.score = 28460;
    state.fuel = 76;
    state.hull = 92;
    state.charge = 38;
    setStage(state, 55);
    world.showGrowthTrail = true;
    world.showHeadline = true;
    const bigCloud = poseCloud(9001, "puff", 72, state.lateral + 168, 59, 165);
    world.clouds = [
      bigCloud,
      ...scatterClouds(state, [
        ["golden", 38, -235, 84, 620],
        ["puff", 30, 250, 88, 760],
        ["storm", 46, -285, 66, 980],
        ["puff", 24, 120, 92, 1150],
        ["feather", 16, -140, 96, 520],
        ["puff", 44, 305, 48, 1350],
        ["golden", 30, -60, 34, 1500],
      ]),
    ];
    world.suckedCloudId = bigCloud.id;
    world.ringOverride = {
      ahead: 560, lateral: 250, altitude: 90, label: "FINISH RING", ready: true,
    };
    world.islands = [
      poseIsland(state.laneIndex, 0, -390, 900),
      poseIsland(state.laneIndex, 1, -120, 1500),
      poseIsland(state.laneIndex, 2, 460, 720),
    ];
    say(state, "");
    state.messageTimer = 0;
    return true;
  }

  if (poseName === "title") {
    state.mode = "title";
    state.lateral = -40;
    state.altitude = 33;
    state.speed = 96;
    state.throttle = 0.55;
    state.heading = 38;
    state.distance = state.lane.distance - 1700;
    state.cloudsEaten = 12;
    state.score = 6420;
    state.fuel = 88;
    state.hull = 100;
    state.charge = 12;
    setStage(state, 24);
    world.ringOverride = {
      ahead: 560, lateral: 385, altitude: 104, label: "FINISH RING", ready: false,
    };
    world.clouds = scatterClouds(state, [
      ["puff", 26, 190, 40, 360],
      ["golden", 30, 360, 84, 760],
      ["puff", 18, -330, 88, 560],
      ["storm", 40, 460, 58, 1050],
      ["feather", 14, 90, 24, 380],
      ["puff", 34, -430, 66, 900],
    ]);
    world.islands = [
      poseIsland(state.laneIndex, 0, -360, 700),
      poseIsland(state.laneIndex, 1, 120, 1400),
      poseIsland(state.laneIndex, 2, 380, 1150),
    ];
    return true;
  }

  if (poseName === "storm") {
    // Mid-lane weather: a twin gull threading storm cells, charge building,
    // one storm cloud already stretching toward the intake.
    state.mode = "flying";
    state.lateral = 24;
    state.altitude = 62;
    state.speed = 142;
    state.throttle = 0.85;
    state.heading = 58;
    state.bank = 0.34;
    state.distance = state.lane.distance - 1900;
    state.cloudsEaten = 24;
    state.stormEaten = 6;
    state.goldenEaten = 3;
    state.combo = 5;
    state.score = 16980;
    state.fuel = 61;
    state.hull = 74;
    state.charge = 68;
    setStage(state, 31);
    world.stormy = true;
    const stormCloud = poseCloud(9002, "storm", 52, state.lateral + 138, 64, 210);
    world.clouds = [
      stormCloud,
      ...scatterClouds(state, [
        ["storm", 58, -240, 78, 640],
        ["storm", 44, 280, 84, 860],
        ["golden", 34, -120, 92, 1080],
        ["puff", 28, 170, 40, 520],
        ["puff", 40, -430, 88, 1250],
        ["feather", 15, 60, 96, 700],
      ]),
    ];
    world.suckedCloudId = stormCloud.id;
    world.ringOverride = {
      ahead: 700, lateral: 320, altitude: 98, label: "FINISH RING", ready: true,
    };
    world.islands = [
      poseIsland(state.laneIndex, 0, -320, 760),
      poseIsland(state.laneIndex, 1, -80, 1500),
      poseIsland(state.laneIndex, 2, 440, 1000),
    ];
    say(state, "STORM SWALLOWED! +CHARGE, hull singed");
    return true;
  }

  if (poseName === "win") {
    // The whale lands: complete screen over the runway island, confetti in
    // the slipstream, finish ring still glowing green behind.
    state.mode = "complete";
    state.lateral = 165;
    state.altitude = 41;
    state.speed = 104;
    state.throttle = 0.5;
    state.heading = 44;
    state.distance = state.lane.distance - 620;
    state.cloudsEaten = 37;
    state.goldenEaten = 6;
    state.stormEaten = 5;
    state.combo = 9;
    state.score = 32750;
    state.fuel = 58;
    state.hull = 86;
    state.charge = 24;
    state.finishedAt = 88;
    state.crashes = 1;
    state.laps = 0;
    setStage(state, 52);
    world.ringOverride = {
      ahead: 620, lateral: 330, altitude: 92, label: "FINISH — LAND!", ready: true,
    };
    world.clouds = scatterClouds(state, [
      ["golden", 36, 255, 68, 380],
      ["puff", 30, -460, 86, 700],
      ["feather", 16, 60, 94, 430],
      ["puff", 42, 300, 40, 980],
      ["puff", 22, -300, 30, 520],
    ]);
    world.islands = [
      poseIsland(state.laneIndex, 0, -420, 820),
      poseIsland(state.laneIndex, 1, -160, 1400),
      poseIsland(state.laneIndex, 2, 475, 850),
    ];
    const confettiColors = ["#ffd60a", "#2ee59d", "#ff6b9d", "#48cae4", "#ff9e00"];
    for (let i = 0; i < 90; i++) {
      world.particles.push({
        x: 120 + ((i * 137) % 1040),
        y: 90 + ((i * 89) % 430),
        vx: Math.sin(i * 2.3) * 26,
        vy: 34 + (i % 5) * 13,
        life: 2.4,
        maxLife: 2.4,
        size: 4 + (i % 4) * 2,
        color: confettiColors[i % confettiColors.length],
        shape: "confetti",
        rotation: i * 0.7,
      });
    }
    return true;
  }

  return false;
}

export const SCREENSHOT_POSES = ["cover", "title", "storm", "win"];
