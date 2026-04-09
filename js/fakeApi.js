const latency = (min = 130, max = 360) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const stageMap = ["Initializing", "Active Decomposition", "Stabilizing", "Ready"];

const cropProfiles = {
  wheat: {
    composition: "Balanced carbon-rich compost with moderate nitrogen for root establishment.",
    npk: { n: 62, p: 44, k: 56 },
    ingredients: "Dry leaves, straw, diluted kitchen scraps, and crushed eggshells.",
  },
  rice: {
    composition: "Moisture-retentive compost with enhanced potassium and micronutrients.",
    npk: { n: 58, p: 48, k: 72 },
    ingredients: "Paddy straw, green biomass, banana peels, and mature compost inoculum.",
  },
  tomato: {
    composition: "Nutrient-dense compost with elevated phosphorus and calcium support.",
    npk: { n: 55, p: 70, k: 68 },
    ingredients: "Fruit peels, coffee grounds, dry leaves, bone meal alternatives.",
  },
  spinach: {
    composition: "Nitrogen-forward, soft-texture compost for rapid leafy growth.",
    npk: { n: 74, p: 42, k: 51 },
    ingredients: "Leaf litter, fresh greens, spent tea leaves, and coco peat.",
  },
  maize: {
    composition: "Slow-release, high-structure compost for steady nutrient availability.",
    npk: { n: 60, p: 50, k: 64 },
    ingredients: "Corn stover, dry browns, decomposed manure alternatives, wood chips.",
  },
};

export const endpoints = {
  sensorStream: "/api/v1/sensors/live",
  optimizePlan: "/api/v1/assistant/optimize",
  cropProfile: "/api/v1/crops/profile",
  recommendations: "/api/v1/recommendations/realtime",
  analytics: "/api/v1/analytics/efficiency",
};

export async function getSensorPacket(state) {
  await new Promise((resolve) => setTimeout(resolve, latency()));
  return {
    endpoint: endpoints.sensorStream,
    payload: {
      timestamp: Date.now(),
      temperature: state.temperature,
      humidity: state.humidity,
      pm25: state.pm25,
      healthScore: state.healthScore,
      stage: stageMap[state.stageIndex],
    },
  };
}

export async function getAIPlan({ desiredDays, wasteType, crop, latest }) {
  await new Promise((resolve) => setTimeout(resolve, latency(260, 540)));

  const baseTemp = wasteType === "kitchen" ? 52 : wasteType === "garden" ? 46 : 49;
  const baseHumidity = wasteType === "garden" ? 54 : 60;

  const targetTemp = Math.round(baseTemp + (45 - desiredDays) * 0.12);
  const targetHumidity = Math.round(baseHumidity + (desiredDays - 45) * 0.08);

  const warnings = [];
  if (latest.temperature < targetTemp - 4) {
    warnings.push("Thermal activity below target. Increase green-to-brown ratio slightly.");
  }
  if (latest.humidity > targetHumidity + 7) {
    warnings.push("Moisture is elevated. Add dry leaves and improve aeration.");
  }
  if (latest.pm25 > 78) {
    warnings.push("PM2.5 spike suggests possible anaerobic zone. Turn the pile immediately.");
  }

  return {
    endpoint: endpoints.optimizePlan,
    payload: {
      targetTemp,
      targetHumidity,
      warnings,
      actions: [
        "Maintain layer ratio near 2:1 (brown:green).",
        "Turn compost every 3 to 4 days for oxygen distribution.",
        "Keep moisture at wrung-sponge level and cover during heavy rain.",
        `Tune batch for ${crop} by aligning nutrient profile and cure compost before field application.`,
      ],
    },
  };
}

export async function getCropProfile(crop) {
  await new Promise((resolve) => setTimeout(resolve, latency(110, 230)));
  return {
    endpoint: endpoints.cropProfile,
    payload: cropProfiles[crop] ?? cropProfiles.wheat,
  };
}

export async function getRealtimeRecommendations(state) {
  await new Promise((resolve) => setTimeout(resolve, latency(120, 220)));
  const suggestions = [];

  if (state.humidity > 67) {
    suggestions.push("Add dry leaves to reduce moisture and rebalance carbon content.");
  }
  if (state.humidity < 46) {
    suggestions.push("Sprinkle water and add wet kitchen inputs to prevent microbial slowdown.");
  }
  if (state.temperature < 42) {
    suggestions.push("Turn compost and introduce nitrogen-rich feedstock to increase heat.");
  }
  if (state.temperature > 61) {
    suggestions.push("Pile is overheating. Increase browns and partially open airflow channels.");
  }
  if (state.pm25 > 80) {
    suggestions.push("PM2.5 spike detected -> possible anaerobic activity. Aerate immediately.");
  }

  if (suggestions.length === 0) {
    suggestions.push("Conditions are optimal. Continue current aeration and moisture schedule.");
  }

  return {
    endpoint: endpoints.recommendations,
    payload: suggestions,
  };
}

export async function getAnalytics(state) {
  await new Promise((resolve) => setTimeout(resolve, latency(140, 240)));

  const efficiency = Math.max(
    40,
    Math.min(99, Math.round(state.healthScore * 0.83 + (65 - state.pm25) * 0.22))
  );
  const daysSaved = Math.max(6, Math.round((efficiency - 45) * 0.42));

  return {
    endpoint: endpoints.analytics,
    payload: {
      efficiency,
      daysSaved,
      timelineEstimate: Math.max(7, Math.round((100 - state.healthScore) * 0.42)),
    },
  };
}
