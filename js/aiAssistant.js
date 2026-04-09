export function buildAssistantResponse({ desiredDays, wasteType, crop, plan }) {
  const speedProfile =
    desiredDays <= 30
      ? "high-velocity decomposition"
      : desiredDays <= 50
      ? "balanced decomposition"
      : "extended nutrient stabilization";

  const intro =
    `AI Optimization Summary: ${speedProfile}. Target ${plan.targetTemp} C and ${plan.targetHumidity}% humidity for ${wasteType} waste tuned to ${crop}.`;

  const steps = plan.actions
    .map((step, index) => `${index + 1}. ${step}`)
    .join(" ");

  const warnings = plan.warnings.length
    ? `Warnings: ${plan.warnings.join(" ")}`
    : "Warnings: No critical risk detected. Continue monitored operations.";

  return `${intro} ${steps} ${warnings}`;
}

export function achievementEngine({ ecoPoints, healthScore, stage }) {
  const unlocked = [];

  if (ecoPoints >= 120) {
    unlocked.push("Zero Waste Champion");
  }
  if (healthScore >= 90) {
    unlocked.push("Thermal Harmony Master");
  }
  if (stage === "Ready") {
    unlocked.push("Perfect Compost Cycle");
  }
  if (healthScore >= 75 && ecoPoints >= 70) {
    unlocked.push("Microbe Whisperer");
  }

  return unlocked.length ? unlocked : ["Compost Cadet"];
}
