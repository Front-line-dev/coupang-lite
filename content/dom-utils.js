(function bootstrapDomUtils(global) {
  "use strict";

  var namespace = global.__COUPANG_LITE__ || {};
  var constants = namespace.constants;

  if (!constants) {
    return;
  }

  function normalizeText(text) {
    if (!text) {
      return "";
    }

    return String(text).replace(/\s+/g, " ").trim();
  }

  function extractArticleText(articleEl) {
    if (!articleEl || typeof articleEl.cloneNode !== "function") {
      return "";
    }

    var clone = articleEl.cloneNode(true);
    var ignored = clone.querySelectorAll("script, style, noscript, template");
    ignored.forEach(function removeNode(node) {
      node.remove();
    });

    return normalizeText(clone.textContent || "");
  }

  function isExperienceReview(articleEl) {
    if (!(articleEl instanceof HTMLElement)) {
      return false;
    }

    if (!articleEl.matches(constants.REVIEW_ITEM_SELECTOR)) {
      return false;
    }

    var articleText = extractArticleText(articleEl);

    return constants.EXPERIENCE_REVIEW_PATTERNS.some(function hasPattern(pattern) {
      return articleText.includes(normalizeText(pattern));
    });
  }

  function ensureRelativePosition(articleEl) {
    var computedPosition = global.getComputedStyle(articleEl).position;

    if (computedPosition === "static") {
      articleEl.style.position = "relative";
      articleEl.setAttribute(constants.MANAGED_POSITION_ATTR, "1");
    }
  }

  function restoreManagedPosition(articleEl) {
    if (articleEl.getAttribute(constants.MANAGED_POSITION_ATTR) !== "1") {
      return;
    }

    articleEl.style.removeProperty("position");
    articleEl.removeAttribute(constants.MANAGED_POSITION_ATTR);
  }

  function removeOverlay(articleEl) {
    var overlay = articleEl.querySelector("." + constants.OVERLAY_CLASS_NAME);

    if (overlay) {
      overlay.remove();
    }

    articleEl.removeAttribute(constants.OVERLAY_APPLIED_ATTR);
    restoreManagedPosition(articleEl);
  }

  function createOverlayElement(articleEl) {
    var overlay = global.document.createElement("button");
    var main = global.document.createElement("strong");
    var sub = global.document.createElement("span");

    overlay.type = "button";
    overlay.className = constants.OVERLAY_CLASS_NAME;
    overlay.setAttribute("aria-label", constants.OVERLAY_MAIN_TEXT);
    overlay.style.position = "absolute";
    overlay.style.inset = "0";
    overlay.style.zIndex = "999";
    overlay.style.display = "flex";
    overlay.style.flexDirection = "column";
    overlay.style.justifyContent = "center";
    overlay.style.alignItems = "center";
    overlay.style.gap = "8px";
    overlay.style.width = "100%";
    overlay.style.border = "0";
    overlay.style.padding = "12px";
    overlay.style.margin = "0";
    overlay.style.background = "rgba(255, 255, 255, 0.95)";
    overlay.style.color = "#111827";
    overlay.style.cursor = "pointer";
    overlay.style.textAlign = "center";

    main.textContent = constants.OVERLAY_MAIN_TEXT;
    main.style.fontSize = "16px";
    main.style.fontWeight = "700";

    sub.textContent = constants.OVERLAY_SUB_TEXT;
    sub.style.fontSize = "13px";
    sub.style.fontWeight = "400";
    sub.style.opacity = "0.86";

    overlay.appendChild(main);
    overlay.appendChild(sub);
    overlay.addEventListener("click", function unlockReview(event) {
      event.preventDefault();
      event.stopPropagation();

      articleEl.setAttribute(constants.UNLOCKED_ATTR, "1");
      removeOverlay(articleEl);
    });

    return overlay;
  }

  function applyOverlay(articleEl) {
    if (!(articleEl instanceof HTMLElement)) {
      return false;
    }

    if (articleEl.getAttribute(constants.UNLOCKED_ATTR) === "1") {
      return false;
    }

    if (articleEl.getAttribute(constants.OVERLAY_APPLIED_ATTR) === "1") {
      return false;
    }

    ensureRelativePosition(articleEl);

    var overlay = createOverlayElement(articleEl);
    articleEl.appendChild(overlay);
    articleEl.setAttribute(constants.OVERLAY_APPLIED_ATTR, "1");

    return true;
  }

  function observeReviewRoot(rootEl, onChange) {
    var observer = null;
    var debounceId = 0;

    function requestScan() {
      global.clearTimeout(debounceId);
      debounceId = global.setTimeout(function runScan() {
        onChange();
      }, constants.SCAN_DEBOUNCE_MS);
    }

    observer = new MutationObserver(function handleMutations() {
      requestScan();
    });

    observer.observe(rootEl, {
      childList: true,
      subtree: true
    });

    return {
      disconnect: function disconnect() {
        if (observer) {
          observer.disconnect();
        }
        global.clearTimeout(debounceId);
      }
    };
  }

  namespace.utils = {
    normalizeText: normalizeText,
    isExperienceReview: isExperienceReview,
    applyOverlay: applyOverlay,
    observeReviewRoot: observeReviewRoot
  };

  global.__COUPANG_LITE__ = namespace;
})(globalThis);
