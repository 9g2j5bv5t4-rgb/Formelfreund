// AlgoDat Teil 3: 12 (Minimale Spannbäume, Union-Find, amortisierte Analyse)
QUIZ.add('ad', [
  // ---------------- 12.1–12.5 Spannbäume, Prim, Kruskal ----------------
  { id: 'ad16-01', t: 'ad16', d: 1, k: 'sc', fix: true,
    q: 'Ein zusammenhängender Graph hat n = 10 Knoten und m = 25 Kanten. Wie viele Kanten hat jeder seiner Spannbäume?',
    o: ['9', '10', '25', '15'], a: 0,
    w: { 1: 'Mit n Kanten entsteht ein Kreis.', 2: 'Ein Spannbaum lässt Kanten weg.', 3: 'Das ist m − n.' },
    e: 'Theorem 12.5 (ii): Ein Baum mit n Knoten ist zusammenhängend und hat genau n − 1 Kanten. Das gilt für jeden Spannbaum, nicht nur für den minimalen.',
    m: 'Baum mit n Knoten ⟺ zusammenhängend mit n − 1 Kanten.', s: 'Skript AuD 12.2, Theorem 12.5' },

  { id: 'ad16-02', t: 'ad16', d: 1, k: 'sc',
    q: 'Welche Regel garantiert, dass die Kante, die Prim in jedem Schritt wählt, zum MST gehört?',
    o: ['Schnittregel: Die günstigste Kante eines Schnitts liegt im MST.', 'Kreisregel: Die günstigste Kante eines Kreises liegt im MST.', 'Dreiecksungleichung', 'Die Kante liegt auf einem kürzesten Weg von s.'], a: 0,
    w: { 1: 'Die Kreisregel sagt: Die teuerste Kante eines Kreises liegt nicht im MST.', 3: 'Prim sucht keine kürzesten Wege. Das wäre Dijkstra.' },
    e: 'Prim hält eine Knotenmenge S und nimmt die günstigste Kante des S-Schnitts. Nach Theorem 12.8 gehört sie zum MST. Kruskal begründet man dagegen mit der Kreisregel (Theorem 12.9).',
    m: 'Prim: Schnittregel. Kruskal: Kreisregel.', s: 'Skript AuD 12.3–12.4, Theoreme 12.8 und 12.10' },

  { id: 'ad16-03', t: 'ad16', d: 2, k: 'sc', fix: true,
    q: 'Ungerichteter Graph mit Kanten a–b (4), a–c (1), b–c (3), b–d (2), c–d (5), c–e (7), d–e (6), d–f (8), e–f (9). Welches Gesamtgewicht hat der MST?',
    o: ['20', '18', '21', '24'], a: 0,
    w: { 1: '18 = 1 + 2 + 3 + 4 + 8. Aber a–b schliesst den Kreis a–c–b, und e wäre nicht angeschlossen.' },
    e: 'Kruskal: a–c (1) ✓, b–d (2) ✓, b–c (3) ✓, a–b (4) schliesst den Kreis a–c–b ✗, c–d (5) Kreis ✗, d–e (6) ✓, c–e (7) Kreis ✗, d–f (8) ✓. Summe 1 + 2 + 3 + 6 + 8 = 20.',
    m: 'Kruskal: sortieren, jede Kante nehmen, die keinen Kreis schliesst.', s: 'Skript AuD 12.5' },

  { id: 'ad16-04', t: 'ad16', d: 2, k: 'sc',
    q: 'Gleicher Graph: a–b (4), a–c (1), b–c (3), b–d (2), c–d (5), c–e (7), d–e (6), d–f (8), e–f (9). Prim startet in a. Welche Kante kommt als **dritte** hinzu?',
    o: ['b–d', 'b–c', 'a–b', 'd–e'], a: 0,
    w: { 1: 'Das ist die zweite Kante.', 2: 'Nach a–c ist c–b (3) günstiger als a–b (4).', 3: 'Das ist die vierte.' },
    e: 'S = {a}: günstigste Schnittkante a–c (1). S = {a, c}: b–c (3). S = {a, b, c}: b–d (2). Danach d–e (6), dann d–f (8). Prim wählt global nicht aufsteigend: die 3 kommt vor der 2, weil b–d erst nach Aufnahme von b im Schnitt liegt.',
    m: 'Prim betrachtet nur Kanten, die S verlassen.', s: 'Skript AuD 12.4' },

  { id: 'ad16-05', t: 'ad16', d: 2, k: 'tf',
    q: 'G = (V, E) ist ein Graph mit n Knoten und m Kanten. Wahr oder falsch?',
    rows: [
      ['Ist G azyklisch mit m = n − 1, so ist G ein Baum.', true, 'Theorem 12.5 (iii).'],
      ['Ist G zusammenhängend mit m = n − 1, so ist G ein Baum.', true, 'Theorem 12.5 (ii).'],
      ['Hat G genau n − 1 Kanten, so ist G ein Baum.', false, 'Ein Dreieck plus ein isolierter Knoten: n = 4, m = 3, aber weder zusammenhängend noch azyklisch.'],
      ['In einem Baum gibt es zwischen je zwei Knoten genau einen Pfad.', true, 'Theorem 12.5 (v). Zwei verschiedene Pfade ergäben einen Kreis.'],
      ['Entfernt man aus einem Baum eine Kante, bleibt er zusammenhängend.', false, 'Bäume sind minimal zusammenhängend (vi): Jede Kante ist eine Brücke.']
    ],
    e: 'Von den drei Eigenschaften zusammenhängend, azyklisch und m = n − 1 genügen je zwei.',
    m: 'Zwei von drei: zusammenhängend, azyklisch, n − 1 Kanten.', s: 'Skript AuD 12.2, Theorem 12.5' },

  { id: 'ad16-06', t: 'ad16', d: 2, k: 'sc',
    q: 'Prim mit Prioritätswarteschlange sieht fast aus wie Dijkstra. Was ist der Unterschied in der Update-Zeile für einen Nachbarn v des neu aufgenommenen Knotens v*?',
    o: ['Prim: d[v] = min(d[v], w(v*, v)). Dijkstra: d[v] = min(d[v], d[v*] + c(v*, v)).', 'Prim: d[v] = d[v*] + w(v*, v). Dijkstra: d[v] = w(v*, v).', 'Prim nimmt das Maximum statt des Minimums.', 'Es gibt keinen Unterschied, beide berechnen dasselbe.'], a: 0,
    w: { 1: 'Genau vertauscht.', 2: 'Prim sucht einen minimalen Baum.', 3: 'Der kürzeste-Wege-Baum ist im Allgemeinen kein MST.' },
    e: 'Beim MST zählt nur das Gewicht der neuen Kante, nicht die Länge des bisherigen Weges. Die Laufzeit ist trotzdem dieselbe: n-mal extractMin, höchstens m-mal decreaseKey, also O((m + n) log n).',
    m: 'Prim: Schlüssel = Gewicht einer Kante. Dijkstra: Schlüssel = Weglänge.', s: 'Skript AuD 12.4, Theorem 12.11' },

  { id: 'ad16-07', t: 'ad16', d: 3, k: 'tf',
    q: 'G ist zusammenhängend, alle Kantengewichte sind positiv und paarweise verschieden. Wahr oder falsch?',
    rows: [
      ['Der MST ist eindeutig.', true, 'Korollar 12.6.'],
      ['Die günstigste Kante von G liegt immer im MST.', true, 'Schnittregel mit S = {u} für einen Endpunkt u dieser Kante.'],
      ['Die teuerste Kante von G liegt nie im MST.', false, 'Nur wenn sie auf einem Kreis liegt. Eine teure Brücke muss in jedem Spannbaum sein.'],
      ['Addiert man zu allen Gewichten 10, bleibt der MST gleich.', true, 'Jeder Spannbaum hat n − 1 Kanten, alle Summen steigen um 10(n − 1). Die Reihenfolge der Kanten bleibt.'],
      ['Addiert man zu allen Gewichten 10, bleiben auch alle kürzesten Wege gleich.', false, 'Wege mit vielen Kanten werden stärker verteuert als Wege mit wenigen.']
    ],
    e: 'Der MST hängt nur von der Reihenfolge der Kantengewichte ab, kürzeste Wege hängen von den Werten ab.',
    m: 'MST: nur die Sortierung zählt.', s: 'Skript AuD 12.3, Korollar 12.6, Theoreme 12.8 und 12.9' },

  { id: 'ad16-08', t: 'ad16', d: 3, k: 'sc',
    q: 'Alle Gewichte sind positiv und verschieden, T ist der MST. Welche Änderung kann T verändern?',
    o: ['Das Gewicht einer Kante, die nicht in T liegt, stark senken', 'Alle Gewichte quadrieren', 'Alle Gewichte mit 3 multiplizieren', 'Das Gewicht einer Kante in T senken'], a: 0,
    w: { 1: 'Bei positiven Zahlen bleibt die Reihenfolge erhalten, Kruskal läuft identisch.', 2: 'Reihenfolge bleibt.', 3: 'Die Kante war schon günstigste Kante eines Schnitts und bleibt es.' },
    e: 'Senkt man eine Nicht-Baumkante e = {u, v} unter das teuerste Gewicht auf dem u-v-Pfad in T, ist diese Pfadkante jetzt teuerste Kante eines Kreises und fliegt nach der Kreisregel raus. Kruskal hängt nur von der Reihenfolge ab, deshalb ändern monotone Umformungen nichts.',
    m: 'Nicht-Baumkante billiger als das Maximum auf ihrem Baumpfad ⟹ Austausch.', s: 'Skript AuD 12.3, Theorem 12.9' },

  { id: 'ad16-w1', t: 'ad16', d: 2, k: 'w',
    q: 'Ungerichteter Graph mit Kanten A–B (7), A–C (3), B–C (10), B–D (4), C–D (6), C–E (11), D–E (2), D–F (9), E–F (5), E–G (12), F–G (8), B–G (1). Bestimme den MST mit Kruskal und gib sein Gesamtgewicht ein.',
    ans: { k: 'num', v: 21 },
    sol: [
      'Sortiert: B–G 1, D–E 2, A–C 3, B–D 4, E–F 5, C–D 6, A–B 7, F–G 8, D–F 9, B–C 10, C–E 11, E–G 12.',
      'B–G ✓, D–E ✓, A–C ✓, B–D ✓ (Komponenten {B, G, D, E} und {A, C}), E–F ✓.',
      'C–D (6) verbindet {A, C} mit {B, D, E, F, G} ✓. Jetzt sind 6 = n − 1 Kanten gewählt, fertig.',
      'Alle restlichen Kanten würden einen Kreis schliessen.',
      'Gewicht: 1 + 2 + 3 + 4 + 5 + 6 = 21.'
    ],
    res: 'MST = {B–G, D–E, A–C, B–D, E–F, C–D}, Gewicht 21.',
    m: 'Bei n − 1 gewählten Kanten kann man aufhören.', s: 'Skript AuD 12.5' },

  { id: 'ad16-w2', t: 'ad16', d: 3, k: 'w',
    q: 'Beweise die Schnittregel: Sind alle Gewichte verschieden und ist ∅ ≠ S ⊊ V, dann liegt die günstigste Kante e des S-Schnitts in jedem minimalen Spannbaum.',
    hint: 'Austauschargument: Nimm einen Spannbaum T ohne e und füge e hinzu.',
    sol: [
      'Sei e = {u, v} mit u ∈ S, v ∉ S die günstigste Schnittkante, und sei T ein Spannbaum ohne e.',
      'T ∪ {e} enthält nach Theorem 12.5 (iv) genau einen Kreis C, und e liegt auf C.',
      'C \\ {e} ist ein Pfad von u ∈ S nach v ∉ S. Er muss den Schnitt mindestens einmal kreuzen, enthält also eine Kante e′ ≠ e im S-Schnitt.',
      'Nach Wahl von e gilt w(e) < w(e′). Der Graph T′ = (T \\ {e′}) ∪ {e} ist zusammenhängend und hat n − 1 Kanten, ist also ein Spannbaum.',
      'w(T′) = w(T) − w(e′) + w(e) < w(T). Also ist T nicht minimal. Jeder MST enthält e.'
    ],
    res: 'Austausch der Schnittkante e′ auf dem Kreis gegen e macht jeden Baum ohne e billiger.',
    m: 'Austauschargument: Kante hinzufügen, Kreis finden, teurere Kante entfernen.', s: 'Skript AuD 12.3, Theorem 12.8' },

  // ---------------- 12.6–12.8 Union-Find, amortisierte Analyse ----------------
  { id: 'ad17-01', t: 'ad17', d: 1, k: 'sc',
    q: 'Union-Find mit Array S[·] und Listen: Wie lange dauert find(x)?',
    o: ['O(1)', 'O(log n)', 'O(n)', 'O(α(n))'], a: 0,
    w: { 1: 'Das ist find in der Baum-Variante mit union by depth.', 2: 'So teuer kann ein einzelnes union sein.', 3: 'Das gilt für Bäume mit Pfadkompression.' },
    e: 'find(x) liest einfach S[x]. Dafür muss union alle Elemente der kleineren Menge umbenennen.',
    m: 'Liste: find billig, union teuer. Baum: union billig, find O(Tiefe).', s: 'Skript AuD 12.6.2' },

  { id: 'ad17-02', t: 'ad17', d: 1, k: 'sc',
    q: 'Was bedeutet „append hat amortisierte Laufzeit O(1)“?',
    o: ['Jede Folge von k Aufrufen kostet zusammen O(k), auch im schlechtesten Fall.', 'Jeder einzelne Aufruf kostet O(1).', 'Im Erwartungswert über zufällige Eingaben kostet ein Aufruf O(1).', 'Fast alle Aufrufe kosten O(1), ein paar dürfen beliebig teuer sein.'], a: 0,
    w: { 1: 'Ein append mit Kopieren kostet Θ(ℓ).', 2: 'Amortisiert hat nichts mit Zufall zu tun.', 3: 'Nicht beliebig: Die Summe muss O(k) bleiben.' },
    e: 'Definition 12.17: Die Aufrufe dieser Operation kosten zusammen höchstens O(k · f(n)) in jeder Folge, egal welche anderen Operationen dazwischen stehen. Es ist ein Worst-Case-Durchschnitt über die Folge.',
    m: 'Amortisiert = garantierter Durchschnitt über jede Folge, kein Zufall.', s: 'Skript AuD 12.7, Definition 12.17' },

  { id: 'ad17-03', t: 'ad17', d: 2, k: 'sc', fix: true,
    q: 'Union-Find mit Bäumen, der flachere Baum wird immer unter den tieferen gehängt. Wir starten mit n = 1024 einzelnen Elementen. Welche Tiefe kann ein Baum höchstens erreichen?',
    o: ['10', '1023', '32', '512'], a: 0,
    w: { 1: 'Das wäre eine Kette. Die entsteht nur ohne die Regel.', 2: 'Das wäre √n.', 3: 'Das wäre n/2.' },
    e: 'Lemma 12.14: Ein Baum der Tiefe d hat mindestens $2^{d}$ Knoten. Aus $2^{d} \\le 1024$ folgt d ≤ 10. Die Tiefe wächst nur, wenn zwei gleich tiefe Bäume verschmolzen werden.',
    m: 'Union by depth: Tiefe ≤ log₂ n.', s: 'Skript AuD 12.6.1, Lemma 12.14' },

  { id: 'ad17-04', t: 'ad17', d: 2, k: 'sc', fix: true,
    q: 'Ein dynamisches Array startet mit Grösse 1 und verdoppelt bei vollem Array. Nach 16 append-Aufrufen: Wie viele Elemente wurden insgesamt kopiert?',
    o: ['15', '16', '31', '4'], a: 0,
    w: { 1: 'Das erste append kopiert nichts.', 2: 'Das wären die Kopien bis zur Grösse 32.', 3: 'So viele Kopiervorgänge sind es, aber sie kopieren unterschiedlich viele Elemente.' },
    e: 'Kopiert wird beim 2., 3., 5. und 9. append: 1 + 2 + 4 + 8 = 15 Elemente. Danach hat das Array Grösse 16 und ist voll. Allgemein sind es weniger als 2k Kopien bei k Aufrufen.',
    m: 'Geometrische Summe: 1 + 2 + … + 2^{j} < 2^{j+1}.', s: 'Skript AuD 12.8' },

  { id: 'ad17-05', t: 'ad17', d: 2, k: 'tf',
    q: 'Kruskal mit Union-Find auf einem zusammenhängenden Graphen mit n Knoten und m Kanten. Wahr oder falsch?',
    rows: [
      ['Kruskal ruft höchstens 2m-mal find und genau (n − 1)-mal union auf.', true, 'Zwei find pro Kante, ein union pro aufgenommene Kante.'],
      ['In der Listen-Variante kann ein einzelnes union Θ(n) kosten.', true, 'Zwei Mengen der Grösse n/2 vereinigen.'],
      ['In der Listen-Variante kosten alle n − 1 union-Aufrufe zusammen O(n log n).', true, 'Theorem 12.16: Jedes S[x] ändert sich höchstens log₂ n-mal.'],
      ['Die Gesamtlaufzeit O(m log n) wird von den union-Aufrufen dominiert.', false, 'Das Sortieren der Kanten kostet O(m log n) und dominiert.']
    ],
    e: 'Kruskal = Sortieren O(m log n) + 2m find + (n − 1) union. Bei beiden Union-Find-Varianten bleibt O(m log n).',
    m: 'Bei Kruskal dominiert das Sortieren.', s: 'Skript AuD 12.6–12.7, Theoreme 12.15 und 12.16' },

  { id: 'ad17-06', t: 'ad17', d: 2, k: 'sc',
    q: 'Dynamisches Array: Verdoppeln bei vollem Array, Halbieren erst, wenn die Länge auf ein Viertel der Grösse fällt. Warum nicht schon bei der Hälfte halbieren?',
    o: ['Abwechselnd append und pop an der Grenze würde sonst jedes Mal kopieren.', 'Weil ein halbes Array nie voll sein kann.', 'Damit get in O(1) bleibt.', 'Weil pop sonst Θ(n) im Durchschnitt hätte, auch ohne Kopieren.'], a: 0,
    w: { 1: 'Das trifft den Punkt nicht.', 2: 'get ist bei beiden Varianten O(1).', 3: 'Ohne Kopieren kostet pop O(1).' },
    e: 'Nach jedem Kopieren ist das neue Array halb voll, gleich weit weg vom nächsten Verdoppeln wie vom nächsten Halbieren. Halbiert man schon bei der Hälfte, wechselt ein append/pop-Paar an der Grenze ständig zwischen beiden und jede Operation kostet Θ(ℓ).',
    m: 'Abstand zwischen Wachs- und Schrumpfschwelle macht die amortisierte Analyse möglich.', s: 'Skript AuD 12.8, Theorem 12.18' },

  { id: 'ad17-07', t: 'ad17', d: 3, k: 'sc', fix: true,
    q: 'Listen-Variante mit Umbenennen der kleineren Menge, Start mit n = 1000 Einermengen. Wie oft kann sich der Eintrag S[x] für ein festes x höchstens ändern?',
    o: ['9', '10', '999', '500'], a: 0,
    w: { 1: 'Nach 10 Änderungen hätte die Menge mindestens 1024 > 1000 Elemente.', 2: 'Das wäre ohne die Regel „kleinere Menge umbenennen“.', 3: 'Zu grob.' },
    e: 'Jedes Mal, wenn S[x] sich ändert, war die Menge von x die kleinere. Die neue Menge ist also mindestens doppelt so gross. Nach j Änderungen hat sie mindestens $2^{j}$ Elemente. Aus $2^{j} \\le 1000$ folgt j ≤ 9.',
    m: 'Pro Element zählen statt pro Aufruf.', s: 'Skript AuD 12.7, Theorem 12.16' },

  { id: 'ad17-08', t: 'ad17', d: 3, k: 'tf',
    q: 'Wahr oder falsch?',
    rows: [
      ['Weil append amortisiert O(1) ist, kostet jedes einzelne append O(1).', false, 'Ein kopierendes append kostet Θ(ℓ). Nur die Summe ist beschränkt.'],
      ['Sind die Kanten schon sortiert, läuft Kruskal mit der Listen-Variante in O(m + n log n).', true, '2m find in O(1) und alle union zusammen O(n log n).'],
      ['Union by depth ohne weitere Tricks: find hat Worst-Case-Laufzeit O(log n) pro Aufruf.', true, 'Lemma 12.14 beschränkt die Tiefe jedes Baums, nicht nur den Durchschnitt.'],
      ['Mit Pfadkompression sinkt die amortisierte Laufzeit von find auf „fast O(1)“.', true, 'Inverse Ackermannfunktion, in der Praxis höchstens 4.'],
      ['Eine amortisierte Schranke gilt nur, wenn die Operationen in zufälliger Reihenfolge kommen.', false, 'Sie gilt für jede Folge.']
    ],
    e: 'Amortisierte Schranken beschränken Summen, Worst-Case-Schranken einzelne Aufrufe. Union by depth gibt sogar eine Worst-Case-Schranke für find.',
    m: 'Amortisiert ≠ pro Aufruf, amortisiert ≠ erwartet.', s: 'Skript AuD 12.6–12.8' },

  { id: 'ad17-w1', t: 'ad17', d: 2, k: 'w',
    q: 'Ein dynamisches Array startet leer mit Grösse 1 und verdoppelt, wenn es voll ist. Es folgen 33 append-Aufrufe. Wie viele Elemente werden insgesamt kopiert? Zeige auch, dass bei k append-Aufrufen allgemein weniger als 2k Elemente kopiert werden.',
    ans: { k: 'num', v: 63 },
    sol: [
      'Kopiert wird, wenn das Array voll ist: beim 2., 3., 5., 9., 17. und 33. append.',
      'Dabei werden 1, 2, 4, 8, 16 und 32 Elemente kopiert. Summe: 63. Endgrösse 64.',
      'Allgemein: Ist $2^{j}$ die letzte Grösse, bei der kopiert wurde, so gilt $2^{j} < k$, denn zu diesem Zeitpunkt waren schon $2^{j}$ Elemente drin und eines kam dazu.',
      'Gesamtkopien $1 + 2 + \\ldots + 2^{j} = 2^{j+1} - 1 < 2k$. Also kosten k append-Aufrufe zusammen O(k).'
    ],
    res: '63 Kopien. Allgemein < 2k, also amortisiert O(1) pro append.',
    m: 'Verdoppeln: Die letzte Kopie ist teurer als alle vorherigen zusammen.', s: 'Skript AuD 12.8, Theorem 12.18' },

  { id: 'ad17-w2', t: 'ad17', d: 3, k: 'w',
    q: 'Beweise Lemma 12.14: Hängt union immer den flacheren Baum unter den tieferen, so hat jeder Baum der Tiefe d mindestens $2^{d}$ Knoten. Welche Tiefe kann ein Baum bei n = 100 Elementen höchstens haben?',
    ans: { k: 'num', v: 6 },
    sol: [
      'Induktion über die Folge der union-Operationen. Anfang: Jeder Baum hat Tiefe 0 und $1 = 2^{0}$ Knoten.',
      'Schritt: Verschmelze $T_{1}$ (Tiefe $t_{1}$) und $T_{2}$ (Tiefe $t_{2} \\le t_{1}$), $T_{2}$ kommt unter die Wurzel von $T_{1}$.',
      'Fall $t_{2} < t_{1}$: Die Tiefe bleibt $t_{1}$, die Knotenzahl wächst. Die Aussage bleibt wahr.',
      'Fall $t_{2} = t_{1}$: Neue Tiefe $t_{1} + 1$. Nach Induktionshypothese hat jeder Baum mindestens $2^{t_{1}}$ Knoten, zusammen mindestens $2^{t_{1} + 1}$.',
      'Folgerung: $2^{d} \\le n$, also $d \\le \\log_{2} n$. Für n = 100: $2^{6} = 64 \\le 100 < 128 = 2^{7}$, also d ≤ 6.'
    ],
    res: 'Tiefe d ⟹ mindestens 2^d Knoten. Bei n = 100 höchstens Tiefe 6.',
    m: 'Tiefe wächst nur beim Verschmelzen gleich tiefer Bäume, und dann verdoppelt sich mindestens die Grösse.', s: 'Skript AuD 12.6.1, Lemma 12.14' }
]);
