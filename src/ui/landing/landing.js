"use strict";

// ReachFlow landing page.
// Content works without JavaScript; this file adds the tour tabs and,
// when GSAP is present and the viewer allows motion, the scroll choreography.

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const hasGsap = Boolean(window.gsap && window.ScrollTrigger);

// ---------- Tour tabs (WAI-ARIA tabs pattern) ----------

const tabs = $$(".tour-tab");
const panel = $("#tour-panel");
const bar = $("#tour-progress-bar");
const shots = $$(".tour-screen img");
let currentTab = 0;
let tourScroll = null; // set while the tour is pinned to scroll (desktop with motion)
let tourProgressAt = null; // maps a step to its scroll progress while pinned
let lenis = null;

function selectTab(index, focus = false) {
  currentTab = index;
  tabs.forEach((t, i) => {
    t.setAttribute("aria-selected", String(i === index));
    t.tabIndex = i === index ? 0 : -1;
  });
  shots.forEach((img) => img.classList.toggle("is-active", img.dataset.shot === tabs[index].dataset.shot));
  panel.setAttribute("aria-labelledby", tabs[index].id);
  bar.style.transform = `scaleY(${(index + 1) / tabs.length})`;
  window.tourDemo?.show(index);
  if (focus) tabs[index].focus();
}

function goToTab(index, focus = false) {
  if (tourScroll) {
    // While pinned, a tab is a position in the scroll; move there and let the scroll select it.
    const target = tourScroll.start + tourProgressAt(index) * (tourScroll.end - tourScroll.start);
    if (lenis) lenis.scrollTo(target, { duration: 0.9 });
    else window.scrollTo({ top: target });
  }
  selectTab(index, focus);
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => goToTab(index));
  tab.addEventListener("keydown", (event) => {
    const moves = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index };
    if (!(event.key in moves)) return;
    event.preventDefault();
    goToTab((index + moves[event.key] + tabs.length) % tabs.length, true);
  });
});
selectTab(0);

// ---------- Corner shortcuts ----------
// When the main nav scrolls out of view, the logo (top left) and "Open planner" (top right)
// stay pinned to the corners. Works with or without GSAP and with reduced motion.

const cornerBar = $(".corner-bar");
if (cornerBar && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    cornerBar.classList.toggle("is-shown", !entry.isIntersecting);
  }).observe($(".nav-wrap"));
}

// ---------- Magnetic button ----------
// "Try it with your own numbers" leans toward a nearby cursor and lights up under it.
// Mouse-like pointers only, and only when the viewer allows motion.

const magnet = $(".btn-magnet");
if (magnet && matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
  const REACH = 90; // how far outside the button the pull starts, in px
  const PULL = 0.3;
  let frame = 0;
  let last = null;
  const update = () => {
    frame = 0;
    const r = magnet.getBoundingClientRect();
    // Measure from the button's resting place, so the pull doesn't chase itself.
    const mx = parseFloat(magnet.style.getPropertyValue("--mx")) || 0;
    const my = parseFloat(magnet.style.getPropertyValue("--my")) || 0;
    const cx = r.left - mx + r.width / 2;
    const cy = r.top - my + r.height / 2;
    const dx = last.clientX - cx;
    const dy = last.clientY - cy;
    const near = Math.abs(dx) < r.width / 2 + REACH && Math.abs(dy) < r.height / 2 + REACH;
    magnet.classList.toggle("is-near", near);
    const clamp = (v, max) => Math.max(-max, Math.min(max, v));
    magnet.style.setProperty("--mx", near ? `${clamp(dx * PULL, 16).toFixed(1)}px` : "0px");
    magnet.style.setProperty("--my", near ? `${clamp(dy * PULL, 10).toFixed(1)}px` : "0px");
    magnet.style.setProperty("--px", `${last.clientX - r.left}px`);
    magnet.style.setProperty("--py", `${last.clientY - r.top}px`);
  };
  window.addEventListener("pointermove", (event) => {
    last = event;
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true });
  document.addEventListener("pointerleave", () => {
    magnet.classList.remove("is-near");
    magnet.style.setProperty("--mx", "0px");
    magnet.style.setProperty("--my", "0px");
  });
}

// ---------- Motion: GSAP + ScrollTrigger + Lenis ----------

if (hasGsap) {
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add({ motion: "(prefers-reduced-motion: no-preference)", desktop: "(min-width: 900px)" }, (context) => {
    const { motion, desktop } = context.conditions;
    if (!motion) return; // reduced motion: static page, native scrolling

    // Desktop: "How it works" becomes a pinned scroll deck. Set the layout first, so every
    // trigger below measures the final page.
    const how = $(".how");
    if (desktop) {
      how.classList.add("is-deck");
      context.add(() => () => {
        how.classList.remove("is-deck");
        $$(".wheel li").forEach((el) => el.removeAttribute("style"));
      });
    }

    // Links into the pinned sections go to a point in their scroll, not to the element: a
    // pinned section's box is shifted while it is pinned or after it, so its position is wrong.
    const pinnedAnchors = {};

    // Smooth scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync.
    if (window.Lenis) {
      lenis = new Lenis({ duration: 1.15, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      const onAnchor = (event) => {
        const href = event.currentTarget.getAttribute("href");
        const target = document.querySelector(href);
        if (!target) return;
        event.preventDefault();
        const pinned = pinnedAnchors[href]?.();
        if (pinned != null) lenis.scrollTo(pinned);
        else lenis.scrollTo(target, { offset: -10 });
      };
      const anchors = $$('a[href^="#"]');
      anchors.forEach((a) => a.addEventListener("click", onAnchor));
      context.add(() => () => {
        anchors.forEach((a) => a.removeEventListener("click", onAnchor));
        gsap.ticker.remove(raf);
        lenis.destroy();
        lenis = null;
      });
    }

    // 1. Hero intro
    const intro = gsap.timeline({ defaults: { ease: "expo.out", duration: 1.2 } });
    // Background equations surface out of a soft blur, slowly and one after another.
    // gsap.from ends at the CSS opacity, so they keep their faint look.
    intro.from(".math-equation", { autoAlpha: 0, filter: "blur(16px)", duration: 2.6, ease: "power2.out", stagger: 0.35 }, 0.4);
    intro
      .from(".glass-nav", { y: -40, autoAlpha: 0, duration: 1 }, 0)
      .from("h1 .line-in", { yPercent: 115, stagger: 0.12, duration: 1.4 }, 0.2)
      .from(".hero-sub, .hero .cta-row", { y: 20, autoAlpha: 0, stagger: 0.1 }, 0.6)
      .from(".product-glass", { y: 160, autoAlpha: 0, duration: 1.6 }, 0.75)
      .from(".rings", { scale: 0.8, autoAlpha: 0, duration: 2.2, ease: "expo.out" }, 0.6)
      .from(".app .stat", { y: 16, autoAlpha: 0, stagger: 0.08, duration: 0.8 }, 1.2)
      .from(".sched-row", { x: -14, autoAlpha: 0, stagger: 0.07, duration: 0.7 }, 1.45);

    // 2. Hero scroll parallax (yPercent, so it never fights the intro's y)
    const sky = { trigger: ".sky", start: "top top", end: "bottom top", scrub: true };
    gsap.to(".math-floaters", { autoAlpha: 0, yPercent: -12, ease: "none", scrollTrigger: sky });
    gsap.to(".hero", { yPercent: -18, autoAlpha: 0, filter: "blur(12px)", ease: "none", scrollTrigger: { trigger: ".sky", start: "top top", end: "35% top", scrub: true } });
    // The progress ring counts up from a quarter to a full circle as the window passes.
    gsap.to(".ring-progress .arc", { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: ".product", start: "top 70%", end: "bottom 30%", scrub: true } });
    gsap.fromTo(".product-glass",
      { rotationX: 16, scale: 0.9, transformPerspective: 1400, transformOrigin: "50% 100%" },
      { rotationX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: ".product", start: "top bottom", end: "top 25%", scrub: true } });

    // 3. Generic reveals, iOS-style: an element rises out of a soft blur as it scrolls in,
    //    and drifts back into blur as it scrolls out, at the top or the bottom, both ways.
    //    The filter is cleared once sharp, since a leftover blur(0) switches off the
    //    backdrop blur of glass elements.
    const blurIn = (targets, trigger, { y = 28, x = 0, stagger = 0, start = "top 88%", end = "bottom 12%" } = {}) => {
      const els = gsap.utils.toArray(targets);
      const box = gsap.utils.toArray(trigger)[0];
      // Opacity, not autoAlpha: visibility: hidden would take links and tabs out of the Tab order
      // until they are scrolled to. Focusing one scrolls it into view, which reveals it.
      const hidden = (dir) => ({ x: x * dir, y: y * dir, opacity: 0, filter: "blur(14px)" });
      gsap.set(els, hidden(1));
      const show = () => gsap.to(els, {
        x: 0, y: 0, opacity: 1, filter: "blur(0px)", duration: 1.2, ease: "power3.out", stagger, overwrite: true,
        onComplete: () => gsap.set(els, { clearProps: "filter" }),
      });
      // dir -1: leaving over the top, so it drifts up; dir 1: leaving at the bottom, so it sinks.
      const hide = (dir) => {
        gsap.set(els, { filter: (i, el) => el.style.filter || "blur(0px)" });
        gsap.to(els, { ...hidden(dir), duration: 0.8, ease: "power2.in", stagger: { each: stagger, from: dir > 0 ? "end" : "start" }, overwrite: true });
      };
      // Inside a pinned section the element stands still while the section is pinned, so its
      // fade-out comes that much scroll later. pinnedContainer keeps the positions right when
      // ScrollTrigger re-measures mid-page (a resize, a tab shown again).
      const section = box.closest(".tour-section, .how");
      const pinned = section && ScrollTrigger.getAll().find((t) => t.pin === section);
      ScrollTrigger.create({
        trigger: box, start,
        end: pinned ? () => `${end}-=${pinned.end - pinned.start}` : end,
        pinnedContainer: pinned ? section : undefined,
        refreshPriority: -1, // measure after the pinned sections have added their scroll length
        onEnter: show, onEnterBack: show,
        onLeave: () => hide(-1), onLeaveBack: () => hide(1),
      });
    };
    // (The reveals themselves are created at the end, after the pinned sections exist.)

    // 4. Tour: the laptop opens and turns as you scroll.
    const laptop = $(".laptop");

    if (desktop) {
      // Desktop: the section pins. The first beat opens the lid; each later beat turns the
      // laptop to a new angle while the screen switches to the next step.
      const poses = [
        { "--ry": -14, "--rx": -14 },
        { "--ry": 12, "--rx": -10 },
        { "--ry": -10, "--rx": -18 },
        { "--ry": 14, "--rx": -8 },
        { "--ry": -4, "--rx": -12 },
      ];
      gsap.set(laptop, { "--lid": -88, "--ry": -32, "--rx": -30, "--lift": 10 });
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut", duration: 1 },
        scrollTrigger: {
          trigger: ".tour-section",
          start: "top top",
          end: () => `+=${window.innerHeight * 4}`,
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          onUpdate: (self) => {
            // Beat 0 opens the lid; the screen changes halfway between two poses.
            const t = self.progress * tl.duration();
            const index = Math.max(0, Math.min(tabs.length - 1, Math.floor(t - 0.5)));
            if (index !== currentTab) selectTab(index);
          },
        },
      });
      tl.to(laptop, { ...poses[0], "--lid": 10, "--lift": 0, ease: "power3.out" });
      poses.slice(1).forEach((pose) => tl.to(laptop, pose));
      tl.to({}, { duration: 0.5 }); // hold on the last screen before unpinning
      tourScroll = tl.scrollTrigger;
      tourProgressAt = (index) => (1 + index) / tl.duration();
      // Start at the first step with the lid open, not at the very top of the pin.
      pinnedAnchors["#tour"] = () => tourScroll.start + tourProgressAt(0) * (tourScroll.end - tourScroll.start);
      context.add(() => () => { tourScroll = null; tourProgressAt = null; });
    } else {
      // Smaller screens: no pinning; the lid opens and the laptop settles as it scrolls into view.
      gsap.fromTo(laptop,
        { "--lid": -80, "--ry": -18, "--rx": -26 },
        { "--lid": 10, "--ry": 0, "--rx": -14, ease: "none", scrollTrigger: { trigger: ".tour-stage", start: "top 95%", end: "center 60%", scrub: true } });
    }

    // 5. How it works
    //    Recursion tree draws itself: root, branches, middle nodes, leaf branches, leaves, sum
    const edges = $$(".tree-edges path");
    edges.forEach((path) => {
      const length = path.getTotalLength();
      gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
    });
    const nodes = $$(".tree-node");
    gsap.timeline({ scrollTrigger: { trigger: ".tree", start: "top 75%" }, defaults: { ease: "back.out(1.8)", duration: 0.6 } })
      .from(nodes[0], { scale: 0.5, autoAlpha: 0, transformOrigin: "50% 50%" })
      .to(edges.slice(0, 2), { strokeDashoffset: 0, duration: 0.6, ease: "power2.out" }, "-=0.2")
      .from(".tree-edge-label", { autoAlpha: 0, y: 8, duration: 0.4, ease: "power2.out" }, "<0.2")
      .from(nodes.slice(1), { scale: 0.5, autoAlpha: 0, transformOrigin: "50% 50%", stagger: 0.12 }, "-=0.2")
      .to(edges.slice(2), { strokeDashoffset: 0, duration: 0.6, ease: "power2.out", stagger: 0.08 }, "-=0.1")
      .from(".tree-leaf", { scale: 0.4, autoAlpha: 0, transformOrigin: "50% 50%", stagger: 0.1 }, "-=0.25")
      .from(".tree-sum", { y: 14, autoAlpha: 0, duration: 0.5, ease: "power3.out" });

    if (desktop) {
      // The section pins. Scrolling turns the wheel of step names (left) one notch per step,
      // and deals the matching card onto the deck (right); each card's own detail animates in
      // as it lands. Everything is scrubbed, so scrolling back plays it in reverse.
      const wheelItems = $$(".wheel li");
      const cards = $$(".deck-card");
      const wheel = { p: 0 };
      const renderWheel = () => wheelItems.forEach((el, i) => {
        const d = i - wheel.p;
        const a = Math.abs(d);
        el.style.transform = `rotate(${(d * 13).toFixed(2)}deg) translateX(var(--wr))`;
        el.style.opacity = String(Math.max(0, 1 - a * 0.42));
        el.style.filter = a < 0.05 ? "none" : `blur(${Math.min(a * 2.4, 7).toFixed(2)}px)`;
      });
      renderWheel();
      gsap.set(cards.slice(1), { autoAlpha: 0 });

      const deck = gsap.timeline({
        defaults: { duration: 1, ease: "power2.inOut" },
        scrollTrigger: { trigger: ".how", start: "top top", end: () => `+=${window.innerHeight * 3}`, pin: true, scrub: 0.8, anticipatePin: 1 },
      });
      deck.to({}, { duration: 0.3 }); // a beat on the first card
      const landsAt = [0]; // timeline time at which each card has fully landed
      cards.slice(1).forEach((card, k) => {
        const at = deck.duration();
        landsAt.push(at + 1);
        deck
          .to(wheel, { p: k + 1, onUpdate: renderWheel }, at)
          // the old card leaves in the first half, the new one lands in the second, so their glass never overlaps
          .to(cards[k], { yPercent: -10, rotation: -6, scale: 0.94, autoAlpha: 0, duration: 0.5, ease: "power2.in" }, at)
          .fromTo(card, { yPercent: 14, rotation: 5, scale: 0.96, autoAlpha: 0 }, { yPercent: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.6, ease: "power2.out" }, at + 0.4);
        if (card.classList.contains("bento-factors")) {
          deck
            .from(".factor-row > *", { y: 24, scale: 0.85, autoAlpha: 0, stagger: 0.08, duration: 0.4, ease: "back.out(1.7)" }, at + 0.55)
            .from(".factor-formula", { y: 12, autoAlpha: 0, duration: 0.3 }, at + 0.9);
        }
        if (card.classList.contains("bento-list")) deck.from(".cadence-list li", { x: -16, autoAlpha: 0, stagger: 0.07, duration: 0.35 }, at + 0.55);
        if (card.classList.contains("bento-safe")) {
          deck
            .from(".tray", { y: 40, rotation: -6, autoAlpha: 0, duration: 0.5, ease: "back.out(1.6)" }, at + 0.5)
            .from(".safe-facts li", { y: 16, autoAlpha: 0, stagger: 0.08, duration: 0.35 }, at + 0.75);
        }
      });
      deck.to({}, { duration: 0.4 }); // hold on the last card before unpinning
      const deckAt = (index) => {
        const st = deck.scrollTrigger;
        return st.start + (landsAt[index] / deck.duration()) * (st.end - st.start);
      };
      pinnedAnchors["#how"] = () => deckAt(0);
      pinnedAnchors["#scope"] = () => deckAt(cards.findIndex((card) => card.id === "scope"));
    } else {
      // Smaller screens: the cards are a plain column and animate as they arrive.
      $$(".bento-card").forEach((card) => blurIn(card, card, { y: 60 }));
      gsap.timeline({ scrollTrigger: { trigger: ".factors", start: "top 80%" } })
        .from(".factor-row > *", { y: 30, scale: 0.85, autoAlpha: 0, stagger: 0.1, duration: 0.6, ease: "back.out(1.7)" })
        .from(".factor-formula", { y: 16, autoAlpha: 0, duration: 0.6, ease: "power3.out" }, "-=0.1");
      gsap.from(".cadence-list li", { x: -16, autoAlpha: 0, stagger: 0.07, duration: 0.6, ease: "expo.out", scrollTrigger: { trigger: ".cadence-list", start: "top 85%" } });
      gsap.from(".tray", { y: 50, rotation: -6, autoAlpha: 0, duration: 1.1, ease: "back.out(1.6)", scrollTrigger: { trigger: ".tray", start: "top 85%" } });
    }

    // 6. Blur reveals across the page. Created last, so the pinned sections are already in
    //    place and the headings inside them stay sharp for as long as their section is pinned.
    $$("[data-reveal]").forEach((el) => blurIn(el, el));
    $$("[data-reveal-stagger]").forEach((el) => blurIn(el.children, el, { stagger: 0.12 }));
    blurIn(".tour-steps .tour-tab", ".tour-steps", { y: 0, x: -24, stagger: 0.08 });
    blurIn("footer .wrap", "footer", { y: 16, start: "top 98%" });
  });

  // Fonts and images change layout; recompute trigger positions once they are in.
  window.addEventListener("load", () => ScrollTrigger.refresh());
}

// The intro has set its starting states by now, so the hero can be shown without a flash
// of its finished layout (see the inline script in the page head).
document.documentElement.classList.remove("intro-pending");
