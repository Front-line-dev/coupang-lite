(function bootstrapProductReviewRule(global) {
  "use strict";

  var namespace = global.__COUPANG_LITE__ || {};
  var constants = namespace.constants;
  var utils = namespace.utils;

  if (!constants || !utils) {
    return;
  }

  function createProductReviewExperienceRule() {
    var observerController = null;
    var rootPollId = 0;
    var currentRoot = null;
    var started = false;

    function scan(rootEl) {
      var reviewRoot = rootEl || global.document.querySelector(constants.REVIEW_ROOT_SELECTOR);

      if (!reviewRoot) {
        return;
      }

      var cards = reviewRoot.querySelectorAll(constants.REVIEW_ITEM_SELECTOR);
      cards.forEach(function handleReviewCard(card) {
        if (card.getAttribute(constants.UNLOCKED_ATTR) === "1") {
          return;
        }

        if (utils.isExperienceReview(card)) {
          utils.applyOverlay(card);
        }
      });
    }

    function attachToRoot(rootEl) {
      if (!rootEl) {
        return;
      }

      if (observerController && currentRoot === rootEl) {
        return;
      }

      if (observerController) {
        observerController.disconnect();
      }

      currentRoot = rootEl;
      observerController = utils.observeReviewRoot(rootEl, function onReviewMutated() {
        scan(rootEl);
      });

      scan(rootEl);
    }

    function syncRootAndScan() {
      if (!started) {
        return;
      }

      if (!global.document.contains(currentRoot)) {
        currentRoot = null;
      }

      var rootEl = global.document.querySelector(constants.REVIEW_ROOT_SELECTOR);

      if (!rootEl) {
        return;
      }

      attachToRoot(rootEl);
      scan(rootEl);
    }

    function start() {
      if (started) {
        return;
      }

      started = true;
      syncRootAndScan();

      rootPollId = global.setInterval(function pollReviewRoot() {
        syncRootAndScan();
      }, constants.ROOT_POLL_MS);
    }

    function stop() {
      started = false;

      if (observerController) {
        observerController.disconnect();
        observerController = null;
      }

      currentRoot = null;
      global.clearInterval(rootPollId);
      rootPollId = 0;
    }

    function match(url) {
      if (!(url instanceof URL)) {
        return false;
      }

      return url.hostname === "www.coupang.com" && /^\/vp\/products\/[^/]+/.test(url.pathname);
    }

    return {
      id: "product-review-experience-overlay",
      match: match,
      start: start,
      stop: stop
    };
  }

  namespace.rules = namespace.rules || {};
  namespace.rules.productReviewExperienceRule = createProductReviewExperienceRule();
  global.__COUPANG_LITE__ = namespace;
})(globalThis);
