const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const stages = ["Initializing", "Active Decomposition", "Stabilizing", "Ready"];

export function createInitialState() {
  return {
    temperature: 36.8,
    humidity: 61.2,
    pm25: 42.4,
    healthScore: 51,
    stageIndex: 0,
    ecoPoints: 0,
    history: {
      labels: [],
      temperature: [],
      humidity: [],
      pm25: [],
    },
  };
}

export function tickState(state) {
  const tempDelta = (Math.random() - 0.45) * 2.8;
  const humidityDelta = (Math.random() - 0.5) * 4.2;
  const pmDelta = (Math.random() - 0.48) * 7.2;

  state.temperature = clamp(state.temperature + tempDelta, 31, 67);
  state.humidity = clamp(state.humidity + humidityDelta, 35, 83);
  state.pm25 = clamp(state.pm25 + pmDelta, 18, 125);

  const thermalScore = 100 - Math.abs(state.temperature - 52) * 2.1;
  const humidityScore = 100 - Math.abs(state.humidity - 58) * 1.9;
  const airScore = 100 - Math.max(0, state.pm25 - 35) * 1.1;

  state.healthScore = Math.round(clamp(thermalScore * 0.4 + humidityScore * 0.35 + airScore * 0.25, 0, 100));

  if (state.healthScore > 82 && state.stageIndex < 3) {
    state.stageIndex += Math.random() > 0.72 ? 1 : 0;
  } else if (state.healthScore < 42 && state.stageIndex > 0) {
    state.stageIndex -= Math.random() > 0.84 ? 1 : 0;
  }

  if (state.healthScore >= 76) {
    state.ecoPoints += 4;
  } else if (state.healthScore >= 60) {
    state.ecoPoints += 2;
  } else {
    state.ecoPoints += 1;
  }

  const now = new Date();
  const label = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(
    now.getSeconds()
  ).padStart(2, "0")}`;

  pushHistory(state.history, label, state.temperature, state.humidity, state.pm25);
  return state;
}

function pushHistory(history, label, temperature, humidity, pm25) {
  history.labels.push(label);
  history.temperature.push(Number(temperature.toFixed(2)));
  history.humidity.push(Number(humidity.toFixed(2)));
  history.pm25.push(Number(pm25.toFixed(2)));

  const limit = 20;
  if (history.labels.length > limit) {
    history.labels.shift();
    history.temperature.shift();
    history.humidity.shift();
    history.pm25.shift();
  }
}
