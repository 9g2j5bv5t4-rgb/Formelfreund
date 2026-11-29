// LinAlg Teil 3: II 6.4 (Orthonormalbasen, Gram-Schmidt, QR), II 7 (Determinante, Permutationen, Kofaktoren, Cramer)
QUIZ.add('la', [
  // ---------------- II 6.4 Orthonormalbasen, Gram-Schmidt ----------------
  { id: 'la18-01', t: 'la18', d: 1, k: 'sc',
    q: 'Q ist eine quadratische orthogonale Matrix, also $Q^\\top Q = I$. Was ist $Q^{-1}$?',
    o: ['$Q^\\top$', '$Q$', '$-Q$', 'Q ist im Allgemeinen nicht invertierbar.'], a: 0,
    w: { 1: 'Das gilt nur für spezielle Q wie Spiegelungen.', 3: 'Aus $Q^\\top Q = I$ folgt für quadratisches Q die Invertierbarkeit.' },
    e: 'Für quadratische Matrizen ist eine Linksinverse automatisch die Inverse. Also $Q^{-1} = Q^\\top$, und damit auch $QQ^\\top = I$.',
    m: 'Orthogonal: Inverse = Transponierte.', s: 'Skript LinAlg II 6.4, Definition 6.4.3' },

  { id: 'la18-02', t: 'la18', d: 1, k: 'mc',
    q: 'Welche Matrizen sind orthogonal? Wähle alle.',
    o: ['$\\mat{0,1;1,0}$', '$\\frac{1}{\\sqrt{2}}\\mat{1,1;1,-1}$', '$\\mat{1,1;0,1}$', '$\\mat{\\cos\\theta,-\\sin\\theta;\\sin\\theta,\\cos\\theta}$', '$2I$'], a: [0, 1, 3],
    w: { 2: 'Die Spalten (1, 0) und (1, 1) sind nicht orthogonal.', 4: 'Spalten haben Länge 2, nicht 1.' },
    e: 'Orthogonal heisst: Die Spalten sind orthonormal. Permutationsmatrizen und Drehungen sind die Standardbeispiele.',
    m: 'Spalten paarweise orthogonal und jede mit Länge 1.', s: 'Skript LinAlg II 6.4, Examples 6.4.4 und 6.4.5' },

  { id: 'la18-03', t: 'la18', d: 2, k: 'sc',
    q: 'Gram-Schmidt auf $a_{1} = (1, 1, 0)$ und $a_{2} = (1, 0, 1)$. Was ist $q_{2}$?',
    o: ['$\\frac{1}{\\sqrt{6}}(1, -1, 2)$', '$\\frac{1}{\\sqrt{2}}(1, 0, 1)$', '$\\frac{1}{\\sqrt{3}}(1, -1, 1)$', '$(\\frac{1}{2}, -\\frac{1}{2}, 1)$'], a: 0,
    w: { 1: 'Das ist nur $a_{2}$ normiert, aber nicht orthogonal zu $q_{1}$.', 2: 'Orthogonal zu $q_{1}$, liegt aber nicht in span($a_{1}, a_{2}$).', 3: 'Richtige Richtung, aber noch nicht normiert.' },
    e: '$q_{1} = \\frac{1}{\\sqrt{2}}(1, 1, 0)$. $a_{2}^\\top q_{1} = \\frac{1}{\\sqrt{2}}$, also $q_{2}\' = a_{2} - \\frac{1}{2}(1, 1, 0) = (\\frac{1}{2}, -\\frac{1}{2}, 1)$. Norm $\\sqrt{3/2}$, normiert $\\frac{1}{\\sqrt{6}}(1, -1, 2)$.',
    m: 'Erst Projektion auf die bisherigen q abziehen, dann normieren.', s: 'Skript LinAlg II 6.4, Algorithm 6.4.8' },

  { id: 'la18-04', t: 'la18', d: 2, k: 'tf',
    q: 'Q ist eine m × n-Matrix mit orthonormalen Spalten und m > n. Wahr oder falsch?',
    rows: [
      ['$Q^\\top Q = I_{n}$', true, 'Einträge sind $q_{i}^\\top q_{j}$, also 1 auf der Diagonalen und 0 sonst.'],
      ['$QQ^\\top = I_{m}$', false, '$QQ^\\top$ hat Rang n < m. Es ist die Projektion auf C(Q).'],
      ['Die Projektion von b auf C(Q) ist $QQ^\\top b$.', true, 'Proposition 6.4.7: $A(A^\\top A)^{-1}A^\\top$ mit $A^\\top A = I$.'],
      ['Die Kleinste-Quadrate-Lösung von Qx = b ist $\\hat{x} = Q^\\top b$.', true, 'Normalengleichungen $Q^\\top Q \\hat{x} = Q^\\top b$ mit $Q^\\top Q = I$.']
    ],
    e: 'Orthonormale Spalten machen $A^\\top A$ zur Einheitsmatrix. Alle Formeln aus Kapitel 5 und 6 werden dadurch einfacher.',
    m: '$Q^\\top Q = I$ immer, $QQ^\\top = I$ nur für quadratisches Q.', s: 'Skript LinAlg II 6.4, Proposition 6.4.7' },

  { id: 'la18-05', t: 'la18', d: 2, k: 'sc',
    q: 'Q hat die orthonormalen Spalten $q_{1} = \\frac{1}{3}(1, 2, 2)$ und $q_{2} = \\frac{1}{3}(2, -2, 1)$. Was ist die Kleinste-Quadrate-Lösung $\\hat{x}$ von Qx = b für b = (1, 1, 1)?',
    o: ['$(\\frac{5}{3}, \\frac{1}{3})$', '$(5, 1)$', '$(\\frac{7}{9}, \\frac{8}{9})$', '$(1, 1)$'], a: 0,
    w: { 1: 'Den Faktor 1/3 nicht vergessen.', 2: 'Das sind die ersten Einträge der Projektion $Q\\hat{x}$, nicht $\\hat{x}$.' },
    e: '$\\hat{x} = Q^\\top b = (q_{1}^\\top b, q_{2}^\\top b) = (\\frac{5}{3}, \\frac{1}{3})$. Kein Gleichungssystem nötig.',
    m: 'Orthonormale Spalten: Koeffizienten sind Skalarprodukte.', s: 'Skript LinAlg II 6.4, Proposition 6.4.7' },

  { id: 'la18-06', t: 'la18', d: 2, k: 'sc',
    q: 'A = QR ist die QR-Zerlegung einer Matrix A mit unabhängigen Spalten. Wie berechnet man R aus A und Q?',
    o: ['$R = Q^\\top A$', '$R = A Q^\\top$', '$R = Q^{-1}A$, aber nur für quadratisches A', '$R = A^\\top Q$'], a: 0,
    w: { 1: 'Dimensionen passen nicht.', 2: 'Stimmt für quadratisches A, aber $Q^\\top A$ funktioniert immer.', 3: 'Das ist $R^\\top$.' },
    e: 'Aus A = QR und $Q^\\top Q = I$ folgt $Q^\\top A = R$. Der Eintrag $r_{ij} = q_{i}^\\top a_{j}$ ist 0 für i > j, weil $a_{j}$ in span($q_{1}, \\ldots, q_{j}$) liegt. Deshalb ist R obere Dreiecksmatrix.',
    m: '$r_{ij} = q_{i}^\\top a_{j}$, obere Dreiecksmatrix.', s: 'Skript LinAlg II 6.4, Definition 6.4.10, Lemma 6.4.11' },

  { id: 'la18-07', t: 'la18', d: 3, k: 'tf',
    q: 'Q ist m × n mit orthonormalen Spalten, m > n. Wahr oder falsch?',
    rows: [
      ['$\\lVert Qx \\rVert = \\lVert x \\rVert$ für alle $x \\in \\R^{n}$.', true, '$\\lVert Qx \\rVert^{2} = x^\\top Q^\\top Q x = x^\\top x$. Dafür reicht $Q^\\top Q = I$.'],
      ['$\\lVert Q^\\top y \\rVert = \\lVert y \\rVert$ für alle $y \\in \\R^{m}$.', false, 'Für y ⊥ C(Q) ist $Q^\\top y = 0$.'],
      ['Gram-Schmidt auf linear abhängige Vektoren bricht ab, weil ein $q_{k}\'$ null wird.', true, 'Liegt $a_{k}$ in span($a_{1}, \\ldots, a_{k-1}$), bleibt nach Abzug der Projektion nichts übrig.'],
      ['Gram-Schmidt hängt nicht von der Reihenfolge der Vektoren ab.', false, '$q_{1}$ ist immer die Richtung des ersten Vektors. Andere Reihenfolge, andere Basis (gleicher Span).']
    ],
    e: 'Orthonormale Spalten erhalten Längen. Die Transponierte tut das nur auf C(Q).',
    m: 'Längentreu ist Q, nicht unbedingt $Q^\\top$.', s: 'Skript LinAlg II 6.4, Proposition 6.4.6, Theorem 6.4.9' },

  { id: 'la18-w1', t: 'la18', d: 2, k: 'w',
    q: 'Wende Gram-Schmidt auf $a_{1} = (1, 2, 2)$ und $a_{2} = (3, 0, 3)$ an. Gib $q_{2}$ ein.',
    ans: { k: 'vec', v: [2 / 3, -2 / 3, 1 / 3], ph: 'z. B. (2/3, …)' },
    sol: [
      '$\\lVert a_{1} \\rVert = \\sqrt{1 + 4 + 4} = 3$, also $q_{1} = \\frac{1}{3}(1, 2, 2)$.',
      '$a_{2}^\\top q_{1} = \\frac{1}{3}(3 + 0 + 6) = 3$.',
      '$q_{2}\' = a_{2} - 3 q_{1} = (3, 0, 3) - (1, 2, 2) = (2, -2, 1)$.',
      '$\\lVert q_{2}\' \\rVert = 3$, also $q_{2} = \\frac{1}{3}(2, -2, 1)$. Probe: $q_{1}^\\top q_{2} = \\frac{1}{9}(2 - 4 + 2) = 0$.'
    ],
    res: '$q_{2} = (\\frac{2}{3}, -\\frac{2}{3}, \\frac{1}{3})$',
    m: 'Am Schluss immer die Orthogonalität prüfen.', s: 'Skript LinAlg II 6.4, Algorithm 6.4.8' },

  { id: 'la18-w2', t: 'la18', d: 3, k: 'w',
    q: 'A hat die Spalten $a_{1} = (1, 2, 2)$ und $a_{2} = (3, 0, 3)$. Bestimme die QR-Zerlegung und löse damit das Kleinste-Quadrate-Problem Ax ≈ b für b = (1, 1, 1). Gib $\\hat{x}$ ein.',
    hint: '$R\\hat{x} = Q^\\top b$ ist ein Dreieckssystem.',
    ans: { k: 'vec', v: [4 / 9, 1 / 9], ph: 'x̂₁, x̂₂' },
    sol: [
      'Aus der vorigen Rechnung: $q_{1} = \\frac{1}{3}(1, 2, 2)$, $q_{2} = \\frac{1}{3}(2, -2, 1)$.',
      '$R = Q^\\top A$: $r_{11} = q_{1}^\\top a_{1} = 3$, $r_{12} = q_{1}^\\top a_{2} = 3$, $r_{22} = q_{2}^\\top a_{2} = \\frac{1}{3}(6 + 0 + 3) = 3$. Also $R = \\mat{3,3;0,3}$.',
      'Normalengleichungen $A^\\top A \\hat{x} = A^\\top b$ werden zu $R\\hat{x} = Q^\\top b = (\\frac{5}{3}, \\frac{1}{3})$.',
      'Rückwärts einsetzen: $3\\hat{x}_{2} = \\frac{1}{3}$, also $\\hat{x}_{2} = \\frac{1}{9}$. Dann $3\\hat{x}_{1} + \\frac{1}{3} = \\frac{5}{3}$, also $\\hat{x}_{1} = \\frac{4}{9}$.',
      'Probe mit $A^\\top A = \\mat{9,9;9,18}$ und $A^\\top b = (5, 6)$: $9 \\cdot \\frac{4}{9} + 9 \\cdot \\frac{1}{9} = 5$ ✓, $9 \\cdot \\frac{4}{9} + 18 \\cdot \\frac{1}{9} = 6$ ✓.'
    ],
    res: '$\\hat{x} = (\\frac{4}{9}, \\frac{1}{9})$',
    m: 'QR: Kleinste Quadrate = Dreieckssystem $R\\hat{x} = Q^\\top b$.', s: 'Skript LinAlg II 6.4, Fact 6.4.12' },

  // ---------------- II 7.1–7.2 Determinante, Permutationen ----------------
  { id: 'la19-01', t: 'la19', d: 1, k: 'sc', fix: true,
    q: 'Was ist $\\det \\mat{3,1;4,2}$?',
    o: ['2', '10', '−2', '6'], a: 0,
    w: { 1: 'Das wäre ad + bc.', 2: 'Vorzeichen: ad − bc = 6 − 4.', 3: 'Das ist nur ad.' },
    e: '$\\det \\mat{a,b;c,d} = ad - bc = 3 \\cdot 2 - 1 \\cdot 4 = 2$.',
    m: '2 × 2: ad − bc.', s: 'Skript LinAlg II 7.1, Lemma 7.1.2' },

  { id: 'la19-02', t: 'la19', d: 1, k: 'sc', fix: true,
    q: 'Welches Vorzeichen hat die Permutation σ mit (σ(1), σ(2), σ(3)) = (2, 1, 3)?',
    o: ['−1', '+1', '0', '2'], a: 0,
    w: { 1: 'Es gibt genau ein Paar in falscher Reihenfolge.', 2: 'sgn ist immer ±1.' },
    e: 'Inversionen: Paare i < j mit σ(i) > σ(j). Hier nur (1, 2), denn 2 > 1. Eine ungerade Anzahl, also sgn = −1. σ ist ein einzelner Tausch.',
    m: 'sgn = (−1)^{Anzahl Inversionen}.', s: 'Skript LinAlg II 7.2, Definition 7.2.6' },

  { id: 'la19-03', t: 'la19', d: 2, k: 'sc', fix: true,
    q: 'Welches Vorzeichen hat σ = (2, 4, 1, 3), also σ(1) = 2, σ(2) = 4, σ(3) = 1, σ(4) = 3?',
    o: ['−1', '+1'], a: 0,
    e: 'Inversionen: (2 vor 1), (4 vor 1), (4 vor 3). Das sind 3, ungerade, also sgn = −1.',
    m: 'Für jede Zahl zählen, wie viele kleinere rechts von ihr stehen.', s: 'Skript LinAlg II 7.2, Definition 7.2.6' },

  { id: 'la19-04', t: 'la19', d: 2, k: 'tf',
    q: 'A ist eine n × n-Matrix. Was folgt aus den vier Axiomen der Determinante? Wahr oder falsch?',
    rows: [
      ['Vertauscht man zwei Spalten, ändert det sein Vorzeichen.', true, 'Aus Linearität und „zwei gleiche Zeilen ⟹ 0“, zusammen mit $\\det(A^\\top) = \\det(A)$.'],
      ['Hat A eine Nullspalte, ist det(A) = 0.', true, 'Linearität in dieser Spalte mit λ = 0.'],
      ['$\\det(\\lambda A) = \\lambda \\det(A)$.', false, 'Jede der n Spalten liefert einen Faktor λ: $\\det(\\lambda A) = \\lambda^{n} \\det(A)$.'],
      ['$\\det(A + B) = \\det(A) + \\det(B)$.', false, 'Linear ist det nur in jeder einzelnen Spalte. Gegenbeispiel: A = B = I im 2 × 2-Fall ergibt 4 ≠ 2.'],
      ['Addiert man ein Vielfaches einer Spalte zu einer anderen, bleibt det gleich.', true, 'Linearität, und der Zusatzterm hat zwei gleiche Spalten.']
    ],
    e: 'Axiome: $\\det(A^\\top) = \\det(A)$, linear in jeder Spalte, $\\det(I) = 1$, zwei gleiche Zeilen ergeben 0.',
    m: 'Linear in jeder Spalte einzeln, nicht in der ganzen Matrix.', s: 'Skript LinAlg II 7, Axiome (1)–(4)' },

  { id: 'la19-05', t: 'la19', d: 2, k: 'sc',
    q: 'P ist die Permutationsmatrix zur Permutation (4, 3, 2, 1). Was ist det(P)?',
    o: ['+1', '−1', '0', '24'], a: 0,
    w: { 1: 'Zähle die Inversionen: Jedes der 6 Paare ist vertauscht.', 2: 'Permutationsmatrizen sind invertierbar.', 3: 'Das ist 4!.' },
    e: 'Theorem 7.2.9: det(P) = sgn(π). Bei (4, 3, 2, 1) stehen alle 6 Paare falsch, 6 ist gerade, also +1. Alternativ: zwei Tausche (1↔4, 2↔3).',
    m: 'det(P) = sgn(π) = ±1.', s: 'Skript LinAlg II 7.2, Theorem 7.2.9' },

  { id: 'la19-06', t: 'la19', d: 3, k: 'tf',
    q: 'Wahr oder falsch?',
    rows: [
      ['sgn(σ) = sgn(σ⁻¹).', true, 'σ und σ⁻¹ haben gleich viele Inversionen (ein Paar ist bei σ genau dann falsch, wenn das Bildpaar bei σ⁻¹ falsch ist).'],
      ['Ein Tausch zweier Werte ändert das Vorzeichen einer Permutation.', true, 'Kern des Beweises von Theorem 7.2.9.'],
      ['(5, 4, 3, 2, 1) hat Vorzeichen −1.', false, '10 Inversionen, gerade, also +1.'],
      ['Jede Permutationsmatrix ist orthogonal.', true, 'Ihre Spalten sind verschiedene Einheitsvektoren.'],
      ['Es gibt gleich viele Permutationen von {1, …, n} mit sgn +1 wie mit sgn −1 (für n ≥ 2).', true, 'Der Tausch der ersten beiden Werte ist eine Bijektion zwischen beiden Sorten.']
    ],
    e: 'Das Vorzeichen zählt die Inversionen modulo 2. Jeder Tausch ändert diese Parität.',
    m: 'Gerade Anzahl Tausche: +1, ungerade: −1.', s: 'Skript LinAlg II 7.2, Lemma 7.2.8, Theorem 7.2.9' },

  { id: 'la19-07', t: 'la19', d: 3, k: 'sc',
    q: 'Für welche t ist $\\mat{t,2;3,t+1}$ nicht invertierbar?',
    o: ['t = 2 und t = −3', 't = −2 und t = 3', 'nur t = 0', 'für kein t'], a: 0,
    w: { 1: 'Vorzeichen prüfen: t(t + 1) − 6 bei t = 3 ist 6.', 2: 'Bei t = 0 ist det = −6.', 3: 'Die quadratische Gleichung hat reelle Lösungen.' },
    e: 'Lemma 7.1.4: invertierbar ⟺ det ≠ 0. $\\det = t(t + 1) - 6 = t^{2} + t - 6 = (t - 2)(t + 3)$.',
    m: 'Parameter mit singulärer Matrix: det = 0 lösen.', s: 'Skript LinAlg II 7.1, Lemma 7.1.4' },

  { id: 'la19-w1', t: 'la19', d: 2, k: 'w',
    q: 'Bestimme alle t, für die $\\mat{t,2;3,t+1}$ nicht invertierbar ist, und begründe mit der Determinante. Welche Dimension hat der Nullraum N(A) für diese t?',
    ans: { k: 'set', v: [2, -3], ph: 'beide Werte, z. B. 1, 4' },
    sol: [
      '$\\det = t(t + 1) - 2 \\cdot 3 = t^{2} + t - 6$.',
      'Nullstellen: $t^{2} + t - 6 = (t - 2)(t + 3)$, also t = 2 oder t = −3.',
      'Für diese t ist die Matrix nicht invertierbar (Lemma 7.1.4), für alle anderen schon.',
      'Bei t = 2: $\\mat{2,2;3,3}$ hat Rang 1, also dim N(A) = 1. Bei t = −3: $\\mat{-3,2;3,-2}$, ebenfalls Rang 1, dim N(A) = 1.'
    ],
    res: 't ∈ {2, −3}, dann jeweils Rang 1 und dim N(A) = 1.',
    m: 'det = 0 heisst: Spalten linear abhängig.', s: 'Skript LinAlg II 7.1, Lemma 7.1.4' },

  { id: 'la19-w2', t: 'la19', d: 3, k: 'w',
    q: 'Leite nur aus den Axiomen (det linear in jeder Spalte, zwei gleiche Spalten ergeben 0) her, dass das Vertauschen zweier Spalten das Vorzeichen ändert. Bestimme damit det(P) für die Permutationsmatrix zu (2, 3, 4, 1).',
    hint: 'Setze in beide Spalten u + v ein und multipliziere aus.',
    ans: { k: 'num', v: -1 },
    sol: [
      'Betrachte nur die Spalten i und j, der Rest bleibt fest. Schreibe D(u, v) für det mit u in Spalte i und v in Spalte j.',
      '0 = D(u + v, u + v), weil zwei gleiche Spalten.',
      'Linearität: D(u + v, u + v) = D(u, u) + D(u, v) + D(v, u) + D(v, v) = 0 + D(u, v) + D(v, u) + 0.',
      'Also D(v, u) = −D(u, v).',
      'Permutation (2, 3, 4, 1): Inversionen (2,1), (3,1), (4,1), also 3. Das sind drei Tausche aus der Identität, det(P) = (−1)³ · det(I) = −1.'
    ],
    res: 'Tausch ⟹ Vorzeichenwechsel. det(P) = −1.',
    m: 'Gleiche Spalten ergeben 0 ⟹ alternierend.', s: 'Skript LinAlg II 7.2, Theorem 7.2.9' },

  // ---------------- II 7.3–7.4 Leibniz, Kofaktoren, Cramer ----------------
  { id: 'la20-01', t: 'la20', d: 1, k: 'sc', fix: true,
    q: 'Was ist $\\det \\mat{2,1,3;0,-1,4;0,0,5}$?',
    o: ['−10', '10', '6', '0'], a: 0,
    w: { 1: 'Vorzeichen der −1 beachten.', 2: 'Das ist die Summe der Diagonale (Spur).', 3: 'Die Diagonale enthält keine Null.' },
    e: 'Proposition 7.3.3: Bei Dreiecksmatrizen ist det das Produkt der Diagonale: 2 · (−1) · 5 = −10.',
    m: 'Dreiecksmatrix: Produkt der Diagonaleinträge.', s: 'Skript LinAlg II 7.3, Proposition 7.3.3' },

  { id: 'la20-02', t: 'la20', d: 1, k: 'sc', fix: true,
    q: 'Wie viele Summanden hat die Leibniz-Formel $\\det(A) = \\sum_{\\sigma} \\text{sgn}(\\sigma) \\prod_{i} A_{i,\\sigma(i)}$ für eine 4 × 4-Matrix?',
    o: ['24', '16', '4', '256'], a: 0,
    w: { 1: 'Das ist die Anzahl Einträge.', 3: 'Das wären alle Funktionen {1..4} → {1..4}, nicht nur Bijektionen.' },
    e: 'Ein Summand pro Permutation von 4 Elementen: 4! = 24. Deshalb ist die Formel zum Rechnen unpraktisch, Elimination ist viel schneller.',
    m: 'n × n: n! Summanden.', s: 'Skript LinAlg II 7.3, Theorem 7.3.2' },

  { id: 'la20-03', t: 'la20', d: 2, k: 'sc', fix: true,
    q: 'Was ist $\\det \\mat{1,2,3;0,1,4;5,6,0}$?',
    o: ['1', '−1', '0', '49'], a: 0,
    w: { 1: 'Vorzeichen der Kofaktoren prüfen.', 2: 'Die Spalten sind unabhängig.' },
    e: 'Entwicklung nach Zeile 1: $1 \\cdot (0 - 24) - 2 \\cdot (0 - 20) + 3 \\cdot (0 - 5) = -24 + 40 - 15 = 1$.',
    m: 'Kofaktor-Vorzeichen: Schachbrett + − + …', s: 'Skript LinAlg II 7.4, Proposition 7.4.4' },

  { id: 'la20-04', t: 'la20', d: 2, k: 'tf',
    q: 'A und B sind 3 × 3-Matrizen mit det(A) = 5 und det(B) = −2. Wahr oder falsch?',
    rows: [
      ['det(AB) = −10', true, 'Multiplikativität.'],
      ['det(2A) = 10', false, '$2^{3} \\cdot 5 = 40$.'],
      ['$\\det(A^{-1}) = \\frac{1}{5}$', true, '$\\det(A)\\det(A^{-1}) = \\det(I) = 1$.'],
      ['$\\det(A^\\top A) = 25$', true, '$\\det(A^\\top)\\det(A) = 5 \\cdot 5$.'],
      ['det(−A) = −5', true, '$(-1)^{3} \\cdot 5$. Bei 4 × 4 wäre es +5.']
    ],
    e: 'Theorem 7.4.1: det(AB) = det(A) det(B) und $\\det(A^{-1}) = 1/\\det(A)$. Skalare kommen mit Potenz n heraus.',
    m: '$\\det(\\lambda A) = \\lambda^{n}\\det(A)$.', s: 'Skript LinAlg II 7.4, Theorem 7.4.1' },

  { id: 'la20-05', t: 'la20', d: 2, k: 'sc', fix: true,
    q: 'Was ist der Kofaktor $C_{12}$ von $A = \\mat{1,2,3;4,5,6;7,8,10}$?',
    o: ['2', '−2', '−3', '6'], a: 0,
    w: { 1: 'Vorzeichen $(-1)^{1+2} = -1$ mal det(…) = −(−2).', 2: 'Das ist det(A).', 3: 'Zeile 1 und Spalte 2 streichen.' },
    e: '$A_{12}$ entsteht durch Streichen von Zeile 1 und Spalte 2: $\\mat{4,6;7,10}$, det = 40 − 42 = −2. $C_{12} = (-1)^{1+2} \\cdot (-2) = 2$.',
    m: '$C_{ij} = (-1)^{i+j} \\det(A_{ij})$.', s: 'Skript LinAlg II 7.4, Definition 7.4.3' },

  { id: 'la20-06', t: 'la20', d: 2, k: 'sc', fix: true,
    q: 'Löse 2x + y = 5, x + 3y = 10 mit der Cramerschen Regel. Was ist y?',
    o: ['3', '1', '5', '−3'], a: 0,
    w: { 1: 'Das ist x.', 2: 'Durch det(A) = 5 teilen.' },
    e: 'det(A) = 2 · 3 − 1 · 1 = 5. Für y die zweite Spalte durch b ersetzen: $\\det \\mat{2,5;1,10} = 20 - 5 = 15$. Also y = 15/5 = 3, und x = $\\det \\mat{5,1;10,3}$/5 = 5/5 = 1.',
    m: '$x_{i} = \\det(A_{i})/\\det(A)$, $A_{i}$ = Spalte i durch b ersetzt.', s: 'Skript LinAlg II 7.4, Proposition 7.4.6' },

  { id: 'la20-07', t: 'la20', d: 3, k: 'sc', fix: true,
    q: 'Für welches k ist $\\mat{1,2,k;0,1,1;1,0,1}$ nicht invertierbar?',
    o: ['k = 3', 'k = −3', 'k = 1', 'für jedes k invertierbar'], a: 0,
    w: { 1: 'Vorzeichen beim dritten Kofaktor beachten.', 2: 'Bei k = 1 ist det = 2.' },
    e: 'Entwicklung nach Zeile 1: $1 \\cdot (1 - 0) - 2 \\cdot (0 - 1) + k \\cdot (0 - 1) = 3 - k$. Null genau für k = 3. Dann ist Spalte 3 = (3, 1, 1) = 1 · Spalte 1 + 1 · Spalte 2.',
    m: 'det als Funktion des Parameters aufschreiben, dann null setzen.', s: 'Skript LinAlg II 7.4, Theorem 7.4.1' },

  { id: 'la20-08', t: 'la20', d: 3, k: 'tf',
    q: 'A und B sind n × n. Wahr oder falsch?',
    rows: [
      ['det(AB) = det(BA), auch wenn AB ≠ BA.', true, 'Beide sind det(A) det(B).'],
      ['Hat A ganzzahlige Einträge und det(A) = ±1, dann hat auch $A^{-1}$ ganzzahlige Einträge.', true, '$A^{-1} = \\frac{1}{\\det A} C^\\top$, und die Kofaktoren sind ganzzahlig.'],
      ['Ist det(A) = 0, so hat Ax = b für kein b eine Lösung.', false, 'Für b = 0 immer, und für b in C(A) ebenfalls.'],
      ['Ist A orthogonal, so ist det(A) = ±1.', true, '$\\det(A)^{2} = \\det(A^\\top A) = \\det(I) = 1$.'],
      ['$A^{-1} = \\frac{1}{\\det A} C$ mit der Kofaktormatrix C.', false, 'Es ist die transponierte Kofaktormatrix: $A^{-1} = \\frac{1}{\\det A} C^\\top$.']
    ],
    e: 'Determinantenregeln kombinieren: Multiplikativität, Transponieren, Kofaktorformel für die Inverse.',
    m: 'Inverse über Kofaktoren: transponieren nicht vergessen.', s: 'Skript LinAlg II 7.4, Theorem 7.4.1, Proposition 7.4.5' },

  { id: 'la20-w1', t: 'la20', d: 2, k: 'w',
    q: 'Berechne $\\det \\mat{1,2,0,1;2,4,1,3;0,1,1,0;1,0,2,1}$.',
    hint: 'Erst mit Zeilenoperationen Nullen erzeugen (ändert det nicht), dann entwickeln.',
    ans: { k: 'num', v: 4 },
    sol: [
      'Zeile 2 − 2 · Zeile 1 und Zeile 4 − Zeile 1: $\\mat{1,2,0,1;0,0,1,1;0,1,1,0;0,-2,2,0}$. det bleibt gleich.',
      'Nach Spalte 1 entwickeln: det = $1 \\cdot \\det \\mat{0,1,1;1,1,0;-2,2,0}$.',
      'Nach Spalte 3 entwickeln (nur der Eintrag oben ist ≠ 0, Vorzeichen $(-1)^{1+3} = +1$): $1 \\cdot \\det \\mat{1,1;-2,2} = 2 + 2 = 4$.',
      'Also det = 4.'
    ],
    res: 'det = 4',
    m: 'Zeilenoperation „Vielfaches addieren“ ändert det nicht.', s: 'Skript LinAlg II 7.3–7.4' },

  { id: 'la20-w2', t: 'la20', d: 3, k: 'w',
    q: 'Löse mit der Cramerschen Regel: 2x + y − z = 5, x + 3y + 2z = 5, x + z = 0. Gib (x, y, z) ein.',
    ans: { k: 'vec', v: [1, 2, -1], ph: 'x, y, z' },
    sol: [
      '$\\det(A) = \\det \\mat{2,1,-1;1,3,2;1,0,1} = 2(3 - 0) - 1(1 - 2) + (-1)(0 - 3) = 6 + 1 + 3 = 10$.',
      '$\\det(A_{1}) = \\det \\mat{5,1,-1;5,3,2;0,0,1}$. Nach Zeile 3 entwickeln: $1 \\cdot (15 - 5) = 10$. Also x = 1.',
      '$\\det(A_{2}) = \\det \\mat{2,5,-1;1,5,2;1,0,1} = 2(5 - 0) - 5(1 - 2) + (-1)(0 - 5) = 10 + 5 + 5 = 20$. Also y = 2.',
      '$\\det(A_{3}) = \\det \\mat{2,1,5;1,3,5;1,0,0}$. Nach Zeile 3 entwickeln: $1 \\cdot (5 - 15) = -10$. Also z = −1.',
      'Probe: 2 + 2 + 1 = 5 ✓, 1 + 6 − 2 = 5 ✓, 1 − 1 = 0 ✓.'
    ],
    res: '(x, y, z) = (1, 2, −1)',
    m: 'Nach der Zeile oder Spalte mit den meisten Nullen entwickeln.', s: 'Skript LinAlg II 7.4, Proposition 7.4.6' }
]);
