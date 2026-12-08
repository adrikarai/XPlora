
document.addEventListener("DOMContentLoaded", () => {

    // ================= COMMON VARIABLES =================

    const FAVORITE_KEY = "xploraFavorites";
    const COUNTRY_API = "https://raw.githubusercontent.com/mledoze/countries/master/countries.json";
    const STATES_API = "https://countriesnow.space/api/v0.1/countries/states";
    const CITIES_API = "https://countriesnow.space/api/v0.1/countries/state/cities";

    let selectedCountry = null;
    let allCountries = [];
    let visibleCountries = [];
    let selectedContinent = "";
    let selectedState = null;
    let currentStates = [];
    let toastTimer;
    let favorites = [];


    // ================= COMMON FUNCTIONS =================

    function escapeHTML(value = "") {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;",
            '"': "&quot;", "'": "&#39;"
        })[char]);
    }

    function formatNumber(value) {
        return Number(value || 0).toLocaleString("en-IN");
    }

    function getContinent(country) {
        const continent = country.continents?.[0];
        if (continent) return continent;

        if (country.region === "Americas")
            return country.subregion === "South America" ? "South America" : "North America";

        return country.region || "";
    }

   function getFlagURL(country, size = "w320") {
    const code = country.cca2?.toLowerCase();
    return code ? `https://flagcdn.com/${size}/${code}.png` : "";
}


// ================= TOAST MESSAGE =================

function showToast(message) {
    const toast = document.getElementById("xploraToast") ||
                  document.getElementById("toast");

    if (!toast) {
        console.log(message);
        return;
    }

    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
}


    // ================= DARK / LIGHT MODE =================

    const themeToggle = document.getElementById("themeToggle");
    const themeIcon = document.getElementById("themeIcon");

    function setTheme(theme) {
        document.body.classList.toggle("dark-mode", theme === "dark");

        if (themeIcon)
            themeIcon.textContent = theme === "dark" ? "☀" : "☾";

        localStorage.setItem("theme", theme);
    }

    setTheme(localStorage.getItem("theme") || "light");

    themeToggle?.addEventListener("click", () => {
        setTheme(document.body.classList.contains("dark-mode") ? "light" : "dark");
    });


    // ================= MOBILE MENU =================

    const menuBtn = document.getElementById("menuBtn");
    const navLinks = document.getElementById("navLinks");

    if (menuBtn && navLinks) {
        menuBtn.addEventListener("click", () => {
            navLinks.classList.toggle("active");
            menuBtn.classList.toggle("active");
        });

        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                navLinks.classList.remove("active");
                menuBtn.classList.remove("active");
            });
        });
    }


    // =================================================
    // HOME PAGE
    // =================================================

    const continentGrid = document.getElementById("continentGrid");
    const apiStatus = document.getElementById("apiStatus");
    const retryBtn = document.getElementById("retryApi");

    if (continentGrid && apiStatus && retryBtn) {

        async function loadWorldData() {
            apiStatus.textContent = "Loading world statistics...";
            retryBtn.style.display = "none";

            try {
                const response = await fetch(COUNTRY_API);

                if (!response.ok) throw new Error("Country data unavailable");

                const data = await response.json();

                if (!Array.isArray(data)) throw new Error("Invalid country data");

                const countries = data.filter(country =>
                    country.name?.common &&
                    country.region &&
                    country.region !== "Antarctic"
                );

                // WORLD STATISTICS

                const totalPopulation = countries.reduce(
                    (sum, country) => sum + (country.population || 0), 0
                );

                const totalArea = countries.reduce(
                    (sum, country) => sum + (country.area || 0), 0
                );

                const totalCountries = document.getElementById("totalCountries");
                const totalContinents = document.getElementById("totalContinents");
                const totalPopulationElement = document.getElementById("totalPopulation");
                const totalAreaElement = document.getElementById("totalArea");
                const heroCountries = document.getElementById("heroCountries");

                if (totalCountries)
                    totalCountries.textContent = countries.length.toLocaleString("en-US");

                if (totalContinents)
                    totalContinents.textContent = "6";

                if (totalPopulationElement)
                    totalPopulationElement.textContent =
                        new Intl.NumberFormat("en", {
                            notation: "compact",
                            maximumFractionDigits: 2
                        }).format(totalPopulation);

                if (totalAreaElement)
                    totalAreaElement.textContent =
                        Math.round(totalArea / 1000000) + "M km²";

                if (heroCountries)
                    heroCountries.textContent = countries.length + "+";


                // CONTINENT COUNTS

                continentGrid.querySelectorAll(".continent-card").forEach(card => {
                    const heading = card.querySelector("h3");
                    const paragraph = card.querySelector("p");

                    if (!heading || !paragraph) return;

                    const name = heading.textContent.trim();

                    const count = countries.filter(country =>
                        getContinent(country) === name
                    ).length;

                    paragraph.textContent = count.toLocaleString("en-US") +
                        " Countries to Explore";
                });

                apiStatus.textContent = "✦ World statistics successfully updated!";

                console.log("Home country data loaded:", countries);

            } catch (error) {
                console.error("Home API Error:", error);

                apiStatus.textContent = "Unable to load data. Please try again.";

                continentGrid.querySelectorAll(".continent-card p").forEach(p => {
                    p.textContent = "Data temporarily unavailable";
                });

                retryBtn.style.display = "inline-block";
            }
        }

        retryBtn.addEventListener("click", loadWorldData);
        loadWorldData();
    }


    // ================= CONTINENT CARD CLICK =================

    document.querySelectorAll(".continent-card").forEach(card => {
        card.addEventListener("click", () => {
            const continent = card.dataset.continent;

            if (continent)
                window.location.href =
                    `explore.html?continent=${encodeURIComponent(continent)}`;
        });
    });


    // =================================================
    // PART 2: EXPLORE PAGE WILL CONTINUE HERE
    // =================================================


// =================================================
// EXPLORE + SHARED FAVORITES STORAGE
// =================================================

function getFavorites() {
    try {
        const data = JSON.parse(localStorage.getItem(FAVORITE_KEY)) || [];
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveFavorites(data) {
    try {
        localStorage.setItem(FAVORITE_KEY, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error("Favorites Error:", error);
        showToast("Unable to save favorites");
        return false;
    }
}

function getCountryCode(country) {
    return typeof country === "string"
        ? country
        : country?.cca3 || country?.cca2 || "";
}

function isFavorite(country) {
    const code = getCountryCode(country);
    return getFavorites().some(item => getCountryCode(item) === code);
}


// =================================================
// EXPLORE PAGE
// =================================================

const explorePage = document.getElementById("exploreContinentGrid");

if (explorePage) {

    // ELEMENTS

    const countryGrid = document.getElementById("countryGrid");
    const stateGrid = document.getElementById("stateGrid");
    const countriesSection = document.getElementById("countriesSection");
    const statesSection = document.getElementById("statesSection");
    const continentsSection = document.getElementById("continentsSection");
    const countrySearch = document.getElementById("countrySearch");
    const stateSearch = document.getElementById("stateSearch");
    const mainSearch = document.getElementById("mainSearch");
    const regionFilter = document.getElementById("regionFilter");
    const sortFilter = document.getElementById("sortFilter");
    const countryModal = document.getElementById("countryModal");
    const stateDetailPanel = document.getElementById("stateDetailPanel");
    const countryCount = document.getElementById("countryCount");
    const stateCount = document.getElementById("stateCount");
    const modalFavoriteBtn = document.getElementById("modalFavoriteBtn");

    // DATA

    let currentSearchCountries = [];
    let currentStates = [];

    // LOAD COUNTRIES

    async function loadCountries() {
        if (!countryGrid) return;

        countryGrid.innerHTML = '<p class="loading-text">Loading countries...</p>';

        try {
            const response = await fetch(COUNTRY_API);
            if (!response.ok) throw new Error("Country API failed");

            const data = await response.json();
            if (!Array.isArray(data)) throw new Error("Invalid country data");

            allCountries = data.filter(country =>
                country.name?.common &&
                country.region &&
                country.region !== "Antarctic"
            );

            // CONVERT OLD COUNTRY CODES INTO FULL OBJECTS

            const migrated = getFavorites().map(item => {
                if (typeof item !== "string") return item;

                return allCountries.find(country =>
                    country.cca3 === item || country.cca2 === item
                );
            }).filter(Boolean);

            // REMOVE DUPLICATES

            favorites = migrated.filter((country, index, array) =>
                array.findIndex(item =>
                    getCountryCode(item) === getCountryCode(country)
                ) === index
            );

            saveFavorites(favorites);

            visibleCountries = [...allCountries];

            const continentCount = document.getElementById("continentCount");
            if (continentCount) continentCount.textContent = "6 Continents";

            const params = new URLSearchParams(location.search);
            const continent = params.get("continent");

            if (continent) {
                const match = ["Asia", "Europe", "Africa", "North America",
                    "South America", "Oceania"].find(item =>
                    item.toLowerCase() === continent.toLowerCase()
                );

                if (match) selectContinent(match);
                else renderCountries();
            } else {
                renderCountries();
            }

            console.log("Explore loaded:", allCountries);

        } catch (error) {
            console.error("Explore API Error:", error);
            countryGrid.innerHTML = `
                <p class="empty-message">
                    Unable to load countries. Check your internet connection.
                </p>`;
        }
    }


    // CONTINENT SELECTION

    function selectContinent(continent) {
        selectedContinent = continent;
        selectedCountry = null;

        const heading = document.getElementById("selectedContinentName");
        if (heading) heading.textContent = continent;

        continentsSection?.classList.add("hidden-section");
        statesSection?.classList.add("hidden-section");
        countriesSection?.classList.remove("hidden-section");

        if (countrySearch) countrySearch.value = "";
        if (mainSearch) mainSearch.value = "";
        if (regionFilter) regionFilter.value = "all";

        visibleCountries = allCountries.filter(country =>
            getContinent(country) === continent
        );

        renderCountries();
        countriesSection?.scrollIntoView({ behavior: "smooth" });
    }


    // RENDER COUNTRY CARDS

    function renderCountries() {
        if (!countryGrid) return;

        const search = countrySearch?.value.trim().toLowerCase() || "";

        let countries = visibleCountries.filter(country =>
            country.name.common.toLowerCase().includes(search)
        );

        const sort = sortFilter?.value || "name";

        countries.sort((a, b) => {
            if (sort === "population") return (b.population || 0) - (a.population || 0);
            if (sort === "area") return (b.area || 0) - (a.area || 0);
            return a.name.common.localeCompare(b.name.common);
        });

        if (countryCount) countryCount.textContent = `${countries.length} Countries`;

        if (!countries.length) {
            countryGrid.innerHTML = '<p class="empty-message">No countries found.</p>';
            return;
        }

        countryGrid.innerHTML = countries.map(country => {
            const code = escapeHTML(country.cca3 || "");
            const name = escapeHTML(country.name.common);
            const favorite = isFavorite(country);

            return `
                <article class="country-card" data-code="${code}">
                    <button type="button"
                        class="country-fav-btn ${favorite ? "is-favorite" : ""}"
                        data-favorite="${code}"
                        aria-pressed="${favorite}"
                        title="${favorite ? "Remove from favorites" : "Add to favorites"}">
                        ${favorite ? "♥" : "♡"}
                    </button>

                    <img class="country-flag"
                        src="${getFlagURL(country)}"
                        alt="${name} flag" loading="lazy">

                    <div class="country-card-content">
                        <h3>${name}</h3>
                        <p>${escapeHTML(getContinent(country))}</p>
                        <p class="country-capital">
                            ⌖ ${escapeHTML(country.capital?.[0] || "Capital unavailable")}
                        </p>
                    </div>
                </article>`;
        }).join("");

        countryGrid.querySelectorAll(".country-flag").forEach(img => {
            img.addEventListener("error", () => img.style.display = "none");
        });

        countryGrid.querySelectorAll(".country-card").forEach(card => {
            card.addEventListener("click", () => {
                const country = allCountries.find(item =>
                    item.cca3 === card.dataset.code
                );
                if (country) openCountryModal(country);
            });
        });

        countryGrid.querySelectorAll("[data-favorite]").forEach(button => {
            button.addEventListener("click", event => {
                event.preventDefault();
                event.stopPropagation();

                const country = allCountries.find(item =>
                    item.cca3 === button.dataset.favorite
                );

                if (country) toggleFavorite(country);
            });
        });
    }


    // ADD / REMOVE FAVORITE

    function toggleFavorite(country) {
        if (!country) return;

        const code = getCountryCode(country);
        let favorites = getFavorites();

        const exists = favorites.some(item => getCountryCode(item) === code);

        favorites = exists
            ? favorites.filter(item => getCountryCode(item) !== code)
            : [...favorites, country];

        if (!saveFavorites(favorites)) return;

        showToast(`${country.name.common} ${exists ? "removed from" : "added to"} favorites ${exists ? "" : "♥"}`);

        renderCountries();
        updateModalFavorite();

        if (typeof renderFavorites === "function") renderFavorites();
    }


    // COUNTRY DETAILS MODAL

    function openCountryModal(country) {
        if (!countryModal) return;

        selectedCountry = country;

        const name = country.name?.common || "Unknown Country";
        const cover = document.getElementById("modalCover");

        if (cover) {
            cover.innerHTML = "";
            const image = document.createElement("img");
            image.src = getFlagURL(country, "w640");
            image.alt = `${name} Flag`;
            image.className = "country-modal-flag";
            image.onerror = () => image.style.display = "none";
            cover.appendChild(image);
        }

        const setText = (id, value) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        };

        const currencies = Object.values(country.currencies || {})
            .map(item => `${item.name || ""} ${item.symbol || ""}`).join(", ");

        const languages = Object.values(country.languages || {}).join(", ");

        setText("modalCountryName", name);
        setText("modalOfficialName", country.name?.official || "Not available");
        setText("modalCapital", country.capital?.join(", ") || "Not available");
        setText("modalArea", country.area ? `${formatNumber(country.area)} km²` : "Not available");
        setText("modalRegion", getContinent(country) || "Not available");
        setText("modalCurrency", currencies || "Not available");
        setText("modalLanguages", languages || "Not available");
        setText("modalSubregion", country.subregion || "Not available");
        setText("modalBorders", country.borders?.join(", ") || "No land borders");

        const mapLink = document.getElementById("modalMapLink");
        if (mapLink) {
            mapLink.href = country.maps?.googleMaps ||
                `https://www.google.com/maps/search/${encodeURIComponent(name)}`;
        }

        updateModalFavorite();
        countryModal.classList.add("show");
        document.body.style.overflow = "hidden";
    }


    // UPDATE MODAL HEART

    function updateModalFavorite() {
        if (!selectedCountry || !modalFavoriteBtn) return;

        const favorite = isFavorite(selectedCountry);
        modalFavoriteBtn.textContent = favorite ? "♥" : "♡";
        modalFavoriteBtn.classList.toggle("is-favorite", favorite);
        modalFavoriteBtn.setAttribute("aria-pressed", String(favorite));
    }

    modalFavoriteBtn?.addEventListener("click", () => {
        if (selectedCountry) toggleFavorite(selectedCountry);
    });


    // CLOSE MODAL

    function closeCountryModal() {
        countryModal?.classList.remove("show");
        document.body.style.overflow = "";
        selectedCountry = null;
    }

    document.getElementById("closeCountryModal")?.addEventListener("click", closeCountryModal);

    countryModal?.addEventListener("click", event => {
        if (event.target === countryModal) closeCountryModal();
    });


    // LOAD STATES

    async function selectCountry(country) {
        selectedCountry = country;
        selectedState = null;

        const heading = document.getElementById("selectedCountryName");
        if (heading) heading.textContent = country.name.common;

        countriesSection?.classList.add("hidden-section");
        continentsSection?.classList.add("hidden-section");
        statesSection?.classList.remove("hidden-section");
        stateDetailPanel?.classList.add("hidden-section");

        if (stateSearch) stateSearch.value = "";
        if (stateGrid) stateGrid.innerHTML = '<p class="loading-text">Loading states...</p>';

        try {
            const response = await fetch(STATES_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ country: country.name.common })
            });

            if (!response.ok) throw new Error("States API failed");

            const result = await response.json();
            if (!Array.isArray(result.data?.states)) throw new Error("States unavailable");

            renderStates(result.data.states);

        } catch (error) {
            console.error(error);
            if (stateCount) stateCount.textContent = "0 States";
            if (stateGrid) stateGrid.innerHTML =
                '<p class="empty-message">States are not available right now.</p>';
        }

        statesSection?.scrollIntoView({ behavior: "smooth" });
    }


    // RENDER STATES

    function renderStates(states) {
        currentStates = states;

        const search = stateSearch?.value.trim().toLowerCase() || "";
        const filtered = states.filter(state => {
            const name = typeof state === "string" ? state : state.name;
            return (name || "").toLowerCase().includes(search);
        });

        if (stateCount) stateCount.textContent = `${filtered.length} States / Regions`;
        if (!stateGrid) return;

        if (!filtered.length) {
            stateGrid.innerHTML = '<p class="empty-message">No states found.</p>';
            return;
        }

        stateGrid.innerHTML = filtered.map((state, index) => {
            const name = typeof state === "string" ? state : state.name;
            return `
                <button type="button" class="state-card" data-state="${escapeHTML(name)}">
                    <span class="state-number">${String(index + 1).padStart(2, "0")}</span>
                    <strong>${escapeHTML(name)}</strong>
                    <span class="state-arrow">↗</span>
                </button>`;
        }).join("");

        stateGrid.querySelectorAll(".state-card").forEach(card => {
            card.addEventListener("click", () => {
                stateGrid.querySelectorAll(".state-card").forEach(item =>
                    item.classList.remove("selected")
                );
                card.classList.add("selected");
                loadStateCities(card.dataset.state);
            });
        });
    }


    // LOAD CITIES

    async function loadStateCities(stateName) {
        if (!selectedCountry) return;

        selectedState = stateName;
        stateDetailPanel?.classList.remove("hidden-section");

        const setText = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };

        const cityList = document.getElementById("cityList");

        setText("stateDetailName", stateName);
        setText("stateCountryName", selectedCountry.name.common);

        if (cityList) cityList.innerHTML = '<p class="loading-text">Loading cities...</p>';

        try {
            const response = await fetch(CITIES_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    country: selectedCountry.name.common,
                    state: stateName
                })
            });

            if (!response.ok) throw new Error("Cities API failed");

            const result = await response.json();
            if (!Array.isArray(result.data) || !result.data.length)
                throw new Error("Cities unavailable");

            if (cityList) cityList.innerHTML = result.data.map(city =>
                `<span class="city-chip">${escapeHTML(city)}</span>`
            ).join("");

        } catch (error) {
            console.error(error);
            if (cityList) cityList.innerHTML =
                '<p class="empty-message">Cities are not available right now.</p>';
        }

        stateDetailPanel?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }


    // VIEW STATES BUTTON

    document.getElementById("viewStatesBtn")?.addEventListener("click", () => {
        if (!selectedCountry) return;
        const country = selectedCountry;
        closeCountryModal();
        selectCountry(country);
    });


    // BACK BUTTONS

    document.getElementById("backToContinents")?.addEventListener("click", () => {
        countriesSection?.classList.add("hidden-section");
        statesSection?.classList.add("hidden-section");
        continentsSection?.classList.remove("hidden-section");
        selectedContinent = "";
        selectedCountry = null;
    });

    document.getElementById("backToCountries")?.addEventListener("click", () => {
        statesSection?.classList.add("hidden-section");
        countriesSection?.classList.remove("hidden-section");
        stateDetailPanel?.classList.add("hidden-section");
        selectedCountry = null;
    });

    document.getElementById("closeStateDetail")?.addEventListener("click", () => {
        stateDetailPanel?.classList.add("hidden-section");
        stateGrid?.querySelectorAll(".state-card").forEach(card =>
            card.classList.remove("selected")
        );
    });


    // CONTINENT CARDS

    document.querySelectorAll(".explore-continent-card").forEach(card => {
        card.addEventListener("click", () => {
            if (card.dataset.continent) selectContinent(card.dataset.continent);
        });
    });


    // SEARCH

    countrySearch?.addEventListener("input", renderCountries);
    stateSearch?.addEventListener("input", () => renderStates(currentStates));
    sortFilter?.addEventListener("change", renderCountries);


    // GLOBAL SEARCH

    function searchGlobally() {
        const query = mainSearch?.value.trim().toLowerCase();
        if (!query) return showToast("Please enter a country or continent");

        const continent = ["Asia", "Europe", "Africa", "North America",
            "South America", "Oceania"].find(item =>
            item.toLowerCase() === query
        );

        if (continent) return selectContinent(continent);

        const matches = allCountries.filter(country =>
            country.name.common.toLowerCase().includes(query)
        );

        if (!matches.length) return showToast("No country found");

        visibleCountries = matches;
        countriesSection?.classList.remove("hidden-section");
        continentsSection?.classList.add("hidden-section");
        statesSection?.classList.add("hidden-section");

        if (countrySearch) countrySearch.value = "";

        const heading = document.getElementById("selectedContinentName");
        if (heading) heading.textContent = "Search Results";

        renderCountries();
        countriesSection?.scrollIntoView({ behavior: "smooth" });
    }

    document.getElementById("mainSearchBtn")?.addEventListener("click", searchGlobally);

    mainSearch?.addEventListener("keydown", event => {
        if (event.key === "Enter") searchGlobally();
    });


    // REGION FILTER

    regionFilter?.addEventListener("change", () => {
        if (regionFilter.value === "all") {
            countriesSection?.classList.add("hidden-section");
            statesSection?.classList.add("hidden-section");
            continentsSection?.classList.remove("hidden-section");
            visibleCountries = [...allCountries];
        } else {
            selectContinent(regionFilter.value);
        }
    });


    // RESET FILTERS

    document.getElementById("resetFilters")?.addEventListener("click", () => {
        if (mainSearch) mainSearch.value = "";
        if (countrySearch) countrySearch.value = "";
        if (stateSearch) stateSearch.value = "";
        if (regionFilter) regionFilter.value = "all";
        if (sortFilter) sortFilter.value = "name";

        selectedContinent = "";
        selectedCountry = null;
        selectedState = null;

        visibleCountries = [...allCountries];

        countriesSection?.classList.add("hidden-section");
        statesSection?.classList.add("hidden-section");
        stateDetailPanel?.classList.add("hidden-section");
        continentsSection?.classList.remove("hidden-section");

        showToast("Filters have been reset");
    });


    // START EXPLORE

    loadCountries();
}


// =================================================
// END OF PART 2
// =================================================

// =================================================
// PART 3 — FAVORITES PAGE
// =================================================

(function () {

    const grid = document.getElementById("favoritesGrid");
    if (!grid) return;

    const count = document.getElementById("favoriteCount");
    const search = document.getElementById("favoriteSearch");
    const clearBtn = document.getElementById("clearFavorites");
    const empty = document.getElementById("emptyFavorites");
    const noResults = document.getElementById("noSearchResults");

    const modal = document.getElementById("countryModal");
    const closeBtn = document.getElementById("closeCountryModal");
    const modalCover = document.getElementById("modalCover");
    const modalHeart = document.getElementById("modalFavoriteBtn");

    const viewStates = document.getElementById("viewStatesBtn");
    const statesPanel = document.getElementById("favoriteStatesPanel");
    const statesGrid = document.getElementById("favoriteStatesGrid");
    const statesTitle = document.getElementById("favoriteStatesTitle");
    const stateCount = document.getElementById("favoriteStateCount");

    const citiesPanel = document.getElementById("favoriteCitiesPanel");
    const stateName = document.getElementById("favoriteStateName");
    const cityCountry = document.getElementById("favoriteCityCountry");
    const cityList = document.getElementById("favoriteCityList");

    let savedCountries = [];
    let selectedFavorite = null;
    let currentStates = [];

    // STORAGE

    function readSaved() {
        try {
            const data = JSON.parse(localStorage.getItem(FAVORITE_KEY)) || [];
            return Array.isArray(data) ? data : [];
        } catch {
            return [];
        }
    }

    function saveSaved() {
        try {
            localStorage.setItem(FAVORITE_KEY, JSON.stringify(savedCountries));
            return true;
        } catch (error) {
            console.error("Favorites storage error:", error);
            toast("Unable to save favorites");
            return false;
        }
    }

    function codeOf(country) {
        return typeof country === "string"
            ? country
            : country?.cca3 || country?.cca2 || "";
    }

    function flagOf(country) {
        return country?.cca2
            ? `https://flagcdn.com/w640/${country.cca2.toLowerCase()}.png`
            : "";
    }

    function safe(value = "") {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;",
            '"': "&quot;", "'": "&#39;"
        })[char]);
    }

    // TOAST

    function toast(message) {
        const el = document.getElementById("statusMessage") ||
                   document.getElementById("toast");

        if (!el) return showToast(message);

        el.textContent = message;
        el.classList.add("show");
        setTimeout(() => el.classList.remove("show"), 2500);
    }

    // RENDER FAVORITES

    function renderFavorites() {
        const query = search?.value.trim().toLowerCase() || "";
        const filtered = savedCountries.filter(country =>
            country.name.common.toLowerCase().includes(query)
        );

        if (count) count.textContent = savedCountries.length;

        if (empty) empty.style.display = savedCountries.length ? "none" : "block";
        if (noResults) noResults.style.display =
            savedCountries.length && !filtered.length ? "block" : "none";

        if (!filtered.length) {
            grid.innerHTML = "";
            return;
        }

        grid.innerHTML = filtered.map(country => {
            const code = safe(codeOf(country));
            const name = safe(country.name.common);
            const capital = safe(country.capital?.[0] || "Capital unavailable");
            const region = safe(country.region || "Region unavailable");

            return `
                <article class="favorite-card" data-code="${code}">
                    <button type="button" class="favorite-remove-btn"
                        data-remove="${code}" title="Remove from favorites">♥</button>

                    <img class="favorite-flag" src="${flagOf(country)}"
                        alt="${name} flag" loading="lazy">

                    <div class="favorite-card-content">
                        <span class="favorite-region">${region}</span>
                        <h3>${name}</h3>
                        <p>⌖ ${capital}</p>
                        <button type="button" class="favorite-details-btn"
                            data-details="${code}">Explore Country →</button>
                    </div>
                </article>`;
        }).join("");
    }

    // REMOVE FAVORITE

    function removeFavorite(code) {
        const country = savedCountries.find(item => codeOf(item) === code);
        if (!country) return;

        savedCountries = savedCountries.filter(item => codeOf(item) !== code);
        if (!saveSaved()) return;

        renderFavorites();
        toast(`${country.name.common} removed from favorites`);

        if (selectedFavorite && codeOf(selectedFavorite) === code)
            closeModal();
    }

    // CLEAR ALL

    clearBtn?.addEventListener("click", () => {
        if (!savedCountries.length) return toast("Favorites are already empty");
        if (!confirm("Are you sure you want to remove all saved countries?")) return;

        savedCountries = [];
        saveSaved();
        renderFavorites();
        closeModal();
        toast("All favorites cleared");
    });

    // SEARCH

    search?.addEventListener("input", renderFavorites);

    // CARD BUTTONS

    grid.addEventListener("click", event => {
        const remove = event.target.closest("[data-remove]");
        const details = event.target.closest("[data-details]");
        const card = event.target.closest(".favorite-card");

        if (remove) {
            event.stopPropagation();
            return removeFavorite(remove.dataset.remove);
        }

        if (details) {
            event.stopPropagation();
            return openModal(savedCountries.find(item =>
                codeOf(item) === details.dataset.details
            ));
        }

        if (card) {
            openModal(savedCountries.find(item =>
                codeOf(item) === card.dataset.code
            ));
        }
    });

    // COUNTRY DETAILS

    function setText(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    }

    function openModal(country) {
        if (!country || !modal) return;

        selectedFavorite = country;
        currentStates = [];

        if (statesPanel) statesPanel.style.display = "none";
        if (citiesPanel) citiesPanel.style.display = "none";
        if (statesGrid) statesGrid.innerHTML = "";
        if (cityList) cityList.innerHTML = "";

        if (viewStates) viewStates.textContent = "Explore States & Regions ↓";

        if (modalCover) {
            modalCover.innerHTML = "";
            const img = document.createElement("img");
            img.src = flagOf(country);
            img.alt = `${country.name.common} flag`;
            img.className = "country-modal-flag";
            img.onerror = () => img.style.display = "none";
            modalCover.appendChild(img);
        }

        const currencies = Object.values(country.currencies || {})
            .map(item => `${item.name || ""} ${item.symbol || ""}`).join(", ");

        const languages = Object.values(country.languages || {}).join(", ");

        setText("modalCountryName", country.name.common);
        setText("modalOfficialName", country.name.official || "Not available");
        setText("modalCapital", country.capital?.join(", ") || "Not available");
        setText("modalArea", country.area ? `${country.area.toLocaleString()} km²` : "Not available");
        setText("modalRegion", country.region || "Not available");
        setText("modalCurrency", currencies || "Not available");
        setText("modalLanguages", languages || "Not available");
        setText("modalSubregion", country.subregion || "Not available");
        setText("modalBorders", country.borders?.join(", ") || "No land borders");

        const map = document.getElementById("modalMapLink");
        if (map) map.href = country.maps?.googleMaps ||
            `https://www.google.com/maps/search/${encodeURIComponent(country.name.common)}`;

        updateHeart();
        modal.classList.add("show");
        document.body.style.overflow = "hidden";
    }

    // MODAL FAVORITE BUTTON

    function updateHeart() {
        if (!modalHeart || !selectedFavorite) return;

        const exists = savedCountries.some(item =>
            codeOf(item) === codeOf(selectedFavorite)
        );

        modalHeart.textContent = exists ? "♥" : "♡";
        modalHeart.classList.toggle("is-favorite", exists);
    }

    modalHeart?.addEventListener("click", () => {
        if (!selectedFavorite) return;

        const code = codeOf(selectedFavorite);
        const exists = savedCountries.some(item => codeOf(item) === code);

        if (exists) {
            removeFavorite(code);
        } else {
            savedCountries.push(selectedFavorite);
            saveSaved();
            renderFavorites();
            updateHeart();
            toast(`${selectedFavorite.name.common} added to favorites ♥`);
        }
    });

    // CLOSE MODAL

    function closeModal() {
        modal?.classList.remove("show");
        document.body.style.overflow = "";
        selectedFavorite = null;
    }

    closeBtn?.addEventListener("click", closeModal);

    modal?.addEventListener("click", event => {
        if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeModal();
    });

    // LOAD STATES

    viewStates?.addEventListener("click", async () => {
        if (!selectedFavorite) return;

        const visible = statesPanel?.style.display === "block";

        if (visible) {
            statesPanel.style.display = "none";
            viewStates.textContent = "Explore States & Regions ↓";
            return;
        }

        if (!statesPanel || !statesGrid) return;

        statesPanel.style.display = "block";
        viewStates.textContent = "Hide States & Regions ↑";

        if (statesTitle)
            statesTitle.textContent = `${selectedFavorite.name.common} - States & Regions`;

        if (currentStates.length) return;

        statesGrid.innerHTML = '<p class="loading-text">Loading states...</p>';

        try {
            const response = await fetch(STATES_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ country: selectedFavorite.name.common })
            });

            if (!response.ok) throw new Error("States API failed");

            const result = await response.json();
            if (!Array.isArray(result.data?.states)) throw new Error("States unavailable");

            currentStates = result.data.states;
            if (stateCount) stateCount.textContent = `${currentStates.length} States / Regions`;

            statesGrid.innerHTML = currentStates.map((state, index) => {
                const name = typeof state === "string" ? state : state.name;
                return `<button type="button" class="favorite-state-card"
                    data-state="${safe(name)}">
                    <span class="state-number">${index + 1}</span>
                    <strong>${safe(name)}</strong><span class="state-arrow">↗</span>
                </button>`;
            }).join("");

        } catch (error) {
            console.error(error);
            statesGrid.innerHTML = '<p class="empty-message">States are not available right now.</p>';
        }
    });

    // LOAD CITIES

    statesGrid?.addEventListener("click", async event => {
        const button = event.target.closest("[data-state]");
        if (!button || !selectedFavorite) return;

        const state = button.dataset.state;

        statesGrid.querySelectorAll(".favorite-state-card")
            .forEach(card => card.classList.remove("selected"));
        button.classList.add("selected");

        if (citiesPanel) citiesPanel.style.display = "block";
        setText("favoriteStateName", `Cities in ${state}`);
        setText("favoriteCityCountry", selectedFavorite.name.common);

        if (cityList) cityList.innerHTML = '<p class="loading-text">Loading cities...</p>';

        try {
            const response = await fetch(CITIES_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    country: selectedFavorite.name.common,
                    state
                })
            });

            if (!response.ok) throw new Error("Cities API failed");

            const result = await response.json();
            if (!Array.isArray(result.data) || !result.data.length)
                throw new Error("Cities unavailable");

            if (cityList) cityList.innerHTML = result.data.map(city =>
                `<span class="city-chip">${safe(city)}</span>`
            ).join("");

        } catch (error) {
            console.error(error);
            if (cityList) cityList.innerHTML =
                '<p class="empty-message">City information is not available.</p>';
        }
    });

    // RECOVER OLD SAVED COUNTRY CODES

    async function initializeFavorites() {
        const oldData = readSaved();

        if (!oldData.length) {
            savedCountries = [];
            return renderFavorites();
        }

        try {
            const response = await fetch(COUNTRY_API);
            if (!response.ok) throw new Error("Country API failed");

            const countries = await response.json();

            savedCountries = oldData.map(item => {
                const code = codeOf(item);

                return countries.find(country =>
                    country.cca3 === code || country.cca2 === code
                ) || (typeof item === "object" && item.name?.common ? item : null);
            }).filter(Boolean);

            // REMOVE DUPLICATES

            savedCountries = savedCountries.filter((country, index, array) =>
                array.findIndex(item => codeOf(item) === codeOf(country)) === index
            );

            saveSaved();

        } catch (error) {
            console.error("Favorites recovery error:", error);

            savedCountries = oldData.filter(item =>
                typeof item === "object" && item.name?.common
            );
        }

        renderFavorites();
    }

    initializeFavorites();

})();

// =================================================
// END OF PART 3
// =================================================

(function () {

    const form = document.getElementById("loginForm");
    if (!form) return;

    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");
    const numberInput = document.getElementById("number");
    const passwordInput = document.getElementById("password");

    const showPassword = document.getElementById("showPassword");
    const submitBtn = document.getElementById("submitBtn");
    const toastElement = document.getElementById("toast");

    // TOAST

    function loginToast(message, type = "success") {
        if (!toastElement) return;

        toastElement.textContent = message;
        toastElement.className = `toast show ${type === "error" ? "error" : ""}`;

        clearTimeout(window.loginToastTimer);

        window.loginToastTimer = setTimeout(() => {
            toastElement.className = "toast";
        }, 3000);
    }

    // SHOW / HIDE PASSWORD

    showPassword?.addEventListener("click", () => {
        const visible = passwordInput.type === "password";

        passwordInput.type = visible ? "text" : "password";
        showPassword.textContent = visible ? "Hide" : "Show";
    });

    // FORM VALIDATION

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = nameInput.value.trim();
        const email = emailInput.value.trim().toLowerCase();
        const number = numberInput.value.trim();
        const password = passwordInput.value;

        if (!name || !email || !number || !password)
            return loginToast("Please fill all fields!", "error");

        if (name.length < 3)
            return loginToast("Name must contain at least 3 characters!", "error");

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            return loginToast("Enter a valid email address!", "error");

        if (!/^[0-9]{10}$/.test(number))
            return loginToast("Enter a valid 10 digit number!", "error");

        if (password.length < 6)
            return loginToast("Password must be at least 6 characters!", "error");

        // GET EXISTING USERS

        try {
            const users = JSON.parse(localStorage.getItem("users") || "[]");

            if (!Array.isArray(users))
                throw new Error("Invalid user data");

            if (users.some(user => user.email?.toLowerCase() === email))
                return loginToast("Email already registered!", "error");

            // SAVE NEW USER

            users.push({
                id: Date.now(),
                name,
                email,
                number,
                password
            });

            localStorage.setItem("users", JSON.stringify(users));

            loginToast("Account created successfully! ✨");

            form.reset();
            passwordInput.type = "password";

            if (showPassword) showPassword.textContent = "Show";

        } catch (error) {
            console.error("Login Error:", error);
            loginToast("Something went wrong. Please try again!", "error");
        }
    });
    })();
});