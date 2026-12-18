(function () {
  "use strict";

  const PAGE_SIZE = 8;
  const REMOTE_LIMIT = 50;
  const token = Scrapy.Session.getToken();

  if (!token) {
    window.location.replace("signin.html");
    return;
  }

  const els = {
    demoBanner: document.getElementById("demoBanner"),
    demoBannerTitle: document.getElementById("demoBannerTitle"),
    demoBannerBody: document.getElementById("demoBannerBody"),
    viewLeads: document.getElementById("view-leads"),
    viewAccount: document.getElementById("view-account"),
    leadsTitle: document.getElementById("leadsTitle"),
    accountTitle: document.getElementById("accountTitle"),
    leadsSummary: document.getElementById("leadsSummary"),
    refreshBtn: document.getElementById("refreshBtn"),
    refreshLabel: document.getElementById("refreshLabel"),
    filterForm: document.getElementById("filterForm"),
    searchInput: document.getElementById("searchInput"),
    categoryFilter: document.getElementById("categoryFilter"),
    clearFilters: document.getElementById("clearFilters"),
    leadsLoading: document.getElementById("leadsLoading"),
    loadingStatus: document.getElementById("loadingStatus"),
    leadsError: document.getElementById("leadsError"),
    leadsErrorText: document.getElementById("leadsErrorText"),
    retryBtn: document.getElementById("retryBtn"),
    leadsEmpty: document.getElementById("leadsEmpty"),
    emptyClearBtn: document.getElementById("emptyClearBtn"),
    jobList: document.getElementById("jobList"),
    loadMoreBtn: document.getElementById("loadMoreBtn"),
    pager: document.getElementById("pager"),
    pageInfo: document.getElementById("pageInfo"),
    prevPage: document.getElementById("prevPage"),
    nextPage: document.getElementById("nextPage"),
    detailEmpty: document.getElementById("detailEmpty"),
    detailBody: document.getElementById("detailBody"),
    sidebarAvatar: document.getElementById("sidebarAvatar"),
    sidebarName: document.getElementById("sidebarName"),
    sidebarEmail: document.getElementById("sidebarEmail"),
    accountName: document.getElementById("accountName"),
    accountEmail: document.getElementById("accountEmail"),
    accountSession: document.getElementById("accountSession"),
    accountTerms: document.getElementById("accountTerms"),
    accountTermsEmpty: document.getElementById("accountTermsEmpty"),
    leadDialog: document.getElementById("leadDialog"),
    dialogTitle: document.getElementById("dialogTitle"),
    dialogBody: document.getElementById("dialogBody"),
    dialogClose: document.getElementById("dialogClose")
  };

  const state = {
    jobs: [],
    filtered: [],
    query: "",
    category: "",
    page: 1,
    selectedId: null,
    loading: true,
    usingSample: Scrapy.Session.isDemo(),
    remotePage: 1,
    remoteTotal: null,
    loadingMore: false,
    lastTrigger: null
  };

  const mobileQuery = window.matchMedia("(max-width: 1179px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let searchTimer = null;

  function getUser() {
    const stored = Scrapy.Session.getUser() || {};
    const account = stored.email ? Scrapy.Session.findAccount(stored.email) : null;
    const email = String(stored.email || (account && account.email) || "").trim();
    let first = String(stored.first_name || (account && account.first_name) || "").trim();
    let last = String(stored.last_name || (account && account.last_name) || "").trim();
    if (!first && !last) {
      const parts = Scrapy.nameFromEmail(email).split(" ").filter(Boolean);
      first = parts[0] || "";
      last = parts.slice(1).join(" ");
    }
    const storedTerms = Array.isArray(stored.search_terms) ? stored.search_terms : [];
    const accountTerms = account && Array.isArray(account.search_terms) ? account.search_terms : [];
    const terms = (storedTerms.length ? storedTerms : accountTerms).map(String);
    return {
      firstName: first,
      lastName: last,
      fullName: [first, last].filter(Boolean).join(" ") || email || "Your account",
      email,
      terms,
      demo: Scrapy.Session.isDemo()
    };
  }

  function renderUser(user) {
    const firstInitial = (user.firstName || user.email || "S").charAt(0).toUpperCase();
    const lastInitial = (user.lastName || "").charAt(0).toUpperCase();
    els.sidebarAvatar.textContent = firstInitial + lastInitial;
    els.sidebarName.textContent = user.fullName;
    els.sidebarEmail.textContent = user.email;
    els.sidebarName.title = user.fullName;
    els.sidebarEmail.title = user.email;

    els.accountName.textContent = user.fullName;
    els.accountEmail.textContent = user.email || "Not provided";
    els.accountSession.textContent = user.demo ? "Demo session (live API offline)" : "Live account";

    els.accountTerms.textContent = "";
    if (user.terms.length) {
      user.terms.forEach((term) => {
        const item = document.createElement("li");
        item.textContent = term;
        els.accountTerms.appendChild(item);
      });
      els.accountTerms.hidden = false;
      els.accountTermsEmpty.hidden = true;
    } else {
      els.accountTerms.hidden = true;
      els.accountTermsEmpty.hidden = false;
    }
  }

  function setBanner(mode) {
    if (!mode) {
      els.demoBanner.hidden = true;
      return;
    }
    if (mode === "demo") {
      els.demoBannerTitle.textContent = "Demo session.";
      els.demoBannerBody.textContent =
        "The live Scrapy service isn’t responding, so you’re viewing sample leads stored in this browser. Search, filters and sign-out work here; no data leaves this device.";
    } else {
      els.demoBannerTitle.textContent = "Live service offline.";
      els.demoBannerBody.textContent =
        "The Scrapy API did not respond, so sample leads are shown instead. Use Refresh to try the live service again.";
    }
    els.demoBanner.hidden = false;
  }

  function setLoadingView(loading) {
    state.loading = loading;
    els.leadsLoading.hidden = !loading;
    els.loadingStatus.hidden = !loading;
    if (loading) {
      els.leadsError.hidden = true;
      els.leadsEmpty.hidden = true;
      els.jobList.hidden = true;
      els.pager.hidden = true;
      els.loadMoreBtn.hidden = true;
      els.leadsSummary.textContent = "Loading leads…";
    } else {
      els.jobList.hidden = false;
    }
  }

  function setErrorState(message) {
    els.leadsError.hidden = !message;
    if (message) {
      els.leadsErrorText.textContent = message;
      els.jobList.hidden = true;
      els.pager.hidden = true;
      els.loadMoreBtn.hidden = true;
      els.leadsEmpty.hidden = true;
      els.leadsSummary.textContent = "Leads could not be loaded.";
    }
  }

  async function fetchRemoteJobs(page) {
    const payload = await Scrapy.request(
      "/jobs?page=" + page + "&limit=" + REMOTE_LIMIT,
      { headers: { Authorization: "Bearer " + token } }
    );
    let list = null;
    if (Array.isArray(payload)) {
      list = payload;
    } else if (payload && Array.isArray(payload.data)) {
      list = payload.data;
    } else if (payload && Array.isArray(payload.jobs)) {
      list = payload.jobs;
    }
    if (!list) {
      const message =
        (payload && typeof payload.message === "string" && payload.message) ||
        "The service returned an unexpected response.";
      throw new Error(message);
    }
    let total = null;
    if (payload && typeof payload === "object") {
      const candidates = [
        payload.total,
        payload.count,
        payload.total_jobs,
        payload.pagination && payload.pagination.total,
        payload.meta && payload.meta.total
      ];
      const found = candidates.find((value) => typeof value === "number" && Number.isFinite(value));
      if (found !== undefined) {
        total = found;
      }
    }
    return { list, total };
  }

  function hasMoreRemote() {
    if (state.usingSample || state.remoteTotal === null) {
      return false;
    }
    return state.jobs.length < state.remoteTotal;
  }

  function buildCategories() {
    const current = state.category;
    const names = Array.from(new Set(state.jobs.map((job) => job.category).filter(Boolean))).sort(
      (a, b) => a.localeCompare(b)
    );
    els.categoryFilter.textContent = "";
    const all = document.createElement("option");
    all.value = "";
    all.textContent = "All categories";
    els.categoryFilter.appendChild(all);
    names.forEach((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      els.categoryFilter.appendChild(option);
    });
    if (current && names.includes(current)) {
      els.categoryFilter.value = current;
    } else {
      state.category = "";
      els.categoryFilter.value = "";
    }
  }

  function finishLoading() {
    state.loading = false;
    setLoadingView(false);
    els.refreshBtn.disabled = false;
    els.refreshLabel.textContent = "Refresh";
    buildCategories();
    applyFilters(false);
  }

  async function loadJobs() {
    setErrorState("");
    setLoadingView(true);
    els.refreshBtn.disabled = true;
    els.refreshLabel.textContent = "Refreshing…";
    state.remotePage = 1;
    state.remoteTotal = null;

    if (Scrapy.Session.isDemo()) {
      state.jobs = Scrapy.SAMPLE_JOBS.map(Scrapy.normalizeJob);
      state.usingSample = true;
      state.remoteTotal = state.jobs.length;
      setBanner("demo");
      finishLoading();
      return;
    }

    try {
      const result = await fetchRemoteJobs(1);
      state.jobs = result.list.map(Scrapy.normalizeJob);
      state.usingSample = false;
      state.remoteTotal = result.total;
      setBanner(null);
      finishLoading();
    } catch (error) {
      if (error && error.status === 401) {
        Scrapy.Session.clear();
        window.location.replace("signin.html?expired=1");
        return;
      }
      if (error && error.offline) {
        state.jobs = Scrapy.SAMPLE_JOBS.map(Scrapy.normalizeJob);
        state.usingSample = true;
        state.remoteTotal = state.jobs.length;
        setBanner("offline");
        finishLoading();
        return;
      }
      setLoadingView(false);
      setErrorState(
        (error && error.message) || "The service did not reply. Check your connection and try again."
      );
      els.refreshBtn.disabled = false;
      els.refreshLabel.textContent = "Refresh";
    }
  }

  async function loadMore() {
    if (state.loadingMore || state.usingSample) {
      return;
    }
    state.loadingMore = true;
    els.loadMoreBtn.disabled = true;
    els.loadMoreBtn.textContent = "Loading…";

    try {
      const nextPage = state.remotePage + 1;
      const result = await fetchRemoteJobs(nextPage);
      const existing = new Set(state.jobs.map((job) => job.id));
      const fresh = result.list
        .map(Scrapy.normalizeJob)
        .filter((job) => !existing.has(job.id));
      state.jobs = state.jobs.concat(fresh);
      state.remotePage = nextPage;
      if (result.total !== null) {
        state.remoteTotal = result.total;
      } else if (result.list.length < REMOTE_LIMIT) {
        state.remoteTotal = state.jobs.length;
      }
      buildCategories();
      applyFilters(false);
    } catch (error) {
      if (error && error.status === 401) {
        Scrapy.Session.clear();
        window.location.replace("signin.html?expired=1");
        return;
      }
    } finally {
      state.loadingMore = false;
      els.loadMoreBtn.disabled = false;
      els.loadMoreBtn.textContent = "Load more leads";
    }
  }

  function addDetailRow(list, label, value) {
    const row = document.createElement("div");
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    row.appendChild(dt);
    row.appendChild(dd);
    list.appendChild(row);
  }

  function buildDetail(job) {
    const frag = document.createDocumentFragment();

    const category = document.createElement("p");
    category.className = "detail-cat";
    category.textContent = job.category;

    const title = document.createElement("h2");
    title.className = "detail-title";
    title.textContent = job.title;

    const list = document.createElement("dl");
    list.className = "detail-list";
    addDetailRow(list, "Date posted", job.dateLabel || "Not listed");
    addDetailRow(list, "Source", job.source);
    addDetailRow(list, "Category", job.category);

    frag.appendChild(category);
    frag.appendChild(title);
    frag.appendChild(list);

    if (job.link) {
      const link = document.createElement("a");
      link.className = "btn btn-primary btn-block";
      link.href = job.link;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open original posting";
      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      link.appendChild(arrow);
      frag.appendChild(link);
    } else {
      const note = document.createElement("p");
      note.className = "detail-note";
      note.textContent =
        job.origin === "sample"
          ? "Sample lead from this browser. No external posting is linked."
          : "No link was provided for this posting.";
      frag.appendChild(note);
    }

    return frag;
  }

  function renderDetail() {
    const job = state.selectedId
      ? state.filtered.find((item) => item.id === state.selectedId)
      : null;
    els.detailBody.textContent = "";
    if (!job) {
      els.detailEmpty.hidden = false;
      els.detailBody.hidden = true;
      return;
    }
    els.detailEmpty.hidden = true;
    els.detailBody.hidden = false;
    els.detailBody.appendChild(buildDetail(job));
  }

  function openDialog(job) {
    els.dialogTitle.textContent = job.title;
    els.dialogBody.textContent = "";
    els.dialogBody.appendChild(buildDetail(job));
    if (typeof els.leadDialog.showModal === "function") {
      if (!els.leadDialog.open) {
        els.leadDialog.showModal();
      }
    } else {
      els.leadDialog.setAttribute("open", "");
    }
  }

  function handleDialogClosed() {
    if (state.lastTrigger && document.contains(state.lastTrigger)) {
      state.lastTrigger.focus();
    }
    state.lastTrigger = null;
  }

  function closeDialog() {
    if (typeof els.leadDialog.close === "function") {
      if (els.leadDialog.open) {
        els.leadDialog.close();
      }
    } else {
      els.leadDialog.removeAttribute("open");
      handleDialogClosed();
    }
  }

  function selectJob(id, trigger) {
    const job = state.filtered.find((item) => item.id === id) || state.jobs.find((item) => item.id === id);
    if (!job) {
      return;
    }
    state.selectedId = id;
    state.lastTrigger = trigger || null;
    els.jobList.querySelectorAll(".lead-card").forEach((card) => {
      const active = card.dataset.jobId === id;
      card.classList.toggle("is-selected", active);
      const button = card.querySelector(".lead-open");
      if (button) {
        button.setAttribute("aria-pressed", String(active));
      }
    });
    renderDetail();
    if (mobileQuery.matches) {
      openDialog(job);
    }
  }

  function buildLeadCard(job) {
    const article = document.createElement("article");
    const selected = job.id === state.selectedId;
    article.className = "lead-card" + (selected ? " is-selected" : "");
    article.dataset.jobId = job.id;

    const title = document.createElement("h3");
    title.className = "lead-title";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lead-open";
    button.textContent = job.title;
    button.setAttribute("aria-pressed", String(selected));
    button.addEventListener("click", () => selectJob(job.id, button));
    title.appendChild(button);

    const meta = document.createElement("p");
    meta.className = "lead-meta";
    const category = document.createElement("span");
    category.className = "lead-cat";
    category.textContent = job.category;
    const date = document.createElement("span");
    date.textContent = job.dateLabel ? "Posted " + job.dateLabel : "Date not listed";
    const source = document.createElement("span");
    source.className = "lead-source";
    source.textContent = job.source;
    meta.appendChild(category);
    meta.appendChild(date);
    meta.appendChild(source);

    article.appendChild(title);
    article.appendChild(meta);
    return article;
  }

  function renderList() {
    els.jobList.textContent = "";
    const total = state.filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const start = (state.page - 1) * PAGE_SIZE;
    const pageJobs = state.filtered.slice(start, start + PAGE_SIZE);

    if (state.selectedId && !state.filtered.some((job) => job.id === state.selectedId)) {
      state.selectedId = null;
    }
    if (!state.selectedId && pageJobs.length) {
      state.selectedId = pageJobs[0].id;
    }

    const hasFilters = Boolean(state.query.trim() || state.category);
    els.clearFilters.hidden = !hasFilters;

    if (hasFilters) {
      const matchLabel = total === 1 ? "1 lead matches" : total + " leads match";
      els.leadsSummary.textContent =
        matchLabel + " the current filters. Page " + state.page + " of " + totalPages + ".";
    } else {
      const leadLabel = state.jobs.length === 1 ? "1 lead" : state.jobs.length + " leads";
      els.leadsSummary.textContent = leadLabel + ". Page " + state.page + " of " + totalPages + ".";
    }

    els.leadsEmpty.hidden = total !== 0 || state.loading;
    els.jobList.hidden = total === 0;
    els.pager.hidden = total === 0;
    els.loadMoreBtn.hidden = !hasMoreRemote();

    if (total === 0) {
      renderDetail();
      return;
    }

    pageJobs.forEach((job) => els.jobList.appendChild(buildLeadCard(job)));
    renderDetail();
  }

  function renderPager() {
    const total = state.filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    els.pager.hidden = total === 0;
    els.pageInfo.textContent = "Page " + state.page + " of " + totalPages;
    els.prevPage.disabled = state.page <= 1;
    els.nextPage.disabled = state.page >= totalPages;
  }

  function applyFilters(resetPage) {
    const terms = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const category = state.category;
    state.filtered = state.jobs.filter((job) => {
      if (category && job.category !== category) {
        return false;
      }
      if (!terms.length) {
        return true;
      }
      const haystack = (job.title + " " + job.category + " " + job.source).toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
    if (resetPage) {
      state.page = 1;
    }
    const totalPages = Math.max(1, Math.ceil(state.filtered.length / PAGE_SIZE));
    if (state.page > totalPages) {
      state.page = totalPages;
    }
    renderList();
    renderPager();
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
  }

  function clearFilters() {
    els.searchInput.value = "";
    els.categoryFilter.value = "";
    state.query = "";
    state.category = "";
    applyFilters(true);
    els.searchInput.focus();
  }

  function setView(view) {
    const isLeads = view !== "account";
    els.viewLeads.hidden = !isLeads;
    els.viewAccount.hidden = isLeads;
    document.querySelectorAll("[data-view]").forEach((button) => {
      const active = button.dataset.view === (isLeads ? "leads" : "account");
      button.classList.toggle("is-active", active);
      if (active) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });
    document.title = isLeads ? "Job leads — Scrapy" : "Account — Scrapy";
    if (els.leadDialog.open) {
      closeDialog();
    }
    window.scrollTo({ top: 0, behavior: "auto" });
    const heading = isLeads ? els.leadsTitle : els.accountTitle;
    if (heading) {
      heading.focus({ preventScroll: true });
    }
  }

  els.filterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    window.clearTimeout(searchTimer);
    state.query = els.searchInput.value;
    state.category = els.categoryFilter.value;
    applyFilters(true);
  });

  els.searchInput.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      state.query = els.searchInput.value;
      applyFilters(true);
    }, 180);
  });

  els.categoryFilter.addEventListener("change", () => {
    state.category = els.categoryFilter.value;
    applyFilters(true);
  });

  els.clearFilters.addEventListener("click", clearFilters);
  els.emptyClearBtn.addEventListener("click", clearFilters);

  els.refreshBtn.addEventListener("click", loadJobs);
  els.retryBtn.addEventListener("click", loadJobs);
  els.loadMoreBtn.addEventListener("click", loadMore);

  els.prevPage.addEventListener("click", () => {
    if (state.page > 1) {
      state.page -= 1;
      applyFilters(false);
      renderPager();
      scrollToTop();
    }
  });

  els.nextPage.addEventListener("click", () => {
    const totalPages = Math.max(1, Math.ceil(state.filtered.length / PAGE_SIZE));
    if (state.page < totalPages) {
      state.page += 1;
      applyFilters(false);
      renderPager();
      scrollToTop();
    }
  });

  els.dialogClose.addEventListener("click", closeDialog);
  els.leadDialog.addEventListener("click", (event) => {
    if (event.target === els.leadDialog) {
      closeDialog();
    }
  });
  els.leadDialog.addEventListener("close", handleDialogClosed);

  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.view));
  });

  document.querySelectorAll(".sign-out-btn").forEach((button) => {
    button.addEventListener("click", () => {
      Scrapy.Session.clear();
      window.location.href = "index.html";
    });
  });

  if (typeof mobileQuery.addEventListener === "function") {
    mobileQuery.addEventListener("change", (event) => {
      if (!event.matches && els.leadDialog.open) {
        closeDialog();
      }
    });
  }

  const user = getUser();
  renderUser(user);
  if (user.demo) {
    setBanner("demo");
  }
  loadJobs();
})();
