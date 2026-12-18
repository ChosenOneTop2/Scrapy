(function () {
  "use strict";

  function initNav() {
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
    };

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (
        toggle.getAttribute("aria-expanded") === "true" &&
        !nav.contains(event.target) &&
        !toggle.contains(event.target)
      ) {
        setOpen(false);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 900 && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
      }
    });
  }

  function initFaq() {
    const buttons = Array.from(document.querySelectorAll(".faq-question"));
    if (!buttons.length) return;

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const isOpen = button.getAttribute("aria-expanded") === "true";
        buttons.forEach((other) => {
          if (other === button) return;
          other.setAttribute("aria-expanded", "false");
          const otherPanel = document.getElementById(other.getAttribute("aria-controls"));
          if (otherPanel) otherPanel.hidden = true;
        });
        button.setAttribute("aria-expanded", String(!isOpen));
        const panel = document.getElementById(button.getAttribute("aria-controls"));
        if (panel) panel.hidden = isOpen;
      });
    });
  }

  function initYear() {
    const year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach((node) => {
      node.textContent = year;
    });
  }

  function initLivePreview() {
    const list = document.getElementById("previewList");
    const status = document.getElementById("previewStatus");
    const updated = document.getElementById("previewUpdated");
    const errorBox = document.getElementById("previewError");
    const retryBtn = document.getElementById("previewRetry");
    const totalEl = document.getElementById("landingTotal");
    const boardsEl = document.getElementById("landingBoards");
    const companyEl = document.getElementById("landingCompany");

    if (!list || !status || !updated || !errorBox || !window.Scrapy) return;
    const statusWrap = status.closest(".live-status");
    const App = window.Scrapy;
    let loading = false;

    function setStat(node, value) {
      if (node) node.textContent = value;
    }

    function resetStats() {
      setStat(totalEl, "\u2014");
      setStat(boardsEl, "\u2014");
      setStat(companyEl, "\u2014");
    }

    function renderSkeletons() {
      list.replaceChildren();
      for (let index = 0; index < 5; index += 1) {
        const item = document.createElement("li");
        item.className = "preview-skeleton";
        item.setAttribute("aria-hidden", "true");
        const tile = document.createElement("span");
        tile.className = "skeleton-tile";
        const lines = document.createElement("span");
        lines.className = "skeleton-lines";
        const titleBar = document.createElement("span");
        titleBar.className = "skeleton-bar is-title";
        const shortBar = document.createElement("span");
        shortBar.className = "skeleton-bar is-short";
        lines.append(titleBar, shortBar);
        item.append(tile, lines);
        list.append(item);
      }
      list.hidden = false;
      list.setAttribute("aria-busy", "true");
    }

    function setErrorState() {
      errorBox.hidden = false;
      list.hidden = true;
      list.setAttribute("aria-busy", "false");
      if (statusWrap) statusWrap.classList.add("is-error");
      status.textContent = "Live feed unavailable";
      updated.textContent = "";
      resetStats();
    }

    function safeUrl(value) {
      const raw = String(value || "");
      return /^https?:\/\//i.test(raw) ? raw : "";
    }

    function buildItem(job) {
      const isCompany = job.origin === "company";
      const item = document.createElement("li");
      item.className = "preview-item" + (isCompany ? " is-company" : "");

      const tile = document.createElement("span");
      tile.className = "preview-tile" + (isCompany ? " is-company" : "");
      tile.setAttribute("aria-hidden", "true");
      tile.textContent = App.monogram(job.company);

      const body = document.createElement("div");
      body.className = "preview-body";

      const top = document.createElement("div");
      top.className = "preview-top";

      const href = safeUrl(job.url);
      const title = document.createElement(href ? "a" : "p");
      title.className = "preview-title";
      title.textContent = job.title || "Untitled role";
      if (href) {
        title.href = href;
        title.target = "_blank";
        title.rel = "noopener noreferrer";
        title.title = "Open the original posting";
      }

      const source = document.createElement("span");
      source.className = "preview-source" + (isCompany ? " is-company" : "");
      source.textContent = job.source || (isCompany ? "Company post" : "Job board");

      top.append(title, source);

      const meta = document.createElement("p");
      meta.className = "preview-meta";
      meta.textContent = [job.company, job.category, job.location].filter(Boolean).join(", ");

      body.append(top, meta);
      item.append(tile, body);
      return item;
    }

    function renderEmpty() {
      const item = document.createElement("li");
      item.className = "preview-empty";
      const strong = document.createElement("strong");
      strong.textContent = "No open roles to show yet";
      const detail = document.createElement("span");
      detail.textContent = "The boards answered but returned no listings. Try the feed again in a moment.";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "btn btn-secondary btn-sm";
      retry.textContent = "Try again";
      retry.addEventListener("click", load);
      item.append(strong, detail, retry);
      list.replaceChildren(item);
      list.hidden = false;
      list.setAttribute("aria-busy", "false");
      return item;
    }

    function renderSuccess(data) {
      const jobs = Array.isArray(data.jobs) ? data.jobs : [];
      const stats = data.stats && typeof data.stats === "object" ? data.stats : {};
      const hasTotal = typeof stats.totalJobs === "number";
      const hasBoards = typeof stats.boardsOnline === "number" && typeof stats.boardsTotal === "number";
      const hasCompany = typeof stats.companyJobs === "number";

      setStat(totalEl, hasTotal ? App.formatNumber(stats.totalJobs) : "\u2014");
      setStat(boardsEl, hasBoards ? stats.boardsOnline + " of " + stats.boardsTotal : "\u2014");
      setStat(companyEl, hasCompany ? App.formatNumber(stats.companyJobs) : "\u2014");

      const syncedAt = stats.lastUpdated || data.generatedAt;
      updated.textContent = syncedAt ? "Synced " + App.formatRelativeDate(syncedAt) : "";
      if (syncedAt && !Number.isNaN(new Date(syncedAt).getTime())) {
        updated.title = new Date(syncedAt).toLocaleString();
      } else {
        updated.removeAttribute("title");
      }

      if (statusWrap) statusWrap.classList.remove("is-error");
      errorBox.hidden = true;
      list.hidden = false;

      if (!jobs.length) {
        status.textContent = "No open leads returned";
        updated.textContent = "";
        renderEmpty();
        return;
      }

      list.replaceChildren();
      jobs.forEach((job) => {
        list.append(buildItem(job));
      });
      list.setAttribute("aria-busy", "false");

      if (hasBoards && stats.boardsOnline < stats.boardsTotal) {
        status.textContent = "Live feed connected, " + stats.boardsOnline + " of " + stats.boardsTotal + " boards answered";
      } else {
        status.textContent = "Live feed connected";
      }
    }

    async function load() {
      if (loading) return;
      loading = true;
      errorBox.hidden = true;
      if (statusWrap) statusWrap.classList.remove("is-error");
      status.textContent = "Fetching live leads\u2026";
      updated.textContent = "";
      renderSkeletons();
      try {
        const data = await App.getJobs({ limit: 5 });
        renderSuccess(data);
      } catch (error) {
        setErrorState();
      } finally {
        loading = false;
      }
    }

    if (retryBtn) {
      retryBtn.addEventListener("click", load);
    }

    load();
  }

  initNav();
  initFaq();
  initYear();
  initLivePreview();
})();
