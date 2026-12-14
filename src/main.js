import "@fontsource/syne/latin-500.css";
import "@fontsource/noto-sans/latin-400.css";
import "@fontsource/noto-sans/latin-600.css";
import "@fontsource/noto-kufi-arabic/arabic-500.css";
import "@fontsource/noto-sans-arabic/arabic-400.css";
import "@fontsource/noto-sans-arabic/arabic-600.css";
import "./base.css";
import "./style.css";
import { boot, gsap, reduced, fine, lang, onLang } from "./core.js";
import fxRipple from "./fx/ripple.js";

const lenis = boot();

// Depth layers: each photo moves by its own amount, with the scroll and (on a mouse) with the pointer.
if (!reduced) {
  const layers = gsap.utils.toArray(".layer");
  gsap.from(layers, { clipPath: "inset(100% 0 0 0)", duration: 1.3, stagger: 0.18, ease: "expo.inOut", clearProps: "clipPath" });
  for (const l of layers)
    gsap.to(l, { yPercent: -38 * l.dataset.depth, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  if (fine) {
    const moves = layers.map((l) => [gsap.quickTo(l, "x", { duration: 0.9, ease: "power3" }), gsap.quickTo(l, "y", { duration: 0.9, ease: "power3" }), +l.dataset.depth]);
    document.querySelector(".hero").addEventListener("pointermove", (e) => {
      const dx = e.clientX / innerWidth - 0.5, dy = e.clientY / innerHeight - 0.5;
      for (const [x, y, d] of moves) { x(dx * -40 * d); y(dy * -28 * d); }
    });
  }
  gsap.from(".process ol", { "--line": 0, ease: "none", scrollTrigger: { trigger: ".process ol", start: "top 75%", end: "bottom 60%", scrub: true } });
}
// Each ripple canvas is made the first time its photograph is pointed at, so loading the page costs nothing.
for (const img of document.querySelectorAll(".projects img")) img.addEventListener("pointerenter", () => fxRipple(img, { strength: 0.9 }), { once: true });

// Project detail behind a curtain: four panels close, the sheet swaps, they open again.
const P = [
  { img: "glass", en: ["The glass garden house", "Jumeirah · 420 m² · 2025 (sample)", "The brief was to live with the garden. We took down two walls, set the seating low and let one timber ceiling run from the sofa to the terrace."], ar: ["بيت الحديقة الزجاجي", "الجميرا · ٤٢٠ م² · ٢٠٢٥ (تجريبي)", "طلب أصحاب البيت أن يعيشوا مع الحديقة. أزلنا جدارين، وجعلنا الجلوس منخفضًا، وتركنا سقفًا خشبيًا واحدًا يمتد من الأريكة إلى التراس."] },
  { img: "kitchen", en: ["A family kitchen", "Dubai Hills · 65 m² · 2024 (sample)", "Four stools, one long island and no handles to catch a child’s sleeve. Storage runs full height so the counters stay clear."], ar: ["مطبخ العائلة", "دبي هيلز · ٦٥ م² · ٢٠٢٤ (تجريبي)", "أربعة مقاعد وجزيرة طويلة بلا مقابض تعلق بها ملابس الأطفال، وخزائن بارتفاع السقف ليبقى السطح فارغًا."] },
  { img: "rattan", en: ["The sage apartment", "Al Barari · 160 m² · 2025 (sample)", "A rented flat, so nothing structural. Paint, woven light and furniture that can leave with the owners."], ar: ["شقة الظل الأخضر", "البراري · ١٦٠ م² · ٢٠٢٥ (تجريبي)", "شقة مستأجرة، فلا تغيير في الجدران: طلاء وإضاءة منسوجة وأثاث ينتقل مع أصحابه."] },
  { img: "mirrors", en: ["The morning majlis", "Arabian Ranches · 80 m² · 2023 (sample)", "A guest room that faces east. Cream plaster and cane keep the early light soft."], ar: ["مجلس الضحى", "المرابع العربية · ٨٠ م² · ٢٠٢٣ (تجريبي)", "غرفة ضيوف تواجه الشرق. الجص الكريمي والقصب يلطّفان ضوء الصباح."] },
];
const dialog = document.querySelector(".detail"), curtain = document.querySelector(".curtain");
let open = 0, busy = false;
const fill = () => {
  const p = P[open], [t, meta, text] = p[lang()];
  Object.assign(dialog.querySelector("img"), { sizes: "(max-width:860px) 100vw, 60vw", srcset: `/img/${p.img}-s.webp 1080w, /img/${p.img}-m.webp 1600w, /img/${p.img}.webp 2880w`, src: `/img/${p.img}-m.webp` });
  dialog.querySelector("h3").textContent = t;
  dialog.querySelector("#det-meta").textContent = meta;
  dialog.querySelector("#det-text").textContent = text;
};
function wipe(swap) {
  if (reduced) return swap();
  if (busy) return;
  busy = true;
  const bars = curtain.children;
  // A modal dialog sits above everything, so the curtain has to live inside it while it is open.
  const host = () => (dialog.open ? dialog : document.body).append(curtain);
  host();
  gsap.timeline({ onComplete: () => (busy = false) })
    .set(curtain, { display: "flex" })
    .fromTo(bars, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.45, stagger: 0.06, ease: "power3.inOut" })
    .add(() => { swap(); host(); })
    .set(bars, { transformOrigin: "50% 0" })
    .to(bars, { scaleY: 0, duration: 0.45, stagger: 0.06, ease: "power3.inOut" }, "+=0.05")
    .set(curtain, { display: "none" });
}
for (const b of document.querySelectorAll("[data-open]"))
  b.addEventListener("click", () => { open = +b.dataset.open; wipe(() => { fill(); dialog.showModal(); lenis?.stop(); }); });
const close = () => wipe(() => { dialog.close(); lenis?.start(); });
dialog.querySelector("[data-close]").addEventListener("click", close);
dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
onLang(() => dialog.open && fill());
