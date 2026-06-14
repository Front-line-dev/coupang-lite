(() => {
  "use strict";

  const namespace = globalThis.__COUPANG_LITE__ ?? {};
  const { constants, utils } = namespace;
  if (!constants || !utils) return;

  const createProductSearchAdRule = () => {
    let observerController = null;
    let rootPollId = 0;
    let currentRoot = null;
    let started = false;

    const normalizeText = utils.normalizeText;

    const hasExactAdText = (element) =>
      element instanceof HTMLElement && normalizeText(element.textContent) === constants.SEARCH_AD_MARKER_TEXT;

    const isAdMarkerElement = (element) => {
      if (!hasExactAdText(element)) return false;

      const markerClass = String(element.className ?? "");
      const parentClass = String(element.parentElement?.className ?? "");
      return (
        markerClass.includes("ad") ||
        markerClass.includes("Ad") ||
        markerClass.includes("sponsored") ||
        markerClass.includes("Sponsored") ||
        markerClass.includes("fw-opacity-50") ||
        parentClass.includes("ad") ||
        parentClass.includes("Ad") ||
        parentClass.includes("justify-end")
      );
    };

    const isSearchAdProduct = (cardEl) => {
      if (!(cardEl instanceof HTMLElement)) return false;

      const selectorMarkers = cardEl.querySelectorAll(constants.SEARCH_AD_MARKER_SELECTOR);
      for (const marker of selectorMarkers) {
        if (isAdMarkerElement(marker)) return true;
      }

      return [...cardEl.querySelectorAll("span, em, i, b, strong, div")].some(isAdMarkerElement);
    };

    const ensureRelativePosition = (cardEl) => {
      if (globalThis.getComputedStyle(cardEl).position !== "static") return;
      cardEl.style.position = "relative";
      cardEl.setAttribute(constants.SEARCH_AD_MANAGED_POSITION_ATTR, "1");
    };

    const restoreManagedPosition = (cardEl) => {
      if (cardEl.getAttribute(constants.SEARCH_AD_MANAGED_POSITION_ATTR) !== "1") return;
      cardEl.style.removeProperty("position");
      cardEl.removeAttribute(constants.SEARCH_AD_MANAGED_POSITION_ATTR);
    };

    const createAdOverlay = () => {
      const overlay = document.createElement("div");
      const label = document.createElement("strong");

      overlay.className = constants.SEARCH_AD_OVERLAY_CLASS_NAME;
      overlay.setAttribute("aria-hidden", "true");

      Object.assign(overlay.style, {
        position: "absolute",
        inset: "0",
        zIndex: "10",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "inherit",
        background: "rgba(255, 255, 255, 0.58)",
        pointerEvents: "none"
      });

      label.textContent = constants.SEARCH_AD_OVERLAY_TEXT;
      Object.assign(label.style, {
        color: "rgba(17, 24, 39, 0.14)",
        fontSize: "56px",
        fontWeight: "800",
        lineHeight: "1",
        letterSpacing: "0"
      });

      overlay.append(label);
      return overlay;
    };

    const dimProductCard = (cardEl) => {
      if (!(cardEl instanceof HTMLElement)) return;
      if (cardEl.getAttribute(constants.SEARCH_AD_DIMMED_ATTR) === "1") {
        ensureRelativePosition(cardEl);
        if (!cardEl.querySelector(`.${constants.SEARCH_AD_OVERLAY_CLASS_NAME}`)) cardEl.append(createAdOverlay());
        return;
      }

      ensureRelativePosition(cardEl);
      cardEl.append(createAdOverlay());
      cardEl.setAttribute(constants.SEARCH_AD_DIMMED_ATTR, "1");
    };

    const restoreProductCard = (cardEl) => {
      if (!(cardEl instanceof HTMLElement)) return;
      if (cardEl.getAttribute(constants.SEARCH_AD_DIMMED_ATTR) !== "1") return;

      cardEl.querySelector(`.${constants.SEARCH_AD_OVERLAY_CLASS_NAME}`)?.remove();
      restoreManagedPosition(cardEl);
      cardEl.removeAttribute(constants.SEARCH_AD_DIMMED_ATTR);
    };

    const scan = (rootEl = document.querySelector(constants.SEARCH_RESULT_LIST_SELECTOR)) => {
      if (!rootEl) return;

      rootEl.querySelectorAll(constants.SEARCH_PRODUCT_CARD_SELECTOR).forEach((card) => {
        if (isSearchAdProduct(card)) {
          dimProductCard(card);
          return;
        }

        restoreProductCard(card);
      });
    };

    const attachToRoot = (rootEl) => {
      if (!rootEl) return;
      if (observerController && currentRoot === rootEl) return;

      observerController?.disconnect();
      currentRoot = rootEl;
      observerController = utils.observeReviewRoot(rootEl, () => scan(rootEl));
      scan(rootEl);
    };

    const syncRootAndScan = () => {
      if (!started) return;
      if (currentRoot && !document.contains(currentRoot)) currentRoot = null;

      const rootEl = document.querySelector(constants.SEARCH_RESULT_LIST_SELECTOR);
      if (!rootEl) return;

      attachToRoot(rootEl);
      scan(rootEl);
    };

    return {
      id: "product-search-ad-dimmer",
      match: (url) => url instanceof URL && url.hostname === "www.coupang.com" && url.pathname === "/np/search",
      start: () => {
        if (started) return;
        started = true;
        syncRootAndScan();
        rootPollId = globalThis.setInterval(syncRootAndScan, constants.ROOT_POLL_MS);
      },
      stop: () => {
        started = false;
        observerController?.disconnect();
        observerController = null;
        currentRoot = null;
        globalThis.clearInterval(rootPollId);
        rootPollId = 0;
      }
    };
  };

  namespace.rules = namespace.rules ?? {};
  namespace.rules.productSearchAdRule = createProductSearchAdRule();
  globalThis.__COUPANG_LITE__ = namespace;
})();
