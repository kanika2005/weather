const userTab = document.querySelector("[data-user-weather]");
const searchTab = document.querySelector("[data-search-weather]");
const grantAccess = document.querySelector(".grant-location-container");
const searchForm = document.querySelector("[data-search-form]");
const loadingScreen = document.querySelector(".loading-container");
const userInfoContainer = document.querySelector(".user-info-container");
const notFoundImage = document.querySelector(".not-found-img");
const notFoundDiv = document.querySelector(".not-found");
const wrapper = document.querySelector(".wrapper");

const cityNameEl = document.querySelector("[data-city-name]");
const countryIconEl = document.querySelector("[data-country-icon]");
const descEl = document.querySelector("[data-weather-Desc]");
const weatherIconEl = document.querySelector("[data-weather-icon]");
const tempEl = document.querySelector("[data-temp]");
const windspeedEl = document.querySelector("[data-windspeed]");
const humidityEl = document.querySelector("[data-humidity]");
const cloudinessEl = document.querySelector("[data-clouds]");
const feelsLikeEl = document.querySelector("[data-feels-like]");
const pressureEl = document.querySelector("[data-pressure]");
const visibilityEl = document.querySelector("[data-visibility]");
const updatedAtEl = document.querySelector("[data-updated-at]");

const grantAccessButton = document.querySelector("[data-grantAccess]");
const searchInput = document.querySelector("[data-search-input]");
const unitButtons = document.querySelectorAll(".unit-btn");
const refreshButton = document.querySelector("[data-refresh]");
const recentSearchesContainer = document.querySelector("[data-recent-searches]");

let oldTab = userTab;
let currentUnit = localStorage.getItem("weather-unit") || "metric";
let lastQuery = null;

const API_KEY = "78bd6f8f5d216298af9ba6303754cdbb";
const RECENT_SEARCHES_KEY = "recent-weather-cities";

oldTab.classList.add("current-tab");
applyUnitButtonState();
renderRecentSearches();
getfromSessionStorage();

function switchTab(newTab) {
  if (newTab === oldTab) return;

  oldTab.classList.remove("current-tab");
  oldTab = newTab;
  oldTab.classList.add("current-tab");

  if (!searchForm.classList.contains("active")) {
    userInfoContainer.classList.remove("active");
    grantAccess.classList.remove("active");
    searchForm.classList.add("active");
  } else {
    searchForm.classList.remove("active");
    userInfoContainer.classList.remove("active");
    getfromSessionStorage();
  }
}

userTab.addEventListener("click", () => {
  switchTab(userTab);
});

searchTab.addEventListener("click", () => {
  switchTab(searchTab);
});

grantAccessButton.addEventListener("click", getlocation);

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const cityName = searchInput.value.trim();
  if (!cityName) return;

  fetchSearchWeatherInfo(cityName);
  searchInput.value = "";
});

refreshButton.addEventListener("click", () => {
  if (!lastQuery) return;

  if (lastQuery.type === "coords") {
    fetchUserWeatherInfo(lastQuery.value);
  } else {
    fetchSearchWeatherInfo(lastQuery.value, false);
  }
});

unitButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedUnit = button.dataset.unit;
    if (!selectedUnit || selectedUnit === currentUnit) return;

    currentUnit = selectedUnit;
    localStorage.setItem("weather-unit", currentUnit);
    applyUnitButtonState();

    if (!lastQuery) return;
    if (lastQuery.type === "coords") {
      fetchUserWeatherInfo(lastQuery.value);
    } else {
      fetchSearchWeatherInfo(lastQuery.value, false);
    }
  });
});

function applyUnitButtonState() {
  unitButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.unit === currentUnit);
  });
}

function getfromSessionStorage() {
  const localCoordinates = sessionStorage.getItem("user-coordinates");

  if (!localCoordinates) {
    grantAccess.classList.add("active");
    return;
  }

  const coordinates = JSON.parse(localCoordinates);
  fetchUserWeatherInfo(coordinates);
}

async function fetchUserWeatherInfo(coordinates) {
  const { lat, lon } = coordinates;
  lastQuery = { type: "coords", value: coordinates };

  grantAccess.classList.remove("active");
  loadingScreen.classList.add("active");
  hideError();
  userInfoContainer.classList.remove("active");

  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${currentUnit}`
    );
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data?.message || "Unable to fetch weather data");
    }

    loadingScreen.classList.remove("active");
    userInfoContainer.classList.add("active");
    renderWeatherInfo(data);
  } catch (error) {
    loadingScreen.classList.remove("active");
    showError();
  }
}

async function fetchSearchWeatherInfo(city, persistRecent = true) {
  lastQuery = { type: "city", value: city };

  loadingScreen.classList.add("active");
  hideError();
  userInfoContainer.classList.remove("active");
  grantAccess.classList.remove("active");

  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${currentUnit}`
    );
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data?.message || "City not found");
    }

    if (persistRecent) {
      saveRecentSearch(data.name || city);
      renderRecentSearches();
    }

    loadingScreen.classList.remove("active");
    userInfoContainer.classList.add("active");
    renderWeatherInfo(data);
  } catch (error) {
    loadingScreen.classList.remove("active");
    userInfoContainer.classList.remove("active");
    showError();
  }
}

function renderWeatherInfo(weatherInfo) {
  cityNameEl.innerText = weatherInfo?.name || "-";
  countryIconEl.src = `https://flagcdn.com/144x108/${weatherInfo?.sys?.country?.toLowerCase()}.png`;
  countryIconEl.alt = `${weatherInfo?.sys?.country || "country"} flag`;

  descEl.innerText = weatherInfo?.weather?.[0]?.description || "-";
  weatherIconEl.src = `https://openweathermap.org/img/w/${weatherInfo?.weather?.[0]?.icon}.png`;
  weatherIconEl.alt = weatherInfo?.weather?.[0]?.main || "Weather icon";

  const tempUnit = currentUnit === "metric" ? "°C" : "°F";
  const speedUnit = currentUnit === "metric" ? "m/s" : "mph";

  tempEl.innerText = `${Math.round(weatherInfo?.main?.temp)} ${tempUnit}`;
  windspeedEl.innerText = `${weatherInfo?.wind?.speed} ${speedUnit}`;
  humidityEl.innerText = `${weatherInfo?.main?.humidity}%`;
  cloudinessEl.innerText = `${weatherInfo?.clouds?.all}%`;
  feelsLikeEl.innerText = `${Math.round(weatherInfo?.main?.feels_like)} ${tempUnit}`;
  pressureEl.innerText = `${weatherInfo?.main?.pressure} hPa`;
  visibilityEl.innerText = `${(weatherInfo?.visibility / 1000).toFixed(1)} km`;

  const timestamp = weatherInfo?.dt ? new Date(weatherInfo.dt * 1000) : new Date();
  updatedAtEl.innerText = `Updated at: ${timestamp.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

  applyDayNightGradient(weatherInfo);
}

function applyDayNightGradient(weatherInfo) {
  const dt = weatherInfo?.dt;
  const sunrise = weatherInfo?.sys?.sunrise;
  const sunset = weatherInfo?.sys?.sunset;

  if (typeof dt !== "number" || typeof sunrise !== "number" || typeof sunset !== "number") {
    wrapper.style.backgroundImage = "linear-gradient(160deg, #112d4e 0%, #3f72af 100%)";
    return;
  }

  if (dt >= sunset || dt <= sunrise) {
    wrapper.style.backgroundImage = "linear-gradient(160deg, #040d25 0%, #4f525c 100%)";
  } else {
    wrapper.style.backgroundImage = "linear-gradient(160deg, #112d4e 0%, #3f72af 100%)";
  }
}

function getlocation() {
  if (!navigator.geolocation) {
    alert("Location support is unavailable in this browser.");
    grantAccessButton.style.display = "none";
    return;
  }

  navigator.geolocation.getCurrentPosition(showPosition);
}

function showPosition(position) {
  const userCoordinates = {
    lat: position.coords.latitude,
    lon: position.coords.longitude,
  };

  sessionStorage.setItem("user-coordinates", JSON.stringify(userCoordinates));
  fetchUserWeatherInfo(userCoordinates);
}

function showError() {
  notFoundImage.classList.add("active");
  notFoundDiv.classList.add("active");
}

function hideError() {
  notFoundImage.classList.remove("active");
  notFoundDiv.classList.remove("active");
}

function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRecentSearch(city) {
  const existing = getRecentSearches().filter(
    (item) => item.toLowerCase() !== city.toLowerCase()
  );

  const updated = [city, ...existing].slice(0, 5);
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
}

function renderRecentSearches() {
  const recentCities = getRecentSearches();
  recentSearchesContainer.innerHTML = "";

  if (!recentCities.length) return;

  recentCities.forEach((city) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "recent-chip";
    chip.innerText = city;
    chip.addEventListener("click", () => {
      if (!searchForm.classList.contains("active")) {
        switchTab(searchTab);
      }
      fetchSearchWeatherInfo(city, false);
    });

    recentSearchesContainer.appendChild(chip);
  });
}
