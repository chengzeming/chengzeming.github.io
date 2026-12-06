(() => {
  const nav = document.getElementById("site-nav");
  if (!nav) return;

  const masthead = nav.closest(".masthead");
  const menu = nav.querySelector(".hidden-links");
  const button = nav.querySelector("button");
  const menuLabel = button.getAttribute("aria-label");
  // The overflow menu moves the same link elements between its two lists.
  const sections = Array.from(nav.querySelectorAll('a[href^="#"]'), (link) => ({
    link,
    target: document.getElementById(link.hash.slice(1))
  })).filter((section) => section.target);
  if (!sections.length) return;

  let current;
  let requested;
  let frame;

  function fitMenu() {
    if (typeof window.updateNav !== "function") return;
    // The theme restores only one hidden link per call when more space becomes available.
    let hiddenCount;
    do {
      hiddenCount = menu.childElementCount;
      window.updateNav();
    } while (menu.childElementCount < hiddenCount);
  }

  function update() {
    frame = null;
    const anchorMargin = parseFloat(getComputedStyle(sections[0].target).scrollMarginTop) || 0;
    const readingLine = Math.max(masthead.getBoundingClientRect().bottom + 8, anchorMargin + 2);
    const atBottom = window.scrollY > 0 &&
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let next;

    if (atBottom) {
      // A short final section may share its maximum scroll position with earlier links.
      const requestedTop = requested?.target.getBoundingClientRect().top;
      next = requestedTop >= -2 && requestedTop < window.innerHeight
        ? requested : sections[sections.length - 1];
    } else {
      requested = undefined;
      for (const section of sections) {
        if (section.target.getBoundingClientRect().top > readingLine) break;
        next = section;
      }
    }

    if (next !== current) {
      current?.link.removeAttribute("aria-current");
      next?.link.setAttribute("aria-current", "location");
      current = next;
      // Refit the menu if a bold label changes the width of its row.
      fitMenu();
    }
    const overflowTitle = current && menu.contains(current.link) ? current.link.textContent.trim() : "";
    if (button.dataset.sectionLabel !== overflowTitle) {
      button.dataset.sectionLabel = overflowTitle;
      button.setAttribute("aria-label", overflowTitle ? menuLabel + " · " + overflowTitle : menuLabel);
      fitMenu();
      schedule();
    }
    button.setAttribute("aria-expanded", String(!menu.classList.contains("hidden")));
  }

  function schedule() {
    if (frame == null) frame = window.requestAnimationFrame(update);
  }

  function onLayoutChange() {
    document.documentElement.style.setProperty("--section-scroll-offset", (masthead.offsetHeight + 4) + "px");
    fitMenu();
    schedule();
  }

  function followHash() {
    requested = sections.find((section) => section.link.hash === window.location.hash);
    schedule();
  }

  nav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    requested = sections.find((section) => section.link === link);
    if (menu.contains(link) && !menu.classList.contains("hidden")) button.click();
    schedule();
  });
  button.addEventListener("click", schedule);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", onLayoutChange);
  window.addEventListener("hashchange", followHash);
  window.addEventListener("pageshow", followHash);
  document.fonts?.ready.then(onLayoutChange);
  onLayoutChange();
  followHash();
})();
