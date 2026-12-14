"use strict";

// The live planner inside the tour laptop.
//
// The laptop's screen loads the real planner (../planner/) in an iframe and plays each tour step
// on it: a cursor moves, clicks the steppers, types into the fields and presses Generate,
// and a camera zooms and pans to what changed. Each step loops while it is on screen.
// The planner runs unchanged against the local server; the demo only drives its DOM.
//
// The iframe is inert (no focus, no pointer) and hidden from assistive technology; the
// tab panel keeps the screenshots and their alt text. If motion is reduced, GSAP is missing,
// the page is opened from disk, or the planner does not load, the screenshots stay instead.

window.tourDemo = (() => {
  const screen = document.querySelector(".tour-screen");
  const VW = 1280; // the planner's viewport in the screen: wide enough for its desktop layout
  const VH = 877;  // same aspect as the screen (876 × 600)
  const off = { show() {} };
  if (!screen || !window.gsap || location.protocol === "file:" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return off;

  const ui = document.createElement("div");
  ui.className = "screen-ui";
  ui.setAttribute("aria-hidden", "true");
  const frame = document.createElement("iframe");
  frame.title = "ReachFlow planner demo";
  frame.tabIndex = -1;
  frame.inert = true;
  frame.setAttribute("scrolling", "no");
  const cursor = document.createElement("span");
  cursor.className = "demo-cursor";
  cursor.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.5v17.2l4.4-4.1 2.9 6.6 3-1.3-2.9-6.5 6.1-.4z"/></svg>';
  ui.append(frame, cursor);
  screen.prepend(ui);

  let win = null, doc = null, ready = false, visible = false;
  let wanted = 0, playing = -1, token = 0, base = 1;
  const cam = { cx: VW / 2, cy: VH / 2, z: 1 }; // view centre (page px) and zoom
  const cur = { x: VW * 0.6, y: VH * 0.62, o: 0 }; // cursor (page px) and opacity
  const tweens = new Set(); // running tweens, killed when a step stops
  const STOP = Symbol("stop");
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // ---------- Camera ----------

  function render() {
    if (!ready) return;
    const z = cam.z, hw = VW / 2 / z, hh = VH / 2 / z;
    const maxScroll = Math.max(0, doc.documentElement.scrollHeight - VH);
    const scroll = Math.round(clamp(cam.cy - VH / 2, 0, maxScroll));
    if (win.scrollY !== scroll) win.scrollTo(0, scroll);
    const left = clamp(cam.cx - hw, 0, VW - 2 * hw);
    const top = clamp(cam.cy - scroll - hh, 0, VH - 2 * hh);
    ui.style.transform = `scale(${base * z}) translate(${-left}px, ${-top}px)`;
    cursor.style.transform = `translate(${cur.x}px, ${cur.y - scroll}px) scale(${1 / z})`;
    cursor.style.opacity = cur.o;
  }

  function fit() {
    base = screen.clientWidth / VW;
    render();
  }
  new ResizeObserver(fit).observe(screen);

  // ---------- Loading ----------

  // Load the planner only when the tour is close, so the hero doesn't wait on it.
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
  frame.src = "../planner/";
  }, { rootMargin: "800px 0px" }).observe(screen);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) play(wanted);
    else stop();
  }).observe(screen);

  frame.addEventListener("load", () => {
    try {
      win = frame.contentWindow;
      doc = frame.contentDocument;
    } catch { return; }
    if (!doc?.querySelector("#cadence-form") || typeof win.fillForm !== "function") return;
    // The demo is silent: the planner's click sounds fail quietly without an AudioContext.
    win.AudioContext = undefined;
    win.webkitAudioContext = undefined;
    // The planner moves focus on reset and on "+ Add template". Inert does not stop a script's
    // focus() inside the iframe, and focus there would take it from the visitor and scroll
    // this page, so the demo's planner never takes focus.
    win.HTMLElement.prototype.focus = () => {};
    const style = doc.createElement("style");
    style.textContent =
      "html, .schedule-scroll { scrollbar-width: none; } ::-webkit-scrollbar { display: none; }" +
      ".demo-focus { border-color: var(--blue) !important; box-shadow: 0 0 0 3px #1f63e026 !important; }" +
      ".demo-press { filter: brightness(.94); }";
    doc.head.append(style);
    ready = true;
    fit();
    screen.classList.add("is-live");
    if (visible) play(wanted);
  });

  // ---------- Actions (each step gets its own set, bound to its run) ----------

  function actions(run) {
    const live = () => { if (run !== token) throw STOP; };
    const q = (target) => (typeof target === "string" ? doc.querySelector(target) : target);
    const pageRect = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top + win.scrollY, w: r.width, h: r.height };
    };
    const tween = (target, vars) => new Promise((resolve) => {
      const t = gsap.to(target, { ...vars, onUpdate: render, onComplete: done, onInterrupt: done });
      function done() { tweens.delete(t); resolve(); }
      tweens.add(t);
    });
    const wait = async (ms) => { live(); await new Promise((r) => setTimeout(r, ms)); live(); };
    const stepper = (id, dir) => doc.querySelector(`#${id}`).closest(".stepper").querySelector(`[data-step=${dir}]`);

    return {
      wait, stepper,

      // Back to a known state, behind a quick fade: a fresh form with these inputs, no result,
      // and the camera on the whole page.
      async reset(input) {
        live();
        screen.classList.add("is-cutting");
        await wait(220);
        // A run from the previous step may still be in flight; let it land first.
        for (let i = 0; i < 30 && doc.querySelector("#status").dataset.state === "running"; i++) await wait(100);
        doc.querySelector("#new-run").click();
        win.fillForm(input);
        doc.querySelectorAll(".demo-focus, .demo-press").forEach((el) => el.classList.remove("demo-focus", "demo-press"));
        Object.assign(cam, { cx: VW / 2, cy: VH / 2, z: 1 });
        cur.o = 0;
        render();
        screen.classList.remove("is-cutting");
        await wait(250);
      },

      // Frame an element (or the whole page with null). align "top" keeps its top in view.
      async look(target, { max = 2, pad = 28, align = "center", dur = 1.1 } = {}) {
        live();
        const el = target && q(target);
        let to = { cx: VW / 2, cy: VH / 2, z: 1 };
        if (el) {
          const r = pageRect(el);
          const z = clamp(Math.min(VW / (r.w + 2 * pad), VH / (r.h + 2 * pad)), 1, max);
          const cy = align === "top" ? r.y - pad + VH / 2 / z : r.y + r.h / 2;
          to = { cx: r.x + r.w / 2, cy, z };
        }
        await tween(cam, { ...to, duration: dur, ease: "power3.inOut" });
        live();
      },

      async move(target) {
        live();
        const el = q(target);
        if (!el) return;
        const r = pageRect(el);
        const x = r.x + r.w / 2, y = r.y + r.h / 2;
        const distance = Math.hypot(x - cur.x, y - cur.y);
        await tween(cur, { x, y, o: 1, duration: 0.45 + Math.min(distance, 900) / 1400, ease: "power2.inOut" });
        live();
      },

      async click(target) {
        const el = q(target);
        if (!el) return;
        await this.move(el);
        cursor.classList.add("is-down");
        el.classList.add("demo-press");
        await wait(140);
        cursor.classList.remove("is-down");
        el.classList.remove("demo-press");
        el.click();
        await wait(220);
      },

      // Click into a field and type, one character at a time.
      async type(target, text) {
        const el = q(target);
        if (!el) return;
        await this.move(el);
        el.classList.add("demo-focus");
        el.value = "";
        el.dispatchEvent(new Event("input", { bubbles: true }));
        for (const char of text) {
          await wait(70 + Math.random() * 60);
          el.value += char;
          el.dispatchEvent(new Event("input", { bubbles: true }));
        }
        await wait(260);
        el.classList.remove("demo-focus");
      },

      // Press Generate and wait for the planner to finish (it shows its dots for at least 650 ms).
      async generate() {
        await this.click("button[type=submit]");
        const status = doc.querySelector("#status");
        for (let i = 0; i < 60 && status.dataset.state === "running"; i++) await wait(100);
        await wait(450); // let the result settle in
      },

      async scrollInside(target, by, duration) {
        live();
        const el = q(target);
        if (!el) return;
        const to = Math.min(el.scrollTop + by, el.scrollHeight - el.clientHeight);
        await tween(el, { scrollTop: to, duration, ease: "sine.inOut" });
        live();
      },

      hideCursor: () => tween(cur, { o: 0, duration: 0.3 }),
    };
  }

  // ---------- The five steps (same order as the tour tabs) ----------

  const E1 = { id: "E1", channel: "Email", text: "A short helpful note" };
  const E2 = { id: "E2", channel: "Email", text: "A useful follow-up" };
  const C1 = { id: "C1", channel: "Call", text: "A planned call" };
  const C2 = { id: "C2", channel: "Call", text: "A second call" };
  const WORKED = { horizon: 3, contacts: 2, gap: 1, templates: [E1, E2, C1] };

  const steps = [
    // 01 Inputs: set the days and contacts, then add a second Email template.
    async (a) => {
      await a.reset({ horizon: 1, contacts: 1, gap: 1, templates: [E1, C1] });
      await a.look(".inputs .step-block", { max: 1.9 });
      await a.click(a.stepper("horizon", "up"));
      await a.click(a.stepper("horizon", "up"));
      await a.click(a.stepper("contacts", "up"));
      await a.wait(300);
      await a.look(".inputs .templates", { max: 1.9 });
      await a.click("#add-template");
      await a.type("#templates .template-row:last-child .template-id", "E2");
      await a.type("#templates .template-row:last-child .template-text", "A useful follow-up");
      await a.look(".inputs", { max: 1.3 });
      await a.move("button[type=submit]");
    },
    // 02 Exact count: generate the worked example and read D × P = N.
    async (a) => {
      await a.reset(WORKED);
      await a.look(null, { dur: 0.8 });
      await a.generate();
      await a.hideCursor();
      await a.look(".results .summary", { max: 2 });
      await a.wait(1800);
      await a.look(".results .schedule-scroll", { max: 1.6 });
    },
    // 03 Preview: 7 days and 7 contacts give 128 schedules; scroll the preview.
    async (a) => {
      await a.reset({ horizon: 7, contacts: 7, gap: 1, templates: [E1, E2, C1, C2] });
      await a.look(null, { dur: 0.8 });
      await a.generate();
      await a.hideCursor();
      await a.look(".results .summary", { max: 1.8 });
      await a.wait(1200);
      await a.look(".results .schedule-scroll", { max: 1.4, align: "top" });
      await a.scrollInside(".results .schedule-scroll", 1200, 5);
    },
    // 04 Edge cases: a gap of 3 leaves no room for 2 contacts in 3 days.
    async (a) => {
      await a.reset(WORKED);
      await a.look(".inputs .step-block", { max: 1.9 });
      await a.click(a.stepper("gap", "up"));
      await a.click(a.stepper("gap", "up"));
      await a.wait(200);
      await a.look(null, { dur: 0.9 });
      await a.generate();
      await a.hideCursor();
      await a.look(".results .notice", { max: 2.2 });
    },
    // 05 Errors: a reserved ID and an empty field are each named and outlined.
    async (a) => {
      await a.reset(WORKED);
      await a.look(".inputs .templates", { max: 1.9 });
      await a.type("#templates .template-row:nth-child(2) .template-id", "W");
      await a.type("#templates .template-row:nth-child(3) .template-text", "");
      await a.look(null, { dur: 0.9 });
      await a.generate();
      await a.hideCursor();
      await a.look(".results .notice-error", { max: 2.2 });
      await a.wait(1600);
      await a.look(".inputs .templates", { max: 1.9 });
    },
  ];

  // ---------- Playback ----------

  async function play(index) {
    if (!ready || !visible || playing === index) return;
    stop();
    playing = index;
    const run = token;
    const a = actions(run);
    try {
      for (;;) { // loop the step while it is showing
        await steps[index](a);
        await a.wait(2600);
      }
    } catch (error) {
      if (error !== STOP) console.error(error);
    }
  }

  function stop() {
    token += 1;
    playing = -1;
    tweens.forEach((t) => t.kill());
    screen.classList.remove("is-cutting");
    cursor.classList.remove("is-down");
  }

  return {
    show(index) {
      wanted = index;
      play(index);
    },
  };
})();
