/**
 * Rośliny w jedzeniu: lista nazw (rdzeń + nazwa do pokazania). Liczymy różne rośliny w tygodniu (cel 30),
 * jak w badaniach nad różnorodnością diety. Rafinowane produkty (cukier, olej, biała mąka, biały ryż) się nie liczą.
 * Rozpoznajemy po nazwie wpisu, więc to dolna granica: potrawa z ukrytymi warzywami policzy się tylko za to, co widać w nazwie.
 */
const PLANTS: Array<[string, string]> = [
  // owoce
  ['jabłk', 'jabłko'], ['gruszk', 'gruszka'], ['banan', 'banan'], ['pomarańcz', 'pomarańcza'], ['mandaryn', 'mandarynka'],
  ['cytryn', 'cytryna'], ['limonk', 'limonka'], ['grejpfrut', 'grejpfrut'], ['kiwi', 'kiwi'], ['truskawk', 'truskawka'],
  ['malin', 'malina'], ['borówk', 'borówka'], ['jagod', 'jagoda'], ['czereśni', 'czereśnia'], ['wiśni', 'wiśnia'],
  ['śliwk', 'śliwka'], ['brzoskwini', 'brzoskwinia'], ['nektarynk', 'nektarynka'], ['morel', 'morela'], ['winogron', 'winogrona'],
  ['arbuz', 'arbuz'], ['melon', 'melon'], ['ananas', 'ananas'], ['mango', 'mango'], ['granat', 'granat'], ['daktyl', 'daktyl'],
  ['figi', 'figa'], ['żurawin', 'żurawina'], ['porzeczk', 'porzeczka'], ['agrest', 'agrest'], ['awokado', 'awokado'], ['oliwk', 'oliwka'],
  // warzywa
  ['pomidor', 'pomidor'], ['ogór', 'ogórek'], ['marchew', 'marchew'], ['papryk', 'papryka'], ['cebul', 'cebula'], ['czosnek', 'czosnek'],
  ['por\\b', 'por'], ['szczypior', 'szczypiorek'], ['dymk', 'dymka'], ['sałat', 'sałata'], ['rukol', 'rukola'], ['szpinak', 'szpinak'],
  ['jarmuż', 'jarmuż'], ['kapust', 'kapusta'], ['kapusta kiszon', 'kapusta kiszona'], ['brokuł', 'brokuł'], ['kalafior', 'kalafior'],
  ['brukselk', 'brukselka'], ['cukini', 'cukinia'], ['dyni', 'dynia'], ['bakłażan', 'bakłażan'], ['seler', 'seler'],
  ['pietruszk', 'pietruszka'], ['natk', 'natka pietruszki'], ['koper', 'koperek'], ['rzodkiew', 'rzodkiewka'], ['burak', 'burak'],
  ['szparag(?!ow)', 'szparagi'], ['fasolk', 'fasolka szparagowa'], ['groszek', 'groszek'], ['kukurydz', 'kukurydza'], ['batat', 'batat'],
  ['ziemniak', 'ziemniak'], ['pieczark', 'pieczarki'], ['grzyb', 'grzyby'], ['kiszon', 'kiszonki'], ['ogórki kiszon', 'ogórek kiszony'],
  // strączkowe, zboża pełne, orzechy, nasiona
  ['ciecierzyc', 'ciecierzyca'], ['soczewic', 'soczewica'], ['fasol(?!k)', 'fasola'], ['groch', 'groch'], ['edamame', 'edamame'],
  ['hummus', 'ciecierzyca'], ['tofu', 'soja'], ['sojow', 'soja'], ['płatki owsian', 'owies'], ['owsian', 'owies'], ['owsiank', 'owies'],
  ['kasz', 'kasza'], ['quinoa', 'quinoa'], ['komosa', 'quinoa'], ['gryk', 'gryka'], ['jęczmie', 'jęczmień'], ['żytni', 'żyto'],
  ['razow', 'zboże pełnoziarniste'], ['pełnoziarnist', 'zboże pełnoziarniste'], ['orzech', 'orzechy'], ['migdał', 'migdały'],
  ['pistacj', 'pistacje'], ['nerkowc', 'nerkowce'], ['pestk', 'pestki'], ['słonecznik', 'słonecznik'], ['sezam', 'sezam'],
  ['siemię', 'siemię lniane'], ['len\\b', 'siemię lniane'], ['chia', 'chia'], ['masło orzech', 'orzechy ziemne'], ['orzeszk', 'orzeszki ziemne'],
  // zioła i przyprawy
  ['bazyli', 'bazylia'], ['oregano', 'oregano'], ['tymianek', 'tymianek'], ['rozmaryn', 'rozmaryn'], ['mięt', 'mięta'], ['kolendr', 'kolendra'],
  ['imbir', 'imbir'], ['kurkum', 'kurkuma'], ['cynamon', 'cynamon'], ['curry', 'curry'], ['kakao', 'kakao'], ['miso', 'soja'],
];

const COMPILED = PLANTS.map(([stem, name]) => ({ regex: new RegExp(`(^|[^\\p{L}])${stem}`, 'iu'), name }));

/** Różne rośliny, które widać w nazwie jednego wpisu (bez powtórzeń). */
export function plantsInName(name: string): string[] {
  const found = new Set<string>();
  for (const { regex, name: plant } of COMPILED) if (regex.test(name)) found.add(plant);
  return [...found];
}

export const WEEKLY_PLANT_GOAL = 30;

/** Różne rośliny z listy nazw (np. wpisy tygodnia), posortowane alfabetycznie po polsku. */
export function countPlants(names: readonly string[]): string[] {
  const all = new Set<string>();
  for (const name of names) for (const plant of plantsInName(name)) all.add(plant);
  return [...all].sort((a, b) => a.localeCompare(b, 'pl'));
}
