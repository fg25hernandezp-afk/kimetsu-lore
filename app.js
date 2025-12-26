const $ = (q) => document.querySelector(q);
const $$ = (q) => Array.from(document.querySelectorAll(q));

const state = {
  arcsData: null,
  charactersData: null,
  mangaData: null,
  currentView: "dashboard",
  selected: null,
  search: "",
  filter: "all",
  manga: { chapterIndex: 0, pageIndex: 0 }
};

async function loadJSON(path) {
  const res = await fetch(path, { cache: "no-store" });
  if (!res.ok) throw new Error(`No se pudo cargar ${path}`);
  return res.json();
}

function setActiveView(view) {
  state.currentView = view;
  $$(".view").forEach(v => v.classList.remove("active"));
  $(`#view_${view}`).classList.add("active");

  $$(".navbtn").forEach(b => b.classList.toggle("active", b.dataset.view === view));

  if (view === "dashboard") renderDashboard();
  if (view === "arcs") renderArcs();
  if (view === "characters") renderCharacters();
  if (view === "glossary") renderGlossary();
  if (view === "manga") renderManga();
  if (view === "extras") renderExtras();

  renderResultList();
}

function safeText(s) {
  return (s ?? "").toString().replace(/[<>&"]/g, c => ({
    "<":"&lt;", ">":"&gt;", "&":"&amp;", "\"":"&quot;"
  }[c]));
}

function initNav() {
  $$(".navbtn").forEach(btn => {
    btn.addEventListener("click", () => setActiveView(btn.dataset.view));
  });
}

function initSearch() {
  $("#globalSearch").addEventListener("input", (e) => {
    state.search = e.target.value.trim().toLowerCase();
    renderResultList();
  });
  $("#globalFilter").addEventListener("change", (e) => {
    state.filter = e.target.value;
    renderResultList();
  });
}

function computeKPIs() {
  $("#kpiArcs").textContent = state.arcsData?.arcs?.length ?? "—";
  $("#kpiChars").textContent = state.charactersData?.characters?.length ?? "—";
  $("#kpiFactions").textContent = state.arcsData?.factions?.length ?? "—";
}

function glossaryTerms() {
  return [
    { id:"breathing", term:"Respiraciones", def:"Estilos de combate basados en técnica, ritmo y control corporal; funcionan como sistema de especialización." },
    { id:"hashira", term:"Hashira", def:"La capa élite del Cuerpo de Exterminio; líderes tácticos y principales assets en batallas de alto riesgo." },
    { id:"kizuki", term:"Twelve Kizuki", def:"Estructura jerárquica de demonios de élite (Lunas) con rangos superiores/inferiores." },
    { id:"nichirin", term:"Nichirin", def:"Armas forjadas para eliminar demonios; parte crítica de la cadena de valor del Cuerpo." }
  ];
}

function buildGlossaryIndex() {
  return glossaryTerms().map(t => ({
    type: "glossary",
    id: t.id,
    title: t.term,
    meta: "Término",
    payload: t
  }));
}

function getSearchIndex() {
  const arcs = (state.arcsData?.arcs ?? []).map(a => ({
    type: "arc",
    id: a.id,
    title: a.name,
    meta: `Capítulos: ${a.chapters}`,
    payload: a
  }));

  const chars = (state.charactersData?.characters ?? []).map(c => ({
    type: "character",
    id: c.id,
    title: c.name,
    meta: c.role,
    payload: c
  }));

  const glossary = buildGlossaryIndex();

  let all = [...arcs, ...chars, ...glossary];

  if (state.filter !== "all") {
    all = all.filter(x => {
      if (state.filter === "arcs") return x.type === "arc";
      if (state.filter === "characters") return x.type === "character";
      if (state.filter === "glossary") return x.type === "glossary";
      return true;
    });
  }

  if (state.search) {
    all = all.filter(x => {
      const blob = `${x.title} ${x.meta} ${JSON.stringify(x.payload)}`.toLowerCase();
      return blob.includes(state.search);
    });
  }

  return all.slice(0, 80);
}

function renderResultList() {
  const list = $("#resultList");
  const items = getSearchIndex();

  $("#listTitle").textContent = state.search ? `Resultados: "${state.search}"` : "Explorar";
  $("#listHint").textContent = state.search ? `${items.length} match(es)` : "Selecciona un item para ver detalle.";

  list.innerHTML = items.map(i => `
    <div class="item" data-type="${i.type}" data-id="${i.id}">
      <div class="itemTitle">${safeText(i.title)}</div>
      <div class="itemMeta">${safeText(i.meta)}</div>
    </div>
  `).join("");

  $$(".item").forEach(el => {
    el.addEventListener("click", () => {
      const type = el.dataset.type;
      const id = el.dataset.id;
      openItem(type, id);
    });
  });
}

function openItem(type, id) {
  if (type === "arc") {
    const arc = state.arcsData.arcs.find(a => a.id === id);
    state.selected = { type, id, data: arc };
    setActiveView("arcs");
    renderArcDetail(arc);
  }

  if (type === "character") {
    const ch = state.charactersData.characters.find(c => c.id === id);
    state.selected = { type, id, data: ch };
    setActiveView("characters");
    renderCharacterDetail(ch);
  }

  if (type === "glossary") {
    const g = glossaryTerms().find(t => t.id === id);
    state.selected = { type, id, data: g };
    setActiveView("glossary");
    renderGlossaryDetail(g);
  }
}

function renderDashboard() {
  const el = $("#view_dashboard");
  el.innerHTML = `
    <div class="card">
      <div class="h1">Dashboard de Lore</div>
      <p class="p muted">
        Esto es un hub de referencia: historia por arcos, catálogo de personajes y un lector tipo manga
        que solo carga imágenes que tú aportes.
      </p>
      <div class="chipRow">
        ${(state.arcsData?.factions ?? []).map(f => `<span class="chip">${safeText(f)}</span>`).join("")}
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <div class="h2">Ruta de consumo sugerida</div>
        <p class="p muted">Para entender el universo sin perderte: Arcos → Hashira → Doce Lunas → Batalla Final.</p>
        <ol class="p">
          <li>Historia (Arcos) — visión macro.</li>
          <li>Personajes — relaciones y roles.</li>
          <li>Glosario — respiraciones, rangos, términos.</li>
          <li>Modo Manga — lector para tus páginas autorizadas.</li>
        </ol>
      </div>

      <div class="card">
        <div class="h2">Estrategia anti-caos</div>
        <p class="p muted">El buscador del panel izquierdo funciona como “single source of truth”.</p>
        <ul class="p">
          <li>Busca “Hashira”, “Upper”, “Respiración” para filtrar por tags.</li>
          <li>Click en un resultado para abrir el detalle.</li>
        </ul>
      </div>

      <div class="card">
        <div class="h2">Compliance</div>
        <p class="p muted">
          La web no incluye el manga ni texto literal. El modo manga es un visor local.
        </p>
      </div>
    </div>
  `;
}

function renderArcs() {
  const el = $("#view_arcs");
  const arcs = state.arcsData?.arcs ?? [];

  el.innerHTML = `
    <div class="card">
      <div class="h1">Historia por Arcos</div>
      <p class="p muted">Resumen por arco + rango de capítulos. Selecciona uno en la lista (izquierda) para ver detalle.</p>
    </div>

    ${arcs.map(a => `
      <div class="card" id="arc_${safeText(a.id)}">
        <div class="h2">${safeText(a.name)}</div>
        <p class="p muted">Capítulos: ${safeText(a.chapters)}</p>
        <p class="p">${safeText(a.summary)}</p>
      </div>
    `).join("")}
  `;

  if (state.selected?.type === "arc") renderArcDetail(state.selected.data);
}

function renderArcDetail(arc) {
  const node = document.getElementById(`arc_${arc.id}`);
  if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderCharacters() {
  const el = $("#view_characters");
  const chars = state.charactersData?.characters ?? [];

  el.innerHTML = `
    <div class="card">
      <div class="h1">Personajes</div>
      <p class="p muted">
        Catálogo: rol, tags y espacio para imagen (ideal: assets/characters).
        Selecciona un personaje desde la lista izquierda para abrir detalle.
      </p>
    </div>

    ${chars.map(c => `
      <div class="card" id="char_${safeText(c.id)}">
        <div class="character">
          <div class="avatar">
            ${c.img ? `<img alt="${safeText(c.name)}" src="${safeText(c.img)}" />` : safeText(c.name.split(" ").map(x=>x[0]).slice(0,2).join(""))}
          </div>
          <div>
            <div class="h2" style="margin:0;">${safeText(c.name)}</div>
            <div class="muted">${safeText(c.role)}</div>
            <div class="chipRow">
              ${(c.tags ?? []).map(t => `<span class="chip">${safeText(t)}</span>`).join("")}
            </div>
          </div>
        </div>
      </div>
    `).join("")}
  `;

  if (state.selected?.type === "character") renderCharacterDetail(state.selected.data);
}

function renderCharacterDetail(ch) {
  const node = document.getElementById(`char_${ch.id}`);
  if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderGlossary() {
  const el = $("#view_glossary");
  const terms = glossaryTerms();

  el.innerHTML = `
    <div class="card">
      <div class="h1">Glosario</div>
      <p class="p muted">Definiciones rápidas para no perder el hilo.</p>
    </div>

    ${terms.map(t => `
      <div class="card" id="gl_${safeText(t.id)}">
        <div class="h2">${safeText(t.term)}</div>
        <p class="p">${safeText(t.def)}</p>
      </div>
    `).join("")}
  `;

  if (state.selected?.type === "glossary") renderGlossaryDetail(state.selected.data);
}

function renderGlossaryDetail(g) {
  const node = document.getElementById(`gl_${g.id}`);
  if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderManga() {
  const el = $("#view_manga");
  const chapters = state.mangaData?.chapters ?? [];
  const ch = chapters[state.manga.chapterIndex];
  const page = ch?.pages?.[state.manga.pageIndex];

  el.innerHTML = `
    <div class="card">
      <div class="h1">Modo Manga (Lector)</div>
      <p class="p muted">
        Este lector no trae el manga. Solo muestra imágenes/páginas que tú agregues a <b>assets/manga</b>
        y declares en <b>data/manga_manifest.json</b>.
      </p>

      <div class="mangaBar">
        <button class="btn" id="prevCh">⟵ Capítulo</button>
        <button class="btn" id="prevPg">⟵ Página</button>

        <select id="chapterSelect">
          ${chapters.map((c, idx) => `<option value="${idx}" ${idx===state.manga.chapterIndex ? "selected":""}>${safeText(c.title)}</option>`).join("")}
        </select>

        <div class="muted" id="pageLabel">—</div>

        <button class="btn" id="nextPg">Página ⟶</button>
        <button class="btn" id="nextCh">Capítulo ⟶</button>
      </div>

      <div class="pageBox">
        ${page ? `<img class="pageImg" src="${safeText(page)}" alt="Página" />`
               : `<div class="muted">No hay páginas configuradas. Edita <b>data/manga_manifest.json</b> y agrega imágenes en <b>assets/manga/</b>.</div>`}
      </div>

      <div class="chipRow">
        <span class="chip">Atajos</span>
        <span class="chip">← / → páginas</span>
        <span class="chip">Shift+← / Shift+→ capítulos</span>
      </div>
    </div>
  `;

  const clamp = () => {
    const chapters = state.mangaData?.chapters ?? [];
    state.manga.chapterIndex = Math.max(0, Math.min(state.manga.chapterIndex, chapters.length - 1));
    const ch = chapters[state.manga.chapterIndex];
    const maxPage = (ch?.pages?.length ?? 1) - 1;
    state.manga.pageIndex = Math.max(0, Math.min(state.manga.pageIndex, maxPage));
  };

  const rerender = () => { clamp(); renderManga(); };

  document.getElementById("chapterSelect")?.addEventListener("change", (e) => {
    state.manga.chapterIndex = Number(e.target.value);
    state.manga.pageIndex = 0;
    rerender();
  });

  document.getElementById("prevPg")?.addEventListener("click", () => { state.manga.pageIndex -= 1; rerender(); });
  document.getElementById("nextPg")?.addEventListener("click", () => { state.manga.pageIndex += 1; rerender(); });

  document.getElementById("prevCh")?.addEventListener("click", () => { state.manga.chapterIndex -= 1; state.manga.pageIndex = 0; rerender(); });
  document.getElementById("nextCh")?.addEventListener("click", () => { state.manga.chapterIndex += 1; state.manga.pageIndex = 0; rerender(); });

  // Keyboard shortcuts
  window.onkeydown = (ev) => {
    if (state.currentView !== "manga") return;
    if (ev.key === "ArrowLeft" && ev.shiftKey) { state.manga.chapterIndex -= 1; state.manga.pageIndex = 0; rerender(); }
    else if (ev.key === "ArrowRight" && ev.shiftKey) { state.manga.chapterIndex += 1; state.manga.pageIndex = 0; rerender(); }
    else if (ev.key === "ArrowLeft") { state.manga.pageIndex -= 1; rerender(); }
    else if (ev.key === "ArrowRight") { state.manga.pageIndex += 1; rerender(); }
  };

  // Label
  const total = ch?.pages?.length ?? 0;
  const label = document.getElementById("pageLabel");
  if (label) label.textContent = total ? `Página ${state.manga.pageIndex + 1} / ${total}` : "—";
}

function renderExtras() {
  const el = $("#view_extras");
  el.innerHTML = `
    <div class="card">
      <div class="h1">Extras (Valor agregado)</div>
      <p class="p muted">Ideas para convertirlo en un producto: mapas, quiz, modo spoiler.</p>
    </div>

    <div class="grid">
      <div class="card">
        <div class="h2">Mapa de relaciones (roadmap)</div>
        <p class="p muted">Grafo de personajes con filtros por facción y nivel de spoiler.</p>
        <div class="chipRow">
          <span class="chip">Network Graph</span>
          <span class="chip">Filtros</span>
          <span class="chip">Spoiler toggle</span>
        </div>
      </div>

      <div class="card">
        <div class="h2">Quiz de conocimiento</div>
        <p class="p muted">Gamificación para retención.</p>
        <div class="chipRow">
          <span class="chip">Preguntas por arco</span>
          <span class="chip">Score</span>
          <span class="chip">Rank</span>
        </div>
      </div>

      <div class="card">
        <div class="h2">Modo Spoilers</div>
        <p class="p muted">Bloquea arcos finales para lectura segura.</p>
        <div class="chipRow">
          <span class="chip">Spoiler Safe</span>
          <span class="chip">Bloqueo por arco</span>
        </div>
      </div>
    </div>
  `;
}

async function boot() {
  initNav();
  initSearch();

  state.arcsData = await loadJSON("data/arcs.json");
  state.charactersData = await loadJSON("data/characters.json");
  state.mangaData = await loadJSON("data/manga_manifest.json");

  computeKPIs();
  setActiveView("dashboard");
}

boot().catch(err => {
  console.error(err);
  $("#view_dashboard").innerHTML = `
    <div class="card">
      <div class="h1">Error de carga</div>
      <p class="p muted">${safeText(err.message)}</p>
      <p class="p muted">Tip: si abres el HTML con doble click, fetch() puede fallar. Usa un servidor local.</p>
    </div>
  `;
});
