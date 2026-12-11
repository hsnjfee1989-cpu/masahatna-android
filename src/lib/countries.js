// رموز البلدان. الأسماء بتطلع لحالها بلغة المستخدم (Intl)
export const COUNTRIES = [
  ['LB', '961'], ['SY', '963'], ['JO', '962'], ['PS', '970'], ['IQ', '964'], ['EG', '20'], ['SA', '966'], ['AE', '971'], ['KW', '965'], ['QA', '974'],
  ['BH', '973'], ['OM', '968'], ['YE', '967'], ['LY', '218'], ['TN', '216'], ['DZ', '213'], ['MA', '212'], ['SD', '249'], ['MR', '222'], ['IR', '98'],
  ['TR', '90'], ['CY', '357'], ['FR', '33'], ['BE', '32'], ['CH', '41'], ['LU', '352'], ['MC', '377'], ['IT', '39'], ['ES', '34'], ['PT', '351'],
  ['DE', '49'], ['AT', '43'], ['NL', '31'], ['GB', '44'], ['IE', '353'], ['SE', '46'], ['NO', '47'], ['DK', '45'], ['FI', '358'], ['PL', '48'],
  ['GR', '30'], ['RO', '40'], ['BG', '359'], ['RU', '7'], ['UA', '380'], ['US', '1'], ['CA', '1'], ['MX', '52'], ['BR', '55'], ['AR', '54'],
  ['CL', '56'], ['CO', '57'], ['VE', '58'], ['PE', '51'], ['UY', '598'], ['PY', '595'], ['EC', '593'], ['AU', '61'], ['NZ', '64'], ['ZA', '27'],
  ['NG', '234'], ['GH', '233'], ['CI', '225'], ['SN', '221'], ['CM', '237'], ['KE', '254'], ['ET', '251'], ['AO', '244'], ['MZ', '258'], ['IN', '91'],
  ['PK', '92'], ['AF', '93'], ['BD', '880'], ['MY', '60'], ['ID', '62'], ['PH', '63'], ['CN', '86'], ['JP', '81'], ['KR', '82'], ['AM', '374'], ['AZ', '994'], ['GE', '995']
];
export const flag = (iso) => iso.replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
export function countryName(iso, lang) {
  try { return new Intl.DisplayNames([lang], { type: 'region' }).of(iso); } catch { return iso; }
}
// تخمين البلد من اللغة أو المنطقة الزمنية
export function guessCountry() {
  const reg = (navigator.language || '').split('-')[1];
  if (reg && COUNTRIES.some(([c]) => c === reg.toUpperCase())) return reg.toUpperCase();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const map = { Beirut: 'LB', Paris: 'FR', Rome: 'IT', Madrid: 'ES', Lisbon: 'PT', Tehran: 'IR', Dubai: 'AE', Riyadh: 'SA', Cairo: 'EG', Damascus: 'SY', Amman: 'JO', Baghdad: 'IQ', Kuwait: 'KW', Doha: 'QA', Berlin: 'DE', London: 'GB', Sao_Paulo: 'BR', Istanbul: 'TR' };
  for (const k of Object.keys(map)) if (tz.includes(k)) return map[k];
  return 'LB';
}
