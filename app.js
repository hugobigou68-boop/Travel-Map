// Couleurs selon le statut
const STATUS_COLORS = {
  lived: "#3b82f6",    // Bleu
  visited: "#22c55e",  // Vert
  wishlist: "#f59e0b", // Orange / Jaune
  none: "#334155"      // Gris par défaut
};

// Sauvegarde locale (fonctionne hors-ligne dans le navigateur)
let userData = JSON.parse(localStorage.getItem("travelMapData") || "{}");
// Structure : { "country:France": { status: "lived", photos: [] }, "city:Paris": { status: "visited", photos: ["data:image..."] } }

function saveData() {
  try {
    localStorage.setItem("travelMapData", JSON.stringify(userData));
  } catch (e) {
    alert("Espace de stockage plein ! Supprime quelques photos ou réduis leur taille.");
  }
}

// Initialisation de la carte
const map = L.map("map", {
  center: [25, 10],
  zoom: 2,
  minZoom: 2,
  maxZoom: 12,
  worldCopyJump: true
});

// Fond de carte sombre minimaliste (sans labels superflus pour laisser nos villes briller)
L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png", {
  attribution: "&copy; OpenStreetMap &copy; CARTO",
  maxZoom: 19
}).addTo(map);

// Chargement des frontières des pays (GeoJSON public léger)
let countriesLayer = null;

function getCountryStyle(feature) {
  const name = feature.properties.name || feature.properties.ADMIN || "Inconnu";
  const entry = userData[`country:${name}`];
  const status = entry ? entry.status : "none";
  return {
    fillColor: STATUS_COLORS[status] || STATUS_COLORS.none,
    weight: 1,
    opacity: 1,
    color: "#64748b",
    fillOpacity: status === "none" ? 0.35 : 0.72
  };
}

fetch("https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json")
  .then((res) => res.json())
  .then((data) => {
    countriesLayer = L.geoJSON(data, {
      style: getCountryStyle,
      onEachFeature: (feature, layer) => {
        const name = feature.properties.name || "Inconnu";
        layer.on("click", () => openModal("country", name));
        layer.on("mouseover", () => {
          layer.setStyle({ weight: 2, color: "#f8fafc" });
        });
        layer.on("mouseout", () => {
          countriesLayer.resetStyle(layer);
        });
      }
    }).addTo(map);
  })
  .catch(() => {
    console.warn("Impossible de charger le GeoJSON des pays (vérifie ta connexion internet).");
  });

// Base de données de villes avec niveau d'importance (minZoom)
// minZoom 2 : très grandes métropoles mondiales
// minZoom 4 : grandes villes / capitales
// minZoom 6 : villes moyennes / régionales
const CITIES = [
  // Niveau 2 (Mégapoles mondiales)
  { name: "Paris", lat: 48.8566, lng: 2.3522, minZoom: 2 },
  { name: "New York", lat: 40.7128, lng: -74.006, minZoom: 2 },
  { name: "Tokyo", lat: 35.6762, lng: 139.6503, minZoom: 2 },
  { name: "Londres", lat: 51.5074, lng: -0.1278, minZoom: 2 },
  { name: "Pékin", lat: 39.9042, lng: 116.4074, minZoom: 2 },
  { name: "Le Caire", lat: 30.0444, lng: 31.2357, minZoom: 2 },
  { name: "São Paulo", lat: -23.5505, lng: -46.6333, minZoom: 2 },
  { name: "Sydney", lat: -33.8688, lng: 151.2093, minZoom: 2 },
  { name: "Mexico", lat: 19.4326, lng: -99.1332, minZoom: 2 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777, minZoom: 2 },

  // Niveau 4 (Grandes villes / capitales)
  { name: "Madrid", lat: 40.4168, lng: -3.7038, minZoom: 4 },
  { name: "Rome", lat: 41.9028, lng: 12.4964, minZoom: 4 },
  { name: "Berlin", lat: 52.52, lng: 13.405, minZoom: 4 },
  { name: "Lisbonne", lat: 38.7223, lng: -9.1393, minZoom: 4 },
  { name: "Amsterdam", lat: 52.3676, lng: 4.9041, minZoom: 4 },
  { name: "Bruxelles", lat: 50.8503, lng: 4.3517, minZoom: 4 },
  { name: "Athènes", lat: 37.9838, lng: 23.7275, minZoom: 4 },
  { name: "Istanbul", lat: 41.0082, lng: 28.9784, minZoom: 4 },
  { name: "Dubaï", lat: 25.2048, lng: 55.2708, minZoom: 4 },
  { name: "Bangkok", lat: 13.7563, lng: 100.5018, minZoom: 4 },
  { name: "Séoul", lat: 37.5665, lng: 126.978, minZoom: 4 },
  { name: "Singapour", lat: 1.3521, lng: 103.8198, minZoom: 4 },
  { name: "Los Angeles", lat: 34.0522, lng: -118.2437, minZoom: 4 },
  { name: "Montréal", lat: 45.5017, lng: -73.5673, minZoom: 4 },
  { name: "Buenos Aires", lat: -34.6037, lng: -58.3816, minZoom: 4 },
  { name: "Rio de Janeiro", lat: -22.9068, lng: -43.1729, minZoom: 4 },
  { name: "Marrakech", lat: 31.6295, lng: -7.9811, minZoom: 4 },
  { name: "Le Cap", lat: -33.9249, lng: 18.4241, minZoom: 4 },

  // Niveau 6 (Villes moyennes - France & Europe)
  { name: "Toulouse", lat: 43.6047, lng: 1.4442, minZoom: 5 },
  { name: "Lyon", lat: 45.764, lng: 4.8357, minZoom: 5 },
  { name: "Marseille", lat: 43.2965, lng: 5.3698, minZoom: 5 },
  { name: "Bordeaux", lat: 44.8378, lng: -0.5792, minZoom: 6 },
  { name: "Nice", lat: 43.7102, lng: 7.262, minZoom: 6 },
  { name: "Nantes", lat: 47.2184, lng: -1.5536, minZoom: 6 },
  { name: "Strasbourg", lat: 48.5734, lng: 7.7521, minZoom: 6 },
  { name: "Lille", lat: 50.6292, lng: 3.0573, minZoom: 6 },
  { name: "Barcelone", lat: 41.3874, lng: 2.1686, minZoom: 5 },
  { name: "Milan", lat: 45.4642, lng: 9.19, minZoom: 5 },
  { name: "Venise", lat: 45.4408, lng: 12.3155, minZoom: 6 },
  { name: "Florence", lat: 43.7696, lng: 11.2558, minZoom: 6 },
  { name: "Porto", lat: 41.1579, lng: -8.6291, minZoom: 6 },
  { name: "Munich", lat: 48.1351, lng: 11.582, minZoom: 5 },
  { name: "Prague", lat: 50.0755, lng: 14.4378, minZoom: 5 },
  { name: "Vienne", lat: 48.2082, lng: 16.3738, minZoom: 5 },
  { name: "Genève", lat: 46.2044, lng: 6.1432, minZoom: 6 }
];

const cityMarkersGroup = L.layerGroup().addTo(map);

function renderCities() {
  const currentZoom = map.getZoom();
  cityMarkersGroup.clearLayers();

  CITIES.forEach((city) => {
    if (currentZoom >= city.minZoom) {
      const entry = userData[`city:${city.name}`];
      const status = entry ? entry.status : "none";
      const dotColor = status === "none" ? "#94a3b8" : STATUS_COLORS[status];

      const icon = L.divIcon({
        className: "",
        html: `<div class="city-marker"><span class="city-dot" style="background:${dotColor}"></span><span>${city.name}</span></div>`,
        iconSize: [100, 20],
        iconAnchor: [5, 10]
      });

      const marker = L.marker([city.lat, city.lng], { icon });
      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        openModal("city", city.name);
      });
      marker.addTo(cityMarkersGroup);
    }
  });
}

map.on("zoomend", renderCities);
renderCities();

// Gestion de la fenêtre modale (Pays ou Ville)
const modal = document.getElementById("info-modal");
const modalType = document.getElementById("modal-type");
const modalTitle = document.getElementById("modal-title");
const closeModalBtn = document.getElementById("close-modal");
const statusBtns = document.querySelectorAll(".status-btn");
const photosSection = document.getElementById("photos-section");
const photoInput = document.getElementById("photo-input");
const photoGallery = document.getElementById("photo-gallery");
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const closeLightbox = document.getElementById("close-lightbox");

let activeKey = null;

function openModal(type, name) {
  activeKey = `${type}:${name}`;
  modalType.textContent = type === "country" ? "Pays" : "Ville";
  modalTitle.textContent = name;
  updateModalUI();
  modal.classList.remove("hidden");
}

function updateModalUI() {
  const entry = userData[activeKey] || { status: "none", photos: [] };
  statusBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.status === entry.status);
  });

  if (entry.status === "visited") {
    photosSection.classList.remove("hidden");
    renderPhotos(entry.photos || []);
  } else {
    photosSection.classList.add("hidden");
  }
}

statusBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!activeKey) return;
    const newStatus = btn.dataset.status;
    if (!userData[activeKey]) {
      userData[activeKey] = { status: "none", photos: [] };
    }
    userData[activeKey].status = newStatus;
    saveData();
    updateModalUI();
    if (countriesLayer) {
      countriesLayer.setStyle(getCountryStyle);
    }
    renderCities();
  });
});

closeModalBtn.addEventListener("click", () => modal.classList.add("hidden"));
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.classList.add("hidden");
});

// Ajout et affichage des photos
function renderPhotos(photos) {
  photoGallery.innerHTML = "";
  photos.forEach((src, index) => {
    const div = document.createElement("div");
    div.className = "photo-item";

    const img = document.createElement("img");
    img.src = src;
    img.alt = "Photo de voyage";
    img.addEventListener("click", () => {
      lightboxImg.src = src;
      lightbox.classList.remove("hidden");
    });

    const del = document.createElement("button");
    del.className = "photo-delete";
    del.textContent = "×";
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      userData[activeKey].photos.splice(index, 1);
      saveData();
      renderPhotos(userData[activeKey].photos);
    });

    div.appendChild(img);
    div.appendChild(del);
    photoGallery.appendChild(div);
  });
}

photoInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files);
  if (!files.length || !activeKey) return;

  if (!userData[activeKey]) {
    userData[activeKey] = { status: "visited", photos: [] };
  }

  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      userData[activeKey].photos.push(ev.target.result);
      saveData();
      renderPhotos(userData[activeKey].photos);
    };
    reader.readAsDataURL(file);
  });

  photoInput.value = "";
});

closeLightbox.addEventListener("click", () => lightbox.classList.add("hidden"));
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) lightbox.classList.add("hidden");
});
