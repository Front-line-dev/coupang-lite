(function bootstrapExtension(global) {
  "use strict";

  var namespace = global.__COUPANG_LITE__ || {};
  var availableRules = [];
  var activeRules = [];

  function isRuleContract(rule) {
    return Boolean(
      rule &&
        typeof rule.id === "string" &&
        typeof rule.match === "function" &&
        typeof rule.start === "function" &&
        typeof rule.stop === "function"
    );
  }

  function registerRules(rules) {
    availableRules = (rules || []).filter(isRuleContract);
    return availableRules.slice();
  }

  function startMatchedRules() {
    var currentUrl = new URL(global.location.href);

    activeRules = availableRules.filter(function onMatched(rule) {
      if (!rule.match(currentUrl)) {
        return false;
      }

      rule.start();
      return true;
    });
  }

  function stopActiveRules() {
    activeRules.forEach(function stopRule(rule) {
      try {
        rule.stop();
      } catch (error) {
        global.console.warn("[coupang-lite] Failed to stop rule:", rule.id, error);
      }
    });
    activeRules = [];
  }

  namespace.registry = {
    registerRules: registerRules
  };

  global.__COUPANG_LITE__ = namespace;

  registerRules([namespace.rules && namespace.rules.productReviewExperienceRule]);
  startMatchedRules();
  global.addEventListener("pagehide", stopActiveRules, { once: true });
})(globalThis);
