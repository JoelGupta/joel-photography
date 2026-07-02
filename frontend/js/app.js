const CATEGORY_COLORS = {
  landscape: '#D4A574',
  street: '#C1352B',
  portrait: '#8C8680',
};

// Extra colors handed out (in order) to any category not listed above,
// so a new category in photos.json still gets a distinct, stable color
// without needing a code change.
const FALLBACK_COLORS = ['#7A9E9F', '#B08968', '#5C6F68', '#9A8C98'];

let fallbackAssignedCount = 0;
function colorFor(category) {
  if (!CATEGORY_COLORS[category]) {
    CATEGORY_COLORS[category] = FALLBACK_COLORS[fallbackAssignedCount % FALLBACK_COLORS.length];
    fallbackAssignedCount++;
  }
  return CATEGORY_COLORS[category];
}

let allPhotos = [];
let activeCategory = 'all';
let map, markersLayer;
let categoryChart, isoChart;

async function fetchPhotos() {
  const res = await fetch('/api/photos');
  if (!res.ok) throw new Error('Failed to load photos');
  return res.json();
}

async function fetchCategories() {
  const res = await fetch('/api/categories');
  if (!res.ok) throw new Error('Failed to load categories');
  return res.json();
}

function renderGallery(photos) {
  const grid = document.getElementById('photo-grid');
  const template = document.getElementById('exif-template');
  grid.innerHTML = '';

  photos.forEach((photo, i) => {
    const card = document.createElement('div');
    card.className = 'photo-card';
    card.dataset.category = photo.category;
    card.style.animationDelay = `${i * 0.05}s`;

    const img = document.createElement('img');
    img.src = photo.thumb;
    img.alt = photo.title;
    img.loading = 'lazy';
    card.appendChild(img);

    const caption = document.createElement('div');
    caption.className = 'photo-caption';
    caption.innerHTML = `
      <span class="p-title">${photo.title}</span>
      <span class="p-location">${photo.location} — ${photo.date}</span>
    `;
    card.appendChild(caption);

    const ticket = template.content.cloneNode(true);
    ticket.querySelector('[data-field="aperture"]').textContent = photo.aperture;
    ticket.querySelector('[data-field="shutter"]').textContent = photo.shutter;
    ticket.querySelector('[data-field="iso"]').textContent = photo.iso;
    ticket.querySelector('[data-field="focal_length"]').textContent = photo.focal_length;
    ticket.querySelector('[data-field="camera"]').textContent = photo.camera;
    card.appendChild(ticket);

    grid.appendChild(card);
  });
}

function applyFilter(category) {
  activeCategory = category;

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.category === category);
  });

  document.querySelectorAll('.photo-card').forEach(card => {
    const match = category === 'all' || card.dataset.category === category;
    card.classList.toggle('is-filtered-out', !match);
  });

  updateMapMarkers(category);
}

function initMap(photos) {
  map = L.map('map-canvas', { scrollWheelZoom: false }).setView([39.5, -98.35], 3.4);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 18,
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);
  renderMarkers(photos);
}

function renderMarkers(photos) {
  markersLayer.clearLayers();
  photos.forEach(photo => {
    const marker = L.circleMarker([photo.lat, photo.lng], {
      radius: 7,
      color: colorFor(photo.category),
      fillColor: colorFor(photo.category),
      fillOpacity: 0.85,
      weight: 1.5,
    }).bindPopup(`<b>${photo.title}</b><br>${photo.location}<br>${photo.aperture} · ${photo.shutter} · ISO ${photo.iso}`);
    marker.addTo(markersLayer);
  });
}

function updateMapMarkers(category) {
  const filtered = category === 'all'
    ? allPhotos
    : allPhotos.filter(p => p.category === category);
  renderMarkers(filtered);
}

function initCharts(photos) {
  const categoryCounts = {};
  photos.forEach(p => { categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1; });

  const chartFont = { family: 'JetBrains Mono', size: 11 };
  Chart.defaults.color = '#8C8680';
  Chart.defaults.borderColor = '#322D29';

  const catCtx = document.getElementById('category-chart');
  categoryChart = new Chart(catCtx, {
    type: 'bar',
    data: {
      labels: Object.keys(categoryCounts),
      datasets: [{
        data: Object.values(categoryCounts),
        backgroundColor: Object.keys(categoryCounts).map(c => colorFor(c)),
        borderRadius: 4,
        barThickness: 36,
      }],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { font: chartFont }, grid: { display: false } },
        y: { ticks: { font: chartFont, precision: 0 }, grid: { color: '#211E1C' } },
      },
    },
  });

  const isoBuckets = { '100-200': 0, '320-800': 0, '1600+': 0 };
  photos.forEach(p => {
    if (p.iso <= 200) isoBuckets['100-200']++;
    else if (p.iso <= 800) isoBuckets['320-800']++;
    else isoBuckets['1600+']++;
  });

  const isoCtx = document.getElementById('iso-chart');
  isoChart = new Chart(isoCtx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(isoBuckets),
      datasets: [{
        data: Object.values(isoBuckets),
        backgroundColor: ['#D4A574', '#C1352B', '#8C8680'],
        borderColor: '#0F0E0D',
        borderWidth: 2,
      }],
    },
    options: {
      plugins: {
        legend: { position: 'bottom', labels: { font: chartFont, boxWidth: 12, padding: 16 } },
      },
    },
  });
}

function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));
}

function renderFilterBar(categories) {
  const bar = document.getElementById('filter-bar');
  bar.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.className = 'filter-btn is-active';
  allBtn.dataset.category = 'all';
  allBtn.textContent = 'All';
  bar.appendChild(allBtn);

  categories.forEach(category => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn';
    btn.dataset.category = category;
    // "landscape" -> "Landscape"
    btn.textContent = category.charAt(0).toUpperCase() + category.slice(1);
    bar.appendChild(btn);
  });

  // Event delegation: works for buttons that exist now and any added later.
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (btn) applyFilter(btn.dataset.category);
  });
}

async function init() {
  try {
    const [photos, categories] = await Promise.all([fetchPhotos(), fetchCategories()]);
    allPhotos = photos;
    renderGallery(allPhotos);
    renderFilterBar(categories);
    initMap(allPhotos);
    initCharts(allPhotos);
    initScrollReveal();
  } catch (err) {
    console.error(err);
    document.getElementById('photo-grid').innerHTML =
      '<p style="padding:20px;color:#8C8680;font-family:JetBrains Mono">Could not load photos — is the FastAPI server running?</p>';
  }
}

init();
