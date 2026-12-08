// Remplace le tiret demi-cadratin (U+2013, « &#8211; ») par le tiret simple « - », où qu'il apparaisse :
// réponses générées par l'IA, messages des visiteurs et contenus importés dans la base de connaissances.
const EN_DASH_PATTERN = /–|&#0*8211;|&#x0*2013;|&ndash;/gi;

function normalizeDashes(value) {
  return typeof value === 'string' ? value.replace(EN_DASH_PATTERN, '-') : value;
}

module.exports = { normalizeDashes, EN_DASH_PATTERN };
