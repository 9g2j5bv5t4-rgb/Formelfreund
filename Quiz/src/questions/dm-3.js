// DiskMath Teil 3: 5.7 (Polynome als Funktionen), 5.8 (Endliche Körper), 5.9 (Fehlerkorrigierende Codes)
QUIZ.add('dm', [
  // ---------------- 5.7 Polynome als Funktionen ----------------
  { id: 'dm18-01', t: 'dm18', d: 1, k: 'sc',
    q: 'F ist ein Körper und $a(x) \\in F[x]$. Wann ist α ∈ F eine Nullstelle von a(x)?',
    o: ['genau dann, wenn $x - \\alpha$ das Polynom a(x) teilt', 'genau dann, wenn $x + \\alpha$ das Polynom a(x) teilt', 'genau dann, wenn a(x) irreduzibel ist', 'nur wenn deg a(x) ≥ 2'], a: 0,
    w: { 1: 'Vorzeichen: Aus a(α) = 0 folgt der Faktor x − α.', 2: 'Irreduzible Polynome vom Grad ≥ 2 haben gerade keine Nullstellen.', 3: 'Auch x − 3 hat eine Nullstelle.' },
    e: 'Lemma 5.29: Division mit Rest liefert a(x) = (x − α)·q(x) + r mit konstantem r. Einsetzen von α gibt a(α) = r. Also ist a(α) = 0 genau dann, wenn r = 0.',
    m: 'Nullstelle α ⟺ Linearfaktor x − α.', s: 'Skript DiskMath 5.7, Lemma 5.29' },

  { id: 'dm18-02', t: 'dm18', d: 1, k: 'sc', fix: true,
    q: 'Welche Nullstellen hat $a(x) = x^{3} + 2x + 3$ über GF(5)?',
    o: ['{2, 4}', '{1, 3}', '{0}', 'keine'], a: 0,
    w: { 1: 'a(1) = 6 ≡ 1 und a(3) = 36 ≡ 1.', 2: 'a(0) = 3.', 3: 'Einsetzen aller fünf Elemente zeigt zwei Nullstellen.' },
    e: 'Alle Werte durchgehen: a(0) = 3, a(1) = 1, a(2) = 15 ≡ 0, a(3) = 36 ≡ 1, a(4) = 75 ≡ 0. Tatsächlich ist $a(x) = (x - 2)(x - 4)^{2}$, die Nullstelle 4 ist doppelt.',
    m: 'Über einem endlichen Körper findet man Nullstellen durch Ausprobieren aller Elemente.', s: 'Skript DiskMath 5.7, Definition 5.33' },

  { id: 'dm18-03', t: 'dm18', d: 2, k: 'tf',
    q: 'Über einem Körper F gilt nach Korollar 5.30: Ein Polynom vom Grad 2 oder 3 ist genau dann irreduzibel, wenn es keine Nullstelle hat. Wahr oder falsch?',
    rows: [
      ['$x^{2} + 2$ ist über GF(5) irreduzibel.', true, 'Die Quadrate in GF(5) sind 0, 1, 4. Also wird nie −2 ≡ 3 erreicht, keine Nullstelle.'],
      ['$x^{2} + 1$ ist über GF(5) irreduzibel.', false, '2² + 1 = 5 ≡ 0. Es gilt x² + 1 = (x − 2)(x − 3).'],
      ['$x^{3} + x + 1$ ist über GF(2) irreduzibel.', true, 'Werte bei 0 und 1 sind beide 1. Grad 3, keine Nullstelle.'],
      ['$x^{4} + x^{2} + 1$ ist über GF(2) irreduzibel, weil es keine Nullstelle hat.', false, 'Für Grad 4 reicht das nicht: x⁴ + x² + 1 = (x² + x + 1)² über GF(2).']
    ],
    e: 'Ein reduzibles Polynom vom Grad 2 oder 3 hat immer einen Faktor vom Grad 1 und damit eine Nullstelle. Ab Grad 4 kann es in zwei quadratische Faktoren zerfallen, ohne eine Nullstelle zu haben.',
    m: 'Nullstellentest für Irreduzibilität nur bei Grad 2 und 3.', s: 'Skript DiskMath 5.7, Korollar 5.30' },

  { id: 'dm18-04', t: 'dm18', d: 2, k: 'sc',
    q: 'Wie viele Polynome a(x) über GF(5) mit $\\deg a \\le 2$ erfüllen a(0) = 1 und a(1) = 2?',
    o: ['5', '1', '25', 'keines'], a: 0,
    w: { 1: 'Eindeutig wäre es erst mit drei Werten (Lemma 5.32).', 2: 'Zwei Bedingungen legen zwei der drei Koeffizienten fest.' },
    e: 'Ein Polynom vom Grad ≤ 2 hat drei Koeffizienten. Zwei Werte legen nur zwei davon fest. Wählt man zusätzlich a(2) frei (5 Möglichkeiten), ist a(x) nach Lemma 5.32 jeweils eindeutig. Also 5 Polynome.',
    m: 'Grad ≤ d: genau d + 1 Werte legen das Polynom fest.', s: 'Skript DiskMath 5.7, Lemma 5.32' },

  { id: 'dm18-05', t: 'dm18', d: 2, k: 'sc',
    q: 'Welches Polynom vom Grad ≤ 2 über GF(5) erfüllt a(0) = 1, a(1) = 2 und a(2) = 0?',
    o: ['$x^{2} + 1$', '$x + 1$', '$2x^{2} + 1$', '$4x^{2} + 2x + 1$'], a: 0,
    w: { 1: 'x + 1 gibt bei 2 den Wert 3.', 2: '2 + 1 = 3 ≠ 2 bei x = 1.', 3: 'Bei x = 1: 4 + 2 + 1 = 7 ≡ 2, bei x = 2: 16 + 4 + 1 = 21 ≡ 1 ≠ 0.' },
    e: 'Probe: a(0) = 1, a(1) = 2, a(2) = 5 ≡ 0. Nach Lemma 5.32 gibt es genau ein solches Polynom.',
    m: 'Interpolationsaufgaben lassen sich durch Einsetzen schnell prüfen.', s: 'Skript DiskMath 5.7, Lemma 5.32' },

  { id: 'dm18-06', t: 'dm18', d: 3, k: 'sc',
    q: 'Das Polynom $x^{2} - 1$ hat in ℤ₈ die vier Nullstellen 1, 3, 5, 7. Warum widerspricht das nicht Theorem 5.31 (höchstens d Nullstellen)?',
    o: ['ℤ₈ ist kein Körper, das Theorem gilt dort nicht.', 'Theorem 5.31 zählt nur Nullstellen bis 4.', 'Nullstellen werden modulo 4 gezählt, also sind es nur zwei.', 'Das Polynom hat Grad 4, weil ℤ₈ vier Einheiten hat.'], a: 0,
    w: { 1: 'Eine solche Einschränkung gibt es nicht.', 2: '3 und 7 sind verschiedene Elemente von ℤ₈.', 3: 'Der Grad hängt nicht vom Ring ab.' },
    e: 'Der Beweis von Theorem 5.31 braucht Lemma 5.29 und Nullteilerfreiheit. In ℤ₈ gilt zum Beispiel (x − 1)(x + 1) = x² − 1, aber auch (x − 3)(x + 3) = x² − 9 = x² − 1. Die Faktorisierung ist nicht eindeutig, weil 2 · 4 = 0 ist.',
    m: 'Höchstens d Nullstellen gilt über Körpern (allgemein über Integritätsbereichen), nicht in ℤₘ für zusammengesetztes m.', s: 'Skript DiskMath 5.7, Theorem 5.31' },

  { id: 'dm18-07', t: 'dm18', d: 3, k: 'tf',
    q: 'F ist ein Körper. Wahr oder falsch?',
    rows: [
      ['Zwei Polynome vom Grad ≤ d, die an d + 1 Stellen übereinstimmen, sind gleich.', true, 'Ihre Differenz hat Grad ≤ d und d + 1 Nullstellen, ist also das Nullpolynom.'],
      ['Über GF(p) ist jede Funktion GF(p) → GF(p) durch ein Polynom vom Grad ≤ p − 1 darstellbar.', true, 'Lagrange-Interpolation durch alle p Werte.'],
      ['Über GF(p) sind $x^{p}$ und $x$ als Polynome gleich.', false, 'Als Funktionen sind sie gleich (kleiner Fermat), als Polynome nicht: Sie haben verschiedene Grade.'],
      ['Über GF(p) ist jedes Element eine Nullstelle von $x^{p} - x$.', true, 'Kleiner Fermat: $\\alpha^{p} = \\alpha$. Das sind p Nullstellen bei Grad p, also genau so viele wie erlaubt.']
    ],
    e: 'Polynom und Polynomfunktion sind verschieden: Über einem endlichen Körper gibt es unendlich viele Polynome, aber nur endlich viele Funktionen.',
    m: 'Gleich als Funktion heisst nicht gleich als Polynom.', s: 'Skript DiskMath 5.7, Lemma 5.32' },

  { id: 'dm18-w1', t: 'dm18', d: 2, k: 'w',
    q: 'Bestimme das Polynom a(x) vom Grad ≤ 2 über GF(7) mit a(1) = 2, a(2) = 3 und a(3) = 0. Gib die Koeffizienten $(a_{0}, a_{1}, a_{2})$ an.',
    hint: 'Ansatz $a_{0} + a_{1}x + a_{2}x^{2}$ und drei Gleichungen modulo 7, oder Lagrange-Formel.',
    ans: { k: 'vec', v: [4, 0, 5], ph: 'a₀, a₁, a₂' },
    sol: [
      'Gleichungen: $a_{0} + a_{1} + a_{2} = 2$, $a_{0} + 2a_{1} + 4a_{2} = 3$, $a_{0} + 3a_{1} + 9a_{2} \\equiv a_{0} + 3a_{1} + 2a_{2} = 0$ (mod 7).',
      'Zweite minus erste: $a_{1} + 3a_{2} = 1$. Dritte minus zweite: $a_{1} - 2a_{2} = -3$, also $a_{1} + 5a_{2} = 4$.',
      'Subtrahieren: $2a_{2} = 3$. Das Inverse von 2 modulo 7 ist 4, also $a_{2} = 12 \\equiv 5$.',
      'Dann $a_{1} = 1 - 15 = -14 \\equiv 0$ und $a_{0} = 2 - 0 - 5 = -3 \\equiv 4$.',
      'Probe: a(1) = 9 ≡ 2, a(2) = 24 ≡ 3, a(3) = 49 ≡ 0.'
    ],
    res: '$a(x) = 5x^{2} + 4$, also (4, 0, 5).',
    m: 'Division modulo p heisst: mit dem Inversen multiplizieren.', s: 'Skript DiskMath 5.7, Lemma 5.32' },

  { id: 'dm18-w2', t: 'dm18', d: 3, k: 'w',
    q: 'Zeige: Ist F ein Körper und a(x) ∈ F[x] vom Grad d ≥ 1, dann hat a(x) höchstens d Nullstellen. Wo genau wird gebraucht, dass F ein Körper ist?',
    sol: [
      'Angenommen, a(x) hat e > d verschiedene Nullstellen $\\alpha_{1}, \\ldots, \\alpha_{e}$.',
      'Nach Lemma 5.29 teilt $x - \\alpha_{1}$ das Polynom a(x): $a(x) = (x - \\alpha_{1}) q_{1}(x)$.',
      'Für i ≥ 2 gilt $0 = a(\\alpha_{i}) = (\\alpha_{i} - \\alpha_{1}) q_{1}(\\alpha_{i})$. Weil $\\alpha_{i} - \\alpha_{1} \\ne 0$ und F nullteilerfrei ist, folgt $q_{1}(\\alpha_{i}) = 0$.',
      'Induktiv teilt $\\prod_{i=1}^{e} (x - \\alpha_{i})$ das Polynom a(x). Dieses Produkt hat Grad e > d, Widerspruch zu deg a = d.',
      'Körper wird zweimal gebraucht: für die Division mit Rest durch x − α (Lemma 5.29) und für die Nullteilerfreiheit im dritten Schritt. In ℤ₈ scheitert genau das.'
    ],
    res: 'Widerspruch über das Produkt der Linearfaktoren. Benötigt: Division mit Rest und keine Nullteiler.',
    m: 'Nullteilerfreiheit ist der Kern des Arguments.', s: 'Skript DiskMath 5.7, Theorem 5.31' },

  // ---------------- 5.8 Endliche Körper ----------------
  { id: 'dm19-01', t: 'dm19', d: 1, k: 'sc', fix: true,
    q: 'Wie viele Elemente hat $GF(3)[x]_{m(x)}$, wenn m(x) Grad 4 hat?',
    o: ['81', '12', '64', '27'], a: 0,
    w: { 1: 'Das wäre 3 · 4. Es sind aber 4 freie Koeffizienten mit je 3 Werten.', 2: 'Das wäre 4³.', 3: 'Das sind die Polynome vom Grad ≤ 2.' },
    e: 'Reste modulo m(x) sind genau die Polynome vom Grad < 4. Jeder der 4 Koeffizienten hat 3 Möglichkeiten: $3^{4} = 81$.',
    m: '$|F[x]_{m(x)}| = q^{d}$ für |F| = q und deg m = d.', s: 'Skript DiskMath 5.8, Lemma 5.34' },

  { id: 'dm19-02', t: 'dm19', d: 1, k: 'sc',
    q: 'Wann ist $F[x]_{m(x)}$ ein Körper?',
    o: ['genau dann, wenn m(x) irreduzibel ist', 'genau dann, wenn m(x) monisch ist', 'immer, wenn F ein Körper ist', 'genau dann, wenn m(x) eine Nullstelle hat'], a: 0,
    w: { 1: 'Monisch heisst nur Leitkoeffizient 1.', 2: 'GF(2)[x] modulo x² + 1 ist kein Körper.', 3: 'Dann ist m(x) gerade reduzibel (ab Grad 2).' },
    e: 'Theorem 5.37, analog zu „ℤₘ ist ein Körper genau dann, wenn m prim ist“. Irreduzibel heisst ggT(a(x), m(x)) = 1 für jedes a ≠ 0 mit kleinerem Grad, also ist jedes a invertierbar.',
    m: 'Irreduzibel bei Polynomen entspricht prim bei Zahlen.', s: 'Skript DiskMath 5.8, Theorem 5.37' },

  { id: 'dm19-03', t: 'dm19', d: 2, k: 'sc',
    q: 'In $GF(2)[x]_{x^{2} + x + 1}$ (dem Körper GF(4)): Was ist $x \\cdot (x + 1)$?',
    o: ['1', '$x^{2} + x$', '0', '$x$'], a: 0,
    w: { 1: 'Noch nicht reduziert.', 2: 'GF(4) ist ein Körper, also nullteilerfrei.' },
    e: '$x(x + 1) = x^{2} + x$. Modulo $x^{2} + x + 1$ gilt $x^{2} = x + 1$ (in GF(2) ist −1 = 1). Also $x^{2} + x = (x + 1) + x = 1$. Damit sind x und x + 1 zueinander invers.',
    m: 'Reduktion: den Leitterm durch den Rest von m(x) ersetzen.', s: 'Skript DiskMath 5.8, Example 5.63' },

  { id: 'dm19-04', t: 'dm19', d: 2, k: 'sc',
    q: 'Im Körper $GF(2)[x]_{x^{3} + x + 1}$: Was ist das multiplikative Inverse von x?',
    o: ['$x^{2} + 1$', '$x^{2}$', '$x + 1$', '$x^{2} + x + 1$'], a: 0,
    w: { 1: 'x · x² = x³ = x + 1 ≠ 1.', 2: 'x(x + 1) = x² + x ≠ 1.', 3: 'x(x² + x + 1) = x³ + x² + x = x² + 1 ≠ 1.' },
    e: '$x(x^{2} + 1) = x^{3} + x$. Wegen $x^{3} = x + 1$ ist das $(x + 1) + x = 1$.',
    m: 'In GF(2) gilt a + a = 0.', s: 'Skript DiskMath 5.8, Example 5.64' },

  { id: 'dm19-05', t: 'dm19', d: 2, k: 'mc',
    q: 'Für welche q gibt es einen Körper mit genau q Elementen? Wähle alle.',
    o: ['6', '9', '12', '16', '25', '100', '128'], a: [1, 3, 4, 6],
    w: { 0: '6 = 2 · 3, keine Primzahlpotenz.', 2: '12 = 4 · 3.', 5: '100 = 2² · 5².' },
    e: 'Theorem 5.39: Ein endlicher Körper mit q Elementen existiert genau dann, wenn q eine Primzahlpotenz ist. 9 = 3², 16 = 2⁴, 25 = 5², 128 = 2⁷.',
    m: '$q = p^{d}$, gebaut als $GF(p)[x]_{m(x)}$ mit irreduziblem m vom Grad d.', s: 'Skript DiskMath 5.8, Theoreme 5.38 und 5.39' },

  { id: 'dm19-06', t: 'dm19', d: 2, k: 'tf',
    q: 'Wahr oder falsch?',
    rows: [
      ['$\\R[x]_{x^{2} + 1}$ ist ein Körper, der sich wie ℂ verhält.', true, 'x² + 1 hat keine reelle Nullstelle, ist also irreduzibel. x spielt die Rolle von i, denn x² ≡ −1.'],
      ['$GF(2)[x]_{x^{2} + 1}$ ist ein Körper.', false, 'x² + 1 = (x + 1)² über GF(2), also ist (x + 1)·(x + 1) ≡ 0 ein Nullteiler.'],
      ['$GF(3)[x]_{x^{2} + 1}$ ist ein Körper mit 9 Elementen.', true, '0² + 1 = 1, 1² + 1 = 2, 2² + 1 = 5 ≡ 2: keine Nullstelle, Grad 2, also irreduzibel.'],
      ['In $GF(2)[x]_{x^{2} + 1}$ ist x invertierbar.', true, 'x · x = x² ≡ 1. Nicht jedes Element ist invertierbar, x aber schon (ggT(x, x² + 1) = 1).']
    ],
    e: 'Lemma 5.36: a(x) ist modulo m(x) genau dann invertierbar, wenn ggT(a(x), m(x)) = 1. Theorem 5.37 ist der Spezialfall, dass das für alle a ≠ 0 gilt.',
    m: 'Invertierbar modulo m(x) ⟺ ggT mit m(x) ist 1.', s: 'Skript DiskMath 5.8, Lemma 5.36, Theorem 5.37' },

  { id: 'dm19-07', t: 'dm19', d: 3, k: 'sc',
    q: 'Die multiplikative Gruppe von GF(9) ist zyklisch (Theorem 5.40). Wie viele Elemente von GF(9) sind Erzeuger dieser Gruppe?',
    o: ['4', '8', '2', '6'], a: 0,
    w: { 1: 'So viele Elemente hat GF(9)* insgesamt.', 3: 'Das wäre φ(9). Die Gruppe hat aber Ordnung 8.' },
    e: 'GF(9)* hat 8 Elemente und ist zyklisch, also isomorph zu ⟨ℤ₈; ⊕⟩. Dort sind genau die zu 8 teilerfremden Elemente Erzeuger: φ(8) = 4.',
    m: 'Zyklische Gruppe der Ordnung n hat φ(n) Erzeuger.', s: 'Skript DiskMath 5.8, Theorem 5.40, verbunden mit 5.3' },

  { id: 'dm19-08', t: 'dm19', d: 3, k: 'sc',
    q: 'In $GF(2)[x]_{x^{3} + x + 1}$: Welches Element ist $\\frac{x + 1}{x^{2} + 1}$, also $(x + 1) \\cdot (x^{2} + 1)^{-1}$?',
    o: ['$x^{2} + x$', '$x + 1$', '$x^{2}$', '$x^{2} + x + 1$'], a: 0,
    w: { 1: 'Das wäre die Division durch 1.', 2: 'Prüfe: x² · (x² + 1) = x⁴ + x² = x ≠ x + 1.', 3: 'Prüfe: (x² + x + 1)(x² + 1) = x² ≠ x + 1.' },
    e: 'Aus $x(x^{2} + 1) = 1$ folgt $(x^{2} + 1)^{-1} = x$. Also ist das Ergebnis $(x + 1) x = x^{2} + x$. Probe: $(x^{2} + x)(x^{2} + 1) = x^{4} + x^{3} + x^{2} + x$, mit $x^{3} = x + 1$ und $x^{4} = x^{2} + x$ ergibt das $x + 1$.',
    m: 'Erst das Inverse suchen, dann multiplizieren. Am Schluss mit der Probe kontrollieren.', s: 'Skript DiskMath 5.8, Lemma 5.36' },

  { id: 'dm19-w1', t: 'dm19', d: 2, k: 'w',
    q: 'Zeige, dass $GF(3)[x]_{x^{2} + 1}$ ein Körper ist, und berechne das Inverse von x + 1 darin. Gib es als $(b_{0}, b_{1})$ für $b_{0} + b_{1}x$ an.',
    hint: 'Ansatz (x + 1)(b₁x + b₀) ≡ 1 und $x^{2} \\equiv -1$.',
    ans: { k: 'vec', v: [2, 1], ph: 'b₀, b₁' },
    sol: [
      'x² + 1 hat über GF(3) keine Nullstelle: Werte 1, 2, 2 bei 0, 1, 2. Bei Grad 2 heisst das irreduzibel (Korollar 5.30), also ist der Ring ein Körper (Theorem 5.37).',
      'Ansatz: $(x + 1)(b_{1}x + b_{0}) = b_{1}x^{2} + (b_{0} + b_{1})x + b_{0}$.',
      'Mit $x^{2} \\equiv -1$: $(b_{0} - b_{1}) + (b_{0} + b_{1})x$.',
      'Gleich 1 setzen: $b_{0} + b_{1} = 0$ und $b_{0} - b_{1} = 1$. Also $2b_{0} = 1$, das heisst $b_{0} = 2$ (denn 2 · 2 = 4 ≡ 1), und $b_{1} = -2 \\equiv 1$.',
      'Probe: $(x + 1)(x + 2) = x^{2} + 3x + 2 \\equiv x^{2} + 2 \\equiv -1 + 2 = 1$.'
    ],
    res: '$(x + 1)^{-1} = x + 2$, also (2, 1).',
    m: 'Irreduzibilität bei Grad 2 oder 3: Nullstellen ausschliessen.', s: 'Skript DiskMath 5.8, Theorem 5.37' },

  { id: 'dm19-w2', t: 'dm19', d: 3, k: 'w',
    q: 'Im Körper $GF(2)[x]_{x^{3} + x + 1}$: Berechne alle Potenzen $x^{0}, x^{1}, \\ldots, x^{7}$. Folgere, dass x die multiplikative Gruppe erzeugt, und bestimme damit $(x^{2} + x + 1)^{-1}$. Gib die Ordnung von x ein.',
    hint: 'Jedes Mal mit x multiplizieren und $x^{3}$ durch x + 1 ersetzen.',
    ans: { k: 'num', v: 7 },
    sol: [
      '$x^{0} = 1$, $x^{1} = x$, $x^{2} = x^{2}$, $x^{3} = x + 1$.',
      '$x^{4} = x^{2} + x$, $x^{5} = x^{3} + x^{2} = x^{2} + x + 1$, $x^{6} = x^{3} + x^{2} + x = x^{2} + 1$, $x^{7} = x^{3} + x = 1$.',
      'Die Potenzen $x^{0}, \\ldots, x^{6}$ sind alle 7 verschiedenen Elemente ≠ 0. Also hat x Ordnung 7 und erzeugt GF(8)*.',
      'Weil 7 prim ist, wäre das auch ohne Rechnung klar: Jedes Element ≠ 1 hat Ordnung 7 (Lagrange).',
      'Inverses: $x^{2} + x + 1 = x^{5}$, also ist das Inverse $x^{7-5} = x^{2}$. Probe: $x^{2}(x^{2} + x + 1) = x^{4} + x^{3} + x^{2} = (x^{2} + x) + (x + 1) + x^{2} = 1$.'
    ],
    res: 'Ordnung 7. $(x^{2} + x + 1)^{-1} = x^{2}$.',
    m: 'Mit einem Erzeuger wird Multiplikation zur Addition der Exponenten modulo q − 1.', s: 'Skript DiskMath 5.8, Theorem 5.40' },

  // ---------------- 5.9 Fehlerkorrigierende Codes ----------------
  { id: 'dm20-01', t: 'dm20', d: 1, k: 'sc', fix: true,
    q: 'Wie gross ist die Hamming-Distanz zwischen 10110 und 11100?',
    o: ['2', '3', '1', '4'], a: 0,
    e: 'Stellenweise vergleichen: 1=1, 0≠1, 1=1, 1≠0, 0=0. Zwei Stellen unterscheiden sich.',
    m: 'Hamming-Distanz = Anzahl verschiedener Stellen.', s: 'Skript DiskMath 5.9, Definition 5.37' },

  { id: 'dm20-02', t: 'dm20', d: 1, k: 'sc', fix: true,
    q: 'Ein Code hat Minimaldistanz d = 5. Wie viele Fehler kann er sicher korrigieren?',
    o: ['2', '1', '4', '5'], a: 0,
    w: { 1: 'Es geht mehr: 2 · 2 + 1 = 5.', 2: 'Bei 3 Fehlern könnte das empfangene Wort näher an einem anderen Codewort liegen.' },
    e: 'Theorem 5.41: t-fehlerkorrigierend ⟺ d ≥ 2t + 1. Mit d = 5 ist t = 2 das grösste mögliche t.',
    m: '$t = \\lfloor (d - 1)/2 \\rfloor$.', s: 'Skript DiskMath 5.9, Theorem 5.41' },

  { id: 'dm20-03', t: 'dm20', d: 2, k: 'sc',
    q: 'Wie gross ist die Minimaldistanz des Codes {00000, 11100, 00111, 11011}, und wie viele Fehler korrigiert er?',
    o: ['d = 3, t = 1', 'd = 4, t = 2', 'd = 2, t = 1', 'd = 3, t = 2'], a: 0,
    w: { 1: 'Nur zwei Paare haben Distanz 4.', 2: 'Kein Paar hat Distanz 2.', 3: '2 · 2 + 1 = 5 > 3.' },
    e: 'Distanzen: 00000–11100: 3, 00000–00111: 3, 00000–11011: 4, 11100–00111: 4, 11100–11011: 3, 00111–11011: 3. Minimum 3, also t = 1.',
    m: 'd_min ist das Minimum über alle Paare, nicht nur über Paare mit dem Nullwort.', s: 'Skript DiskMath 5.9, Example 5.66' },

  { id: 'dm20-04', t: 'dm20', d: 2, k: 'sc',
    q: 'Ein Polynomcode über GF(q) codiert k Informationssymbole als Werte von a(x) an n verschiedenen Stellen. Welche Minimaldistanz hat er?',
    o: ['n − k + 1', 'n − k', 'k + 1', '2k − 1'], a: 0,
    w: { 1: 'Um eins zu klein: Zwei verschiedene Polynome vom Grad ≤ k − 1 stimmen an höchstens k − 1 Stellen überein.' },
    e: 'Theorem 5.42: a(x) hat Grad ≤ k − 1 und ist durch k Werte bestimmt. Zwei verschiedene Codewörter stimmen also an höchstens k − 1 Stellen überein und unterscheiden sich an mindestens n − (k − 1) Stellen.',
    m: 'Polynomcode: d = n − k + 1.', s: 'Skript DiskMath 5.9, Theorem 5.42' },

  { id: 'dm20-05', t: 'dm20', d: 2, k: 'sc',
    q: 'Über GF(5) mit Stellen 0, 1, 2, 3, 4 und k = 2 wird die Information $(a_{0}, a_{1}) = (2, 3)$ als Werte von $a(x) = 2 + 3x$ codiert. Welches Codewort entsteht?',
    o: ['(2, 0, 3, 1, 4)', '(2, 5, 8, 11, 14)', '(2, 3, 4, 0, 1)', '(3, 0, 2, 4, 1)'], a: 0,
    w: { 1: 'Noch modulo 5 reduzieren.', 2: 'Das wäre 2 + x.', 3: 'Das wäre 3 + 2x.' },
    e: 'a(0) = 2, a(1) = 5 ≡ 0, a(2) = 8 ≡ 3, a(3) = 11 ≡ 1, a(4) = 14 ≡ 4.',
    m: 'Codieren heisst auswerten.', s: 'Skript DiskMath 5.9, Theorem 5.42' },

  { id: 'dm20-06', t: 'dm20', d: 2, k: 'tf',
    q: 'Wahr oder falsch?',
    rows: [
      ['Ein Code mit d = 4 korrigiert 2 Fehler.', false, '2 · 2 + 1 = 5 > 4. Er korrigiert nur 1 Fehler.'],
      ['Ein (n, k)-Code über einem Alphabet mit q Symbolen hat $q^{k}$ Codewörter.', true, 'Definition 5.36. E ist injektiv auf $A^{k}$.'],
      ['Die CD verwendet einen (32, 28)-Code über GF(2⁸) mit Minimaldistanz 5.', true, '32 − 28 + 1 = 5, also t = 2 pro Block.'],
      ['Ein Polynomcode über GF(q) kann beliebig lange Codewörter haben.', false, 'Man braucht n verschiedene Stellen in GF(q), also n ≤ q.']
    ],
    e: 'Polynomcodes erreichen d = n − k + 1, sind aber durch die Körpergrösse beschränkt. Darum nimmt man grosse Körper wie GF(2⁸).',
    m: 'n ≤ q bei Polynomcodes.', s: 'Skript DiskMath 5.9, Theorem 5.42, Example 5.68' },

  { id: 'dm20-07', t: 'dm20', d: 3, k: 'sc',
    q: 'Über GF(5) (Stellen 0 bis 4, k = 2) wird (2, 0, 3, 2, 4) empfangen. Höchstens ein Symbol ist falsch. Welche Information wurde gesendet?',
    o: ['(2, 3)', '(2, 2)', '(0, 4)', 'nicht eindeutig bestimmbar'], a: 0,
    w: { 1: '2 + 2x ergibt (2, 4, 1, 3, 0) und passt nur an einer Stelle.', 2: '4x ergibt (0, 4, 3, 2, 1) und passt nur an zwei Stellen.', 3: 'd = 5 − 2 + 1 = 4 ≥ 3, also wird ein Fehler korrigiert.' },
    e: '2 + 3x ergibt (2, 0, 3, 1, 4) und stimmt an vier Stellen mit dem Empfang überein, nur Stelle 3 ist falsch. Zwei verschiedene Geraden stimmen an höchstens einer Stelle überein, also passt keine andere Gerade an vier Stellen.',
    m: 'Decodieren: das Polynom suchen, das an den meisten Stellen passt.', s: 'Skript DiskMath 5.9, Theoreme 5.41 und 5.42' },

  { id: 'dm20-08', t: 'dm20', d: 3, k: 'tf',
    q: 'C ist ein Code mit Minimaldistanz d. Wahr oder falsch?',
    rows: [
      ['Ist d = 2t, so gibt es ein Wort, das von zwei Codewörtern jeweils Distanz ≤ t hat.', true, 'Auf halbem Weg zwischen zwei Codewörtern mit Distanz 2t. Genau das nutzt die Richtung ⟹ von Theorem 5.41.'],
      ['Bei d = 2 bemerkt man jeden Einzelfehler, kann ihn aber nicht korrigieren.', true, 'Ein Fehler führt nie zu einem anderen Codewort, aber das Wort kann zu zwei Codewörtern Distanz 1 haben.'],
      ['Ein (n, k)-Polynomcode über GF(2⁸) ergibt einen binären (8n, 8k)-Code mit Minimaldistanz mindestens n − k + 1.', true, 'Verschiedene Bytes unterscheiden sich in mindestens einem Bit.'],
      ['Verdoppelt man jedes Bit eines Codes mit Minimaldistanz d, ist die neue Minimaldistanz d + 2.', false, 'Jede abweichende Stelle zählt doppelt: neue Minimaldistanz 2d.']
    ],
    e: 'Die Minimaldistanz ist die eine Zahl, die bestimmt, wie viele Fehler sich korrigieren lassen.',
    m: 'd ≥ 2t + 1 zum Korrigieren. d ≥ s + 1, um s Fehler zu bemerken.', s: 'Skript DiskMath 5.9, Theorem 5.41' },

  { id: 'dm20-w1', t: 'dm20', d: 2, k: 'w',
    q: 'Polynomcode über GF(7), Stellen 0, 1, 2, 3, 4, k = 2. Empfangen wird (3, 5, 0, 6, 4), höchstens ein Symbol ist falsch. Bestimme die gesendete Information $(a_{0}, a_{1})$ mit $a(x) = a_{0} + a_{1}x$.',
    hint: 'Zwei Werte legen eine Gerade fest. Probiere Paare, bis die Gerade an mindestens vier Stellen passt.',
    ans: { k: 'vec', v: [3, 2], ph: 'a₀, a₁' },
    sol: [
      'd = n − k + 1 = 4 ≥ 3, also ist t = 1 korrigierbar und die Lösung eindeutig.',
      'Aus a(0) = 3 und a(1) = 5 folgt $a_{0} = 3$, $a_{1} = 2$.',
      'Prüfen: a(2) = 7 ≡ 0 ✓, a(3) = 9 ≡ 2 ✗ (empfangen 6), a(4) = 11 ≡ 4 ✓.',
      'Vier von fünf Stellen passen, nur Stelle 3 ist falsch. Gesendet war (3, 5, 0, 2, 4).'
    ],
    res: '$(a_{0}, a_{1}) = (3, 2)$.',
    m: 'Bei einem Fehler unter n Stellen passt das richtige Polynom an n − 1 Stellen.', s: 'Skript DiskMath 5.9, Theorem 5.42' },

  { id: 'dm20-w2', t: 'dm20', d: 3, k: 'w',
    q: 'Beweise beide Richtungen von Theorem 5.41: Ein Code mit Minimaldistanz d ist genau dann t-fehlerkorrigierend, wenn d ≥ 2t + 1. Für welches grösste t ist ein (12, 4)-Polynomcode über GF(13) t-fehlerkorrigierend?',
    ans: { k: 'num', v: 4 },
    sol: [
      '(⇐) Sei d ≥ 2t + 1. Hätte ein Wort r Distanz ≤ t zu zwei Codewörtern c und c′, dann wäre nach der Dreiecksungleichung d(c, c′) ≤ 2t < d. Widerspruch. Also ist das nächste Codewort eindeutig, und D decodiert dorthin.',
      '(⟹) Sei d ≤ 2t, also gibt es c ≠ c′ mit Distanz ≤ 2t. Ändere c an der Hälfte dieser Stellen (höchstens t) in Richtung c′. Das Wort r hat Distanz ≤ t zu beiden. D kann nicht beide Informationen liefern.',
      'Polynomcode: d = n − k + 1 = 12 − 4 + 1 = 9.',
      'Grösstes t mit 2t + 1 ≤ 9 ist t = 4.'
    ],
    res: 'Theorem bewiesen über die Dreiecksungleichung bzw. ein Wort in der Mitte. Der (12, 4)-Code korrigiert t = 4 Fehler.',
    m: 'Kugeln mit Radius t um die Codewörter dürfen sich nicht schneiden.', s: 'Skript DiskMath 5.9, Theoreme 5.41 und 5.42' }
]);
