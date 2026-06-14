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
    const isSearchPage = (url) => url instanceof URL && url.hostname === "www.coupang.com" && url.pathname === "/np/search";
    const isProductDetailPage = (url) =>
      url instanceof URL && url.hostname === "www.coupang.com" && /^\/vp\/products\/[^/]+/.test(url.pathname);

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

    const getOwnAdOverlay = (targetEl) =>
      [...targetEl.children].find((child) => child.classList?.contains(constants.SEARCH_AD_OVERLAY_CLASS_NAME)) ?? null;

    const dimAdElement = (targetEl, dimmedAttr) => {
      if (!(targetEl instanceof HTMLElement)) return;
      if (targetEl.getAttribute(dimmedAttr) === "1") {
        ensureRelativePosition(targetEl);
        if (!getOwnAdOverlay(targetEl)) targetEl.append(createAdOverlay());
        return;
      }

      ensureRelativePosition(targetEl);
      targetEl.append(createAdOverlay());
      targetEl.setAttribute(dimmedAttr, "1");
    };

    const restoreAdElement = (targetEl, dimmedAttr) => {
      if (!(targetEl instanceof HTMLElement)) return;
      if (targetEl.getAttribute(dimmedAttr) !== "1") return;

      getOwnAdOverlay(targetEl)?.remove();
      restoreManagedPosition(targetEl);
      targetEl.removeAttribute(dimmedAttr);
    };

    const scanSearchAdProducts = (rootEl = document.querySelector(constants.SEARCH_RESULT_LIST_SELECTOR)) => {
      if (!rootEl) return;

      rootEl.querySelectorAll(constants.SEARCH_PRODUCT_CARD_SELECTOR).forEach((card) => {
        if (isSearchAdProduct(card)) {
          dimAdElement(card, constants.SEARCH_AD_DIMMED_ATTR);
          return;
        }

        restoreAdElement(card, constants.SEARCH_AD_DIMMED_ATTR);
      });
    };

    const matchesTargetRecommendationTitle = (element) => {
      if (!(element instanceof HTMLElement)) return false;

      const text = normalizeText(element.textContent);
      if (!text || text.length > 90) return false;

      const compactText = text.replace(/\s+/g, "");
      return constants.DETAIL_RECOMMENDATION_AD_SECTION_TITLES.some((title) => {
        const normalizedTitle = normalizeText(title);
        const compactTitle = normalizedTitle.replace(/\s+/g, "");
        return (
          text === normalizedTitle ||
          compactText === compactTitle ||
          (text.includes(normalizedTitle) && text.length <= normalizedTitle.length + 24) ||
          (compactText.includes(compactTitle) && compactText.length <= compactTitle.length + 24)
        );
      });
    };

    const hasProductLink = (element) =>
      element instanceof HTMLElement && Boolean(element.querySelector(constants.DETAIL_RECOMMENDATION_PRODUCT_LINK_SELECTOR));

    const isAfterTitle = (titleEl, candidateEl) =>
      Boolean(titleEl.compareDocumentPosition(candidateEl) & Node.DOCUMENT_POSITION_FOLLOWING);

    const findRecommendationListTarget = (sectionEl, titleEl) => {
      const listCandidates = [...sectionEl.querySelectorAll(constants.DETAIL_RECOMMENDATION_LIST_SELECTOR)].filter(
        (candidate) =>
          candidate instanceof HTMLElement &&
          !candidate.contains(titleEl) &&
          hasProductLink(candidate) &&
          isAfterTitle(titleEl, candidate)
      );

      return listCandidates[0] ?? null;
    };

    const findClosestRecommendationContainer = (titleEl) => {
      let candidate = titleEl.parentElement;

      while (candidate instanceof HTMLElement && candidate !== document.body) {
        if (candidate.matches(constants.DETAIL_RECOMMENDATION_CONTAINER_SELECTOR)) return candidate;
        candidate = candidate.parentElement;
      }

      return null;
    };

    const findRecommendationAdTarget = (titleEl) => {
      const recommendationContainer = findClosestRecommendationContainer(titleEl);
      if (recommendationContainer) {
        return findRecommendationListTarget(recommendationContainer, titleEl) ?? recommendationContainer;
      }

      let candidate = titleEl.parentElement;

      while (candidate instanceof HTMLElement && candidate !== document.body) {
        if (hasProductLink(candidate)) {
          return findRecommendationListTarget(candidate, titleEl) ?? candidate;
        }
        candidate = candidate.parentElement;
      }

      return null;
    };

    const findRecommendationAdTargets = (rootEl = document.body) => {
      if (!rootEl) return [];

      const targets = new Set();
      rootEl.querySelectorAll(constants.DETAIL_RECOMMENDATION_TITLE_SELECTOR).forEach((titleEl) => {
        if (!matchesTargetRecommendationTitle(titleEl)) return;

        const target = findRecommendationAdTarget(titleEl);
        if (target) targets.add(target);
      });

      return [...targets];
    };

    const scanProductDetailRecommendationAds = (rootEl = document.body) => {
      if (!rootEl) return;

      const activeTargets = new Set(findRecommendationAdTargets(rootEl));
      activeTargets.forEach((target) => dimAdElement(target, constants.DETAIL_RECOMMENDATION_AD_DIMMED_ATTR));

      document.querySelectorAll(`[${constants.DETAIL_RECOMMENDATION_AD_DIMMED_ATTR}="1"]`).forEach((target) => {
        if (!activeTargets.has(target)) {
          restoreAdElement(target, constants.DETAIL_RECOMMENDATION_AD_DIMMED_ATTR);
        }
      });
    };

    const scan = (rootEl = getDefaultRoot()) => {
      const currentUrl = new URL(globalThis.location.href);
      if (isSearchPage(currentUrl)) scanSearchAdProducts(rootEl);
      if (isProductDetailPage(currentUrl)) scanProductDetailRecommendationAds(rootEl);
    };

    const getDefaultRoot = () => {
      const currentUrl = new URL(globalThis.location.href);
      if (isSearchPage(currentUrl)) return document.querySelector(constants.SEARCH_RESULT_LIST_SELECTOR);
      if (isProductDetailPage(currentUrl)) return document.body;
      return null;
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

      const rootEl = getDefaultRoot();
      if (!rootEl) return;

      attachToRoot(rootEl);
      scan(rootEl);
    };

    return {
      id: "product-search-ad-dimmer",
      match: (url) => isSearchPage(url) || isProductDetailPage(url),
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
