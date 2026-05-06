const API = 'https://api.freeapi.app/api/v1/public/quotes';
const LIMIT = 9;

const state = {
  page: 1,
  totalPages: 1,
  totalItems: 0,
  quotes: [],
  search: '',
  tagFilter: '',
  randomPool: [],
  randomIdx: 0,
};

// ── DOM refs ───────────────────────────────────────────────────────────────
const grid         = document.getElementById('grid');
const pagination   = document.getElementById('pagination');
const metaText     = document.getElementById('meta-text');
const searchInput  = document.getElementById('search');
const emptyState   = document.getElementById('empty');
const modal        = document.getElementById('modal');
const modalContent = document.getElementById('modal-content');
const modalAuthor  = document.getElementById('modal-author');
const modalTags    = document.getElementById('modal-tags');
const tagFilterBar = document.getElementById('tag-filter-bar');
const activeTagEl  = document.getElementById('active-tag');
const toast        = document.getElementById('toast');

// ── Fetch ──────────────────────────────────────────────────────────────────
async function fetchQuotes(page = 1) {
  showSkeletons();
  try {
    const res  = await fetch(`${API}?page=${page}&limit=${LIMIT}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    const d = json.data;
    state.page       = d.page;
    state.totalPages = d.totalPages;
    state.totalItems = d.totalItems;
    state.quotes     = d.data;
    renderGrid();
    renderPagination();
    metaText.textContent = `${state.totalItems} quotes · page ${state.page} of ${state.totalPages}`;
  } catch (e) {
    grid.innerHTML = `
      <div class="col-span-3 text-center py-20 text-red-500">
        <p class="text-lg font-medium">Failed to load quotes</p>
        <p class="text-sm mt-1">${e.message}</p>
        <button onclick="fetchQuotes(1)" class="btn btn-primary mt-4">Retry</button>
      </div>`;
  }
}

// Prefetch a pool of quotes for the "Surprise Me" feature (pages 1–3 = 27 quotes)
async function prefetchPool() {
  try {
    const pages = await Promise.all(
      [1, 2, 3].map(p => fetch(`${API}?page=${p}&limit=9`).then(r => r.json()))
    );
    state.randomPool = pages.flatMap(j => j.data?.data ?? []);
    shuffle(state.randomPool);
  } catch (_) {}
}

// ── Render grid ────────────────────────────────────────────────────────────
function renderGrid() {
  let quotes = state.quotes;

  if (state.search) {
    const q = state.search.toLowerCase();
    quotes = quotes.filter(qt =>
      qt.content.toLowerCase().includes(q) ||
      qt.author.toLowerCase().includes(q)
    );
  }

  if (state.tagFilter) {
    quotes = quotes.filter(qt => qt.tags.includes(state.tagFilter));
  }

  if (quotes.length === 0) {
    grid.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  grid.innerHTML = quotes.map((q, i) => `
    <article class="card fade-in" style="animation-delay:${i * 40}ms">
      <div class="flex-1 pt-4">
        <p class="quote-font text-gray-800 text-lg italic leading-relaxed relative z-10">${escHtml(q.content)}</p>
      </div>
      <div class="flex items-center justify-between mt-2">
        <p class="text-sm font-semibold text-gray-600">— ${escHtml(q.author)}</p>
        <button
          class="copy-btn btn btn-ghost text-xs py-1 px-3"
          onclick="copyQuote(event, ${JSON.stringify(escHtml(q.content)).replace(/'/g, '&#39;')}, ${JSON.stringify(escHtml(q.author)).replace(/'/g, '&#39;')})"
          title="Copy quote"
        >Copy</button>
      </div>
      ${q.tags.length ? `
      <div class="flex flex-wrap gap-1">
        ${q.tags.slice(0, 4).map(t => `
          <span class="tag cursor-pointer hover:bg-violet-200 transition-colors" onclick="filterByTag('${escHtml(t)}')">${escHtml(t)}</span>
        `).join('')}
      </div>` : ''}
    </article>
  `).join('');
}

// ── Pagination ─────────────────────────────────────────────────────────────
function renderPagination() {
  const { page, totalPages } = state;
  if (totalPages <= 1) { pagination.innerHTML = ''; return; }

  const pages = getPageNumbers(page, totalPages);
  const prev  = page > 1;
  const next  = page < totalPages;

  pagination.innerHTML = `
    <button class="page-btn" onclick="goPage(${page - 1})" ${prev ? '' : 'disabled'}>‹</button>
    ${pages.map(p => p === '…'
      ? `<span class="text-gray-400 px-1">…</span>`
      : `<button class="page-btn ${p === page ? 'active' : ''}" onclick="goPage(${p})">${p}</button>`
    ).join('')}
    <button class="page-btn" onclick="goPage(${page + 1})" ${next ? '' : 'disabled'}>›</button>
  `;
}

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, '…', total];
  if (current >= total - 3) return [1, '…', total - 4, total - 3, total - 2, total - 1, total];
  return [1, '…', current - 1, current, current + 1, '…', total];
}

function goPage(p) {
  if (p < 1 || p > state.totalPages) return;
  state.page = p;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  fetchQuotes(p);
}

// ── Skeleton loader ────────────────────────────────────────────────────────
function showSkeletons() {
  grid.innerHTML = Array.from({ length: LIMIT }).map(() => `
    <div class="card">
      <div class="pt-6 flex flex-col gap-3">
        <div class="skeleton h-4 w-full"></div>
        <div class="skeleton h-4 w-5/6"></div>
        <div class="skeleton h-4 w-4/6"></div>
      </div>
      <div class="skeleton h-3 w-1/3 mt-2"></div>
      <div class="flex gap-1">
        <div class="skeleton h-5 w-16 rounded-full"></div>
        <div class="skeleton h-5 w-20 rounded-full"></div>
      </div>
    </div>
  `).join('');
  emptyState.classList.add('hidden');
}

// ── Tag filter ─────────────────────────────────────────────────────────────
function filterByTag(tag) {
  state.tagFilter = tag;
  activeTagEl.textContent = tag;
  tagFilterBar.classList.remove('hidden');
  tagFilterBar.classList.add('flex');
  renderGrid();
}

document.getElementById('clear-tag').addEventListener('click', () => {
  state.tagFilter = '';
  tagFilterBar.classList.add('hidden');
  tagFilterBar.classList.remove('flex');
  renderGrid();
});

// ── Search ─────────────────────────────────────────────────────────────────
let searchTimer;
searchInput.addEventListener('input', e => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = e.target.value.trim();
    renderGrid();
  }, 250);
});

// ── Copy ───────────────────────────────────────────────────────────────────
function copyQuote(e, content, author) {
  e.stopPropagation();
  navigator.clipboard.writeText(`"${content}" — ${author}`).then(() => showToast('Copied!'));
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2000);
}

// ── Random modal ───────────────────────────────────────────────────────────
function openModal(q) {
  modalContent.textContent = `"${q.content}"`;
  modalAuthor.textContent  = `— ${q.author}`;
  modalTags.innerHTML = q.tags.map(t => `<span class="tag">${escHtml(t)}</span>`).join(' ');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.body.style.overflow = '';
}

document.getElementById('random-btn').addEventListener('click', () => {
  if (!state.randomPool.length) return;
  openModal(state.randomPool[state.randomIdx % state.randomPool.length]);
});

document.getElementById('modal-next').addEventListener('click', () => {
  state.randomIdx = (state.randomIdx + 1) % state.randomPool.length;
  const q = state.randomPool[state.randomIdx];
  modalContent.textContent = `"${q.content}"`;
  modalAuthor.textContent  = `— ${q.author}`;
  modalTags.innerHTML = q.tags.map(t => `<span class="tag">${escHtml(t)}</span>`).join(' ');
});

document.getElementById('modal-copy').addEventListener('click', () => {
  const q = state.randomPool[state.randomIdx % state.randomPool.length];
  navigator.clipboard.writeText(`"${q.content}" — ${q.author}`).then(() => showToast('Copied!'));
});

document.getElementById('close-modal').addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ── Utils ──────────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

// ── Init ───────────────────────────────────────────────────────────────────
fetchQuotes(1);
prefetchPool();
