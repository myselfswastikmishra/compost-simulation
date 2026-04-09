import { createInitialState, tickState, stages } from "./dataSimulator.js";
import {
  getSensorPacket,
  getAIPlan,
  getCropProfile,
  getRealtimeRecommendations,
  getAnalytics,
} from "./fakeApi.js";
import { buildAssistantResponse, achievementEngine } from "./aiAssistant.js";

const ui = {
  tempValue: document.getElementById("temp-value"),
  humidityValue: document.getElementById("humidity-value"),
  pmValue: document.getElementById("pm-value"),
  healthScore: document.getElementById("health-score"),
  healthRing: document.getElementById("health-ring"),
  compostStage: document.getElementById("compost-stage"),
  daysRemaining: document.getElementById("days-remaining"),
  efficiencyScore: document.getElementById("efficiency-score"),
  tempTrend: document.getElementById("temp-trend"),
  humidityTrend: document.getElementById("humidity-trend"),
  pmTrend: document.getElementById("pm-trend"),
  timeline: document.getElementById("timeline"),
  recommendationsList: document.getElementById("recommendations-list"),
  chatShell: document.getElementById("chat-shell"),
  chatForm: document.getElementById("chat-form"),
  chatInput: document.getElementById("chat-input"),
  assistantForm: document.getElementById("assistant-form"),
  desiredDays: document.getElementById("desired-days"),
  wasteType: document.getElementById("waste-type"),
  cropSelection: document.getElementById("crop-selection"),
  cropComposition: document.getElementById("crop-composition"),
  cropIngredients: document.getElementById("crop-ingredients"),
  npkBars: document.getElementById("npk-bars"),
  layerWet: document.getElementById("layer-wet"),
  layerDry: document.getElementById("layer-dry"),
  layerMicrobes: document.getElementById("layer-microbes"),
  binStage: document.getElementById("bin-stage"),
  binBody: document.getElementById("bin-body"),
  timeSaved: document.getElementById("time-saved"),
  ecoPoints: document.getElementById("eco-points"),
  achievements: document.getElementById("achievements"),
};

const state = createInitialState();
let sensorChart;

initializeChart();
renderTimeline(state.stageIndex, 18);
bootMessages();
void refreshCropIntel(ui.cropSelection.value);

const bootInterval = setInterval(async () => {
  tickState(state);
  await syncLivePanels();
}, 1600);

window.addEventListener("beforeunload", () => clearInterval(bootInterval));

ui.assistantForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const desiredDays = Number(ui.desiredDays.value);
  const wasteType = ui.wasteType.value;
  const crop = ui.cropSelection.value;

  appendChat("user", `Optimize for ${desiredDays} days, waste: ${wasteType}, crop: ${crop}.`);

  const planRes = await getAIPlan({
    desiredDays,
    wasteType,
    crop,
    latest: {
      temperature: state.temperature,
      humidity: state.humidity,
      pm25: state.pm25,
    },
  });

  const response = buildAssistantResponse({
    desiredDays,
    wasteType,
    crop,
    plan: planRes.payload,
  });

  appendChat("ai", response);
  await refreshCropIntel(crop);
});

ui.cropSelection.addEventListener("change", async (event) => {
  await refreshCropIntel(event.target.value);
});

ui.chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = ui.chatInput.value.trim();
  if (!query) {
    return;
  }

  appendChat("user", query);
  appendChat("ai", generateConversationalReply(query));
  ui.chatInput.value = "";
});

ui.binStage.addEventListener("mousemove", (event) => {
  const rect = ui.binStage.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  const tiltY = x * 18;
  const tiltX = 10 - y * 10;
  ui.binBody.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
});

ui.binStage.addEventListener("mouseleave", () => {
  ui.binBody.style.transform = "rotateX(11deg) rotateY(-8deg)";
});

async function syncLivePanels() {
  const [packet, recRes, analyticsRes] = await Promise.all([
    getSensorPacket(state),
    getRealtimeRecommendations(state),
    getAnalytics(state),
  ]);

  const payload = packet.payload;
  ui.tempValue.textContent = payload.temperature.toFixed(1);
  ui.humidityValue.textContent = payload.humidity.toFixed(1);
  ui.pmValue.textContent = payload.pm25.toFixed(1);
  ui.healthScore.textContent = String(payload.healthScore);
  ui.compostStage.textContent = payload.stage;

  setTrendText(payload);
  setRing(payload.healthScore);

  ui.efficiencyScore.textContent = `${analyticsRes.payload.efficiency}%`;
  ui.daysRemaining.textContent = `${analyticsRes.payload.timelineEstimate} days remaining`;
  ui.timeSaved.textContent = `${analyticsRes.payload.daysSaved} days`;
  ui.ecoPoints.textContent = String(state.ecoPoints);

  const currentStage = stages.indexOf(payload.stage);
  renderTimeline(currentStage, analyticsRes.payload.timelineEstimate);
  renderRecommendations(recRes.payload);
  renderBinLayers(payload.healthScore, payload.humidity, payload.temperature);
  renderAchievements(
    achievementEngine({
      ecoPoints: state.ecoPoints,
      healthScore: payload.healthScore,
      stage: payload.stage,
    })
  );
  updateChart();
}

function initializeChart() {
  const ctx = document.getElementById("sensor-chart");

  sensorChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: state.history.labels,
      datasets: [
        {
          label: "Temperature",
          data: state.history.temperature,
          borderColor: "#56f7b0",
          backgroundColor: "rgba(86, 247, 176, 0.16)",
          tension: 0.35,
          fill: true,
        },
        {
          label: "Humidity",
          data: state.history.humidity,
          borderColor: "#d8b883",
          backgroundColor: "rgba(216, 184, 131, 0.14)",
          tension: 0.34,
          fill: true,
        },
        {
          label: "PM2.5",
          data: state.history.pm25,
          borderColor: "#ff9788",
          backgroundColor: "rgba(255, 151, 136, 0.12)",
          tension: 0.33,
          fill: true,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          labels: { color: "#d8f8e6", boxWidth: 14 },
        },
      },
      scales: {
        x: {
          ticks: { color: "#bee2ce", maxRotation: 0, autoSkip: true, maxTicksLimit: 6 },
          grid: { color: "rgba(170, 255, 208, 0.08)" },
        },
        y: {
          ticks: { color: "#bee2ce" },
          grid: { color: "rgba(170, 255, 208, 0.08)" },
        },
      },
    },
  });
}

function updateChart() {
  sensorChart.data.labels = state.history.labels;
  sensorChart.data.datasets[0].data = state.history.temperature;
  sensorChart.data.datasets[1].data = state.history.humidity;
  sensorChart.data.datasets[2].data = state.history.pm25;
  sensorChart.update("none");
}

function renderTimeline(activeIndex, daysRemaining) {
  ui.timeline.innerHTML = "";

  stages.forEach((stage, index) => {
    const step = document.createElement("div");
    step.className = `timeline-step ${index <= activeIndex ? "active" : ""}`;
    step.innerHTML = `<strong>${stage}</strong><p>${estimateStageDay(index, daysRemaining)}</p>`;
    ui.timeline.appendChild(step);
  });
}

function estimateStageDay(index, daysRemaining) {
  if (index === 0) {
    return "System startup and microbial activation";
  }
  if (index === 1) {
    return `High-heat breakdown in progress, est. ${Math.max(2, daysRemaining - 9)} days to transition`;
  }
  if (index === 2) {
    return `Nutrient stabilization underway, est. ${Math.max(1, daysRemaining - 3)} days to maturity`;
  }
  return `Estimated completion in ${Math.max(0, daysRemaining)} days`;
}

function renderRecommendations(items) {
  ui.recommendationsList.innerHTML = "";
  items.slice(0, 5).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    ui.recommendationsList.appendChild(li);
  });
}

function renderBinLayers(healthScore, humidity, temperature) {
  const wetHeight = Math.max(28, Math.min(56, Math.round((humidity / 100) * 68)));
  const microbeHeight = Math.max(18, Math.min(34, Math.round((healthScore / 100) * 38)));
  const dryHeight = 100 - wetHeight - microbeHeight;

  ui.layerWet.style.height = `${wetHeight}%`;
  ui.layerDry.style.height = `${dryHeight}%`;
  ui.layerDry.style.bottom = `${wetHeight}%`;
  ui.layerMicrobes.style.height = `${microbeHeight}%`;
  ui.layerMicrobes.style.bottom = `${wetHeight + dryHeight}%`;

  const glow = Math.max(0.55, Math.min(1, healthScore / 95));
  ui.layerMicrobes.style.filter = `brightness(${glow + 0.2}) saturate(1.18)`;

  if (temperature > 58) {
    ui.layerWet.textContent = "Wet Waste - Thermal Peak";
  } else if (temperature < 42) {
    ui.layerWet.textContent = "Wet Waste - Cooling";
  } else {
    ui.layerWet.textContent = "Wet Waste";
  }
}

function setRing(score) {
  const circumference = 302;
  const offset = circumference - (score / 100) * circumference;
  ui.healthRing.style.strokeDashoffset = offset.toFixed(1);
}

function setTrendText(payload) {
  ui.tempTrend.textContent = payload.temperature > 56 ? "Heat rising - monitor aeration" : "Thermal range healthy";
  ui.humidityTrend.textContent =
    payload.humidity > 66 ? "Moisture high - add browns" : payload.humidity < 45 ? "Moisture low - hydrate mix" : "Hydration balanced";
  ui.pmTrend.textContent = payload.pm25 > 80 ? "Air quality stress detected" : "Particulate behavior normal";
}

function appendChat(role, text) {
  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${role}`;
  bubble.textContent = text;
  ui.chatShell.appendChild(bubble);
  ui.chatShell.scrollTop = ui.chatShell.scrollHeight;
}

async function refreshCropIntel(crop) {
  const cropRes = await getCropProfile(crop);
  const profile = cropRes.payload;

  ui.cropComposition.textContent = profile.composition;
  ui.cropIngredients.textContent = `Recommended ingredients: ${profile.ingredients}`;

  ui.npkBars.innerHTML = "";
  [
    ["N", profile.npk.n],
    ["P", profile.npk.p],
    ["K", profile.npk.k],
  ].forEach(([label, value]) => {
    const row = document.createElement("div");
    row.className = "npk-row";
    row.innerHTML = `
      <span>${label}</span>
      <div class="npk-track"><div class="npk-fill" style="width:${value}%"></div></div>
      <span>${value}</span>
    `;
    ui.npkBars.appendChild(row);
  });
}

function renderAchievements(items) {
  ui.achievements.innerHTML = "";
  items.forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = entry;
    ui.achievements.appendChild(li);
  });
}

function bootMessages() {
  appendChat("ai", "BioSync AI assistant online. Share compost goals to receive optimized thermal and moisture guidance.");
  appendChat(
    "ai",
    "Tip: reduce PM2.5 spikes by timely turning and maintaining porous dry-carbon layers between wet feedstock additions."
  );
}

function generateConversationalReply(query) {
  const q = query.toLowerCase();

  if (q.includes("odor") || q.includes("smell")) {
    return "Odor control protocol: increase brown material by 15%, turn the pile within 6 hours, and keep humidity near 56% to suppress anaerobic pockets.";
  }
  if (q.includes("npk") || q.includes("nutrient")) {
    return "NPK balancing strategy: blend carbon-rich browns with nitrogen inputs in staged layers and allow stabilization in the curing phase before field use.";
  }
  if (q.includes("fast") || q.includes("faster") || q.includes("speed")) {
    return "To accelerate composting, maintain 50 to 56 C, keep moisture between 55% and 62%, and perform scheduled turning every 3 days.";
  }
  if (q.includes("pm") || q.includes("air")) {
    return "PM2.5 reduction protocol: improve aeration, reduce compaction, and avoid excess wet feedstock in one layer to prevent anaerobic emissions.";
  }

  return "BioSync AI suggestion: keep thermal activity stable, avoid moisture spikes, and align feedstock mix with your selected crop profile for best compost maturity.";
}
