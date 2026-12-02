/* Wspólne obliczenia kwoty, bonusu i portfela — używane przez stronę i backend. */
((root) => {
  'use strict';
  const defaults = Object.freeze({ enabled: true, minGrosze: 100, maxGrosze: 50000, stepGrosze: 100, defaultGrosze: 10000, bonusFromGrosze: 10000, bonusPercent: 10, presets: [1000, 5000, 10000, 15000, 25000, 50000] });
  const integer = value => Number.isSafeInteger(value) && value >= 0;
  function validate(policy) {
    if (!policy || !integer(policy.minGrosze) || policy.minGrosze < 100 || !integer(policy.maxGrosze) || policy.maxGrosze > 1000000 || policy.maxGrosze <= policy.minGrosze ||
      !integer(policy.stepGrosze) || policy.stepGrosze < 1 || (policy.maxGrosze - policy.minGrosze) % policy.stepGrosze ||
      !integer(policy.bonusFromGrosze) || policy.bonusFromGrosze < policy.minGrosze || policy.bonusFromGrosze > policy.maxGrosze ||
      !integer(policy.bonusPercent) || policy.bonusPercent > 100) throw Error('Niepoprawne ustawienia doładowań.');
    return policy;
  }
  function quote(amountGrosze, policy = defaults) {
    validate(policy);
    if (!integer(amountGrosze) || amountGrosze < policy.minGrosze || amountGrosze > policy.maxGrosze || (amountGrosze - policy.minGrosze) % policy.stepGrosze) throw Error('Wybierz prawidłową kwotę doładowania.');
    const bonusGrosze = amountGrosze >= policy.bonusFromGrosze ? Math.round(amountGrosze * policy.bonusPercent / 100) : 0;
    return { amountGrosze, walletCreditGrosze: amountGrosze, bonusGrosze, totalCreditGrosze: amountGrosze + bonusGrosze };
  }
  /**
   * Wallet promotion from the Lobby (/lobby promocja, e.g. Black Friday ×2): the wallet gets amount × multiplier.
   * The regular bonus is part of that value (the Lobby credits max(amount × multiplier, amount + bonus)).
   * Display only: the order and its bonus stay as quoted, the server adds the promotion when it credits.
   */
  function promote(base, promotion, now = Date.now()) {
    if (!base) return base;
    const multiplier = promotion && Number.isInteger(promotion.multiplier) && promotion.multiplier >= 2 && promotion.multiplier <= 10
      && Number.isFinite(promotion.until) && promotion.until > now ? promotion.multiplier : 1;
    if (multiplier === 1) return { ...base, promotionGrosze: 0, multiplier: 1, promotion: null, walletBonusGrosze: base.bonusGrosze };
    const extra = Math.max(0, base.amountGrosze * multiplier - base.totalCreditGrosze);
    const total = base.totalCreditGrosze + extra;
    return { ...base, promotionGrosze: extra, totalCreditGrosze: total, walletBonusGrosze: total - base.amountGrosze, multiplier, promotion };
  }
  const consentCopy = Object.freeze({ documents: 'Akceptuję regulamin i potwierdzam zapoznanie się z polityką prywatności.', immediate: 'Wyrażam zgodę na rozpoczęcie realizacji doładowania przed upływem 14 dni i przyjmuję do wiadomości utratę prawa do odstąpienia po jego pełnej realizacji.' });
  root.RawCraftTopups = Object.freeze({ defaults, validate, quote, promote, consentCopy });
})(typeof window !== 'undefined' ? window : globalThis);
