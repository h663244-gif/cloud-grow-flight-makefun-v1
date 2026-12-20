// flight-physics.js — the flight model and the swallow rule.
// One idea drives everything: eating clouds grows the plane, a bigger plane
// swallows bigger clouds and turns like a whale, and every choice (storm
// cloud for charge, golden cloud for growth, mountain gap for safety) is
// priced in hull, fuel or size.

import { laneByIndex, stageForGrowth } from "./cloud-catalog.js";

export const WORLD = {
  lateralLimit: 300,
  altitudeFloor: 4,
  altitudeCeiling: 118,
  minSpeed: 46,
  maxSpeed: 168,
};

export function createFlightState(laneIndex = 0) {
  const lane = laneByIndex(laneIndex);
  return {
    mode: "title", // title | flying | paused | help | crashed | complete | gameover
    laneIndex: lane.index,
    lane,
    time: 0,
    distance: 0,
    lateral: 0,
    altitude: 52,
    lateralVelocity: 0,
    verticalVelocity: 0,
    bank: 0,
    pitch: 0,
    speed: 92,
    throttle: 0.55,
    heading: 42,
    growth: 0,
    stage: stageForGrowth(0),
    cloudsEaten: 0,
    stormEaten: 0,
    goldenEaten: 0,
    tooBigBounces: 0,
    charge: 0,
    fuel: 100,
    hull: 100,
    score: 0,
    combo: 0,
    comboTimer: 0,
    laps: 0,
    crashes: 0,
    respawnTimer: 0,
    invulnerableTimer: 0,
    growthFlash: 0,
    message: "",
    messageTimer: 0,
    lastForm: "paper",
    formChangedAt: -99,
    finishedAt: 0,
  };
}

export function resetForLane(state, laneIndex) {
  const fresh = createFlightState(laneIndex);
  Object.assign(state, fresh, { mode: "flying" });
  return state;
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

// Advance the plane one tick. input = { steer, climb, throttleDelta,
// mouseSteer, mouseClimb } with each axis in -1..1.
export function stepFlight(state, input, deltaSeconds) {
  const stage = state.stage;
  const steer = clamp(input.steer + (input.mouseSteer || 0), -1, 1);
  const climb = clamp(input.climb + (input.mouseClimb || 0), -1, 1);

  // Throttle: W/S nudge it, speed chases it, a huge body drags a little.
  state.throttle = clamp(state.throttle + input.throttleDelta * deltaSeconds * 0.55, 0, 1);
  const dragPenalty = (stage.bodyScale - 0.34) * 9;
  const targetSpeed =
    WORLD.minSpeed + state.throttle * (WORLD.maxSpeed - WORLD.minSpeed) - dragPenalty +
    state.charge * 0.35;
  state.speed += (targetSpeed - state.speed) * Math.min(1, deltaSeconds * 1.6);

  // Steering: turnRate shrinks as the plane grows — the whale really is
  // sluggish, so lining up a cloud early matters more every stage.
  const lateralAccel = steer * 150 * stage.turnRate;
  const verticalAccel = climb * 92 * Math.min(1.2, stage.turnRate + 0.25);
  state.lateralVelocity += lateralAccel * deltaSeconds;
  state.verticalVelocity += verticalAccel * deltaSeconds;
  state.lateralVelocity += state.lane.crosswind * deltaSeconds * 0.55;
  const damping = Math.exp(-deltaSeconds * (2.1 - Math.min(0.9, stage.stage * 0.012)));
  state.lateralVelocity *= damping;
  state.verticalVelocity *= Math.exp(-deltaSeconds * 2.4);

  state.lateral = clamp(state.lateral + state.lateralVelocity * deltaSeconds,
    -WORLD.lateralLimit, WORLD.lateralLimit);
  state.altitude = clamp(state.altitude + state.verticalVelocity * deltaSeconds,
    WORLD.altitudeFloor, WORLD.altitudeCeiling);
  if (state.altitude <= WORLD.altitudeFloor + 0.01 && state.verticalVelocity < -14) {
    return "sea-strike";
  }
  if (state.altitude <= WORLD.altitudeFloor + 0.01) state.verticalVelocity = Math.max(0, state.verticalVelocity);

  state.bank += ((steer * 0.62 + state.lateralVelocity * 0.0022) - state.bank) *
    Math.min(1, deltaSeconds * 5);
  state.pitch += ((climb * 0.34) - state.pitch) * Math.min(1, deltaSeconds * 4);
  state.heading = (42 + state.lateralVelocity * 0.32 + state.lane.crosswind * 0.4 + 360) % 360;

  state.distance += state.speed * deltaSeconds;
  state.time += deltaSeconds;

  // Fuel: throttle and body size burn it, storm charge refunds a little.
  state.fuel -= deltaSeconds * (0.52 + state.throttle * 0.75 + stage.bodyScale * 0.16);
  state.charge = Math.max(0, state.charge - deltaSeconds * 2.2);
  state.comboTimer -= deltaSeconds;
  if (state.comboTimer <= 0) state.combo = 0;
  state.growthFlash = Math.max(0, state.growthFlash - deltaSeconds * 1.8);
  state.invulnerableTimer = Math.max(0, state.invulnerableTimer - deltaSeconds);
  state.messageTimer = Math.max(0, state.messageTimer - deltaSeconds);
  return null;
}

// The swallow rule. Returns what happened so main.js can play the sound,
// burst the particles and show the banner.
export function trySwallowCloud(state, cloud) {
  const stage = state.stage;
  if (cloud.size > stage.maxCloudSize) {
    // Too big to swallow: it shoves the plane aside and costs a little hull.
    state.tooBigBounces += 1;
    state.combo = 0;
    state.hull -= 4;
    state.lateralVelocity += (state.lateral < cloud.lateral ? -1 : 1) * 46;
    state.verticalVelocity -= 10;
    say(state, `TOO BIG! Stage ${stage.stage} swallows up to ${Math.round(stage.maxCloudSize)} — grow first!`);
    return "too-big";
  }

  state.cloudsEaten += 1;
  state.combo += 1;
  state.comboTimer = 4.5;
  const comboBonus = Math.min(30, state.combo * 2);
  state.growth += cloud.growthValue + Math.min(6, state.combo);
  state.score += cloud.growthValue * 10 + comboBonus * 5;
  state.fuel = Math.min(100, state.fuel + (cloud.kind === "feather" ? 3.2 : 1.1));
  state.growthFlash = 1;

  if (cloud.kind === "storm") {
    state.stormEaten += 1;
    state.charge = Math.min(100, state.charge + 34);
    state.hull -= 7; // lightning bites, but the charge is a speed gift
    say(state, "STORM SWALLOWED! +CHARGE, hull singed");
  } else if (cloud.kind === "golden") {
    state.goldenEaten += 1;
    state.hull = Math.min(100, state.hull + 3);
    say(state, "GOLDEN CLOUD! Huge growth, hull patched");
  } else if (cloud.kind === "feather") {
    say(state, "Feather cloud — light, refuelling");
  }

  const newStage = stageForGrowth(state.growth);
  if (newStage.stage > stage.stage) {
    const formChanged = newStage.form !== state.lastForm;
    state.stage = newStage;
    if (formChanged) {
      state.lastForm = newStage.form;
      state.formChangedAt = state.time;
      say(state, `YOU GREW INTO A ${newStage.formName}! Stage ${newStage.stage}/60`);
      return "form-up";
    }
    say(state, `STAGE ${newStage.stage}/60 — bigger mouth, slower turns`);
    return "stage-up";
  }
  return cloud.kind === "storm" ? "storm" : "eaten";
}

export function applyCrash(state, cause) {
  state.crashes += 1;
  state.hull -= cause === "mountain" ? 34 : 26;
  state.combo = 0;
  state.charge = 0;
  // A crash sheds size: you keep half your growth, which can drop a form.
  state.growth = Math.floor(state.growth * 0.5);
  state.stage = stageForGrowth(state.growth);
  state.lastForm = state.stage.form;
  if (state.hull <= 0 || state.fuel <= 0) {
    state.mode = "gameover";
    state.finishedAt = state.time;
    return "gameover";
  }
  state.mode = "crashed";
  state.respawnTimer = 2.4;
  say(state, cause === "mountain" ? "MOUNTAIN STRIKE! You shed half your size" : "SEA STRIKE! You shed half your size");
  return "crashed";
}

export function respawnAfterCrash(state) {
  state.mode = "flying";
  state.altitude = 58;
  state.lateral = clamp(state.lateral * 0.4, -120, 120);
  state.lateralVelocity = 0;
  state.verticalVelocity = 0;
  state.speed = 88;
  state.throttle = 0.55;
  state.invulnerableTimer = 3;
  say(state, "Back in the sky — eat clouds to regrow");
}

export function checkFinish(state) {
  if (state.distance < state.lane.distance) return null;
  if (state.stage.stage >= state.lane.targetStage && state.cloudsEaten >= state.lane.targetClouds) {
    state.mode = "complete";
    state.finishedAt = state.time;
    state.score += Math.round(state.hull * 8 + state.fuel * 6 +
      Math.max(0, state.lane.parSeconds - state.time) * 12);
    return "complete";
  }
  // Reached the runway too small: the tower sends you around for another lap
  // of cloud-eating instead of ending the flight.
  state.laps += 1;
  state.distance = state.lane.distance * 0.35;
  state.fuel = Math.min(100, state.fuel + 18);
  say(state, `TOO SMALL TO LAND! Need stage ${state.lane.targetStage} — go around and eat!`);
  return "go-around";
}

export function say(state, text) {
  state.message = text;
  state.messageTimer = 3.2;
}

export function flightSummary(state) {
  return {
    mode: state.mode,
    lane: state.lane.name,
    stage: state.stage.stage,
    form: state.stage.formName,
    cloudsEaten: state.cloudsEaten,
    stormEaten: state.stormEaten,
    goldenEaten: state.goldenEaten,
    tooBigBounces: state.tooBigBounces,
    growth: state.growth,
    hull: Math.round(state.hull),
    fuel: Math.round(state.fuel),
    charge: Math.round(state.charge),
    score: state.score,
    crashes: state.crashes,
    laps: state.laps,
    distance: Math.round(state.distance),
    laneDistance: state.lane.distance,
    targetStage: state.lane.targetStage,
    altitude: Math.round(state.altitude),
    speed: Math.round(state.speed),
    heading: Math.round(state.heading),
  };
}
