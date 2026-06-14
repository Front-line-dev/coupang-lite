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
    SEARCH_RESULT_LIST_SELECTOR: [
      "[class*=\"ProductList_productList\"]",
      "ul.search-product-list",
      "#product-list"
    ].join(", "),
    SEARCH_PRODUCT_CARD_SELECTOR: [
      "li[class*=\"ProductUnit_productUnit\"]",
      "li.search-product"
    ].join(", "),
    SEARCH_AD_MARKER_SELECTOR: [
      "[class*=\"ad-badge\"]",
      "[class*=\"AdBadge\"]",
      "[class*=\"adBadge\"]",
      "[class*=\"ad-marker\"]",
      "[class*=\"AdMarker\"]",
      "[class*=\"sponsored\"]",
      "[class*=\"Sponsored\"]",
      "span[class*=\"fw-opacity-50\"]"
    ].join(", "),
    SEARCH_AD_MARKER_TEXT: "광고",
    SEARCH_AD_DIMMED_ATTR: "data-cl-search-ad-dimmed",
    DETAIL_RECOMMENDATION_AD_DIMMED_ATTR: "data-cl-detail-recommendation-ad-dimmed",
    SEARCH_AD_MANAGED_POSITION_ATTR: "data-cl-search-ad-managed-position",
    SEARCH_AD_OVERLAY_CLASS_NAME: "cl-search-ad-overlay",
    SEARCH_AD_OVERLAY_TEXT: "광고",
    DETAIL_RECOMMENDATION_TITLE_SELECTOR: [
      "h2",
      "h3",
      "h4",
      "strong",
      "b",
      "span",
      "p",
      "div"
    ].join(", "),
    DETAIL_RECOMMENDATION_LIST_SELECTOR: [
      "ul",
      "ol",
      "[class*=\"carousel\"]",
      "[class*=\"Carousel\"]",
      "[class*=\"slider\"]",
      "[class*=\"Slider\"]",
      "[class*=\"product-list\"]",
      "[class*=\"ProductList\"]",
      "[class*=\"recommend\"]",
      "[class*=\"Recommend\"]"
    ].join(", "),
    DETAIL_RECOMMENDATION_CONTAINER_SELECTOR: [
      ".recommendation",
      ".sdp-ads",
      ".cmg-dco-template",
      ".sdp-bottom-banner"
    ].join(", "),
    DETAIL_RECOMMENDATION_PRODUCT_LINK_SELECTOR: [
      "a[href*=\"/vp/products/\"]",
      "a[href*=\"/products/\"]"
    ].join(", "),
    DETAIL_RECOMMENDATION_AD_SECTION_TITLES: [
      "4점 이상 리뷰가 좋은 상품",
      "연관 추천 상품",
      "고르고 골랐어요",
      "함께 비교하면 좋을 상품",
      "이런 상품은 어때요?"
    ],
    EXPERIENCE_REVIEW_PATTERNS: [
      "쿠팡 체험단",
      "쿠팡체험단"
    ],
    SCAN_DEBOUNCE_MS: 120,
    ROOT_POLL_MS: 1000
  };
})();
