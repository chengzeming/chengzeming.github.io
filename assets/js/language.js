(() => {
  const switchLink = document.querySelector("[data-language-switch]");
  if (!switchLink) return;

  const pageBuild = Number(document.querySelector('meta[name="homepage-build"]')?.content) || 0;
  const newestBuildKey = "homepage-build";
  const preferenceKey = "homepage-language";
  const currentLanguage = document.documentElement.lang.split("-")[0];
  const currentUrl = new URL(window.location.href);
  const selectedLanguage = currentUrl.searchParams.get("lang");
  const hasExplicitLanguage = selectedLanguage === "zh" || selectedLanguage === "en";
  const switchUrl = new URL(switchLink.href);
  const isHistoryVisit = currentUrl.searchParams.has("restore") ||
    window.performance?.getEntriesByType?.("navigation")[0]?.type === "back_forward";

  const requestFreshPage = (url) => {
    url.searchParams.set("v", `${pageBuild}.${Date.now().toString(36)}`);
  };

  const forwardToOtherLanguage = () => {
    const target = new URL(switchUrl.href);
    target.search = currentUrl.search;
    if (!hasExplicitLanguage) target.searchParams.delete("lang");
    target.hash = currentUrl.hash;
    requestFreshPage(target);
    window.location.replace(target.href);
  };

  if (hasExplicitLanguage && selectedLanguage !== currentLanguage) {
    forwardToOtherLanguage();
    return;
  }

  const refreshOlderPage = () => {
    if (!pageBuild) return false;
    try {
      const newestBuild = Number(window.localStorage.getItem(newestBuildKey)) || 0;
      if (pageBuild >= newestBuild) {
        if (pageBuild > newestBuild) window.localStorage.setItem(newestBuildKey, String(pageBuild));
        return false;
      }
    } catch {
      return false;
    }

    const url = new URL(window.location.href);
    if (url.searchParams.has("restore")) return false;
    url.searchParams.set("restore", "1");
    requestFreshPage(url);
    window.location.replace(url.href);
    return true;
  };

  if (refreshOlderPage()) return;
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) refreshOlderPage();
  });

  let savedLanguage;
  let savedSelection = false;

  try {
    if (selectedLanguage === currentLanguage) {
      window.localStorage.setItem(preferenceKey, selectedLanguage);
      savedSelection = true;
    }
    savedLanguage = window.localStorage.getItem(preferenceKey);
  } catch {
    // Explicit language links still work when storage is blocked.
  }

  if (!isHistoryVisit && currentLanguage === "zh" && !hasExplicitLanguage) {
    const browserLocales = navigator.languages?.length ? navigator.languages : [navigator.language || ""];
    const browserLanguage = browserLocales
      .map((locale) => locale.split("-")[0].toLowerCase())
      .find((language) => language === "zh" || language === "en") || "zh";
    const preferredLanguage = savedLanguage === "zh" || savedLanguage === "en"
      ? savedLanguage
      : browserLanguage;

    if (preferredLanguage === "en") {
      forwardToOtherLanguage();
      return;
    }
  }

  if (savedSelection || currentUrl.searchParams.has("v") || currentUrl.searchParams.has("restore")) {
    if (savedSelection) currentUrl.searchParams.delete("lang");
    currentUrl.searchParams.delete("v");
    currentUrl.searchParams.delete("restore");
    window.history.replaceState(window.history.state, "", currentUrl.href);
  }

  const setSwitchSection = (section = window.location.hash) => {
    switchUrl.hash = section;
    switchLink.href = switchUrl.href;
  };
  setSwitchSection();
  window.addEventListener("hashchange", () => setSwitchSection());

  // A tab can stay open across a deployment, so build-stamped links also need a fresh URL at activation.
  const refreshSwitch = () => {
    requestFreshPage(switchUrl);
    const readingSection = document.querySelector('#site-nav a[aria-current="location"]');
    setSwitchSection(readingSection?.hash || window.location.hash);
  };
  switchLink.addEventListener("click", refreshSwitch);
  switchLink.addEventListener("auxclick", refreshSwitch);
  switchLink.addEventListener("contextmenu", refreshSwitch);

  // The theme's smooth scrolling prevents native section links from updating the URL.
  if (window.jQuery) {
    window.jQuery(() => {
      window.jQuery("#site-nav a").off("click.smoothscroll");
    });
  }
})();
