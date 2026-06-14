(() => {
  "use strict";

  const NAMESPACE_KEY = "__COUPANG_LITE__";
  const root = (globalThis[NAMESPACE_KEY] ??= {});

  root.constants = {
    NAMESPACE_KEY,
    REVIEW_ROOT_SELECTOR: ".sdp-review",
    REVIEW_ITEM_SELECTOR: "article",
    OVERLAY_APPLIED_ATTR: "data-cl-overlay-applied",
    UNLOCKED_ATTR: "data-cl-unlocked",
    MANAGED_POSITION_ATTR: "data-cl-managed-position",
    OVERLAY_CLASS_NAME: "cl-experience-review-overlay",
    OVERLAY_MAIN_TEXT: "쿠팡체험단 리뷰입니다.",
    OVERLAY_SUB_TEXT: "클릭하면 리뷰를 볼 수 있습니다.",
    REVIEW_MANIPULATION_THRESHOLD: 3,
    REVIEW_MANIPULATION_BANNER_ID: "cl-review-manipulation-banner",
    REVIEW_MANIPULATION_BANNER_CLASS_NAME: "cl-review-manipulation-banner",
    REVIEW_MANIPULATION_RECALCULATION_MS: 400,
    REVIEW_PROFILE_PAGE_SIZE: 15,
    REVIEW_PROFILE_CONCURRENCY: 3,
    EXPERIENCE_REVIEW_PATTERNS: [
      "쿠팡 체험단",
      "쿠팡체험단"
    ],
    SCAN_DEBOUNCE_MS: 120,
    ROOT_POLL_MS: 1000
  };
})();
