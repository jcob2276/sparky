import Sheet from '../../ui/Sheet';

interface Props {
  open: boolean;
  onClose: () => void;
}

const METHODS: Array<{ title: string; how: string; limit: string }> = [
  {
    title: 'Białko na kilogram',
    how: 'Białko z dzisiejszych wpisów podzielone przez Twoją ostatnią zapisaną wagę.',
    limit: 'Stara waga zniekształca wynik, a szacunki ze zdjęć bywają dalekie od prawdy.',
  },
  {
    title: 'Cel błonnika',
    how: 'Zalecenie IOM: 14 g na każde 1000 kcal Twojego celu (2250 kcal to 32 g).',
    limit: 'Wiele etykiet i szacunków nie podaje błonnika. Wtedy widzisz „znane”, a nie pełną sumę.',
  },
  {
    title: 'Rośliny w tygodniu',
    how: 'Różne rośliny rozpoznane po nazwach wpisów od poniedziałku do niedzieli. Cel 30 pochodzi z badania American Gut Project (McDonald i in., 2018). Rafinowane produkty (cukier, olej, biała mąka) się nie liczą.',
    limit: 'To dolna granica: składniki ukryte w potrawie nie są w nazwie. Zioła liczą się jak warzywo.',
  },
  {
    title: 'Kolacja a głęboki sen',
    how: 'Noc po danym dniu to wpis Oury z następnej daty. Późna kolacja to ostatni wpis po 21:00. Porównuję średni głęboki sen w obu grupach z ostatnich 90 dni, od 5 nocy w każdej.',
    limit: 'Wynik jest „wzorcem” dopiero, gdy różnica przekracza Twoje zwykłe wahania z nocy na noc. To zależność, nie dowód przyczyny.',
  },
  {
    title: 'Podpowiedź masy sztuki',
    how: 'Typowa masa jednej sztuki jadalnej części według domowych porcji USDA, np. banan 118 g bez skórki.',
    limit: 'Dotyczy 12 popularnych produktów i milczy, gdy masa jest wielokrotnością jednej sztuki.',
  },
];

/** Skąd biorą się liczby na ekranie Jedzenie: wejścia, sposób liczenia i ograniczenia. */
export default function FoodMethodsSheet({ open, onClose }: Props) {
  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }} side="bottom" compact title="Jak to liczymy">
      <div className="space-y-4 pb-2">
        {METHODS.map((method) => (
          <section key={method.title} className="space-y-1">
            <h3 className="text-sm font-bold text-text-primary">{method.title}</h3>
            <p className="text-xs leading-snug text-text-secondary">{method.how}</p>
            <p className="text-2xs leading-snug text-text-muted">Ograniczenia: {method.limit}</p>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
