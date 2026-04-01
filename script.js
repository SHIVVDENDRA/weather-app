/* =============================================
   WEATHERPULSE — JAVASCRIPT
   Open-Meteo API (No API key required!)
   ============================================= */

'use strict';

// ---- DOM REFS ----
const appBody        = document.getElementById('appBody');
const cityInput      = document.getElementById('cityInput');
const searchBtn      = document.getElementById('searchBtn');
const searchBtnText  = document.getElementById('searchBtnText');
const searchBtnSpinner = document.getElementById('searchBtnSpinner');
const weatherResult  = document.getElementById('weatherResult');
const welcomeState   = document.getElementById('welcomeState');
const errorBox       = document.getElementById('errorBox');
const errorText      = document.getElementById('errorText');
const particles      = document.getElementById('particles');
const bgGradient     = document.getElementById('bgGradient');
const cloud1         = document.getElementById('cloud1');
const cloud2         = document.getElementById('cloud2');
const cloud3         = document.getElementById('cloud3');
const celestialBody  = document.getElementById('celestialBody');
const headerIcon     = document.getElementById('headerIcon');
const themeToggle    = document.getElementById('themeToggle');
const themeIcon      = document.getElementById('themeIcon');

// ---- WEATHER CODE MAP ----
// WMO Weather codes → { label, emoji, theme, icon }
const WEATHER_MAP = {
  0:  { label: 'Clear Sky',         emoji: '☀️',   theme: 'weather-clear',   icon: 'bi-sun-fill',            particles: 'stars'  },
  1:  { label: 'Mainly Clear',      emoji: '🌤️',  theme: 'weather-clear',   icon: 'bi-cloud-sun-fill',      particles: 'stars'  },
  2:  { label: 'Partly Cloudy',     emoji: '⛅',   theme: 'weather-cloudy',  icon: 'bi-cloud-sun-fill',      particles: null     },
  3:  { label: 'Overcast',          emoji: '☁️',   theme: 'weather-cloudy',  icon: 'bi-clouds-fill',         particles: null     },
  45: { label: 'Foggy',             emoji: '🌫️',  theme: 'weather-foggy',   icon: 'bi-cloud-fog2-fill',     particles: null     },
  48: { label: 'Icy Fog',           emoji: '🌫️',  theme: 'weather-foggy',   icon: 'bi-cloud-fog-fill',      particles: 'snow'   },
  51: { label: 'Light Drizzle',     emoji: '🌦️',  theme: 'weather-rainy',   icon: 'bi-cloud-drizzle-fill',  particles: 'rain'   },
  53: { label: 'Drizzle',           emoji: '🌦️',  theme: 'weather-rainy',   icon: 'bi-cloud-drizzle-fill',  particles: 'rain'   },
  55: { label: 'Heavy Drizzle',     emoji: '🌧️',  theme: 'weather-rainy',   icon: 'bi-cloud-rain-fill',     particles: 'rain'   },
  61: { label: 'Light Rain',        emoji: '🌧️',  theme: 'weather-rainy',   icon: 'bi-cloud-rain-fill',     particles: 'rain'   },
  63: { label: 'Moderate Rain',     emoji: '🌧️',  theme: 'weather-rainy',   icon: 'bi-cloud-rain-heavy-fill', particles: 'rain' },
  65: { label: 'Heavy Rain',        emoji: '⛈️',  theme: 'weather-rainy',   icon: 'bi-cloud-rain-heavy-fill', particles: 'rain' },
  71: { label: 'Light Snow',        emoji: '🌨️',  theme: 'weather-snowy',   icon: 'bi-cloud-snow-fill',     particles: 'snow'   },
  73: { label: 'Moderate Snow',     emoji: '❄️',   theme: 'weather-snowy',   icon: 'bi-cloud-snow-fill',     particles: 'snow'   },
  75: { label: 'Heavy Snow',        emoji: '❄️',   theme: 'weather-snowy',   icon: 'bi-snow',                particles: 'snow'   },
  77: { label: 'Snow Grains',       emoji: '🌨️',  theme: 'weather-snowy',   icon: 'bi-cloud-snow-fill',     particles: 'snow'   },
  80: { label: 'Light Showers',     emoji: '🌦️',  theme: 'weather-rainy',   icon: 'bi-cloud-rain-fill',     particles: 'rain'   },
  81: { label: 'Moderate Showers',  emoji: '🌧️',  theme: 'weather-rainy',   icon: 'bi-cloud-rain-heavy-fill', particles: 'rain' },
  82: { label: 'Heavy Showers',     emoji: '⛈️',  theme: 'weather-rainy',   icon: 'bi-cloud-rain-heavy-fill', particles: 'rain' },
  85: { label: 'Snow Showers',      emoji: '🌨️',  theme: 'weather-snowy',   icon: 'bi-cloud-snow-fill',     particles: 'snow'   },
  86: { label: 'Heavy Snow Showers',emoji: '❄️',   theme: 'weather-snowy',   icon: 'bi-snow',                particles: 'snow'   },
  95: { label: 'Thunderstorm',      emoji: '⛈️',  theme: 'weather-thunder', icon: 'bi-cloud-lightning-rain-fill', particles: 'rain' },
  96: { label: 'Thunderstorm + Hail', emoji: '⛈️', theme: 'weather-thunder', icon: 'bi-cloud-lightning-fill', particles: 'rain'  },
  99: { label: 'Heavy Thunderstorm', emoji: '🌩️', theme: 'weather-thunder', icon: 'bi-cloud-lightning-fill', particles: 'rain'  },
};

// Weather themes for CSS class switching
const THEMES = ['weather-clear','weather-cloudy','weather-rainy','weather-snowy','weather-thunder','weather-foggy','weather-night','weather-default'];

let particleInterval = null;

// =============================================
// API CALLS (Open-Meteo, no key needed!)
// =============================================
async function geocodeCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const res  = await fetch(url);
  if (!res.ok) throw new Error('Geocoding failed');
  const data = await res.json();
  if (!data.results || data.results.length === 0) throw new Error('City not found');
  return data.results[0];
}

async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m` +
    `&hourly=temperature_2m,weather_code` +
    `&wind_speed_unit=kmh&timezone=auto&forecast_days=1`;
  const res  = await fetch(url);
  if (!res.ok) throw new Error('Weather fetch failed');
  return res.json();
}

// =============================================
// MAIN SEARCH HANDLER
// =============================================
async function searchWeather(cityOverride) {
  const city = (cityOverride || cityInput.value).trim();
  if (!city) {
    cityInput.focus();
    cityInput.classList.add('shake-input');
    setTimeout(() => cityInput.classList.remove('shake-input'), 400);
    return;
  }

  setLoading(true);
  hideError();
  hideResults();

  try {
    const geoData     = await geocodeCity(city);
    const weatherData = await fetchWeather(geoData.latitude, geoData.longitude);
    renderWeather(geoData, weatherData);
  } catch (err) {
    showError(err.message.includes('not found')
      ? `"${city}" not found. Try a different spelling.`
      : 'Network error. Please check your connection.');
  } finally {
    setLoading(false);
  }
}

// =============================================
// RENDER WEATHER DATA
// =============================================
function renderWeather(geo, data) {
  const c    = data.current;
  const code = c.weather_code;
  const info = WEATHER_MAP[code] || { label: 'Unknown', emoji: '🌡️', theme: 'weather-default', particles: null };

  // ---- Update body theme ----
  const isNight = isNightTime();
  const theme   = isNight && (code === 0 || code === 1) ? 'weather-night' : info.theme;
  setTheme(theme);

  // ---- Header icon ----
  headerIcon.className = `bi ${isNight && code <= 1 ? 'bi-moon-stars-fill' : info.icon} logo-icon`;

  // ---- Location ----
  document.getElementById('cityName').textContent    = geo.name;
  document.getElementById('countryName').textContent = `${geo.country_code || ''} ${geo.admin1 || ''}`.trim();

  // ---- Date/Time ----
  document.getElementById('dateTime').textContent = formatDateTime(new Date());

  // ---- Temperature ----
  animateValue(document.getElementById('tempValue'), 0, Math.round(c.temperature_2m), 600);
  document.getElementById('feelsLike').textContent   = Math.round(c.apparent_temperature);

  // ---- Condition ----
  document.getElementById('conditionLabel').textContent = info.label;

  // ---- Big Icon ----
  const iconAnim = document.getElementById('weatherIconAnim');
  iconAnim.style.opacity = '0';
  setTimeout(() => {
    iconAnim.textContent   = isNight && code <= 1 ? '🌙' : info.emoji;
    iconAnim.style.opacity = '1';
    iconAnim.style.transition = 'opacity 0.4s ease';
  }, 200);

  // ---- Humidity ----
  document.getElementById('humidityVal').textContent = `${c.relative_humidity_2m}%`;
  setTimeout(() => {
    document.getElementById('humidityBar').style.width = `${c.relative_humidity_2m}%`;
  }, 300);

  // ---- Wind ----
  document.getElementById('windVal').textContent    = `${Math.round(c.wind_speed_10m)} km/h`;
  document.getElementById('windDirText').textContent = getWindDirection(c.wind_direction_10m);

  // ---- Apparent Temp ----
  const apparent = Math.round(c.apparent_temperature);
  document.getElementById('apparentVal').textContent  = `${apparent}°C`;
  document.getElementById('apparentNote').textContent = apparent > 35 ? '🔥 Very Hot'
    : apparent > 25 ? '☀️ Warm'
    : apparent > 15 ? '🌤️ Pleasant'
    : apparent > 5  ? '🌬️ Cool'
    : apparent > -5 ? '🥶 Cold'
    : '❄️ Freezing';

  // ---- Coordinates ----
  document.getElementById('coordVal').textContent    = `${geo.latitude.toFixed(2)}°, ${geo.longitude.toFixed(2)}°`;
  document.getElementById('elevationNote').textContent = geo.elevation ? `⛰️ ${Math.round(geo.elevation)}m elev.` : `🌐 UTC ${geo.timezone || ''}`;

  // ---- Hourly ----
  renderHourly(data);

  // ---- Particles ----
  spawnParticles(isNight && code <= 1 ? 'stars' : info.particles);

  // ---- Show result ----
  welcomeState.classList.add('d-none');
  weatherResult.classList.remove('d-none');
  // Re-trigger animation
  weatherResult.classList.remove('fade-in-anim');
  void weatherResult.offsetWidth;
  weatherResult.style.animation = 'none';
  setTimeout(() => { weatherResult.style.animation = ''; }, 10);
}

// =============================================
// HOURLY STRIP
// =============================================
function renderHourly(data) {
  const strip = document.getElementById('hourlyStrip');
  strip.innerHTML = '';
  const now    = new Date();
  const nowHr  = now.getHours();
  const times  = data.hourly.time;
  const temps  = data.hourly.temperature_2m;
  const codes  = data.hourly.weather_code;

  // Find current hour index
  let startIdx = times.findIndex(t => {
    const h = new Date(t).getHours();
    return h >= nowHr;
  });
  if (startIdx < 0) startIdx = 0;

  const items = times.slice(startIdx, startIdx + 8);
  items.forEach((timeStr, idx) => {
    const absIdx  = startIdx + idx;
    const d       = new Date(timeStr);
    const hr      = d.getHours();
    const info    = WEATHER_MAP[codes[absIdx]] || { emoji: '🌡️' };
    const isCurr  = idx === 0;

    const el = document.createElement('div');
    el.className = `hourly-item${isCurr ? ' current-hour' : ''} pop-in`;
    el.style.animationDelay = `${idx * 0.06}s`;
    el.innerHTML = `
      <div class="hourly-time">${isCurr ? 'Now' : formatHour(hr)}</div>
      <div class="hourly-emoji">${info.emoji}</div>
      <div class="hourly-temp">${Math.round(temps[absIdx])}°</div>
    `;
    strip.appendChild(el);
  });
}

// =============================================
// DYNAMIC BACKGROUND PARTICLES
// =============================================
function spawnParticles(type) {
  if (particleInterval) { clearInterval(particleInterval); particleInterval = null; }
  particles.innerHTML = '';
  if (!type) return;

  const counts = { rain: 60, snow: 40, stars: 80 };
  const count  = counts[type] || 0;

  for (let i = 0; i < count; i++) {
    createParticle(type);
  }
}

function createParticle(type) {
  const el = document.createElement('div');
  el.className = `particle ${type}`;

  const left     = Math.random() * 100;
  const duration = type === 'rain' ? (0.6 + Math.random() * 0.8)
    : type === 'snow' ? (3 + Math.random() * 5)
    : (2 + Math.random() * 4);
  const delay    = Math.random() * 5;
  const size     = type === 'rain'  ? `${1 + Math.random() * 2}px`  // width
    : type === 'snow'  ? `${3 + Math.random() * 5}px`
    : /* star */         `${1 + Math.random() * 2}px`;
  const height   = type === 'rain'  ? `${12 + Math.random() * 20}px` : size;

  el.style.cssText = `
    left: ${left}%;
    top: ${Math.random() * 100}%;
    width: ${size};
    height: ${height};
    animation-duration: ${duration}s;
    animation-delay: -${delay}s;
    opacity: ${0.4 + Math.random() * 0.6};
  `;

  particles.appendChild(el);
}

// =============================================
// THEME SWITCHER
// =============================================
function setTheme(theme) {
  THEMES.forEach(t => appBody.classList.remove(t));
  appBody.classList.add(theme);
}

// =============================================
// HELPERS
// =============================================
function isNightTime() {
  const h = new Date().getHours();
  return h < 6 || h >= 20;
}

function formatDateTime(date) {
  return date.toLocaleString('en-IN', {
    weekday: 'long', year: 'numeric',
    month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function formatHour(h) {
  const ampm = h < 12 ? 'AM' : 'PM';
  const h12  = h % 12 || 12;
  return `${h12} ${ampm}`;
}

function getWindDirection(deg) {
  const dirs = ['N','NE','E','SE','S','SW','W','NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function animateValue(el, from, to, duration) {
  const start = performance.now();
  function step(time) {
    const progress = Math.min((time - start) / duration, 1);
    const ease     = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (to - from) * ease);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function setLoading(loading) {
  searchBtn.disabled = loading;
  searchBtnText.classList.toggle('d-none', loading);
  searchBtnSpinner.classList.toggle('d-none', !loading);
}

function showError(msg) {
  errorText.textContent = msg;
  errorBox.classList.remove('d-none');
  errorBox.classList.add('pop-in');
}

function hideError() {
  errorBox.classList.add('d-none');
}

function hideResults() {
  weatherResult.classList.add('d-none');
  welcomeState.classList.remove('d-none');
}

// =============================================
// EVENT LISTENERS
// =============================================

// Search button
searchBtn.addEventListener('click', () => searchWeather());

// Enter key
cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchWeather();
});

// Input animation on focus
cityInput.addEventListener('focus', () => {
  document.getElementById('searchIcon').style.color = '#ffd54f';
  document.getElementById('searchIcon').style.transform = 'scale(1.2)';
});

cityInput.addEventListener('blur', () => {
  document.getElementById('searchIcon').style.color = '';
  document.getElementById('searchIcon').style.transform = '';
});

// Quick city pills
document.querySelectorAll('.city-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    const city = pill.getAttribute('data-city');
    cityInput.value = city;
    searchWeather(city);
  });
});

// Theme Toggle
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    appBody.classList.toggle('light-mode');
    const isLight = appBody.classList.contains('light-mode');
    
    if (isLight) {
      themeIcon.classList.replace('bi-brightness-high-fill', 'bi-moon-stars-fill');
      localStorage.setItem('weatherPulseTheme', 'light');
    } else {
      themeIcon.classList.replace('bi-moon-stars-fill', 'bi-brightness-high-fill');
      localStorage.setItem('weatherPulseTheme', 'dark');
    }
  });
}

// =============================================
// LIVE CLOCK
// =============================================
function updateClock() {
  const el = document.getElementById('dateTime');
  if (el && !weatherResult.classList.contains('d-none')) {
    el.textContent = formatDateTime(new Date());
  }
}
setInterval(updateClock, 60000);

// =============================================
// INIT — Default weather on load (Mumbai)
// =============================================
window.addEventListener('DOMContentLoaded', () => {
  // Init Theme from LocalStorage
  const savedTheme = localStorage.getItem('weatherPulseTheme');
  if (savedTheme === 'light') {
    appBody.classList.add('light-mode');
    if (themeIcon) themeIcon.classList.replace('bi-brightness-high-fill', 'bi-moon-stars-fill');
  }

  // Set night theme if evening
  if (isNightTime()) {
    setTheme('weather-night');
    spawnParticles('stars');
  } else {
    setTheme('weather-clear');
    spawnParticles('stars');
  }

  // Auto-search Mumbai on load for demo
  setTimeout(() => {
    cityInput.value = 'Mumbai';
    searchWeather('Mumbai');
  }, 500);

  // Console branding
  console.log(
    '%c ⛅ WeatherPulse — Built by Shivvendra Singh Bhadauria ',
    'background: linear-gradient(90deg,#ffd54f,#ff9800); color: #000; font-size: 13px; padding: 8px 16px; border-radius: 20px; font-weight: 700;'
  );
});

// =============================================
// PARALLAX - Mouse move subtle effect on cards
// =============================================
document.addEventListener('mousemove', (e) => {
  const { clientX: x, clientY: y } = e;
  const { innerWidth: w, innerHeight: h } = window;
  const xRatio = (x / w - 0.5) * 6;
  const yRatio = (y / h - 0.5) * 6;
  document.querySelectorAll('.glass-card').forEach(card => {
    card.style.transform = `perspective(1000px) rotateY(${xRatio * 0.3}deg) rotateX(${-yRatio * 0.3}deg)`;
  });
});

document.addEventListener('mouseleave', () => {
  document.querySelectorAll('.glass-card').forEach(card => {
    card.style.transform = '';
  });
});
