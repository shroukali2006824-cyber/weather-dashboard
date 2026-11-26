// Weather dashboard using Open-Meteo (free, no API key needed)
const WEATHER_TEXT = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain", 71: "Light snow", 73: "Snow",
  75: "Heavy snow", 80: "Rain showers", 81: "Rain showers", 82: "Heavy showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail"
};
const DIRECTIONS = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];

function weatherText(code) {
  return WEATHER_TEXT[code] || "Unknown";
}
function direction(deg) {
  return DIRECTIONS[Math.round(deg / 45) % 8];
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function dayName(dateStr) {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", { weekday: "long" });
}

async function search(location) {
  try {
    const geo = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1`
    );
    if (!geo.ok) return;
    const geoData = await geo.json();
    if (!geoData.results || !geoData.results.length) return;
    const place = geoData.results[0];
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
        `&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
        `&timezone=auto&forecast_days=3`
    );
    if (!res.ok) return;
    const data = await res.json();
    data.placeName = place.name;
    localStorage.setItem("ourdata", JSON.stringify(data));
    displayData(data);
  } catch (err) {
    console.error(err);
  }
}

function displayData(data) {
  const d = data.daily;
  const today = new Date(d.time[0] + "T12:00:00");
  const tableData = `<div class="today forecast px-3 col-lg-4">
    <div class="forecast-header d-flex justify-content-between" id="today">
      <div class="day">${dayName(d.time[0])}</div>
      <div class="date">${today.getDate()} ${today.toLocaleDateString("en-US", { month: "long" })}</div>
    </div>
    <div class="forecast-content" id="current">
      <div class="location">${escapeHtml(data.placeName)}</div>
      <div class="degree d-flex">
        <div class="num">${data.current.temperature_2m}<sup>o</sup>C</div>
        <div class="forecast-icon"><img src="116.png" alt="" width="90" /></div>
      </div>
      <div class="custom">${weatherText(data.current.weather_code)}</div>
      <span><img class="px-1" src="icon-umberella.png" alt="" />${d.precipitation_probability_max[0] ?? 0}%</span>
      <span><img class="px-1" src="icon-wind.png" alt="" />${data.current.wind_speed_10m}km/h</span>
      <span><img class="px-1" src="icon-compass.png" alt="" />${direction(data.current.wind_direction_10m)}</span>
    </div>
  </div>
  ${[1, 2].map((i) => `<div class="forecast text-center col-lg-4">
    <div class="forecast-header"><div class="day">${dayName(d.time[i])}</div></div>
    <div class="forecast-content">
      <div class="forecast-icon py-1"><img src="116.png" alt="" width="48" /></div>
      <div class="degree py-1">${d.temperature_2m_max[i]}<sup>o</sup>C</div>
      <small>${d.temperature_2m_min[i]}<sup>o</sup></small>
      <div class="custom py-1">${weatherText(d.weather_code[i])}</div>
    </div>
  </div>`).join("")}`;
  document.getElementById("forecast").innerHTML = tableData;
}

// Load last result, then refresh (default city: Cairo)
let saved = null;
try { saved = JSON.parse(localStorage.getItem("ourdata")); } catch (e) {}
if (saved && saved.daily && saved.placeName) displayData(saved);
else search("Cairo");

const locationInput = document.getElementById("search");
let timer;
locationInput.addEventListener("keyup", function () {
  clearTimeout(timer);
  const value = locationInput.value.trim();
  if (value.length < 3) return;
  timer = setTimeout(() => search(value), 400);
});
document.getElementById("submit").addEventListener("click", function () {
  const value = locationInput.value.trim();
  if (value) search(value);
});
