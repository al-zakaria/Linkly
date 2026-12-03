/* Linkly — front-end logic (Razor Pages UI) */
(function () {
  "use strict";

  /* ---------- helpers ---------- */

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const metaApi = document.querySelector('meta[name="linkly-api"]');
  const API = ((metaApi && metaApi.content) || "").replace(/\/+$/, "");

  const escapeHtml = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const nf = new Intl.NumberFormat("ru-RU");
  const formatNum = (n) => nf.format(n ?? 0);

  function timeAgo(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d)) return "";
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "только что";
    if (diff < 3600) return `${Math.floor(diff / 60)} мин назад`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} ч назад`;
    if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} дн назад`;
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
  }

  function daysLeft(iso) {
    if (!iso) return null;
    const d = new Date(iso);
    if (isNaN(d)) return null;
    return Math.ceil((d.getTime() - Date.now()) / 86400000);
  }

  function expiryLabel(iso) {
    const left = daysLeft(iso);
    if (left === null) return null;
    if (left <= 0) return { text: "истёк", cls: "bad" };
    if (left === 1) return { text: "истекает завтра", cls: "warn" };
    return { text: `истекает через ${left} дн`, cls: left <= 1 ? "warn" : "" };
  }

  function absoluteUrl(path) {
    const base = API || window.location.origin;
    return base + path;
  }

  /* ---------- toast ---------- */

  const ICO_OK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  const ICO_ERR =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  function toast(message, type) {
    const stack = $("#toast-stack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast" + (type === "error" ? " is-error" : "");
    el.innerHTML =
      '<span class="toast-ico">' + (type === "error" ? ICO_ERR : ICO_OK) + "</span>" +
      "<span>" + escapeHtml(message) + "</span>";
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add("is-leaving");
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  /* ---------- clipboard ---------- */

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) { /* fall through */ }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0;left:-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    e.preventDefault();
    const sel = btn.getAttribute("data-copy");
    const src = sel ? $(sel) : null;
    const text = btn.getAttribute("data-copy-text") || (src ? src.textContent.trim() : "");
    if (!text) return;
    const ok = await copyText(text);
    toast(ok ? "Скопировано в буфер обмена" : "Не удалось скопировать", ok ? "success" : "error");
  });

  /* ---------- storage ---------- */

  const Store = {
    read(key) {
      try {
        const raw = localStorage.getItem(key);
        const val = raw ? JSON.parse(raw) : [];
        return Array.isArray(val) ? val : [];
      } catch (_) {
        return [];
      }
    },
    write(key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch (_) { /* private mode */ }
    },
    add(key, item, cap) {
      const list = Store.read(key).filter((x) => x.code !== item.code);
      list.unshift(item);
      Store.write(key, list.slice(0, cap || 120));
    },
    remove(key, code) {
      Store.write(
        key,
        Store.read(key).filter((x) => x.code !== code)
      );
    },
    update(key, code, patch) {
      const list = Store.read(key);
      const idx = list.findIndex((x) => x.code === code);
      if (idx >= 0) {
        list[idx] = Object.assign({}, list[idx], patch);
        Store.write(key, list);
      }
    },
  };

  const KEY_LINKS = "linkly.links";
  const KEY_PASTES = "linkly.pastes";

  /* ---------- header: scroll + mobile nav ---------- */

  const header = $(".site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  const burger = $(".burger");
  const nav = $("#main-nav");
  if (burger && nav) {
    burger.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      burger.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) {
        nav.classList.remove("is-open");
        burger.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- generic tabs ---------- */

  function activateTab(scope, name) {
    $$("[data-tabs] .tab", scope).forEach((t) => {
      const on = t.getAttribute("data-tab") === name;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
    });
    $$("[data-panel]", scope).forEach((panel) => {
      panel.classList.toggle("is-active", panel.getAttribute("data-panel") === name);
    });
  }

  $$("[data-tabs]").forEach((root) => {
    const scope = root.closest("[data-tab-scope]") || document;
    $$(".tab", root).forEach((tab) => {
      tab.addEventListener("click", () => {
        activateTab(scope, tab.getAttribute("data-tab"));
      });
    });
  });

  // «Создать паст» в герое — скролл к инструменту + переключение вкладки
  $$("[data-scroll-tab]").forEach((link) => {
    link.addEventListener("click", () => {
      const scope = document.querySelector("[data-tab-scope]");
      if (scope) activateTab(scope, link.getAttribute("data-scroll-tab"));
    });
  });

  /* ---------- loading state ---------- */

  function setLoading(btn, on) {
    if (!btn) return;
    btn.classList.toggle("is-loading", on);
    btn.disabled = on;
  }

  async function readError(res) {
    try {
      const text = await res.text();
      try {
        const parsed = JSON.parse(text);
        if (typeof parsed === "string") return parsed;
      } catch (_) { /* not json */ }
      return text || `Ошибка ${res.status}`;
    } catch (_) {
      return `Ошибка ${res.status}`;
    }
  }

  /* ---------- create: link form ---------- */

  const linkForm = $("#link-form");
  if (linkForm) {
    const input = $("#link-url", linkForm);
    const hint = $("#link-hint", linkForm);
    const btn = $("button[type=submit]", linkForm);
    const result = $("#link-result");
    const resultUrl = $("#link-result-url");
    const resultOpen = $("#link-result-open");

    linkForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const url = input.value.trim();
      hint.classList.remove("is-error");
      input.classList.remove("is-invalid");

      let parsed;
      try {
        parsed = new URL(url);
        if (!/^https?:$/.test(parsed.protocol)) throw new Error("scheme");
      } catch (_) {
        input.classList.add("is-invalid");
        hint.textContent = "Введите корректный URL, например https://example.com";
        hint.classList.add("is-error");
        input.focus();
        return;
      }

      hint.textContent = "";
      setLoading(btn, true);
      try {
        const res = await fetch(`${API}/api/links?url=${encodeURIComponent(url)}`, {
          method: "POST",
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(await readError(res));
        const shortUrl = await res.json();
        const code = String(shortUrl).split("/").filter(Boolean).pop() || "";

        Store.add(KEY_LINKS, {
          code,
          url,
          shortUrl,
          createdAt: new Date().toISOString(),
          clicks: 0,
        });

        resultUrl.textContent = shortUrl;
        resultUrl.href = shortUrl;
        resultOpen.href = shortUrl;
        result.classList.remove("is-hidden");
        result.scrollIntoView({ behavior: "smooth", block: "nearest" });
        toast("Ссылка создана");
      } catch (err) {
        hint.textContent = err.message || "Не удалось создать ссылку";
        hint.classList.add("is-error");
        input.classList.add("is-invalid");
        toast(hint.textContent, "error");
      } finally {
        setLoading(btn, false);
      }
    });

    const again = $("#link-again");
    if (again) {
      again.addEventListener("click", () => {
        result.classList.add("is-hidden");
        linkForm.reset();
        hint.textContent = "";
        input.classList.remove("is-invalid");
        input.focus();
      });
    }
  }

  /* ---------- create: paste form ---------- */

  const pasteForm = $("#paste-form");
  if (pasteForm) {
    const area = $("#paste-content", pasteForm);
    const hint = $("#paste-hint", pasteForm);
    const counter = $("#paste-counter");
    const btn = $("button[type=submit]", pasteForm);
    const result = $("#paste-result");
    const resultUrl = $("#paste-result-url");
    const resultOpen = $("#paste-result-open");

    const updateCounter = () => {
      if (counter) counter.textContent = `${formatNum(area.value.length)} симв.`;
    };
    area.addEventListener("input", updateCounter);
    updateCounter();

    pasteForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const content = area.value;
      const typeInput = pasteForm.querySelector("[name=contentType]:checked");
      const contentType = typeInput ? typeInput.value : "Text";

      hint.classList.remove("is-error");
      area.classList.remove("is-invalid");

      if (!content.trim()) {
        area.classList.add("is-invalid");
        hint.textContent = "Вставьте текст — паст не может быть пустым";
        hint.classList.add("is-error");
        area.focus();
        return;
      }

      hint.textContent = "";
      setLoading(btn, true);
      try {
        const res = await fetch(`${API}/api/pastes`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ content, contentType }),
        });
        if (!res.ok) throw new Error(await readError(res));
        const shortUrl = await res.json();
        const code = String(shortUrl).split("/").filter(Boolean).pop() || "";
        const viewerUrl = absoluteUrl(`/p/${code}`);

        const lines = content.split("\n").length;
        Store.add(KEY_PASTES, {
          code,
          shareUrl: viewerUrl,
          contentType,
          preview: content.slice(0, 160),
          createdAt: new Date().toISOString(),
          chars: content.length,
          lines,
          views: 0,
        });

        resultUrl.textContent = viewerUrl;
        resultUrl.href = viewerUrl;
        resultOpen.href = viewerUrl;
        result.classList.remove("is-hidden");
        result.scrollIntoView({ behavior: "smooth", block: "nearest" });
        toast("Паст создан");
      } catch (err) {
        hint.textContent = err.message || "Не удалось создать паст";
        hint.classList.add("is-error");
        area.classList.add("is-invalid");
        toast(hint.textContent, "error");
      } finally {
        setLoading(btn, false);
      }
    });

    const again = $("#paste-again");
    if (again) {
      again.addEventListener("click", () => {
        result.classList.add("is-hidden");
        pasteForm.reset();
        hint.textContent = "";
        area.classList.remove("is-invalid");
        updateCounter();
        area.focus();
      });
    }
  }

  /* ---------- dashboard ---------- */

  const dashboard = $("[data-dashboard]");
  if (dashboard) {
    const listEl = $("#dash-list", dashboard);
    const emptyEl = $("#dash-empty", dashboard);
    const countLinks = $('[data-count="links"]');
    const countPastes = $('[data-count="pastes"]');

    const ICO_LINK =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 7h3a5 5 0 0 1 0 10h-3m-6 0H6a5 5 0 0 1 0-10h3"/><path d="M8 12h8"/></svg>';
    const ICO_PASTE =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>';

    let tab = "links";

    const activeKey = () => (tab === "links" ? KEY_LINKS : KEY_PASTES);

    function updateCounts() {
      if (countLinks) countLinks.textContent = String(Store.read(KEY_LINKS).length);
      if (countPastes) countPastes.textContent = String(Store.read(KEY_PASTES).length);
    }

    function metaChip(label, cls) {
      return `<span class="${cls || ""}">${label}</span>`;
    }

    function linkItemHtml(it, i) {
      const exp = expiryLabel(it.expiresAt);
      return `
      <article class="item" style="animation-delay:${i * 40}ms" data-code="${escapeHtml(it.code)}" data-kind="link">
        <div class="item-icon">${ICO_LINK}</div>
        <div class="item-body">
          <div class="item-title-row">
            <code class="code-chip">/${escapeHtml(it.code)}</code>
            <a class="item-title" href="${escapeHtml(it.shortUrl || absoluteUrl("/" + it.code))}" target="_blank" rel="noopener" title="${escapeHtml(it.url || "")}">${escapeHtml(it.url || it.shortUrl || "")}</a>
          </div>
          <div class="item-meta">
            <span>создана ${timeAgo(it.createdAt)}</span>
            <span>${formatNum(it.clicks || 0)} пер.</span>
            ${exp ? metaChip(exp.text, exp.cls) : ""}
          </div>
        </div>
        <div class="item-actions">
          <button class="btn btn-ghost btn-sm" data-act="copy" data-copy data-copy-text="${escapeHtml(it.shortUrl || absoluteUrl("/" + it.code))}">Копировать</button>
          <a class="btn btn-ghost btn-sm" href="${escapeHtml(it.shortUrl || absoluteUrl("/" + it.code))}" target="_blank" rel="noopener">Открыть</a>
          <button class="btn btn-ghost btn-sm btn-danger-ghost" data-act="delete">Удалить</button>
        </div>
      </article>`;
    }

    function pasteItemHtml(it, i) {
      const exp = expiryLabel(it.expiresAt);
      const typeLabel =
        it.contentType === "Code" ? "код" : it.contentType === "Markdown" ? "markdown" : "текст";
      const href = it.shareUrl || absoluteUrl(`/p/${it.code}`);
      return `
      <article class="item" style="animation-delay:${i * 40}ms" data-code="${escapeHtml(it.code)}" data-kind="paste">
        <div class="item-icon">${ICO_PASTE}</div>
        <div class="item-body">
          <div class="item-title-row">
            <code class="code-chip">/${escapeHtml(it.code)}</code>
            <a class="item-title" href="${escapeHtml(href)}" target="_blank" rel="noopener" title="${escapeHtml(it.preview || "")}">${escapeHtml((it.preview || "паст").replace(/\s+/g, " "))}</a>
          </div>
          <div class="item-meta">
            <span>${typeLabel}</span>
            <span>создан ${timeAgo(it.createdAt)}</span>
            <span>${formatNum(it.views || 0)} просм.</span>
            ${exp ? metaChip(exp.text, exp.cls) : ""}
          </div>
        </div>
        <div class="item-actions">
          <button class="btn btn-ghost btn-sm" data-act="copy" data-copy data-copy-text="${escapeHtml(href)}">Копировать</button>
          <a class="btn btn-ghost btn-sm" href="${escapeHtml(href)}" target="_blank" rel="noopener">Открыть</a>
          <button class="btn btn-ghost btn-sm btn-danger-ghost" data-act="delete">Удалить</button>
        </div>
      </article>`;
    }

    function render() {
      updateCounts();
      const list = Store.read(activeKey());
      if (!list.length) {
        listEl.innerHTML = "";
        listEl.classList.add("is-hidden");
        emptyEl.classList.remove("is-hidden");
        return;
      }
      listEl.classList.remove("is-hidden");
      emptyEl.classList.add("is-hidden");
      listEl.innerHTML = list
        .map((it, i) => (tab === "links" ? linkItemHtml(it, i) : pasteItemHtml(it, i)))
        .join("");
    }

    async function hydrate() {
      const currentTab = tab; // не даём переключить вкладку во время запроса
      const list = Store.read(currentTab === "links" ? KEY_LINKS : KEY_PASTES);
      if (!list.length) return;
      await Promise.all(
        list.map(async (it) => {
          try {
            const path = currentTab === "links" ? `/api/links/${it.code}` : `/api/pastes/${it.code}`;
            const res = await fetch(API + path, { headers: { Accept: "application/json" } });
            if (!res.ok) return;
            const data = await res.json();
            if (currentTab === "links") {
              Store.update(KEY_LINKS, it.code, {
                clicks: data.clickCount ?? 0,
                expiresAt: data.expiresAt,
                url: data.originalUrl || it.url,
              });
            } else {
              Store.update(KEY_PASTES, it.code, {
                views: data.viewCount ?? 0,
                expiresAt: data.expiresAt,
                chars: data.characters,
                lines: data.lines,
              });
            }
          } catch (_) { /* offline: keep cached */ }
        })
      );
      if (tab === currentTab) render();
    }

    // tab switching
    $$("[data-tab]", dashboard).forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        tab = tabBtn.getAttribute("data-tab");
        render();
        hydrate();
      });
    });

    // actions (copy handled globally)
    listEl.addEventListener("click", async (e) => {
      const delBtn = e.target.closest('[data-act="delete"]');
      if (!delBtn) return;
      const item = delBtn.closest(".item");
      const code = item && item.getAttribute("data-code");
      if (!code) return;

      if (delBtn.dataset.confirm !== "1") {
        delBtn.dataset.confirm = "1";
        delBtn.textContent = "Точно?";
        delBtn.classList.add("is-armed");
        setTimeout(() => {
          if (delBtn.dataset.confirm === "1") {
            delBtn.dataset.confirm = "";
            delBtn.textContent = "Удалить";
          }
        }, 3200);
        return;
      }

      setLoading(delBtn, true);
      try {
        const path = tab === "links" ? `/api/links/${code}` : `/api/pastes/${code}`;
        await fetch(API + path, { method: "DELETE" });
      } catch (_) { /* remove locally anyway */ }
      Store.remove(activeKey(), code);
      toast(tab === "links" ? "Ссылка удалена" : "Паст удалён");
      render();
    });

    const refreshBtn = $("#dash-refresh");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => {
        setLoading(refreshBtn, true);
        hydrate().finally(() => setLoading(refreshBtn, false));
      });
    }

    render();
    hydrate();
  }

  /* ---------- markdown (small safe renderer) ---------- */

  function inlineMd(text) {
    let s = escapeHtml(text);
    const stash = [];
    const keep = (html) => {
      stash.push(html);
      return `\u0000${stash.length - 1}\u0000`;
    };

    // inline code
    s = s.replace(/`([^`]+)`/g, (_, c) => keep(`<code>${c}</code>`));
    // links [text](url)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
      if (!/^(https?:|\/|#|mailto:)/i.test(u)) return t;
      return keep(`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`);
    });
    // bold / italic / strike
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    s = s.replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    s = s.replace(/(^|[\s(])_([^_\n]+)_/g, "$1<em>$2</em>");
    s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    // bare urls
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, (_, pre, url) => {
      const clean = url.replace(/[.,;:!?]+$/, "");
      const tail = url.slice(clean.length);
      return pre + keep(`<a href="${clean}" target="_blank" rel="noopener noreferrer">${clean}</a>`) + tail;
    });

    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[Number(i)]);
  }

  function renderMarkdown(src) {
    const fences = [];
    let text = String(src).replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
      fences.push({ lang: lang || "", code: code.replace(/\s+$/, "") });
      return `\u0001F${fences.length - 1}\u0001`;
    });

    const out = [];
    let para = [];
    let list = null;

    const fenceHtml = (i) => {
      const f = fences[i];
      return `<pre><code${f.lang ? ` class="language-${escapeHtml(f.lang)}"` : ""}>${escapeHtml(f.code)}</code></pre>`;
    };
    const flushPara = () => {
      if (para.length) {
        const html = inlineMd(para.join("<br>")).replace(/\u0001F(\d+)\u0001/g, (_, i) => fenceHtml(Number(i)));
        out.push(`<p>${html}</p>`);
        para = [];
      }
    };
    const flushList = () => {
      if (list) {
        out.push(`<${list.type}>${list.items.map((i) => `<li>${inlineMd(i)}</li>`).join("")}</${list.type}>`);
        list = null;
      }
    };

    text.split("\n").forEach((raw) => {
      const line = raw.replace(/\s+$/, "");
      const fenceMatch = line.match(/^\u0001F(\d+)\u0001$/);
      if (fenceMatch) {
        flushPara();
        flushList();
        const f = fences[Number(fenceMatch[1])];
        out.push(
          `<pre><code${f.lang ? ` class="language-${escapeHtml(f.lang)}"` : ""}>${escapeHtml(f.code)}</code></pre>`
        );
        return;
      }
      if (!line.trim()) {
        flushPara();
        flushList();
        return;
      }

      let m;
      if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
        flushPara();
        flushList();
        const lvl = m[1].length;
        out.push(`<h${lvl}>${inlineMd(m[2])}</h${lvl}>`);
        return;
      }
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        flushPara();
        flushList();
        out.push("<hr>");
        return;
      }
      if ((m = line.match(/^>\s?(.*)$/))) {
        flushPara();
        flushList();
        out.push(`<blockquote>${inlineMd(m[1])}</blockquote>`);
        return;
      }
      if ((m = line.match(/^\s*[-*+]\s+(.*)$/))) {
        flushPara();
        if (!list || list.type !== "ul") {
          flushList();
          list = { type: "ul", items: [] };
        }
        list.items.push(m[1]);
        return;
      }
      if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
        flushPara();
        if (!list || list.type !== "ol") {
          flushList();
          list = { type: "ol", items: [] };
        }
        list.items.push(m[1]);
        return;
      }
      flushList();
      para.push(line);
    });

    flushPara();
    flushList();
    return out.join("\n");
  }

  /* ---------- viewer (/p/{code}) ---------- */

  const viewer = $("[data-viewer]");
  if (viewer) {
    const code = viewer.getAttribute("data-code") || "";
    const bodyEl = $("#viewer-body", viewer);

    const TYPE_LABEL = { Text: "текст", Markdown: "markdown", Code: "код" };

    function renderLoading() {
      bodyEl.innerHTML = `
        <div class="skeleton-stack">
          <div class="skeleton" style="height:26px;width:40%"></div>
          <div class="skeleton" style="height:14px;width:70%"></div>
          <div class="skeleton" style="height:14px;width:60%"></div>
          <div class="skeleton" style="height:180px"></div>
        </div>`;
    }

    function renderState(title, text, actionsHtml) {
      bodyEl.innerHTML = `
        <div class="state-card">
          <div class="state-emoji">🔌</div>
          <h2>${escapeHtml(title)}</h2>
          <p>${escapeHtml(text)}</p>
          <div class="state-actions">${actionsHtml || ""}</div>
        </div>`;
    }

    function renderViewer(data) {
      const type = data.contentType || "Text";
      const created = timeAgo(data.createdAt);
      const exp = expiryLabel(data.expiresAt);
      const href = absoluteUrl(`/p/${code}`);

      let contentHtml;
      if (type === "Markdown") {
        contentHtml = `<div class="content-box"><div class="md" id="viewer-content">${renderMarkdown(data.content)}</div>
          <pre class="is-hidden" id="viewer-raw">${escapeHtml(data.content)}</pre></div>`;
      } else if (type === "Code") {
        contentHtml = `<div class="content-box"><pre id="viewer-content">${escapeHtml(data.content)}</pre></div>`;
      } else {
        contentHtml = `<div class="content-box text-block"><pre id="viewer-content">${escapeHtml(data.content)}</pre></div>`;
      }

      bodyEl.innerHTML = `
        <div class="viewer-top">
          <span class="viewer-type">${escapeHtml(TYPE_LABEL[type] || type)}</span>
          <span class="viewer-code">/${escapeHtml(code)}</span>
          <span class="spacer"></span>
          <div class="viewer-actions">
            ${type === "Markdown" ? '<button class="btn btn-ghost btn-sm" id="viewer-raw-toggle">Исходник</button>' : ""}
            <button class="btn btn-ghost btn-sm" data-copy="#viewer-content">Копировать текст</button>
            <button class="btn btn-ghost btn-sm" data-copy data-copy-text="${escapeHtml(href)}">Копировать ссылку</button>
            <button class="btn btn-ghost btn-sm btn-danger-ghost" id="viewer-delete">Удалить</button>
          </div>
        </div>
        <div class="chips">
          <div class="chip"><span class="chip-label">Символов</span><span class="chip-value">${formatNum(data.characters)}</span></div>
          <div class="chip"><span class="chip-label">Строк</span><span class="chip-value">${formatNum(data.lines)}</span></div>
          <div class="chip"><span class="chip-label">Слов</span><span class="chip-value">${formatNum(data.words)}</span></div>
          <div class="chip"><span class="chip-label">Размер</span><span class="chip-value">${formatNum(data.sizeInBytes)} Б</span></div>
        </div>
        <div class="viewer-meta">
          <span>создан ${created}</span>
          <span>${formatNum(data.viewCount || 0)} просмотров</span>
          ${exp ? `<span class="${exp.cls}">${exp.text}</span>` : ""}
        </div>
        <div class="content-wrap">${contentHtml}</div>`;

      const rawToggle = $("#viewer-raw-toggle", viewer);
      if (rawToggle) {
        rawToggle.addEventListener("click", () => {
          const rendered = $("#viewer-content", viewer);
          const raw = $("#viewer-raw", viewer);
          const showingRaw = !raw.classList.contains("is-hidden");
          raw.classList.toggle("is-hidden", showingRaw);
          rendered.classList.toggle("is-hidden", !showingRaw);
          rawToggle.textContent = showingRaw ? "Исходник" : "Рендер";
        });
      }

      const delBtn = $("#viewer-delete", viewer);
      if (delBtn) {
        delBtn.addEventListener("click", async () => {
          if (delBtn.dataset.confirm !== "1") {
            delBtn.dataset.confirm = "1";
            delBtn.textContent = "Точно?";
            setTimeout(() => {
              if (delBtn.dataset.confirm === "1") {
                delBtn.dataset.confirm = "";
                delBtn.textContent = "Удалить";
              }
            }, 3200);
            return;
          }
          setLoading(delBtn, true);
          try {
            await fetch(`${API}/api/pastes/${code}`, { method: "DELETE" });
          } catch (_) { /* ignore */ }
          try {
            Store.remove(KEY_PASTES, code);
          } catch (_) { /* ignore */ }
          renderState("Паст удалён", "Содержимое больше недоступно по этой ссылке.",
            '<a class="btn btn-primary" href="/#tool">Создать новый паст</a>');
          toast("Паст удалён");
        });
      }
    }

    async function load() {
      renderLoading();
      try {
        const res = await fetch(`${API}/api/pastes/${code}`, { headers: { Accept: "application/json" } });
        if (res.status === 404) {
          renderState("Паст не найден", "Возможно, он был удалён или ссылка указана неверно.",
            '<a class="btn btn-primary" href="/#tool">Создать паст</a><a class="btn btn-ghost" href="/">На главную</a>');
          return;
        }
        if (!res.ok) throw new Error(await readError(res));
        const data = await res.json();
        renderViewer(data);
      } catch (err) {
        renderState(
          "Не удалось загрузить",
          (err && err.message) || "Проверьте, что API Linkly доступен, и попробуйте ещё раз.",
          `<button class="btn btn-primary" id="viewer-retry">Повторить</button><a class="btn btn-ghost" href="/">На главную</a>`
        );
        const retry = $("#viewer-retry", viewer);
        if (retry) retry.addEventListener("click", load);
      }
    }

    load();
  }
})();
