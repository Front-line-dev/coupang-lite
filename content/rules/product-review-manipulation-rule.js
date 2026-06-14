(() => {
  "use strict";

  const namespace = globalThis.__COUPANG_LITE__ ?? {};
  const { constants, utils, reviewManipulationLogic } = namespace;
  if (!constants || !utils || !reviewManipulationLogic) return;

  const {
    buildSharedProductSummary,
    formatReviewManipulationWarning,
    normalizeProductId,
    createCanonicalReviewCandidateQuery
  } = reviewManipulationLogic;

  const createProductReviewManipulationRule = () => {
    let observerController = null;
    let rootPollId = 0;
    let analysisTimerId = 0;
    let currentRoot = null;
    let analysisToken = 0;
    let started = false;
    const reviewCandidatesCache = new Map();
    const reviewerProductsCache = new Map();

    const getPageProductId = (url = globalThis.location) => {
      const match = url?.pathname?.match(/^\/vp\/products\/([^/?#]+)/);
      return normalizeProductId(match?.[1]);
    };

    const isStaleAnalysis = (token) => !started || token !== analysisToken;

    const fetchCurrentReviewCandidates = async (currentProductId) => {
      const candidateQuery = createCanonicalReviewCandidateQuery({ currentProductId });
      const cacheKey = `${candidateQuery.productId}:${candidateQuery.page}:${candidateQuery.sortBy}`;
      const cached = reviewCandidatesCache.get(cacheKey);
      if (cached) return cached;

      const request = (async () => {
        const requestUrl = new URL("/next-api/review", globalThis.location.origin);
        Object.entries(candidateQuery).forEach(([key, value]) => {
          requestUrl.searchParams.set(key, String(value));
        });

        const response = await globalThis.fetch(requestUrl.toString(), {
          credentials: "include"
        });

        if (!response.ok) {
          throw new Error(`Review list request failed with status ${response.status}`);
        }

        const payload = await response.json();
        if (payload?.rCode && payload.rCode !== "RET0000") {
          throw new Error(`Review list request failed with code ${payload.rCode}`);
        }

        const contents = Array.isArray(payload?.rData?.paging?.contents) ? payload.rData.paging.contents : [];
        const byReviewerKey = new Map();

        contents.forEach((reviewEntry) => {
          const reviewId = normalizeProductId(reviewEntry?.reviewId);
          const vendorItemId = normalizeProductId(reviewEntry?.vendorItemId);
          if (!reviewId || !vendorItemId) return;

          const memberId = normalizeProductId(
            reviewEntry?.memberId ?? reviewEntry?.member?.id ?? reviewEntry?.member?.email
          );
          const reviewerKey = memberId || `${reviewId}:${vendorItemId}`;
          if (byReviewerKey.has(reviewerKey)) return;

          byReviewerKey.set(reviewerKey, {
            reviewerKey,
            reviewId,
            vendorItemId,
            productId: normalizeProductId(reviewEntry?.productId),
            memberId,
            displayName: String(reviewEntry?.displayName ?? reviewEntry?.member?.name ?? "").trim() || reviewerKey
          });
        });

        return [...byReviewerKey.values()];
      })().catch((error) => {
        reviewCandidatesCache.delete(cacheKey);
        throw error;
      });

      reviewCandidatesCache.set(cacheKey, request);
      return request;
    };

    const fetchReviewProfilePage = async (candidate, page) => {
      const requestUrl = new URL("/next-api/review/profile/reviews", globalThis.location.origin);
      requestUrl.searchParams.set("reviewId", candidate.reviewId);
      requestUrl.searchParams.set("vendorItemId", candidate.vendorItemId);
      requestUrl.searchParams.set("page", String(page));
      requestUrl.searchParams.set("size", String(constants.REVIEW_PROFILE_PAGE_SIZE));

      const response = await globalThis.fetch(requestUrl.toString(), {
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error(`Review profile request failed with status ${response.status}`);
      }

      const payload = await response.json();
      if (payload?.rCode && payload.rCode !== "RET0000") {
        throw new Error(`Review profile request failed with code ${payload.rCode}`);
      }

      const profilesReviews = payload?.rData?.profilesReviews;
      return {
        content: Array.isArray(profilesReviews?.content) ? profilesReviews.content : []
      };
    };

    const getReviewerProducts = async (candidate) => {
      const cached = reviewerProductsCache.get(candidate.reviewerKey);
      if (cached) return cached;

      const request = (async () => {
        const firstPage = await fetchReviewProfilePage(candidate, 0);
        const productIds = new Set();

        firstPage.content.forEach((entry) => {
          const productId = normalizeProductId(entry?.productId);
          if (productId) productIds.add(productId);
        });

        return {
          reviewerKey: candidate.reviewerKey,
          displayName: candidate.displayName,
          productIds: [...productIds].sort((left, right) => left.localeCompare(right, "en"))
        };
      })().catch((error) => {
        reviewerProductsCache.delete(candidate.reviewerKey);
        throw error;
      });

      reviewerProductsCache.set(candidate.reviewerKey, request);
      return request;
    };

    const collectReviewerProducts = async (reviewerCandidates, token) => {
      const settledResults = [];
      const workerCount = Math.min(
        reviewerCandidates.length,
        Math.max(1, Number(constants.REVIEW_PROFILE_CONCURRENCY) || 1)
      );
      let candidateIndex = 0;

      const runWorker = async () => {
        while (candidateIndex < reviewerCandidates.length) {
          if (isStaleAnalysis(token)) return;

          const currentIndex = candidateIndex;
          candidateIndex += 1;

          try {
            const reviewerProducts = await getReviewerProducts(reviewerCandidates[currentIndex]);
            settledResults[currentIndex] = { status: "fulfilled", value: reviewerProducts };
          } catch (error) {
            settledResults[currentIndex] = { status: "rejected", reason: error };
          }
        }
      };

      await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
      return settledResults.filter(Boolean);
    };

    const renderSummary = (summary) => {
      if (!summary?.isSuspicious) {
        utils.removeFixedBanner(constants.REVIEW_MANIPULATION_BANNER_ID);
        return;
      }

      utils.upsertFixedBanner({
        id: constants.REVIEW_MANIPULATION_BANNER_ID,
        className: constants.REVIEW_MANIPULATION_BANNER_CLASS_NAME,
        text: formatReviewManipulationWarning(summary.sharedProductCount)
      });
    };

    const analyze = async (rootEl, token) => {
      const currentProductId = getPageProductId();
      if (!currentProductId) {
        utils.removeFixedBanner(constants.REVIEW_MANIPULATION_BANNER_ID);
        return;
      }

      const reviewerCandidates = await fetchCurrentReviewCandidates(currentProductId);
      if (reviewerCandidates.length < 2) {
        utils.removeFixedBanner(constants.REVIEW_MANIPULATION_BANNER_ID);
        return;
      }

      const settledResults = await collectReviewerProducts(reviewerCandidates, token);

      if (!started || token !== analysisToken) return;

      const reviewerProducts = settledResults
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);

      const failedCount = settledResults.length - reviewerProducts.length;
      if (failedCount > 0) {
        globalThis.console.warn(
          `[coupang-lite] Failed to collect ${failedCount} reviewer profile(s) for review manipulation analysis.`
        );
      }

      const summary = buildSharedProductSummary({
        currentProductId,
        reviewerProducts,
        threshold: constants.REVIEW_MANIPULATION_THRESHOLD
      });

      renderSummary(summary);
    };

    const scheduleAnalysis = (rootEl = currentRoot) => {
      globalThis.clearTimeout(analysisTimerId);
      if (!started || !rootEl) return;

      analysisTimerId = globalThis.setTimeout(() => {
        const token = analysisToken + 1;
        analysisToken = token;

        analyze(rootEl, token).catch((error) => {
          if (!started || token !== analysisToken) return;
          utils.removeFixedBanner(constants.REVIEW_MANIPULATION_BANNER_ID);
          globalThis.console.warn("[coupang-lite] Review manipulation analysis failed:", error);
        });
      }, constants.REVIEW_MANIPULATION_RECALCULATION_MS);
    };

    const attachToRoot = (rootEl) => {
      if (!rootEl) return;
      if (observerController && currentRoot === rootEl) return;

      observerController?.disconnect();
      currentRoot = rootEl;
      observerController = utils.observeReviewRoot(rootEl, () => scheduleAnalysis(rootEl));
      scheduleAnalysis(rootEl);
    };

    const syncRootAndAnalyze = () => {
      if (!started) return;
      if (currentRoot && !document.contains(currentRoot)) currentRoot = null;

      const rootEl = document.querySelector(constants.REVIEW_ROOT_SELECTOR);
      if (!rootEl) {
        utils.removeFixedBanner(constants.REVIEW_MANIPULATION_BANNER_ID);
        return;
      }

      attachToRoot(rootEl);
    };

    return {
      id: "product-review-manipulation-warning",
      match: (url) => url instanceof URL && url.hostname === "www.coupang.com" && /^\/vp\/products\/[^/]+/.test(url.pathname),
      start: () => {
        if (started) return;
        started = true;
        syncRootAndAnalyze();
        rootPollId = globalThis.setInterval(syncRootAndAnalyze, constants.ROOT_POLL_MS);
      },
      stop: () => {
        started = false;
        analysisToken += 1;
        observerController?.disconnect();
        observerController = null;
        currentRoot = null;
        reviewCandidatesCache.clear();
        reviewerProductsCache.clear();
        globalThis.clearInterval(rootPollId);
        globalThis.clearTimeout(analysisTimerId);
        rootPollId = 0;
        analysisTimerId = 0;
        utils.removeFixedBanner(constants.REVIEW_MANIPULATION_BANNER_ID);
      }
    };
  };

  namespace.rules = namespace.rules ?? {};
  namespace.rules.productReviewManipulationRule = createProductReviewManipulationRule();
  globalThis.__COUPANG_LITE__ = namespace;
})();
