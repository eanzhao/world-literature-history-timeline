// ========================================
// STATE
// ========================================

let DATA = null;
let currentView = 'timeline';
let searchQuery = '';
let filterRegion = '';
let filterGenre = '';
let allRegions = new Set();
let allGenres = new Set();

// ========================================
// INITIALIZATION
// ========================================

async function init() {
  try {
    const res = await fetch('./data.json');
    DATA = await res.json();
    collectFilters();
    populateFilters();
    renderEraChips();
    renderTimeline();
    initThemeToggle();
    initScrollBehavior();
  } catch (e) {
    console.error('Failed to load data:', e);
  }
}

function collectFilters() {
  DATA.eras.forEach(era => {
    era.authors.forEach(author => {
      allRegions.add(author.nationality_zh);
      author.works.forEach(work => {
        if (work.genre_zh) allGenres.add(work.genre_zh);
      });
    });
  });
}

function populateFilters() {
  const regionSelect = document.getElementById('filter-region');
  const genreSelect = document.getElementById('filter-genre');
  
  [...allRegions].sort().forEach(r => {
    const opt = document.createElement('option');
    opt.value = r;
    opt.textContent = r;
    regionSelect.appendChild(opt);
  });

  [...allGenres].sort().forEach(g => {
    const opt = document.createElement('option');
    opt.value = g;
    opt.textContent = g;
    genreSelect.appendChild(opt);
  });
}

// ========================================
// THEME TOGGLE
// ========================================

function initThemeToggle() {
  const toggle = document.querySelector('[data-theme-toggle]');
  const root = document.documentElement;
  let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  root.setAttribute('data-theme', theme);
  updateToggleIcon(toggle, theme);

  toggle.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', theme);
    updateToggleIcon(toggle, theme);
  });
}

function updateToggleIcon(btn, theme) {
  btn.innerHTML = theme === 'dark'
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  btn.setAttribute('aria-label', theme === 'dark' ? '切换到浅色模式' : '切换到深色模式');
}

// ========================================
// SCROLL BEHAVIOR
// ========================================

function initScrollBehavior() {
  const header = document.getElementById('header');
  const backToTop = document.getElementById('back-to-top');
  let lastScroll = 0;

  window.addEventListener('scroll', () => {
    const current = window.scrollY;
    if (current > 60) {
      header.classList.add('header--scrolled');
    } else {
      header.classList.remove('header--scrolled');
    }

    if (current > 600) {
      backToTop.classList.add('visible');
    } else {
      backToTop.classList.remove('visible');
    }

    // Update active era chip based on scroll
    if (!searchQuery && !filterRegion && !filterGenre) {
      updateActiveEraOnScroll();
    }

    lastScroll = current;
  }, { passive: true });
}

function updateActiveEraOnScroll() {
  const sections = document.querySelectorAll('.era-section');
  let active = null;
  sections.forEach(s => {
    const rect = s.getBoundingClientRect();
    if (rect.top < 300) active = s.dataset.eraId;
  });
  if (active) {
    document.querySelectorAll('.era-chip').forEach(c => {
      c.classList.toggle('active', c.dataset.eraId === active);
    });
  }
}

function scrollToTop(e) {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ========================================
// VIEW SWITCHING
// ========================================

function setView(view) {
  currentView = view;
  document.querySelectorAll('.header__nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  const main = document.getElementById('main-content');
  main.classList.toggle('view-all', view === 'all');
  renderTimeline();
}

// ========================================
// ERA CHIPS
// ========================================

function renderEraChips() {
  const container = document.getElementById('era-chips');
  container.innerHTML = DATA.eras.map(era => `
    <button class="era-chip" data-era-id="${era.id}" onclick="scrollToEra('${era.id}')">
      <span class="era-chip__dot" style="background:${era.color}"></span>
      ${era.name_zh}
    </button>
  `).join('');
}

function scrollToEra(id) {
  // Clear filters and search so the era is visible
  searchQuery = '';
  filterRegion = '';
  filterGenre = '';
  document.getElementById('search-input').value = '';
  document.getElementById('filter-region').value = '';
  document.getElementById('filter-genre').value = '';
  renderTimeline();

  requestAnimationFrame(() => {
    const el = document.querySelector(`.era-section[data-era-id="${id}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

// ========================================
// SEARCH & FILTER
// ========================================

function handleSearch() {
  searchQuery = document.getElementById('search-input').value.trim().toLowerCase();
  renderTimeline();
}

function handleFilter() {
  filterRegion = document.getElementById('filter-region').value;
  filterGenre = document.getElementById('filter-genre').value;
  renderTimeline();
}

function filterAuthors(authors) {
  return authors.filter(author => {
    // Search
    if (searchQuery) {
      const q = searchQuery;
      const match =
        author.name_zh.toLowerCase().includes(q) ||
        author.name_en.toLowerCase().includes(q) ||
        author.nationality_zh.toLowerCase().includes(q) ||
        (author.nationality_en && author.nationality_en.toLowerCase().includes(q)) ||
        author.style_zh.toLowerCase().includes(q) ||
        author.works.some(w =>
          w.title_zh.toLowerCase().includes(q) ||
          w.title_en.toLowerCase().includes(q) ||
          (w.genre_zh && w.genre_zh.toLowerCase().includes(q))
        );
      if (!match) return false;
    }
    // Region filter
    if (filterRegion && author.nationality_zh !== filterRegion) return false;
    // Genre filter
    if (filterGenre && !author.works.some(w => w.genre_zh === filterGenre)) return false;
    return true;
  });
}

// ========================================
// RENDER TIMELINE
// ========================================

function renderTimeline() {
  const timeline = document.getElementById('timeline');
  const emptyState = document.getElementById('empty-state');
  let html = '';
  let totalVisible = 0;

  DATA.eras.forEach(era => {
    const filtered = filterAuthors(era.authors);
    if (filtered.length === 0) return;
    totalVisible += filtered.length;

    html += `
      <section class="era-section fade-in" data-era-id="${era.id}">
        <div class="era-section__header">
          <div class="era-section__marker" style="border-color:${era.color}; box-shadow: 0 0 0 4px ${era.color}22;"></div>
          <div class="era-section__info">
            <h2 class="era-section__name" style="color:${era.color}">${era.name_zh}</h2>
            <p class="era-section__period">${era.period} · ${era.name_en}</p>
          </div>
        </div>
        <p class="era-section__desc">${era.description_zh}</p>
        <div class="era-movements">
          ${era.movements.map(m => `<span class="movement-tag">${m.name_zh}</span>`).join('')}
        </div>
        <div class="authors-grid">
          ${filtered.map(author => renderAuthorCard(author, era.color)).join('')}
        </div>
      </section>
    `;
  });

  timeline.innerHTML = html;

  const hasResults = totalVisible > 0;
  emptyState.style.display = hasResults ? 'none' : 'block';
  timeline.style.display = hasResults ? 'block' : 'none';

  // Update results count
  const count = document.getElementById('results-count');
  if (searchQuery || filterRegion || filterGenre) {
    count.textContent = `找到 ${totalVisible} 位作家`;
  } else {
    count.textContent = '';
  }
}

function renderAuthorCard(author, color) {
  const initial = author.name_zh.charAt(0);
  const lifespan = formatLifespan(author.birth_year, author.death_year);
  const worksHtml = author.works.slice(0, 3).map(w =>
    `<span class="work-pill">${w.title_zh}</span>`
  ).join('');

  return `
    <article class="author-card" onclick="openModal('${encodeURIComponent(JSON.stringify({author, color}).replace(/'/g, "\\'"))}')" tabindex="0"
      onkeydown="if(event.key==='Enter')this.click()">
      <div style="position:absolute;top:0;left:0;right:0;height:3px;background:${color};opacity:0;transition:opacity 0.18s;" class="card-accent"></div>
      <div class="author-card__header">
        <div class="author-card__avatar" style="background:${color}">${initial}</div>
        <div>
          <div class="author-card__name">
            ${author.name_zh}
            <span class="author-card__name-en">${author.name_en}</span>
          </div>
          <div class="author-card__meta">
            <span>${author.nationality_zh}</span>
            <span>·</span>
            <span>${lifespan}</span>
          </div>
        </div>
      </div>
      <p class="author-card__style">${author.style_zh}</p>
      <div class="author-card__works">${worksHtml}</div>
    </article>
  `;
}

// Override card hover accent
document.addEventListener('mouseover', e => {
  const card = e.target.closest('.author-card');
  if (card) {
    const accent = card.querySelector('.card-accent');
    if (accent) accent.style.opacity = '1';
  }
});
document.addEventListener('mouseout', e => {
  const card = e.target.closest('.author-card');
  if (card) {
    const accent = card.querySelector('.card-accent');
    if (accent) accent.style.opacity = '0';
  }
});

// ========================================
// MODAL
// ========================================

function openModal(encoded) {
  const { author, color } = JSON.parse(decodeURIComponent(encoded));
  const overlay = document.getElementById('modal-overlay');
  const headerEl = document.getElementById('modal-header');
  const bodyEl = document.getElementById('modal-body');

  const initial = author.name_zh.charAt(0);
  const lifespan = formatLifespan(author.birth_year, author.death_year);

  headerEl.innerHTML = `
    <div class="modal__avatar" style="background:${color}">${initial}</div>
    <h2 class="modal__name">${author.name_zh} <span class="modal__name-en">${author.name_en}</span></h2>
    <div class="modal__meta">
      <span class="modal__meta-item">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
        ${author.nationality_zh}
      </span>
      <span class="modal__meta-item">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
        ${lifespan}
      </span>
    </div>
  `;

  const styleTagsHtml = author.style_zh.split(/[，,、]/).map(s =>
    `<span class="modal__style-tag">${s.trim()}</span>`
  ).join('');

  const worksHtml = author.works.map(work => {
    const linkHtml = work.gutenberg_url
      ? `<a href="${work.gutenberg_url}" target="_blank" rel="noopener noreferrer" class="work-item__link">
           <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"/></svg>
           在线阅读
         </a>`
      : '';

    return `
      <div class="work-item">
        <div class="work-item__title">
          ${work.title_zh}
          <span class="work-item__title-en">${work.title_en}</span>
        </div>
        <div class="work-item__meta">
          <span>${formatYear(work.year)}</span>
          ${work.genre_zh ? `<span>· ${work.genre_zh}</span>` : ''}
        </div>
        <p class="work-item__desc">${work.description_zh}</p>
        ${linkHtml}
      </div>
    `;
  }).join('');

  bodyEl.innerHTML = `
    <div class="modal__section">
      <h3 class="modal__section-title">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4-4v2"/><circle cx="9" cy="7" r="4"/></svg>
        简介
      </h3>
      <p class="modal__bio">${author.bio_zh}</p>
    </div>
    <div class="modal__section">
      <h3 class="modal__section-title">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>
        风格特征
      </h3>
      <div class="modal__style-tags">${styleTagsHtml}</div>
    </div>
    <div class="modal__section">
      <h3 class="modal__section-title">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"/></svg>
        代表作品（${author.works.length}）
      </h3>
      ${worksHtml}
    </div>
  `;

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(e) {
  if (e.target === e.currentTarget) {
    closeModalDirect();
  }
}

function closeModalDirect() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

// ESC to close
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModalDirect();
});

// ========================================
// UTILITIES
// ========================================

function formatYear(year) {
  if (year < 0) return `前${Math.abs(year)}年`;
  return `${year}年`;
}

function formatLifespan(birth, death) {
  const b = birth < 0 ? `前${Math.abs(birth)}` : birth;
  if (!death) return `${b}年 — 至今`;
  const d = death < 0 ? `前${Math.abs(death)}` : death;
  return `${b} — ${d}`;
}

// ========================================
// LAUNCH
// ========================================

init();
