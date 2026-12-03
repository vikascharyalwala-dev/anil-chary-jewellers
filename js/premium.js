/* A. Anil Chary Jewellers – premium layer
   Intro, cinematic slider states, header on scroll, scroll reveal, rate count-up, quick view.
   Works on top of js/main.js by reading the page; it never changes product data. */
{
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");

/* ---------- intro (once per visit) ---------- */
const intro = $("#intro");
if (intro) {
  let seen = false;
  try { seen = sessionStorage.getItem("aac-intro") === "1"; sessionStorage.setItem("aac-intro", "1"); } catch (e) {}
  if (seen || reduce) intro.remove();
  else setTimeout(() => { intro.classList.add("done"); setTimeout(() => intro.remove(), 800); }, 1600);
}

/* ---------- hero: active slide, counter, pause ---------- */
const slides = $$(".slide"), dots = $("#dots"), hero = $(".hero");
if (slides.length && dots) {
  const count = document.createElement("div");
  count.className = "count"; count.setAttribute("aria-hidden", "true");
  hero.appendChild(count);
  const pad = n => String(n).padStart(2, "0");
  const sync = () => {
    const i = Math.max(0, [...dots.children].findIndex(d => d.getAttribute("aria-current") === "true"));
    slides.forEach((s, j) => s.classList.toggle("is-active", j === i));
    count.innerHTML = `<b>${pad(i + 1)}</b> / ${pad(slides.length)}`;
  };
  new MutationObserver(sync).observe(dots, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  sync(); requestAnimationFrame(sync);
  hero.addEventListener("mouseenter", () => hero.classList.add("paused"));
  hero.addEventListener("mouseleave", () => hero.classList.remove("paused"));
}

/* ---------- header state ---------- */
const onScroll = () => document.body.classList.toggle("scrolled", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true }); onScroll();

/* ---------- scroll reveal ---------- */
if (!reduce && "IntersectionObserver" in window) {
  document.documentElement.classList.add("js-reveal");
  const targets = $$(".band .head, .round, .coll, #grid, .prom, .calc, .old, .visit .wrap, .live, .pgrid, .lgrid, .couple, .phead");
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: .08 });
  targets.forEach(t => { t.classList.add("rv"); io.observe(t); });
  setTimeout(() => targets.forEach(t => t.classList.add("in")), 4000); // safety net
}

/* ---------- rate count-up ---------- */
const tiles = $("#tiles");
if (tiles && !reduce) {
  const last = {};
  const num = el => parseFloat((el.firstChild ? el.firstChild.textContent : el.textContent).replace(/[^\d.]/g, ""));
  const inr2 = n => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const animate = () => {
    $$(".v", tiles).forEach(v => {
      const to = num(v), from = last[v.id];
      last[v.id] = to;
      if (!from || from === to || !v.firstChild) return;
      const t0 = performance.now(), node = v.firstChild;
      const step = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3);
        node.textContent = inr2(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  };
  new MutationObserver(animate).observe(tiles, { childList: true });
  animate();
}

/* ---------- quick view ---------- */
const modal = $("#qv");
const MAKING = 0.12, GST = 0.03;
function addButtons(root) {
  $$(".tray, .pimg", root).forEach(box => {
    if (box.querySelector(".qv")) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "qv"; b.textContent = "Quick view";
    box.appendChild(b);
  });
}
["#grid", "#pGrid"].forEach(id => {
  const g = $(id); if (!g) return;
  addButtons(g);
  new MutationObserver(() => addButtons(g)).observe(g, { childList: true });
  g.addEventListener("click", e => {
    const b = e.target.closest(".qv"); if (!b) return;
    openQV(b.closest(".card, .pc"), b);
  });
});
let lastFocus = null;
function openQV(card, opener) {
  if (!card || !modal) return;
  const img = card.querySelector("img.o, .pimg img");
  const name = card.querySelector("h3")?.textContent || "";
  const sub = card.querySelector(".te")?.textContent || card.querySelector(".ptags span")?.textContent || "";
  const meta = (card.querySelector(".meta, .pmeta")?.textContent || "").trim();
  const priceEl = card.querySelector(".price, .pprice");
  const metal = priceEl ? +priceEl.firstChild.textContent.replace(/[^\d]/g, "") : 0;
  const enquire = card.querySelector("a.btn")?.getAttribute("href") || "https://wa.me/919393180059";
  const making = metal * MAKING, gst = (metal + making) * GST;
  const hasImg = img && img.complete && img.naturalWidth > 0;
  modal.querySelector(".pic").innerHTML = hasImg ? `<img src="${esc(img.getAttribute("src"))}" alt="${esc(name)}">` : "";
  modal.querySelector(".inf").innerHTML = `
    <span class="it">${esc(sub)}</span>
    <h3 id="qvTitle">${esc(name)}</h3>
    <div class="meta">${esc(meta)}</div>
    <table><tbody>
      <tr><td>Metal value at today's rate</td><td>${inr(metal)}</td></tr>
      <tr><td>Making charges (about 12%)</td><td>${inr(making)}</td></tr>
      <tr><td>GST (3%)</td><td>${inr(gst)}</td></tr>
      <tr class="tot"><td>Estimated price</td><td>${inr(metal + making + gst)}</td></tr>
    </tbody></table>
    <p class="note">Estimate for a typical weight. Making charges vary by design; we confirm the exact weight and price at the counter.</p>
    <div class="btns"><a class="btn solid" href="${esc(enquire)}">Enquire on WhatsApp</a><a class="btn ghost" href="tel:+919393180059">Call 93931 80059</a></div>`;
  lastFocus = opener || document.activeElement;
  modal.classList.add("open"); modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  modal.querySelector(".qvx").focus();
}
function closeQV() {
  if (!modal || !modal.classList.contains("open")) return;
  modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (lastFocus) lastFocus.focus();
}
if (modal) {
  modal.addEventListener("click", e => { if (e.target === modal || e.target.closest(".qvx")) closeQV(); });
  document.addEventListener("keydown", e => {
    if (!modal.classList.contains("open")) return;
    if (e.key === "Escape") closeQV();
    if (e.key === "Tab") { // keep focus inside
      const f = $$("button, a[href]", modal); const first = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  });
}
}
