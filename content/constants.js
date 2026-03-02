(function bootstrapConstants(global) {
  "use strict";

  var NAMESPACE_KEY = "__COUPANG_LITE__";
  var namespace = global[NAMESPACE_KEY] || {};

  namespace.constants = {
    NAMESPACE_KEY: NAMESPACE_KEY,
    REVIEW_ROOT_SELECTOR: ".sdp-review",
    REVIEW_ITEM_SELECTOR: "article",
    OVERLAY_APPLIED_ATTR: "data-cl-overlay-applied",
    UNLOCKED_ATTR: "data-cl-unlocked",
    MANAGED_POSITION_ATTR: "data-cl-managed-position",
    OVERLAY_CLASS_NAME: "cl-experience-review-overlay",
    OVERLAY_MAIN_TEXT: "쿠팡체험단 리뷰입니다.",
    OVERLAY_SUB_TEXT: "클릭하면 리뷰를 볼 수 있습니다.",
    EXPERIENCE_REVIEW_PATTERNS: [
      "쿠팡체험단",
    ],
    SCAN_DEBOUNCE_MS: 120,
    ROOT_POLL_MS: 1000
  };

  global[NAMESPACE_KEY] = namespace;
})(globalThis);
