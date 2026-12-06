(() => {
  const switchLink = document.querySelector("[data-language-switch]");
  if (!switchLink) return;

  const currentLanguage = document.documentElement.lang.split("-")[0];
  const currentUrl = new URL(window.location.href);
  const selectedLanguage = currentUrl.searchParams.get("lang");
  const preferenceKey = "homepage-language";
  let savedLanguage;

  try {
    if (selectedLanguage === currentLanguage) {
      window.localStorage.setItem(preferenceKey, selectedLanguage);
      currentUrl.searchParams.delete("lang");
      window.history.replaceState(window.history.state, "", currentUrl.href);
    }
    savedLanguage = window.localStorage.getItem(preferenceKey);
  } catch {
    // Explicit language links still work when storage is blocked.
  }

  const switchUrl = new URL(switchLink.href);
  if (currentLanguage === "zh" && selectedLanguage !== "zh") {
    const browserLocales = navigator.languages?.length ? navigator.languages : [navigator.language || ""];
    const browserLanguage = browserLocales
      .map((locale) => locale.split("-")[0].toLowerCase())
      .find((language) => language === "zh" || language === "en") || "zh";
    const preferredLanguage = savedLanguage === "zh" || savedLanguage === "en"
      ? savedLanguage
      : browserLanguage;

    if (preferredLanguage === "en") {
      switchUrl.search = currentUrl.search;
      switchUrl.hash = currentUrl.hash;
      window.location.replace(switchUrl.href);
      return;
    }
  }

  const keepSection = () => {
    switchUrl.hash = window.location.hash;
    switchLink.href = switchUrl.href;
  };
  keepSection();
  window.addEventListener("hashchange", keepSection);

  // The theme's smooth scrolling prevents native section links from updating the URL.
  if (window.jQuery) {
    window.jQuery(() => {
      window.jQuery("#site-nav a").off("click.smoothscroll");
    });
  }
})();
