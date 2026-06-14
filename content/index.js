(() => {
  "use strict";

  const namespace = globalThis.__COUPANG_LITE__ ?? {};
  let availableRules = [];
  let activeRules = [];

  const isRuleContract = (rule) =>
    Boolean(
      rule &&
        typeof rule.id === "string" &&
        typeof rule.match === "function" &&
        typeof rule.start === "function" &&
        typeof rule.stop === "function"
    );

  const registerRules = (rules = []) => {
    availableRules = rules.filter(isRuleContract);
    return [...availableRules];
  };

  const startMatchedRules = () => {
    const currentUrl = new URL(globalThis.location.href);
    activeRules = availableRules.filter((rule) => {
      if (!rule.match(currentUrl)) return false;
      rule.start();
      return true;
    });
  };

  const stopActiveRules = () => {
    activeRules.forEach((rule) => {
      try {
        rule.stop();
      } catch (error) {
        globalThis.console.warn("[coupang-lite] Failed to stop rule:", rule.id, error);
      }
    });
    activeRules = [];
  };

  namespace.registry = { registerRules };
  globalThis.__COUPANG_LITE__ = namespace;

  registerRules([
    namespace.rules?.productSearchAdRule,
    namespace.rules?.productReviewExperienceRule,
    namespace.rules?.productReviewManipulationRule
  ]);
  startMatchedRules();
  globalThis.addEventListener("pagehide", stopActiveRules, { once: true });
})();
