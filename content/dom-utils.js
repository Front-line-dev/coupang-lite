(() => {
  "use strict";

  const namespace = globalThis.__COUPANG_LITE__ ?? {};
  const constants = namespace.constants;
  if (!constants) return;

  const normalizeText = (text) => String(text ?? "").replace(/\s+/g, " ").trim();

  const extractArticleText = (articleEl) => {
    if (!(articleEl instanceof HTMLElement)) return "";

    const clone = articleEl.cloneNode(true);
    clone.querySelectorAll("script, style, noscript, template").forEach((node) => node.remove());
    return normalizeText(clone.textContent);
  };

  const isExperienceReview = (articleEl) => {
    if (!(articleEl instanceof HTMLElement)) return false;
    if (!articleEl.matches(constants.REVIEW_ITEM_SELECTOR)) return false;

    const articleText = extractArticleText(articleEl);
    return constants.EXPERIENCE_REVIEW_PATTERNS.some((pattern) => articleText.includes(normalizeText(pattern)));
  };

  const ensureRelativePosition = (articleEl) => {
    if (globalThis.getComputedStyle(articleEl).position !== "static") return;
    articleEl.style.position = "relative";
    articleEl.setAttribute(constants.MANAGED_POSITION_ATTR, "1");
  };

  const restoreManagedPosition = (articleEl) => {
    if (articleEl.getAttribute(constants.MANAGED_POSITION_ATTR) !== "1") return;
    articleEl.style.removeProperty("position");
    articleEl.removeAttribute(constants.MANAGED_POSITION_ATTR);
  };

  const removeOverlay = (articleEl) => {
    articleEl.querySelector(`.${constants.OVERLAY_CLASS_NAME}`)?.remove();
    articleEl.removeAttribute(constants.OVERLAY_APPLIED_ATTR);
    restoreManagedPosition(articleEl);
  };

  const createOverlayElement = (articleEl) => {
    const overlay = document.createElement("button");
    const main = document.createElement("strong");
    const sub = document.createElement("span");

    overlay.type = "button";
    overlay.className = constants.OVERLAY_CLASS_NAME;
    overlay.setAttribute("aria-label", constants.OVERLAY_MAIN_TEXT);

    Object.assign(overlay.style, {
      position: "absolute",
      inset: "0",
      zIndex: "999",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      gap: "8px",
      width: "100%",
      border: "0",
      padding: "12px",
      margin: "0",
      background: "rgba(255, 255, 255, 0.95)",
      color: "#111827",
      cursor: "pointer",
      textAlign: "center"
    });

    main.textContent = constants.OVERLAY_MAIN_TEXT;
    Object.assign(main.style, { fontSize: "16px", fontWeight: "700" });

    sub.textContent = constants.OVERLAY_SUB_TEXT;
    Object.assign(sub.style, { fontSize: "13px", fontWeight: "400", opacity: "0.86" });

    overlay.append(main, sub);
    overlay.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      articleEl.setAttribute(constants.UNLOCKED_ATTR, "1");
      removeOverlay(articleEl);
    });

    return overlay;
  };

  const applyOverlay = (articleEl) => {
    if (!(articleEl instanceof HTMLElement)) return false;
    if (articleEl.getAttribute(constants.UNLOCKED_ATTR) === "1") return false;
    if (articleEl.getAttribute(constants.OVERLAY_APPLIED_ATTR) === "1") return false;

    ensureRelativePosition(articleEl);
    articleEl.append(createOverlayElement(articleEl));
    articleEl.setAttribute(constants.OVERLAY_APPLIED_ATTR, "1");
    return true;
  };

  const observeReviewRoot = (rootEl, onChange) => {
    let debounceId = 0;

    const requestScan = () => {
      globalThis.clearTimeout(debounceId);
      debounceId = globalThis.setTimeout(onChange, constants.SCAN_DEBOUNCE_MS);
    };

    const observer = new MutationObserver(requestScan);
    observer.observe(rootEl, { childList: true, subtree: true });

    return {
      disconnect: () => {
        observer.disconnect();
        globalThis.clearTimeout(debounceId);
      }
    };
  };

  namespace.utils = { normalizeText, isExperienceReview, applyOverlay, observeReviewRoot };
  globalThis.__COUPANG_LITE__ = namespace;
})();
