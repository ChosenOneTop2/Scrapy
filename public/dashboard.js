(function () {
  "use strict";

  const App = window.Scrapy;
  const cachedUser = App ? App.Session.getUser() : null;
  const token = App ? App.Session.getToken() : "";

  if (!App || !token) {
    if (App) App.Session.clear();
    window.location.replace("signin.html");
    return;
  }

  const LEAD_LIMIT = 10;
  const MIN_TERMS = 3;
  const MAX_TERMS = 4;
  const EMAIL_HINT = "Enter a valid email address, like you@company.com.";
  const WEBSITE_HINT = "Enter a valid website address, like https://company.com.";
  const URL_HINT = "Enter a valid link starting with https://.";
  const mobileNav = window.matchMedia("(max-width: 1024px)");

  const byId = (id) => document.getElementById(id);

  const els = {
    menuToggle: byId("menuToggle"),
    sidebar: byId("dashSidebar"),
    sidebarClose: byId("sidebarClose"),
    scrim: byId("dashScrim"),
    signoutBtn: byId("signoutBtn"),
    accountSignout: byId("accountSignout"),
    navButtons: Array.from(document.querySelectorAll(".dash-nav-item")),
    views: {
      leads: byId("view-leads"),
      company: byId("view-company"),
      account: byId("view-account")
    },
    dashMain: byId("dashMain"),
    dashBanner: byId("dashBanner"),
    dashBannerText: byId("dashBannerText"),
    dashBannerRetry: byId("dashBannerRetry"),
    navCompany: byId("navCompany"),
    leadsTitle: byId("leadsTitle"),
    userTile: byId("userTile"),
    userName: byId("userName"),
    userRole: byId("userRole"),
    refreshBtn: byId("refreshBtn"),
    refreshLabel: byId("refreshLabel"),
    statTotal: byId("statTotal"),
    statMatched: byId("statMatched"),
    statMatchedNote: byId("statMatchedNote"),
    statCompany: byId("statCompany"),
    statBoards: byId("statBoards"),
    statBoardsNote: byId("statBoardsNote"),
    filterForm: byId("filterForm"),
    searchInput: byId("searchInput"),
    categoryFilter: byId("categoryFilter"),
    sourceFilter: byId("sourceFilter"),
    clearFilters: byId("clearFilters"),
    leadsCount: byId("leadsCount"),
    leadsSynced: byId("leadsSynced"),
    leadsError: byId("leadsError"),
    leadsErrorTitle: byId("leadsErrorTitle"),
    leadsErrorText: byId("leadsErrorText"),
    leadsRetry: byId("leadsRetry"),
    leadList: byId("leadList"),
    leadsEmpty: byId("leadsEmpty"),
    leadsEmptyClear: byId("leadsEmptyClear"),
    leadsPager: byId("leadsPager"),
    pagerRange: byId("pagerRange"),
    prevPage: byId("prevPage"),
    nextPage: byId("nextPage"),
    companySubtitle: byId("companySubtitle"),
    companyStatOpen: byId("companyStatOpen"),
    companyStatClosed: byId("companyStatClosed"),
    companyStatTotal: byId("companyStatTotal"),
    jobFormPanel: byId("jobFormPanel"),
    jobForm: byId("jobForm"),
    jobFormTitle: byId("jobFormTitle"),
    jobFormSubtitle: byId("jobFormSubtitle"),
    jobMetaAlert: byId("jobMetaAlert"),
    jobMetaRetry: byId("jobMetaRetry"),
    jobAlert: byId("jobAlert"),
    jobAlertText: byId("jobAlertText"),
    jobTitleInput: byId("jobTitleInput"),
    jobTitleError: byId("jobTitleError"),
    jobCategoryInput: byId("jobCategoryInput"),
    jobCategoryError: byId("jobCategoryError"),
    jobTypeInput: byId("jobTypeInput"),
    jobTypeError: byId("jobTypeError"),
    jobLocationInput: byId("jobLocationInput"),
    jobLocationError: byId("jobLocationError"),
    jobSalaryInput: byId("jobSalaryInput"),
    jobSalaryError: byId("jobSalaryError"),
    jobUrlInput: byId("jobUrlInput"),
    jobUrlError: byId("jobUrlError"),
    jobDescriptionInput: byId("jobDescriptionInput"),
    jobDescriptionError: byId("jobDescriptionError"),
    jobDescriptionCount: byId("jobDescriptionCount"),
    jobSubmit: byId("jobSubmit"),
    jobCancelEdit: byId("jobCancelEdit"),
    companyListAlert: byId("companyListAlert"),
    companyListAlertText: byId("companyListAlertText"),
    companyJobList: byId("companyJobList"),
    companyJobsError: byId("companyJobsError"),
    companyJobsErrorText: byId("companyJobsErrorText"),
    companyJobsRetry: byId("companyJobsRetry"),
    companyJobsEmpty: byId("companyJobsEmpty"),
    accountForm: byId("accountForm"),
    accountFormTitle: byId("accountFormTitle"),
    accountFormSubtitle: byId("accountFormSubtitle"),
    accountAlert: byId("accountAlert"),
    accountAlertText: byId("accountAlertText"),
    accountFirstName: byId("accountFirstName"),
    accountFirstNameError: byId("accountFirstNameError"),
    accountLastName: byId("accountLastName"),
    accountLastNameError: byId("accountLastNameError"),
    accountEmail: byId("accountEmail"),
    accountCompanyNameField: byId("accountCompanyNameField"),
    accountCompanyName: byId("accountCompanyName"),
    accountCompanyNameError: byId("accountCompanyNameError"),
    accountCompanyWebsiteField: byId("accountCompanyWebsiteField"),
    accountCompanyWebsite: byId("accountCompanyWebsite"),
    accountCompanyWebsiteError: byId("accountCompanyWebsiteError"),
    accountTermsField: byId("accountTermsField"),
    accountTermsState: byId("accountTermsState"),
    accountTermsGrid: byId("accountTermsGrid"),
    accountTermsCount: byId("accountTermsCount"),
    accountTermsError: byId("accountTermsError"),
    accountSubmit: byId("accountSubmit"),
    accountSummaryTitle: byId("accountSummaryTitle"),
    accountSummaryTile: byId("accountSummaryTile"),
    accountSummaryName: byId("accountSummaryName"),
    accountSummaryEmail: byId("accountSummaryEmail"),
    accountSummaryRole: byId("accountSummaryRole"),
    accountSummaryCompanyRow: byId("accountSummaryCompanyRow"),
    accountSummaryCompany: byId("accountSummaryCompany"),
    accountSummaryWebsiteRow: byId("accountSummaryWebsiteRow"),
    accountSummaryWebsite: byId("accountSummaryWebsite"),
    accountSummarySince: byId("accountSummarySince"),
    leadDialog: byId("leadDialog"),
    leadDialogTile: byId("leadDialogTile"),
    leadDialogTitle: byId("leadDialogTitle"),
    leadDialogCompany: byId("leadDialogCompany"),
    leadDialogTags: byId("leadDialogTags"),
    leadDialogSource: byId("leadDialogSource"),
    leadDialogCategory: byId("leadDialogCategory"),
    leadDialogLocation: byId("leadDialogLocation"),
    leadDialogType: byId("leadDialogType"),
    leadDialogSalary: byId("leadDialogSalary"),
    leadDialogPosted: byId("leadDialogPosted"),
    leadDialogDescription: byId("leadDialogDescription"),
    leadDialogLink: byId("leadDialogLink"),
    leadDialogClose: byId("leadDialogClose"),
    leadDialogDone: byId("leadDialogDone")
  };

  const state = {
    user: null,
    view: "",
    booted: false,
    taxonomy: { loaded: false, loading: false, promise: null, categories: [], jobTypes: [] },
    leads: {
      q: "",
      category: "",
      source: "",
      page: 1,
      totalPages: 1,
      total: 0,
      limit: LEAD_LIMIT,
      loading: false,
      loaded: false,
      stale: false,
      requestId: 0,
      filtersReady: false,
      jobs: [],
      categories: [],
      sources: []
    },
    company: {
      jobs: [],
      loaded: false,
      loading: false,
      stale: false,
      editingId: "",
      confirmId: "",
      busy: false,
      alertTimer: 0
    },
    account: {
      selectedTerms: [],
      categoriesReady: false,
      busy: false
    }
  };

  let bannerRetry = null;
  let searchTimer = 0;
  let lastLeadTrigger = null;
  let lastSidebarTrigger = null;

  function safeUrl(value) {
    const raw = String(value || "").trim();
    return /^https?:\/\/\S+$/i.test(raw) ? raw : "";
  }

  function cleanText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function setText(node, value) {
    if (node) node.textContent = value;
  }

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function fieldError(input, errorNode, message) {
    if (!input || !errorNode) return;
    if (message) {
      input.setAttribute("aria-invalid", "true");
      errorNode.textContent = message;
    } else {
      input.removeAttribute("aria-invalid");
      errorNode.textContent = "";
    }
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  function normalizeWebsite(value) {
    let raw = String(value || "").trim();
    if (!raw) return "";
    if (raw.length > 220) return "";
    if (!/^https?:\/\//i.test(raw)) {
      if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(raw)) {
        raw = "https://" + raw;
      } else {
        return "";
      }
    }
    try {
      const url = new URL(raw);
      if (url.protocol !== "http:" && url.protocol !== "https:") return "";
      return url.href;
    } catch (error) {
      return "";
    }
  }

  function firstError(errors, order) {
    for (const key of order) {
      if (errors[key]) return { key, message: errors[key] };
    }
    const keys = Object.keys(errors);
    return keys.length ? { key: keys[0], message: errors[keys[0]] } : null;
  }

  function showBanner(message, retryFn) {
    bannerRetry = retryFn || null;
    els.dashBannerText.textContent = message;
    els.dashBanner.classList.remove("is-info", "is-success");
    els.dashBanner.classList.add("is-error");
    els.dashBanner.hidden = false;
    els.dashBannerRetry.hidden = !retryFn;
  }

  function hideBanner() {
    bannerRetry = null;
    els.dashBanner.hidden = true;
    els.dashBannerText.textContent = "";
  }

  function redirectToSignin(reason) {
    App.Session.clear();
    window.location.replace("signin.html" + (reason === "expired" ? "?expired=1" : ""));
  }

  function handleAuthError(error, fallbackMessage) {
    if (error && error.status === 401) {
      redirectToSignin("expired");
      return true;
    }
    return false;
  }

  function isCompanyUser() {
    return Boolean(state.user && state.user.role === "company");
  }

  function openSidebar() {
    if (!mobileNav.matches) return;
    lastSidebarTrigger = document.activeElement;
    els.sidebar.classList.add("is-open");
    els.scrim.hidden = false;
    els.menuToggle.setAttribute("aria-expanded", "true");
    els.menuToggle.setAttribute("aria-label", "Close navigation");
    document.body.style.overflow = "hidden";
    if (els.sidebarClose) els.sidebarClose.focus();
  }

  function closeSidebar(restoreFocus) {
    const wasOpen = els.sidebar.classList.contains("is-open");
    els.sidebar.classList.remove("is-open");
    els.scrim.hidden = true;
    els.menuToggle.setAttribute("aria-expanded", "false");
    els.menuToggle.setAttribute("aria-label", "Open navigation");
    document.body.style.overflow = "";
    if (wasOpen && restoreFocus && lastSidebarTrigger && typeof lastSidebarTrigger.focus === "function") {
      lastSidebarTrigger.focus();
    }
  }

  function trapSidebarFocus(event) {
    if (event.key !== "Tab" || !els.sidebar.classList.contains("is-open")) return;
    const focusable = Array.from(
      els.sidebar.querySelectorAll('a[href], button:not([disabled]):not([hidden]), input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((node) => node.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function initSidebar() {
    if (!els.menuToggle || !els.sidebar) return;
    els.menuToggle.addEventListener("click", () => {
      if (els.sidebar.classList.contains("is-open")) closeSidebar(true);
      else openSidebar();
    });
    if (els.sidebarClose) {
      els.sidebarClose.addEventListener("click", () => closeSidebar(true));
    }
    els.scrim.addEventListener("click", () => closeSidebar(false));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && els.sidebar.classList.contains("is-open")) {
        closeSidebar(true);
        return;
      }
      trapSidebarFocus(event);
    });
    const onChange = () => {
      if (!mobileNav.matches) {
        els.sidebar.classList.remove("is-open");
        els.scrim.hidden = true;
        els.menuToggle.setAttribute("aria-expanded", "false");
        els.menuToggle.setAttribute("aria-label", "Open navigation");
        document.body.style.overflow = "";
      }
    };
    if (typeof mobileNav.addEventListener === "function") {
      mobileNav.addEventListener("change", onChange);
    } else if (typeof mobileNav.addListener === "function") {
      mobileNav.addListener(onChange);
    }
  }

  function roleLabel(role) {
    return role === "company" ? "Company account" : "Recruiter account";
  }

  function applyUser(user) {
    if (!user) return;
    state.user = user;
    const fullName = user.fullName || [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || "Signed in";
    const role = user.role === "company" ? "company" : "recruiter";

    setText(els.userTile, App.monogram(user.firstName || fullName));
    setText(els.userName, fullName);
    setText(els.userRole, roleLabel(role));

    els.navCompany.hidden = role !== "company";

    setText(els.accountSummaryTile, App.monogram(user.firstName || fullName));
    setText(els.accountSummaryName, fullName);
    setText(els.accountSummaryEmail, user.email || "");
    setText(els.accountSummaryRole, roleLabel(role));
    setText(els.accountSummarySince, user.createdAt ? App.formatDate(user.createdAt) : "");

    const isCompany = role === "company";
    els.accountSummaryCompanyRow.hidden = !isCompany;
    els.accountSummaryWebsiteRow.hidden = !isCompany;
    setText(els.accountSummaryCompany, user.companyName || "Not set");
    if (user.companyWebsite) {
      const link = make("a", "", user.companyWebsite.replace(/^https?:\/\//i, "").replace(/\/$/, ""));
      link.href = user.companyWebsite;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      els.accountSummaryWebsite.replaceChildren(link);
    } else {
      setText(els.accountSummaryWebsite, "Not set");
    }

    els.accountCompanyNameField.hidden = !isCompany;
    els.accountCompanyWebsiteField.hidden = !isCompany;
    els.accountTermsField.hidden = isCompany;

    if (isCompany) {
      els.companySubtitle.textContent =
        "Posting as " + (user.companyName || "your company") + ". Open roles appear in Job leads with a Company post label.";
    }

    els.accountFirstName.value = user.firstName || "";
    els.accountLastName.value = user.lastName || "";
    els.accountEmail.value = user.email || "";
    if (isCompany) {
      els.accountCompanyName.value = user.companyName || "";
      els.accountCompanyWebsite.value = user.companyWebsite || "";
    } else {
      state.account.selectedTerms = Array.isArray(user.searchTerms) ? user.searchTerms.slice() : [];
      if (state.account.categoriesReady) {
        syncAccountTerms();
      }
    }
  }

  function applyTaxonomy() {
    const categories = state.taxonomy.categories;
    const current = els.jobCategoryInput.value;
    const options = [make("option", "", "Choose a category")];
    options[0].value = "";
    categories.forEach((category) => {
      const option = make("option", "", category);
      option.value = category;
      options.push(option);
    });
    els.jobCategoryInput.replaceChildren(...options);
    if (current && categories.includes(current)) els.jobCategoryInput.value = current;
    els.jobTypeInput.replaceChildren();
    state.taxonomy.jobTypes.forEach((type) => {
      const option = make("option", "", type);
      option.value = type;
      els.jobTypeInput.append(option);
    });
    if (state.account.categoriesReady) syncAccountTerms();
  }

  async function loadTaxonomy() {
    if (state.taxonomy.loaded) return state.taxonomy;
    if (state.taxonomy.promise) return state.taxonomy.promise;
    state.taxonomy.loading = true;
    state.taxonomy.promise = App.getCategories()
      .then((data) => {
        const categories = Array.isArray(data.categories) ? data.categories.slice() : [];
        const jobTypes = Array.isArray(data.jobTypes) ? data.jobTypes.slice() : [];
        if (!categories.length) throw new Error("No categories were returned.");
        state.taxonomy.categories = categories;
        state.taxonomy.jobTypes = jobTypes.length ? jobTypes : ["Full-time", "Part-time", "Contract", "Internship", "Temporary", "Freelance"];
        state.taxonomy.loaded = true;
        state.taxonomy.loading = false;
        state.taxonomy.promise = null;
        applyTaxonomy();
        return state.taxonomy;
      })
      .catch((error) => {
        state.taxonomy.loading = false;
        state.taxonomy.promise = null;
        throw error;
      });
    return state.taxonomy.promise;
  }

  function filtersActive() {
    const leads = state.leads;
    return Boolean(leads.q || leads.category || leads.source);
  }

  function buildSkeletonLeads() {
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < 4; index += 1) {
      const card = make("article", "lead-card lead-skeleton");
      card.setAttribute("aria-hidden", "true");
      const tile = make("span", "skeleton-tile");
      const lines = make("span", "skeleton-lines");
      lines.append(make("span", "skeleton-bar is-title"), make("span", "skeleton-bar is-short"));
      card.append(tile, lines);
      fragment.append(card);
    }
    return fragment;
  }

  function setLeadsLoading() {
    els.leadsError.hidden = true;
    els.leadsEmpty.hidden = true;
    els.leadsPager.hidden = true;
    els.leadsCount.textContent = "Loading leads\u2026";
    setText(els.leadsSynced, "");
    els.leadsSynced.removeAttribute("title");
    els.leadList.hidden = false;
    els.leadList.setAttribute("aria-busy", "true");
    els.leadList.replaceChildren(buildSkeletonLeads());
  }

  function renderLeadsError(error) {
    if (handleAuthError(error)) return;
    setText(els.leadsErrorTitle, "Leads did not load");
    setText(
      els.leadsErrorText,
      (error && error.message) || "The job-board service did not answer. Check your connection and try again."
    );
    els.leadsError.hidden = false;
    els.leadsEmpty.hidden = true;
    els.leadsPager.hidden = true;
    els.leadList.hidden = true;
    els.leadList.setAttribute("aria-busy", "false");
    els.leadList.replaceChildren();
    setText(els.leadsCount, "Leads unavailable");
    setText(els.leadsSynced, "");
    els.leadsSynced.removeAttribute("title");
  }

  function populateSelect(select, placeholder, items, selected) {
    const options = [make("option", "", placeholder)];
    options[0].value = "";
    items.forEach((item) => {
      const option = make("option", "", item.label);
      option.value = item.value;
      options.push(option);
    });
    select.replaceChildren(...options);
    select.value = items.some((item) => item.value === selected) ? selected : "";
    return select.value;
  }

  function renderLeadFacets(data) {
    const leads = state.leads;
    const facets = data.facets && typeof data.facets === "object" ? data.facets : {};
    leads.categories = Array.isArray(facets.categories) ? facets.categories : [];
    leads.sources = Array.isArray(facets.sources) ? facets.sources : [];
    leads.category = populateSelect(
      els.categoryFilter,
      "All categories",
      leads.categories.map((item) => ({ value: item.name, label: item.name + " (" + App.formatNumber(item.count) + ")" })),
      leads.category
    );
    leads.source = populateSelect(
      els.sourceFilter,
      "All sources",
      leads.sources.map((item) => ({ value: item.id, label: item.name + " (" + App.formatNumber(item.count) + ")" })),
      leads.source
    );
    leads.filtersReady = true;
  }

  function renderLeadStats(data) {
    const stats = data.stats && typeof data.stats === "object" ? data.stats : {};
    const statuses = Array.isArray(data.boards) ? data.boards : [];
    const totalJobs = typeof stats.totalJobs === "number" ? stats.totalJobs : 0;
    const matched = typeof stats.matchedJobs === "number" ? stats.matchedJobs : state.leads.total;
    const companyJobs = typeof stats.companyJobs === "number" ? stats.companyJobs : 0;
    const online = typeof stats.boardsOnline === "number" ? stats.boardsOnline : statuses.filter((item) => item.ok).length;
    const totalBoards = typeof stats.boardsTotal === "number" ? stats.boardsTotal : statuses.length || 7;
    const offline = statuses.filter((item) => !item.ok).map((item) => item.name);

    setText(els.statTotal, App.formatNumber(totalJobs));
    setText(els.statMatched, App.formatNumber(matched));
    setText(els.statMatchedNote, filtersActive() ? "With current filters" : "Every open role right now");
    setText(els.statCompany, App.formatNumber(companyJobs));
    setText(els.statBoards, online + " of " + totalBoards);
    setText(els.statBoardsNote, offline.length ? "Offline: " + offline.join(", ") : "All boards answering");

    const stamp = stats.lastUpdated || data.generatedAt;
    if (stamp && !Number.isNaN(new Date(stamp).getTime())) {
      const suffix = data.cached ? " from cache" : " from live boards";
      els.leadsSynced.textContent = "Synced " + App.formatRelativeDate(stamp) + suffix;
      els.leadsSynced.title = new Date(stamp).toLocaleString();
    } else {
      els.leadsSynced.textContent = "";
      els.leadsSynced.removeAttribute("title");
    }
  }

  function describeLeadMeta(job) {
    const parts = [job.company, job.location, job.jobType, job.salary].map(cleanText).filter(Boolean);
    return parts.join(", ");
  }

  function buildLeadCard(job, index) {
    const isCompany = job.origin === "company";
    const card = make("article", "lead-card" + (isCompany ? " is-company" : ""));
    card.dataset.index = String(index);

    const tile = make("span", "lead-tile" + (isCompany ? " is-company" : ""), App.monogram(job.company));
    tile.setAttribute("aria-hidden", "true");

    const body = make("div", "lead-body");
    const top = make("div", "lead-top");

    const title = make("h2", "lead-title");
    const href = safeUrl(job.url);
    if (href) {
      const link = make("a", "", job.title || "Untitled role");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.title = "Open the original posting";
      title.append(link);
    } else {
      title.textContent = job.title || "Untitled role";
    }

    const tags = make("div", "lead-tags");
    if (job.category) tags.append(make("span", "tag tag-category", job.category));
    if (isCompany) {
      tags.append(make("span", "tag tag-company", job.source || "Company post"));
    } else if (job.jobType) {
      tags.append(make("span", "tag tag-plain", job.jobType));
    }
    top.append(title, tags);

    const metaText = describeLeadMeta(job);
    const meta = make("p", "lead-meta");
    if (metaText) meta.textContent = metaText;

    const snippetText = cleanText(job.description);
    const snippet = make("p", "lead-snippet", snippetText);
    if (!snippetText) snippet.hidden = true;

    const foot = make("div", "lead-foot");
    foot.append(
      make("span", "lead-source" + (isCompany ? " is-company" : ""), job.source || (isCompany ? "Company post" : "Job board"))
    );
    if (job.postedAt) {
      const date = make("span", "lead-date", App.formatRelativeDate(job.postedAt));
      const full = App.formatDate(job.postedAt, { month: "long", day: "numeric", year: "numeric" });
      if (full) date.title = "Posted " + full;
      foot.append(date);
    }
    const open = make("button", "btn btn-secondary btn-sm lead-open", "Details");
    open.type = "button";
    open.setAttribute("aria-label", "View details for " + (job.title || "this role"));
    foot.append(open);

    body.append(top);
    if (metaText) body.append(meta);
    if (snippetText) body.append(snippet);
    body.append(foot);
    card.append(tile, body);
    return card;
  }

  function renderLeadsSuccess(data) {
    const leads = state.leads;
    const jobs = Array.isArray(data.jobs) ? data.jobs : [];
    leads.jobs = jobs;
    leads.total = typeof data.total === "number" ? data.total : jobs.length;
    leads.page = typeof data.page === "number" ? data.page : leads.page;
    leads.totalPages = typeof data.totalPages === "number" ? data.totalPages : 1;
    leads.limit = typeof data.limit === "number" ? data.limit : LEAD_LIMIT;

    renderLeadStats(data);
    renderLeadFacets(data);

    els.leadsError.hidden = true;
    els.leadList.replaceChildren();
    jobs.forEach((job, index) => {
      els.leadList.append(buildLeadCard(job, index));
    });
    els.leadList.hidden = jobs.length === 0;
    els.leadList.setAttribute("aria-busy", "false");

    const active = filtersActive();
    const heading = els.leadsEmpty.querySelector("h2");
    const copy = els.leadsEmpty.querySelector("p");
    if (jobs.length === 0) {
      if (active) {
        setText(heading, "No leads match those filters");
        setText(copy, "Try a broader search, a different category or another board. New roles arrive as the boards update.");
        els.leadsEmptyClear.hidden = false;
      } else {
        setText(heading, "No open leads right now");
        setText(copy, "The boards answered but returned no open roles. Check back shortly or refresh the boards.");
        els.leadsEmptyClear.hidden = true;
      }
    }
    els.leadsEmpty.hidden = jobs.length !== 0;

    const total = leads.total;
    const label = total === 1 ? "lead" : "leads";
    if (active) {
      const totalJobs = data.stats && typeof data.stats.totalJobs === "number" ? data.stats.totalJobs : 0;
      els.leadsCount.textContent = App.formatNumber(total) + " of " + App.formatNumber(totalJobs) + " " + label + " match";
    } else {
      els.leadsCount.textContent = App.formatNumber(total) + " live " + label;
    }

    if (!total || jobs.length === 0) {
      els.leadsPager.hidden = true;
      els.pagerRange.textContent = "";
    } else {
      const start = (leads.page - 1) * leads.limit + 1;
      const end = Math.min(total, leads.page * leads.limit);
      els.leadsPager.hidden = false;
      els.pagerRange.textContent = "Showing " + App.formatNumber(start) + "\u2013" + App.formatNumber(end) + " of " + App.formatNumber(total) + " " + label;
      els.prevPage.disabled = leads.page <= 1;
      els.nextPage.disabled = leads.page >= leads.totalPages;
    }
  }

  function setRefreshBusy(busy) {
    els.refreshBtn.disabled = busy;
    els.refreshLabel.textContent = busy ? "Refreshing boards\u2026" : "Refresh boards";
  }

  async function loadLeads(options) {
    const opts = options || {};
    const leads = state.leads;
    leads.requestId += 1;
    const requestId = leads.requestId;
    leads.loading = true;
    if (opts.force) setRefreshBusy(true);
    setLeadsLoading();
    try {
      const data = await App.getJobs({
        limit: LEAD_LIMIT,
        page: leads.page,
        q: leads.q,
        category: leads.category,
        source: leads.source,
        refresh: opts.force ? 1 : undefined
      });
      if (requestId !== leads.requestId) return;
      leads.loading = false;
      leads.loaded = true;
      leads.stale = false;
      renderLeadsSuccess(data);
    } catch (error) {
      if (requestId !== leads.requestId) return;
      leads.loading = false;
      renderLeadsError(error);
    } finally {
      if (requestId === leads.requestId) setRefreshBusy(false);
    }
  }

  function resetLeadFilters() {
    const leads = state.leads;
    leads.q = "";
    leads.category = "";
    leads.source = "";
    leads.page = 1;
    els.searchInput.value = "";
    els.categoryFilter.value = "";
    els.sourceFilter.value = "";
  }

  function openLeadDialog(job, trigger) {
    if (!els.leadDialog || !job) return;
    lastLeadTrigger = trigger || null;
    const isCompany = job.origin === "company";
    const title = job.title || "Untitled role";
    const company = job.company || "Company not listed";

    els.leadDialogTile.textContent = App.monogram(job.company);
    els.leadDialogTile.className = "lead-dialog-tile" + (isCompany ? " is-company" : "");
    setText(els.leadDialogTitle, title);
    setText(els.leadDialogCompany, company);

    const tags = [];
    if (job.category) tags.push(make("span", "tag tag-category", job.category));
    if (job.jobType) tags.push(make("span", "tag tag-plain", job.jobType));
    if (isCompany) tags.push(make("span", "tag tag-company", job.source || "Company post"));
    els.leadDialogTags.replaceChildren(...tags);

    setText(els.leadDialogSource, job.source || "Job board");
    setText(els.leadDialogCategory, job.category || "Not listed");
    setText(els.leadDialogLocation, job.location || "Not listed");
    setText(els.leadDialogType, job.jobType || "Not listed");
    setText(els.leadDialogSalary, job.salary || "Not listed");
    const absolute = job.postedAt ? App.formatDate(job.postedAt, { month: "long", day: "numeric", year: "numeric" }) : "";
    const relative = job.postedAt ? App.formatRelativeDate(job.postedAt) : "";
    setText(els.leadDialogPosted, absolute ? absolute + (relative && relative !== absolute ? " (" + relative + ")" : "") : "Not listed");
    setText(els.leadDialogDescription, cleanText(job.description) || "No description was provided for this role.");

    const href = safeUrl(job.url);
    if (href) {
      els.leadDialogLink.href = href;
      els.leadDialogLink.hidden = false;
    } else {
      els.leadDialogLink.removeAttribute("href");
      els.leadDialogLink.hidden = true;
    }

    if (typeof els.leadDialog.showModal === "function") {
      if (!els.leadDialog.open) els.leadDialog.showModal();
    } else {
      els.leadDialog.setAttribute("open", "");
    }
  }

  function closeLeadDialog() {
    if (!els.leadDialog || !els.leadDialog.open) return;
    if (typeof els.leadDialog.close === "function") els.leadDialog.close();
    else els.leadDialog.removeAttribute("open");
  }

  function scrollLeadsTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = els.leadsTitle.getBoundingClientRect().top + window.scrollY - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
  }

  function initLeads() {
    els.filterForm.addEventListener("submit", (event) => {
      event.preventDefault();
      window.clearTimeout(searchTimer);
      state.leads.q = els.searchInput.value.trim();
      state.leads.page = 1;
      loadLeads();
    });

    els.searchInput.addEventListener("input", () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        const value = els.searchInput.value.trim();
        if (value === state.leads.q) return;
        state.leads.q = value;
        state.leads.page = 1;
        loadLeads();
      }, 400);
    });

    els.categoryFilter.addEventListener("change", () => {
      state.leads.category = els.categoryFilter.value;
      state.leads.page = 1;
      loadLeads();
    });

    els.sourceFilter.addEventListener("change", () => {
      state.leads.source = els.sourceFilter.value;
      state.leads.page = 1;
      loadLeads();
    });

    const clear = () => {
      window.clearTimeout(searchTimer);
      resetLeadFilters();
      loadLeads();
    };
    els.clearFilters.addEventListener("click", clear);
    els.leadsEmptyClear.addEventListener("click", clear);
    els.leadsRetry.addEventListener("click", () => loadLeads());

    els.refreshBtn.addEventListener("click", () => {
      if (state.leads.loading) return;
      loadLeads({ force: true });
    });

    els.prevPage.addEventListener("click", () => {
      if (state.leads.page <= 1 || state.leads.loading) return;
      state.leads.page -= 1;
      loadLeads();
      scrollLeadsTop();
    });

    els.nextPage.addEventListener("click", () => {
      if (state.leads.page >= state.leads.totalPages || state.leads.loading) return;
      state.leads.page += 1;
      loadLeads();
      scrollLeadsTop();
    });

    els.leadList.addEventListener("click", (event) => {
      const button = event.target.closest(".lead-open");
      if (!button) return;
      const card = button.closest(".lead-card");
      if (!card) return;
      const job = state.leads.jobs[Number(card.dataset.index)];
      openLeadDialog(job, button);
    });

    if (els.leadDialog) {
      els.leadDialogClose.addEventListener("click", closeLeadDialog);
      els.leadDialogDone.addEventListener("click", closeLeadDialog);
      els.leadDialog.addEventListener("click", (event) => {
        if (event.target === els.leadDialog) closeLeadDialog();
      });
      els.leadDialog.addEventListener("close", () => {
        if (lastLeadTrigger && document.contains(lastLeadTrigger)) lastLeadTrigger.focus();
        lastLeadTrigger = null;
      });
    }
  }

  const jobFieldMap = {
    title: { input: els.jobTitleInput, error: els.jobTitleError, label: "Job title" },
    category: { input: els.jobCategoryInput, error: els.jobCategoryError, label: "Category" },
    jobType: { input: els.jobTypeInput, error: els.jobTypeError, label: "Job type" },
    location: { input: els.jobLocationInput, error: els.jobLocationError, label: "Location" },
    salary: { input: els.jobSalaryInput, error: els.jobSalaryError, label: "Salary" },
    url: { input: els.jobUrlInput, error: els.jobUrlError, label: "Application link" },
    description: { input: els.jobDescriptionInput, error: els.jobDescriptionError, label: "Role description" }
  };
  const jobFieldOrder = ["title", "category", "jobType", "location", "salary", "url", "description"];
  const accountFieldMap = {
    firstName: { input: els.accountFirstName, error: els.accountFirstNameError },
    lastName: { input: els.accountLastName, error: els.accountLastNameError },
    companyName: { input: els.accountCompanyName, error: els.accountCompanyNameError },
    companyWebsite: { input: els.accountCompanyWebsite, error: els.accountCompanyWebsiteError }
  };
  const accountFieldOrder = ["firstName", "lastName", "companyName", "companyWebsite"];

  let companyRequestId = 0;

  function setJobAlert(type, message) {
    if (!message) {
      els.jobAlert.hidden = true;
      els.jobAlertText.textContent = "";
      return;
    }
    els.jobAlert.className = "form-alert is-" + type;
    els.jobAlert.setAttribute("role", type === "error" ? "alert" : "status");
    els.jobAlertText.textContent = message;
    els.jobAlert.hidden = false;
  }

  function setCompanyListAlert(message) {
    window.clearTimeout(state.company.alertTimer);
    if (!message) {
      els.companyListAlert.hidden = true;
      els.companyListAlertText.textContent = "";
      return;
    }
    els.companyListAlertText.textContent = message;
    els.companyListAlert.hidden = false;
    state.company.alertTimer = window.setTimeout(() => {
      els.companyListAlert.hidden = true;
      els.companyListAlertText.textContent = "";
    }, 7000);
  }

  function clearJobErrors() {
    jobFieldOrder.forEach((key) => {
      const target = jobFieldMap[key];
      fieldError(target.input, target.error, "");
    });
  }

  function applyJobErrors(errors) {
    clearJobErrors();
    jobFieldOrder.forEach((key) => {
      if (errors[key]) fieldError(jobFieldMap[key].input, jobFieldMap[key].error, errors[key]);
    });
    const first = firstError(errors, jobFieldOrder);
    if (first && jobFieldMap[first.key]) {
      jobFieldMap[first.key].input.focus();
    } else if (first) {
      setJobAlert("error", first.message);
    }
  }

  function updateJobDescriptionCount() {
    const length = els.jobDescriptionInput.value.length;
    els.jobDescriptionCount.textContent = App.formatNumber(length) + " / 5,000";
    els.jobDescriptionCount.classList.toggle("is-near", length > 4500);
  }

  function resetJobForm(options) {
    const opts = options || {};
    els.jobForm.reset();
    els.jobTypeInput.value = state.taxonomy.jobTypes[0] || "Full-time";
    clearJobErrors();
    updateJobDescriptionCount();
    state.company.editingId = "";
    setText(els.jobFormTitle, "Post a role");
    setText(els.jobFormSubtitle, "Fill in the role details. It appears in Job leads as soon as you publish.");
    setText(els.jobSubmit, "Publish role");
    els.jobCancelEdit.hidden = true;
    if (!opts.keepAlert) setJobAlert("", "");
  }

  function scrollToJobForm() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    els.jobFormPanel.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    window.setTimeout(() => els.jobTitleInput.focus({ preventScroll: true }), reduce ? 0 : 260);
  }

  function fillJobForm(job) {
    state.company.editingId = job.id;
    clearJobErrors();
    setJobAlert("", "");
    els.jobTitleInput.value = job.title || "";
    els.jobCategoryInput.value = job.category || "";
    if (!els.jobCategoryInput.value && job.category) {
      const option = make("option", "", job.category);
      option.value = job.category;
      els.jobCategoryInput.append(option);
      els.jobCategoryInput.value = job.category;
    }
    els.jobTypeInput.value = job.jobType || "Full-time";
    els.jobLocationInput.value = job.location || "";
    els.jobSalaryInput.value = job.salary || "";
    els.jobUrlInput.value = job.url || "";
    els.jobDescriptionInput.value = job.description || "";
    updateJobDescriptionCount();
    setText(els.jobFormTitle, "Edit role");
    setText(els.jobFormSubtitle, "Update the details and save. Changes appear in Job leads right away.");
    setText(els.jobSubmit, "Save changes");
    els.jobCancelEdit.hidden = false;
    els.companyJobList.querySelectorAll(".posting-card").forEach((card) => {
      card.classList.toggle("is-editing", card.dataset.id === job.id);
    });
    scrollToJobForm();
  }

  function validateJob() {
    const errors = {};
    const title = cleanText(els.jobTitleInput.value);
    const category = els.jobCategoryInput.value;
    const jobType = els.jobTypeInput.value;
    const location = cleanText(els.jobLocationInput.value);
    const salary = cleanText(els.jobSalaryInput.value);
    const urlRaw = els.jobUrlInput.value.trim();
    const description = els.jobDescriptionInput.value.trim();

    if (title.length < 2) errors.title = "Enter a job title with at least 2 characters.";
    else if (title.length > 120) errors.title = "Keep the job title under 120 characters.";
    if (!category) {
      errors.category = state.taxonomy.loaded ? "Choose a category from the list." : "Categories have not loaded yet. Use Try again above the form.";
    } else if (state.taxonomy.loaded && !state.taxonomy.categories.includes(category)) {
      errors.category = "Choose a category from the list.";
    }
    if (!jobType) errors.jobType = "Choose a job type from the list.";
    if (location.length > 100) errors.location = "Keep the location under 100 characters.";
    if (salary.length > 80) errors.salary = "Keep the salary under 80 characters.";

    let url = "";
    if (urlRaw) {
      url = normalizeWebsite(urlRaw);
      if (!url) errors.url = URL_HINT;
    }
    if (description.length < 20) {
      errors.description = "Write at least 20 characters so candidates know what the role involves.";
    } else if (description.length > 5000) {
      errors.description = "Keep the description under 5,000 characters.";
    }

    return {
      errors,
      payload: {
        title,
        category,
        jobType,
        location: location || "Remote",
        salary,
        url,
        description
      }
    };
  }

  function buildPostingSkeletons() {
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < 2; index += 1) {
      const card = make("div", "posting-card");
      card.setAttribute("aria-hidden", "true");
      card.append(make("span", "skeleton-bar is-title"), make("span", "skeleton-bar is-short"));
      fragment.append(card);
    }
    return fragment;
  }

  function buildPostingCard(job) {
    const isOpen = job.status === "open";
    const isEditing = state.company.editingId === job.id;
    const isConfirming = state.company.confirmId === job.id;
    const card = make("article", "posting-card" + (isEditing ? " is-editing" : ""));
    card.dataset.id = job.id;

    const top = make("div", "posting-top");
    top.append(make("h3", "posting-title", job.title || "Untitled role"));
    top.append(make("span", "posting-status " + (isOpen ? "is-open" : "is-closed"), isOpen ? "Open" : "Closed"));

    const details = [job.category, job.jobType, job.location, job.salary].map(cleanText).filter(Boolean).join(", ");
    const posted = job.createdAt ? App.formatDate(job.createdAt) : "";
    const metaParts = [];
    if (details) metaParts.push(details + ".");
    if (posted) metaParts.push("Posted " + posted + ".");
    if (isEditing) metaParts.push("Editing now.");
    const meta = make("p", "posting-meta", metaParts.join(" "));

    const descText = cleanText(job.description);
    const desc = make("p", "posting-desc", descText);
    if (!descText) desc.hidden = true;

    const actions = make("div", "posting-actions");
    const editBtn = make("button", "btn btn-secondary btn-sm", "Edit");
    editBtn.type = "button";
    editBtn.dataset.action = "edit";
    editBtn.setAttribute("aria-label", "Edit " + (job.title || "role"));

    const toggleBtn = make("button", "btn btn-secondary btn-sm", isOpen ? "Close role" : "Reopen role");
    toggleBtn.type = "button";
    toggleBtn.dataset.action = isOpen ? "close" : "reopen";
    toggleBtn.setAttribute("aria-label", (isOpen ? "Close " : "Reopen ") + (job.title || "role"));

    const deleteBtn = make("button", "btn btn-danger-soft btn-sm", "Delete");
    deleteBtn.type = "button";
    deleteBtn.dataset.action = "ask-delete";
    deleteBtn.setAttribute("aria-label", "Delete " + (job.title || "role"));

    actions.append(editBtn, toggleBtn, deleteBtn);
    card.append(top, meta, desc, actions);

    if (isConfirming) {
      const confirm = make("div", "posting-confirm");
      confirm.setAttribute("role", "group");
      confirm.setAttribute("aria-label", "Confirm deletion");
      confirm.append(make("p", "", "Delete \u201C" + (job.title || "this role") + "\u201D? This cannot be undone."));
      const confirmActions = make("div", "posting-confirm-actions");
      const confirmBtn = make("button", "btn btn-danger btn-sm", state.company.busy ? "Deleting\u2026" : "Delete role");
      confirmBtn.type = "button";
      confirmBtn.dataset.action = "confirm-delete";
      if (state.company.busy) confirmBtn.disabled = true;
      const cancelBtn = make("button", "btn btn-secondary btn-sm", "Keep role");
      cancelBtn.type = "button";
      cancelBtn.dataset.action = "cancel-delete";
      confirmActions.append(confirmBtn, cancelBtn);
      confirm.append(confirmActions);
      card.append(confirm);
    }

    return card;
  }

  function focusPostingAction(id, action) {
    window.requestAnimationFrame(() => {
      const card = Array.from(els.companyJobList.querySelectorAll(".posting-card")).find((node) => node.dataset.id === id);
      if (!card) return;
      const button = card.querySelector('[data-action="' + action + '"]');
      if (button) button.focus();
    });
  }

  function renderCompanyJobs(options) {
    const opts = options || {};
    const jobs = state.company.jobs;
    const openCount = jobs.filter((job) => job.status === "open").length;
    const closedCount = jobs.filter((job) => job.status === "closed").length;

    setText(els.companyStatOpen, App.formatNumber(openCount));
    setText(els.companyStatClosed, App.formatNumber(closedCount));
    setText(els.companyStatTotal, App.formatNumber(jobs.length));

    els.companyJobsError.hidden = true;
    els.companyJobList.replaceChildren();
    jobs.forEach((job) => {
      els.companyJobList.append(buildPostingCard(job));
    });
    els.companyJobList.hidden = jobs.length === 0;
    els.companyJobList.setAttribute("aria-busy", "false");
    els.companyJobsEmpty.hidden = jobs.length !== 0;

    if (opts.focusAction) {
      const target = typeof opts.focusAction === "string" ? { id: state.company.confirmId || state.company.editingId, action: opts.focusAction } : opts.focusAction;
      focusPostingAction(target.id, target.action);
    }
  }

  function setCompanyJobsLoading() {
    els.companyJobsError.hidden = true;
    els.companyJobsEmpty.hidden = true;
    els.companyJobList.hidden = false;
    els.companyJobList.setAttribute("aria-busy", "true");
    els.companyJobList.replaceChildren(buildPostingSkeletons());
  }

  function renderCompanyJobsError(error) {
    if (handleAuthError(error)) return;
    setText(
      els.companyJobsErrorText,
      (error && error.status === 403 ? "This account cannot manage company postings." : "") ||
        (error && error.message) ||
        "The company desk could not be reached. Check your connection and try again."
    );
    els.companyJobsError.hidden = false;
    els.companyJobList.hidden = true;
    els.companyJobList.setAttribute("aria-busy", "false");
    els.companyJobList.replaceChildren();
    els.companyJobsEmpty.hidden = true;
  }

  async function loadCompanyJobs(options) {
    const opts = options || {};
    companyRequestId += 1;
    const requestId = companyRequestId;
    state.company.loading = true;
    if (!opts.silent) setCompanyJobsLoading();
    try {
      const data = await App.companyJobs();
      if (requestId !== companyRequestId) return;
      state.company.jobs = Array.isArray(data.jobs) ? data.jobs : [];
      state.company.loaded = true;
      state.company.loading = false;
      state.company.stale = false;
      if (state.company.confirmId && !state.company.jobs.some((job) => job.id === state.company.confirmId)) {
        state.company.confirmId = "";
      }
      renderCompanyJobs();
    } catch (error) {
      if (requestId !== companyRequestId) return;
      state.company.loading = false;
      state.company.loaded = true;
      renderCompanyJobsError(error);
    }
  }

  async function prepareCompany() {
    try {
      await loadTaxonomy();
      els.jobMetaAlert.hidden = true;
    } catch (error) {
      els.jobMetaAlert.hidden = false;
    }
    if (!state.company.loaded || state.company.stale) {
      await loadCompanyJobs();
    } else {
      renderCompanyJobs();
    }
  }

  async function setJobStatus(job, status) {
    if (state.company.busy) return;
    state.company.busy = true;
    try {
      await App.updateCompanyJob(job.id, { status });
      state.company.busy = false;
      state.leads.stale = true;
      setCompanyListAlert(
        status === "closed"
          ? "Role closed. It is hidden from Job leads."
          : "Role reopened. It appears in Job leads again."
      );
      await loadCompanyJobs({ silent: true });
      focusPostingAction(job.id, status === "closed" ? "reopen" : "close");
    } catch (error) {
      state.company.busy = false;
      if (handleAuthError(error)) return;
      if (error && error.status === 404) {
        setCompanyListAlert("");
        state.company.stale = true;
        await loadCompanyJobs();
        showBanner("That role no longer exists. Your postings were refreshed.");
        return;
      }
      showBanner((error && error.message) || "The role could not be updated. Try again.", () => setJobStatus(job, status));
    }
  }

  async function deleteCompanyJob(job) {
    if (state.company.busy) return;
    state.company.busy = true;
    const card = Array.from(els.companyJobList.querySelectorAll(".posting-card")).find((node) => node.dataset.id === job.id);
    if (card) {
      const confirmBtn = card.querySelector('[data-action="confirm-delete"]');
      if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.textContent = "Deleting\u2026";
      }
    }
    try {
      await App.deleteCompanyJob(job.id);
      state.company.busy = false;
      state.company.confirmId = "";
      state.leads.stale = true;
      if (state.company.editingId === job.id) resetJobForm();
      setCompanyListAlert("Role deleted.");
      await loadCompanyJobs({ silent: true });
      const nextAction = els.companyJobList.querySelector("button[data-action]");
      if (nextAction) nextAction.focus();
      else els.jobTitleInput.focus();
    } catch (error) {
      state.company.busy = false;
      if (handleAuthError(error)) return;
      if (error && error.status === 404) {
        state.company.confirmId = "";
        setCompanyListAlert("");
        await loadCompanyJobs({ silent: true });
        showBanner("That role was already removed. Your postings were refreshed.");
        return;
      }
      renderCompanyJobs();
      showBanner((error && error.message) || "The role could not be deleted. Try again.", () => deleteCompanyJob(job));
    }
  }

  async function handlePostingAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const card = button.closest(".posting-card");
    if (!card) return;
    const job = state.company.jobs.find((item) => item.id === card.dataset.id);
    if (!job) return;
    const action = button.dataset.action;

    if (action === "edit") {
      fillJobForm(job);
    } else if (action === "close") {
      await setJobStatus(job, "closed");
    } else if (action === "reopen") {
      await setJobStatus(job, "open");
    } else if (action === "ask-delete") {
      state.company.confirmId = job.id;
      renderCompanyJobs({ focusAction: { id: job.id, action: "cancel-delete" } });
    } else if (action === "cancel-delete") {
      state.company.confirmId = "";
      renderCompanyJobs({ focusAction: { id: job.id, action: "ask-delete" } });
    } else if (action === "confirm-delete") {
      await deleteCompanyJob(job);
    }
  }

  async function submitJob(event) {
    event.preventDefault();
    if (state.company.busy) return;
    setJobAlert("", "");
    const result = validateJob();
    if (Object.keys(result.errors).length) {
      applyJobErrors(result.errors);
      return;
    }

    const editingId = state.company.editingId;
    state.company.busy = true;
    els.jobSubmit.disabled = true;
    setText(els.jobSubmit, editingId ? "Saving\u2026" : "Publishing\u2026");
    try {
      const data = editingId
        ? await App.updateCompanyJob(editingId, result.payload)
        : await App.createCompanyJob(result.payload);
      state.company.busy = false;
      els.jobSubmit.disabled = false;
      resetJobForm();
      setJobAlert("success", (data && data.message) || (editingId ? "Role updated." : "Role published. It now appears in job leads."));
      state.leads.stale = true;
      await loadCompanyJobs({ silent: true });
    } catch (error) {
      state.company.busy = false;
      els.jobSubmit.disabled = false;
      setText(els.jobSubmit, editingId ? "Save changes" : "Publish role");
      if (handleAuthError(error)) return;
      if (error && error.errors && Object.keys(error.errors).length) {
        applyJobErrors(error.errors);
      } else if (error && error.field && jobFieldMap[error.field]) {
        fieldError(jobFieldMap[error.field].input, jobFieldMap[error.field].error, error.message);
        jobFieldMap[error.field].input.focus();
      } else {
        setJobAlert("error", (error && error.message) || "The role could not be saved. Try again.");
      }
    }
  }

  function initCompany() {
    els.jobForm.addEventListener("submit", submitJob);
    els.jobCancelEdit.addEventListener("click", () => {
      resetJobForm();
      els.jobTitleInput.focus();
    });
    els.jobDescriptionInput.addEventListener("input", updateJobDescriptionCount);
    jobFieldOrder.forEach((key) => {
      const target = jobFieldMap[key];
      const clear = () => {
        fieldError(target.input, target.error, "");
        if (target.input.tagName === "SELECT") setJobAlert("", "");
      };
      target.input.addEventListener("input", clear);
      target.input.addEventListener("change", clear);
    });
    els.jobMetaRetry.addEventListener("click", async () => {
      els.jobMetaAlert.hidden = true;
      await prepareCompany();
    });
    els.companyJobsRetry.addEventListener("click", () => {
      loadCompanyJobs();
    });
    els.companyJobList.addEventListener("click", handlePostingAction);
    resetJobForm();
  }

  function setAccountAlert(type, message) {
    if (!message) {
      els.accountAlert.hidden = true;
      els.accountAlertText.textContent = "";
      return;
    }
    els.accountAlert.className = "form-alert is-" + type;
    els.accountAlert.setAttribute("role", type === "error" ? "alert" : "status");
    els.accountAlertText.textContent = message;
    els.accountAlert.hidden = false;
  }

  function clearAccountErrors() {
    accountFieldOrder.forEach((key) => {
      const target = accountFieldMap[key];
      fieldError(target.input, target.error, "");
    });
    els.accountTermsError.textContent = "";
  }

  function applyAccountErrors(errors) {
    clearAccountErrors();
    accountFieldOrder.forEach((key) => {
      if (errors[key]) fieldError(accountFieldMap[key].input, accountFieldMap[key].error, errors[key]);
    });
    const mapped = Object.assign({}, errors);
    if (mapped.searchTerms || mapped.search_terms) {
      els.accountTermsError.textContent = mapped.searchTerms || mapped.search_terms;
      delete mapped.searchTerms;
      delete mapped.search_terms;
    }
    const first = firstError(mapped, accountFieldOrder);
    if (first && accountFieldMap[first.key]) {
      accountFieldMap[first.key].input.focus();
      return;
    }
    if (errors.searchTerms || errors.search_terms) {
      const firstChip = els.accountTermsGrid.querySelector('input[name="accountTerms"]');
      if (firstChip) firstChip.focus();
      return;
    }
    const any = firstError(errors, []);
    if (any) setAccountAlert("error", any.message);
  }

  function buildCheckIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.4");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M3 8.5l3.2 3.2L13 4.5");
    svg.append(path);
    return svg;
  }

  function updateAccountTermsCount() {
    const count = state.account.selectedTerms.length;
    els.accountTermsCount.textContent = count + " chosen";
    els.accountTermsCount.classList.toggle("is-valid", count >= MIN_TERMS && count <= MAX_TERMS);
    if (count >= MIN_TERMS && count <= MAX_TERMS) els.accountTermsError.textContent = "";
  }

  function syncAccountTerms() {
    if (!isCompanyUser() && state.taxonomy.loaded) {
      const selected = new Set(state.account.selectedTerms);
      els.accountTermsState.hidden = true;
      els.accountTermsGrid.hidden = false;
      els.accountTermsGrid.replaceChildren();
      state.taxonomy.categories.forEach((category) => {
        const label = make("label", "term-chip");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.name = "accountTerms";
        input.value = category;
        input.checked = selected.has(category);
        const check = make("span", "term-check");
        check.setAttribute("aria-hidden", "true");
        check.append(buildCheckIcon());
        label.append(input, check, make("span", "", category));
        els.accountTermsGrid.append(label);
      });
      updateAccountTermsCount();
    }
  }

  function showAccountTermsLoading() {
    els.accountTermsState.hidden = false;
    els.accountTermsState.className = "terms-state";
    els.accountTermsState.textContent = "Loading categories\u2026";
    els.accountTermsGrid.hidden = true;
    els.accountTermsCount.textContent = "0 chosen";
    els.accountTermsCount.classList.remove("is-valid");
  }

  function showAccountTermsError() {
    els.accountTermsState.hidden = false;
    els.accountTermsState.className = "terms-state is-error";
    const message = make("span", "", "The categories did not load. Check your connection and try again.");
    const retry = make("button", "btn btn-secondary btn-sm", "Try again");
    retry.type = "button";
    retry.addEventListener("click", ensureAccountCategories);
    els.accountTermsState.replaceChildren(message, retry);
    els.accountTermsGrid.hidden = true;
    els.accountTermsCount.textContent = "Unavailable";
    els.accountTermsCount.classList.remove("is-valid");
  }

  async function ensureAccountCategories() {
    if (isCompanyUser()) return;
    if (!state.account.categoriesReady) {
      showAccountTermsLoading();
      try {
        await loadTaxonomy();
      } catch (error) {
        showAccountTermsError();
        return;
      }
      state.account.categoriesReady = true;
    }
    syncAccountTerms();
  }

  function validateAccount() {
    const errors = {};
    const isCompany = isCompanyUser();
    const firstName = cleanText(els.accountFirstName.value);
    const lastName = cleanText(els.accountLastName.value);

    if (!firstName) errors.firstName = "Enter your first name.";
    else if (firstName.length > 60) errors.firstName = "Keep your first name under 60 characters.";
    if (!lastName) errors.lastName = "Enter your last name.";
    else if (lastName.length > 60) errors.lastName = "Keep your last name under 60 characters.";

    const payload = { firstName, lastName };

    if (isCompany) {
      const companyName = cleanText(els.accountCompanyName.value);
      const websiteRaw = els.accountCompanyWebsite.value.trim();
      const website = websiteRaw ? normalizeWebsite(websiteRaw) : "";
      if (companyName.length < 2) errors.companyName = "Enter your company name.";
      else if (companyName.length > 100) errors.companyName = "Keep the company name under 100 characters.";
      if (websiteRaw && !website) errors.companyWebsite = WEBSITE_HINT;
      payload.companyName = companyName;
      payload.companyWebsite = website;
    } else {
      const terms = state.account.selectedTerms.slice();
      if (!state.taxonomy.loaded) {
        errors.searchTerms = "Categories have not loaded yet. Use Try again above the list.";
      } else if (terms.length < MIN_TERMS) {
        errors.searchTerms = "Choose at least 3 search categories. You have chosen " + terms.length + ".";
      } else if (terms.length > MAX_TERMS) {
        errors.searchTerms = "Choose no more than 4 search categories.";
      }
      payload.searchTerms = terms;
    }

    return { errors, payload };
  }

  async function submitAccount(event) {
    event.preventDefault();
    if (state.account.busy) return;
    setAccountAlert("", "");
    const result = validateAccount();
    if (Object.keys(result.errors).length) {
      applyAccountErrors(result.errors);
      return;
    }

    state.account.busy = true;
    els.accountSubmit.disabled = true;
    setText(els.accountSubmit, "Saving\u2026");
    const previousCompany = state.user ? state.user.companyName : "";
    try {
      const user = await App.updateMe(result.payload);
      state.account.busy = false;
      els.accountSubmit.disabled = false;
      setText(els.accountSubmit, "Save changes");
      applyUser(user);
      const companyChanged = isCompanyUser() && previousCompany !== user.companyName;
      if (companyChanged) {
        state.leads.stale = true;
        state.company.stale = true;
        setAccountAlert("success", "Account updated. Your postings now show the new company name.");
      } else {
        setAccountAlert("success", "Account updated.");
      }
    } catch (error) {
      state.account.busy = false;
      els.accountSubmit.disabled = false;
      setText(els.accountSubmit, "Save changes");
      if (handleAuthError(error)) return;
      if (error && error.errors && Object.keys(error.errors).length) {
        applyAccountErrors(error.errors);
      } else if (error && error.field && accountFieldMap[error.field]) {
        fieldError(accountFieldMap[error.field].input, accountFieldMap[error.field].error, error.message);
        accountFieldMap[error.field].input.focus();
      } else {
        setAccountAlert("error", (error && error.message) || "Your changes could not be saved. Try again.");
      }
    }
  }

  function initAccount() {
    els.accountForm.addEventListener("submit", submitAccount);
    accountFieldOrder.forEach((key) => {
      const target = accountFieldMap[key];
      target.input.addEventListener("input", () => {
        fieldError(target.input, target.error, "");
        setAccountAlert("", "");
      });
    });
    els.accountTermsGrid.addEventListener("change", (event) => {
      const target = event.target;
      if (!target || target.name !== "accountTerms") return;
      let selected = Array.from(els.accountTermsGrid.querySelectorAll('input[name="accountTerms"]:checked')).map((input) => input.value);
      if (selected.length > MAX_TERMS) {
        target.checked = false;
        selected = Array.from(els.accountTermsGrid.querySelectorAll('input[name="accountTerms"]:checked')).map((input) => input.value);
        state.account.selectedTerms = selected;
        updateAccountTermsCount();
        els.accountTermsError.textContent = "Choose no more than 4 search categories.";
        return;
      }
      state.account.selectedTerms = selected;
      els.accountTermsError.textContent = "";
      updateAccountTermsCount();
      setAccountAlert("", "");
    });
  }

  function parseRequestedView() {
    const params = new URLSearchParams(window.location.search);
    let raw = (params.get("view") || "").toLowerCase();
    if (!raw && window.location.hash) raw = window.location.hash.replace(/^#/, "").toLowerCase();
    return raw === "leads" || raw === "company" || raw === "account" ? raw : "";
  }

  function resolveView(requested) {
    if (requested === "company" && !isCompanyUser()) return "leads";
    if (requested === "leads" || requested === "account") return requested;
    if (requested === "company") return "company";
    return isCompanyUser() ? "company" : "leads";
  }

  const viewTitles = {
    leads: "Job leads \u2014 Scrapy",
    company: "Company desk \u2014 Scrapy",
    account: "Account \u2014 Scrapy"
  };

  function setView(rawView, options) {
    const opts = options || {};
    const view = resolveView(rawView);
    state.view = view;

    Object.keys(els.views).forEach((key) => {
      els.views[key].hidden = key !== view;
    });
    els.navButtons.forEach((button) => {
      if (button.dataset.view === view) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    document.title = viewTitles[view] || "Dashboard \u2014 Scrapy";

    if (opts.push) {
      try {
        window.history.pushState({ view }, "", "?view=" + view);
      } catch (error) {
        state.view = view;
      }
    }

    closeSidebar(false);

    if (!opts.initial) {
      window.scrollTo(0, 0);
      window.requestAnimationFrame(() => els.dashMain.focus({ preventScroll: true }));
    }

    if (view === "leads") {
      if (!state.leads.loaded || state.leads.stale) loadLeads();
    } else if (view === "company") {
      if (isCompanyUser()) prepareCompany();
    } else if (view === "account") {
      setAccountAlert("", "");
      if (isCompanyUser()) {
        clearAccountErrors();
      } else {
        ensureAccountCategories();
      }
    }
  }

  function signOut() {
    App.Session.clear();
    window.location.assign("signin.html?signedout=1");
  }

  function initNavigation() {
    els.navButtons.forEach((button) => {
      button.addEventListener("click", () => {
        setView(button.dataset.view, { push: true });
      });
    });
    window.addEventListener("popstate", () => {
      setView(parseRequestedView(), { push: false });
    });
    els.signoutBtn.addEventListener("click", signOut);
    els.accountSignout.addEventListener("click", signOut);
    els.dashBannerRetry.addEventListener("click", () => {
      const retry = bannerRetry;
      hideBanner();
      if (retry) retry();
    });
  }

  async function boot() {
    if (cachedUser) applyUser(cachedUser);
    const requested = parseRequestedView();
    setView(resolveView(requested), { initial: true });
    try {
      const user = await App.me();
      state.booted = true;
      applyUser(user);
      const wanted = resolveView(requested);
      if (wanted !== state.view) setView(wanted, { initial: true });
    } catch (error) {
      if (handleAuthError(error)) return;
      showBanner(
        (error && error.message) || "We could not verify your session. Check your connection and try again.",
        boot
      );
    }
  }

  initSidebar();
  initLeads();
  initCompany();
  initAccount();
  initNavigation();
  boot();
})();
