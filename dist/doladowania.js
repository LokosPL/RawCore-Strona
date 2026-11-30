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
  const consentCopy = Object.freeze({ documents: 'Akceptuję regulamin i potwierdzam zapoznanie się z polityką prywatności.', immediate: 'Wyrażam zgodę na rozpoczęcie realizacji doładowania przed upływem 14 dni i przyjmuję do wiadomości utratę prawa do odstąpienia po jego pełnej realizacji.' });
  root.RawCraftTopups = Object.freeze({ defaults, validate, quote, consentCopy });
})(typeof window !== 'undefined' ? window : globalThis);
