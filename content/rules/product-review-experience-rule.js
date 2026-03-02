(() => {
  "use strict";

  const namespace = globalThis.__COUPANG_LITE__ ?? {};
  const { constants, utils } = namespace;
  if (!constants || !utils) return;

  const createProductReviewExperienceRule = () => {
    let observerController = null;
    let rootPollId = 0;
    let currentRoot = null;
    let started = false;

    const scan = (rootEl = document.querySelector(constants.REVIEW_ROOT_SELECTOR)) => {
      if (!rootEl) return;

      rootEl.querySelectorAll(constants.REVIEW_ITEM_SELECTOR).forEach((card) => {
        if (card.getAttribute(constants.UNLOCKED_ATTR) === "1") return;
        if (utils.isExperienceReview(card)) utils.applyOverlay(card);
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

      const rootEl = document.querySelector(constants.REVIEW_ROOT_SELECTOR);
      if (!rootEl) return;

      attachToRoot(rootEl);
      scan(rootEl);
    };

    return {
      id: "product-review-experience-overlay",
      match: (url) => url instanceof URL && url.hostname === "www.coupang.com" && /^\/vp\/products\/[^/]+/.test(url.pathname),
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
  namespace.rules.productReviewExperienceRule = createProductReviewExperienceRule();
  globalThis.__COUPANG_LITE__ = namespace;
})();
