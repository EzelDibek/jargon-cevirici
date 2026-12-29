const FAV_KEY = "fihrist_saved_v1";
const THEME_KEY = "fihrist_theme_v1";

const CATEGORY_REF = {
  "Sözleşme & Hukuk": "TBK / Genel",
  "Resmi İşlemler": "Tebligat / KVKK",
  "İş & Sözleşme": "TBK / İş",
  "Miras": "TMK",
  "Gayrimenkul & Vergi": "TMK / Vergi",
  "Borç & Hukuk": "İİK / HMK",
  "Finans & Sözleşme": "TBK / İİK",
};

const SVG_PATHS = {
  shield: "M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6l7-3z",
  mail: "M4 6h16v12H4V6zm0 1l8 6 8-6",
  stamp: "M7 18h10M9 14h6l-1-4h-4l-1 4zm1-8a2 2 0 1 1 4 0c0 1-1 2-2 2s-2-1-2-2z",
  check: "M5 12l4.5 4.5L19 7",
  scale: "M12 4v16M6 8h12M6 8l-2 6h4l-2-6zm12 0l-2 6h4l-2-6z",
  home: "M4 11l8-6 8 6v9h-5v-6H9v6H4v-9z",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6v-9z",
  transfer: "M5 9h14l-3-3M19 15H5l3 3",
  clock: "M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 8v4l3 2",
};

const state = {
  terms: [],
  search: "",
  category: "all",
  onlySaved: false,
  saved: loadSaved(),
  theme: loadTheme(),
  activeTerm: null,
};

const els = {
  searchInput: document.getElementById("searchInput"),
  categoryNav: document.getElementById("categoryNav"),
  favoritesToggle: document.getElementById("favoritesToggle"),
  favCount: document.getElementById("favCount"),
  resultCount: document.getElementById("resultCount"),
  clearFilters: document.getElementById("clearFilters"),
  entriesList: document.getElementById("entriesList"),
  randomTermBtn: document.getElementById("randomTermBtn"),
  themeToggle: document.getElementById("themeToggle"),
  themeLabel: document.getElementById("themeLabel"),
  detailModal: document.getElementById("detailModal"),
  modalClose: document.getElementById("modalClose"),
  modalMeta: document.getElementById("modalMeta"),
  modalTitle: document.getElementById("modalTitle"),
  modalPlain: document.getElementById("modalPlain"),
  modalDetails: document.getElementById("modalDetails"),
  modalExamples: document.getElementById("modalExamples"),
  modalWarning: document.getElementById("modalWarning"),
  copyLinkBtn: document.getElementById("copyLinkBtn"),
  filterSameCatBtn: document.getElementById("filterSameCatBtn"),
};

function loadSaved() {
  try {
    const raw = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(state.saved));
  } catch {}
}

function loadTheme() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === "dark" || t === "light") return t;
  } catch {}
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  const dark = theme === "dark";
  els.themeToggle.setAttribute("aria-pressed", String(dark));
  els.themeLabel.textContent = dark ? "Açık" : "Koyu";
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

function createIcon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.7");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.classList.add("entry-icon");
  svg.setAttribute("aria-hidden", "true");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", SVG_PATHS[name] || SVG_PATHS.shield);
  svg.appendChild(path);
  return svg;
}

function normalize(v) {
  return String(v || "").toLocaleLowerCase("tr-TR").trim();
}

function getFiltered() {
  const q = normalize(state.search);
  return state.terms.filter((item) => {
    if (state.category !== "all" && item.category !== state.category) return false;
    if (state.onlySaved && !state.saved.includes(item.id)) return false;
    if (!q) return true;
    const text = normalize(
      [item.term, item.category, item.plain, item.example, item.details, ...(item.examples || []), item.warning].join(" ")
    );
    return text.includes(q);
  });
}

function renderCategories() {
  const counts = new Map();
  for (const t of state.terms) {
    counts.set(t.category, (counts.get(t.category) || 0) + 1);
  }

  const cats = [...counts.keys()].sort((a, b) => a.localeCompare(b, "tr"));
  els.categoryNav.innerHTML = "";

  const makeBtn = (value, label, count) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `cat-item ${state.category === value ? "is-active" : ""}`;
    btn.innerHTML = `<span>${label}</span><span class="tabular-nums">${count}</span>`;
    btn.addEventListener("click", () => {
      state.category = value;
      render();
    });
    return btn;
  };

  els.categoryNav.appendChild(makeBtn("all", "Tümü", state.terms.length));
  for (const cat of cats) {
    els.categoryNav.appendChild(makeBtn(cat, cat, counts.get(cat)));
  }
}

function toggleSaved(id) {
  const i = state.saved.indexOf(id);
  if (i === -1) state.saved.push(id);
  else state.saved.splice(i, 1);
  saveFavorites();
  render();
}

function openDrawer(item, updateHash = true) {
  state.activeTerm = item;
  const ref = CATEGORY_REF[item.category] || "Genel";
  els.modalMeta.textContent = `${item.category} · ${ref}`;
  els.modalTitle.textContent = item.term;
  els.modalPlain.textContent = item.plain;
  els.modalDetails.textContent = item.details || item.example || "";

  els.modalExamples.innerHTML = "";
  const list = Array.isArray(item.examples) && item.examples.length ? item.examples : [item.example];
  for (const ex of list.filter(Boolean)) {
    const li = document.createElement("li");
    li.textContent = ex;
    els.modalExamples.appendChild(li);
  }

  if (item.warning) {
    els.modalWarning.hidden = false;
    els.modalWarning.textContent = item.warning;
  } else {
    els.modalWarning.hidden = true;
  }

  els.copyLinkBtn.textContent = "Bağlantıyı kopyala";
  els.detailModal.hidden = false;
  if (updateHash && item.id) {
    history.replaceState(null, "", `#${encodeURIComponent(item.id)}`);
  }
  els.modalClose.focus();
}

function closeDrawer() {
  state.activeTerm = null;
  els.detailModal.hidden = true;
  if (location.hash) {
    history.replaceState(null, "", location.pathname + location.search);
  }
}

function render() {
  renderCategories();
  els.favCount.textContent = String(state.saved.length);
  els.favoritesToggle.setAttribute("aria-pressed", String(state.onlySaved));

  const list = getFiltered();
  const parts = [];
  if (state.category !== "all") parts.push(state.category);
  if (state.onlySaved) parts.push("kaydedilenler");
  if (state.search.trim()) parts.push(`"${state.search.trim()}"`);

  els.resultCount.textContent = parts.length
    ? `${list.length} kayıt · ${parts.join(" · ")}`
    : `${list.length} kayıt`;

  els.entriesList.innerHTML = "";
  if (!list.length) {
    els.entriesList.innerHTML = '<div class="entry"><span class="entry-index">—</span><div>Kayıt bulunamadı.</div></div>';
    return;
  }

  list.forEach((item, idx) => {
    const isSaved = state.saved.includes(item.id);
    const row = document.createElement("article");
    row.className = "entry";
    row.tabIndex = 0;
    row.addEventListener("click", () => openDrawer(item));
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openDrawer(item);
      }
    });

    const num = document.createElement("span");
    num.className = "entry-index";
    num.textContent = String(idx + 1).padStart(2, "0");

    const body = document.createElement("div");
    const head = document.createElement("div");
    head.className = "entry-head";
    const h2 = document.createElement("h2");
    h2.textContent = item.term;
    const cat = document.createElement("span");
    cat.className = "entry-cat";
    cat.textContent = item.category;
    head.append(createIcon(item.icon), h2, cat);

    const plain = document.createElement("p");
    plain.className = "entry-plain";
    plain.textContent = item.plain;

    const ex = document.createElement("p");
    ex.className = "entry-example";
    ex.textContent = item.example;
    body.append(head, plain, ex);

    const side = document.createElement("div");
    side.className = "entry-side";
    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = `save-btn ${isSaved ? "is-saved" : ""}`;
    saveBtn.textContent = isSaved ? "Kaydedildi" : "Kaydet";
    saveBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleSaved(item.id);
    });

    const meta = document.createElement("span");
    meta.className = "entry-meta tabular-nums";
    const exCount = Array.isArray(item.examples) ? item.examples.length : 1;
    meta.textContent = `${exCount} örnek`;

    side.append(saveBtn, meta);
    row.append(num, body, side);
    els.entriesList.appendChild(row);
  });
}

function bindEvents() {
  els.themeToggle.addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));
  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    render();
  });
  els.favoritesToggle.addEventListener("click", () => {
    state.onlySaved = !state.onlySaved;
    render();
  });
  els.clearFilters.addEventListener("click", () => {
    state.search = "";
    state.category = "all";
    state.onlySaved = false;
    els.searchInput.value = "";
    render();
  });
  els.randomTermBtn.addEventListener("click", () => {
    const pool = getFiltered().length ? getFiltered() : state.terms;
    if (!pool.length) return;
    openDrawer(pool[Math.floor(Math.random() * pool.length)]);
  });
  els.copyLinkBtn.addEventListener("click", async () => {
    if (!state.activeTerm) return;
    const url = `${location.origin}${location.pathname}#${encodeURIComponent(state.activeTerm.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      els.copyLinkBtn.textContent = "Kopyalandı";
    } catch {
      els.copyLinkBtn.textContent = "Kopyalanamadı";
    }
  });
  els.filterSameCatBtn.addEventListener("click", () => {
    if (!state.activeTerm) return;
    state.category = state.activeTerm.category;
    closeDrawer();
    render();
  });
  els.modalClose.addEventListener("click", closeDrawer);
  els.detailModal.addEventListener("click", (e) => {
    if (e.target === els.detailModal) closeDrawer();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.detailModal.hidden) return closeDrawer();
    const tag = document.activeElement?.tagName;
    if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
      e.preventDefault();
      els.searchInput.focus();
    }
  });
  window.addEventListener("hashchange", () => {
    const id = decodeURIComponent(location.hash.replace(/^#/, ""));
    const found = state.terms.find((t) => t.id === id);
    if (found) openDrawer(found, false);
  });
}

async function init() {
  applyTheme(state.theme);
  bindEvents();
  try {
    const res = await fetch("./data.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.terms = Array.isArray(data) ? data : [];
    render();
    const h = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (h) {
      const found = state.terms.find((t) => t.id === h);
      if (found) openDrawer(found, false);
    }
  } catch (err) {
    els.resultCount.textContent = "Veri yüklenemedi";
    els.entriesList.innerHTML = '<div class="entry"><span class="entry-index">!</span><div>data.json okunamadı. Live Server ile aç.</div></div>';
    console.error(err);
  }
}
document.body.classList.add("is-entering");

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    document.body.classList.remove("is-entering");
    document.body.classList.add("is-ready");
  });
});
init();