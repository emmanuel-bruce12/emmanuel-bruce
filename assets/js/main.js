(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Toast ---------- */
  const toastEl = $("#toast");
  let toastT;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("show"), 2600);
  };

  /* ---------- Year ---------- */
  const y = $("#year"); if (y) y.textContent = new Date().getFullYear();

  /* ---------- Header + back to top ---------- */
  const header = $(".site-header");
  const toTop = $("#to-top");
  const onScroll = () => {
    const s = window.scrollY;
    header && header.classList.toggle("scrolled", s > 10);
    toTop && toTop.classList.toggle("show", s > 700);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop && toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));

  /* ---------- Mobile menu ---------- */
  const toggle = $(".menu-toggle");
  const links = $("#nav-links");
  const closeMenu = () => { links.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Open menu"); };
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    $$("a", links).forEach(a => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
  }

  /* ---------- Active nav link ---------- */
  const navMap = new Map($$('.nav-links a[href^="#"]').map(a => [a.getAttribute("href").slice(1), a]));
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting && navMap.has(en.target.id)) {
          navMap.forEach(a => a.classList.remove("active"));
          navMap.get(en.target.id).classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navMap.forEach((_, id) => { const s = document.getElementById(id); s && spy.observe(s); });
  }

  /* ---------- Reveal on scroll + counters + bars ---------- */
  const countUp = (el) => {
    const target = +el.dataset.count;
    const sup = el.querySelector("sup");
    const supHTML = sup ? sup.outerHTML : "";
    if (reduce) { el.innerHTML = target + supHTML; return; }
    const dur = 1400, t0 = performance.now();
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      el.innerHTML = Math.round(target * (1 - Math.pow(1 - p, 3))) + supHTML;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const fillBars = (root) => $$(".bar i", root).forEach(i => { i.style.width = i.dataset.w + "%"; });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.classList.add("in");
        $$("[data-count]", el).forEach(countUp);
        fillBars(el);
        obs.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(el => io.observe(el));
  } else {
    $$(".reveal").forEach(el => el.classList.add("in"));
    $$("[data-count]").forEach(countUp);
    fillBars(document);
  }

  /* ---------- Research method tabs ---------- */
  const tabs = $$('.method-tabs [role="tab"]');
  const select = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", e => {
      const k = e.key;
      let n = null;
      if (k === "ArrowDown" || k === "ArrowRight") n = tabs[(i + 1) % tabs.length];
      if (k === "ArrowUp" || k === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (k === "Home") n = tabs[0];
      if (k === "End") n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); select(n, true); }
    });
  });

  /* ---------- Publications: search + filter + cite ---------- */
  const pubs = $$("#pubs .pub");
  const search = $("#pub-search");
  const countEl = $("#pub-count");
  const emptyEl = $("#pub-empty");
  const pubFilters = $$("[data-filter]");
  let activeFilter = "all";

  pubs.forEach(p => {
    const t = $(".pub-title", p);
    t.dataset.orig = t.innerHTML;
    p.dataset.text = p.textContent.replace(/\s+/g, " ").toLowerCase();
  });
  const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // On phones, show the first few matches and a "Show all" button to keep the page short.
  const mobileMQ = window.matchMedia("(max-width: 700px)");
  const MOBILE_LIMIT = 5;
  let pubsExpanded = false;
  const pubList = $("#pubs");
  const moreWrap = document.createElement("div");
  moreWrap.className = "pub-more-wrap";
  moreWrap.hidden = true;
  const moreBtn = document.createElement("button");
  moreBtn.type = "button";
  moreBtn.className = "btn btn-ghost";
  moreWrap.appendChild(moreBtn);
  pubList && pubList.after(moreWrap);

  const applyPubs = () => {
    const q = (search ? search.value : "").trim().toLowerCase();
    const limit = mobileMQ.matches && !pubsExpanded ? MOBILE_LIMIT : Infinity;
    let shown = 0;
    pubs.forEach(p => {
      const tags = (p.dataset.tags || "").split(" ");
      const okF = activeFilter === "all" || tags.includes(activeFilter);
      const okQ = !q || p.dataset.text.includes(q);
      const match = okF && okQ;
      if (match) shown++;
      p.hidden = !match || shown > limit;
      const t = $(".pub-title", p);
      t.innerHTML = t.dataset.orig;
      if (match && q.length > 1) {
        t.innerHTML = t.dataset.orig.replace(new RegExp("(" + escapeRe(q) + ")", "ig"), "<mark>$1</mark>");
      }
    });
    if (countEl) countEl.textContent = shown;
    if (emptyEl) emptyEl.hidden = shown !== 0;
    moreWrap.hidden = !(shown > limit);
    moreBtn.textContent = `Show all ${shown} publications`;
  };
  moreBtn.addEventListener("click", () => { pubsExpanded = true; applyPubs(); });
  pubFilters.forEach(b => b.addEventListener("click", () => {
    activeFilter = b.dataset.filter;
    pubFilters.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    applyPubs();
  }));
  search && search.addEventListener("input", applyPubs);
  mobileMQ.addEventListener ? mobileMQ.addEventListener("change", applyPubs) : mobileMQ.addListener(applyPubs);
  applyPubs();

  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy"); ta.remove(); return ok;
    }
  };
  $$(".cite").forEach(btn => btn.addEventListener("click", async () => {
    const p = btn.closest(".pub");
    const year = p.dataset.year;
    const authors = $(".pub-authors", p).textContent.trim().replace(/\s+/g, " ");
    const title = $(".pub-title", p).dataset.orig.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
    const venue = $(".pub-venue", p).textContent.trim().replace(/\s+/g, " ");
    const doiA = $('a[href*="doi.org"]', p);
    const cite = `${authors} (${year}). ${title}. ${venue}${doiA ? " " + doiA.href : ""}`;
    const ok = await copyText(cite);
    toast(ok ? "APA citation copied to clipboard" : "Could not copy. Please select the text manually.");
  }));

  /* ---------- Experience filter + show more ---------- */
  const jobs = $$(".timeline .job");
  const expBtns = $$("[data-exp]");
  expBtns.forEach(b => b.addEventListener("click", () => {
    const f = b.dataset.exp;
    expBtns.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    jobs.forEach(j => { j.hidden = !(f === "all" || j.dataset.cat === f); });
  }));
  // Bullet lists collapse to 4 items on desktop and 2 on phones (CSS); make sure every
  // collapsible list has a toggle, hidden on desktop where nothing is collapsed.
  $$(".job-body").forEach(body => {
    const ul = $(":scope > ul:not(.chips)", body);
    if (!ul) return;
    ul.classList.add("pts");
    const n = ul.children.length;
    let btn = $(".toggle-more", body);
    if (n <= 2) { btn && btn.remove(); return; }
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toggle-more";
      btn.setAttribute("aria-expanded", "false");
      btn.textContent = "Show more";
      ul.after(btn);
    }
    btn.classList.toggle("desktop-hidden", n <= 4);
  });
  $$(".toggle-more").forEach(btn => btn.addEventListener("click", () => {
    const body = btn.closest(".job-body");
    const open = body.classList.toggle("expanded");
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Show less" : "Show more";
  }));

  /* ---------- vCard ---------- */
  const saveBtn = $("#save-contact");
  saveBtn && saveBtn.addEventListener("click", () => {
    const vcf = [
      "BEGIN:VCARD", "VERSION:3.0",
      "N:Bruce;Emmanuel;;Dr.;PhD",
      "FN:Dr. Emmanuel Bruce\\, PhD",
      "ORG:KAAF University;Centre for Graduate Studies and Research",
      "TITLE:Lecturer & Researcher",
      "EMAIL;TYPE=WORK:e.bruce@kaafuni.edu.gh",
      "EMAIL;TYPE=HOME:ebruce210@gmail.com",
      "TEL;TYPE=CELL:+233536477775",
      "TEL;TYPE=CELL:+8619845182561",
      "URL:" + location.origin + location.pathname,
      "URL;TYPE=LinkedIn:https://www.linkedin.com/in/emmanuel-bruce-phd-8a717b441",
      "ADR;TYPE=WORK:;;KAAF University;Gomoa East;;;Ghana",
      "END:VCARD"
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([vcf], { type: "text/vcard" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "Dr-Emmanuel-Bruce.vcf" });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Contact card downloaded");
  });

  /* ---------- Contact form (mailto) ---------- */
  const form = $("#contact-form");
  if (form) {
    const validate = (field) => {
      const wrap = field.closest(".field");
      const ok = field.checkValidity() && (field.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value));
      wrap && wrap.classList.toggle("invalid", !ok);
      return ok;
    };
    $$("input[required], select[required], textarea[required]", form).forEach(f => {
      f.addEventListener("blur", () => validate(f));
      f.addEventListener("input", () => f.closest(".field").classList.contains("invalid") && validate(f));
    });
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (form.website.value) return; // spam trap
      const fields = $$("input[required], select[required], textarea[required]", form);
      const allOk = fields.map(validate).every(Boolean);
      if (!allOk) { fields.find(f => f.closest(".field").classList.contains("invalid")).focus(); return; }
      const d = Object.fromEntries(new FormData(form));
      const subject = `${d.reason}: enquiry from ${d.name}${d.org ? " (" + d.org + ")" : ""}`;
      const body = `Dear Dr. Bruce,\n\n${d.message}\n\nKind regards,\n${d.name}${d.org ? "\n" + d.org : ""}\n${d.email}`;
      window.location.href = `mailto:ebruce210@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      toast("Opening your email app…");
    });
  }
})();

/* About: "Read full bio" on phones */
(() => {
  const btn = document.querySelector(".read-bio");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const box = btn.closest(".about-text");
    const open = box.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Show less" : "Read full bio";
  });
})();
