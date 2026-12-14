// Shared plumbing: language switch, smooth scroll, reveals and the front-end-only demo form.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };
export const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
export const lang = () => document.documentElement.lang;

const ATTRS = { "data-ar-placeholder": "placeholder", "data-ar-label": "aria-label", "data-ar-alt": "alt" };
const listeners = [];
export const onLang = (fn) => listeners.push(fn);

function setLang(to) {
  const ar = to === "ar";
  document.documentElement.lang = to;
  document.documentElement.dir = ar ? "rtl" : "ltr";
  for (const el of document.querySelectorAll("[data-ar]")) {
    el.dataset.en ??= el.innerHTML;
    el.innerHTML = ar ? el.dataset.ar : el.dataset.en;
  }
  for (const [src, attr] of Object.entries(ATTRS))
    for (const el of document.querySelectorAll(`[${src}]`)) {
      el.dataset["en" + attr.replace("-", "")] ??= el.getAttribute(attr) ?? "";
      el.setAttribute(attr, ar ? el.getAttribute(src) : el.dataset["en" + attr.replace("-", "")]);
    }
  const url = new URL(location.href);
  ar ? url.searchParams.set("lang", "ar") : url.searchParams.delete("lang");
  history.replaceState(null, "", url);
  try { localStorage.setItem("lang", to); } catch {}
  listeners.forEach((fn) => fn(to));
  ScrollTrigger.refresh();
}

// Word-by-word masks. Words only: splitting Arabic by letter breaks its joined shapes.
function splitWords(node) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType === 1) { if (!child.classList.contains("w")) splitWords(child); continue; }
    if (child.nodeType !== 3 || !child.textContent.trim()) continue;
    const frag = document.createDocumentFragment();
    for (const part of child.textContent.split(/(\s+)/)) {
      if (!part.trim()) { frag.append(part); continue; }
      const w = document.createElement("span"), i = document.createElement("span");
      w.className = "w"; i.textContent = part; w.append(i); frag.append(w);
    }
    child.replaceWith(frag);
  }
}

let splits = [];
function animateSplits() {
  splits.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); });
  splits = [];
  if (reduced) return;
  for (const el of document.querySelectorAll("[data-split]")) {
    splitWords(el);
    splits.push(gsap.from(el.querySelectorAll(".w > span"), {
      yPercent: 115, duration: 1.1, ease: "expo.out", stagger: 0.05,
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
    }));
  }
}

export function boot() {
  let lenis;
  if (!reduced) {
    lenis = new Lenis({ anchors: true, lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const menu = document.querySelector("[data-menu]"), nav = document.querySelector("header");
  const closeMenu = () => { nav.classList.remove("open"); menu?.setAttribute("aria-expanded", "false"); };
  menu?.addEventListener("click", () => menu.setAttribute("aria-expanded", nav.classList.toggle("open")));
  nav.addEventListener("click", (e) => e.target.closest("a") && closeMenu());
  addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());
  const stick = () => nav.classList.toggle("scrolled", scrollY > 40);
  addEventListener("scroll", stick, { passive: true });
  stick();

  onLang(animateSplits);
  document.querySelector("[data-lang-toggle]")?.addEventListener("click", () => setLang(lang() === "ar" ? "en" : "ar"));
  let saved = new URLSearchParams(location.search).get("lang");
  try { saved ??= localStorage.getItem("lang"); } catch {}
  document.fonts.ready.then(() => (saved === "ar" ? setLang("ar") : animateSplits()));

  if (!reduced)
    for (const el of document.querySelectorAll("[data-reveal]"))
      gsap.from(el, { opacity: 0, y: 40, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });

  // Front-end only demo form: native validation, then an honest status message.
  for (const form of document.querySelectorAll("form[data-demo]")) {
    const date = form.querySelector("input[type=date]");
    if (date) date.min = new Date().toLocaleDateString("en-CA");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      form.querySelector("[role=status]").textContent =
        lang() === "ar" ? "شكرًا لك. هذا موقع تجريبي، لذلك لم يتم إرسال أي بيانات." : "Thank you. This is a demo site, so nothing was sent.";
      form.reset();
    });
    onLang(() => (form.querySelector("[role=status]").textContent = ""));
  }
  return lenis;
}
