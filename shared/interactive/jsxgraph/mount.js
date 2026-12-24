// One entry point for all our boards. Each image remains the print/JS-free view.
(() => {
  let serial = 0;
  const query = new URLSearchParams(location.search);
  const printing = query.has("print-pdf") || query.get("view") === "print";

  function mountAll(kind, build) {
    if (printing || !window.JXG) return;
    const hosts = new Map();

    function check(image) {
      const slide = image.closest(".reveal .slides section");
      if (slide && !slide.classList.contains("present")) return;
      if (!image.parentElement.clientWidth) return;
      if (hosts.has(image)) return;
      const host = document.createElement("div");
      host.className = "hasc-live";
      host.setAttribute("data-prevent-swipe", "");
      image.before(host);
      try {
        let id;
        do { id = "hasc-board-" + ++serial; } while (document.getElementById(id));
        const board = build(host, image.dataset, id);
        // Keep Reveal shortcuts available outside the controls.
        host.addEventListener("keydown", event => {
          if (event.target.closest("input,button,select") && event.key !== "Escape")
            event.stopPropagation();
        });
        host.addEventListener("touchstart", e => e.stopPropagation(), {passive: true});
        host.addEventListener("touchmove", e => e.stopPropagation(), {passive: true});
        host.classList.add("is-ready");
        hosts.set(image, board);
      } catch (error) {
        host.remove();
        console.error("Could not display the " + kind + " board.", error);
      }
    }

    function start() {
      const images = document.querySelectorAll('img[data-hasc-board="' + kind + '"]');
      const refresh = () => {
        images.forEach(check);
        // Let Reveal re-center after replacing the snapshot on the active slide.
        if (window.Reveal?.isReady?.()) Reveal.layout();
      };
      if (window.Reveal?.on) {
        Reveal.on("ready", refresh);
        Reveal.on("slidechanged", () => requestAnimationFrame(refresh));
      }
      // Also handles elements inside collapsed callouts and tabs.
      const observer = new ResizeObserver(items => {
        for (const item of items) {
          if (item.contentRect.width > 0) check(item.target);
          if (hosts.has(item.target)) observer.unobserve(item.target);
        }
      });
      images.forEach(image => observer.observe(image));
      refresh();
    }
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", start, {once: true});
    else start();
  }
  window.HASCGeometry = {mountAll};
})();
