// Kore plugin: kore-sources. Catalogo de repositorios, skills e MCPs do Eng_source.
(() => {
  const ID = "kore-sources";
  const Kore = window.Kore;
  if (!Kore || !Kore.apiBase || window.__koreSourcesMounted) return;
  window.__koreSourcesMounted = true;
  const BASE = Kore.apiBase;

  const state = { q: "", kind: "all", cat: "", limit: 60, items: null, loading: null };
  let modal = null;
  let listEl = null;
  let countEl = null;
  let moreBtn = null;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ensureDock() {
    let dock = document.getElementById("korePluginsDock");
    if (!dock) {
      dock = document.createElement("div");
      dock.id = "korePluginsDock";
      dock.className = "kpp-dock";
      document.body.appendChild(dock);
    }
    return dock;
  }

  function assetUrl(path) {
    return BASE + "/api/plugins/asset?id=" + encodeURIComponent(ID) + "&path=" + encodeURIComponent(path);
  }

  function loadItems() {
    if (state.items) return Promise.resolve(state.items);
    if (!state.loading) {
      state.loading = fetch(assetUrl("data/sources.json"))
        .then((res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then((list) => {
          state.items = Array.isArray(list) ? list.filter((item) => item && item.name) : [];
          return state.items;
        })
        .finally(() => { state.loading = null; });
    }
    return state.loading;
  }

  function categories() {
    const seen = new Map();
    for (const item of state.items || []) {
      const cat = String(item.category || "").trim() || "Sem categoria";
      seen.set(cat, (seen.get(cat) || 0) + 1);
    }
    return [...seen.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    const cat = state.cat;
    return (state.items || []).filter((item) => {
      if (state.kind !== "all" && item.kind !== state.kind) return false;
      if (cat && (String(item.category || "").trim() || "Sem categoria") !== cat) return false;
      if (!q) return true;
      return [item.name, item.repo, item.category, item.description, item.id].join(" ").toLowerCase().includes(q);
    });
  }

  function open() {
    if (modal) { modal.style.display = "grid"; return; }
    modal = document.createElement("div");
    modal.className = "kpp-backdrop ksrc-backdrop";
    modal.innerHTML = [
      '<section class="kpp-panel ksrc-panel" role="dialog" aria-modal="true" aria-label="Kore Sources Vault">',
      '  <header class="kpp-head">',
      '    <div>',
      '      <div class="kpp-title">Sources Vault</div>',
      '      <div class="kpp-sub" data-ksrc="sub">Carregando catalogo…</div>',
      '    </div>',
      '    <button type="button" class="kpp-close" data-ksrc="close" aria-label="Fechar">×</button>',
      '  </header>',
      '  <div class="ksrc-toolbar">',
      '    <input type="search" class="kpp-input" data-ksrc="q" placeholder="Buscar por nome, repo, categoria ou descricao…">',
      '    <select class="kpp-select ksrc-cat" data-ksrc="cat"><option value="">Todas as categorias</option></select>',
      '  </div>',
      '  <div class="ksrc-pills" data-ksrc="pills"></div>',
      '  <div class="kpp-body ksrc-body" data-ksrc="body"></div>',
      '  <footer class="kpp-foot ksrc-foot">',
      '    <span data-ksrc="count"></span>',
      '    <button type="button" class="kpp-btn" data-ksrc="more" style="display:none">Mostrar mais</button>',
      '  </footer>',
      '</section>',
    ].join("");
    document.body.appendChild(modal);
    listEl = modal.querySelector('[data-ksrc="body"]');
    countEl = modal.querySelector('[data-ksrc="count"]');
    moreBtn = modal.querySelector('[data-ksrc="more"]');
    modal.querySelector('[data-ksrc="close"]').addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

    const qInput = modal.querySelector('[data-ksrc="q"]');
    const catSel = modal.querySelector('[data-ksrc="cat"]');
    qInput.addEventListener("input", () => { state.q = qInput.value; state.limit = 60; render(); });
    catSel.addEventListener("change", () => { state.cat = catSel.value; state.limit = 60; render(); });
    moreBtn.addEventListener("click", () => { state.limit += 60; render(); });
    qInput.focus();

    loadItems()
      .then(() => {
        if (!modal) return;
        modal.querySelector('[data-ksrc="sub"]').textContent =
          state.items.length + " fontes · " + state.items.filter((i) => i.kind === "skill").length + " skills · " +
          state.items.filter((i) => i.kind === "repo").length + " repos · " +
          state.items.filter((i) => i.kind === "mcp").length + " MCPs";
        const counts = state.items.reduce((acc, item) => {
          acc[item.kind] = (acc[item.kind] || 0) + 1;
          return acc;
        }, {});
        const pills = [
          ["all", "Tudo", state.items.length],
          ["repo", "Repos", counts.repo || 0],
          ["skill", "Skills", counts.skill || 0],
          ["mcp", "MCPs", counts.mcp || 0],
        ];
        modal.querySelector('[data-ksrc="pills"]').innerHTML = pills
          .map(([kind, label, total]) =>
            '<button type="button" class="ksrc-pill" data-kind="' + kind + '" aria-pressed="' +
            (kind === state.kind ? "true" : "false") + '">' + label + " (" + total + ")</button>")
          .join("");
        modal.querySelectorAll(".ksrc-pill").forEach((pill) => {
          pill.addEventListener("click", () => {
            state.kind = pill.getAttribute("data-kind") || "all";
            state.limit = 60;
            modal.querySelectorAll(".ksrc-pill").forEach((p) =>
              p.setAttribute("aria-pressed", p === pill ? "true" : "false"));
            render();
          });
        });
        for (const [cat, count] of categories()) {
          const opt = document.createElement("option");
          opt.value = cat;
          opt.textContent = cat + " (" + count + ")";
          catSel.appendChild(opt);
        }
        render();
      })
      .catch((err) => {
        if (!listEl) return;
        listEl.innerHTML = '<div class="ksrc-empty">Falha ao ler o catalogo: ' + esc(err && err.message) +
          '<br>O Kore precisa da rota /api/plugins/asset (versao 1.0.16+) e do daemon reiniciado.</div>';
      });
  }

  function close() {
    if (modal) { modal.remove(); modal = null; listEl = null; countEl = null; moreBtn = null; }
  }

  function render() {
    if (!listEl) return;
    const rows = filtered();
    const visible = rows.slice(0, state.limit);
    if (countEl) countEl.textContent = "Exibindo " + visible.length + " de " + rows.length;
    if (moreBtn) moreBtn.style.display = rows.length > visible.length ? "inline-flex" : "none";
    if (!visible.length) {
      listEl.innerHTML = '<div class="ksrc-empty">Nenhuma fonte para este filtro.</div>';
      return;
    }
    listEl.innerHTML = visible
      .map((item) => {
        const repo = String(item.repo || "").trim();
        const gh = repo ? "https://github.com/" + repo : "";
        const clone = repo ? "git clone " + gh + ".git" : "";
        return [
          '<article class="ksrc-card">',
          '  <div class="ksrc-card-top">',
          '    <span class="ksrc-name">' + esc(item.name) + "</span>",
          '    <span class="ksrc-badge ksrc-badge-' + esc(item.kind) + '">' + esc(item.kind) + "</span>",
          "  </div>",
          '  <div class="ksrc-meta"><span class="ksrc-cat">' + esc(item.category || "Sem categoria") + "</span>" +
            (repo ? '<span class="ksrc-repo">' + esc(repo) + "</span>" : "") + "</div>",
          item.description ? '  <p class="ksrc-desc">' + esc(item.description) + "</p>" : "",
          '  <div class="ksrc-actions">',
          gh ? '    <a class="kpp-btn" href="' + esc(gh) + '" target="_blank" rel="noopener noreferrer">GitHub</a>' : "",
          clone ? '    <button type="button" class="kpp-btn ksrc-copy" data-cmd="' + esc(clone) + '">Copiar clone</button>' : "",
          gh ? '    <a class="kpp-btn" href="' + esc(gh + "/archive/refs/heads/main.zip") + '" target="_blank" rel="noopener noreferrer">ZIP</a>' : "",
          "  </div>",
          "</article>",
        ].join("");
      })
      .join("");
    listEl.querySelectorAll(".ksrc-copy").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const cmd = btn.getAttribute("data-cmd") || "";
        try {
          await navigator.clipboard.writeText(cmd);
          const old = btn.textContent;
          btn.textContent = "Copiado";
          setTimeout(() => { btn.textContent = old; }, 1400);
        } catch (e) {
          btn.textContent = "Falhou";
        }
      });
    });
  }

  const dock = ensureDock();
  const button = document.createElement("button");
  button.type = "button";
  button.className = "kpp-dock-btn ksrc-dock-btn";
  button.textContent = "Sources";
  button.title = "Kore Sources Vault — repos, skills e MCPs";
  button.addEventListener("click", open);
  dock.appendChild(button);

  const onKey = (event) => {
    if (event.key === "Escape" && modal) { event.preventDefault(); close(); }
  };
  window.addEventListener("keydown", onKey);

  const cleanup = () => {
    window.removeEventListener("keydown", onKey);
    close();
    button.remove();
    window.__koreSourcesMounted = false;
  };
  if (typeof Kore.registerCleanup === "function") Kore.registerCleanup(cleanup);
})();
