/*
 * Modern Mills brand settings: the single file every output reads from
 * (app UI, charts, PDF report, PowerPoint, Excel).
 * Source: "Modern Mills - Typography & Color Guidelines Jul 2026" and "MMC Fonts & Colours Cheat Sheet".
 */
(function (root) {
  var colors = {
    gold:   { name: 'Harvest Gold', tints: { 100: '#DBA33A', 80: '#E2B561', 60: '#E9C889', 40: '#F1DAB0', 20: '#F8EDD8' } },
    brown:  { name: 'Mill Brown',   tints: { 100: '#352720', 80: '#5D524D', 60: '#867D79', 40: '#AEA9A6', 20: '#D7D4D2' } },
    cocoa:  { name: 'Dark Cocoa',   tints: { 100: '#302829', 80: '#595354', 60: '#837E7F', 40: '#ACA9A9', 20: '#D6D4D4' } },
    taupe:  { name: 'Taupe',        tints: { 100: '#8F806E', 80: '#A5998B', 60: '#BCB3A8', 40: '#D2CCC5', 20: '#E9E6E2' } },
    grey:   { name: 'Stone Grey',   tints: { 100: '#5D5D5D', 80: '#7D7D7D', 60: '#9E9E9E', 40: '#BEBEBE', 20: '#DFDFDF' } },
    cream:  { name: 'Cream',        tints: { 100: '#FAF4EA', 80: '#FBF6EE', 60: '#FCF8F2', 40: '#FDFBF7', 20: '#FEFDFB' } },
    ivory:  { name: 'Ivory',        tints: { 100: '#FAF3E6', 80: '#FBF5EB', 60: '#FCF8F0', 40: '#FDFAF5', 20: '#FEFDFA' } },
    sand:   { name: 'Sand',         tints: { 100: '#E9E2D5', 80: '#EDE8DD', 60: '#F2EEE6', 40: '#F6F3EE', 20: '#FBF9F7' } }
  };
  function c(name, tint) { return colors[name].tints[tint || 100]; }

  var BRAND = {
    colors: colors,
    c: c,
    // Roles from the cheat sheet: titles = Gold or Brown, body = Dark Cocoa, secondary = Stone Grey, never long text in Gold.
    role: {
      title: c('brown'), titleAccent: c('gold'), body: c('cocoa'), secondary: c('grey'),
      background: c('cream'), surface: '#FFFFFF', panel: c('ivory'), line: c('sand'), lineStrong: c('taupe', 60),
      warn: c('gold'), warnBg: c('gold', 20), bad: '#8A3B2B', badBg: '#F4E1DA', ok: c('brown', 80)
    },
    // Fixed chart order: Gold -> Brown -> Taupe -> Sand -> Grey, then lighter tints in the same order.
    chartSeries: [c('gold'), c('brown'), c('taupe'), c('sand'), c('grey'),
                  c('gold', 60), c('brown', 60), c('taupe', 60), c('grey', 60), c('gold', 40)],
    // Series colours that are too close to tell apart get direct labels; Sand needs a darker outline on cream.
    lowContrastOnLight: [c('sand'), c('gold', 40)],
    mix: { neutral: 0.6, brown: 0.3, gold: 0.1 },

    fonts: {
      // Brand fonts first; local fallbacks that ship with Windows/macOS follow. No web fonts.
      en: { headline: 'Gotham', headlineWeight: 'Bold', body: 'Arial', fallbackHeadline: 'Arial' },
      ar: { headline: 'Co Headline', body: 'Tahoma', fallbackHeadline: 'Tahoma' },
      uiStackLatin: '"Segoe UI", Arial, Tahoma, sans-serif',
      uiStackArabic: 'Tahoma, "Segoe UI", "Geeza Pro", Arial, sans-serif',
      uiHeadLatin: 'Gotham, "Gotham Bold", "Segoe UI Semibold", Arial, sans-serif',
      uiHeadArabic: '"Co Headline", "Co Headline Bold", Tahoma, "Geeza Pro", sans-serif'
    },

    // PowerPoint sizes in points (cheat sheet). Arabic body 12-14 pt.
    slide: {
      widthIn: 13.333, heightIn: 7.5, marginIn: 0.55,
      en: { headline: 42, heading: 30, sub: 15.5, body: 13, footnote: 8.5, lineSpacing: 1.1 },
      ar: { headline: 40, heading: 28, sub: 15, body: 13, footnote: 9, lineSpacing: 1.35 }
    },
    report: { pageSize: 'A4' }
  };

  // CSS variables for the app UI come from here too.
  BRAND.cssVariables = function () {
    var v = [];
    Object.keys(colors).forEach(function (k) {
      Object.keys(colors[k].tints).forEach(function (t) { v.push('--' + k + '-' + t + ':' + colors[k].tints[t]); });
      v.push('--' + k + ':' + colors[k].tints[100]);
    });
    Object.keys(BRAND.role).forEach(function (k) { v.push('--role-' + k + ':' + BRAND.role[k]); });
    BRAND.chartSeries.forEach(function (col, i) { v.push('--series-' + i + ':' + col); });
    v.push('--font-ui-latin:' + BRAND.fonts.uiStackLatin);
    v.push('--font-ui-arabic:' + BRAND.fonts.uiStackArabic);
    v.push('--font-head-latin:' + BRAND.fonts.uiHeadLatin);
    v.push('--font-head-arabic:' + BRAND.fonts.uiHeadArabic);
    return ':root{' + v.join(';') + '}';
  };
  BRAND.hex = function (col) { return col.replace('#', ''); };

  root.MM = root.MM || {};
  root.MM.BRAND = BRAND;
  if (typeof module !== 'undefined' && module.exports) module.exports = BRAND;
})(typeof window !== 'undefined' ? window : globalThis);
