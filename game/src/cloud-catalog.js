// cloud-catalog.js — every procedurally generated thing the game can show,
// built once from fixed seeds so a lane always flies the same sky.
// Counts are real: the title and README quote CATALOG_COUNTS, and the
// play-test re-counts these arrays in the browser.

export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const REGION_NAMES = [
  "Dawn Archipelago", "Coral Ladder", "Mistral Shelf", "Amber Reefs",
  "Violet Straits", "Ember Atolls", "Pearl Narrows", "Storm Garden",
  "Golden Thermals", "Moonlit Banks", "Scarlet Shoals", "Skywhale Deep",
];

const LANE_SUFFIXES = [
  "Breakfast Run", "Paper Trail", "Cumulus Stair", "Nimbus Alley",
  "Thunder Shortcut", "Whale Road", "Feather Drift", "Monsoon Mile",
  "Sunbeam Corridor", "Puffball Parade",
];

const ISLAND_WORDS = [
  "Kite", "Turtle", "Lantern", "Coral", "Mango", "Pearl", "Ember",
  "Drift", "Heron", "Saffron", "Lagoon", "Basil", "Opal", "Tern",
];

const CLOUD_KINDS = ["puff", "puff", "puff", "golden", "storm", "feather"];

// 60 size stages: a paper dart at stage 1, a sky whale at stage 60.
// Growth points needed grow quadratically so late stages feel earned,
// while the swallow radius and turn sluggishness scale with the body.
export const SIZE_STAGES = Array.from({ length: 60 }, (_, index) => {
  const stage = index + 1;
  const form =
    stage <= 8 ? "paper" :
    stage <= 20 ? "prop" :
    stage <= 34 ? "twin" :
    stage <= 48 ? "airliner" : "skywhale";
  const formName = {
    paper: "Paper Dart",
    prop: "Prop Pup",
    twin: "Twin Gull",
    airliner: "Cloud Liner",
    skywhale: "SKY WHALE",
  }[form];
  return {
    stage,
    form,
    formName,
    growthNeeded: Math.round(3.2 * Math.pow(stage - 1, 1.42)),
    bodyScale: 0.34 + Math.pow(stage / 60, 0.82) * 1.55,
    swallowRadius: 16 + stage * 1.55,
    maxCloudSize: 26 + stage * 1.15,
    turnRate: Math.max(0.42, 1.55 - stage * 0.019),
  };
});

export function stageForGrowth(growthPoints) {
  let current = SIZE_STAGES[0];
  for (const stage of SIZE_STAGES) {
    if (growthPoints >= stage.growthNeeded) current = stage;
  }
  return current;
}

export function nextStageForGrowth(growthPoints) {
  return SIZE_STAGES.find((stage) => stage.growthNeeded > growthPoints) || null;
}

// 960 catalog clouds: 80 lanes x 12 signature clouds each. During a flight
// the spawner cycles a lane's signature clouds (with seeded jitter), so the
// clouds a player meets really are these catalog entries, round after round.
export const CLOUD_CATALOG = [];
{
  const random = makeSeededRandom(20261220);
  for (let laneIndex = 0; laneIndex < 80; laneIndex++) {
    for (let slot = 0; slot < 12; slot++) {
      const kind = CLOUD_KINDS[Math.floor(random() * CLOUD_KINDS.length)];
      const size =
        kind === "storm" ? 34 + random() * 42 :
        kind === "golden" ? 22 + random() * 30 :
        kind === "feather" ? 12 + random() * 16 :
        14 + random() * 46;
      CLOUD_CATALOG.push({
        id: laneIndex * 12 + slot,
        laneIndex,
        slot,
        kind,
        size: Math.round(size * 10) / 10,
        growthValue:
          kind === "golden" ? Math.round(size * 0.9) :
          kind === "storm" ? Math.round(size * 0.55) :
          kind === "feather" ? Math.round(size * 0.35) :
          Math.round(size * 0.5),
        lateralOffset: Math.round((random() * 2 - 1) * 215),
        altitude: Math.round(16 + random() * 72),
        wobblePhase: Math.round(random() * 628) / 100,
      });
    }
  }
}

// 240 islands: 3 named islands anchor every lane (departure, midway, runway).
export const ISLAND_CATALOG = [];
{
  const random = makeSeededRandom(11235813);
  for (let laneIndex = 0; laneIndex < 80; laneIndex++) {
    for (let slot = 0; slot < 3; slot++) {
      ISLAND_CATALOG.push({
        id: laneIndex * 3 + slot,
        laneIndex,
        role: ["departure", "midway", "runway"][slot],
        name: `${ISLAND_WORDS[Math.floor(random() * ISLAND_WORDS.length)]} ${["Isle", "Reef", "Cay", "Atoll"][Math.floor(random() * 4)]}`,
        peakHeight: Math.round(18 + random() * 58),
        shoreWidth: Math.round(90 + random() * 170),
        palmCount: 3 + Math.floor(random() * 9),
        hueShift: Math.round(random() * 36 - 18),
      });
    }
  }
}

// 80 sky lanes: 12 regions, lanes dealt round-robin so difficulty climbs
// gently across the whole chart instead of resetting per region.
export const SKY_LANES = Array.from({ length: 80 }, (_, index) => {
  const random = makeSeededRandom(777000 + index * 131);
  const region = REGION_NAMES[index % REGION_NAMES.length];
  const tier = Math.floor(index / 10); // 0..7 difficulty tiers
  return {
    index,
    name: `${region} — ${LANE_SUFFIXES[index % LANE_SUFFIXES.length]}`,
    region,
    tier,
    distance: 5200 + tier * 650 + Math.floor(random() * 500),
    targetStage: Math.min(56, 14 + tier * 6 + (index % 3)),
    targetClouds: 14 + tier * 3,
    stormShare: 0.1 + tier * 0.035,
    crosswind: Math.round((random() * 2 - 1) * (4 + tier * 3)),
    parSeconds: 95 + tier * 14,
    departureIsland: ISLAND_CATALOG[index * 3].name,
    runwayIsland: ISLAND_CATALOG[index * 3 + 2].name,
    cloudIds: Array.from({ length: 12 }, (_, slot) => index * 12 + slot),
  };
});

export const CATALOG_COUNTS = {
  clouds: CLOUD_CATALOG.length,
  skyLanes: SKY_LANES.length,
  sizeStages: SIZE_STAGES.length,
  islands: ISLAND_CATALOG.length,
  regions: REGION_NAMES.length,
};

export function laneByIndex(index) {
  return SKY_LANES[((index % SKY_LANES.length) + SKY_LANES.length) % SKY_LANES.length];
}
