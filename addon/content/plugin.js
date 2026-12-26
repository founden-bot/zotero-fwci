/**
 * The plugin in Zotero: three columns, one panel, one menu entry, one settings pane.
 *
 * Figures come from OpenAlex, asked by the reader's own Zotero (80 papers a call), and are kept in one file in the Zotero
 * data folder. No item is ever changed: nothing is written to its fields, its Extra text or the sync.
 */
var FwciPlugin = (() => {
  const L = FwciLib;
  const ID = "fwci@frontierresearch.co";
  const PREF = "extensions.zotero.frontierfwci.";
  const SITE = "https://frontierresearch.co";
  const FTL = "frontier-fwci.ftl";

  const TEXT = {
    en: {
      fwci: "FWCI", percentile: "Citation percentile", citations: "Citations",
      expected: (x) => `${x} times the citations expected for its field, type and year`,
      average: "The citations expected for its field, type and year",
      below: (x) => `${x} of the citations expected for its field, type and year`,
      noFwci: "OpenAlex has not calculated one for this paper yet",
      top: (n) => `Top ${n}%`, percent: (n) => `${n}%`,
      above: (n) => `Cited more than ${n}% of papers of its field, type and year`,
      topWord: (n) => `Among the ${n}% most cited of its field, type and year`,
      independent: "By others", independentWord: (a, b) => `${a} of ${b} citing papers share no author with it`,
      retracted: "OpenAlex records this paper as retracted.",
      published: "Published version:",
      reading: "Reading...", none: "No figures for this item: it needs a DOI, an arXiv number or a PubMed ID that OpenAlex knows.",
      offline: "OpenAlex could not be read just now. Select the item again to retry.",
      spent: (at) => `OpenAlex's free daily allowance for your network is used up. Reading goes on by itself after ${at}, or now with your own free key (Settings, FWCI).`,
      full: "Full check of this paper", fullWord: "corrections and notices, and how it compares",
      alert: "Email me when it is cited", authors: "Its authors' records",
      yours: "Your paper? See who cites your work",
      dossier: "Grant, tenure & EB-1A citation dossier",
      bibtex: "Check a .bib file for errors & retractions",
      plans: "Lab & team annual plans",
      exportTitle: "Save the impact table", exportEmpty: "None of the selected items has a DOI, an arXiv number or a PubMed ID.",
      head: ["Title", "Authors", "Year", "Journal", "DOI", "Citations", "FWCI", "Citation percentile", "Top 1% or 10%", "Citing papers sharing no author", "Citing papers", "Retracted"],
      colon: ": ", source: "Figures: OpenAlex",
    },
    zh: {
      fwci: "FWCI", percentile: "引用百分位", citations: "被引次数",
      expected: (x) => `为同领域、同类型、同年份论文预期被引的 ${x} 倍`,
      average: "与同领域、同类型、同年份论文的预期被引持平",
      below: (x) => `为同领域、同类型、同年份论文预期被引的 ${x}`,
      noFwci: "OpenAlex 尚未计算这篇论文的 FWCI",
      top: (n) => `前 ${n}%`, percent: (n) => `${n}%`,
      above: (n) => `被引高于同领域、同类型、同年份 ${n}% 的论文`,
      topWord: (n) => `位列同领域、同类型、同年份被引最高的 ${n}%`,
      independent: "他引", independentWord: (a, b) => `${b} 篇施引论文中有 ${a} 篇与本文没有共同作者`,
      retracted: "OpenAlex 记录该论文已被撤稿。",
      published: "正式发表版本：",
      reading: "正在读取……", none: "该条目没有数据：需要 OpenAlex 收录的 DOI、arXiv 编号或 PubMed ID。",
      offline: "暂时无法读取 OpenAlex，请重新选中该条目再试。",
      spent: (at) => `您所在网络今天的 OpenAlex 免费额度已用完。将在 ${at} 后自动继续读取；也可在“设置 > FWCI”填写自己的免费密钥后立即继续。`,
      full: "查看这篇论文的完整检查", fullWord: "更正与撤稿通知，以及对比数据",
      alert: "有新引用时邮件通知我", authors: "作者的学术记录",
      yours: "这是您的论文？查看谁在引用您的研究",
      dossier: "基金、职称与 EB-1A / NIW 引用报告",
      bibtex: "核查 .bib 参考文献与撤稿",
      plans: "实验室与团队年度套餐",
      exportTitle: "保存影响力表格", exportEmpty: "所选条目均没有 DOI、arXiv 编号或 PubMed ID。",
      head: ["标题", "作者", "年份", "期刊", "DOI", "被引次数", "FWCI", "引用百分位", "前 1% 或前 10%", "他引（无共同作者的施引论文）", "施引论文", "已撤稿"],
      colon: "：", source: "数据来源：OpenAlex",
    },
  };
  const T = () => (String(Zotero.locale || "").toLowerCase().startsWith("zh") ? TEXT.zh : TEXT.en);

  let root = "";
  let version = "";
  let cacheFile = "";
  /** identifier -> its figures (lib.js figures), or { n: 1, at } when OpenAlex does not know it. */
  let known = new Map();
  /** OpenAlex work -> { authors, others, citing, at }, read when an item is opened. */
  let details = new Map();
  /** item id -> its identifier (null when it has none). */
  const idents = new Map();
  let waiting = new Set();
  let running = null;
  let timer = null;
  let saveTimer = null;
  let paintTimer = null;
  /** Until when (ms) OpenAlex's allowance is spent: it comes back 24 hours after its first use, at no fixed hour. */
  let spentUntil = 0;
  let failedAt = 0;
  let observer = null;
  let paneKey = null;
  let columnKeys = [];
  let stopped = true;

  const pref = (name) => Zotero.Prefs.get(PREF + name, true);
  const log = (text) => Zotero.debug(`FWCI for Zotero: ${text}`);

  // ---- What is kept -------------------------------------------------------------------------------------------------
  async function load() {
    try {
      if (!(await IOUtils.exists(cacheFile))) return;
      const kept = await IOUtils.readJSON(cacheFile);
      if (kept && kept.v === 1) {
        known = new Map(Object.entries(kept.known || {}));
        details = new Map(Object.entries(kept.details || {}));
      }
    } catch (e) {
      Zotero.logError(e);
    }
  }
  async function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = null;
    if (!cacheFile) return;
    try {
      await IOUtils.writeJSON(cacheFile, { v: 1, known: Object.fromEntries(known), details: Object.fromEntries(details) }, { tmpPath: `${cacheFile}.tmp` });
    } catch (e) {
      Zotero.logError(e);
    }
  }
  function saveSoon() {
    if (!saveTimer) saveTimer = setTimeout(save, 4000);
  }

  // ---- Items --------------------------------------------------------------------------------------------------------
  const field = (item, name) => {
    try { return item.getField(name) || ""; } catch (e) { return ""; }
  };
  function identOf(item) {
    if (!item || !item.isRegularItem || !item.isRegularItem()) return null;
    if (idents.has(item.id)) return idents.get(item.id);
    const key = L.identify({ doi: field(item, "DOI"), url: field(item, "url"), extra: field(item, "extra"), archiveID: field(item, "archiveID") });
    idents.set(item.id, key);
    return key;
  }
  function recordOf(item) {
    const key = identOf(item);
    if (!key) return null;
    const record = known.get(key);
    if (L.stale(record) && pref("auto")) ask([key]);
    return record && !record.n ? record : null;
  }

  // ---- Reading OpenAlex ---------------------------------------------------------------------------------------------
  /** One call. Answers { ok, data } or { ok: false, status }; a spent allowance is remembered until it is renewed. */
  async function call(address) {
    if (Date.now() < spentUntil) return { ok: false, status: 429 };
    let xhr;
    try {
      xhr = await Zotero.HTTP.request("GET", address, {
        responseType: "json", successCodes: false, timeout: 30000, errorDelayMax: 0,
        headers: { Accept: "application/json" },
      });
    } catch (e) {
      failedAt = Date.now();
      return { ok: false, status: 0 };
    }
    if (xhr.status === 429) {
      const wait = Number(xhr.getResponseHeader("retry-after") || xhr.getResponseHeader("x-ratelimit-reset")) || 60;
      spentUntil = Date.now() + Math.min(wait, 86400) * 1000;
      log(`OpenAlex asks to wait ${wait} s`);
      return { ok: false, status: 429 };
    }
    if (xhr.status !== 200) {
      if (xhr.status >= 500) failedAt = Date.now();
      return { ok: false, status: xhr.status };
    }
    failedAt = 0;
    return { ok: true, data: xhr.response };
  }

  /** Reads one group of identifiers. Returns false when OpenAlex could not be asked, so the group stays waiting. */
  async function readGroup(keys) {
    const day = L.today();
    const key = pref("openalexKey") || "";
    let left = keys;
    if (keys.length > 1) {
      const res = await call(L.batchAddress(keys, key));
      if (!res.ok) {
        if (res.status === 429 || res.status === 0 || res.status >= 500) return false;
        // One value OpenAlex refuses fails the whole call: halve the group until that value stands alone.
        const half = Math.ceil(keys.length / 2);
        return (await readGroup(keys.slice(0, half))) && (await readGroup(keys.slice(half)));
      }
      const found = L.match(keys, (res.data && res.data.results) || [], day);
      for (const [k, record] of found) known.set(k, record);
      left = keys.filter((k) => !found.has(k));
    }
    // A DOI OpenAlex files under another one (a preprint since published) answers only when asked for by itself. These
    // single reads cost nothing of the daily allowance.
    for (const k of left) {
      if (stopped) return false;
      const res = await call(L.singleAddress(k, key));
      if (res.ok) known.set(k, L.figures(res.data, day));
      else if (res.status === 404 || res.status === 400) known.set(k, { n: 1, at: day });
      else return false;
    }
    return true;
  }

  function ask(keys) {
    let added = false;
    for (const k of keys) {
      if (!waiting.has(k) && L.stale(known.get(k))) {
        waiting.add(k);
        added = true;
      }
    }
    if (added && !timer && !running) timer = setTimeout(run, 400);
  }

  async function run() {
    timer = null;
    if (running || stopped) return running;
    running = (async () => {
      while (waiting.size && !stopped) {
        const group = L.batches([...waiting])[0];
        const done = await readGroup(group);
        if (!done) break;
        for (const k of group) waiting.delete(k);
        paintSoon();
        saveSoon();
        await new Promise((r) => setTimeout(r, 250));
      }
    })();
    try { await running; } catch (e) { Zotero.logError(e); }
    running = null;
    if (waiting.size && !stopped) {
      const wait = Math.max(60000, spentUntil - Date.now() + 1000);
      timer = setTimeout(run, Math.min(wait, 3600000));
    }
    return null;
  }

  function paintSoon() {
    if (!paintTimer) {
      paintTimer = setTimeout(() => {
        paintTimer = null;
        try { Zotero.ItemTreeManager.refreshColumns(); } catch (e) { Zotero.logError(e); }
      }, 700);
    }
  }

  /** Every paper of the reader's libraries, read from the database by the four fields that can name one. */
  async function askLibraries() {
    if (!pref("auto")) return;
    const names = { DOI: "doi", url: "url", extra: "extra", archiveID: "archiveID" };
    for (const library of Zotero.Libraries.getAll()) {
      if (stopped || !["user", "group"].includes(library.libraryType)) continue;
      const items = new Map();
      await Zotero.DB.queryAsync(
        "SELECT i.itemID, f.fieldName, v.value FROM items i JOIN itemData d ON d.itemID = i.itemID "
        + "JOIN fields f ON f.fieldID = d.fieldID JOIN itemDataValues v ON v.valueID = d.valueID "
        + "WHERE i.libraryID = ? AND f.fieldName IN ('DOI', 'url', 'extra', 'archiveID') "
        + "AND i.itemID NOT IN (SELECT itemID FROM deletedItems) AND i.itemID NOT IN (SELECT itemID FROM itemAttachments)",
        [library.libraryID],
        {
          onRow: (row) => {
            const id = row.getResultByIndex(0);
            const known_ = items.get(id) || {};
            known_[names[row.getResultByIndex(1)]] = row.getResultByIndex(2);
            items.set(id, known_);
          },
        },
      );
      const keys = new Set();
      for (const fields of items.values()) {
        const key = L.identify(fields);
        if (key) keys.add(key);
      }
      log(`${keys.size} papers in library ${library.libraryID}`);
      ask([...keys]);
    }
  }

  // ---- One paper in full ---------------------------------------------------------------------------------------------
  async function ensure(key) {
    if (L.stale(known.get(key))) await readGroup([key]);
    const record = known.get(key);
    if (record) saveSoon();
    return record && !record.n ? record : null;
  }

  /** The paper's authors, and how many of the papers citing it share none of them. */
  async function detailOf(work) {
    const kept = details.get(work);
    if (!L.stale(kept)) return kept;
    const apiKey = pref("openalexKey") || "";
    const res = await call(L.singleAddress(work, apiKey, "id,authorships"));
    if (!res.ok) return kept || null;
    const authors = [];
    const ids = [];
    for (const a of res.data.authorships || []) {
      const id = a.author && a.author.id ? L.tail(a.author.id) : null;
      if (!id || ids.includes(id)) continue;
      ids.push(id);
      authors.push([id, a.author.display_name || a.raw_author_name || id]);
    }
    const detail = { a: authors.length > 4 ? [...authors.slice(0, 3), authors[authors.length - 1]] : authors, m: Math.max(0, authors.length - 4), o: null, c: null, at: L.today() };
    // One filter holds 100 authors; for a larger group the count would leave some of them out, so none is given. The same
    // holds for a list OpenAlex cuts at 100.
    if (ids.length > 0 && ids.length < 100) {
      const [all, own] = await Promise.all([call(L.countAddress(work, null, apiKey)), call(L.countAddress(work, ids, apiKey))]);
      if (all.ok && own.ok) {
        detail.c = all.data.meta.count;
        detail.o = Math.max(0, all.data.meta.count - own.data.meta.count);
      } else {
        return detail;
      }
    }
    details.set(work, detail);
    saveSoon();
    return detail;
  }

  // ---- The panel ----------------------------------------------------------------------------------------------------
  const link = (path, place) => `${SITE}${path}${path.includes("?") ? "&" : "?"}utm_source=zotero-plugin&utm_medium=plugin&utm_campaign=${place}`;

  function el(doc, name, className, text) {
    const node = doc.createElementNS("http://www.w3.org/1999/xhtml", name);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function anchor(doc, text, address, className = "ffw-link") {
    const a = el(doc, "a", className, text);
    a.setAttribute("href", address);
    a.addEventListener("click", (event) => {
      event.preventDefault();
      Zotero.launchURL(address);
    });
    return a;
  }

  function drawRow(doc, label, value, word, mark) {
    const row = el(doc, "div", `ffw-row${mark ? " ffw-lead" : ""}`);
    const head = el(doc, "div", "ffw-head");
    head.append(el(doc, "span", "ffw-label", label), el(doc, "span", "ffw-value", value));
    row.append(head);
    if (word) row.append(el(doc, "div", "ffw-word", word));
    return row;
  }

  function fwciWord(t, f) {
    if (f == null) return t.noFwci;
    const x = L.fwciText(f);
    if (x === "1.00") return t.average;
    return f > 1 ? t.expected(x) : t.below(x);
  }

  function draw(doc, body, key, record, detail, state) {
    const t = T();
    const box = el(doc, "div", "ffw");
    if (!record) {
      box.append(el(doc, "p", "ffw-word", state === "reading" ? t.reading : state === "spent" ? t.spent(L.hourOf(spentUntil, Zotero.locale)) : state === "offline" ? t.offline : t.none));
      body.replaceChildren(box);
      return;
    }
    if (record.r) box.append(el(doc, "p", "ffw-alert", t.retracted));
    box.append(drawRow(doc, t.fwci, record.f == null ? "-" : L.fwciText(record.f), fwciWord(t, record.f), true));
    if (record.p != null) {
      const n = Math.floor(record.p * 100);
      box.append(drawRow(doc, t.percentile, record.t ? t.top(record.t) : t.percent(n), record.t ? t.topWord(record.t) : t.above(n)));
    }
    if (record.c != null) box.append(drawRow(doc, t.citations, L.grouped(record.c), null));
    if (detail && detail.c) {
      box.append(drawRow(doc, t.independent, `${Math.floor((detail.o / detail.c) * 100)}%`, t.independentWord(L.grouped(detail.o), L.grouped(detail.c))));
    }
    const doi = L.publishedAs(key, record);
    if (doi) {
      const p = el(doc, "p", "ffw-word");
      p.append(`${t.published} `, anchor(doc, doi, `https://doi.org/${doi}`));
      box.append(p);
    }
    const next = el(doc, "div", "ffw-next");
    const full = el(doc, "p", "ffw-word");
    full.append(anchor(doc, t.full, link(`/check?q=${record.w}`, "paper"), "ffw-link ffw-strong"), `${t.colon}${t.fullWord}`);
    const alert = el(doc, "p", "ffw-word");
    alert.append(anchor(doc, t.alert, link(`/citation-alerts?q=${record.w}`, "alert")));
    next.append(full, alert);
    if (detail && detail.a.length) {
      const p = el(doc, "p", "ffw-word");
      p.append(`${t.authors}${t.colon}`);
      detail.a.forEach(([id, name], i) => {
        if (i) p.append(i === detail.a.length - 1 && detail.m > 0 ? " ... " : ", ");
        p.append(anchor(doc, name, link(`/check/researcher?q=${id}`, "author")));
      });
      next.append(p);
    }
    const isZh = String(Zotero.locale || "").toLowerCase().startsWith("zh");
    const yours = el(doc, "p", "ffw-word");
    yours.append(anchor(doc, t.yours, link(isZh ? "/check/citations/zh" : "/check/citations", "own-record")));
    const dossier = el(doc, "p", "ffw-word");
    dossier.append(
      anchor(doc, t.dossier, link(isZh ? "/eb1a-niw-citations/zh" : "/grant-impact", "dossier")),
      " · ",
      anchor(doc, t.plans, link("/subscriptions", "plans")),
    );
    const bibtex = el(doc, "p", "ffw-word");
    bibtex.append(anchor(doc, t.bibtex, link(isZh ? "/check/bibtex/zh" : "/check/bibtex", "bibtex")));
    next.append(yours, dossier, bibtex, el(doc, "p", "ffw-source", t.source));
    box.append(next);
    body.replaceChildren(box);
  }

  function registerPanel() {
    paneKey = Zotero.ItemPaneManager.registerSection({
      paneID: "frontier-fwci",
      pluginID: ID,
      header: { l10nID: "frontier-fwci-header", icon: `${root}content/section-16.svg`, darkIcon: `${root}content/section-16-dark.svg` },
      sidenav: { l10nID: "frontier-fwci-sidenav", icon: `${root}content/section-20.svg`, darkIcon: `${root}content/section-20-dark.svg` },
      bodyXHTML: `<html:link xmlns:html="http://www.w3.org/1999/xhtml" rel="stylesheet" href="${root}content/panel.css"/>`,
      onItemChange: ({ item, setEnabled }) => {
        setEnabled(Boolean(item && item.isRegularItem && item.isRegularItem()));
        return true;
      },
      onRender: ({ doc, body, item, setSectionSummary }) => {
        const key = identOf(item);
        body.dataset.ffwItem = String(item.id);
        const record = key ? known.get(key) : null;
        const usable = record && !record.n ? record : null;
        setSectionSummary(usable && usable.f != null ? L.fwciText(usable.f) : "");
        draw(doc, holder(doc, body), key || "", usable, usable ? details.get(usable.w) : null, key && !record ? "reading" : "none");
      },
      onAsyncRender: async ({ doc, body, item, setSectionSummary }) => {
        const key = identOf(item);
        if (!key) return;
        const mine = () => body.dataset.ffwItem === String(item.id);
        const record = await ensure(key);
        if (!mine()) return;
        if (!record) {
          const read = known.get(key);
          draw(doc, holder(doc, body), key, null, null, read ? "none" : Date.now() < spentUntil ? "spent" : failedAt ? "offline" : "none");
          return;
        }
        setSectionSummary(record.f != null ? L.fwciText(record.f) : "");
        draw(doc, holder(doc, body), key, record, details.get(record.w), null);
        const detail = await detailOf(record.w);
        if (detail && mine()) draw(doc, holder(doc, body), key, record, detail, null);
      },
    });
  }
  /** The part of the panel this plugin redraws, beside its stylesheet. */
  function holder(doc, body) {
    let node = body.querySelector(".ffw-holder");
    if (!node) {
      node = el(doc, "div", "ffw-holder");
      body.append(node);
    }
    return node;
  }

  // ---- Columns ------------------------------------------------------------------------------------------------------
  function cell(doc, column, text, strong) {
    const span = doc.createElementNS("http://www.w3.org/1999/xhtml", "span");
    span.className = `cell ${column.className || ""}`;
    span.textContent = text;
    span.style.fontVariantNumeric = "tabular-nums";
    if (strong) span.style.fontWeight = "600";
    return span;
  }
  /** What a cell shows is carried behind the text it is sorted by, after a bar. */
  const both = (sort, shown) => `${sort}|${shown}`;
  function registerColumns() {
    const t = T();
    const columns = [
      { dataKey: "fwci", label: t.fwci, width: "64", defaultIn: ["default"], read: (r) => both(L.sortable(r.f), L.fwciText(r.f)) },
      { dataKey: "percentile", label: t.percentile, width: "112", read: (r) => both(L.sortable(r.p == null ? null : r.p * 100), r.p == null ? "" : r.t ? t.top(r.t) : t.percent(Math.floor(r.p * 100))) },
      { dataKey: "citations", label: t.citations, width: "74", read: (r) => both(L.sortable(r.c), r.c == null ? "" : L.grouped(r.c)) },
    ];
    for (const { read, ...column } of columns) {
      columnKeys.push(Zotero.ItemTreeManager.registerColumn({
        ...column,
        pluginID: ID,
        // The first click puts the most cited on top; a paper with no figure is then last.
        sortReverse: true,
        zoteroPersist: ["width", "hidden", "sortDirection"],
        dataProvider: (item) => {
          if (!item.isRegularItem || !item.isRegularItem()) return "";
          const record = recordOf(item);
          return record ? read(record) : both("0", "");
        },
        renderCell: (_index, data, col, _first, doc) => cell(doc, col, String(data || "").split("|")[1] || ""),
      }));
    }
  }

  // ---- The table to save --------------------------------------------------------------------------------------------
  async function tableOf(items) {
    const t = T();
    const papers = items.map((item) => ({ item, key: identOf(item) })).filter((p) => p.key);
    if (!papers.length) return null;
    const missing = [...new Set(papers.map((p) => p.key))].filter((k) => L.stale(known.get(k)));
    for (const group of L.batches(missing)) if (!(await readGroup(group))) break;
    // Two calls a paper: read for a list of up to 100, left blank past that.
    const deep = papers.length <= 100;
    const rows = [t.head];
    for (const { item, key } of papers) {
      const kept = known.get(key);
      const r = kept && !kept.n ? kept : null;
      const d = r && deep ? await detailOf(r.w) : null;
      const creators = item.getCreators().map((c) => [c.firstName, c.lastName].filter(Boolean).join(" ")).filter(Boolean).join("; ");
      rows.push([
        item.getDisplayTitle(), creators, (field(item, "date").match(/\d{4}/) || [""])[0], field(item, "publicationTitle"),
        key.startsWith("doi:") ? key.slice(4) : "", r ? r.c : "", r && r.f != null ? L.fwciText(r.f) : "",
        r && r.p != null ? Math.floor(r.p * 100) : "", r && r.t ? `Top ${r.t}%` : "", d && d.c != null ? d.o : "", d && d.c != null ? d.c : "", r ? (r.r ? "yes" : "no") : "",
      ]);
    }
    saveSoon();
    paintSoon();
    return L.csv(rows);
  }
  async function exportTable(items, win) {
    const t = T();
    const { FilePicker } = ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
    if (!items.some((item) => identOf(item))) {
      Zotero.alert(win, t.exportTitle, t.exportEmpty);
      return;
    }
    const picker = new FilePicker();
    picker.init(win, t.exportTitle, picker.modeSave);
    picker.appendFilter("CSV", "*.csv");
    picker.defaultString = "paper-impact.csv";
    const answer = await picker.show();
    if (answer !== picker.returnOK && answer !== picker.returnReplace) return;
    const text = await tableOf(items);
    const file = /\.csv$/i.test(picker.file) ? picker.file : `${picker.file}.csv`;
    await IOUtils.writeUTF8(file, text);
  }
  function registerMenus() {
    Zotero.MenuManager.registerMenu({
      menuID: "frontier-fwci-item",
      pluginID: ID,
      target: "main/library/item",
      menus: [
        {
          menuType: "menuitem",
          l10nID: "frontier-fwci-export",
          onShowing: (_event, context) => context.setVisible(Boolean((context.items || []).some((i) => i.isRegularItem && i.isRegularItem()))),
          onCommand: (event, context) => {
            const items = (context.items || []).filter((i) => i.isRegularItem && i.isRegularItem());
            const win = (event && event.target && event.target.ownerDocument && event.target.ownerDocument.defaultView) || Zotero.getMainWindow();
            exportTable(items, win).catch((e) => Zotero.logError(e));
          },
        },
      ],
    });
  }

  // ---- Starting and stopping -----------------------------------------------------------------------------------------
  function windowOpened(win) {
    try { win.MozXULElement.insertFTLIfNeeded(FTL); } catch (e) { Zotero.logError(e); }
  }

  async function start({ version: v, rootURI }) {
    stopped = false;
    version = v;
    root = rootURI;
    cacheFile = PathUtils.join(Zotero.DataDirectory.dir, "frontier-fwci.json");
    await load();
    for (const win of Zotero.getMainWindows()) windowOpened(win);
    registerColumns();
    registerPanel();
    registerMenus();
    await Zotero.PreferencePanes.register({
      pluginID: ID, id: "frontier-fwci-settings", label: "FWCI", src: "content/settings.xhtml", image: "content/icon-48.png",
    });
    observer = Zotero.Notifier.registerObserver({
      notify: (event, type, ids) => {
        if (type !== "item" || !["add", "modify"].includes(event)) return;
        for (const id of ids) {
          idents.delete(id);
          const item = Zotero.Items.get(id);
          if (item) recordOf(item);
        }
      },
    }, ["item"], "frontier-fwci");
    log(`${version} started, ${known.size} papers known`);
    setTimeout(() => askLibraries().catch((e) => Zotero.logError(e)), 5000);
  }

  async function stop() {
    stopped = true;
    for (const t of [timer, paintTimer]) if (t) clearTimeout(t);
    timer = paintTimer = null;
    if (observer) Zotero.Notifier.unregisterObserver(observer);
    observer = null;
    // Columns, panel, menu and settings are taken away by Zotero itself for the plugin's ID.
    for (const win of Zotero.getMainWindows()) win.document.querySelector(`[href="${FTL}"]`)?.remove();
    await save();
  }

  return { start, stop, save, windowOpened, askLibraries, tableOf, state: () => ({ known, details, waiting, spentUntil, failedAt }) };
})();
