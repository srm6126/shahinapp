(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  const money = (n) =>
    "৳ " +
    (Number(n) || 0).toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const num = (v) => Math.max(0, Number(v) || 0),
    today = () => {
      const d = new Date();
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10);
    };
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const KEY = "shahin_app_data_v2",
    AUTH = "shahin_app_auth_v2",
    UNITS = ["পাতা", "পিস", "কার্টুন", "লিটার", "গ্রাম", "মিলি"];
  const PRODUCT_MASTER = [
    ["স্লাইস ব্রেড", "পাতা"],
    ["স্লাইস কেক", "পাতা"],
    ["ক্রিম বান", "পাতা"],
    ["ফ্রেশ বান", "পাতা"],
    ["স্যান্ডউইচ ব্রেড – ৩০০ গ্রাম", "পিস"],
    ["মিল্ক ব্রেড – ৩০০ গ্রাম", "পিস"],
    ["হোয়াইট ব্রেড – ৪০০ গ্রাম", "পিস"],
    ["হানি লাভ", "পিস"],
    ["বাটার বান", "পাতা"],
    ["মালাই কেক", "পাতা"],
    ["জেলি বান – ৫ টাকা", "পাতা"],
    ["সফট কেক", "পাতা"],
    ["ঘি টোস্ট", "পিস"],
    ["ফ্যামিলি চকোলেট কেক", "পিস"],
    ["ফ্যামিলি ভ্যানিলা কেক", "পিস"],
    ["ড্রাই কেক", "পাতা"],
    ["পটাটোজ – ৫ টাকা", "পাতা"],
    ["চকো ফিল", "পিস"],
    ["চকলেট কোটেড", "পিস"],
    ["পাইনাপেল – ৫ টাকা", "পাতা"],
    ["এনার্জি বিস্কুট – ৫ টাকা", "পাতা"],
    ["এনার্জি বিস্কুট – ১০ টাকা", "পিস"],
    ["লেক্সাস বিস্কুট – ৫ টাকা", "পিস"],
    ["লেক্সাস বিস্কুট", "পিস"],
    ["মামা বিস্কুট", "পিস"],
  ];
  const seedNames = PRODUCT_MASTER.map((p) => p[0]);
  const PRODUCT_ALIASES = {
    "স্যাণ্ডউইচ ব্রেড – ৩০০ গ্রাম": "স্যান্ডউইচ ব্রেড – ৩০০ গ্রাম",
    "মিক্স ব্রেড – ৩০০ গ্রাম": "মিল্ক ব্রেড – ৩০০ গ্রাম",
    "হানি লাড্ডু": "হানি লাভ",
    "তেলিল বান – ৫ টাকা": "জেলি বান – ৫ টাকা",
    পাউটিজ: "পটাটোজ – ৫ টাকা",
    "চকলেট কোটেট": "চকলেট কোটেড",
    পাইনাপেল: "পাইনাপেল – ৫ টাকা",
    "লেমন বিস্কুট – ৫ টাকা": "লেক্সাস বিস্কুট – ৫ টাকা",
  };
  function pmNorm(v) {
    return String(v || "")
      .replace(/[–—−]/g, "-")
      .replace(/s+/g, " ")
      .trim();
  }
  function applyProductMaster() {
    if (!db || !Array.isArray(db.products)) return false;
    const firstRun = !db.pmApplied;
    let changed = false;
    const used = new Set();
    const byName = new Map();
    db.products.forEach((p) => {
      if (p && p.name) byName.set(pmNorm(p.name), p);
    });
    PRODUCT_MASTER.forEach(([name, unit], i) => {
      const keys = [pmNorm(name)];
      Object.keys(PRODUCT_ALIASES).forEach((old) => {
        if (pmNorm(PRODUCT_ALIASES[old]) === pmNorm(name))
          keys.push(pmNorm(old));
      });
      let hit = null;
      for (const k of keys) {
        const c = byName.get(k);
        if (c && !used.has(c)) {
          hit = c;
          break;
        }
      }
      if (!hit) {
        const maxId = db.products.reduce(
          (m, p) => Math.max(m, Number(p.id) || 0),
          0,
        );
        const np = {
          id: maxId + 1,
          name,
          unit,
          buy: 0,
          sell: 0,
          generalStock: 0,
          active: true,
          order: i + 1,
        };
        db.products.push(np);
        byName.set(pmNorm(name), np);
        used.add(np);
        changed = true;
        return;
      }
      used.add(hit);
      if (hit.name !== name) {
        hit.name = name;
        changed = true;
      }
      if (hit.unit !== unit) {
        hit.unit = unit;
        changed = true;
      }
      if (Number(hit.order) !== i + 1) {
        hit.order = i + 1;
        changed = true;
      }
      if (hit.active === false) {
        hit.active = true;
        changed = true;
      }
      if (hit.legacy) {
        delete hit.legacy;
        changed = true;
      }
      if (firstRun && (Number(hit.buy) !== 0 || Number(hit.sell) !== 0)) {
        if (!hit._rateBackup)
          hit._rateBackup = {
            buy: Number(hit.buy) || 0,
            sell: Number(hit.sell) || 0,
          };
        hit.buy = 0;
        hit.sell = 0;
        changed = true;
      }
    });
    db.products.forEach((p, idx) => {
      if (!used.has(p)) {
        if (!p.legacy) {
          p.legacy = true;
          changed = true;
        }
        if (p.active !== false) {
          p.active = false;
          changed = true;
        }
        if (!p.order || Number(p.order) < 1000) {
          p.order = 1000 + idx;
          changed = true;
        }
      }
    });
    if (firstRun) {
      db.pmApplied = 1;
      changed = true;
    }
    if (changed) {
      try {
        save();
      } catch (e) {}
    }
    return changed;
  }
  const MASTER_ADMIN_PIN = "612600";
  const MASTER_ADMIN_MOBILE = "01777127628";
  const fresh = () => ({
    version: 2,
    setup: true,
    adminPin: MASTER_ADMIN_PIN,
    appName: "SHAHIN APP",
    slogan: "Smart Business Solution",
    dealer: { name: "", area: "", pin: "" },
    dealers: {},
    products: PRODUCT_MASTER.map(([name, unit], i) => ({
      id: i + 1,
      name,
      unit,
      buy: 0,
      sell: 0,
      generalStock: 0,
      active: true,
      order: i + 1,
    })),
    dsrs: {},
    dsrStocks: {},
    entries: {},
    expenses: [],
    receipts: [],
    target: 0,
    permissions: {
      view: true,
      edit: true,
      dsrView: true,
      dsrEdit: true,
      products: true,
      stock: true,
      expenses: true,
      reports: true,
      accounts: true,
    },
    companyReceivable: 0,
    companyLedger: [],
    banners: [],
    branding: {
      logo: "",
      loginLogo: "",
      dashLogo: "",
      loadingLogo: "",
      primary: "#0756d9",
      secondary: "#0b3fa8",
      bg: "#f4f7ff",
    },
    adminMobile: MASTER_ADMIN_MOBILE,
    users: {},
    quickActions: [
      { id: "qa_dsr", label: "DSR হিসাব", icon: "♟", go: "dsr", active: true, roles: ["admin", "dealer", "manager"] },
      { id: "qa_products", label: "পণ্য", icon: "▦", go: "products", active: true, roles: ["admin", "dealer", "manager"] },
      { id: "qa_stock", label: "স্টক", icon: "▤", go: "stock", active: true, roles: ["admin", "dealer", "manager"] },
      { id: "qa_accounts", label: "অ্যাকাউন্ট", icon: "♙", go: "accounts", active: true, roles: ["admin", "dealer", "manager"] },
      { id: "qa_challan", label: "চালান", icon: "🧾", go: "challan", active: true, roles: ["admin", "dealer"] },
      { id: "qa_dist", label: "DSR-কে মাল", icon: "🚚", go: "distribution", active: true, roles: ["admin", "dealer"] },
      { id: "qa_reports", label: "রিপোর্ট", icon: "📊", go: "reports", active: true, roles: ["admin", "dealer", "manager", "dsr"] },
      { id: "qa_notebook", label: "খাতা", icon: "📒", go: "notebook", active: true, roles: ["admin", "dealer", "manager"] },
    ],
    summaryCards: [
      { id: "sc_sales", label: "মাসিক বিক্রয়", icon: "📈", metric: "monthSales", go: "reports", color: "c1", active: true },
      { id: "sc_deposit", label: "নগদ জমা", icon: "💵", metric: "monthDeposit", go: "reports", color: "c2", active: true },
      { id: "sc_due", label: "মোট বকেয়া", icon: "↩", metric: "monthDue", go: "reports", color: "c3", active: true },
      { id: "sc_stock", label: "স্টক মূল্য", icon: "📦", metric: "stockValue", go: "stock", color: "c4", active: true },
      { id: "sc_company", label: "কোম্পানির পাওনা", icon: "🏢", metric: "company", go: "accounts", color: "c5", active: true },
      { id: "sc_profit", label: "মোট লাভ", icon: "💰", metric: "profit", go: "reports", color: "c6", active: true },
    ],
    notebooks: [{ id: "nb_default", name: "ব্যক্তিগত খাতা", active: true, notes: [] }],
    opening: {
      done: false,
      date: "",
      stock: {},
      dsrStock: {},
      dues: { company: 0, dealer: 0, dsr: {} },
      note: "",
    },
    stockLog: [],
    companyStock: {},
    dealerOpeningDue: 0,
    rolePerms: {
      dealer: { dashboard: true, dsr: true, products: true, stock: true, accounts: true, intake: true, distribution: true, reports: true, expenses: true, notebook: true, edit: true },
      manager: { dashboard: true, dsr: true, products: true, stock: true, accounts: true, intake: false, distribution: false, reports: true, expenses: true, notebook: true, edit: true },
      dsr: { dashboard: true, dsr: true, products: false, stock: true, accounts: false, intake: false, distribution: false, reports: true, expenses: true, notebook: true, edit: true },
    },
    loginHistory: [],
    wrongPins: [],
    alerts: [],
    session: { idleMinutes: 30 },
    settings: {
      reportTitle: "DSR Daily Statement",
      reportSubtitle: "",
      reportCompany: "আবরার ট্রেডিং কর্পোরেশন",
      signatureName: "SHAHIN",
      signatureImage: "",
      reportLogo: "",
      bannerText: "আপনার ব্যবসা আরও সহজ ও স্মার্ট করুন",
      bannerEnabled: true,
      bannerSeconds: 5,
      manualStockEntry: true,
      apiUrl: "",
      apiKey: "",
      aiApiKey: "",
      reportColumns: true,
      notifications: true,
      scannerEnabled: true,
      aiNote: "স্থানীয় হিসাবভিত্তিক সহায়তা",
      currency: "৳",
      theme: "blue",
      businessName: "",
      reportFooter: "",
    },
  });
  let db = fresh(),
    current = null,
    page = "dashboard",
    selectedDsr = "",
    selectedDate = today(),
    stockTab = "general",
    reportType = "dsr",
    reportFrom = today().slice(0, 8) + "01",
    reportTo = today();
  try {
    const raw = JSON.parse(
      localStorage.getItem(KEY) ||
        localStorage.getItem("shahin_app_data_v1") ||
        "null",
    );
    if (raw) {
      db = { ...fresh(), ...raw };
      db.settings = { ...fresh().settings, ...(raw.settings || {}) };
      db.permissions = { ...fresh().permissions, ...(raw.permissions || {}) };
      db.dsrStocks = db.dsrStocks || {};
      db.dsrs = Array.isArray(db.dsrs)
        ? Object.fromEntries(
            db.dsrs.map((d, i) => [d.id || "legacy_dsr_" + i, d]),
          )
        : db.dsrs || {};
      db.dealers = db.dealers || {};
      if (
        !Object.keys(db.dealers).length &&
        (db.dealer?.pin || raw.dealerPin)
      ) {
        const oldD = {
          name: db.dealer?.name || raw.dealerName || "Dealer",
          area: db.dealer?.area || raw.dealerArea || "",
          pin: db.dealer?.pin || raw.dealerPin,
        };
        db.dealers.dealer_legacy = oldD;
      }
      db.entries = db.entries || {};
      db.companyLedger = Array.isArray(db.companyLedger)
        ? db.companyLedger
        : [];
      db.products = (db.products || []).map((p) => ({
        ...p,
        generalStock: p.generalStock ?? p.stock ?? 0,
        unit: UNITS.includes(p.unit) ? p.unit : "পিস",
      }));
      if (raw.dealerPin && !db.dealer.pin) db.dealer.pin = raw.dealerPin;
      if (raw.dealerName && !db.dealer.name) db.dealer.name = raw.dealerName;
    }
  } catch {}
  applyProductMaster();
  v9Defaults();
  const LOCAL_MIGRATION_KEY = "shahin_precloud_admin_snapshot_v1";
  function migrationSnapshot() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_MIGRATION_KEY) || "null");
    } catch {
      return null;
    }
  }
  function saveMigrationSnapshot(force = false) {
    try {
      if (force || !migrationSnapshot()) {
        localStorage.setItem(
          LOCAL_MIGRATION_KEY,
          JSON.stringify({ savedAt: new Date().toISOString(), data: db }),
        );
      }
    } catch (e) {
      console.warn("Local migration snapshot could not be saved:", e.message);
    }
  }
  function migrationCounts(data) {
    return {
      products: Array.isArray(data?.products) ? data.products.length : 0,
      dsrs: Object.keys(data?.dsrs || {}).length,
      entries: Object.keys(data?.entries || {}).length,
      expenses: Array.isArray(data?.expenses) ? data.expenses.length : 0,
      banners: Array.isArray(data?.banners)
        ? data.banners.length
        : (data?.settings?.banners || []).length,
    };
  }
  function downloadJson(data, name) {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      }),
      a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1200);
  }
  function normalizeCloudData(payload) {
    const raw = payload || {};
    const next = { ...fresh(), ...raw };
    next.settings = { ...fresh().settings, ...(raw.settings || {}) };
    next.permissions = { ...fresh().permissions, ...(raw.permissions || {}) };
    next.dealers = raw.dealers || {};
    next.dsrs = Array.isArray(raw.dsrs)
      ? Object.fromEntries(
          raw.dsrs.map((d, i) => [d.id || "legacy_dsr_" + i, d]),
        )
      : raw.dsrs || {};
    next.dsrStocks = raw.dsrStocks || {};
    next.entries = raw.entries || {};
    next.expenses = Array.isArray(raw.expenses) ? raw.expenses : [];
    next.receipts = Array.isArray(raw.receipts) ? raw.receipts : [];
    next.companyLedger = Array.isArray(raw.companyLedger)
      ? raw.companyLedger
      : [];
    next.products = Array.isArray(raw.products)
      ? raw.products
      : fresh().products;
    next.banners = Array.isArray(raw.banners) ? raw.banners : [];
    v9MergePayload(next, raw);
    return next;
  }
  async function migrateLocalAdminDataToCloud() {
    if (current?.role !== "admin" || cloudRole !== "admin" || !cloudToken)
      throw Error("প্রথমে Cloud PIN দিয়ে Admin হিসেবে লগইন করুন");
    const snap = migrationSnapshot();
    if (!snap?.data)
      throw Error("এই ডিভাইসের পুরোনো Local Data Snapshot পাওয়া যায়নি");
    const counts = migrationCounts(snap.data);
    if (
      !confirm(
        `এই ডিভাইসের আগের Local Admin Data Cloud-এর বর্তমান ডেটা প্রতিস্থাপন করবে।\n\nপণ্য: ${counts.products}\nDSR: ${counts.dsrs}\nহিসাব Entry: ${counts.entries}\nখরচ: ${counts.expenses}\nব্যানার: ${counts.banners}\n\nআগে বর্তমান Cloud ডেটার Backup ডাউনলোড হবে। তারপর Local Data Cloud-এ আপলোড হবে। চালাবেন?`,
      )
    )
      return;
    downloadJson(
      db,
      "shahin-cloud-before-local-migration-" + today() + ".json",
    );
    db = normalizeCloudData(snap.data);
    localStorage.setItem(KEY, JSON.stringify(db));
    clearTimeout(cloudPushTimer);
    cloudDirty = true;
    cloudChangeSeq++;
    await cloudPushNow();
    alert(
      "এই ডিভাইসের পুরোনো Admin Data Cloud-এ আপলোড হয়েছে। অন্য ডিভাইসে একই PIN দিয়ে আবার লগইন করুন।",
    );
    render();
  }
  let cloudCfg = {
      url: "https://nppcwqqdmueztxhkegkj.supabase.co",
      key: "sb_publishable_OUF_WxngGHnhfkvl0IBIhg_3jfrQFy2",
    },
    cloudToken = "",
    cloudRole = "",
    cloudRevision = 0,
    cloudUpdatedAt = "",
    cloudPulling = false,
    cloudWriting = false,
    cloudDirty = false,
    cloudSyncedRevision = 0,
    cloudChangeSeq = 0,
    cloudPushTimer = null,
    cloudPollTimer = null;
  try {
    cloudCfg = {
      ...cloudCfg,
      ...JSON.parse(localStorage.getItem("shahin_cloud_config") || "{}"),
    };
  } catch {}
  function cleanCloudUrl(v) {
    return String(v || "")
      .trim()
      .replace(/\/$/, "");
  }
  async function cloudRpc(name, args = {}) {
    if (!cloudCfg.url || !cloudCfg.key)
      throw Error("Cloud URL ও Publishable/anon key সেট করা হয়নি");
    const r = await fetch(
      cleanCloudUrl(cloudCfg.url) + "/rest/v1/rpc/" + name,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: cloudCfg.key,
          Authorization: "Bearer " + cloudCfg.key,
        },
        body: JSON.stringify(args),
      },
    );
    const t = await r.text();
    let d;
    try {
      d = JSON.parse(t);
    } catch {
      d = t;
    }
    if (!r.ok) throw Error(d?.message || d?.hint || "HTTP " + r.status);
    return d;
  }
  function cloudSetConfig(url, key) {
    cloudCfg = { url: cleanCloudUrl(url), key: String(key || "").trim() };
    localStorage.setItem("shahin_cloud_config", JSON.stringify(cloudCfg));
  }

  /* ---------- Safe multi-device merge (কোনো ডেটা হারাবে না) ---------- */
  function recStamp(x) {
    if (!x || typeof x !== "object") return 0;
    const t = x.updatedAt || x.at || x.createdAt || x.date || "";
    const v = Date.parse(t);
    return Number.isFinite(v) ? v : 0;
  }
  function mergeKeyed(remoteObj, localObj, preferLocal = false) {
    const out = { ...(remoteObj || {}) };
    Object.entries(localObj || {}).forEach(([k, v]) => {
      const r = out[k];
      if (r === undefined || r === null) {
        out[k] = v;
        return;
      }
      if (r && v && typeof r === "object" && typeof v === "object" && !Array.isArray(r) && !Array.isArray(v)) {
        out[k] = { ...r, ...v };
        return;
      }
      if (preferLocal) {
        out[k] = v;
        return;
      }
      out[k] = recStamp(v) >= recStamp(r) ? v : r;
    });
    return out;
  }
  function mergeList(remoteList, localList, preferLocal = false) {
    const out = new Map();
    (Array.isArray(remoteList) ? remoteList : []).forEach((x, i) => {
      const k = x && x.id != null ? String(x.id) : "r" + i;
      out.set(k, x);
    });
    (Array.isArray(localList) ? localList : []).forEach((x, i) => {
      const k = x && x.id != null ? String(x.id) : "l" + i;
      const r = out.get(k);
      if (r === undefined) {
        out.set(k, x);
        return;
      }
      if (r && x && typeof r === "object" && typeof x === "object") {
        out.set(k, { ...r, ...x });
        return;
      }
      out.set(k, preferLocal ? x : recStamp(x) >= recStamp(r) ? x : r);
    });
    return [...out.values()];
  }
  function payloadWeight(x) {
    if (!x) return 0;
    return (
      (Array.isArray(x.products) ? x.products.length : 0) +
      Object.keys(x.entries || {}).length * 2 +
      Object.keys(x.users || {}).length +
      Object.keys(x.dealers || {}).length +
      (Array.isArray(x.expenses) ? x.expenses.length : 0) +
      (Array.isArray(x.banners) ? x.banners.length : 0) +
      Object.keys(x.dsrStocks || {}).length +
      (Array.isArray(x.notebooks) ? x.notebooks.length : 0)
    );
  }
  /* Cloud আর Local — দুই পাশের ডেটা একসাথে রাখা হয়; খালি Local কখনো Cloud মুছতে পারে না */
  function mergeCloudPayload(remoteRaw, localDb) {
    const remote = normalizeCloudData(remoteRaw);
    const local = localDb || {};
    const next = { ...remote, ...local };
    next.settings = { ...(remote.settings || {}), ...(local.settings || {}) };
    next.permissions = { ...(remote.permissions || {}), ...(local.permissions || {}) };
    next.branding = { ...(remote.branding || {}), ...(local.branding || {}) };
    next.opening = { ...(remote.opening || {}), ...(local.opening || {}) };
    next.opening.stock = mergeKeyed((remote.opening || {}).stock, (local.opening || {}).stock);
    next.opening.dsrStock = mergeKeyed((remote.opening || {}).dsrStock, (local.opening || {}).dsrStock);
    next.entries = mergeKeyed(remote.entries, local.entries);
    next.dsrStocks = mergeKeyed(remote.dsrStocks, local.dsrStocks);
    next.companyStock = mergeKeyed(remote.companyStock, local.companyStock);
    next.dealers = mergeKeyed(remote.dealers, local.dealers);
    next.dsr = { ...(remote.dsr || {}), ...(local.dsr || {}) };
    next.users = mergeKeyed(remote.users, local.users, true);
    next.products = mergeList(remote.products, local.products, true);
    next.banners = mergeList(remote.banners, local.banners, true);
    /* খাতা/নোটবুক: Local-এ খাতা থাকলে সেটাই থাকবে, নাহলে Cloud-এর খাতা */
    if (Array.isArray(local.notebooks) && local.notebooks.length) next.notebooks = local.notebooks;
    else next.notebooks = remote.notebooks || [];
    /* অজানা/নতুন key: Local খালি হলে Cloud-এর মান রাখো — কোনো ডেটা হারাবে না */
    Object.keys(remote || {}).forEach((k) => {
      const rv = remote[k];
      const lv = next[k];
      const localEmpty =
        lv === undefined ||
        lv === null ||
        (Array.isArray(lv) && lv.length === 0) ||
        (typeof lv === "object" && !Array.isArray(lv) && Object.keys(lv).length === 0);
      if (localEmpty && rv !== undefined && rv !== null) next[k] = rv;
    });
    next.stockLog = mergeList(remote.stockLog, local.stockLog);
    next.expenses = mergeList(remote.expenses, local.expenses);
    next.receipts = mergeList(remote.receipts, local.receipts);
    next.companyLedger = mergeList(remote.companyLedger, local.companyLedger);
    next.loginHistory = mergeList(remote.loginHistory, local.loginHistory);
    next.wrongPins = mergeList(remote.wrongPins, local.wrongPins);
    next.alerts = mergeList(remote.alerts, local.alerts);
    if (Array.isArray(local.quickActions) && local.quickActions.length) next.quickActions = local.quickActions;
    if (Array.isArray(local.summaryCards) && local.summaryCards.length) next.summaryCards = local.summaryCards;
    return normalizeCloudData(next);
  }
  function cloudStartPolling() {
    clearInterval(cloudPollTimer);
    if (!cloudToken) return;
    cloudPollTimer = setInterval(() => cloudPull(false), 2500);
    if (!cloudStartPolling.hooked) {
      cloudStartPolling.hooked = true;
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) cloudPull(false);
      });
      window.addEventListener("online", () => cloudPull(false));
      window.addEventListener("focus", () => cloudPull(false));
    }
  }
  async function cloudPull(force = false) {
    if (!cloudToken || cloudPulling || cloudWriting || document.hidden) return;
    if (cloudDirty && !force) return;
    const pullSeq = cloudChangeSeq;
    cloudPulling = true;
    try {
      const d = await cloudRpc("shahin_cloud_read", { p_token: cloudToken });
      if (
        d?.payload &&
        Number(d.revision) > cloudRevision &&
        pullSeq === cloudChangeSeq &&
        !cloudDirty
      ) {
        db = normalizeCloudData(d.payload);
        localStorage.setItem(KEY, JSON.stringify(db));
        cloudRevision = Number(d.revision);
        cloudSyncedRevision = cloudRevision;
        cloudUpdatedAt = d.updated_at || "";
        cloudDirty = false;
        if (current) render();
      }
    } catch (e) {
      console.warn("Cloud pull:", e.message);
      const el = $("#cloudStatus");
      if (el) el.textContent = "Cloud read error: " + e.message;
    } finally {
      cloudPulling = false;
    }
  }
  async function cloudPush() {
    if (!cloudToken) return;
    if (cloudPulling || cloudWriting) {
      scheduleCloudPush();
      return;
    }
    cloudWriting = true;
    const seq = cloudChangeSeq;
    try {
      /* অন্য ডিভাইস নতুন কিছু লিখে থাকলে আগে merge — কখনো এক ডিভাইসের ডেটা হারাবে না */
      if (cloudRevision > cloudSyncedRevision) {
        try {
          const remote = await cloudRpc("shahin_cloud_read", { p_token: cloudToken });
          if (remote && remote.payload) {
            db = mergeCloudPayload(remote.payload, db);
            localStorage.setItem(KEY, JSON.stringify(db));
            cloudRevision = Number(remote.revision || cloudRevision);
          }
        } catch (e) {
          console.warn("Cloud merge before write:", e.message);
        }
      }
      const d = await cloudRpc("shahin_cloud_write", {
        p_token: cloudToken,
        p_payload: db,
      });
      cloudRevision = Number(d?.revision || cloudRevision);
      cloudSyncedRevision = cloudRevision;
      cloudUpdatedAt = d?.updated_at || cloudUpdatedAt;
      if (seq === cloudChangeSeq) cloudDirty = false;
      const el = $("#cloudStatus");
      if (el)
        el.textContent =
          "সিঙ্ক সম্পন্ন · Revision " +
          cloudRevision +
          " · " +
          (cloudUpdatedAt || "");
    } catch (e) {
      console.warn("Cloud push:", e.message);
      const el = $("#cloudStatus");
      if (el) el.textContent = "Cloud sync error: " + e.message;
    } finally {
      cloudWriting = false;
      if (cloudDirty) scheduleCloudPush();
    }
  }
  function scheduleCloudPush() {
    if (!cloudToken || cloudSyncedRevision <= 0) return;
    cloudDirty = true;
    cloudChangeSeq++;
    clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(cloudPush, 500);
  }
  async function cloudPushNow() {
    if (!cloudToken || cloudRole !== "admin")
      throw Error(
        "Dealer Account অন্য ডিভাইসে চালু করতে Admin-কে Cloud Login করতে হবে",
      );
    clearTimeout(cloudPushTimer);
    cloudDirty = true;
    cloudChangeSeq++;
    for (let attempt = 0; attempt < 12; attempt++) {
      if (!cloudPulling && !cloudWriting) {
        await cloudPush();
        if (!cloudDirty) return;
      }
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    throw Error(
      "Cloud upload নিশ্চিত করা যায়নি। ইন্টারনেট ও Cloud Sync পরীক্ষা করে আবার চেষ্টা করুন",
    );
  }
  async function syncDealerMutation(action) {
    try {
      await cloudPushNow();
      alert(
        action +
          " এবং Cloud-এ সংরক্ষণ সম্পন্ন হয়েছে। এখন অন্য ডিভাইসে Dealer PIN দিয়ে লগইন করা যাবে।",
      );
      return true;
    } catch (e) {
      alert(
        action +
          " এই ডিভাইসে সংরক্ষিত হয়েছে, কিন্তু Cloud-এ পাঠানো যায়নি। Admin Cloud Login, ইন্টারনেট ও Cloud Sync পরীক্ষা করে Settings থেকে “এখনই Cloud-এ আপলোড” চাপুন।\n\nকারণ: " +
          e.message,
      );
      return false;
    }
  }
  async function cloudPullNow() {
    if (!cloudToken) throw Error("আগে PIN দিয়ে Cloud Login করুন");
    if (
      cloudDirty &&
      !confirm(
        "এই ডিভাইসে সেভ না হওয়া পরিবর্তন Cloud থেকে নামালে বাদ যাবে। চালিয়ে যাবেন?",
      )
    )
      return;
    cloudDirty = false;
    await cloudPull(true);
  }
  async function cloudBootstrap() {
    const pin = $("#loginPin")?.value || MASTER_ADMIN_PIN;
    if (!/^\d{6,12}$/.test(pin)) throw Error("Admin PIN দিন (৬–১২ সংখ্যা)");
    const d = await cloudRpc("shahin_cloud_bootstrap", {
      p_pin: pin,
      p_payload: db,
    });
    if (!d?.token) throw Error(d?.message || "Cloud initialize হয়নি");
    cloudToken = d.token;
    cloudRole = "admin";
    cloudDirty = false;
    sessionStorage.setItem("shahin_cloud_token", cloudToken);
    cloudRevision = Number(d.revision || 1);
    saveAuth({ role: "admin", cloud: true });
    cloudStartPolling();
    return d;
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
      if (!cloudToken) saveMigrationSnapshot(true);
      scheduleCloudPush();
      return true;
    } catch (e) {
      alert(
        "ডেটা সংরক্ষণ করা যায়নি। Browser Storage পূর্ণ হতে পারে। ব্যাকআপ নিন বা ব্যানারের ছবি ছোট করুন।",
      );
      return false;
    }
  }
  function idleLimitMs() {
    const raw = (db.session || {}).idleMinutes;
    const mins = raw === undefined || raw === null || raw === "" ? 30 : Number(raw);
    if (!(mins > 0)) return 0;
    return Math.max(1, Math.min(1440, mins)) * 60 * 1000;
  }
  function readAuth() {
    try {
      const raw = sessionStorage.getItem(AUTH) || localStorage.getItem(AUTH + "_persist");
      return JSON.parse(raw || "null");
    } catch (e) {
      return null;
    }
  }
  function clearAuth() {
    try { sessionStorage.removeItem(AUTH); localStorage.removeItem(AUTH + "_persist"); } catch (e) {}
  }
  function getAuth() {
    try {
      const a = readAuth();
      if (!a) return null;
      const last = Number(a.lastActivity || 0);
      const lim = idleLimitMs();
      if (lim && (!last || Date.now() - last >= lim)) { clearAuth(); return null; }
      return a;
    } catch {
      return null;
    }
  }
  function saveAuth(a) {
    a.lastActivity = Date.now();
    current = a;
    try {
      sessionStorage.setItem(AUTH, JSON.stringify(a));
      localStorage.setItem(AUTH + "_persist", JSON.stringify(a));
    } catch (e) {}
  }
  function touchSession() {
    if (!current) return;
    current.lastActivity = Date.now();
    try {
      sessionStorage.setItem(AUTH, JSON.stringify(current));
      localStorage.setItem(AUTH + "_persist", JSON.stringify(current));
    } catch (e) {}
  }
  function checkSession() {
    if (!current) return;
    const a = getAuth();
    if (!a) {
      current = null;
      $("#app").classList.add("hidden");
      $("#login").classList.remove("hidden");
      $("#loginPin").value = "";
      $("#loginMsg").textContent =
        "নিরাপত্তার কারণে ৩০ মিনিট নিষ্ক্রিয় থাকায় লগআউট হয়েছে।";
      loginMode();
      return;
    }
    current = a;
  }
  try {
    cloudToken =
      sessionStorage.getItem("shahin_cloud_token") ||
      localStorage.getItem("shahin_cloud_token") ||
      "";
  } catch {}
  let pageHistory = [];
  function go(p) {
    if (p === "logout") {
      sessionStorage.removeItem(AUTH);
      localStorage.removeItem(AUTH + "_persist");
      current = null;
      page = "dashboard";
      pageHistory = [];
      history.replaceState({ shahin: true, page: "dashboard" }, "", "#home");
      $("#app").classList.add("hidden");
      $("#login").classList.remove("hidden");
      $("#loginPin").value = "";
      $("#loginMsg").textContent = "";
      loginMode();
      return;
    }
    if (["intake", "distribution"].includes(p) && current?.role !== "admin") {
      alert("মাল গ্রহণ ও DSR-কে মাল প্রদান শুধু Admin করতে পারবেন");
      return;
    }
    if (p === "dsr" && current?.role !== "admin" && !db.permissions.dsrView) {
      alert("আপনার DSR Statement দেখার অনুমতি নেই");
      return;
    }
    if (p === "settings" && current?.role !== "admin") {
      alert("শুধু Admin Settings ব্যবহার করতে পারবেন।");
      return;
    }
    if (
      p === "accounts" &&
      current?.role !== "admin" &&
      !db.permissions.accounts
    ) {
      alert("অ্যাকাউন্ট দেখার অনুমতি নেই");
      return;
    }
    if (
      p === "products" &&
      current?.role !== "admin" &&
      !db.permissions.products
    ) {
      alert("পণ্য দেখার অনুমতি নেই");
      return;
    }
    if (p === "stock" && current?.role !== "admin" && !db.permissions.stock) {
      alert("স্টক দেখার অনুমতি নেই");
      return;
    }
    if (
      p === "expenses" &&
      current?.role !== "admin" &&
      !db.permissions.expenses
    ) {
      alert("খরচ দেখার অনুমতি নেই");
      return;
    }
    if (
      p === "reports" &&
      current?.role !== "admin" &&
      !db.permissions.reports
    ) {
      alert("রিপোর্ট দেখার অনুমতি নেই");
      return;
    }
    if (page !== p) {
      pageHistory.push(page);
      history.pushState(
        { shahin: true, page: p },
        "",
        "#" + encodeURIComponent(p),
      );
    }
    page = p;
    render();
  }
  async function loginLegacy() {
    const pin = $("#loginPin").value.trim(),
      msg = $("#loginMsg");
    if (!/^\d{6,12}$/.test(pin)) {
      msg.textContent = "৬–১২ সংখ্যার PIN লিখুন।";
      return;
    }
    if (cloudCfg.url && cloudCfg.key) {
      if (pin === MASTER_ADMIN_PIN) saveMigrationSnapshot();
      msg.textContent = "Cloud সংযোগ তৈরি হচ্ছে…";
      try {
        const d = await cloudRpc("shahin_cloud_login_pin", { p_pin: pin });
        if (!d?.token || !["admin", "dealer"].includes(d.role))
          throw Error(d?.message || "PIN সঠিক নয়");
        const role = d.role;
        cloudToken = d.token;
        cloudRole = role;
        cloudDirty = false;
        sessionStorage.setItem("shahin_cloud_token", cloudToken);
        cloudRevision = Number(d.revision || 0);
        const state = await cloudRpc("shahin_cloud_read", {
          p_token: cloudToken,
        });
        if (state?.payload) {
          db = normalizeCloudData(state.payload);
          localStorage.setItem(KEY, JSON.stringify(db));
          cloudRevision = Number(state.revision || cloudRevision);
        }
        saveAuth({ role, cloud: true });
        showApp();
        cloudStartPolling();
        return;
      } catch (e) {
        if (pin === MASTER_ADMIN_PIN) {
          cloudToken = "";
          cloudRole = "";
          sessionStorage.removeItem("shahin_cloud_token");
          const cloudProblem =
            /CLOUD_NOT_INITIALIZED|Could not find the function|does not exist|PGRST202|schema cache|PIN incorrect|account not found/i.test(
              e.message,
            );
          msg.textContent = cloudProblem
            ? "প্রথম Cloud setup বাকি বা Cloud Login প্রস্তুত নয়। Admin Local Mode চালু হয়েছে—Settings → Cloud Sync থেকে Initialize করুন।"
            : "Cloud সংযোগ পাওয়া যায়নি। Admin Local Mode চালু হয়েছে; Cloud Sync পরে Settings থেকে চালু করুন।";
          saveAuth({ role: "admin" });
          showApp();
          return;
        }
        msg.textContent = "PIN Login ব্যর্থ: " + e.message;
        return;
      }
    }
    if (pin === MASTER_ADMIN_PIN || pin === db.adminPin) {
      saveAuth({ role: "admin" });
      showApp();
      return;
    }
    const found =
      Object.entries(db.dealers || {}).find(([, d]) => d.pin === pin) ||
      (db.dealer?.pin === pin ? ["dealer_legacy", db.dealer] : null);
    if (found) {
      saveAuth({
        role: "dealer",
        dealerId: found[0],
        dealerName: found[1].name,
      });
      showApp();
    } else
      msg.textContent = "PIN সঠিক নয় অথবা Dealer Account Cloud-এ তৈরি হয়নি।";
  }
  $("#loginBtn").onclick = login;
  $("#loginPin").addEventListener("keydown", (e) => {
    if (e.key === "Enter") login();
  });
  function loginMode() {
    const box = $("#loginBox");
    if (box) box.classList.remove("hidden");
  }
  loginMode();
  history.replaceState({ shahin: true, page: "dashboard" }, "", "#home");
  history.pushState(
    { shahin: true, guard: true, page: "dashboard" },
    "",
    "#app",
  );
  window.addEventListener("popstate", () => {
    if (!current) {
      history.pushState(
        { shahin: true, guard: true, page: "dashboard" },
        "",
        "#app",
      );
      return;
    }
    if (pageHistory.length) {
      page = pageHistory.pop();
      render();
    } else {
      page = "dashboard";
      render();
    }
    history.pushState({ shahin: true, guard: true, page }, "", "#app");
  });
  [
    "pointerdown",
    "keydown",
    "touchstart",
    "click",
    "input",
    "change",
    "scroll",
  ].forEach((ev) =>
    document.addEventListener(
      ev,
      () => {
        if (!document.hidden) touchSession();
      },
      { passive: true },
    ),
  );
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      /* preserve last active timestamp */
    } else checkSession();
  });
  window.addEventListener("pageshow", checkSession);
  window.addEventListener("focus", checkSession);
  const sessionGuard = setInterval(checkSession, 15000);
  $("#scanBtn").onclick = () => go("scanner");
  $("#menuBtn").onclick = () => go("more");
  $("#targetOpen").onclick = () => go("target");
  $("#supportBtn").onclick = () => go("support");
  $$(".bottom-nav button").forEach(
    (b) => (b.onclick = () => go(b.dataset.page)),
  );
  function entryKey(id, date) {
    return id + "_" + date;
  }
  function getEntry(id, date) {
    return db.entries[entryKey(id, date)] || null;
  }
  function previousDue(id, date) {
    const dates = Object.keys(db.entries)
      .filter((k) => k.startsWith(id + "_"))
      .map((k) => k.slice(id.length + 1))
      .filter((d) => d < date)
      .sort();
    return dates.length
      ? sn(db.entries[entryKey(id, dates[dates.length - 1])]?.totalDue)
      : num(db.dsrs[id]?.openingDue);
  }
  function openingFor(id, date, pid) {
    const e = getEntry(id, date);
    if (e && e.opening && e.opening[pid] != null) return num(e.opening[pid]);
    if (e && e.rows && e.rows[pid] && e.rows[pid].prev != null)
      return num(e.rows[pid].prev);
    return num(db.dsrStocks[id]?.[pid]);
  }
  function calcRow(id, date, p) {
    const e = getEntry(id, date) || { rows: {} };
    const r = e.rows?.[p.id] || {};
    const opening = openingFor(id, date, p.id),
      issue = num(r.issue),
      available = opening + issue,
      ret = num(r.ret),
      damage = num(r.damage),
      sale = Math.max(0, available - ret);
    return {
      opening,
      issue,
      available,
      ret,
      damage,
      sale,
      rate: num(p.sell),
      total: sale * num(p.sell),
    };
  }
  function latestDue(f) {
    const m = {};
    Object.entries(db.entries).forEach(([k, e]) => {
      const i = k.lastIndexOf("_"),
        id = k.slice(0, i),
        d = k.slice(i + 1);
      if (f && !f(d)) return;
      if (!m[id] || d > m[id].d) m[id] = { d, v: sn(e.totalDue) };
    });
    return Object.values(m).reduce((s, x) => s + x.v, 0);
  }
  function allStats() {
    const es = Object.values(db.entries),
      sales = es.reduce((s, e) => s + num(e.totalSales), 0),
      deposit = es.reduce((s, e) => s + num(e.deposit), 0),
      due = latestDue(),
      stock = db.products.reduce(
        (s, p) => s + num(p.generalStock) * num(p.buy),
        0,
      ),
      profit = es.reduce((s, e) => s + num(e.profit), 0);
    return {
      sales,
      deposit,
      due,
      stock,
      profit,
      company: num(db.companyReceivable),
    };
  }
  function monthStats() {
    const m = window.dashMonth || today().slice(0, 7),
      es = Object.entries(db.entries)
        .filter(
          ([k]) =>
            k.endsWith("") && k.slice(k.lastIndexOf("_") + 1).startsWith(m),
        )
        .map((x) => x[1]);
    return {
      sales: es.reduce((s, e) => s + num(e.totalSales), 0),
      deposit: es.reduce((s, e) => s + num(e.deposit), 0),
      due: latestDue((d) => d.startsWith(m)),
    };
  }
  function dashboardLegacy() {
    const s = allStats(),
      m = monthStats(),
      dm = window.dashMonth || today().slice(0, 7),
      pct = db.target ? Math.min(100, (m.sales / db.target) * 100) : 0;
    $("#targetPercent").textContent = pct.toFixed(1) + "%";
    const mo = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      mo.push(
        d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"),
      );
    }
    const lab = (k) =>
      new Date(k + "-01T00:00:00").toLocaleDateString("bn-BD", {
        month: "long",
        year: "numeric",
      });
    const cards = [
      ["📈", "মাসিক বিক্রয়", m.sales, "c1", "reports"],
      ["💵", "নগদ জমা", m.deposit, "c2", "reports"],
      ["↩", "মোট বকেয়া", m.due, "c3", "reports"],
      ["📦", "স্টক মূল্য", s.stock, "c4", "stock"],
      ["🏢", "কোম্পানির পাওনা", s.company, "c5", "accounts"],
      ["💰", "মোট লাভ", s.profit, "c6", "reports"],
    ];
    const acts = [
      ["dsr", "♟", "DSR হিসাব"],
      ["products", "▦", "পণ্য"],
      ["stock", "▤", "স্টক"],
      ["accounts", "♙", "অ্যাকাউন্ট"],
      ["challan", "🧾", "চালান"],
      ["distribution", "🚚", "DSR-কে মাল"],
      ["reports", "📊", "রিপোর্ট"],
      ["expenses", "▣", "খরচ"],
    ];
    return `<div class="page dashboard-page premium-dash"><div class="dash-head"><div class="dash-hello"><small>স্বাগতম</small><h2>ড্যাশবোর্ড</h2></div><select id="dashMonth" class="mon-sel">${mo.map((k) => `<option value="${k}" ${k === dm ? "selected" : ""}>${lab(k)}</option>`).join("")}</select></div><div class="cards">${cards.map(([ic, l, v, c, g]) => `<button class="stat ${c}" data-go="${g}"><i>${ic}</i><span class="k">${l}</span><strong>${money(v)}</strong></button>`).join("")}</div><div class="quick-wrap"><div class="sec-title">দ্রুত কাজ</div><div class="quick">${acts.map(([g, ic, l], i) => `<button class="qa qa${i % 8}" data-go="${g}"><span>${ic}</span>${l}</button>`).join("")}</div></div>${bannerHtml()}<div class="progress target-card"><div class="target-top"><b>মাসিক ডিলার টার্গেট</b><em class="pgp">${pct.toFixed(0)}%</em></div><div class="pg3"><span>টার্গেট<br><b>${money(db.target)}</b></span><span>অর্জন<br><b>${money(m.sales)}</b></span><span>বাকি<br><b>${money(Math.max(0, db.target - m.sales))}</b></span></div><div class="bar"><i style="width:${pct}%"></i></div></div></div>`;
  }
  function dsr() {
    const ids = Object.keys(db.dsrs).filter((x) => db.dsrs[x].active !== false),
      id =
        (selectedDsr && db.dsrs[selectedDsr]?.active !== false
          ? selectedDsr
          : ids[0]) || "",
      d = db.dsrs[id],
      e = getEntry(id, selectedDate) || {
        rows: {},
        deposit: 0,
        damageValue: 0,
        opening: {},
      };
    if (id && !selectedDsr) selectedDsr = id;
    const canEdit =
        current?.role === "admin" ||
        (db.permissions.edit && db.permissions.dsrEdit),
      rows = db.products
        .filter((p) => p.active)
        .map((p) => ({ p, ...calcRow(id, selectedDate, p) }));
    const totalSales = rows.reduce((s, r) => s + r.total, 0),
      todayDeposit = num(e.deposit),
      prev =
        e.previousDue != null
          ? sn(e.previousDue)
          : previousDue(id, selectedDate),
      net = Math.max(0, totalSales - num(e.damageValue)),
      todayDue = net - todayDeposit,
      totalDue = prev + todayDue;
    return `<section class="dsr-screen"><div class="dsr-top"><div class="dsr-select-row"><div class="field"><label>DSR নির্বাচন</label><select id="dsrSelect">${ids.length ? ids.map((x) => `<option value="${esc(x)}" ${x === id ? "selected" : ""}>${esc(db.dsrs[x].name)}</option>`).join("") : '<option value="">Account পেজ থেকে DSR তৈরি করুন</option>'}</select></div><div class="field"><label>তারিখ</label><input type="date" id="dsrDate" value="${selectedDate}"></div></div><div class="dsr-identity"><b>DSR: ${d ? esc(d.name) : "নির্বাচন করা হয়নি"}</b><span>এলাকা: ${d ? esc(d.area || "—") : "—"}</span></div></div><div class="dsr-table-scroll"><table class="dsr-table"><thead><tr><th>#</th><th>পণ্যের নাম</th><th>পূর্বের স্টক</th><th>আজকের প্রদান</th><th>সর্বমোট প্রাপ্ত স্টক</th><th>ফেরত</th><th>বিক্রি</th><th>রেট</th><th>মোট দাম</th></tr></thead><tbody>${rows
      .map((r, i) => {
        const raw = e.rows?.[r.p.id] || {};
        return `<tr data-open="${r.opening}" data-rate="${r.rate}"><td>${i + 1}</td><td class="name">${esc(r.p.name)}</td><td>${r.opening}</td><td><input type="number" min="0" step="any" data-id="${r.p.id}" data-k="issue" value="${r.issue}" ${!d || !canEdit ? "disabled" : ""}></td><td class="cAvail">${r.available}</td><td><input type="number" min="0" step="any" data-id="${r.p.id}" data-k="ret" value="${r.ret}" ${!d || !canEdit ? "disabled" : ""}></td><td class="cS">${r.sale}</td><td>${money(r.rate)}</td><td class="cT">${money(r.total)}</td></tr>`;
      })
      .join(
        "",
      )}</tbody></table></div><div class="dsr-bottom" data-prev="${prev}"><div class="dsr-summary-top"><label>ড্যামেজ মূল্য <input id="damageValue" type="number" min="0" value="${num(e.damageValue)}" ${!d || !canEdit ? "disabled" : ""}></label><label>নগদ জমা <input id="deposit" type="number" min="0" value="${todayDeposit}" ${!d || !canEdit ? "disabled" : ""}></label></div><div class="summary-grid compact"><div class="summary">সর্বমোট বিক্রয়<strong id="sumGrossSales">${money(totalSales)}</strong></div><div class="summary">ড্যামেজ বাদে নিট বিক্রয়<strong id="sumSales">${money(net)}</strong></div><div class="summary">আজকের বকেয়া<strong id="sumTodayDue">${money(todayDue)}</strong></div><div class="summary">পূর্বের বকেয়া<strong>${money(prev)}</strong></div><div class="summary total-due">সর্বমোট বকেয়া<strong id="sumTotalDue">${money(totalDue)}</strong></div></div><div class="dsr-actions"><button class="btn primary" id="saveDsr" ${!d || !canEdit ? "disabled" : ""}>হিসাব সংরক্ষণ</button></div></div></section>`;
  }
  function products() {
    const master = db.products
      .filter((p) => !p.legacy)
      .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));
    const legacy = db.products.filter((p) => p.legacy);
    const rc = (v) =>
      num(v) > 0 ? money(v) : '<span class="rate-unset">রেট বসান</span>';
    return `<div class="page"><div class="page-title"><h2>পণ্য ব্যবস্থাপনা</h2><button class="btn success" id="newProduct">+ নতুন পণ্য</button></div><div class="panel"><input id="productSearch" placeholder="পণ্যের নাম খুঁজুন..."></div><div class="table-wrap"><table><thead><tr><th>#</th><th>পণ্যের নাম</th><th>একক</th><th>ক্রয়মূল্য</th><th>বিক্রয়মূল্য</th><th>লাভ</th><th>General Stock</th><th>অ্যাকশন</th></tr></thead><tbody>${master.map((p, i) => `<tr><td>${i + 1}</td><td class="name">${esc(p.name)}</td><td>${esc(p.unit)}</td><td>${rc(p.buy)}</td><td>${rc(p.sell)}</td><td>${num(p.buy) > 0 || num(p.sell) > 0 ? money(num(p.sell) - num(p.buy)) : '<span class="rate-unset">—</span>'}</td><td>${num(p.generalStock)}</td><td><button class="btn" data-editprod="${p.id}">✎</button> <button class="btn danger" data-delprod="${p.id}">×</button></td></tr>`).join("")}</tbody></table></div><div class="notice">মোট পণ্য: ${master.length} টি · একক: পাতা / পিস · প্রতিটি পণ্যের ক্রয় ও বিক্রয় রেট ✎ থেকে বসান</div>${legacy.length ? `<details class="legacy-box"><summary>পুরোনো পণ্য (${legacy.length}) — ডেটা ও লেনদেন সংরক্ষিত</summary><div class="table-wrap"><table><thead><tr><th>নাম</th><th>একক</th><th>স্টক</th><th>অ্যাকশন</th></tr></thead><tbody>${legacy.map((p) => `<tr><td class="name">${esc(p.name)}</td><td>${esc(p.unit)}</td><td>${num(p.generalStock)}</td><td><button class="btn" data-editprod="${p.id}">✎</button></td></tr>`).join("")}</tbody></table></div></details>` : ""}</div>`;
  }
  function stockLegacy() {
    const dsrIds = Object.keys(db.dsrs),
      curDsr = window.stockDsr || dsrIds[0],
      list =
        stockTab === "company"
          ? db.products.map((p) => ({
              p,
              qty: num((db.companyStock || {})[p.id]),
            }))
          : stockTab === "dsr"
            ? db.products.map((p) => ({
                p,
                qty: num(db.dsrStocks[curDsr]?.[p.id]),
              }))
            : db.products.map((p) => ({ p, qty: num(p.generalStock) }));
    return `<div class="page"><h2>স্টক</h2><div class="stock-tabs"><button class="${stockTab === "general" ? "selected" : ""}" data-stocktab="general">General Stock</button><button class="${stockTab === "dsr" ? "selected" : ""}" data-stocktab="dsr">DSR Stock</button><button class="${stockTab === "company" ? "selected" : ""}" data-stocktab="company">Company Central</button></div>${stockTab === "dsr" ? `<div class="field"><label>DSR নির্বাচন</label><select id="stockDsr">${dsrIds.length ? dsrIds.map((id) => `<option value="${id}" ${id === curDsr ? "selected" : ""}>${esc(db.dsrs[id].name)}</option>`).join("") : '<option value="">Account থেকে DSR তৈরি করুন</option>'}</select></div>` : ""}<div class="cards"><div class="stat">মোট পণ্য<strong>${db.products.length}</strong></div><div class="stat">স্টক মূল্য<strong>${money(list.reduce((s, x) => s + x.qty * num(x.p.buy), 0))}</strong></div></div><div class="toolbar"><button class="btn success" data-go="intake">চালান / মাল গ্রহণ</button><button class="btn primary" data-go="distribution">DSR-কে মাল প্রদান</button></div><div class="table-wrap stock-wrap"><table class="stock-table"><thead><tr><th>#</th><th>পণ্যের নাম</th><th>একক</th><th>পরিমাণ</th><th>মোট মূল্য</th></tr></thead><tbody>${list.length ? list.map((x, i) => `<tr><td>${i + 1}</td><td class="name">${esc(x.p.name)}</td><td>${esc(x.p.unit)}</td><td>${x.qty}</td><td>${money(x.qty * num(x.p.buy))}</td></tr>`).join("") : '<tr><td colspan="5">এই স্টকে কোনো পণ্য নেই</td></tr>'}</tbody></table></div><div class="notice">অবিক্রীত ফেরত মাল সংশ্লিষ্ট DSR Stock-এই থাকবে; General Stock-এ স্বয়ংক্রিয়ভাবে ফেরত যাবে না।</div></div>`;
  }
  function accountsLegacy() {
    if (current?.role !== "admin")
      return `<div class="page"><h2>অ্যাকাউন্ট তালিকা</h2><div class="panel"><b>Dealer</b>${
        Object.values(db.dealers || {})
          .map((d) => `<p>${esc(d.name)} · ${esc(d.area || "")}</p>`)
          .join("") || "<p>কোনো Dealer নেই</p>"
      }</div><div class="panel"><b>DSR</b>${
        Object.values(db.dsrs || {})
          .filter((d) => d.active !== false)
          .map((d) => `<p>${esc(d.name)} · ${esc(d.area || "")}</p>`)
          .join("") || "<p>কোনো DSR নেই</p>"
      }</div></div>`;
    return `<div class="page"><h2>অ্যাকাউন্ট ব্যবস্থাপনা</h2><div class="panel"><b>Dealer Account তৈরি</b><p class="muted">শুধু Admin ও Dealer লগইন থাকবে। প্রতিটি Dealer-এর আলাদা PIN থাকবে।</p><div class="field"><label>Dealer নাম</label><input id="dealerName" placeholder="Dealer-এর নাম"></div><div class="field"><label>Mobile Number</label><input id="dealerMobile" inputmode="numeric" maxlength="14" placeholder="01XXXXXXXXX"></div><div class="field"><label>Address</label><input id="dealerArea" placeholder="ঠিকানা / এলাকা"></div><div class="field"><label>PIN (৪–১২ সংখ্যা)</label><input id="dealerPinInput" type="password" inputmode="numeric" maxlength="12" placeholder="PIN"></div><div class="field"><label>Account Status</label><select id="dealerStatus"><option value="active">Active</option><option value="inactive">Inactive</option></select></div><button class="btn primary" id="saveDealer">Dealer Account তৈরি</button><div class="dsr-list">${
      Object.entries(db.dealers || {})
        .map(
          ([id, d]) =>
            `<div class="list-row"><div><b>${esc(d.name)}</b><small>${esc(d.mobile || "মোবাইল নেই")} · ${esc(d.area || "")} · ${d.status === "pending" ? "অনুমোদনের অপেক্ষায়" : (d.active === false || d.status === "inactive") ? "নিষ্ক্রিয়" : "Active"}</small></div><div class="row-actions">${d.status === "pending" ? `<button class="btn success" data-approve-dealer="${esc(id)}">Approve</button>` : ""}<button class="btn" data-editdealer="${esc(id)}">এডিট</button><button class="btn" data-toggledealer="${esc(id)}">${(d.active === false || d.status === "inactive") ? "Activate" : "Disable"}</button><button class="btn danger" data-deldealer="${esc(id)}">মুছুন</button></div></div>`,
        )
        .join("") || '<p class="muted">এখনো Dealer Account তৈরি হয়নি।</p>'
    }</div></div><div class="panel"><b>লগইন পেজ থেকে আসা Dealer আবেদন</b><p class="muted">Dealer নিজে আবেদন করলে Admin এখান থেকে Approve বা Reject করতে পারবেন। Approve করলে সেই মোবাইল ও PIN দিয়ে লগইন করা যাবে।</p><div class="dsr-list">${Object.values(db.users || {}).filter((u) => u.role === "dealer" && (u.status === "pending" || u.status === "rejected")).map((u) => `<div class="list-row"><div><b>${esc(u.name)}</b><small>${esc(u.mobile || "")} · ${u.status === "pending" ? "অনুমোদনের অপেক্ষায়" : "বাতিল"}</small></div><div class="row-actions"><button class="btn success" data-approve-user="${esc(u.id)}">Approve</button><button class="btn danger" data-reject-user="${esc(u.id)}">Reject</button></div></div>`).join("") || '<p class="muted">কোনো অপেক্ষমাণ আবেদন নেই।</p>'}</div></div><div class="panel"><div class="page-title"><b>DSR প্রোফাইল (Login/PIN নেই)</b><button class="btn success" id="addDsrAccount">+ নতুন DSR</button></div><div class="field"><label>DSR নাম</label><input id="dsrName" placeholder="DSR-এর নাম"></div><div class="field"><label>মোবাইল</label><input id="dsrMobile" inputmode="tel" placeholder="মোবাইল নম্বর"></div><div class="field"><label>এলাকা</label><input id="dsrArea" placeholder="এলাকা"></div><div class="field"><label>দৈনিক টার্গেট (৳)</label><input id="dsrDaily" type="number" min="0"></div><div class="field"><label>মাসিক টার্গেট (৳)</label><input id="dsrMonthly" type="number" min="0"></div><div class="dsr-list">${
      Object.entries(db.dsrs)
        .filter(([, d]) => d.active !== false)
        .map(
          ([id, d]) =>
            `<div class="list-row"><div><b>${esc(d.name)}</b><small>${esc(d.area || "")} · ${esc(d.mobile || "")}</small></div><div><button class="btn" data-editdsr="${esc(id)}">এডিট</button> <button class="btn danger" data-deldsr="${esc(id)}">মুছুন</button></div></div>`,
        )
        .join("") || '<p class="muted">এখনো কোনো DSR তৈরি হয়নি।</p>'
    }</div></div></div>`;
  }
  function expense() {
    return `<div class="page"><h2>খরচ</h2><div class="panel"><div class="field"><label>DSR (ঐচ্ছিক)</label><select id="expDsr"><option value="">সাধারণ খরচ</option>${Object.entries(
      db.dsrs,
    )
      .map(([id, d]) => `<option value="${esc(id)}">${esc(d.name)}</option>`)
      .join(
        "",
      )}</select></div><div class="field"><label>খরচের ধরন</label><select id="expType"><option>পরিবহন</option><option>মেরামত</option><option>বেতন</option><option>অন্যান্য</option></select></div><div class="field"><label>টাকার পরিমাণ</label><input type="number" id="expAmount" min="0"></div><div class="field"><label>বিবরণ</label><input id="expNote"></div><button class="btn primary" id="saveExpense">খরচ সংরক্ষণ</button></div><div class="panel">মোট খরচ: <b>${money(db.expenses.reduce((s, e) => s + num(e.amount), 0))}</b></div>${[
      ...db.expenses.entries(),
    ]
      .reverse()
      .map(
        ([i, e]) =>
          `<div class="panel">${esc(e.date)} · ${esc(e.type)} · ${money(e.amount)}<div class="muted">${esc(e.note || "")}</div>${current?.role === "admin" ? `<div class="toolbar"><button class="btn" data-expedit="${i}">এডিট</button><button class="btn danger" data-expdel="${i}">মুছুন</button></div>` : ""}</div>`,
      )
      .join("")}</div>`;
  }
  const settingNames = [
    "ব্যবসা ও কোম্পানির তথ্য",
    "লক্ষ্যমাত্রা ও আর্থিক হিসাব",
    "ব্যবহারকারী ও অনুমতি",
    "পণ্য ও মজুত ব্যবস্থাপনা",
    "হিসাব ও লেনদেন",
    "নকশা ও প্রচার ব্যানার",
    "প্রতিবেদন ও মুদ্রণ",
    "প্রতিবেদন নকশা ও স্বাক্ষর",
    "বিজ্ঞপ্তি ও সহায়তা",
    "তথ্য ও ব্যাকআপ",
    "নিরাপত্তা ও ইতিহাস",
    "অ্যাপ ও সিস্টেম",
    "উন্নত নিয়ন্ত্রণ",
  ];
  function settings() {
    if (current.role !== "admin")
      return '<div class="page"><div class="notice">শুধু Admin Settings ব্যবহার করতে পারবেন।</div></div>';
    return `<div class="page"><div class="page-title"><h2>সেটিংস</h2><span class="pill">Admin Control</span></div><div class="settings-layout"><div class="settings-menu">${settingNames.map((n, i) => `<button class="setting-item ${window.settingIndex === i ? "active" : ""}" data-setting="${i}">${i + 1}. ${n} <span>›</span></button>`).join("")}</div><div class="panel" id="settingDetail">${settingDetail(window.settingIndex ?? 0)}</div></div>${v13SettingsPanels()}</div>`;
  }
  function settingDetailLegacy(i) {
    const s = db.settings;
    let html = "";
    switch (i) {
      case 0:
        html = `<label>অ্যাপের নাম</label><input id="cfgName" value="${esc(db.appName)}"><label>স্লোগান</label><input id="cfgSlogan" value="${esc(db.slogan)}"><label>কোম্পানির পাওনা (৳)</label><input id="cfgCompanyDue" type="number" value="${num(db.companyReceivable)}">`;
        break;
      case 1:
        html = `<label>মাসিক Dealer Target (৳)</label><input id="cfgTarget" type="number" value="${num(db.target)}"><label>মুদ্রা চিহ্ন</label><input id="cfgCurrency" value="${esc(s.currency || "৳")}"><h4>DSR প্রতি টার্গেট (দৈনিক / মাসিক ৳)</h4>${
          Object.entries(db.dsrs)
            .map(
              ([id, d]) =>
                `<label>${esc(d.name)}</label><div class="row"><input type="number" min="0" data-dt="${esc(id)}" value="${num(d.dailyTarget)}" placeholder="দৈনিক"><input type="number" min="0" data-mt="${esc(id)}" value="${num(d.monthlyTarget)}" placeholder="মাসিক"></div>`,
            )
            .join("") ||
          '<p class="muted">Account পেজ থেকে আগে DSR Profile তৈরি করুন।</p>'
        }`;
        break;
      case 2:
        html = `<p>Dealer-এর অনুমতি নিয়ন্ত্রণ করুন। Settings-এ প্রবেশাধিকার সবসময় শুধু Admin-এর থাকবে।</p>${[
          ["view", "সাধারণ হিসাব দেখা"],
          ["edit", "সাধারণ হিসাব সম্পাদনা"],
          ["dsrView", "DSR Statement দেখা"],
          ["dsrEdit", "DSR Statement সম্পাদনা"],
          ["products", "পণ্য দেখা/ব্যবহার"],
          ["stock", "স্টক দেখা"],
          ["expenses", "খরচ দেখা"],
          ["reports", "রিপোর্ট দেখা"],
          ["accounts", "অ্যাকাউন্ট দেখা"],
        ]
          .map(
            ([k, l]) =>
              `<label class="toggle-row">${l}<input type="checkbox" id="perm_${k}" ${db.permissions[k] ? "checked" : ""}></label>`,
          )
          .join("")}`;
        break;
      case 3:
        html = `<p>পণ্যের ইউনিট ও মূল্য Product পেজ থেকে নিয়ন্ত্রণ করুন। অনুমোদিত একক:</p><div class="unit-chips">${UNITS.map((x) => `<span>${x}</span>`).join("")}</div><label>নতুন পণ্যে ডিফল্ট সক্রিয়</label><select id="cfgProductActive"><option value="true">হ্যাঁ</option><option value="false">না</option></select>`;
        break;
      case 4:
        html = `<p>হিসাবের নিয়ম</p><div class="notice">বিক্রয় পরিমাণ = (পূর্বের স্টক + আজকের প্রদান) − ফেরত। Damage Quantity নেই; নিচের Damage Amount শুধু টাকার হিসাবে সর্বমোট বিক্রয় থেকে বাদ হবে। নগদ জমা ও বকেয়া আলাদা হিসাব হবে।</div>${manualHtml()}<h4>ম্যানুয়াল প্রারম্ভিক বকেয়া (প্রথম Entry-র আগে)</h4>${Object.entries(
          db.dsrs,
        )
          .map(
            ([id, d]) =>
              `<label>${esc(d.name)}</label><input type="number" min="0" data-od="${esc(id)}" value="${num(d.openingDue)}">`,
          )
          .join(
            "",
          )}<label>কোম্পানির পাওনা (৳)</label><input id="cfgCompanyDue2" type="number" value="${num(db.companyReceivable)}">`;
        break;
      case 5:
        html = bannerSettings();
        break;
      case 6:
        html = `<label>রিপোর্টের শিরোনাম</label><input id="cfgReportTitle" value="${esc(s.reportTitle || "DSR Statement")}"><label>সাবটাইটেল</label><input id="cfgReportSubtitle" value="${esc(s.reportSubtitle || "")}"><label>কোম্পানির নাম (Header)</label><input id="cfgRepCompany" value="${esc(s.reportCompany || "")}"><label>ঠিকানা</label><input id="cfgRepAddr" value="${esc(s.reportAddress || "")}"><label>মোবাইল/ইমেইল</label><input id="cfgRepPhone" value="${esc(s.reportPhone || "")}"><label>Header নোট</label><input id="cfgRepHead" value="${esc(s.reportHeaderNote || "")}"><label>Footer নোট</label><input id="cfgRepFoot" value="${esc(s.reportFooterNote || "")}"><h4>নতুন কাস্টম রিপোর্ট পেজ</h4><input id="crName" placeholder="রিপোর্টের নাম"><select id="crBase">${[
          ["dsr", "DSR Sales"],
          ["daily", "দৈনিক"],
          ["weekly", "সাপ্তাহিক"],
          ["monthly", "মাসিক"],
          ["product", "পণ্যভিত্তিক"],
          ["deposit", "জমা"],
          ["due", "বকেয়া"],
          ["stock", "স্টক"],
          ["expense", "খরচ"],
          ["profit", "লাভ-ক্ষতি"],
          ["salary", "বেতন"],
        ]
          .map(([v, l]) => `<option value="${v}">${l}</option>`)
          .join(
            "",
          )}</select><input id="crHead" placeholder="এই রিপোর্টের আলাদা Header (ঐচ্ছিক)"><button class="btn success" id="addCustom">+ রিপোর্ট পেজ যোগ</button>${(s.customReports || []).map((c) => `<div class="row"><span>${esc(c.name)} <small>(${esc(c.base)})</small></span><button class="btn" data-cdel="${esc(c.id)}">মুছুন</button></div>`).join("")}`;
        break;
      case 7:
        html = `<label>স্বাক্ষরকারীর নাম (ঐচ্ছিক)</label><input id="cfgSignatureName" value="${esc(s.signatureName || "")}" placeholder="যেমন: MD. Shahin Khan"><label>স্বাক্ষরকারীর পদবি (ঐচ্ছিক)</label><input id="cfgSignatureRole" value="${esc(s.signatureRole || "")}" placeholder="যেমন: Manager / Director / অনুমোদিত স্বাক্ষর"><label>Manager স্বাক্ষর আপলোড</label><input id="cfgSignatureImage" type="file" accept="image/*"><label>রিপোর্ট লোগো আপলোড</label><input id="cfgReportLogo" type="file" accept="image/*"><div class="notice">DSR-এর স্বাক্ষরের জায়গা ফাঁকা থাকবে—হাতে স্বাক্ষরের জন্য।</div>${s.signatureImage ? '<img class="signature-preview" src="' + s.signatureImage + '" alt="Signature">' : ""}${s.reportLogo ? '<img class="signature-preview" src="' + s.reportLogo + '" alt="Report logo">' : ""}`;
        break;
      case 8:
        html = `<label>নোটিফিকেশন</label><select id="cfgNotifications"><option value="true" ${s.notifications ? "selected" : ""}>চালু</option><option value="false" ${!s.notifications ? "selected" : ""}>বন্ধ</option></select><label>সাপোর্ট এজেন্টের নাম</label><input id="cfgAgentName" value="${esc(s.agentName || "Shahin Assistant")}" placeholder="যেমন: Shahin Khan"><label>AI Support-এর পরিচিতি</label><textarea id="cfgAiNote">${esc(s.aiNote || "")}</textarea><h4>Scanner / OCR API</h4><label>API URL</label><input id="cfgScanUrl" value="${esc(s.scannerApiUrl || "")}" placeholder="OCR সার্ভারের Endpoint"><label>API Key</label><input id="cfgScanKey" type="password" value="${esc(s.scannerApiKey || "")}"><div class="notice">OCR আলাদা সেবা। এখন ফাঁকা রাখলেও AI Support চলবে; Scanner চালাতে আলাদা OCR সার্ভার লাগবে।</div><h4>Support AI — Google Gemini</h4><label>Gemini API URL</label><input id="cfgAiUrl" value="${esc(s.aiApiUrl || "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent")}" placeholder="Gemini generateContent URL"><label>Gemini API Key</label><input id="cfgAiKey" type="password" value="${esc(s.aiApiKey || "")}" placeholder="নতুন API Key এখানে দিন"><label>Model</label><input id="cfgAiModel" value="${esc(s.aiModel || "gemini-flash-latest")}" placeholder="gemini-flash-latest"><button class="btn success" id="testGeminiBtn" type="button">Gemini সংযোগ পরীক্ষা</button><p id="geminiTestStatus" class="muted">URL, Key ও Model সংরক্ষণ করে তারপর সংযোগ পরীক্ষা করুন।</p><div class="notice">এই সংস্করণে Gemini-র সরাসরি generateContent Request/Response যুক্ত আছে। API Key এই Browser-এর লোকাল সেটিংসে থাকবে; এটি প্রকাশ্য ওয়েব অ্যাপে পুরোপুরি গোপন থাকে না। আগে প্রকাশিত Key বাতিল করে নতুন Key ব্যবহার করুন।</div>`;
        break;
      case 9:
        html = `<button class="btn primary" id="backupBtn">JSON ব্যাকআপ ডাউনলোড</button><label>ব্যাকআপ পুনরুদ্ধার</label><input id="restoreFile" type="file" accept="application/json"><p class="muted">ব্যাকআপ ফাইল নিরাপদ স্থানে রাখুন। Restore করলে বর্তমান ডেটা প্রতিস্থাপিত হবে।</p>`;
        break;
      case 10:
        html = `<label>Admin PIN (স্থায়ী)</label><input value="612600" readonly><p class="muted">Admin প্রবেশের নির্ধারিত PIN: 612600। এই PIN এই সংস্করণে পরিবর্তনযোগ্য নয়।</p><label>যে Dealer-এর PIN বদলাবেন</label><select id="cfgDealerPinTarget">${
          Object.entries(db.dealers || {})
            .map(
              ([id, d]) => `<option value="${esc(id)}">${esc(d.name)}</option>`,
            )
            .join("") || '<option value="dealer_legacy">Legacy Dealer</option>'
        }</select><label>নতুন Dealer PIN</label><input id="newDealerPin" type="password" inputmode="numeric" placeholder="৬–১২ সংখ্যার PIN"><div class="notice">এই Local build-এ PIN ব্রাউজারের লোকাল ডেটায় থাকে। প্রকাশের আগে সার্ভারভিত্তিক নিরাপদ authentication আবশ্যক।</div>`;
        break;
      case 11:
        html = `<h4>Supabase Multi-device Cloud Sync</h4><label>Supabase Project URL</label><input id="cfgCloudUrl" value="${esc(cloudCfg.url || s.apiUrl || "")}" placeholder="https://xxxx.supabase.co"><label>Publishable / anon key</label><input id="cfgCloudKey" type="password" value="${esc(cloudCfg.key || s.apiKey || "")}" placeholder="sb_publishable_... বা anon key"><div class="notice">প্রথমে নিচের SQL ফাইল Supabase → SQL Editor-এ একবার Run করুন। তারপর URL ও key সংরক্ষণ করে Cloud Initialize চাপুন। অন্য ডিভাইসেও একই ওয়েবসাইট ব্যবহার করুন; Project URL/key এই অ্যাপের সেটিংসে সংরক্ষিত থাকবে।</div><div class="toolbar"><button class="btn success" id="cloudInitBtn" type="button">Cloud Initialize / প্রথম ডেটা আপলোড</button><button class="btn primary" id="cloudUploadNow" type="button">এখনই Cloud-এ আপলোড</button><button class="btn" id="cloudDownloadNow" type="button">Cloud থেকে ডেটা আনুন</button></div><p id="cloudStatus">${cloudToken ? "Cloud session active · revision " + cloudRevision : cloudCfg.url ? "URL/key সংরক্ষিত" : "Cloud সংযোগ হয়নি"}</p><div class="notice">এই ডিভাইসে Cloud Login-এর আগে থাকা Local Data Snapshot: ${(() => {
          const z = migrationSnapshot(),
            c = migrationCounts(z?.data);
          return z
            ? `সময় ${esc(z.savedAt || "—")} · পণ্য ${c.products} · DSR ${c.dsrs} · Entry ${c.entries} · ব্যানার ${c.banners}`
            : "পাওয়া যায়নি";
        })()}</div><div class="toolbar"><button class="btn danger" id="migrateLocalToCloudBtn" type="button">এই ডিভাইসের পুরোনো Local Data Cloud-এ পাঠান</button></div><div class="notice">এই Migration বর্তমান Cloud ডেটা প্রতিস্থাপন করবে; আগে বর্তমান Cloud ডেটার JSON Backup স্বয়ংক্রিয়ভাবে ডাউনলোড হবে। শুধু সেই ডিভাইসে ব্যবহার করুন যেখানে সঠিক পুরোনো Admin ডেটা আছে।</div><div class="notice">সিঙ্ক চালু হলে Admin ও Dealer-এর সংরক্ষিত হিসাব কেন্দ্রীয় ডেটায় আপলোড হবে এবং অন্য ডিভাইসে প্রায় ২.৫ সেকেন্ডের মধ্যে আপডেট দেখা যাবে। একই সময়ে একাধিক ডিভাইসে একই রেকর্ড সম্পাদনা করলে সর্বশেষ Save কার্যকর হবে।</div>`;
        break;
      case 12:
        html =
          monitorHtml() +
          `<label>অ্যাপ থিম</label><select id="cfgTheme"><option value="blue">Blue / White / Green</option></select><label>উন্নত হিসাব নোট</label><textarea id="cfgAdvanced">${esc(s.advancedNote || "")}</textarea><div class="notice">স্টক স্থানান্তর ও DSR হিসাবের নিয়ম পরিবর্তনযোগ্য নয়—এগুলো নির্ধারিত ব্যবসায়িক নিয়ম অনুযায়ী চলছে।</div>`;
        break;
    }
    return `<h3>${i + 1}. ${settingNames[i]}</h3>${html}<div class="toolbar"><button class="btn primary" id="saveSetting">পরিবর্তন সংরক্ষণ</button></div>`;
  }
  function reports() {
    return `<div class="page"><div class="page-title"><h2>বিস্তারিত রিপোর্ট</h2><div class="report-actions"><button class="btn primary" id="printReport">PDF / Print</button><button class="btn" id="pngReport">PNG ছবি</button><button class="btn success" id="whatsappReport">WhatsApp</button></div></div><div class="panel report-filters"><div class="field"><label>রিপোর্টের ধরন</label><select id="reportType">${[["dsr", "DSR Daily Statement"], ["daily", "দৈনিক বিক্রয়"], ["weekly", "সাপ্তাহিক বিক্রয়"], ["monthly", "মাসিক বিক্রয়"], ["product", "পণ্যভিত্তিক বিক্রয়"], ["deposit", "নগদ জমা"], ["due", "বকেয়া রিপোর্ট"], ["stock-general", "General Stock রিপোর্ট"], ["stock-dsr", "DSR Stock রিপোর্ট"], ["stock-total", "সর্বমোট Stock রিপোর্ট"], ["expense", "খরচ রিপোর্ট"], ["profit", "লাভ-ক্ষতি রিপোর্ট"], ["salary", "বেতন রিপোর্ট"], ...(db.settings.customReports || []).map((c) => ["custom:" + c.id, c.name])].map(([v, l]) => `<option value="${v}" ${(window.rawRT || reportType) === v ? "selected" : ""}>${l}</option>`).join("")}</select></div><div class="row"><div class="field"><label>শুরুর তারিখ</label><input type="date" id="reportFrom" value="${reportFrom}"></div><div class="field"><label>শেষ তারিখ</label><input type="date" id="reportTo" value="${reportTo}"></div></div><div class="field"><label>DSR (ঐচ্ছিক)</label><select id="reportDsr"><option value="">সব DSR</option>${Object.entries(
      db.dsrs,
    )
      .map(([id, d]) => `<option value="${esc(id)}">${esc(d.name)}</option>`)
      .join(
        "",
      )}</select></div><button class="btn success" id="runReport">রিপোর্ট দেখুন</button></div><div id="reportResult">${reportResult()}</div></div>`;
  }
  function reportResult() {
    const from = reportFrom,
      to = reportTo,
      filterDsr = $("#reportDsr")?.value || "",
      entries = Object.entries(db.entries).filter(([k]) => {
        const ix = k.lastIndexOf("_"),
          id = k.slice(0, ix),
          date = k.slice(ix + 1);
        return date >= from && date <= to && (!filterDsr || filterDsr === id);
      });
    let rows = [],
      title = "";
    if (reportType === "dsr") {
      title = "DSR Daily Statement";
      const detail = [];
      let gross = 0,
        damage = 0,
        deposit = 0,
        todayDue = 0;
      const dueByDsr = {};
      entries.forEach(([k, e]) => {
        const ix = k.lastIndexOf("_"),
          id = k.slice(0, ix),
          date = k.slice(ix + 1),
          dsrName = db.dsrs[id]?.name || id;
        const products = db.products.filter((p) => p.active !== false);
        products.forEach((p) => {
          const r = e.rows?.[p.id] || {},
            opening = num(e.opening?.[p.id] ?? r.prev ?? 0),
            issue = num(r.issue),
            available = opening + issue,
            ret = Math.min(available, num(r.ret)),
            sold = Math.max(0, available - ret),
            rate = num(p.sell),
            amount = sold * rate;
          if (sold || issue || ret || opening)
            detail.push({
              date,
              dsr: dsrName,
              product: p.name,
              opening,
              issue,
              available,
              ret,
              sold,
              rate: money(rate),
              amount: money(amount),
            });
          gross += amount;
        });
        damage += num(e.damageValue);
        deposit += num(e.deposit);
        todayDue += num(e.todayDue ?? num(e.totalSales) - num(e.deposit));
        if (!dueByDsr[id])
          dueByDsr[id] = { previous: num(e.previousDue), latest: 0, date: "" };
        if (date >= dueByDsr[id].date) {
          dueByDsr[id].latest = num(e.totalDue);
          dueByDsr[id].date = date;
        }
      });
      const prevDue = Object.values(dueByDsr).reduce(
          (a, x) => a + x.previous,
          0,
        ),
        totalDue = Object.values(dueByDsr).reduce((a, x) => a + x.latest, 0),
        net = Math.max(0, gross - damage);
      return `<div class="panel report-output report-detailed" id="printArea" style="--report-watermark:${db.settings.reportLogo ? `url('${db.settings.reportLogo}')` : "url('./icons/icon-512.png')"}">${repHdr()}<h3>${esc(title)}</h3><p>${esc(db.settings.reportSubtitle || "")} ${db.settings.reportSubtitle ? "· " : ""}${from} থেকে ${to}</p><div class="report-total">সর্বমোট বিক্রয়: <b>${money(gross)}</b> · Damage Amount: <b>${money(damage)}</b> · নিট বিক্রয়: <b>${money(net)}</b></div><div class="table-wrap"><table><thead><tr><th>তারিখ</th><th>DSR</th><th>পণ্য</th><th>পূর্বের স্টক</th><th>আজকের প্রদান</th><th>সর্বমোট প্রাপ্ত</th><th>ফেরত</th><th>বিক্রি</th><th>রেট</th><th>মোট টাকা</th></tr></thead><tbody>${detail.map((r) => `<tr><td>${r.date}</td><td>${esc(r.dsr)}</td><td>${esc(r.product)}</td><td>${r.opening}</td><td>${r.issue}</td><td>${r.available}</td><td>${r.ret}</td><td>${r.sold}</td><td>${r.rate}</td><td>${r.amount}</td></tr>`).join("") || `<tr><td colspan="10">এই সময়সীমায় কোনো তথ্য পাওয়া যায়নি।</td></tr>`}</tbody></table></div><div class="report-totals-grid"><div>Damage Amount <b>${money(damage)}</b></div><div>নগদ জমা <b>${money(deposit)}</b></div><div>নিট বিক্রয় <b>${money(net)}</b></div><div>পূর্বের বকেয়া <b>${money(prevDue)}</b></div><div>আজকের বকেয়া <b>${money(todayDue)}</b></div><div>সর্বমোট বকেয়া <b>${money(totalDue)}</b></div></div><p class="muted">${esc(db.settings.reportFooterNote || "")}</p><div class="report-signatures"><div>${db.settings.signatureImage ? `<img src="${db.settings.signatureImage}" alt="Manager signature">` : ""}${db.settings.signatureName ? `<b>${esc(db.settings.signatureName)}</b>` : ""}${db.settings.signatureRole ? `<small>${esc(db.settings.signatureRole)}</small>` : ""}</div><div><div class="blank-sign"></div><b>DSR স্বাক্ষর</b></div></div></div>`;
    }
    if (
      ["stock", "stock-general", "stock-dsr", "stock-total"].includes(
        reportType,
      )
    ) {
      const mode =
        reportType === "stock" ? "all" : reportType.replace("stock-", "");
      title =
        mode === "general"
          ? "General Stock"
          : mode === "dsr"
            ? "DSR Stock"
            : mode === "total"
              ? "সর্বমোট Stock"
              : "General, DSR ও সর্বমোট Stock";
      rows = db.products
        .map((p) => {
          const g = num(p.generalStock),
            d = Object.values(db.dsrStocks).reduce(
              (q, st) => q + num(st?.[p.id]),
              0,
            ),
            qty = mode === "general" ? g : mode === "dsr" ? d : g + d;
          return {
            a: p.name,
            b: p.unit,
            c: qty,
            d: money(qty * num(p.buy)),
            ...(mode === "all" ? { e: "General " + g + " · DSR " + d } : {}),
          };
        })
        .filter((r) => num(r.c) > 0);
    } else if (reportType === "expense") {
      title = "খরচ রিপোর্ট";
      rows = db.expenses
        .filter(
          (e) =>
            e.date >= from &&
            e.date <= to &&
            (!filterDsr || e.dsr === filterDsr),
        )
        .map((e) => ({
          a: e.date,
          b: e.type,
          c: money(e.amount),
          d: e.note || "",
        }));
    } else if (reportType === "salary") {
      title = "বেতন রিপোর্ট";
      rows = db.expenses
        .filter(
          (e) =>
            e.type === "বেতন" &&
            e.date >= from &&
            e.date <= to &&
            (!filterDsr || e.dsr === filterDsr),
        )
        .map((e) => ({
          a: e.date,
          b: e.dsr ? db.dsrs[e.dsr]?.name || "DSR" : "সাধারণ",
          c: money(e.amount),
          d: e.note || "",
        }));
    } else if (reportType === "product") {
      title = "পণ্যভিত্তিক বিক্রয়";
      rows = db.products.map((p) => {
        let qty = 0,
          amount = 0;
        entries.forEach(([k, e]) => {
          const id = k.slice(0, k.lastIndexOf("_"));
          const r = e.rows?.[p.id] || {};
          const q = Math.max(
            0,
            num(e.opening?.[p.id] ?? r.prev) + num(r.issue) - num(r.ret),
          );
          qty += q;
          amount += q * num(p.sell);
        });
        return { a: p.name, b: p.unit, c: qty, d: money(amount) };
      });
    } else {
      title =
        {
          dsr: "DSR Sales Report",
          daily: "দৈনিক বিক্রয়",
          weekly: "সাপ্তাহিক বিক্রয়",
          monthly: "মাসিক বিক্রয়",
          deposit: "নগদ জমা",
          due: "বকেয়া রিপোর্ট",
          profit: "লাভ-ক্ষতি রিপোর্ট",
        }[reportType] || "বিক্রয় রিপোর্ট";
      if (["daily", "weekly", "monthly"].includes(reportType)) {
        const grouped = {};
        entries.forEach(([k, e]) => {
          const ix = k.lastIndexOf("_"),
            date = k.slice(ix + 1);
          let key = date;
          if (reportType === "monthly") key = date.slice(0, 7);
          else if (reportType === "weekly") {
            const dt = new Date(date + "T00:00:00Z");
            const wd = (dt.getUTCDay() + 6) % 7;
            dt.setUTCDate(dt.getUTCDate() - wd);
            key = dt.toISOString().slice(0, 10) + " (সপ্তাহ)";
          }
          grouped[key] = grouped[key] || {
            sales: 0,
            deposit: 0,
            due: 0,
            profit: 0,
          };
          grouped[key].sales += num(e.totalSales);
          grouped[key].deposit += num(e.deposit);
          grouped[key].due += num(e.totalDue);
          grouped[key].profit += num(e.profit);
        });
        rows = Object.entries(grouped)
          .sort()
          .map(([d, v]) => ({
            a: d,
            b: money(v.sales),
            c: money(v.deposit),
            d2: money(v.due),
            e: money(v.profit),
          }));
      } else {
        rows = entries.map(([k, e]) => {
          const ix = k.lastIndexOf("_"),
            id = k.slice(0, ix),
            date = k.slice(ix + 1);
          return {
            a: db.dsrs[id]?.name || id,
            b: date,
            c: money(e.totalSales),
            d: money(e.deposit),
            e: money(e.todayDue),
            f: money(e.totalDue),
            g: money(e.profit),
          };
        });
      }
    }
    const cols = rows.length ? Object.keys(rows[0]) : ["তথ্য"];
    const headerMap = {
      a:
        ["stock", "stock-general", "stock-dsr", "stock-total"].includes(
          reportType,
        ) || reportType === "product"
          ? "পণ্য"
          : reportType === "expense"
            ? "তারিখ"
            : reportType === "salary"
              ? "তারিখ"
              : ["daily", "weekly", "monthly"].includes(reportType)
                ? "তারিখ"
                : "DSR",
      b:
        ["stock", "stock-general", "stock-dsr", "stock-total"].includes(
          reportType,
        ) || reportType === "product"
          ? "একক"
          : reportType === "expense"
            ? "খরচের ধরন"
            : reportType === "salary"
              ? "কর্মী/DSR"
              : ["daily", "weekly", "monthly"].includes(reportType)
                ? "বিক্রয়"
                : "তারিখ",
      c: ["stock", "stock-general", "stock-dsr", "stock-total"].includes(
        reportType,
      )
        ? "পরিমাণ"
        : reportType === "product"
          ? "বিক্রিত পরিমাণ"
          : reportType === "expense" || reportType === "salary"
            ? "টাকা"
            : ["daily", "weekly", "monthly"].includes(reportType)
              ? "জমা"
              : "বিক্রয়",
      d:
        ["stock", "stock-general", "stock-dsr", "stock-total"].includes(
          reportType,
        ) || reportType === "product"
          ? "মোট মূল্য"
          : reportType === "expense" || reportType === "salary"
            ? "বিবরণ"
            : "জমা",
      d2: "মোট বকেয়া",
      e: ["stock"].includes(reportType)
        ? "General + DSR"
        : ["daily", "weekly", "monthly"].includes(reportType)
          ? "লাভ"
          : "আজকের বকেয়া",
      f: "মোট বকেয়া",
      g: "লাভ",
    };
    let total;
    if (reportType === "expense" || reportType === "salary")
      total = rows.reduce(
        (s, r) => s + num(String(r.c || "").replace(/[^0-9.]/g, "")),
        0,
      );
    else if (
      ["stock", "stock-general", "stock-dsr", "stock-total"].includes(
        reportType,
      )
    )
      total = db.products.reduce(
        (s, p) =>
          s +
          (reportType === "stock-general"
            ? num(p.generalStock)
            : reportType === "stock-dsr"
              ? Object.values(db.dsrStocks).reduce(
                  (q, st) => q + num(st?.[p.id]),
                  0,
                )
              : num(p.generalStock) +
                Object.values(db.dsrStocks).reduce(
                  (q, st) => q + num(st?.[p.id]),
                  0,
                )) *
            num(p.buy),
        0,
      );
    else if (reportType === "product")
      total = rows.reduce(
        (s, r) => s + num(String(r.d || "").replace(/[^0-9.]/g, "")),
        0,
      );
    else
      total = entries.reduce(
        (s, [, e]) =>
          s +
          num(
            reportType === "deposit"
              ? e.deposit
              : reportType === "due"
                ? e.totalDue
                : reportType === "profit"
                  ? e.profit
                  : e.totalSales,
          ),
        0,
      );
    return `<div class="panel report-output" id="printArea" style="--report-watermark:${db.settings.reportLogo ? `url('${db.settings.reportLogo}')` : "url('./icons/icon-512.png')"}">${repHdr()}<h3>${esc(title)}</h3><p>${esc(db.settings.reportSubtitle || "")} ${db.settings.reportSubtitle ? "· " : ""}${from} থেকে ${to}</p><div class="report-total">নির্বাচিত রিপোর্টের মোট: <b>${money(total)}</b></div><div class="table-wrap"><table><thead><tr>${cols.map((c) => `<th>${esc(headerMap[c] || c)}</th>`).join("")}</tr></thead><tbody>${
      rows
        .map(
          (r) =>
            `<tr>${Object.values(r)
              .map((v) => `<td>${esc(v)}</td>`)
              .join("")}</tr>`,
        )
        .join("") ||
      `<tr><td colspan="${cols.length}">এই সময়সীমায় কোনো তথ্য পাওয়া যায়নি।</td></tr>`
    }</tbody></table></div><p class="muted">${esc(db.settings.reportFooterNote || "")}</p><div class="report-signatures"><div>${db.settings.signatureImage ? `<img src="${db.settings.signatureImage}" alt="Manager signature">` : ""}${db.settings.signatureName ? `<b>${esc(db.settings.signatureName)}</b>` : ""}${db.settings.signatureRole ? `<small>${esc(db.settings.signatureRole)}</small>` : ""}</div><div><div class="blank-sign"></div><b>DSR স্বাক্ষর</b></div></div></div>`;
  }
  function target() {
    const s = monthStats();
    return `<div class="page"><h2>মাসিক Dealer Target</h2><div class="panel"><label>মাসিক টার্গেট (৳)</label><input type="number" id="targetInput" value="${num(db.target)}"><button class="btn primary" id="saveTarget">সংরক্ষণ</button><p>অর্জন: ${money(s.sales)} · বাকি: ${money(Math.max(0, db.target - s.sales))}</p></div></div>`;
  }
  function supportLegacy() {
    const agent = esc(db.settings.agentName || "Shahin Assistant");
    return `<div class="page support-page"><h2>সাপোর্ট সহকারী</h2><div class="chat-shell"><div class="chat-head"><div class="chat-avatar">✦</div><div><b>${agent}</b><small>SHAHIN APP সহায়তা · অনলাইন</small></div><span class="chat-live">●</span></div><div class="chat-messages" id="chatMessages"><div class="chat-msg bot"><b>${agent}</b><p>আমি ${agent}। আপনার জন্য কী করতে পারি?</p></div>${(db.chatLog || []).slice(-60).map((m) => `<div class="chat-msg ${m.role === "user" ? "user" : "bot"}"><b>${m.role === "user" ? "আপনি" : agent}</b><p>${esc(m.text || "")}</p></div>`).join("")}</div><form class="chat-compose" id="chatForm"><input id="ask" autocomplete="off" placeholder="আপনার প্রশ্ন লিখুন..." aria-label="আপনার প্রশ্ন"><button class="btn primary" id="askBtn" type="submit" aria-label="পাঠান">➤</button></form><details class="panel api-box"><summary><b>API Configuration</b></summary><label>API URL</label><input id="apiUrl" placeholder="https://example.com/api" value="${esc(db.settings.apiUrl || "")}"><label>API Key</label><input id="apiKey" type="password" value="${esc(db.settings.apiKey || "")}"><label>AI Support API Key</label><input id="aiApiKey" type="password" value="${esc(db.settings.aiApiKey || "")}"><label>Supabase URL</label><input id="sbUrl" placeholder="https://xxxx.supabase.co" value="${esc(v13SbCfg().url || "")}"><label>Supabase Anon Key</label><input id="sbKey" type="password" value="${esc(v13SbCfg().key || "")}"><div class="row"><button class="btn primary" data-v9="api-save">Save</button><button class="btn" data-v9="api-test">Test</button></div><p id="apiStatus" class="conn-status">Connection Status: এখনো পরীক্ষা করা হয়নি</p></details><small class="chat-foot">হিসাবের তথ্য অ্যাপে সংরক্ষিত ডেটা থেকে দেখা হয়।</small></div></div>`;
  }
  function more() {
    return `<div class="page"><h2>অন্যান্য</h2><div class="menu-grid">${[
      ["intake", "চালান / মাল গ্রহণ"],
      ["distribution", "DSR-কে মাল প্রদান"],
      ["reports", "রিপোর্ট"],
      ["accounts", "অ্যাকাউন্ট"],
      ["scanner", "স্ক্যানার"],
      ["target", "টার্গেট"],
      ["settings", "সেটিংস"],
      ["logout", "লগআউট"],
    ]
      .map(
        ([p, n]) =>
          `<button class="menu-card" data-go="${p}">${n}<small>খুলতে ক্লিক করুন</small></button>`,
      )
      .join("")}</div></div>`;
  }
  function intake() {
    const month = today().slice(0, 7),
      rows = (db.companyLedger || []).filter(
        (x) => (x.date || "").slice(0, 7) === month,
      ),
      received = rows.reduce((a, x) => a + num(x.receivedAmount), 0),
      paid = rows.reduce((a, x) => a + num(x.paidAmount), 0),
      bal = received - paid;
    return `<div class="page"><h2>চালান → মাল গ্রহণ</h2><div class="panel"><label>পণ্য</label><select id="inProduct">${db.products.map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.unit)})</option>`).join("")}</select><label>চালান পরিমাণ</label><input id="inQty" type="number" min="0"><label>মাল গ্রহণ পরিমাণ</label><input id="receivedQty" type="number" min="0"><label>মাল গ্রহণের মোট মূল্য (৳)</label><input id="receivedAmount" type="number" min="0" value="0"><label>কোম্পানিকে আজ পরিশোধ (৳)</label><input id="companyPaid" type="number" min="0" value="0"><button class="btn primary" id="receive">মাল গ্রহণ সংরক্ষণ</button><p class="muted">মাল গ্রহণের পরিমাণ General Stock-এ যোগ হবে। পণ্যের ক্রয়মূল্য × গৃহীত পরিমাণ থেকে মাল গ্রহণের টাকা হিসাব হবে।</p></div><div class="company-ledger"><h3>কোম্পানির মাসিক হিসাব · ${new Date().toLocaleDateString("bn-BD", { month: "long", year: "numeric" })}</h3><div class="company-ledger-grid"><div>সর্বমোট মাল গ্রহণ<strong>${money(received)}</strong></div><div>কোম্পানিকে পরিশোধ<strong>${money(paid)}</strong></div><div class="company-balance">${bal >= 0 ? "কোম্পানি পাবে" : "আমি পাব"}<strong>${money(Math.abs(bal))}</strong></div></div><small>এ হিসাব নতুন করে সংরক্ষিত লেনদেন থেকে গণনা করা হয়; পুরোনো companyReceivable সেটিং অপরিবর্তিত আছে।</small></div></div>`;
  }
  function distribution() {
    return `<div class="page"><h2>DSR-কে মাল প্রদান</h2><div class="panel"><label>DSR</label><select id="distDsr">${Object.entries(
      db.dsrs,
    )
      .map(([id, d]) => `<option value="${esc(id)}">${esc(d.name)}</option>`)
      .join(
        "",
      )}</select><label>পণ্য</label><select id="distProduct">${db.products.map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.unit)})</option>`).join("")}</select><label>পরিমাণ</label><input id="distQty" type="number" min="0"><button class="btn primary" id="giveStock">প্রদান সংরক্ষণ</button><p class="muted">প্রদান করলে General Stock কমবে এবং DSR Stock বাড়বে।</p></div></div>`;
  }
  function scanner() {
    return `<div class="page"><h2>স্ক্যানার</h2><div class="panel"><input type="file" accept="image/*" capture="environment" id="scanImage"><p class="muted">ক্যামেরা/ছবি থেকে চালান স্ক্যানের প্রস্তুতি।</p><div id="scanOut"></div><div class="notice">OCR API না দিলে স্ক্যান কাজ করবে না (Settings → ৯)। স্ক্যান ফল যাচাই ছাড়া হিসাবে পোস্ট হবে না।</div></div></div>`;
  }

  function img2data(f, max = 900) {
    return new Promise((r) => {
      const i = new Image(),
        u = URL.createObjectURL(f);
      i.onload = () => {
        const k = Math.min(1, max / i.width),
          c = document.createElement("canvas");
        c.width = i.width * k;
        c.height = i.height * k;
        c.getContext("2d").drawImage(i, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        r(c.toDataURL("image/jpeg", 0.7));
      };
      i.onerror = () => r(null);
      i.src = u;
    });
  }
  function bannerSettings() {
    const s = db.settings,
      b = s.banners || [];
    return `<label>ব্যানার চালু</label><select id="cfgBannerEnabled"><option value="true" ${s.bannerEnabled ? "selected" : ""}>ON</option><option value="false" ${!s.bannerEnabled ? "selected" : ""}>OFF</option></select><label>প্রতিটি ব্যানারের সময় (সেকেন্ড)</label><input id="cfgBannerSeconds" type="number" min="1" value="${num(s.bannerSeconds) || 5}"><label>ব্যানার ছবি আপলোড (সর্বোচ্চ ১০টি, এখন ${b.length}টি)</label><input id="bannerFiles" type="file" accept="image/*" multiple ${b.length >= 10 ? "disabled" : ""}>${b.map((x, i) => `<div class="bn-item"><img src="${x.img}" alt="" data-preview="${i}"><label class="qa-act"><input type="checkbox" data-bactive="${i}"${x.active !== false ? " checked" : ""}>সক্রিয়</label><input id="bt${i}" placeholder="লেখা" value="${esc(x.text || "")}"><input id="bl${i}" placeholder="লিংক (https://...)" value="${esc(x.link || "")}"><div class="row"><button class="btn" data-bmove="${i}">↑ আগে</button><button class="btn" data-bdown="${i}">↓ পরে</button><button class="btn danger" data-bdel="${i}">মুছুন</button></div></div>`).join("")}`;
  }
  function bannerList() {
    const s = db.settings || {};
    const fromSettings =
      s.bannerEnabled === false
        ? []
        : (s.banners || [])
            .filter((x) => x.active !== false)
            .map((x) => ({
              img: x.img,
              text: x.text,
              link: x.link,
            }));
    const fromBanners = (db.banners || [])
      .filter((x) => x.active !== false)
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
      .map((x) => ({ img: x.image, text: x.text, link: x.link }));
    return fromSettings.concat(fromBanners).filter((x) => x.img || x.text);
  }
  function bannerHtml() {
    const s = db.settings || {};
    const list = bannerList();
    if (!list.length)
      return `<div class="banner dash-banner">${esc(s.bannerText || "SHAHIN APP")}<br><small>Smart Business Solution</small></div>`;
    return `<div class="bn-wrap dash-banner">${list
      .map((x, i) => {
        const im = x.img
          ? `<img src="${esc(x.img)}" alt="">${x.text ? `<em class="bn-cap">${esc(x.text)}</em>` : ""}`
          : `<span>${esc(x.text || "")}</span>`;
        return `<div class="bn-slide ${i ? "" : "on"}">${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">${im}</a>` : im}</div>`;
      })
      .join("")}</div>`;
  }
  function startBanner() {
    clearInterval(window.bT);
    const el = $$(".bn-slide");
    if (el.length < 2) return;
    let i = 0;
    window.bT = setInterval(
      () => {
        el[i].classList.remove("on");
        i = (i + 1) % el.length;
        el[i].classList.add("on");
      },
      Math.max(1, num(db.settings.bannerSeconds) || 5) * 1000,
    );
  }
  function repCust() {
    return (db.settings.customReports || []).find(
      (c) => "custom:" + c.id === window.rawRT,
    );
  }
  function repHdr() {
    const s = db.settings,
      c = repCust();
    return `${s.reportLogo ? `<img class="report-logo" src="${s.reportLogo}" alt="">` : ""}<div class="rep-hdr"><b>${esc(s.reportCompany || db.appName)}</b><div>${esc([s.reportAddress, s.reportPhone].filter(Boolean).join(" · "))}</div><div>${esc(c?.header || s.reportHeaderNote || "")}</div></div>`;
  }
  function bindExtra() {
    const s = db.settings;
    $("#testGeminiBtn")?.addEventListener("click", async () => {
      const out = $("#geminiTestStatus");
      if (!s.aiApiKey) {
        out.textContent = "আগে Gemini API Key লিখে Settings সংরক্ষণ করুন।";
        return;
      }
      out.textContent = "Gemini-তে পরীক্ষা পাঠানো হচ্ছে…";
      const answer = await aiAsk(
        "শুধু বাংলায় “Gemini সংযোগ সফল” লিখে উত্তর দাও।",
      );
      out.textContent =
        answer && answer.includes("সংযোগ ব্যর্থ")
          ? answer
          : "সংযোগ সফল — " + answer;
    });
    $("#bannerFiles")?.addEventListener("change", async (e) => {
      s.banners = s.banners || [];
      for (const f of [...e.target.files]) {
        if (s.banners.length >= 10) break;
        const d = await img2data(f);
        if (d) s.banners.push({ img: d, text: "", link: "" });
      }
      try {
        save();
      } catch {
        alert("স্টোরেজ পূর্ণ—ছোট ছবি দিন");
        s.banners.pop();
      }
      render();
    });
    $$("[data-bdel]").forEach(
      (b) =>
        (b.onclick = () => {
          if (confirm("ব্যানারটি মুছবেন?")) {
            s.banners.splice(+b.dataset.bdel, 1);
            save();
            render();
          }
        }),
    );
    $$("[data-bmove]").forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.bmove;
          if (i > 0) {
            [s.banners[i - 1], s.banners[i]] = [s.banners[i], s.banners[i - 1]];
            save();
            render();
          }
        }),
    );
    $$("[data-bdown]").forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.bdown;
          if (i < s.banners.length - 1) {
            [s.banners[i + 1], s.banners[i]] = [s.banners[i], s.banners[i + 1]];
            save();
            render();
          }
        }),
    );
    $("#addCustom")?.addEventListener("click", () => {
      const n = $("#crName").value.trim();
      if (!n) return alert("নাম দিন");
      s.customReports = s.customReports || [];
      s.customReports.push({
        id: Date.now().toString(36),
        name: n,
        base: $("#crBase").value,
        header: $("#crHead").value.trim(),
      });
      save();
      render();
    });
    $$("[data-cdel]").forEach(
      (b) =>
        (b.onclick = () => {
          if (confirm("রিপোর্ট পেজ মুছবেন?")) {
            s.customReports = s.customReports.filter(
              (c) => c.id !== b.dataset.cdel,
            );
            save();
            render();
          }
        }),
    );
    $("#scanImage")?.addEventListener("change", async (e) => {
      const f = e.target.files[0],
        o = $("#scanOut");
      if (!f) return;
      if (!s.scannerApiUrl) {
        o.innerHTML =
          '<div class="notice">Settings → ৯-এ Scanner API URL দিন।</div>';
        return;
      }
      o.textContent = "পড়া হচ্ছে...";
      try {
        const fd = new FormData();
        fd.append("image", f);
        const r = await fetch(s.scannerApiUrl, {
          method: "POST",
          headers: s.scannerApiKey
            ? { Authorization: "Bearer " + s.scannerApiKey }
            : {},
          body: fd,
        });
        const t = await r.text();
        o.innerHTML =
          '<label>স্ক্যান ফল (যাচাই করুন—স্বয়ংক্রিয় পোস্ট হবে না)</label><textarea rows="6">' +
          esc(t) +
          "</textarea>";
      } catch (x) {
        o.innerHTML =
          '<div class="notice">API ব্যর্থ: ' + esc(x.message) + "</div>";
      }
    });
  }
  async function aiAskLegacy(question) {
    const s = db.settings || {};
    const key = String(s.aiApiKey || "").trim();
    if (!key) return null;
    if (current.role !== "admin" && !db.permissions.view)
      return "এই তথ্য দেখার অনুমতি নেই।";
    try {
      const st = allStats();
      const model =
        String(s.aiModel || "gemini-flash-latest").trim() ||
        "gemini-flash-latest";
      let endpoint = String(s.aiApiUrl || "").trim();
      if (!endpoint)
        endpoint =
          "https://generativelanguage.googleapis.com/v1beta/models/" +
          encodeURIComponent(model) +
          ":generateContent";
      if (!/\/generateContent(?:\?|$)/i.test(endpoint))
        endpoint =
          endpoint.replace(/\/$/, "") +
          "/v1beta/models/" +
          encodeURIComponent(model) +
          ":generateContent";
      const context = {
        sales: st.sales,
        deposit: st.deposit,
        due: st.due,
        profit: st.profit,
        stock: st.stock,
        role: current.role,
        agent: s.agentName || "Shahin Assistant",
      };
      const prompt = [
        `তুমি ${s.agentName || "Shahin Assistant"}; SHAHIN APP-এর বাংলা সহকারী। সহজ, সংক্ষিপ্ত ও পরিষ্কার বাংলায় উত্তর দেবে।`,
        s.aiNote || "স্থানীয় হিসাবভিত্তিক সহায়তা",
        `ব্যবহারকারীর ভূমিকা: ${current.role}.`,
        `অ্যাপের বর্তমান সারাংশ (টাকা ৳): ${JSON.stringify(context)}.`,
        "হিসাবসংক্রান্ত উত্তর দিলে শুধু দেওয়া সারাংশের ভিত্তিতে বলবে; অজানা তথ্য বানাবে না।",
        `প্রশ্ন: ${question}`,
      ].join("\n\n");
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
        }),
      });
      const raw = await r.text();
      let d = {};
      try {
        d = JSON.parse(raw);
      } catch {
        d = { raw };
      }
      if (!r.ok) {
        const detail = d?.error?.message || d?.message || "HTTP " + r.status;
        throw Error(detail);
      }
      const answer = (d?.candidates || [])
        .flatMap((c) => c?.content?.parts || [])
        .map((p) => p.text || "")
        .filter(Boolean)
        .join("\n")
        .trim();
      if (!answer)
        throw Error(
          d?.promptFeedback?.blockReason || "Gemini কোনো লেখা ফেরত দেয়নি",
        );
      return answer;
    } catch (x) {
      return "Gemini API সংযোগ ব্যর্থ: " + x.message;
    }
  }

  const sn = (v) => Number(v) || 0;
  function audit(a) {
    db.audit = db.audit || [];
    db.audit.push({
      t: new Date().toISOString(),
      who: current?.role || "-",
      a,
    });
    if (db.audit.length > 500) db.audit.shift();
  }
  function recalcChain(id) {
    let prev = num(db.dsrs[id]?.openingDue);
    Object.keys(db.entries)
      .filter((k) => k.startsWith(id + "_"))
      .sort((x, y) =>
        x.slice(id.length + 1) < y.slice(id.length + 1) ? -1 : 1,
      )
      .forEach((k) => {
        const e = db.entries[k];
        e.previousDue = prev;
        e.todayDue = sn(e.totalSales) - num(e.deposit);
        e.totalDue = prev + e.todayDue;
        prev = e.totalDue;
      });
  }
  function manualHtml() {
    const ds = Object.entries(db.dsrs),
      last = Object.keys(db.entries)
        .sort((a, b) =>
          a.slice(a.lastIndexOf("_")) < b.slice(b.lastIndexOf("_")) ? 1 : -1,
        )
        .slice(0, 8);
    return `<h4>ম্যানুয়াল হিসাব (বিক্রয় হাতে বসান/বদলান)</h4><div class="notice">একই DSR+তারিখে আগে হিসাব থাকলে বিক্রয়, ড্যামেজ ও জমা বদলে যাবে। পরের দিনের বকেয়া নিজে থেকে নতুন করে হিসাব হবে।</div><select id="meDsr">${ds.map(([i, d]) => `<option value="${esc(i)}">${esc(d.name)}</option>`).join("")}</select><input id="meDate" type="date" value="${today()}"><input id="meSales" type="number" min="0" placeholder="মোট বিক্রয় (৳)"><input id="meDamage" type="number" min="0" placeholder="ড্যামেজ মূল্য (৳)"><input id="meDeposit" type="number" min="0" placeholder="নগদ জমা (৳)"><input id="meProfit" type="number" placeholder="লাভ (ঐচ্ছিক)"><button class="btn success" id="meSave" type="button">ম্যানুয়াল হিসাব সংরক্ষণ</button>${last
      .map((k) => {
        const e = db.entries[k],
          i = k.lastIndexOf("_");
        return `<div class="row"><span>${esc(db.dsrs[k.slice(0, i)]?.name || "?")} ${k.slice(i + 1)} · ${money(e.totalSales)} ${e.manual ? "(ম্যানুয়াল)" : ""}</span><button class="btn" type="button" data-medel="${esc(k)}">মুছুন</button></div>`;
      })
      .join("")}`;
  }
  function monitorHtml() {
    const s = db.settings,
      errs = JSON.parse(localStorage.getItem("shahin_errlog") || "[]"),
      kb = Math.round((localStorage.getItem(KEY) || "").length / 1024);
    return `<h4>অ্যাপ ও ওয়েবসাইট মনিটরিং</h4><div class="notice">অ্যাপ v5.1 · ${navigator.onLine ? "🟢 Online" : "🔴 Offline"} · স্টোরেজ ${kb} KB · DSR ${Object.keys(db.dsrs).length} · পণ্য ${db.products.length} · Entry ${Object.keys(db.entries).length} · শেষ ১০ ত্রুটি: ${errs.length}</div>${errs
      .slice(-3)
      .map((x) => `<small>${esc(x)}</small><br>`)
      .join(
        "",
      )}<label>মনিটর করার URL (প্রতি লাইনে একটি)</label><textarea id="cfgMon" placeholder="https://your-site.com">${esc(s.monitorUrls || "")}</textarea><button class="btn success" id="monCheck" type="button">এখনই চেক করুন</button><div id="monOut"></div><div class="notice">Browser-এ থাকা চেক কেবল পৌঁছানো যায় কি না দেখায় (নিরবচ্ছিন্ন 24/7 মনিটরিং নয়—এর জন্য UptimeRobot-এর মতো Server সেবা লাগবে)।</div>`;
  }
  window.addEventListener("error", (e) => {
    try {
      const l = JSON.parse(localStorage.getItem("shahin_errlog") || "[]");
      l.push(new Date().toISOString().slice(0, 16) + " " + e.message);
      localStorage.setItem("shahin_errlog", JSON.stringify(l.slice(-10)));
    } catch {}
  });
  function bindExtra2() {
    $("#dashMonth")?.addEventListener("change", (e) => {
      window.dashMonth = e.target.value;
      render();
    });
    $("#meSave")?.addEventListener("click", () => {
      const id = $("#meDsr").value,
        d = $("#meDate").value,
        sa = $("#meSales").value,
        dm = $("#meDamage").value,
        dp = $("#meDeposit").value;
      if (!id || !d) return alert("DSR ও তারিখ দিন");
      if ([sa, dm, dp].some((x) => x !== "" && !(Number(x) >= 0)))
        return alert("ঋণাত্মক/ভুল সংখ্যা চলবে না");
      if (sa === "") return alert("মোট বিক্রয় দিন");
      const k = entryKey(id, d),
        e = db.entries[k] || { rows: {}, opening: {} };
      e.damageValue = num(dm);
      e.deposit = num(dp);
      e.damageValue = Math.min(num(dm), num(sa));
      e.totalSales = Math.max(0, num(sa) - e.damageValue);
      e.profit =
        $("#meProfit").value !== ""
          ? sn($("#meProfit").value) - e.damageValue
          : sn(e.profit);
      e.manual = true;
      db.entries[k] = e;
      recalcChain(id);
      audit("ম্যানুয়াল হিসাব " + k);
      save();
      alert("সংরক্ষিত। সর্বমোট বকেয়া: " + money(e.totalDue));
      render();
    });
    $$("[data-medel]").forEach(
      (b) =>
        (b.onclick = () => {
          if (!confirm("এই হিসাব মুছবেন?")) return;
          const k = b.dataset.medel;
          delete db.entries[k];
          recalcChain(k.slice(0, k.lastIndexOf("_")));
          audit("Entry মোছা " + k);
          save();
          render();
        }),
    );
    $("#monCheck")?.addEventListener("click", async () => {
      const o = $("#monOut"),
        u = ($("#cfgMon").value || "")
          .split("\n")
          .map((x) => x.trim())
          .filter((x) => /^https?:\/\//.test(x));
      o.innerHTML = u.length ? "" : '<div class="notice">বৈধ URL দিন</div>';
      for (const x of u) {
        const t = performance.now();
        try {
          await fetch(x, { mode: "no-cors", cache: "no-store" });
          o.innerHTML += `<div>🟢 ${esc(x)} — ${Math.round(performance.now() - t)}ms</div>`;
        } catch {
          o.innerHTML += `<div>🔴 ${esc(x)} — পৌঁছানো যায়নি</div>`;
        }
      }
    });
  }
  document.addEventListener("input", (ev) => {
    const t = ev.target;
    if (!t.matches || !t.matches("[data-id][data-k],#damageValue,#deposit"))
      return;
    let gross = 0;
    $$(".dsr-table tbody tr").forEach((tr) => {
      const available =
          +tr.dataset.open + num(tr.querySelector("[data-k=issue]")?.value),
        ret = Math.min(available, num(tr.querySelector("[data-k=ret]")?.value)),
        sold = Math.max(0, available - ret);
      const av = tr.querySelector(".cAvail");
      if (av) av.textContent = available;
      tr.querySelector(".cS").textContent = sold;
      tr.querySelector(".cT").textContent = money(sold * +tr.dataset.rate);
      gross += sold * +tr.dataset.rate;
    });
    const net = Math.max(0, gross - num($("#damageValue").value)),
      td = net - num($("#deposit").value);
    if ($("#sumGrossSales")) $("#sumGrossSales").textContent = money(gross);
    $("#sumSales").textContent = money(net);
    $("#sumTodayDue").textContent = money(td);
    $("#sumTotalDue").textContent = money(+$(".dsr-bottom").dataset.prev + td);
  });

  function editModal(title, fields, ok) {
    const o = document.createElement("div");
    o.className = "modal-back";
    o.innerHTML = `<div class="modal-card"><h3>${esc(title)}</h3>${fields.map((f) => `<label>${esc(f.l)}</label><input id="em_${f.k}" type="${f.t || "text"}" value="${esc(String(f.v ?? ""))}" ${f.t === "password" ? 'placeholder="ফাঁকা = অপরিবর্তিত"' : ""}>`).join("")}<div class="row"><button class="btn primary" id="emOk" type="button">সংরক্ষণ</button><button class="btn" id="emNo" type="button">বাতিল</button></div></div>`;
    document.body.appendChild(o);
    $("#emNo").onclick = () => o.remove();
    $("#emOk").onclick = () => {
      const v = {};
      fields.forEach((f) => (v[f.k] = $("#em_" + f.k).value));
      if (ok(v) !== false) o.remove();
    };
  }
  window.alert = (m) => {
    let t = $("#toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast";
      document.body.appendChild(t);
    }
    t.textContent = m;
    t.className = "show";
    clearTimeout(window.tT);
    window.tT = setTimeout(() => (t.className = ""), 3200);
  };
  function showApp() {
    current = current || getAuth() || { role: "admin" };
    applyBranding();
    $("#login").classList.add("hidden");
    $("#app").classList.remove("hidden");
    render();
    if (cloudToken) {
      cloudPull(false);
      cloudStartPolling();
    }
  }
  function render() {
    try {
      renderInner();
    } catch (err) {
      console.error("render failed", err);
      const v = $("#view");
      if (v)
        v.innerHTML =
          '<div class="page"><div class="panel"><b>রেন্ডার ত্রুটি</b><p class="muted">' +
          esc(String((err && err.message) || err)) +
          "</p></div></div>";
    }
  }
  function renderInner() {
    if (!current) return;
    applyProductMaster();
    $("#appName").textContent = db.appName;
    $("#appSlogan").textContent = db.slogan;
    const views = {
      dashboard,
      dsr,
      products,
      stock,
      accounts: accountsLegacy,
      expenses: expense,
      settings,
      reports,
      target,
      support,
      more,
      intake,
      distribution,
      scanner,
      notebook,
      opening,
      users,
      challan,
    };
    try {
      $("#view").innerHTML = (views[page] || dashboard)();
    } catch (err) {
      console.error("render failed", page, err);
      $("#view").innerHTML =
        '<div class="page"><div class="panel"><b>পেজ দেখানো যাচ্ছে না</b><p class="muted">' +
        esc(String((err && err.message) || err)) +
        "</p></div></div>";
    }
    startBanner();
    $$(".bottom-nav button").forEach((b) =>
      b.classList.toggle("active", b.dataset.page === page),
    );
    if (page === "dsr") document.body.classList.add("dsr-mode");
    else document.body.classList.remove("dsr-mode");
    wire();
  }
  function saveDsr() {
    if (
      current.role === "dealer" &&
      (!db.permissions.edit || !db.permissions.dsrEdit)
    )
      return alert("আপনার DSR Statement সম্পাদনার অনুমতি নেই");
    const id = $("#dsrSelect")?.value;
    if (!id) return alert("Account পেজ থেকে DSR তৈরি করে নির্বাচন করুন");
    const date = $("#dsrDate").value || today(),
      key = entryKey(id, date),
      e = getEntry(id, date) || { rows: {}, opening: {} };
    e.rows = e.rows || {};
    e.opening = e.opening || {};
    $$("[data-id][data-k]").forEach((inp) => {
      const pid = inp.dataset.id;
      e.rows[pid] = e.rows[pid] || {};
      e.rows[pid][inp.dataset.k] = num(inp.value);
    });
    e.deposit = num($("#deposit").value);
    e.damageValue = num($("#damageValue").value);
    for (const p of db.products) {
      const r = e.rows[p.id] || {},
        opening = num(e.opening[p.id] ?? r.prev ?? db.dsrStocks[id]?.[p.id]),
        available = opening + num(r.issue);
      if (num(r.ret) > available)
        return alert(
          "ফেরতের পরিমাণ সর্বমোট প্রাপ্ত স্টকের বেশি হতে পারবে না: " + p.name,
        );
    }
    let sales = 0,
      profit = 0;
    db.products.forEach((p) => {
      const r = e.rows[p.id] || {},
        opening = num(e.opening[p.id] ?? r.prev ?? db.dsrStocks[id]?.[p.id]),
        issue = num(r.issue),
        available = opening + issue,
        ret = num(r.ret),
        qty = Math.max(0, available - ret);
      sales += qty * num(p.sell);
      profit += qty * (num(p.sell) - num(p.buy));
      e.opening[p.id] = opening;
      db.dsrStocks[id] = db.dsrStocks[id] || {};
      db.dsrStocks[id][p.id] = ret;
    });
    e.previousDue = previousDue(id, date);
    e.damageValue = Math.min(num(e.damageValue), sales);
    e.totalSales = Math.max(0, sales - e.damageValue);
    e.profit = profit - e.damageValue;
    e.manual = false;
    db.entries[key] = e;
    recalcChain(id);
    audit("DSR হিসাব সংরক্ষণ " + id + " " + date);
    save();
    alert("DSR হিসাব সংরক্ষণ হয়েছে। অবিক্রীত ফেরত মাল DSR Stock-এ রাখা হয়েছে।");
    render();
  }
  async function renderReportPngBlob() {
    const el = $("#printArea");
    if (!el) throw Error("আগে রিপোর্ট তৈরি করুন");
    if (!window.html2canvas)
      throw Error("PNG renderer লোড হয়নি; ইন্টারনেট সংযোগ পরীক্ষা করুন");
    const wide = el.classList.contains("report-detailed");
    const captureWidth = wide ? 2000 : 1500;
    const canvas = await window.html2canvas(el, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      allowTaint: false,
      logging: false,
      windowWidth: captureWidth,
      scrollX: 0,
      scrollY: 0,
      onclone(doc) {
        const target = doc.querySelector("#printArea");
        if (!target) return;
        target.style.width = captureWidth + "px";
        target.style.maxWidth = "none";
        target.style.overflow = "visible";
        target.style.padding = "34px";
        target.style.boxSizing = "border-box";
        target.querySelectorAll(".table-wrap").forEach((x) => {
          x.style.overflow = "visible";
          x.style.maxHeight = "none";
          x.style.width = "100%";
        });
        target.querySelectorAll("table").forEach((x) => {
          x.style.width = "100%";
          x.style.minWidth = "0";
          x.style.tableLayout = "auto";
          x.style.fontSize = wide ? "13px" : "17px";
        });
        target.querySelectorAll("th,td").forEach((x) => {
          x.style.whiteSpace = "normal";
          x.style.position = "static";
          x.style.padding = wide ? "9px 6px" : "12px 8px";
        });
      },
    });
    return await new Promise((res, rej) =>
      canvas.toBlob(
        (b) => (b ? res(b) : rej(Error("PNG encode failed"))),
        "image/png",
      ),
    );
  }
  async function exportReportPng() {
    try {
      const blob = await renderReportPngBlob();
      const a = document.createElement("a"),
        url = URL.createObjectURL(blob);
      a.href = url;
      a.download = "SHAHIN-Report-" + today() + ".png";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      alert("উচ্চ রেজুলেশনের সম্পূর্ণ রিপোর্ট PNG ডাউনলোড শুরু হয়েছে।");
    } catch (e) {
      console.error(e);
      alert("PNG তৈরি করা যায়নি: " + (e.message || "সমস্যা"));
    }
  }
  async function shareReportWhatsApp() {
    try {
      const blob = await renderReportPngBlob();
      const file = new File([blob], "SHAHIN-Report-" + today() + ".png", {
        type: "image/png",
      });
      if (
        navigator.share &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        await navigator.share({
          files: [file],
          title: "SHAHIN APP Report",
          text: "SHAHIN APP Report",
        });
        return;
      }
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      alert(
        "PNG ডাউনলোড হয়েছে। WhatsApp-এ চ্যাট খুলে Downloads থেকে ছবিটি সংযুক্ত করুন।",
      );
    } catch (e) {
      console.error(e);
      alert("Share বাতিল হয়েছে বা ব্রাউজার অনুমতি দেয়নি। " + (e.message || ""));
    }
  }
  function wire() {
    $$("[data-go]").forEach((b) => (b.onclick = () => go(b.dataset.go)));
    $("#dsrSelect")?.addEventListener("change", (e) => {
      selectedDsr = e.target.value;
      render();
    });
    $("#dsrDate")?.addEventListener("change", (e) => {
      selectedDate = e.target.value;
      render();
    });
    $("#saveDsr")?.addEventListener("click", saveDsr);
    $("#newProduct")?.addEventListener("click", () => {
      if (current.role === "dealer" && !db.permissions.edit)
        return alert("পণ্য পরিবর্তনের অনুমতি নেই");
      productForm();
    });
    $$("[data-editprod]").forEach(
      (b) =>
        (b.onclick = () => {
          if (current.role === "dealer" && !db.permissions.edit)
            return alert("পণ্য পরিবর্তনের অনুমতি নেই");
          productForm(db.products.find((p) => p.id == b.dataset.editprod));
        }),
    );
    $$("[data-delprod]").forEach(
      (b) =>
        (b.onclick = () => {
          if (current.role === "dealer" && !db.permissions.edit)
            return alert("পণ্য পরিবর্তনের অনুমতি নেই");
          if (confirm("পণ্যটি মুছবেন?")) {
            db.products = db.products.filter((p) => p.id != b.dataset.delprod);
            save();
            render();
          }
        }),
    );
    $("#productSearch")?.addEventListener("input", (e) =>
      $$("tbody tr").forEach(
        (tr) =>
          (tr.style.display = tr.textContent
            .toLowerCase()
            .includes(e.target.value.toLowerCase())
            ? ""
            : "none"),
      ),
    );
    $("#saveDealerLegacyUnused")?.addEventListener("click", async () => {
      const name = $("#dealerName").value.trim(),
        pin = $("#dealerPinInput").value.trim();
      if (!name || !/^[0-9]{6,12}$/.test(pin))
        return alert("Dealer নাম এবং ৬–১২ সংখ্যার PIN দিন");
      if (pin === MASTER_ADMIN_PIN)
        return alert("Admin PIN Dealer PIN হিসেবে ব্যবহার করা যাবে না");
      if (Object.values(db.dealers).some((d) => d.pin === pin))
        return alert("এই PIN অন্য Dealer ব্যবহার করছেন");
      if (!cloudToken || cloudRole !== "admin")
        return alert(
          "অন্য ডিভাইসে Dealer লগইন চালু করতে আগে Admin হিসেবে Cloud Login করুন। Cloud Initialize সম্পন্ন না থাকলে Settings → Cloud Sync থেকে Initialize করুন।",
        );
      const id = "dealer_" + Date.now();
      db.dealers[id] = {
        name,
        area: $("#dealerArea").value.trim(),
        pin,
        active: true,
        createdAt: new Date().toISOString(),
      };
      save();
      await syncDealerMutation("নতুন Dealer Account তৈরি");
      render();
    });
    $$("[data-editdealer-legacyunused]").forEach(
      (b) =>
        (b.onclick = () => {
          const d = db.dealers[b.dataset.editdealer];
          editModal(
            "Dealer সম্পাদনা",
            [
              { k: "name", l: "নাম", v: d.name },
              { k: "area", l: "এলাকা", v: d.area },
              { k: "pin", l: "নতুন PIN (৬–১২ সংখ্যা)", t: "password" },
            ],
            (v) => {
              if (!v.name.trim()) {
                alert("নাম লিখুন");
                return false;
              }
              if (
                v.pin &&
                (!/^\d{6,12}$/.test(v.pin) || v.pin === db.adminPin)
              ) {
                alert("PIN ৬–১২ সংখ্যা এবং Admin PIN থেকে আলাদা হতে হবে");
                return false;
              }
              d.name = v.name.trim();
              d.area = v.area;
              if (v.pin) d.pin = v.pin;
              audit("Dealer সম্পাদনা");
              save();
              syncDealerMutation("Dealer Account সম্পাদনা").then(() =>
                render(),
              );
              return false;
            },
          );
        }),
    );
    $$("[data-deldealer-legacyunused]").forEach(
      (b) =>
        (b.onclick = async () => {
          if (!cloudToken || cloudRole !== "admin")
            return alert(
              "Dealer Account মুছতে/Cloud-এ আপডেট করতে Admin Cloud Login প্রয়োজন।",
            );
          if (confirm("Dealer Account মুছবেন?")) {
            delete db.dealers[b.dataset.deldealer];
            save();
            await syncDealerMutation("Dealer Account মুছে ফেলা");
            render();
          }
        }),
    );
    $("#addDsrAccount")?.addEventListener("click", () => {
      const name = $("#dsrName").value.trim();
      if (!name) return alert("DSR নাম লিখুন");
      const id = "dsr_" + Date.now();
      db.dsrs[id] = {
        name,
        mobile: $("#dsrMobile").value,
        area: $("#dsrArea").value,
        dailyTarget: num($("#dsrDaily").value),
        monthlyTarget: num($("#dsrMonthly").value),
        active: true,
      };
      db.dsrStocks[id] = {};
      selectedDsr = id;
      save();
      alert("DSR প্রোফাইল Account পেজে তৈরি হয়েছে");
      render();
    });
    $$("[data-editdsr]").forEach(
      (b) =>
        (b.onclick = () => {
          const d = db.dsrs[b.dataset.editdsr];
          editModal(
            "DSR সম্পাদনা",
            [
              { k: "name", l: "নাম", v: d.name },
              { k: "area", l: "এলাকা", v: d.area },
              { k: "mobile", l: "মোবাইল", v: d.mobile },
              { k: "dt", l: "দৈনিক টার্গেট ৳", v: d.dailyTarget, t: "number" },
              {
                k: "mt",
                l: "মাসিক টার্গেট ৳",
                v: d.monthlyTarget,
                t: "number",
              },
            ],
            (v) => {
              if (!v.name.trim()) {
                alert("নাম লিখুন");
                return false;
              }
              d.name = v.name.trim();
              d.area = v.area;
              d.mobile = v.mobile;
              d.dailyTarget = num(v.dt);
              d.monthlyTarget = num(v.mt);
              audit("DSR সম্পাদনা");
              save();
              render();
            },
          );
        }),
    );
    $$("[data-deldsr]").forEach(
      (b) =>
        (b.onclick = () => {
          if (
            confirm(
              "DSR প্রোফাইল মুছবেন? পুরোনো হিসাব থাকবে, কিন্তু তালিকা থেকে সরবে.",
            )
          ) {
            db.dsrs[b.dataset.deldsr].active = false;
            save();
            render();
          }
        }),
    );
    $("#saveExpense")?.addEventListener("click", () => {
      const amount = num($("#expAmount").value);
      if (!amount) return alert("টাকার পরিমাণ দিন");
      db.expenses.push({
        dsr: $("#expDsr").value,
        type: $("#expType").value,
        amount,
        note: $("#expNote").value,
        date: today(),
      });
      save();
      render();
    });
    $$("[data-expedit]").forEach(
      (b) =>
        (b.onclick = () => {
          const e = db.expenses[+b.dataset.expedit];
          editModal(
            "খরচ সম্পাদনা",
            [
              { k: "amount", l: "টাকার পরিমাণ", v: e.amount, t: "number" },
              { k: "note", l: "বিবরণ", v: e.note || "" },
            ],
            (v) => {
              if (!(Number(v.amount) > 0)) {
                alert("সঠিক টাকার পরিমাণ দিন");
                return false;
              }
              e.amount = num(v.amount);
              e.note = v.note;
              save();
              render();
            },
          );
        }),
    );
    $$("[data-expdel]").forEach(
      (b) =>
        (b.onclick = () => {
          if (confirm("এই খরচের এন্ট্রি মুছবেন?")) {
            db.expenses.splice(+b.dataset.expdel, 1);
            save();
            render();
          }
        }),
    );
    $("#saveTarget")?.addEventListener("click", () => {
      db.target = num($("#targetInput").value);
      save();
      render();
    });
    $("#receivedQty")?.addEventListener("input", () => {
      const p = db.products.find((x) => x.id == $("#inProduct")?.value);
      if (p)
        $("#receivedAmount").value = (
          num($("#receivedQty").value) * num(p.buy)
        ).toFixed(2);
    });
    $("#inProduct")?.addEventListener("change", () => {
      const p = db.products.find((x) => x.id == $("#inProduct").value);
      if (p)
        $("#receivedAmount").value = (
          num($("#receivedQty")?.value) * num(p.buy)
        ).toFixed(2);
    });
    $("#receive")?.addEventListener("click", () => {
      const p = db.products.find((x) => x.id == $("#inProduct").value),
        q = num($("#receivedQty").value),
        challan = num($("#inQty").value),
        paid = num($("#companyPaid")?.value),
        receivedAmount = num($("#receivedAmount")?.value);
      if (!p || (!q && !paid))
        return alert("মাল গ্রহণের পরিমাণ অথবা কোম্পানিকে পরিশোধের টাকা দিন");
      if (challan && q > challan)
        return alert("মাল গ্রহণের পরিমাণ চালানের চেয়ে বেশি হতে পারে না");
      if (q) {
        p.generalStock = num(p.generalStock) + q;
        db.receipts.push({
          date: today(),
          product: p.id,
          challan,
          received: q,
        });
      }
      db.companyLedger = db.companyLedger || [];
      db.companyLedger.push({
        date: today(),
        product: p.id,
        receivedAmount,
        paidAmount: paid,
      });
      save();
      alert("মাল গ্রহণ ও কোম্পানির হিসাব সংরক্ষণ হয়েছে");
      render();
    });
    $("#giveStock")?.addEventListener("click", () => {
      const p = db.products.find((x) => x.id == $("#distProduct").value),
        q = num($("#distQty").value),
        id = $("#distDsr").value;
      if (!p || !id || !q) return alert("DSR, পণ্য ও পরিমাণ দিন");
      if (num(p.generalStock) < q)
        return alert("General Stock-এ পর্যাপ্ত মাল নেই");
      const date = today(),
        key = entryKey(id, date);
      let e = db.entries[key] || {
        rows: {},
        opening: {},
        deposit: 0,
        damageValue: 0,
      };
      e.rows = e.rows || {};
      e.opening = e.opening || {};
      if (e.opening[p.id] == null)
        e.opening[p.id] = num(db.dsrStocks[id]?.[p.id]);
      e.rows[p.id] = e.rows[p.id] || {};
      e.rows[p.id].issue = num(e.rows[p.id].issue) + q;
      db.entries[key] = e;
      p.generalStock -= q;
      db.dsrStocks[id] = db.dsrStocks[id] || {};
      db.dsrStocks[id][p.id] = num(db.dsrStocks[id][p.id]) + q;
      save();
      alert("General Stock কমেছে এবং DSR Stock বেড়েছে");
      render();
    });
    $$("[data-stocktab]").forEach(
      (b) =>
        (b.onclick = () => {
          stockTab = b.dataset.stocktab;
          render();
        }),
    );
    $("#stockDsr")?.addEventListener("change", (e) => {
      window.stockDsr = e.target.value;
      render();
    });
    $$("[data-setting]").forEach(
      (b) =>
        (b.onclick = () => {
          window.settingIndex = Number(b.dataset.setting);
          render();
        }),
    );
    $("#saveSetting")?.addEventListener("click", async () => {
      const i = window.settingIndex ?? 0,
        s = db.settings;
      const val = (id) => $("#" + id)?.value;
      switch (i) {
        case 0:
          db.appName = val("cfgName") || db.appName;
          db.slogan = val("cfgSlogan") || "";
          db.companyReceivable = num(val("cfgCompanyDue"));
          break;
        case 1:
          db.target = num(val("cfgTarget"));
          $$("[data-dt]").forEach((x) => {
            if (db.dsrs[x.dataset.dt])
              db.dsrs[x.dataset.dt].dailyTarget = num(x.value);
          });
          $$("[data-mt]").forEach((x) => {
            if (db.dsrs[x.dataset.mt])
              db.dsrs[x.dataset.mt].monthlyTarget = num(x.value);
          });
          s.currency = val("cfgCurrency") || "৳";
          break;
        case 2:
          [
            "view",
            "edit",
            "dsrView",
            "dsrEdit",
            "products",
            "stock",
            "expenses",
            "reports",
            "accounts",
          ].forEach((k) => (db.permissions[k] = $("#perm_" + k).checked));
          break;
        case 3:
          s.defaultProductActive = val("cfgProductActive") === "true";
          break;
        case 4:
          db.companyReceivable = num(val("cfgCompanyDue2"));
          $$("[data-od]").forEach((x) => {
            if (db.dsrs[x.dataset.od])
              db.dsrs[x.dataset.od].openingDue = num(x.value);
          });
          break;
        case 5:
          s.bannerEnabled = val("cfgBannerEnabled") === "true";
          s.bannerSeconds = Math.max(1, num(val("cfgBannerSeconds")) || 5);
          (s.banners || []).forEach((b, i) => {
            b.text = $("#bt" + i)?.value || "";
            const l = ($("#bl" + i)?.value || "").trim();
            b.link = /^https?:\/\//.test(l) ? l : "";
          });
          break;
        case 6:
          s.reportCompany = val("cfgRepCompany") || "";
          s.reportAddress = val("cfgRepAddr") || "";
          s.reportPhone = val("cfgRepPhone") || "";
          s.reportHeaderNote = val("cfgRepHead") || "";
          s.reportFooterNote = val("cfgRepFoot") || "";
          s.reportTitle = val("cfgReportTitle") || "Report";
          s.reportSubtitle = val("cfgReportSubtitle") || "";
          break;
        case 7:
          s.signatureName = val("cfgSignatureName") || "";
          s.signatureRole = val("cfgSignatureRole") || "";
          for (const [id, key] of [
            ["cfgSignatureImage", "signatureImage"],
            ["cfgReportLogo", "reportLogo"],
          ]) {
            const f = $("#" + id)?.files?.[0];
            if (f) s[key] = await img2data(f, 700);
          }
          break;
        case 8:
          s.notifications = val("cfgNotifications") === "true";
          s.agentName = (val("cfgAgentName") || "Shahin Assistant").trim();
          s.aiNote = val("cfgAiNote") || "";
          s.scannerApiUrl = val("cfgScanUrl") || "";
          s.scannerApiKey = val("cfgScanKey") || "";
          s.aiApiUrl =
            val("cfgAiUrl") ||
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent";
          s.aiApiKey = val("cfgAiKey") || "";
          s.aiModel = val("cfgAiModel") || "gemini-flash-latest";
          break;
        case 10:
          db.adminPin = MASTER_ADMIN_PIN;
          db.setup = true;
          if (val("newDealerPin")) {
            const pin = val("newDealerPin"),
              id = val("cfgDealerPinTarget");
            if (!/^\d{6,12}$/.test(pin) || pin === MASTER_ADMIN_PIN)
              return alert(
                "Dealer PIN ৬–১২ সংখ্যার হতে হবে এবং Admin PIN থেকে আলাদা হতে হবে",
              );
            const target =
              db.dealers[id] || (id === "dealer_legacy" ? db.dealer : null);
            if (!target) return alert("Dealer Account নির্বাচন করুন");
            if (
              Object.entries(db.dealers).some(
                ([other, d]) => other !== id && d.pin === pin,
              )
            )
              return alert("এই PIN অন্য Dealer ব্যবহার করছেন");
            target.pin = pin;
          }
          if (val("newDealerPin") && (!cloudToken || cloudRole !== "admin"))
            return alert(
              "অন্য ডিভাইসে নতুন Dealer PIN চালু করতে আগে Admin Cloud Login করুন।",
            );
          break;
        case 11:
          s.apiUrl = val("cfgCloudUrl") || "";
          s.apiKey = val("cfgCloudKey") || "";
          cloudSetConfig(s.apiUrl, s.apiKey);
          break;
        case 12:
          s.advancedNote = val("cfgAdvanced") || "";
          s.theme = val("cfgTheme") || "blue";
          s.monitorUrls = val("cfgMon") || "";
          break;
      }
      save();
      if (i === 10 && cloudToken && cloudRole === "admin") {
        try {
          await cloudPushNow();
        } catch (e) {
          alert(
            "Settings লোকালি সংরক্ষিত, কিন্তু Cloud Sync হয়নি: " + e.message,
          );
        }
      }
      alert("Settings সংরক্ষণ হয়েছে");
      render();
    });
    bindExtra2();
    bindExtra();
    $("#cloudInitBtn")?.addEventListener("click", async () => {
      try {
        if (!cloudCfg.url || !cloudCfg.key)
          throw Error(
            "আগে URL ও Publishable/anon key লিখে Settings সংরক্ষণ করুন",
          );
        if (
          !confirm(
            "প্রথম Cloud Initialize বর্তমান ডিভাইসের সব ডেটা Cloud-এ আপলোড করবে। Cloud-এ আগে ডেটা থাকলে সেটি প্রতিস্থাপিত হতে পারে। JSON Backup নেওয়া আছে?",
          )
        )
          return;
        $("#cloudStatus").textContent = "Cloud initialize হচ্ছে…";
        const d = await cloudBootstrap();
        $("#cloudStatus").textContent =
          "Cloud চালু হয়েছে · revision " + (d.revision || 1);
        alert("Cloud চালু হয়েছে। এখন অন্য ডিভাইসে একই PIN দিয়ে প্রবেশ করুন।");
      } catch (e) {
        $("#cloudStatus").textContent = "Cloud error: " + e.message;
        alert("Cloud চালু হয়নি: " + e.message);
      }
    });
    $("#cloudUploadNow")?.addEventListener("click", async () => {
      try {
        await cloudPushNow();
        alert("এই ডিভাইসের ডেটা Cloud-এ আপলোড হয়েছে।");
      } catch (e) {
        alert("আপলোড হয়নি: " + e.message);
      }
    });
    $("#cloudDownloadNow")?.addEventListener("click", async () => {
      try {
        await cloudPullNow();
        alert("Cloud থেকে সর্বশেষ ডেটা আনা হয়েছে।");
      } catch (e) {
        alert("ডেটা আনা যায়নি: " + e.message);
      }
    });
    $("#migrateLocalToCloudBtn")?.addEventListener("click", async () => {
      try {
        await migrateLocalAdminDataToCloud();
      } catch (e) {
        alert("Local Data Migration হয়নি: " + e.message);
      }
    });
    $("#backupBtn")?.addEventListener("click", backup);
    $("#restoreFile")?.addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (
          !data ||
          !Array.isArray(data.products) ||
          !data.entries ||
          typeof data.entries !== "object" ||
          !data.dsrs ||
          typeof data.dsrs !== "object"
        )
          throw Error();
        db = { ...fresh(), ...data, adminPin: MASTER_ADMIN_PIN, setup: true };
        db.settings = { ...fresh().settings, ...(data.settings || {}) };
        db.permissions = {
          ...fresh().permissions,
          ...(data.permissions || {}),
        };
        db.dsrs = Array.isArray(db.dsrs)
          ? Object.fromEntries(
              db.dsrs.map((d, i) => [d.id || "legacy_dsr_" + i, d]),
            )
          : db.dsrs;
        db.dealers = db.dealers || {};
        db.dsrStocks = db.dsrStocks || {};
        db.expenses = Array.isArray(db.expenses) ? db.expenses : [];
        db.banners = db.banners || [];
        save();
        alert("ব্যাকআপ পুনরুদ্ধার হয়েছে");
        render();
      } catch {
        alert("সঠিক SHAHIN APP JSON ব্যাকআপ নয়");
      }
    });
    $("#runReport")?.addEventListener("click", () => {
      window.rawRT = $("#reportType").value;
      reportType = window.rawRT.startsWith("custom:")
        ? (db.settings.customReports || []).find(
            (c) => "custom:" + c.id === window.rawRT,
          )?.base || "dsr"
        : window.rawRT;
      reportFrom = $("#reportFrom").value;
      reportTo = $("#reportTo").value;
      if (!reportFrom || !reportTo || reportFrom > reportTo)
        return alert("সঠিক শুরুর ও শেষ তারিখ নির্বাচন করুন");
      $("#reportResult").innerHTML = reportResult();
    });
    $("#printReport")?.addEventListener("click", () => window.print());
    $("#pngReport")?.addEventListener("click", exportReportPng);
    $("#whatsappReport")?.addEventListener("click", shareReportWhatsApp);
    const chatSend = async () => {
      const input = $("#ask"),
        box = $("#chatMessages");
      if (!input || !box) return;
      const question = input.value.trim();
      if (!question) return;
      const user = document.createElement("div");
      user.className = "chat-msg user";
      user.textContent = question;
      box.appendChild(user);
      input.value = "";
      const typing = document.createElement("div");
      typing.className = "chat-msg bot typing";
      typing.textContent = "উত্তর তৈরি হচ্ছে…";
      box.appendChild(typing);
      box.scrollTop = box.scrollHeight;
      let answer = "";
      try {
        answer = (await aiAsk(question)) || "";
      } catch {}
      const q = question.toLowerCase(),
        st = allStats(),
        agent = esc(db.settings.agentName || "Shahin Assistant"),
        company = db.companyLedger || [],
        got = company.reduce((a, x) => a + num(x.receivedAmount), 0),
        paid = company.reduce((a, x) => a + num(x.paidAmount), 0),
        bal = got - paid;
      if (answer) {
      } else if (
        q.includes("কোম্পানি") ||
        q.includes("মাল গ্রহণ") ||
        q.includes("পরিশোধ")
      )
        answer = `মাল গ্রহণের মোট মূল্য ${money(got)}। কোম্পানিকে পরিশোধ ${money(paid)}। ${bal >= 0 ? "কোম্পানি পাবে" : "আপনি পাবেন"} ${money(Math.abs(bal))}।`;
      else if (q.includes("বকেয়া"))
        answer = `বর্তমান মোট বকেয়া ${money(st.due)}।`;
      else if (q.includes("বিক্রি"))
        answer = `সংরক্ষিত মোট বিক্রয় ${money(st.sales)}।`;
      else if (q.includes("স্টক"))
        answer = `General Stock-এর মোট মূল্য ${money(st.stock)}। DSR Stock-এর আলাদা হিসাব রিপোর্ট পেজে পাওয়া যাবে।`;
      else if (q.includes("জমা")) answer = `মোট নগদ জমা ${money(st.deposit)}।`;
      else if (q.includes("লাভ"))
        answer = `সংরক্ষিত মোট লাভ ${money(st.profit)}।`;
      else
        answer = `আমি বিক্রয় ${money(st.sales)}, নগদ জমা ${money(st.deposit)}, মোট বকেয়া ${money(st.due)} এবং General Stock-এর মূল্য ${money(st.stock)} দেখতে পাচ্ছি। কোন হিসাবটি জানতে চান?`;
      typing.remove();
      const reply = document.createElement("div");
      reply.className = "chat-msg bot";
      const name = document.createElement("b");
      name.textContent = agent;
      const para = document.createElement("p");
      para.textContent = answer;
      reply.append(name, para);
      box.appendChild(reply);
      box.scrollTop = box.scrollHeight;
    };
    $("#chatForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      chatSend();
    });
  }
  function productForm(p) {
    const edit = !!p,
      form = `<div class="modal-card"><h3>${edit ? "পণ্য সম্পাদনা" : "নতুন পণ্য যোগ"}</h3><label>পণ্যের নাম</label><input id="mProdName" value="${esc(p?.name || "")}"><label>একক</label><select id="mProdUnit">${UNITS.map((u) => `<option ${p?.unit === u ? "selected" : ""}>${u}</option>`).join("")}</select><label>ক্রয়মূল্য</label><input id="mProdBuy" type="number" min="0" value="${num(p?.buy)}"><label>বিক্রয়মূল্য</label><input id="mProdSell" type="number" min="0" value="${num(p?.sell)}"><div class="toolbar"><button class="btn primary" id="saveProduct">সংরক্ষণ</button><button class="btn" id="closeModal">বাতিল</button></div></div>`;
    $("#modalRoot").innerHTML = `<div class="modal-backdrop">${form}</div>`;
    $("#closeModal").onclick = () => ($("#modalRoot").innerHTML = "");
    $("#saveProduct").onclick = () => {
      const name = $("#mProdName").value.trim();
      if (!name) return alert("পণ্যের নাম দিন");
      const data = {
        name,
        unit: $("#mProdUnit").value,
        buy: num($("#mProdBuy").value),
        sell: num($("#mProdSell").value),
        active: db.settings.defaultProductActive !== false,
      };
      if (edit) Object.assign(p, data);
      else db.products.push({ id: Date.now(), ...data, generalStock: 0 });
      save();
      $("#modalRoot").innerHTML = "";
      render();
    };
  }
  function fileData(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }
  function backup() {
    const blob = new Blob([JSON.stringify(db, null, 2)], {
        type: "application/json",
      }),
      a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "shahin-app-backup-" + today() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  saveMigrationSnapshot();
  /* ==== V9A ==== */
  const V9 = {
    busy: false,
    idleTimer: null,
    nbIndex: 0,
    logoTemp: {},
    editNote: null,
    lastActivity: Date.now(),
  };

  const V9_PAGES = [
    ["dsr", "DSR হিসাব"],
    ["products", "পণ্য"],
    ["stock", "স্টক"],
    ["accounts", "অ্যাকাউন্ট"],
    ["intake", "মাল গ্রহণ"],
    ["distribution", "DSR-কে মাল"],
    ["reports", "রিপোর্ট"],
    ["expenses", "খরচ"],
    ["notebook", "খাতা"],
    ["settings", "সেটিংস"],
    ["target", "টার্গেট"],
    ["support", "সাপোর্ট"],
  ];

  function v13FixQuickActions(list) {
    if (!Array.isArray(list)) return list;
    return list.map((a) =>
      a && (a.go === "intake" || a.id === "qa_intake")
        ? { ...a, id: "qa_challan", label: "চালান", icon: "🧾", go: "challan" }
        : a,
    );
  }
  function v9Defaults() {
    const base = fresh();
    db.version = 9;
    db.branding = { ...base.branding, ...(db.branding || {}) };
    db.quickActions = v13FixQuickActions(Array.isArray(db.quickActions) && db.quickActions.length ? db.quickActions : base.quickActions);
    db.summaryCards = Array.isArray(db.summaryCards) && db.summaryCards.length ? db.summaryCards : base.summaryCards;
    db.notebooks = Array.isArray(db.notebooks) && db.notebooks.length ? db.notebooks : base.notebooks;
    db.opening = { ...base.opening, ...(db.opening || {}) };
    db.opening.dues = { ...base.opening.dues, ...((db.opening || {}).dues || {}) };
    db.opening.stock = db.opening.stock || {};
    db.opening.dsrStock = db.opening.dsrStock || {};
    db.stockLog = Array.isArray(db.stockLog) ? db.stockLog : [];
    db.companyStock = db.companyStock && typeof db.companyStock === "object" ? db.companyStock : {};
    db.dealerOpeningDue = num(db.dealerOpeningDue);
    db.rolePerms = {
      dealer: { ...base.rolePerms.dealer, ...((db.rolePerms || {}).dealer || {}) },
      manager: { ...base.rolePerms.manager, ...((db.rolePerms || {}).manager || {}) },
      dsr: { ...base.rolePerms.dsr, ...((db.rolePerms || {}).dsr || {}) },
    };
    db.loginHistory = Array.isArray(db.loginHistory) ? db.loginHistory : [];
    db.wrongPins = Array.isArray(db.wrongPins) ? db.wrongPins : [];
    db.alerts = Array.isArray(db.alerts) ? db.alerts : [];
    db.session = { ...base.session, ...(db.session || {}) };
    db.users = db.users && typeof db.users === "object" ? db.users : {};
    if (!Object.keys(db.users).length) {
      db.users.u_admin = {
        id: "u_admin",
        name: (db.dealer && db.dealer.name) || "Admin",
        mobile: db.adminMobile || MASTER_ADMIN_MOBILE,
        pin: String(db.adminPin || MASTER_ADMIN_PIN),
        role: "admin",
        status: "active",
        createdAt: new Date().toISOString(),
      };
      Object.entries(db.dealers || {}).forEach(([id, x]) => {
        if (x && x.pin) {
          db.users["u_dealer_" + id] = {
            id: "u_dealer_" + id,
            name: x.name || "Dealer",
            mobile: x.mobile || "",
            pin: String(x.pin),
            role: "dealer",
            status: x.status === "pending" ? "pending" : "active",
            dealerId: id,
            createdAt: new Date().toISOString(),
          };
        }
      });
    }
    if (!Object.values(db.users).some((u) => u.role === "admin")) {
      db.users.u_admin = {
        id: "u_admin",
        name: "Admin",
        mobile: db.adminMobile || MASTER_ADMIN_MOBILE,
        pin: String(db.adminPin || MASTER_ADMIN_PIN),
        role: "admin",
        status: "active",
        createdAt: new Date().toISOString(),
      };
    }
    db.adminMobile = db.adminMobile || (Object.values(db.users).find((u) => u.role === "admin") || {}).mobile || MASTER_ADMIN_MOBILE;
  }

  function v9MergePayload(next, raw) {
    const base = fresh();
    next.branding = { ...base.branding, ...(raw.branding || {}) };
    next.quickActions = v13FixQuickActions(Array.isArray(raw.quickActions) && raw.quickActions.length ? raw.quickActions : base.quickActions);
    next.summaryCards = Array.isArray(raw.summaryCards) && raw.summaryCards.length ? raw.summaryCards : base.summaryCards;
    next.notebooks = Array.isArray(raw.notebooks) && raw.notebooks.length ? raw.notebooks : base.notebooks;
    next.opening = { ...base.opening, ...(raw.opening || {}) };
    next.opening.dues = { ...base.opening.dues, ...((raw.opening || {}).dues || {}) };
    next.opening.stock = (raw.opening && raw.opening.stock) || {};
    next.opening.dsrStock = (raw.opening && raw.opening.dsrStock) || {};
    next.stockLog = Array.isArray(raw.stockLog) ? raw.stockLog : [];
    next.companyStock = raw.companyStock && typeof raw.companyStock === "object" ? raw.companyStock : {};
    next.dealerOpeningDue = num(raw.dealerOpeningDue);
    next.rolePerms = {
      dealer: { ...base.rolePerms.dealer, ...((raw.rolePerms || {}).dealer || {}) },
      manager: { ...base.rolePerms.manager, ...((raw.rolePerms || {}).manager || {}) },
      dsr: { ...base.rolePerms.dsr, ...((raw.rolePerms || {}).dsr || {}) },
    };
    next.loginHistory = Array.isArray(raw.loginHistory) ? raw.loginHistory : [];
    next.wrongPins = Array.isArray(raw.wrongPins) ? raw.wrongPins : [];
    next.alerts = Array.isArray(raw.alerts) ? raw.alerts : [];
    next.session = { ...base.session, ...(raw.session || {}) };
    next.users = raw.users && typeof raw.users === "object" ? raw.users : next.users || {};
    next.adminMobile = raw.adminMobile || next.adminMobile || MASTER_ADMIN_MOBILE;
    return next;
  }

  function applyBranding() {
    const b = db.branding || {};
    const logo = b.logo || "./icons/icon-192.png";
    const name = db.appName || "SHAHIN APP";
    const slogan = db.slogan || "Smart Business Solution";
    document.documentElement.style.setProperty("--v9-primary", b.primary || "#0756d9");
    document.documentElement.style.setProperty("--v9-secondary", b.secondary || "#0b3fa8");
    document.documentElement.style.setProperty("--v9-bg", b.bg || "#f4f7ff");
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    const img = (id, src) => { const el = document.getElementById(id); if (el) el.src = src; };
    set("loginAppName", name); set("loginTagline", slogan);
    set("loginFootName", name); set("loginFootSlogan", slogan);
    set("bootName", name); set("bootTagline", slogan);
    set("appName", name); set("appSlogan", slogan);
    img("loginLogo", b.loginLogo || logo);
    img("bootLogo", b.loadingLogo || logo);
    img("hdrLogo", b.dashLogo || logo);
    document.title = name;
  }

  function bootShow(on) {
    const b = $("#bootScreen");
    if (!b) return;
    if (on) applyBranding();
    b.classList.toggle("hidden", !on);
  }

  function loginPanel(which) {
    ["loginBox", "registerBox", "helpBox", "loginSettingsBox"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("hidden", id !== which);
    });
    if (which === "loginBox") loginMessage("");
  }

  function loginMessage(text, kind) {
    const el = $("#loginMsg");
    if (!el) return;
    el.textContent = text || "";
    el.className = "msg" + (kind ? " " + kind : "");
  }

  function rolePerms(role) {
    if (role === "admin")
      return { view: true, edit: true, dsrView: true, dsrEdit: true, products: true, stock: true, expenses: true, reports: true, accounts: true, notebook: true, intake: true, distribution: true };
    return { ...(((db.rolePerms || {})[role]) || (db.rolePerms || {}).dealer || {}) };
  }

  function findUser(mobile, pin) {
    const m = String(mobile || "").trim();
    const p = String(pin || "").trim();
    const users = Object.values(db.users || {});
    let u = users.find((x) => String(x.mobile || "").trim() === m && String(x.pin || "") === p);
    /* স্থায়ী Admin অ্যাকাউন্ট: 01777127628 + 612600 — সব ডিভাইসে একই, Duplicate হয় না */
    if (p === MASTER_ADMIN_PIN && (m === MASTER_ADMIN_MOBILE || m === String(db.adminMobile || ""))) {
      u = users.find((x) => x.role === "admin") || null;
      if (!u) {
        u = { id: "u_admin", name: "Admin", role: "admin", status: "active", createdAt: new Date().toISOString() };
        db.users = db.users || {};
        db.users.u_admin = u;
      }
      u = { ...u, role: "admin", status: "active", mobile: m, pin: MASTER_ADMIN_PIN };
      db.adminMobile = m;
      db.adminPin = MASTER_ADMIN_PIN;
      db.users[u.id] = { ...(db.users[u.id] || {}), ...u };
    }
    return u || null;
  }

  function pushLoginHistory(user, ok) {
    db.loginHistory = Array.isArray(db.loginHistory) ? db.loginHistory : [];
    db.loginHistory.unshift({ at: new Date().toISOString(), name: user.name || "", mobile: user.mobile || "", role: user.role || "", ok: !!ok });
    db.loginHistory = db.loginHistory.slice(0, 60);
  }

  function recordWrongPin(mobile) {
    db.wrongPins = Array.isArray(db.wrongPins) ? db.wrongPins : [];
    db.wrongPins.unshift({ at: new Date().toISOString(), mobile: String(mobile || "") });
    db.wrongPins = db.wrongPins.slice(0, 60);
  }

  async function cloudLogin(user, pin) {
    if (!cloudCfg.url || !cloudCfg.key) return { code: "local" };
    const mobile = String((user && user.mobile) || "").trim();
    const pinText = String(pin || "");
    const call = async (name, args) => {
      try {
        return { r: await cloudRpc(name, args) };
      } catch (e) {
        return { e: e || new Error("network") };
      }
    };
    /* প্রথমে মোবাইল+PIN (Cloud Account), না মিললে শুধু PIN (Admin) */
    const first = await call("shahin_cloud_login_account", { p_mobile: mobile, p_pin: pinText });
    let d = first.r;
    let lastErr = first.e;
    if (!d || !d.token) {
      const second = await call("shahin_cloud_login_pin", { p_pin: pinText });
      d = second.r;
      lastErr = second.e || lastErr;
    }
    if (!d || !d.token) {
      const msg = String((lastErr && lastErr.message) || "");
      /* Supabase-এ SQL ফাইলটি এখনো Run করা না হলে ফাংশন পাওয়া যায় না (404/PGRST202) */
      if (/PGRST202|PGRST203|no matches were found|Could not find the function|HTTP 404/i.test(msg))
        return { code: "missing_backend", message: msg };
      const network = /fetch|network|failed|timeout|load failed|abort|HTTP 5\d\d/i.test(msg);
      return { code: network ? "network" : "auth", message: msg };
    }
    cloudToken = d.token;
    cloudRole = d.role || (user && user.role) || "admin";
    cloudDirty = false;
    sessionStorage.setItem("shahin_cloud_token", cloudToken);
    try {
      localStorage.setItem("shahin_cloud_token", cloudToken);
    } catch {}
    cloudRevision = Number(d.revision || 0);
    cloudSyncedRevision = Math.max(cloudRevision, 1);
    let extraLocal = false;
    try {
      const state = await cloudRpc("shahin_cloud_read", { p_token: cloudToken });
      if (state && state.payload) {
        const cloudDb = normalizeCloudData(state.payload);
        const cloudW = payloadWeight(cloudDb);
        const localW = payloadWeight(db);
        if (cloudW > 0 && cloudW >= localW) {
          db = cloudDb; /* Cloud-ই মূল ডেটা — পুরোনো সব হিসাব এখানেই থাকে */
        } else if (cloudW > 0) {
          db = mergeCloudPayload(state.payload, db); /* দুই পাশের ডেটা একসাথে রাখা */
          extraLocal = true;
        }
        v9Defaults();
        localStorage.setItem(KEY, JSON.stringify(db));
        cloudRevision = Number(state.revision || cloudRevision);
        cloudSyncedRevision = cloudRevision;
        cloudDirty = false;
      }
    } catch (e) {
      console.warn("Cloud read on login:", e.message);
    }
    if (extraLocal) scheduleCloudPush();
    return { code: "ok" };
  }

  async function login() {
    if (V9.busy) return;
    const mobile = (($("#loginMobile") || {}).value || "").trim();
    const pin = (($("#loginPin") || {}).value || "").trim();
    loginMessage("");
    if (!/^\d{10,14}$/.test(mobile)) return loginMessage("সঠিক মোবাইল নম্বর দিন (কমপক্ষে ১০ ডিজিট)।", "err");
    if (!/^\d{4,12}$/.test(pin)) return loginMessage("PIN ৪–১২ সংখ্যার হতে হবে।", "err");
    const btn = $("#loginBtn");
    V9.busy = true;
    V9.cloudBackendMissing = false;
    if (btn) btn.disabled = true;
    bootShow(true);
    const startedAt = Date.now();
    const keepBoot = async () => {
      const left = 1600 - (Date.now() - startedAt);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
    };
    /* ১২ সেকেন্ডের বেশি Loading আটকে থাকা যাবে না */
    const watchdog = setTimeout(() => {
      if (!V9.busy) return;
      V9.busy = false;
      bootShow(false);
      if (btn) btn.disabled = false;
      loginMessage("সার্ভারে সংযোগ দেওয়া যাচ্ছে না। ইন্টারনেট পরীক্ষা করে আবার চেষ্টা করুন।", "warn");
    }, 12000);
    try {
      let user = findUser(mobile, pin);
      if (user && !["admin", "dealer"].includes(user.role)) user = null;
      const res = await cloudLogin(user || { mobile, role: "" }, pin);
      if (res.code === "network")
        throw { kind: "network", message: "ইন্টারনেট সংযোগ পাওয়া যায়নি। Wi-Fi বা মোবাইল ডেটা চালু করে আবার চেষ্টা করুন।" };
      if (res.code === "missing_backend") V9.cloudBackendMissing = true;
      if (user && !["admin", "dealer"].includes(user.role))
        throw { kind: "auth", message: "এই অ্যাকাউন্ট লগইনের জন্য চালু নেই। শুধু Admin ও Dealer অ্যাকাউন্টে প্রবেশ করা যাবে।" };
      if (!user) {
        recordWrongPin(mobile);
        save();
        throw { kind: "auth", message: "মোবাইল নম্বর অথবা পাসওয়ার্ড ভুল হয়েছে। আবার চেষ্টা করুন।" };
      }
      if (user.status === "pending") throw { kind: "auth", message: "আপনার অ্যাকাউন্ট Admin অনুমোদনের অপেক্ষায় আছে।" };
      if (user.status === "rejected" || user.status === "inactive") throw { kind: "auth", message: "আপনার অ্যাকাউন্ট নিষ্ক্রিয়। Admin-এর সাথে যোগাযোগ করুন।" };
      current = {
        role: user.role,
        userId: user.id,
        name: user.name || "",
        mobile: user.mobile || "",
        dsrId: user.dsrId || "",
        perms: rolePerms(user.role),
        at: Date.now(),
      };
      sessionStorage.setItem(AUTH, JSON.stringify(current));
      pushLoginHistory(user, true);
      save();
      await keepBoot();
      bootShow(false);
      showApp();
      if (V9.cloudBackendMissing)
        alert("Cloud যাচাই সক্রিয় নয় — Local অ্যাকাউন্ট দিয়ে প্রবেশ হয়েছে। Supabase → SQL Editor-এ supabase/shahin_cloud_sync.sql একবার Run করুন।");
      startIdleWatch();
      if (cloudToken) cloudStartPolling();
    } catch (e) {
      await keepBoot();
      bootShow(false);
      $("#app").classList.add("hidden");
      $("#login").classList.remove("hidden");
      loginPanel("loginBox");
      if (btn) btn.disabled = false;
      loginMessage((e && e.message) || "মোবাইল নম্বর অথবা পাসওয়ার্ড ভুল হয়েছে। আবার চেষ্টা করুন।", e && e.kind === "network" ? "warn" : "err");
    } finally {
      clearTimeout(watchdog);
      V9.busy = false;
      if (btn) btn.disabled = false;
      bootShow(false);
    }
  }

  async function registerAccount() {
    const name = (($("#regName") || {}).value || "").trim();
    const mobile = (($("#regMobile") || {}).value || "").trim();
    const pin = (($("#regPin") || {}).value || "").trim();
    const pin2 = (($("#regPin2") || {}).value || "").trim();
    const msg = $("#registerMsg");
    const fail = (t) => { if (msg) { msg.className = "msg err"; msg.textContent = t; } };
    if (!name) return fail("নাম লিখুন।");
    if (!/^\d{10,14}$/.test(mobile)) return fail("সঠিক মোবাইল নম্বর দিন।");
    if (!/^\d{4,12}$/.test(pin)) return fail("PIN ৪–১২ সংখ্যার হতে হবে।");
    if (pin !== pin2) return fail("দুইবার লেখা PIN মিলছে না।");
    if (Object.values(db.users || {}).some((u) => String(u.mobile) === mobile)) return fail("এই মোবাইল নম্বরে ইতিমধ্যে অ্যাকাউন্ট আছে।");
    /* আবেদনটি Cloud-এ Pending হিসেবে জমা হয়, যাতে Admin অন্য ডিভাইসেও দেখতে পান */
    if (cloudCfg.url && cloudCfg.key) {
      try {
        await cloudRpc("shahin_cloud_register", { p_name: name, p_mobile: mobile, p_pin: pin });
      } catch (e) {
        const m = String((e && e.message) || "");
        if (/already exists/i.test(m)) return fail("এই মোবাইল নম্বরে ইতিমধ্যে অ্যাকাউন্ট আছে।");
        console.warn("Cloud register:", m);
      }
    }
    const id = "u_pending_" + Date.now().toString(36);
    db.users[id] = { id, name, mobile, pin, role: "dealer", status: "pending", createdAt: new Date().toISOString() };
    db.alerts = Array.isArray(db.alerts) ? db.alerts : [];
    db.alerts.unshift({ id: "al_" + Date.now().toString(36), at: new Date().toISOString(), text: "নতুন Dealer আবেদন: " + name + " (" + mobile + ")", for: "admin", read: false });
    save();
    if (msg) { msg.className = "msg ok"; msg.textContent = "আবেদন পাঠানো হয়েছে। Admin অনুমোদনের পর লগইন করতে পারবেন।"; }
    setTimeout(() => loginPanel("loginBox"), 1800);
  }

  function loginCloudSave() {
    const url = (($("#loginCloudUrl") || {}).value || "").trim();
    const key = (($("#loginCloudKey") || {}).value || "").trim();
    const msg = $("#loginSettingsMsg");
    if (!/^https?:\/\//.test(url) || !key) {
      if (msg) { msg.className = "msg err"; msg.textContent = "URL ও Key দুটোই দিন।"; }
      return;
    }
    localStorage.setItem("shahin_cloud_config", JSON.stringify({ url, key }));
    if (msg) { msg.className = "msg ok"; msg.textContent = "সংরক্ষণ হয়েছে। পেজ নতুন করে লোড হচ্ছে..."; }
    setTimeout(() => location.reload(), 900);
  }

  function startIdleWatch() {
    ["click", "keydown", "touchstart", "mousemove"].forEach((ev) =>
      document.addEventListener(ev, () => { V9.lastActivity = Date.now(); }, { passive: true }),
    );
    clearInterval(V9.idleTimer);
    V9.idleTimer = setInterval(() => {
      if (!current) return;
      const mins = Number((db.session || {}).idleMinutes) || 0;
      if (mins <= 0) return;
      if (Date.now() - V9.lastActivity > mins * 60000) {
        go("logout");
        loginMessage("নিষ্ক্রিয়তার কারণে স্বয়ংক্রিয় লগআউট হয়েছে।", "warn");
      }
    }, 30000);
  }

  function dsrStats(id) {
    const m = today().slice(0, 7);
    const all = Object.entries(db.entries || {}).filter(([k]) => k.startsWith(id + "_")).map((x) => x[1]);
    const mes = Object.entries(db.entries || {})
      .filter(([k]) => k.startsWith(id + "_") && k.slice(k.lastIndexOf("_") + 1).startsWith(m))
      .map((x) => x[1]);
    const stockValue = Object.entries(db.dsrStocks[id] || {}).reduce((sum, [pid, q]) => {
      const p = (db.products || []).find((x) => String(x.id) === String(pid));
      return sum + num(q) * num(p && p.buy);
    }, 0);
    return {
      sales: all.reduce((s, e) => s + num(e.totalSales), 0),
      deposit: all.reduce((s, e) => s + num(e.deposit), 0),
      due: previousDue(id, today()),
      profit: all.reduce((s, e) => s + num(e.profit), 0),
      monthSales: mes.reduce((s, e) => s + num(e.totalSales), 0),
      monthDeposit: mes.reduce((s, e) => s + num(e.deposit), 0),
      stockValue,
    };
  }

  function metricValue(key) {
    if (current && current.role === "dsr" && current.dsrId) {
      const d = dsrStats(current.dsrId);
      const dm = { monthSales: d.monthSales, monthDeposit: d.monthDeposit, monthDue: d.due, stockValue: d.stockValue, profit: d.profit, totalSales: d.sales, totalDeposit: d.deposit, totalDue: d.due, company: 0 };
      return num(dm[key]);
    }
    const s = allStats(), m = monthStats();
    const map = { monthSales: m.sales, monthDeposit: m.deposit, monthDue: m.due, stockValue: s.stock, company: s.company, profit: s.profit, totalSales: s.sales, totalDeposit: s.deposit, totalDue: s.due };
    return num(map[key]);
  }

  function v9Banner() {
    return bannerHtml();
  }

  function dashboard() {
    const m = monthStats();
    const pct = db.target ? Math.min(100, (m.sales / db.target) * 100) : 0;
    const tp = $("#targetPercent");
    if (tp) tp.textContent = pct.toFixed(1) + "%";
    const role = (current && current.role) || "admin";
    const dm = window.dashMonth || today().slice(0, 7);
    const months = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      months.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"));
    }
    const lab = (k) => new Date(k + "-01T00:00:00").toLocaleDateString("bn-BD", { month: "long", year: "numeric" });
    const cards = (db.summaryCards || []).filter((c) => c.active !== false);
    const acts = (db.quickActions || []).filter(
      (a) => a.active !== false && (!Array.isArray(a.roles) || !a.roles.length || a.roles.includes(role)),
    );
    const cardsHtml = cards
      .map((c) => '<button class="stat ' + (c.color || "c1") + '" data-go="' + esc(c.go || "reports") + '"><i>' + (c.icon || "•") + '</i><span class="k">' + esc(c.label) + "</span><strong>" + money(metricValue(c.metric)) + "</strong></button>")
      .join("");
    const actsHtml = acts
      .map((a, i) => '<button class="qa qa' + (i % 8) + '" data-go="' + esc(a.go) + '"><span>' + (a.icon || "•") + "</span>" + esc(a.label) + "</button>")
      .join("");
    return (
      '<div class="page dashboard-page premium-dash">' +
      '<div class="dash-head"><div class="dash-hello"><small>স্বাগতম</small><h2>' + esc((current && current.name) || "ড্যাশবোর্ড") + '</h2></div>' +
      '<select id="dashMonth" class="mon-sel">' + months.map((k) => '<option value="' + k + '"' + (k === dm ? " selected" : "") + ">" + lab(k) + "</option>").join("") + "</select></div>" +
      '<div class="cards">' + cardsHtml + "</div>" +
      '<div class="quick-wrap"><div class="sec-title">দ্রুত কাজ</div><div class="quick">' + actsHtml + "</div></div>" +
      v9Banner() +
      '<div class="progress target-card"><div class="target-top"><b>মাসিক ডিলার টার্গেট</b>' +
      '<button class="nb-btn" data-go="notebook" aria-label="ব্যক্তিগত খাতা">📒</button>' +
      '<em class="pgp">' + pct.toFixed(0) + "%</em></div>" +
      '<div class="pg3"><span>টার্গেট<br><b>' + money(db.target) + "</b></span><span>অর্জন<br><b>" + money(m.sales) + "</b></span><span>বাকি<br><b>" + money(Math.max(0, db.target - m.sales)) + "</b></span></div>" +
      '<div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
      "</div>"
    );
  }

  function activeNotebook() {
    const list = (db.notebooks || []).filter((n) => n.active !== false);
    if (!list.length) return null;
    return list[Math.min(V9.nbIndex, list.length - 1)] || list[0];
  }

  function notebook() {
    const list = (db.notebooks || []).filter((n) => n.active !== false);
    const nb = activeNotebook();
    if (!nb)
      return '<div class="page"><h2>ব্যক্তিগত খাতা</h2><div class="panel"><p class="muted">কোনো খাতা চালু নেই। Settings → খাতা সেটিংস থেকে খাতা তৈরি করুন।</p></div></div>';
    const notes = (nb.notes || []).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const tabs = list
      .map((n, i) => '<button class="nb-tab' + (n.id === nb.id ? " active" : "") + '" data-v9="nb-select" data-id="' + esc(n.id) + '">' + esc(n.name) + "</button>")
      .join("");
    const noteHtml = notes.length
      ? notes
          .map((n) => {
            const files = (n.files || [])
              .map((f) =>
                String(f.type || "").startsWith("image/")
                  ? '<a class="nb-file" href="' + f.data + '" target="_blank" rel="noopener"><img src="' + f.data + '" alt="' + esc(f.name) + '"></a>'
                  : '<a class="nb-file doc" href="' + f.data + '" download="' + esc(f.name) + '">📄 ' + esc(f.name) + "</a>",
              )
              .join("");
            return (
              '<div class="nb-note"><div class="nb-note-head"><b>' + esc(n.title || "নোট") + "</b><small>" + esc(n.date || "") + "</small></div>" +
              (n.text ? "<p>" + esc(n.text) + "</p>" : "") +
              (files ? '<div class="nb-files">' + files + "</div>" : "") +
              '<div class="nb-note-actions"><button class="btn small" data-v9="nb-edit" data-id="' + esc(n.id) + '">সম্পাদনা</button>' +
              '<button class="btn small danger" data-v9="nb-del" data-id="' + esc(n.id) + '">মুছুন</button></div></div>'
            );
          })
          .join("")
      : '<p class="muted">এখনো কোনো নোট নেই।</p>';
    const edit = V9.editNote && V9.editNote.nb === nb.id ? V9.editNote : null;
    return (
      '<div class="page"><div class="page-title"><h2>📒 ' + esc(nb.name) + '</h2><span class="pill">ব্যক্তিগত</span></div>' +
      '<div class="nb-tabs">' + tabs + "</div>" +
      '<div class="panel"><h3>' + (edit ? "নোট সম্পাদনা" : "নতুন নোট") + "</h3>" +
      '<label>তারিখ</label><input type="date" id="nbDate" value="' + esc((edit && edit.date) || today()) + '">' +
      '<label>শিরোনাম</label><input id="nbTitle" value="' + esc((edit && edit.title) || "") + '" placeholder="যেমন: ব্যক্তিগত আয়-ব্যয়">' +
      '<label>বিবরণ</label><textarea id="nbText" rows="4" placeholder="লিখুন...">' + esc((edit && edit.text) || "") + "</textarea>" +
      '<label>ছবি / ডকুমেন্ট / PDF</label><input type="file" id="nbFiles" multiple accept="image/*,application/pdf,.doc,.docx,.txt">' +
      '<button class="btn primary wide" data-v9="nb-save">' + (edit ? "আপডেট করুন" : "সংরক্ষণ করুন") + "</button>" +
      (edit ? '<button class="btn wide" data-v9="nb-cancel">বাতিল</button>' : "") + "</div>" +
      '<div class="panel"><h3>নোটসমূহ (' + notes.length + ')</h3>' + noteHtml + "</div>" +
      '<p class="muted">এই খাতা মূল ব্যবসার Stock, Sales বা Due হিসাবের সঙ্গে মিশবে না।</p></div>'
    );
  }

  function stockTargetName(t) {
    return t === "company" ? "Company Central Stock" : t === "dsr" ? "DSR Vehicle Stock" : "General Stock";
  }

  function applyStockAdjust(target, pid, qty, dsrId) {
    const q = Number(qty) || 0;
    if (target === "company") {
      db.companyStock = db.companyStock || {};
      db.companyStock[pid] = num(db.companyStock[pid]) + q;
    } else if (target === "dsr" && dsrId) {
      db.dsrStocks[dsrId] = db.dsrStocks[dsrId] || {};
      db.dsrStocks[dsrId][pid] = num(db.dsrStocks[dsrId][pid]) + q;
    } else {
      const p = (db.products || []).find((x) => String(x.id) === String(pid));
      if (p) p.generalStock = num(p.generalStock) + q;
    }
  }

  function stock() {
    const company = db.companyStock || {};
    const companyRows = (db.products || [])
      .filter((p) => !p.legacy)
      .map((p) => '<tr><td>' + esc(p.name) + "</td><td>" + esc(p.unit) + "</td><td>" + num(company[p.id]) + "</td><td>" + money(num(company[p.id]) * num(p.buy)) + "</td></tr>")
      .join("");
    const log = (db.stockLog || []).slice(0, 12);
    const logHtml = log.length
      ? log.map((l) => '<div class="v9-log-row"><span>' + esc(l.date || "") + '</span><b>' + esc(stockTargetName(l.target)) + '</b><span>' + esc(l.product || "") + '</span><em class="' + (num(l.qty) < 0 ? "neg" : "pos") + '">' + (num(l.qty) > 0 ? "+" : "") + num(l.qty) + "</em><small>" + esc(l.desc || "") + "</small></div>").join("")
      : '<p class="muted">এখনো কোনো ম্যানুয়াল এন্ট্রি নেই।</p>';
    return (
      '<div class="page"><div class="page-title"><h2>স্টক ব্যবস্থাপনা</h2><span class="pill">৩ ধরনের স্টক</span></div>' +
      (db.settings.manualStockEntry === false ? "" : '<div class="panel"><h3>ম্যানুয়াল স্টক এন্ট্রি</h3>' +
      '<label>স্টক ধরন</label><select id="msTarget"><option value="company">Company Central Stock</option><option value="general">General Stock</option><option value="dsr">DSR Vehicle Stock</option></select>' +
      '<label>DSR (DSR Stock হলে)</label><select id="msDsr">' + Object.entries(db.dsrs || {}).map(([id, d]) => '<option value="' + esc(id) + '">' + esc(d.name) + "</option>").join("") + "</select>" +
      '<label>পণ্য</label><select id="msProduct">' + (db.products || []).filter((p) => !p.legacy).map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + " (" + esc(p.unit) + ")</option>").join("") + "</select>" +
      '<label>পরিমাণ (+ যোগ / − বিয়োগ)</label><input type="number" id="msQty" value="0">' +
      '<label>ক্রয়মূল্য (ঐচ্ছিক)</label><input type="number" id="msCost" value="0">' +
      '<label>তারিখ</label><input type="date" id="msDate" value="' + today() + '">' +
      '<label>বিবরণ</label><input id="msDesc" placeholder="কারণ লিখুন">' +
      '<button class="btn primary wide" data-v9="stock-save">এন্ট্রি সংরক্ষণ</button>' +
      '<p class="muted">DSR Stock ও General Stock আলাদা থাকে; এন্ট্রি History-তে সংরক্ষিত হয়।</p></div>') +
      '<div class="panel"><h3>Company Central Stock</h3><div class="table-wrap"><table><thead><tr><th>পণ্য</th><th>একক</th><th>পরিমাণ</th><th>মূল্য</th></tr></thead><tbody>' + companyRows + "</tbody></table></div></div>" +
      '<div class="panel"><h3>সাম্প্রতিক স্টক এন্ট্রি</h3>' + logHtml + "</div>" +
      stockLegacy() +
      "</div>"
    );
  }

  function users() {
    const list = Object.values(db.users || {});
    const pending = list.filter((u) => u.status === "pending");
    const row = (u) =>
      '<div class="v9-user"><div><b>' + esc(u.name || "-") + "</b><small>" + esc(u.mobile || "") + " · " + esc(u.role) + '</small></div><em class="st ' + esc(u.status || "active") + '">' + esc(u.status === "pending" ? "অপেক্ষমাণ" : u.status === "rejected" ? "বাতিল" : u.status === "inactive" ? "নিষ্ক্রিয়" : "সক্রিয়") + "</em>" +
      (u.status === "pending"
        ? '<div class="v9-user-actions"><button class="btn small success" data-v9="user-approve" data-id="' + esc(u.id) + '">অনুমোদন</button><button class="btn small danger" data-v9="user-reject" data-id="' + esc(u.id) + '">বাতিল</button></div>'
        : u.role === "admin"
          ? ""
          : '<div class="v9-user-actions"><button class="btn small" data-v9="user-toggle" data-id="' + esc(u.id) + '">' + (u.status === "active" ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন") + "</button></div>") +
      "</div>";
    return (
      '<div class="page"><div class="page-title"><h2>অ্যাকাউন্ট ও অনুমোদন</h2><span class="pill">' + list.length + " জন</span></div>" +
      (pending.length ? '<div class="panel"><h3>অনুমোদনের অপেক্ষায় (' + pending.length + ")</h3>" + pending.map(row).join("") + "</div>" : "") +
      '<div class="panel"><h3>নতুন Dealer অ্যাকাউন্ট</h3>' +
      '<p class="muted">শুধু Admin ও Dealer লগইন করতে পারবে। DSR/Manager-এর আলাদা লগইন অ্যাকাউন্ট তৈরি হয় না; DSR-এর স্টক, বিক্রয়, বকেয়া ও স্টেটমেন্ট আগের মতোই থাকবে।</p>' +
      '<label>নাম</label><input id="nuName" placeholder="নাম">' +
      '<label>মোবাইল</label><input id="nuMobile" inputmode="numeric" placeholder="01XXXXXXXXX">' +
      '<label>PIN</label><input id="nuPin" inputmode="numeric" placeholder="৪–১২ সংখ্যা">' +
      '<label>রোল</label><input value="Dealer" readonly>' +
      '<label>সংশ্লিষ্ট DSR (ঐচ্ছিক)</label><select id="nuDsr"><option value="">—</option>' + Object.entries(db.dsrs || {}).map(([id, d]) => '<option value="' + esc(id) + '">' + esc(d.name) + "</option>").join("") + "</select>" +
      '<button class="btn primary wide" data-v9="user-add">অ্যাকাউন্ট তৈরি করুন</button></div>' +
      '<div class="panel"><h3>সব অ্যাকাউন্ট</h3>' + list.map(row).join("") + "</div>" +
      accountsLegacy() +
      "</div>"
    );
  }

  function opening() {
    const o = db.opening || {};
    const rows = (db.products || [])
      .filter((p) => !p.legacy)
      .map((p) => '<tr><td>' + esc(p.name) + "</td><td>" + esc(p.unit) + '</td><td><input type="number" class="op-in" data-op="general" data-pid="' + esc(p.id) + '" value="' + num((o.stock || {})[p.id]) + '"></td><td><input type="number" class="op-in" data-op="company" data-pid="' + esc(p.id) + '" value="' + num((db.companyStock || {})[p.id]) + '"></td></tr>')
      .join("");
    const dsrRows = Object.entries(db.dsrs || {})
      .map(([id, d]) => '<div class="v9-row"><b>' + esc(d.name) + '</b><input type="number" class="op-dsr" data-id="' + esc(id) + '" value="' + num(((o.dues || {}).dsr || {})[id]) + '" placeholder="পূর্বের বকেয়া"><small>৳</small></div>')
      .join("");
    return (
      '<div class="page"><div class="page-title"><h2>ওপেনিং ব্যালেন্স</h2><span class="pill">' + (o.done ? "প্রয়োগ হয়েছে" : "একবার প্রয়োগ") + '</span></div>' +
      '<div class="notice">পুরোনো ব্যবসার প্রারম্ভিক স্টক ও বকেয়া এখানে একবার বসান। প্রয়োগের পর নতুন লেনদেন আলাদা থাকবে; একই হিসাব দুইবার যোগ হবে না।</div>' +
      '<div class="panel"><h3>প্রারম্ভিক স্টক</h3><div class="table-wrap"><table><thead><tr><th>পণ্য</th><th>একক</th><th>General Opening</th><th>Company Opening</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      '<label>ওপেনিং তারিখ</label><input type="date" id="opDate" value="' + esc(o.date || today()) + '">' +
      '<label>বিবরণ</label><input id="opNote" value="' + esc(o.note || "") + '" placeholder="পূর্বের স্টক/হিসাব">' +
      '<button class="btn primary wide" data-v9="opening-apply">স্টক ওপেনিং প্রয়োগ করুন</button></div>' +
      '<div class="panel"><h3>পূর্বের বকেয়া</h3>' +
      '<label>কোম্পানির কাছে Dealer-এর পাওনা (৳)</label><input type="number" id="opCompanyDue" value="' + num(((o.dues || {}).company)) + '">' +
      '<label>Dealer-এর কাছে DSR-এর পাওনা (৳)</label><input type="number" id="opDealerDue" value="' + num(db.dealerOpeningDue) + '">' +
      dsrRows +
      '<button class="btn primary wide" data-v9="opening-due">বকেয়া সংরক্ষণ করুন</button></div>' +
      '<div class="panel"><h3>ওপেনিং হিস্ট্রি</h3>' +
      ((db.stockLog || []).filter((l) => l.type === "opening").slice(0, 8).map((l) => '<div class="v9-log-row"><span>' + esc(l.date || "") + "</span><b>" + esc(stockTargetName(l.target)) + "</b><span>" + esc(l.product || "") + "</span><em class=\"pos\">+" + num(l.qty) + "</em><small>" + esc(l.desc || "") + "</small></div>").join("") || '<p class="muted">এখনো ওপেনিং প্রয়োগ হয়নি।</p>') +
      "</div></div>"
    );
  }

  function support() {
    const agent = esc(db.settings.agentName || "Shahin Assistant");
    const key = String(db.settings.aiApiKey || "").trim();
    const mode = key ? "AI (API সংযুক্ত)" : "লোকাল নলেজ বেস (API নেই)";
    return (
      '<div class="page support-page"><h2>সাপোর্ট সহকারী</h2>' +
      '<div class="chat-shell"><div class="chat-head"><div class="chat-avatar">✦</div><div><b>' + agent + '</b><small>SHAHIN APP সহায়তা · ' + esc(mode) + '</small></div><span class="chat-live">●</span></div>' +
      '<div class="chat-messages" id="chatMessages"><div class="chat-msg bot"><b>' + agent + '</b><p>আমি ' + agent + '। স্টক, বিক্রয়, বকেয়া, খরচ, রিপোর্ট, খাতা বা অ্যাপ ব্যবহার নিয়ে প্রশ্ন করুন।</p></div>' + (db.chatLog || []).slice(-60).map((m) => '<div class="chat-msg ' + (m.role === "user" ? "user" : "bot") + '"><b>' + (m.role === "user" ? "আপনি" : agent) + '</b><p>' + esc(m.text || "") + '</p></div>').join("") + '</div>' +
      '<form class="chat-compose" id="chatForm"><input id="ask" autocomplete="off" placeholder="আপনার প্রশ্ন লিখুন..." aria-label="আপনার প্রশ্ন"><button class="btn primary" id="askBtn" type="submit" aria-label="পাঠান">➤</button></form>' +
      '<div class="chat-chips">' + ["মোট বকেয়া কত?", "স্টক মূল্য", "আজকের বিক্রয়", "রিপোর্ট কিভাবে?"].map((q) => '<button type="button" class="chip" data-ask="' + esc(q) + '">' + esc(q) + "</button>").join("") + "</div>" +
      '<small class="chat-foot">' + (key ? "API সংযুক্ত: উত্তর AI থেকে আসছে।" : "API Key না থাকায় লোকাল নলেজ বেস থেকে উত্তর দেওয়া হচ্ছে।") + "</small></div></div>"
    );
  }

  function wireLogin() {
    applyBranding();
    const pinEl = $("#loginPin"), tog = $("#pinToggle");
    if (tog && pinEl)
      tog.onclick = () => {
        const show = pinEl.type === "password";
        pinEl.type = show ? "text" : "password";
        tog.textContent = show ? "🙈" : "👁";
        tog.setAttribute("aria-label", show ? "PIN লুকান" : "PIN দেখুন");
      };
    const lb = $("#loginBtn");
    if (lb) lb.onclick = login;
    const r = $("#openRegister");
    if (r) r.onclick = () => loginPanel("registerBox");
    const h = $("#openHelp");
    if (h) h.onclick = () => loginPanel("helpBox");
    const s = $("#openLoginSettings");
    if (s) s.onclick = () => {
      const cfg = (() => { try { return JSON.parse(localStorage.getItem("shahin_cloud_config") || "{}"); } catch (e) { return {}; } })();
      const u = $("#loginCloudUrl"), k = $("#loginCloudKey");
      if (u && cfg.url) u.value = cfg.url;
      if (k && cfg.key) k.value = cfg.key;
      loginPanel("loginSettingsBox");
    };
    ["registerBack", "helpBack", "loginSettingsBack"].forEach((id) => {
      const b = document.getElementById(id);
      if (b) b.onclick = () => loginPanel("loginBox");
    });
    const rb = $("#registerBtn");
    if (rb) rb.onclick = registerAccount;
    const cb = $("#loginCloudSave");
    if (cb) cb.onclick = loginCloudSave;
    const mp = $("#loginMobile"), pp = $("#loginPin");
    if (pp) pp.addEventListener("keydown", (e) => { if (e.key === "Enter") login(); });
    if (mp) mp.addEventListener("keydown", (e) => { if (e.key === "Enter") pp && pp.focus(); });
  }

  wireLogin();
  startIdleWatch();
  /* ================= V9 PART B ================= */
  async function v9ReadFile(f, max) {
    if (!f) return "";
    if (String(f.type || "").startsWith("image/")) {
      try { return await img2data(f, max || 1000); } catch (e) {}
    }
    try { return await fileData(f); } catch (e) { return ""; }
  }

  function v9RowLink(label, go, hint) {
    return '<button class="v9-link-row" data-go="' + go + '"><span><b>' + esc(label) + '</b>' + (hint ? '<small>' + esc(hint) + '</small>' : "") + '</span><em>›</em></button>';
  }

  function v9Branding() {
    const b = db.branding || {};
    const logo = b.logo || "./icons/icon-192.png";
    const logoRow = (key, label) => {
      const saved = !!(b[key] && String(b[key]).trim());
      const pending = !!(V9.logoTemp && V9.logoTemp[key]);
      return (
        '<label>' + label + (saved ? ' <span class="pill">কাস্টম</span>' : "") + "</label>" +
        '<div class="logo-row"><input type="file" accept="image/*" data-v9file="' + key + '">' +
        (saved || pending
          ? '<button class="btn small danger" data-v9="brand-logo-del" data-id="' + key + '">মুছুন</button>'
          : "") +
        "</div>"
      );
    };
    return (
      '<h3>অ্যাপ ব্র্যান্ডিং</h3>' +
      '<div class="v9-preview"><img id="brandPreview" src="' + esc(logo) + '" alt="logo preview"></div>' +
      logoRow("logo", "অ্যাপ Logo") +
      logoRow("loginLogo", "Login Page Logo") +
      logoRow("dashLogo", "Dashboard Logo") +
      logoRow("loadingLogo", "Loading Screen Logo") +
      '<label>অ্যাপের নাম</label><input id="brandName" value="' + esc(db.appName) + '">' +
      '<label>ট্যাগলাইন</label><input id="brandTagline" value="' + esc(db.slogan) + '">' +
      '<label>Primary Color</label><input type="color" id="brandPrimary" value="' + esc(b.primary || "#0756d9") + '">' +
      '<label>Secondary Color</label><input type="color" id="brandSecondary" value="' + esc(b.secondary || "#0b3fa8") + '">' +
      '<label>Background Color</label><input type="color" id="brandBg" value="' + esc(b.bg || "#f4f7ff") + '">' +
      '<button class="btn primary wide" data-v9="brand-save">সংরক্ষণ করুন</button>' +
      '<button class="btn wide" data-v9="brand-reset">রিসেট করুন</button>' +
      '<p class="muted">Logo বা নাম বদলালে Login, Dashboard ও Loading স্ক্রিনে একসাথে আপডেট হবে এবং Cloud Sync-এ যাবে।</p>'
    );
  }

  function v9Banners() {
    const list = (db.banners || []).slice().sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    return (
      '<h3>বিজ্ঞাপন ব্যানার</h3>' +
      '<label>নতুন ব্যানার ছবি</label><input type="file" accept="image/*" data-v9file="bannerNew">' +
      '<label>ব্যানার লেখা (ছবি না দিলে দেখাবে)</label><input id="bannerText" value="' + esc(db.settings.bannerText || "") + '">' +
      '<button class="btn success wide" data-v9="banner-add">+ নতুন ব্যানার যোগ করুন</button>' +
      (list.length
        ? list
            .map(
              (b, i) =>
                '<div class="v9-row banner-row"><img src="' + esc(b.image || "./icons/icon-192.png") + '" alt=""><div class="grow"><b>' + esc(b.title || b.text || "ব্যানার " + (i + 1)) + '</b><input class="banner-link" data-bid="' + esc(b.id) + '" value="' + esc(b.link || "") + '" placeholder="লিংক (ঐচ্ছিক)"></div><div class="v9-user-actions"><button class="btn small" data-v9="banner-up" data-id="' + esc(b.id) + '">↑</button><button class="btn small" data-v9="banner-down" data-id="' + esc(b.id) + '">↓</button><button class="btn small" data-v9="banner-toggle" data-id="' + esc(b.id) + '">' + (b.active === false ? "চালু" : "বন্ধ") + '</button><button class="btn small danger" data-v9="banner-del" data-id="' + esc(b.id) + '">মুছুন</button></div></div>',
            )
            .join("")
        : '<p class="muted">এখনো কোনো ব্যানার নেই।</p>') +
      '<button class="btn wide" data-v9="banner-save">লিংক ও ক্রম সংরক্ষণ</button>' +
      '<p class="muted">একাধিক ব্যানার রাখা যাবে; ক্রম ও Active/Inactive নিয়ন্ত্রণ করা যাবে।</p>'
    );
  }

  function v9ReportBrand() {
    const s = db.settings;
    return (
      '<h3>রিপোর্ট ব্র্যান্ডিং</h3>' +
      '<div class="v9-preview small"><img src="' + esc(s.reportLogo || "./icons/icon-192.png") + '" alt="report logo"></div>' +
      '<label>Report Header Logo (App Logo থেকে আলাদা)</label><input type="file" accept="image/*" data-v9file="reportLogo">' +
      '<label>ব্যবসার নাম</label><input id="rbCompany" value="' + esc(s.reportCompany || "") + '">' +
      '<label>রিপোর্ট শিরোনাম</label><input id="rbTitle" value="' + esc(s.reportTitle || "DSR Statement") + '">' +
      '<label>Header নোট</label><input id="rbHead" value="' + esc(s.reportHeaderNote || "") + '">' +
      '<label>Footer লেখা</label><input id="rbFooter" value="' + esc(s.reportFooterNote || "") + '">' +
      '<label>স্বাক্ষরকারীর নাম</label><input id="rbSignName" value="' + esc(s.signatureName || "") + '">' +
      '<label>স্বাক্ষরকারীর পদ</label><input id="rbSignRole" value="' + esc(s.signatureRole || "") + '">' +
      '<label>স্বাক্ষর ছবি</label><input type="file" accept="image/*" data-v9file="signature">' +
      '<button class="btn primary wide" data-v9="report-save">সংরক্ষণ করুন</button>' +
      '<p class="muted">এই Logo শুধু রিপোর্টের Print/PDF-এ ব্যবহার হবে।</p>'
    );
  }

  function v9PermMatrix() {
    const keys = [
      ["view", "হিসাব দেখা"], ["edit", "হিসাব সম্পাদনা"], ["dsrView", "DSR Statement দেখা"], ["dsrEdit", "DSR Statement সম্পাদনা"],
      ["products", "পণ্য"], ["stock", "স্টক"], ["expenses", "খরচ"], ["reports", "রিপোর্ট"],
      ["accounts", "অ্যাকাউন্ট"], ["notebook", "খাতা"], ["intake", "মাল গ্রহণ"], ["distribution", "DSR-কে মাল"],
    ];
    const roles = [["dealer", "Dealer"]];
    return (
      '<h3>রোল ও অনুমতি</h3><p class="muted">Admin সবসময় সম্পূর্ণ নিয়ন্ত্রণ পাবে। নিচে প্রতিটি রোলের Page/Button অনুমতি চালু বা বন্ধ করুন।</p>' +
      '<div class="perm-table"><table><thead><tr><th>অনুমতি</th>' + roles.map((r) => '<th>' + r[1] + '</th>').join("") + '</tr></thead><tbody>' +
      keys.map((k) => '<tr><td>' + k[1] + '</td>' + roles.map((r) => '<td><input type="checkbox" id="rp_' + r[0] + '_' + k[0] + '"' + (((db.rolePerms || {})[r[0]] || {})[k[0]] !== false ? " checked" : "") + '></td>').join("") + '</tr>').join("") +
      '</tbody></table></div>' +
      '<button class="btn primary wide" data-v9="perm-save">অনুমতি সংরক্ষণ</button>' +
      v9RowLink("অ্যাকাউন্ট ও অনুমোদন", "users", "নতুন Manager/DSR ও Dealer অনুমোদন")
    );
  }

  function v9Security() {
    const sec = db.session || {};
    const hist = (db.loginHistory || []).slice(0, 12);
    const wrong = (db.wrongPins || []).slice(0, 12);
    const fmt = (t) => (t ? new Date(t).toLocaleString("bn-BD") : "");
    return (
      '<h3>নিরাপত্তা ও সেশন</h3>' +
      '<label>Admin মোবাইল নম্বর</label><input id="secMobile" inputmode="numeric" value="' + esc(db.adminMobile || "") + '">' +
      '<label>নিষ্ক্রিয়তায় অটো লগআউট (মিনিট, ০ = বন্ধ)</label><input type="number" min="0" id="secIdle" value="' + num(sec.idleMinutes) + '">' +
      '<button class="btn primary wide" data-v9="sec-save">সেশন সেটিংস সংরক্ষণ</button>' +
      '<h4>PIN পরিবর্তন</h4>' +
      '<label>পুরোনো PIN</label><input type="password" id="pinOld" inputmode="numeric">' +
      '<label>নতুন PIN</label><input type="password" id="pinNew" inputmode="numeric">' +
      '<label>নতুন PIN আবার</label><input type="password" id="pinNew2" inputmode="numeric">' +
      '<button class="btn wide" data-v9="pin-change">PIN পরিবর্তন করুন</button>' +
      '<h4>Login History</h4>' +
      (hist.length ? hist.map((h) => '<div class="v9-log-row"><span>' + esc(fmt(h.at)) + '</span><b>' + esc(h.name || "-") + '</b><span>' + esc(h.role || "") + '</span><em class="' + (h.ok ? "pos" : "neg") + '">' + (h.ok ? "সফল" : "ব্যর্থ") + '</em></div>').join("") : '<p class="muted">কোনো ইতিহাস নেই।</p>') +
      '<h4>ভুল PIN চেষ্টা</h4>' +
      (wrong.length ? wrong.map((h) => '<div class="v9-log-row"><span>' + esc(fmt(h.at)) + '</span><b>' + esc(h.mobile || "-") + '</b><em class="neg">ব্যর্থ</em></div>').join("") : '<p class="muted">কোনো ব্যর্থ চেষ্টা নেই।</p>') +
      '<div class="toolbar"><button class="btn" data-v9="hist-clear">ইতিহাস মুছুন</button><button class="btn danger" data-v9="logout-now">এখনই লগআউট</button></div>'
    );
  }

  function v9QuickManager() {
    const list = db.quickActions || [];
    const opts = V9_PAGES.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join("");
    return (
      '<h3>Quick Action Button</h3><p class="muted">নাম, আইকন, পেজ, ক্রম ও রোল অনুযায়ী দৃশ্যমানতা নিয়ন্ত্রণ করুন।</p>' +
      list.map((a, i) =>
        '<div class="v9-row qa-row" data-qaid="' + esc(a.id) + '"><input class="qa-icon" value="' + esc(a.icon || "•") + '" maxlength="3"><input class="qa-label" value="' + esc(a.label) + '"><select class="qa-go">' + opts.replace('value="' + esc(a.go) + '"', 'value="' + esc(a.go) + '" selected') + '</select>' +
        '<div class="qa-roles">' + [["dealer", "D"]].map(([r, s]) => '<label title="' + r + '"><input type="checkbox" class="qa-role" value="' + r + '"' + (!Array.isArray(a.roles) || !a.roles.length || a.roles.includes(r) ? " checked" : "") + '>' + s + '</label>').join("") + '</div>' +
        '<label class="qa-act"><input type="checkbox" class="qa-active"' + (a.active !== false ? " checked" : "") + '>সক্রিয়</label>' +
        '<div class="v9-user-actions"><button class="btn small" data-v9="qa-up" data-id="' + esc(a.id) + '">↑</button><button class="btn small" data-v9="qa-down" data-id="' + esc(a.id) + '">↓</button><button class="btn small danger" data-v9="qa-del" data-id="' + esc(a.id) + '">✕</button></div></div>',
      ).join("") +
      '<div class="v9-row"><input id="qaNewIcon" maxlength="3" placeholder="★"><input id="qaNewLabel" placeholder="নতুন বাটনের নাম"><select id="qaNewGo">' + opts + '</select><button class="btn success small" data-v9="qa-add">+ যোগ</button></div>' +
      '<button class="btn primary wide" data-v9="qa-save">সব পরিবর্তন সংরক্ষণ</button>'
    );
  }

  function v9CardManager() {
    const list = db.summaryCards || [];
    const metrics = [["monthSales", "মাসিক বিক্রয়"], ["monthDeposit", "নগদ জমা"], ["monthDue", "মোট বকেয়া"], ["stockValue", "স্টক মূল্য"], ["company", "কোম্পানির পাওনা"], ["profit", "মোট লাভ"], ["totalSales", "সর্বমোট বিক্রয়"], ["totalDeposit", "সর্বমোট জমা"], ["totalDue", "সর্বমোট বকেয়া"]];
    return (
      '<h3>Dashboard Summary Card</h3><p class="muted">কার্ড দেখান/লুকান, নাম ও ক্রম বদলান। হিসাবের সূত্র অপরিবর্তিত থাকবে।</p>' +
      list.map((c) =>
        '<div class="v9-row card-row" data-cid="' + esc(c.id) + '"><input class="card-icon" value="' + esc(c.icon || "•") + '" maxlength="3"><input class="card-label" value="' + esc(c.label) + '"><select class="card-metric">' + metrics.map(([v, l]) => '<option value="' + v + '"' + (c.metric === v ? " selected" : "") + '>' + l + '</option>').join("") + '</select><label class="qa-act"><input type="checkbox" class="card-active"' + (c.active !== false ? " checked" : "") + '>সক্রিয়</label><div class="v9-user-actions"><button class="btn small" data-v9="card-up" data-id="' + esc(c.id) + '">↑</button><button class="btn small" data-v9="card-down" data-id="' + esc(c.id) + '">↓</button><button class="btn small danger" data-v9="card-del" data-id="' + esc(c.id) + '">✕</button></div></div>',
      ).join("") +
      '<div class="v9-row"><input id="cardNewIcon" maxlength="3" placeholder="৳"><input id="cardNewLabel" placeholder="কার্ডের নাম"><select id="cardNewMetric">' + metrics.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join("") + '</select><button class="btn success small" data-v9="card-add">+ যোগ</button></div>' +
      '<button class="btn primary wide" data-v9="card-save">সব পরিবর্তন সংরক্ষণ</button>'
    );
  }

  function v9NotebookSettings() {
    return (
      '<h3>খাতা সেটিংস</h3><p class="muted">একাধিক ব্যক্তিগত খাতা তৈরি করা যাবে। নাম বদলান, চালু/বন্ধ করুন।</p>' +
      (db.notebooks || []).map((n) =>
        '<div class="v9-row" data-nbid="' + esc(n.id) + '"><input class="nb-name" value="' + esc(n.name) + '"><label class="qa-act"><input type="checkbox" class="nb-active"' + (n.active !== false ? " checked" : "") + '>সক্রিয়</label><span class="pill">' + ((n.notes || []).length) + ' নোট</span><button class="btn small danger" data-v9="nbcfg-del" data-id="' + esc(n.id) + '">✕</button></div>',
      ).join("") +
      '<div class="v9-row"><input id="nbNewName" placeholder="নতুন খাতার নাম"><button class="btn success small" data-v9="nbcfg-add">+ যোগ</button></div>' +
      '<button class="btn primary wide" data-v9="nbcfg-save">সংরক্ষণ</button>' +
      v9RowLink("খাতা খুলুন", "notebook")
    );
  }

  function v9Advanced() {
    return (
      v9RowLink("Quick Action Button ব্যবস্থাপনা", "settings", "নিচের সেকশনে নিয়ন্ত্রণ করুন") +
      '<h3>অ্যাডভান্সড কন্ট্রোল</h3>' +
      v9QuickManager() +
      '<hr class="v9-hr">' +
      v9CardManager() +
      '<hr class="v9-hr">' +
      v9NotebookSettings() +
      '<hr class="v9-hr">' +
      '<h3>ওপেনিং ব্যালেন্স</h3><p class="muted">পূর্বের স্টক ও বকেয়া একবার বসান।</p>' +
      v9RowLink("Opening Balance ও Stock Entry", "opening") +
      v9RowLink("অ্যাকাউন্ট ও অনুমোদন", "users")
    );
  }

  function settingDetail(i) {
    const legacy = [1, 3, 4, 6, 8, 9, 11];
    if (i === 0) return v9Branding();
    if (i === 2) return v9PermMatrix();
    if (i === 5) return v9Banners();
    if (i === 7) return v9ReportBrand();
    if (i === 10) return v9Security();
    if (i === 12) return v9Advanced();
    if (legacy.includes(i)) return settingDetailLegacy(i) + '<button class="btn primary wide" id="saveSetting">সংরক্ষণ করুন</button>';
    return settingDetailLegacy(i) + '<button class="btn primary wide" id="saveSetting">সংরক্ষণ করুন</button>';
  }

  function v9Knowledge() {
    return "SHAHIN APP হলো ডিলার ব্যবসার হিসাব অ্যাপ: DSR হিসাব, পণ্য, স্টক (Company/DSR/General), মাল গ্রহণ, DSR-কে মাল প্রদান, বিক্রয়, ড্যামেজ, ফেরত, নগদ জমা, বকেয়া, খরচ, লাভ, রিপোর্ট (PDF/PNG), মাসিক টার্গেট, ব্যক্তিগত খাতা, Settings থেকে ব্র্যান্ডিং/ব্যানার/বাটন/কার্ড/অনুমতি নিয়ন্ত্রণ।";
  }

  function v9LocalAnswer(question) {
    const q = String(question || "").toLowerCase();
    const has = (...w) => w.some((x) => q.includes(x));
    const st = allStats();
    const m = monthStats();
    const isDsr = current && current.role === "dsr" && current.dsrId;
    const d = isDsr ? dsrStats(current.dsrId) : null;
    const dueLines = Object.entries(db.dsrs || {})
      .filter(([, x]) => x.active !== false)
      .map(([id, x]) => x.name + ": " + money(previousDue(id, today())))
      .join(" · ");
    if (!q.trim()) return "প্রশ্নটি লিখুন — যেমন: মোট বকেয়া কত? স্টক মূল্য কত? রিপোর্ট কিভাবে নেব?";
    if (has("ড্যামেজ", "damage", "ফেরত", "return"))
      return "ড্যামেজ মূল্য = ড্যামেজ পরিমাণ × বিক্রয়মূল্য। DSR Statement-এ ড্যামেজ বাদে বিক্রয় দেখানো হয়; ড্যামেজ একবারই হিসাবে ধরা হয়। ফেরত স্টক ফেরত হিসাবে যোগ হয়।";
    if (has("কোম্পানি", "চালান", "মাল গ্রহণ", "পরিশোধ")) {
      const got = (db.companyLedger || []).reduce((a, x) => a + num(x.receivedAmount), 0);
      const paid = (db.companyLedger || []).reduce((a, x) => a + num(x.paidAmount), 0);
      const bal = got - paid;
      return "মাল গ্রহণের মোট মূল্য " + money(got) + "। কোম্পানিকে পরিশোধ " + money(paid) + "। " + (bal >= 0 ? "কোম্পানি পাবে " : "আপনি পাবেন ") + money(Math.abs(bal)) + "।";
    }
    if (has("বকেয়া", "due", "বাকি")) {
      if (d) return "আপনার বর্তমান বকেয়া " + money(d.due) + "।";
      return "বর্তমান মোট বকেয়া " + money(st.due) + "।" + (dueLines ? " DSR অনুযায়ী: " + dueLines + "।" : "");
    }
    if (has("স্টক", "stock", "মজুত")) {
      if (d) return "আপনার DSR স্টকের মূল্য " + money(d.stockValue) + "।";
      const company = Object.entries(db.companyStock || {}).reduce((s, [pid, qty]) => { const p = (db.products || []).find((x) => String(x.id) === String(pid)); return s + num(qty) * num(p && p.buy); }, 0);
      return "General Stock-এর মূল্য " + money(st.stock) + "। Company Central Stock-এর মূল্য " + money(company) + "। DSR স্টক আলাদা হিসাবে Stock পেজে দেখা যাবে।";
    }
    if (has("আজকের বিক্র", "আজ বিক্র", "today")) {
      const t = today();
      const es = Object.entries(db.entries || {}).filter(([, e]) => e.date === t).map(([, e]) => e);
      const total = es.reduce((s, e) => s + num(e.totalSales), 0);
      return "আজকের মোট বিক্রয় " + money(total) + " (" + es.length + " টি এন্ট্রি)।";
    }
    if (has("বিক্রয়", "বিক্রি", "sales", "বেচা")) return "এই মাসের বিক্রয় " + money(m.sales) + "। সর্বমোট সংরক্ষিত বিক্রয় " + money(st.sales) + "।";
    if (has("জমা", "deposit", "ক্যাশ")) return "এই মাসের নগদ জমা " + money(m.deposit) + "। সর্বমোট জমা " + money(st.deposit) + "।";
    if (has("খরচ", "expense")) return "মোট খরচ " + money((db.expenses || []).reduce((s, e) => s + num(e.amount), 0)) + "।";
    if (has("লাভ", "profit")) return "সংরক্ষিত মোট লাভ " + money(st.profit) + "।";
    if (has("টার্গেট", "target", "লক্ষ্য")) return "মাসিক টার্গেট " + money(db.target) + "। অর্জন " + money(m.sales) + "। বাকি " + money(Math.max(0, num(db.target) - num(m.sales))) + "।";
    if (has("রিপোর্ট", "report", "প্রিন্ট", "pdf", "png")) return "রিপোর্ট পেজে তারিখ/ধরন বেছে নিয়ে রিপোর্ট তৈরি করুন, তারপর Print, PDF বা PNG বাটন ব্যবহার করুন। Settings → প্রতিবেদন নকশা থেকে রিপোর্টের Logo ও স্বাক্ষর বদলানো যায়।";
    if (has("খাতা", "notebook", "নোট")) return "Dashboard-এ টার্গেট কার্ডের পাশের 📒 আইকন থেকে ব্যক্তিগত খাতা খুলুন। সেখানে তারিখ, শিরোনাম, বিবরণ ও ছবি/ডকুমেন্ট/PDF সংরক্ষণ করা যায়। এই খাতা ব্যবসার Stock/Sales/Due হিসাবে মেশে না।";
    if (has("লোগো", "logo", "ব্র্যান্ড", "থিম", "রং", "নাম বদল")) return "Settings → অ্যাপ ব্র্যান্ডিং থেকে Logo, App Name, Tagline ও রং বদলান। সংরক্ষণ করলে Login, Dashboard, Loading স্ক্রিনে সাথে সাথে বদলাবে এবং Cloud Sync-এ যাবে।";
    if (has("লগইন", "login", "pin", "পিন", "পাসওয়ার্ড")) return "লগইনে মোবাইল নম্বর ও PIN দুটোই লাগবে। PIN ভুল হলে Login পেজে ফিরে Error দেখাবে। Admin Settings → নিরাপত্তা থেকে PIN বদলাতে পারবেন; নতুন Dealer আবেদন করলে Admin অনুমোদন করতে হবে।";
    if (has("সেটিংস", "setting", "বাটন", "কার্ড", "ব্যানার")) return "Settings-এ ব্র্যান্ডিং, বিজ্ঞাপন ব্যানার, রিপোর্ট ব্র্যান্ডিং, Quick Action বাটন, Summary Card, খাতা, Opening Balance, রোল-অনুমতি ও নিরাপত্তা নিয়ন্ত্রণ করা যায়।";
    if (has("ওপেনিং", "opening", "পুরোনো হিসাব", "প্রারম্ভিক")) return "Settings → উন্নত নিয়ন্ত্রণ → Opening Balance থেকে পূর্বের স্টক ও বকেয়া একবার বসান। প্রয়োগের পর সেটি Opening হিসাবে আলাদা থাকবে এবং নতুন লেনদেন আলাদা হিসাবে যোগ হবে।";
    if (has("কিভাবে", "কীভাবে", "how", "ব্যবহার")) return "সংক্ষেপে: ১) Settings-এ ব্যবসার তথ্য ও টার্গেট দিন। ২) পণ্যের ক্রয়/বিক্রয় রেট দিন। ৩) মাল গ্রহণ করুন। ৪) DSR-কে মাল দিন। ৫) DSR হিসাব পেজে বিক্রয়/জমা/বকেয়া লিখুন। ৬) রিপোর্ট দেখুন।" + v9Knowledge();
    if (has("পণ্য", "product", "দাম", "রেট")) return "পণ্য পেজে Admin প্রতিটি পণ্যের ক্রয়মূল্য ও বিক্রয়মূল্য Input/Edit করতে পারেন। রেট ফাঁকা থাকলে হিসাব ০ ধরে হবে; অনুমান করে কোনো দাম বসানো হয় না।";
    return "প্রশ্নটি ঠিক বুঝতে পারিনি। আপনি জানতে চান কি — বিক্রয়, নগদ জমা, বকেয়া, স্টক, খরচ, লাভ, টার্গেট, রিপোর্ট, খাতা, নাকি অ্যাপ ব্যবহারের নিয়ম?";
  }

  async function aiAsk(question) {
    const q = String(question || "").trim();
    if (!q) return "";
    const key = String(db.settings.aiApiKey || "").trim();
    if (!key) return v9LocalAnswer(q);
    try {
      const model = String(db.settings.aiModel || "gemini-2.0-flash").trim();
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(key);
      const sys = "তুমি SHAHIN APP-এর বাংলা সহকারী। সংক্ষেপে, সহজ বাংলায় উত্তর দাও। অ্যাপের তথ্য: " + v9Knowledge() + " বর্তমান সংক্ষিপ্ত হিসাব: বিক্রয় " + money(allStats().sales) + ", জমা " + money(allStats().deposit) + ", বকেয়া " + money(allStats().due) + "। কোনো লেনদেন বা ডেটা পরিবর্তনের নির্দেশ দিও না, শুধু তথ্য দাও।";
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: sys + "\n\nব্যবহারকারীর প্রশ্ন: " + q }] }] }) });
      if (!res.ok) return "AI সংযোগ ব্যর্থ (HTTP " + res.status + ")। লোকাল উত্তর: " + v9LocalAnswer(q);
      const data = await res.json();
      const text = ((data.candidates || [])[0] || {}).content;
      const out = ((text && text.parts) || []).map((p) => p.text || "").join("").trim();
      return out || v9LocalAnswer(q);
    } catch (e) {
      return "AI সংযোগ ব্যর্থ। লোকাল উত্তর: " + v9LocalAnswer(q);
    }
  }

  function v9Move(arr, id, dir) {
    const i = arr.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
    arr.forEach((x, k) => (x.order = k));
  }

  const V9_ACTIONS = {
    "nb-select": (id) => { const list = (db.notebooks || []).filter((n) => n.active !== false); V9.nbIndex = Math.max(0, list.findIndex((n) => n.id === id)); V9.editNote = null; render(); },
    "nb-edit": (id) => { const nb = activeNotebook(); if (!nb) return; const n = (nb.notes || []).find((x) => x.id === id); if (!n) return; V9.editNote = { nb: nb.id, id: n.id, date: n.date, title: n.title, text: n.text }; render(); },
    "nb-cancel": () => { V9.editNote = null; render(); },
    "nb-del": (id) => { const nb = activeNotebook(); if (!nb || !confirm("নোটটি মুছবেন?")) return; nb.notes = (nb.notes || []).filter((x) => x.id !== id); save(); render(); },
    "nb-save": async () => {
      const nb = activeNotebook(); if (!nb) return;
      const date = ($("#nbDate") || {}).value || today();
      const title = (($("#nbTitle") || {}).value || "").trim();
      const text = (($("#nbText") || {}).value || "").trim();
      if (!title && !text) return alert("শিরোনাম বা বিবরণ লিখুন।");
      const files = [];
      const input = $("#nbFiles");
      for (const f of [...((input && input.files) || [])].slice(0, 5)) {
        if (f.size > 2.5 * 1024 * 1024) { alert("ফাইল ২.৫ MB-এর কম হতে হবে: " + f.name); continue; }
        const data = await v9ReadFile(f, 1200);
        if (data) files.push({ name: f.name, type: f.type || "", data });
      }
      nb.notes = nb.notes || [];
      if (V9.editNote && V9.editNote.nb === nb.id) {
        const n = nb.notes.find((x) => x.id === V9.editNote.id);
        if (n) { n.date = date; n.title = title; n.text = text; n.files = [...(n.files || []), ...files]; }
      } else {
        nb.notes.push({ id: "nt_" + Date.now().toString(36), date, title, text, files, at: new Date().toISOString() });
      }
      V9.editNote = null;
      save(); render();
    },
    "stock-save": () => {
      const target = ($("#msTarget") || {}).value || "company";
      const pid = ($("#msProduct") || {}).value;
      const qty = num(($("#msQty") || {}).value);
      const cost = num(($("#msCost") || {}).value);
      const date = ($("#msDate") || {}).value || today();
      const desc = (($("#msDesc") || {}).value || "").trim();
      const dsrId = ($("#msDsr") || {}).value || "";
      if (!pid || !qty) return alert("পণ্য ও পরিমাণ দিন।");
      if (target === "dsr" && !dsrId) return alert("DSR নির্বাচন করুন।");
      applyStockAdjust(target, pid, qty, dsrId);
      const p = (db.products || []).find((x) => String(x.id) === String(pid));
      if (cost > 0 && p) p.buy = cost;
      db.stockLog = db.stockLog || [];
      db.stockLog.unshift({ id: "sl_" + Date.now().toString(36), date, target, dsrId, productId: pid, product: p ? p.name : "", qty, cost, desc, by: (current && current.name) || "admin", at: new Date().toISOString() });
      db.stockLog = db.stockLog.slice(0, 300);
      save(); render(); alert("স্টক এন্ট্রি সংরক্ষিত হয়েছে।");
    },
    "user-approve": (id) => { const u = (db.users || {})[id]; if (!u) return; u.status = "active"; u.approvedAt = new Date().toISOString(); save(); render(); alert("অ্যাকাউন্ট অনুমোদিত হয়েছে।"); },
    "user-reject": (id) => { const u = (db.users || {})[id]; if (!u || !confirm("আবেদন বাতিল করবেন?")) return; u.status = "rejected"; save(); render(); },
    "user-toggle": (id) => { const u = (db.users || {})[id]; if (!u) return; u.status = u.status === "active" ? "inactive" : "active"; save(); render(); },
    "user-add": () => {
      const name = (($("#nuName") || {}).value || "").trim();
      const mobile = (($("#nuMobile") || {}).value || "").trim();
      const pin = (($("#nuPin") || {}).value || "").trim();
      const role = "dealer";
      const dsrId = ($("#nuDsr") || {}).value || "";
      if (!name) return alert("নাম লিখুন।");
      if (!/^\d{10,14}$/.test(mobile)) return alert("সঠিক মোবাইল নম্বর দিন।");
      if (!/^\d{4,12}$/.test(pin)) return alert("PIN ৪–১২ সংখ্যার হতে হবে।");
      if (Object.values(db.users || {}).some((u) => String(u.mobile) === mobile)) return alert("এই মোবাইলে অ্যাকাউন্ট আছে।");
      const id = "u_" + role + "_" + Date.now().toString(36);
      db.users[id] = { id, name, mobile, pin, role, status: "active", dsrId, createdAt: new Date().toISOString() };
      save(); render(); alert("অ্যাকাউন্ট তৈরি হয়েছে।");
    },
    "opening-apply": () => {
      if (db.opening && db.opening.done && !confirm("ওপেনিং আগে প্রয়োগ হয়েছে। আবার করলে স্টকে আবার যোগ হবে। চালিয়ে যাবেন?")) return;
      const date = ($("#opDate") || {}).value || today();
      const note = (($("#opNote") || {}).value || "").trim();
      let count = 0;
      db.opening = db.opening || {}; db.opening.stock = db.opening.stock || {};
      $$("[data-op]").forEach((el) => {
        const qty = num(el.value), pid = el.dataset.pid;
        if (!qty) return;
        applyStockAdjust(el.dataset.op === "general" ? "general" : "company", pid, qty);
        if (el.dataset.op === "general") db.opening.stock[pid] = num(db.opening.stock[pid]) + qty;
        count++;
      });
      db.opening.done = true; db.opening.date = date; db.opening.note = note;
      db.stockLog = db.stockLog || [];
      db.stockLog.unshift({ id: "op_" + Date.now().toString(36), type: "opening", date, target: "general", product: "(Opening Stock)", qty: count, desc: note, by: (current && current.name) || "admin", at: new Date().toISOString() });
      save(); render(); alert("ওপেনিং স্টক প্রয়োগ হয়েছে (" + count + " এন্ট্রি)।");
    },
    "opening-due": () => {
      db.opening = db.opening || {}; db.opening.dues = db.opening.dues || {};
      db.opening.dues.company = num(($("#opCompanyDue") || {}).value);
      db.dealerOpeningDue = num(($("#opDealerDue") || {}).value);
      db.opening.dues.dsr = db.opening.dues.dsr || {};
      $$(".op-dsr").forEach((el) => { db.opening.dues.dsr[el.dataset.id] = num(el.value); });
      db.opening.dueAppliedAt = new Date().toISOString();
      save(); render(); alert("পূর্বের বকেয়া সংরক্ষিত হয়েছে।");
    },
    "brand-save": () => {
      db.appName = (($("#brandName") || {}).value || "").trim() || db.appName;
      db.slogan = (($("#brandTagline") || {}).value || "").trim();
      db.branding = db.branding || {};
      db.branding.primary = ($("#brandPrimary") || {}).value || db.branding.primary;
      db.branding.secondary = ($("#brandSecondary") || {}).value || db.branding.secondary;
      db.branding.bg = ($("#brandBg") || {}).value || db.branding.bg;
      ["logo", "loginLogo", "dashLogo", "loadingLogo"].forEach((k) => { if (V9.logoTemp[k]) db.branding[k] = V9.logoTemp[k]; });
      save(); applyBranding(); render(); alert("ব্র্যান্ডিং সংরক্ষিত হয়েছে।");
    },
    "brand-logo-del": (key) => {
      if (!key) return;
      if (!confirm("এই লোগোটি মুছে ফেলে ডিফল্ট লোগোতে ফিরে যাবেন?")) return;
      db.branding = db.branding || {};
      delete db.branding[key];
      if (V9.logoTemp) V9.logoTemp[key] = "";
      audit("লোগো মুছে ফেলা হয়েছে (" + key + ")");
      save(); applyBranding(); render();
    },
    "brand-reset": () => {
      if (!confirm("ব্র্যান্ডিং আগের অবস্থায় ফিরিয়ে নেবেন?")) return;
      V9.logoTemp = {};
      db.branding = { ...fresh().branding };
      db.appName = "SHAHIN APP"; db.slogan = "Smart Business Solution";
      save(); applyBranding(); render();
    },
    "banner-add": () => {
      db.banners = db.banners || [];
      const text = (($("#bannerText") || {}).value || "").trim();
      const image = V9.logoTemp.bannerNew || "";
      if (!image && !text) return alert("ব্যানার ছবি বা লেখা দিন।");
      db.banners.push({ id: "bn_" + Date.now().toString(36), title: text || "ব্যানার", text, image, link: "", active: true, order: db.banners.length });
      V9.logoTemp.bannerNew = "";
      save(); render();
    },
    "banner-del": (id) => { db.banners = (db.banners || []).filter((b) => b.id !== id); save(); render(); },
    "banner-toggle": (id) => { const b = (db.banners || []).find((x) => x.id === id); if (!b) return; b.active = b.active === false; save(); render(); },
    "banner-up": (id) => { v9Move(db.banners || [], id, -1); save(); render(); },
    "banner-down": (id) => { v9Move(db.banners || [], id, 1); save(); render(); },
    "banner-save": () => { $$(".banner-link").forEach((el) => { const b = (db.banners || []).find((x) => x.id === el.dataset.bid); if (b) b.link = /^https?:\/\//.test(el.value.trim()) ? el.value.trim() : ""; }); save(); render(); alert("ব্যানার সংরক্ষিত হয়েছে।"); },
    "report-save": () => {
      const s = db.settings;
      s.reportCompany = (($("#rbCompany") || {}).value || "").trim();
      s.reportTitle = (($("#rbTitle") || {}).value || "").trim() || "Report";
      s.reportHeaderNote = (($("#rbHead") || {}).value || "").trim();
      s.reportFooterNote = (($("#rbFooter") || {}).value || "").trim();
      s.signatureName = (($("#rbSignName") || {}).value || "").trim();
      s.signatureRole = (($("#rbSignRole") || {}).value || "").trim();
      if (V9.logoTemp.reportLogo) s.reportLogo = V9.logoTemp.reportLogo;
      if (V9.logoTemp.signature) s.signatureImage = V9.logoTemp.signature;
      save(); render(); alert("রিপোর্ট ব্র্যান্ডিং সংরক্ষিত হয়েছে।");
    },
    "perm-save": () => {
      db.rolePerms = db.rolePerms || {};
      [["dealer", "dealer"]].forEach(([r]) => {
        db.rolePerms[r] = db.rolePerms[r] || {};
        ["view", "edit", "dsrView", "dsrEdit", "products", "stock", "expenses", "reports", "accounts", "notebook", "intake", "distribution"].forEach((k) => {
          const el = $("#rp_" + r + "_" + k);
          if (el) db.rolePerms[r][k] = !!el.checked;
        });
      });
      save(); render(); alert("অনুমতি সংরক্ষিত হয়েছে।");
    },
    "sec-save": () => {
      const m = (($("#secMobile") || {}).value || "").trim();
      if (m && !/^\d{10,14}$/.test(m)) return alert("সঠিক মোবাইল নম্বর দিন।");
      if (m) db.adminMobile = m;
      db.session = db.session || {};
      db.session.idleMinutes = Math.max(0, num(($("#secIdle") || {}).value));
      const admin = Object.values(db.users || {}).find((u) => u.role === "admin");
      if (admin && m) admin.mobile = m;
      save(); render(); alert("সেশন সেটিংস সংরক্ষিত হয়েছে।");
    },
    "pin-change": () => {
      const oldp = (($("#pinOld") || {}).value || "").trim();
      const np = (($("#pinNew") || {}).value || "").trim();
      const np2 = (($("#pinNew2") || {}).value || "").trim();
      const admin = Object.values(db.users || {}).find((u) => u.role === "admin");
      if (!admin) return alert("Admin অ্যাকাউন্ট পাওয়া যায়নি।");
      if (String(admin.pin) !== oldp && oldp !== String(db.adminPin || "")) return alert("পুরোনো PIN সঠিক নয়।");
      if (!/^\d{4,12}$/.test(np)) return alert("নতুন PIN ৪–১২ সংখ্যার হতে হবে।");
      if (np !== np2) return alert("নতুন PIN দুইবার মিলছে না।");
      admin.pin = np; db.adminPin = np;
      pushLoginHistory({ name: admin.name, mobile: admin.mobile, role: "admin" }, true);
      save(); render(); alert("PIN পরিবর্তন হয়েছে।");
    },
    "hist-clear": () => { if (!confirm("Login ও ভুল PIN ইতিহাস মুছবেন?")) return; db.loginHistory = []; db.wrongPins = []; save(); render(); },
    "logout-now": () => go("logout"),
    "qa-save": () => {
      $$("[data-qaid]").forEach((row) => {
        const a = (db.quickActions || []).find((x) => x.id === row.dataset.qaid);
        if (!a) return;
        a.icon = (row.querySelector(".qa-icon") || {}).value || "•";
        a.label = (row.querySelector(".qa-label") || {}).value || a.label;
        a.go = (row.querySelector(".qa-go") || {}).value || a.go;
        a.active = !!(row.querySelector(".qa-active") || {}).checked;
        a.roles = [...row.querySelectorAll(".qa-role")].filter((c) => c.checked).map((c) => c.value);
      });
      save(); render(); alert("Quick Action সংরক্ষিত হয়েছে।");
    },
    "qa-add": () => {
      const label = (($("#qaNewLabel") || {}).value || "").trim();
      if (!label) return alert("বাটনের নাম দিন।");
      db.quickActions = db.quickActions || [];
      db.quickActions.push({ id: "qa_" + Date.now().toString(36), label, icon: (($("#qaNewIcon") || {}).value || "★").trim() || "★", go: ($("#qaNewGo") || {}).value || "reports", active: true, roles: [], order: db.quickActions.length });
      save(); render();
    },
    "qa-del": (id) => { db.quickActions = (db.quickActions || []).filter((a) => a.id !== id); save(); render(); },
    "qa-up": (id) => { v9Move(db.quickActions || [], id, -1); save(); render(); },
    "qa-down": (id) => { v9Move(db.quickActions || [], id, 1); save(); render(); },
    "card-save": () => {
      $$("[data-cid]").forEach((row) => {
        const c = (db.summaryCards || []).find((x) => x.id === row.dataset.cid);
        if (!c) return;
        c.icon = (row.querySelector(".card-icon") || {}).value || "•";
        c.label = (row.querySelector(".card-label") || {}).value || c.label;
        c.metric = (row.querySelector(".card-metric") || {}).value || c.metric;
        c.active = !!(row.querySelector(".card-active") || {}).checked;
      });
      save(); render(); alert("Summary Card সংরক্ষিত হয়েছে।");
    },
    "card-add": () => {
      const label = (($("#cardNewLabel") || {}).value || "").trim();
      if (!label) return alert("কার্ডের নাম দিন।");
      db.summaryCards = db.summaryCards || [];
      db.summaryCards.push({ id: "sc_" + Date.now().toString(36), label, icon: (($("#cardNewIcon") || {}).value || "৳").trim() || "৳", metric: ($("#cardNewMetric") || {}).value || "monthSales", color: "c" + ((db.summaryCards.length % 6) + 1), active: true, order: db.summaryCards.length });
      save(); render();
    },
    "card-del": (id) => { db.summaryCards = (db.summaryCards || []).filter((c) => c.id !== id); save(); render(); },
    "card-up": (id) => { v9Move(db.summaryCards || [], id, -1); save(); render(); },
    "card-down": (id) => { v9Move(db.summaryCards || [], id, 1); save(); render(); },
    "nbcfg-save": () => {
      $$("[data-nbid]").forEach((row) => {
        const n = (db.notebooks || []).find((x) => x.id === row.dataset.nbid);
        if (!n) return;
        n.name = (row.querySelector(".nb-name") || {}).value || n.name;
        n.active = !!(row.querySelector(".nb-active") || {}).checked;
      });
      save(); render(); alert("খাতা সেটিংস সংরক্ষিত হয়েছে।");
    },
    "nbcfg-add": () => {
      const name = (($("#nbNewName") || {}).value || "").trim();
      if (!name) return alert("খাতার নাম দিন।");
      db.notebooks = db.notebooks || [];
      db.notebooks.push({ id: "nb_" + Date.now().toString(36), name, active: true, notes: [] });
      save(); render();
    },
    "nbcfg-del": (id) => { if (!confirm("খাতাটি মুছবেন? এর নোটগুলোও মুছে যাবে।")) return; db.notebooks = (db.notebooks || []).filter((n) => n.id !== id); save(); render(); },
    "manual-stock-save": () => {
      const on = (($("#smEnabled") || {}).value || "true") === "true";
      db.settings.manualStockEntry = on;
      const target = ($("#smTarget") || {}).value || "company";
      const pid = ($("#smProduct") || {}).value || "";
      const qty = num(($("#smQty") || {}).value);
      const dsr = ($("#smDsr") || {}).value || "";
      if (pid && qty) {
        if (target === "dsr") {
          db.dsrStocks = db.dsrStocks || {};
          db.dsrStocks[dsr] = db.dsrStocks[dsr] || {};
          db.dsrStocks[dsr][pid] = num(db.dsrStocks[dsr][pid]) + qty;
        } else applyStockAdjust(target === "general" ? "general" : "company", pid, qty);
        const prod = (db.products || []).find((x) => String(x.id) === String(pid)) || {};
        db.stockLog = db.stockLog || [];
        db.stockLog.unshift({ id: "ms_" + Date.now().toString(36), type: "manual", date: ($("#smDate") || {}).value || today(), target, dsr, product: prod.name || "", qty, desc: ($("#smDesc") || {}).value || "", by: (current && current.name) || "admin", at: new Date().toISOString() });
        audit("ম্যানুয়াল স্টক এন্ট্রি: " + (prod.name || "") + " " + qty);
      }
      save(); render();
      alert(on ? "Manual Stock Entry চালু ও সংরক্ষিত হয়েছে।" : "Manual Stock Entry বন্ধ করা হয়েছে (Settings থেকে এন্ট্রি এখনো করা যাবে)।");
    },
    "api-save": () => {
      const g = (id) => (($(id) || {}).value || "").trim();
      db.settings.apiUrl = g("#apiUrl");
      db.settings.apiKey = g("#apiKey");
      db.settings.aiApiKey = g("#aiApiKey");
      db.settings.aiModel = g("#aiModel");
      try {
        const cfg = v13SbCfg();
        if (g("#sbUrl")) cfg.url = g("#sbUrl");
        if (g("#sbKey")) cfg.key = g("#sbKey");
        localStorage.setItem("shahin_cloud_config", JSON.stringify(cfg));
      } catch (e) {}
      audit("API Configuration সংরক্ষণ");
      save(); render();
      alert("Configuration সংরক্ষিত হয়েছে। Test Connection চেপে যাচাই করুন।");
    },
    "api-test": async () => {
      const box = $("#apiStatus");
      const set = (t, c) => { if (box) { box.textContent = t; box.className = "conn-status " + (c || ""); } };
      const sbUrl = (($("#sbUrl") || {}).value || v13SbCfg().url || "").trim();
      const sbKey = (($("#sbKey") || {}).value || v13SbCfg().key || "").trim();
      set("পরীক্ষা চলছে...", "");
      if (sbUrl && sbKey) {
        try {
          const r = await fetch(sbUrl.replace(/\/$/, "") + "/rest/v1/?apikey=" + encodeURIComponent(sbKey), { headers: { apikey: sbKey } });
          set("Supabase: সংযোগ হয়েছে (HTTP " + r.status + ")", r.status < 500 ? "ok" : "bad");
        } catch (err) { set("Supabase: সংযোগ ব্যর্থ — " + ((err && err.message) || "নেটওয়ার্ক সমস্যা"), "bad"); }
        return;
      }
      const api = (($("#apiUrl") || {}).value || "").trim();
      if (!api) { set("Supabase URL অথবা API URL দিন।", "bad"); return; }
      try { const r = await fetch(api); set("API: সংযোগ হয়েছে (HTTP " + r.status + ")", "ok"); }
      catch (err) { set("API: সংযোগ ব্যর্থ — " + ((err && err.message) || "নেটওয়ার্ক সমস্যা"), "bad"); }
    },
    "challan-add": () => {
      const rec = num(($("#chRec") || {}).value), paid = num(($("#chPaid") || {}).value);
      if (!rec && !paid) return alert("মাল গ্রহণের মূল্য অথবা পরিশোধের টাকা লিখুন");
      db.companyLedger = db.companyLedger || [];
      db.companyLedger.unshift({ id: "cl_" + Date.now().toString(36), date: ($("#chDate") || {}).value || today(), note: ($("#chNote") || {}).value || "", receivedAmount: rec, paidAmount: paid, by: (current && current.name) || "admin", at: new Date().toISOString() });
      audit("চালান এন্ট্রি");
      save(); render();
    },
    "challan-del": (id) => { if (!id) return; if (!confirm("এই চালান এন্ট্রি মুছবেন?")) return; db.companyLedger = (db.companyLedger || []).filter((x) => x.id !== id); audit("চালান এন্ট্রি মুছে ফেলা"); save(); render(); },
  };

  document.addEventListener("click", (e) => {
    const ask = e.target.closest("[data-ask]");
    if (ask) {
      const input = $("#ask");
      const form = $("#chatForm");
      if (input && form) { input.value = ask.dataset.ask; if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }
      return;
    }
    const el = e.target.closest("[data-v9]");
    if (!el) return;
    const fn = V9_ACTIONS[el.dataset.v9];
    if (fn) { e.preventDefault(); fn(el.dataset.id || "", el); }
  });

  document.addEventListener("change", async (e) => {
    const key = e.target && e.target.dataset && e.target.dataset.v9file;
    if (!key) return;
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (f.size > 3 * 1024 * 1024) return alert("ফাইল ৩ MB-এর কম হতে হবে।");
    const data = await v9ReadFile(f, 1000);
    if (!data) return alert("ফাইল পড়া যায়নি।");
    V9.logoTemp[key] = data;
    const pv = $("#brandPreview");
    if (pv && ["logo", "loginLogo", "dashLogo", "loadingLogo"].includes(key)) pv.src = data;
    alert("ছবি নির্বাচিত হয়েছে। এখন সংরক্ষণ করুন।");
  });

  /* ==== V9A END ==== */
  /* ==== v13 FINAL FIX BLOCK ==== */
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (!el || !el.dataset || el.dataset.bactive === undefined) return;
    const i = Number(el.dataset.bactive);
    const b = (db.settings.banners || [])[i];
    if (!b) return;
    b.active = !!el.checked;
    audit("Banner " + (b.active ? "সক্রিয়" : "নিষ্ক্রিয়"));
    save();
  });
  function v13SbCfg() {
    try { return JSON.parse(localStorage.getItem("shahin_cloud_config") || "{}") || {}; } catch (e) { return {}; }
  }
  function v13CloudAdmin() { try { return typeof cloudToken !== "undefined" && !!cloudToken && cloudRole === "admin"; } catch (e) { return false; } }
  function v13AfterChange(msg) {
    save();
    if (v13CloudAdmin() && typeof syncDealerMutation === "function") {
      Promise.resolve(syncDealerMutation(msg || "update")).then(() => render(), () => render());
    } else render();
  }
  function challan() {
    if (current && current.role !== "admin" && !(db.permissions || {}).intake)
      return '<div class="page"><div class="panel"><b>চালান দেখার অনুমতি নেই</b><p class="muted">Admin Permission থেকে অনুমতি দিন।</p></div></div>';
    const ledger = (db.companyLedger || []).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const month = today().slice(0, 7);
    const sum = (rows, k) => rows.reduce((a, x) => a + num(x[k]), 0);
    const monthRows = ledger.filter((x) => String(x.date || "").slice(0, 7) === month);
    const prevRows = ledger.filter((x) => String(x.date || "").slice(0, 7) < month);
    const recM = sum(monthRows, "receivedAmount"), paidM = sum(monthRows, "paidAmount");
    const recAll = sum(ledger, "receivedAmount"), paidAll = sum(ledger, "paidAmount");
    const prevBal = sum(prevRows, "receivedAmount") - sum(prevRows, "paidAmount");
    const net = recAll - paidAll;
    const status = net > 0 ? "কোম্পানিকে দিতে হবে " + money(net) : net < 0 ? "কোম্পানির কাছে পাওনা " + money(Math.abs(net)) : "কোনো বাকি নেই";
    const days = {};
    monthRows.forEach((x) => {
      const d = String(x.date || "");
      days[d] = days[d] || { rec: 0, paid: 0 };
      days[d].rec += num(x.receivedAmount);
      days[d].paid += num(x.paidAmount);
    });
    const dayHtml = Object.keys(days).sort().reverse().map((d) => "<tr><td>" + esc(d) + "</td><td>" + money(days[d].rec) + "</td><td>" + money(days[d].paid) + "</td><td>" + money(days[d].rec - days[d].paid) + "</td></tr>").join("");
    const hist = ledger.slice(0, 40).map((x) => '<div class="v9-log-row"><span>' + esc(x.date || "") + '</span><b>' + esc(x.note || "চালান") + '</b><em class="pos">' + money(num(x.receivedAmount)) + '</em><em class="neg">' + money(num(x.paidAmount)) + '</em>' + (current && current.role === "admin" ? '<button class="btn small danger" data-v9="challan-del" data-id="' + esc(x.id) + '">মুছুন</button>' : "") + "</div>").join("");
    return '<div class="page"><div class="page-title"><h2>চালান</h2><span class="pill">Company Challan</span></div>' +
      '<div class="toolbar"><button class="btn primary" data-go="intake">চালান → মাল গ্রহণ</button><button class="btn" data-go="distribution">DSR-কে মাল প্রদান</button></div>' +
      '<div class="panel"><h3>কোম্পানির হিসাব</h3><div class="stat-grid">' +
      '<div class="stat c1"><small>মোট মাল গ্রহণ</small><b>' + money(recAll) + "</b></div>" +
      '<div class="stat c2"><small>মোট পরিশোধ</small><b>' + money(paidAll) + "</b></div>" +
      '<div class="stat c3"><small>বর্তমান অবস্থা</small><b>' + esc(status) + "</b></div>" +
      '<div class="stat c4"><small>আগের মাসের ব্যালেন্স</small><b>' + money(prevBal) + "</b></div>" +
      '<div class="stat c5"><small>এই মাসে গ্রহণ</small><b>' + money(recM) + "</b></div>" +
      '<div class="stat c6"><small>এই মাসে পরিশোধ</small><b>' + money(paidM) + "</b></div>" +
      '</div><p class="muted">মাল গ্রহণের মূল্য বেশি হলে কোম্পানিকে দিতে হবে; পরিশোধ বেশি হলে কোম্পানির কাছে পাওনা থাকবে; সমান হলে কোনো বাকি থাকবে না। এই হিসাব DSR বিক্রয় ও বকেয়া থেকে সম্পূর্ণ আলাদা।</p></div>' +
      '<div class="panel"><h3>নতুন চালান এন্ট্রি</h3>' +
      '<label>তারিখ</label><input type="date" id="chDate" value="' + today() + '">' +
      '<label>বিবরণ / চালান নম্বর</label><input id="chNote" placeholder="চালান নম্বর বা বিবরণ">' +
      '<label>মাল গ্রহণের মূল্য (৳)</label><input type="number" min="0" id="chRec" value="0">' +
      '<label>কোম্পানিকে পরিশোধ (৳)</label><input type="number" min="0" id="chPaid" value="0">' +
      '<button class="btn primary wide" data-v9="challan-add">সংরক্ষণ করুন</button></div>' +
      '<div class="panel"><h3>দৈনিক হিসাব (এই মাস)</h3><div class="table-wrap"><table><thead><tr><th>তারিখ</th><th>গ্রহণ</th><th>পরিশোধ</th><th>পার্থক্য</th></tr></thead><tbody>' + (dayHtml || '<tr><td colspan="4">কোনো এন্ট্রি নেই</td></tr>') + "</tbody></table></div></div>" +
      '<div class="panel"><h3>Transaction History</h3>' + (hist || '<p class="muted">কোনো চালান এন্ট্রি নেই।</p>') + "</div></div>";
  }
  function v13CreateDealer() {
    const val = (id) => (($(id) || {}).value || "").trim();
    const name = val("#dealerName"), mobile = val("#dealerMobile"), area = val("#dealerArea"), pin = val("#dealerPinInput");
    const status = val("#dealerStatus") || "active";
    if (!name) return alert("Dealer নাম দিন");
    if (!/^[0-9]{10,14}$/.test(mobile)) return alert("সঠিক মোবাইল নম্বর দিন (১০–১৪ সংখ্যা)");
    if (!/^[0-9]{4,12}$/.test(pin)) return alert("PIN ৪–১২ সংখ্যার হতে হবে");
    if (typeof MASTER_ADMIN_PIN !== "undefined" && pin === MASTER_ADMIN_PIN) return alert("Admin PIN ব্যবহার করা যাবে না");
    if (Object.values(db.dealers || {}).some((d) => String(d.pin) === pin)) return alert("এই PIN অন্য Dealer ব্যবহার করছেন");
    if (Object.values(db.users || {}).some((u) => String(u.mobile) === mobile && u.role !== "admin")) return alert("এই মোবাইলে ইতিমধ্যে অ্যাকাউন্ট আছে");
    const id = "dealer_" + Date.now().toString(36);
    db.dealers = db.dealers || {};
    db.dealers[id] = { id, name, mobile, area, pin, active: status === "active", status, createdAt: new Date().toISOString() };
    db.users = db.users || {};
    db.users["u_" + id] = { id: "u_" + id, name, mobile, pin, role: "dealer", status, dealerId: id, createdAt: new Date().toISOString() };
    audit("Dealer Account তৈরি: " + name);
    v13AfterChange("Dealer Account তৈরি");
    alert(v13CloudAdmin()
      ? "Dealer Account তৈরি হয়েছে এবং Cloud-এ আপডেট হচ্ছে।"
      : "Dealer Account এই ডিভাইসে সংরক্ষিত হয়েছে। অন্য ডিভাইসেও পেতে Settings → API Settings-এ Supabase URL ও Key দিয়ে Save করুন।");
  }
  function v13EditDealer(id) {
    const d = (db.dealers || {})[id];
    if (!d) return;
    editModal("Dealer Account সম্পাদনা", [
      { k: "name", l: "Dealer Name", v: d.name || "" },
      { k: "mobile", l: "Mobile Number", v: d.mobile || "" },
      { k: "area", l: "Address", v: d.area || "" },
      { k: "pin", l: "নতুন PIN (খালি = অপরিবর্তিত)", t: "password" },
      { k: "status", l: "Status: active / inactive / pending", v: d.status || "active" },
    ], (v) => {
      const nm = String(v.name || "").trim();
      if (!nm) { alert("Dealer নাম দিন"); return false; }
      const mb = String(v.mobile || "").trim();
      if (mb && !/^[0-9]{10,14}$/.test(mb)) { alert("সঠিক মোবাইল নম্বর দিন"); return false; }
      if (v.pin && (!/^[0-9]{4,12}$/.test(v.pin) || (typeof MASTER_ADMIN_PIN !== "undefined" && v.pin === MASTER_ADMIN_PIN))) { alert("PIN ৪–১২ সংখ্যা হতে হবে এবং Admin PIN থেকে আলাদা"); return false; }
      const raw = String(v.status || "").trim();
      const st = ["active", "inactive", "pending"].indexOf(raw) >= 0 ? raw : (d.status || "active");
      d.name = nm;
      d.mobile = mb;
      d.area = String(v.area || "");
      if (v.pin) d.pin = v.pin;
      d.status = st;
      d.active = st === "active";
      const u = Object.values(db.users || {}).find((x) => x.dealerId === id || (x.role === "dealer" && String(x.mobile) === String(d.mobile)));
      if (u) { u.name = nm; u.mobile = mb; u.status = st; if (v.pin) u.pin = v.pin; }
      audit("Dealer Account সম্পাদনা");
      v13AfterChange("Dealer Account সম্পাদনা");
      return false;
    });
  }
  function v13SettingsPanels() {
    const dsrOpts = Object.entries(db.dsrs || {}).map(([id, d]) => '<option value="' + esc(id) + '">' + esc(d.name) + "</option>").join("");
    const prodOpts = (db.products || []).map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + " (" + esc(p.unit) + ")</option>").join("");
    const cfg = v13SbCfg();
    return '<div class="panel"><h3>ম্যানুয়াল স্টক এন্ট্রি</h3>' +
      '<p class="muted">Stock Page-এ Manual Stock Entry দেখাবে কি না তা এখান থেকে নিয়ন্ত্রণ করুন। Stock Page-এর তিনটি স্টক (Company Central, DSR, General) অপরিবর্তিত থাকবে।</p>' +
      '<label>Stock Page-এ Manual Stock Entry</label><select id="smEnabled"><option value="true"' + (db.settings.manualStockEntry === false ? "" : " selected") + '>চালু</option><option value="false"' + (db.settings.manualStockEntry === false ? " selected" : "") + ">বন্ধ</option></select>" +
      '<label>স্টক ধরন</label><select id="smTarget"><option value="company">Company Central Stock</option><option value="general">General Stock</option><option value="dsr">DSR Vehicle Stock</option></select>' +
      '<label>DSR (DSR Stock নির্বাচন করলে)</label><select id="smDsr">' + (dsrOpts || '<option value="">কোনো DSR নেই</option>') + "</select>" +
      '<label>পণ্য</label><select id="smProduct">' + (prodOpts || '<option value="">কোনো পণ্য নেই</option>') + "</select>" +
      '<label>পরিমাণ (+ / −)</label><input type="number" id="smQty" value="0">' +
      '<label>তারিখ</label><input type="date" id="smDate" value="' + today() + '">' +
      '<label>বিবরণ</label><input id="smDesc" placeholder="কারণ / বিবরণ">' +
      '<button class="btn primary wide" data-v9="manual-stock-save">সংরক্ষণ করুন</button></div>' +
      '<div class="panel"><h3>API ও ক্লাউড কনফিগারেশন</h3>' +
      '<label>API URL</label><input id="apiUrl" placeholder="https://example.com/api" value="' + esc(db.settings.apiUrl || "") + '">' +
      '<label>API Key</label><input id="apiKey" type="password" value="' + esc(db.settings.apiKey || "") + '">' +
      '<label>AI Support API Key (ঐচ্ছিক)</label><input id="aiApiKey" type="password" value="' + esc(db.settings.aiApiKey || "") + '">' +
      '<label>AI Model (ঐচ্ছিক)</label><input id="aiModel" placeholder="model name" value="' + esc(db.settings.aiModel || "") + '">' +
      '<label>Supabase URL</label><input id="sbUrl" placeholder="https://xxxx.supabase.co" value="' + esc(cfg.url || "") + '">' +
      '<label>Supabase Anon / Publishable Key</label><input id="sbKey" type="password" value="' + esc(cfg.key || "") + '">' +
      '<div class="row"><button class="btn primary" data-v9="api-save">Save Configuration</button><button class="btn" data-v9="api-test">Test Connection</button></div>' +
      '<p id="apiStatus" class="conn-status">Connection Status: এখনো পরীক্ষা করা হয়নি</p>' +
      '<p class="muted">Key শুধু এই ব্রাউজারে সংরক্ষিত হয়, কোডে লেখা হয় না। Service Role Key কখনো ব্যবহার করবেন না।</p></div>';
  }
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#saveDealer")) { e.preventDefault(); v13CreateDealer(); return; }
    const ed = t.closest("[data-editdealer]");
    if (ed) { e.preventDefault(); v13EditDealer(ed.dataset.editdealer); return; }
    const tg = t.closest("[data-toggledealer]");
    if (tg) {
      e.preventDefault();
      const id = tg.dataset.toggledealer, d = (db.dealers || {})[id];
      if (!d) return;
      const on = !(d.active === false || d.status === "inactive");
      d.active = on; d.status = on ? "active" : "inactive";
      const u = Object.values(db.users || {}).find((x) => x.dealerId === id);
      if (u) u.status = d.status;
      audit("Dealer " + (on ? "সক্রিয়" : "নিষ্ক্রিয়") + ": " + (d.name || ""));
      v13AfterChange("Dealer status");
      return;
    }
    const ap = t.closest("[data-approve-dealer]");
    if (ap) {
      e.preventDefault();
      const d = (db.dealers || {})[ap.dataset.approveDealer];
      if (!d) return;
      d.status = "active"; d.active = true;
      const u = Object.values(db.users || {}).find((x) => x.dealerId === d.id);
      if (u) u.status = "active";
      audit("Dealer অনুমোদন: " + (d.name || ""));
      v13AfterChange("Dealer approve");
      return;
    }
    const dl = t.closest("[data-deldealer]");
    if (dl) {
      e.preventDefault();
      const id = dl.dataset.deldealer;
      if (!confirm("Dealer Account মুছে ফেলবেন? এই কাজটি ফেরানো যাবে না।")) return;
      const d = (db.dealers || {})[id];
      delete (db.dealers || {})[id];
      Object.keys(db.users || {}).forEach((k) => { if (db.users[k].dealerId === id) delete db.users[k]; });
      audit("Dealer মুছে ফেলা: " + ((d && d.name) || ""));
      v13AfterChange("Dealer delete");
      return;
    }
    const au = t.closest("[data-approve-user]");
    if (au) {
      e.preventDefault();
      const u = (db.users || {})[au.dataset.approveUser];
      if (!u) return;
      u.status = "active";
      const d = Object.values(db.dealers || {}).find((x) => x.id === u.dealerId || String(x.mobile) === String(u.mobile));
      if (d) { d.status = "active"; d.active = true; d.pin = d.pin || u.pin; d.mobile = d.mobile || u.mobile; d.name = d.name || u.name; }
      else {
        db.dealers = db.dealers || {};
        const nid = u.dealerId || "dealer_" + Date.now().toString(36);
        db.dealers[nid] = { id: nid, name: u.name, mobile: u.mobile, area: "", pin: u.pin, active: true, status: "active", createdAt: new Date().toISOString() };
        u.dealerId = nid;
      }
      audit("Dealer আবেদন অনুমোদন: " + (u.name || ""));
      v13AfterChange("Dealer approve");
      return;
    }
    const rj = t.closest("[data-reject-user]");
    if (rj) {
      e.preventDefault();
      const u = (db.users || {})[rj.dataset.rejectUser];
      if (!u) return;
      u.status = "rejected";
      const d = Object.values(db.dealers || {}).find((x) => x.id === u.dealerId || String(x.mobile) === String(u.mobile));
      if (d) { d.status = "rejected"; d.active = false; }
      audit("Dealer আবেদন বাতিল: " + (u.name || ""));
      v13AfterChange("Dealer reject");
      return;
    }
  });
  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (!f || f.id !== "chatForm") return;
    const inp = $("#ask");
    const text = ((inp && inp.value) || "").trim();
    if (!text) return;
    db.chatLog = db.chatLog || [];
    db.chatLog.push({ role: "user", text, at: new Date().toISOString() });
    if (db.chatLog.length > 200) db.chatLog = db.chatLog.slice(-200);
    save();
    setTimeout(() => {
      const box = $("#chatMessages");
      const bots = box ? box.querySelectorAll(".chat-msg.bot p") : [];
      const last = bots.length ? bots[bots.length - 1].textContent : "";
      if (!last) return;
      db.chatLog = db.chatLog || [];
      const prev = db.chatLog[db.chatLog.length - 1];
      if (!prev || prev.role !== "bot" || prev.text !== last) {
        db.chatLog.push({ role: "bot", text: last, at: new Date().toISOString() });
        save();
      }
    }, 1500);
  }, true);

  current = getAuth();
  if (current) {
    if (cloudToken) cloudRole = current.role || "";
    bootShow(true);
    setTimeout(() => {
      bootShow(false);
      showApp();
      if (cloudToken) cloudStartPolling();
    }, 900);
  } else {
    bootShow(true);
    setTimeout(() => {
      bootShow(false);
      $("#app").classList.add("hidden");
      $("#login").classList.remove("hidden");
      loginMode();
    }, 900);
  }
  if ("serviceWorker" in navigator)
    window.addEventListener("load", () =>
      navigator.serviceWorker.register("./sw.js").catch(() => {}),
    );
})();
