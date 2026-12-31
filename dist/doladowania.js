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
   * Wallet promotion from the Lobby (/lobby promocja, RAWCRAFT Control): a multiplier (percent: 120 = ×1,2, 200 = ×2;
   * the regular bonus is part of that value, the Lobby credits max(amount × multiplier, amount + bonus)) or a fixed extra
   * for every top-up from a minimum (flat/min in grosze, added on top of the regular bonus).
   * Display only: the order and its bonus stay as quoted, the server adds the promotion when it credits.
   */
  function boostOf(promotion, now = Date.now()) {
    if (!promotion || !Number.isFinite(promotion.until) || promotion.until <= now) return null;
    if (integer(promotion.flat) && promotion.flat > 0 && integer(promotion.min) && promotion.min >= promotion.flat) return { flat: promotion.flat, min: promotion.min };
    const percent = integer(promotion.percent) && promotion.percent >= 105 ? promotion.percent
      : Number.isInteger(promotion.multiplier) && promotion.multiplier >= 2 ? promotion.multiplier * 100 : 0;
    return percent >= 105 && percent <= 1000 ? { percent } : null;
  }
  function promote(base, promotion, now = Date.now()) {
    if (!base) return base;
    const boost = boostOf(promotion, now);
    if (!boost) return { ...base, promotionGrosze: 0, multiplier: 1, promotion: null, walletBonusGrosze: base.bonusGrosze };
    const extra = boost.flat ? (base.amountGrosze >= boost.min ? boost.flat : 0)
      : Math.max(0, Math.floor(base.amountGrosze * boost.percent / 100) - base.totalCreditGrosze);
    const total = base.totalCreditGrosze + extra;
    return { ...base, promotionGrosze: extra, totalCreditGrosze: total, walletBonusGrosze: total - base.amountGrosze,
      multiplier: boost.percent ? boost.percent / 100 : 1, promotion };
  }
  /** "×2", "×1,2", "+50 zł" — the bonus as players read it. */
  function boostLabel(promotion) {
    const boost = boostOf(promotion, 0);
    if (!boost) return '';
    const zl = g => (g % 100 ? (g / 100).toFixed(2).replace('.', ',') : String(g / 100)) + ' zł';
    return boost.flat ? '+' + zl(boost.flat) : '×' + String(boost.percent / 100).replace('.', ',');
  }
  /** "×1,2 wartości doładowania" or "+50 zł do każdego doładowania od 100 zł". */
  function boostSentence(promotion) {
    const boost = boostOf(promotion, 0);
    if (!boost) return '';
    const zl = g => (g % 100 ? (g / 100).toFixed(2).replace('.', ',') : String(g / 100)) + ' zł';
    return boost.flat ? boostLabel(promotion) + ' do każdego doładowania od ' + zl(boost.min) : boostLabel(promotion) + ' wartości doładowania';
  }
  /** Dane z linku, który gracz dostał w grze. Wszystko, co nie wygląda jak nick albo kwota z oferty, jest pomijane. */
  function gameLink(search, policy = defaults) {
    let query; try { query = new URLSearchParams(search || ''); } catch { return { nickname: '', amountGrosze: 0 }; }
    const nickname = /^[A-Za-z0-9_]{3,16}$/.test(query.get('nick') || '') ? query.get('nick') : '';
    let amountGrosze = /^[1-9][0-9]{0,3}$/.test(query.get('kwota') || '') ? Number(query.get('kwota')) * 100 : 0;
    if (amountGrosze) try { quote(amountGrosze, policy); } catch { amountGrosze = 0; }
    return { nickname, amountGrosze };
  }
  const consentCopy = Object.freeze({ documents: 'Akceptuję regulamin i potwierdzam zapoznanie się z polityką prywatności. Mam ukończone 18 lat albo zgodę rodzica lub opiekuna na to doładowanie.', immediate: 'Chcę otrzymać doładowanie od razu, przed upływem 14 dni na odstąpienie od umowy. Wiem, że po dopisaniu całej kwoty do portfela stracę prawo odstąpienia i nie otrzymam zwrotu pieniędzy, poza przypadkami z § 9 regulaminu.' });
  root.RawCraftTopups = Object.freeze({ defaults, validate, quote, promote, boostOf, boostLabel, boostSentence, gameLink, consentCopy });
})(typeof window !== 'undefined' ? window : globalThis);
