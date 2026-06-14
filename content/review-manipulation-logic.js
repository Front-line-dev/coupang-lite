(() => {
  "use strict";

  const normalizeProductId = (value) => {
    if (value == null) return "";
    return String(value).trim();
  };

  const createCanonicalReviewCandidateQuery = ({ currentProductId } = {}) => ({
    productId: normalizeProductId(currentProductId),
    page: 1,
    size: 10,
    sortBy: "ORDER_SCORE_ASC",
    ratingSummary: true,
    ratings: "",
    market: ""
  });

  const buildSharedProductSummary = ({
    currentProductId,
    reviewerProducts = [],
    threshold = 3
  } = {}) => {
    const normalizedCurrentProductId = normalizeProductId(currentProductId);
    const productToReviewerKeys = new Map();
    let validReviewerCount = 0;

    reviewerProducts.forEach((reviewerEntry, index) => {
      const reviewerKey = String(reviewerEntry?.reviewerKey ?? `reviewer-${index}`);
      const productIds = Array.isArray(reviewerEntry?.productIds) ? reviewerEntry.productIds : [];
      const uniqueProductIds = new Set();

      productIds.forEach((productId) => {
        const normalizedProductId = normalizeProductId(productId);
        if (!normalizedProductId) return;
        if (normalizedProductId === normalizedCurrentProductId) return;
        uniqueProductIds.add(normalizedProductId);
      });

      if (uniqueProductIds.size === 0) return;
      validReviewerCount += 1;

      uniqueProductIds.forEach((productId) => {
        const reviewerKeys = productToReviewerKeys.get(productId) ?? new Set();
        reviewerKeys.add(reviewerKey);
        productToReviewerKeys.set(productId, reviewerKeys);
      });
    });

    const sharedProducts = [...productToReviewerKeys.entries()]
      .filter(([, reviewerKeys]) => reviewerKeys.size >= 2)
      .map(([productId, reviewerKeys]) => ({
        productId,
        reviewerKeys: [...reviewerKeys].sort()
      }))
      .sort((left, right) => left.productId.localeCompare(right.productId, "en"));

    return {
      currentProductId: normalizedCurrentProductId,
      reviewerCount: validReviewerCount,
      sharedProductCount: sharedProducts.length,
      sharedProductIds: sharedProducts.map((entry) => entry.productId),
      sharedProducts,
      threshold,
      isSuspicious: validReviewerCount >= 2 && sharedProducts.length >= threshold
    };
  };

  const formatReviewManipulationWarning = (sharedProductCount) =>
    `리뷰 조작 가능성이 높은 상품입니다. 공통 상품 ${Number(sharedProductCount) || 0}개`;

  const api = {
    normalizeProductId,
    buildSharedProductSummary,
    formatReviewManipulationWarning,
    createCanonicalReviewCandidateQuery
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  const namespace = globalThis.__COUPANG_LITE__ ?? {};
  namespace.reviewManipulationLogic = api;
  globalThis.__COUPANG_LITE__ = namespace;
})();
