import Foundation

/// Vorlage für ein neues Dokument („Ablage → Neu aus Vorlage …“).
///
/// Jede Vorlage ist mit XeLaTeX (der Grundlage von Tectonic) ohne Fehler und
/// Warnungen geprüft und erklärt in Kommentaren, wo man etwas anpasst.
public struct DocumentTemplate: Identifiable, Hashable, Sendable {
    public let id: String
    public var title: String
    /// Ein Satz, wofür die Vorlage gedacht ist.
    public var subtitle: String
    /// SF-Symbol, falls kein Vorschaubild da ist.
    public var symbol: String
    /// Name des Vorschaubilds im Asset-Katalog der App.
    public var previewImageName: String { "template-\(id)" }
    /// Querformat (Präsentation) statt A4 hoch.
    public var isLandscape: Bool { id == "presentation" || id == "weekPlan" }
    public var text: String

    public init(id: String, title: String, subtitle: String, symbol: String, text: String) {
        self.id = id
        self.title = title
        self.subtitle = subtitle
        self.symbol = symbol
        self.text = text
    }
}

extension DocumentTemplate {
    /// Alle Vorlagen in der Reihenfolge der Galerie.
    public static let all: [DocumentTemplate] = [blank, exercise, notes, summary, studyPlan, subjectSheet, weekPlan, report, paper, presentation]

    public static let blank = DocumentTemplate(
        id: "blank",
        title: "Leer",
        subtitle: "Nur das Nötigste für Text und Formeln",
        symbol: "doc",
        text: #"""
        \documentclass[a4paper,11pt]{article}
        \usepackage[ngerman]{babel}
        \usepackage{amsmath,amssymb,amsthm}

        \begin{document}

        \section{Erster Abschnitt}
        Hier beginnt dein Text. Eine Formel im Fliesstext: $a^2 + b^2 = c^2$.

        \end{document}

        """#
    )

    public static let exercise = DocumentTemplate(
        id: "exercise",
        title: "Übungsblatt",
        subtitle: "Lösungen mit Kopfzeile, Name und Matrikelnummer, Teilaufgaben (a), (b)",
        symbol: "pencil.and.list.clipboard",
        text: #"""
        \documentclass[a4paper,11pt]{article}
        \usepackage[ngerman]{babel}
        \usepackage[margin=2.5cm]{geometry}
        \usepackage{amsmath,amssymb,amsthm}
        \usepackage{enumitem}
        \usepackage{fancyhdr}

        % Deine Angaben – einmal hier eintragen, sie erscheinen oben auf jeder Seite.
        \newcommand{\fach}{Analysis I}
        \newcommand{\blatt}{1}
        \newcommand{\namen}{Vorname Nachname}
        \newcommand{\matrikel}{12345678}

        \pagestyle{fancy}
        \fancyhf{}
        \fancyhead[L]{\fach{} -- Übungsblatt \blatt}
        \fancyhead[R]{\namen{} (\matrikel)}
        \fancyfoot[C]{\thepage}
        \setlength{\headheight}{14pt}

        \begin{document}

        \begin{center}
          {\Large\bfseries \fach{} -- Übungsblatt \blatt}\\[4pt]
          \namen, Matrikelnummer \matrikel
        \end{center}

        \section*{Aufgabe 1}
        \begin{enumerate}[label=(\alph*)]
          \item Zeige, dass $\displaystyle\lim_{n \to \infty} \frac{1}{n} = 0$ gilt.

                \textbf{Lösung:} Sei $\varepsilon > 0$. Wähle $N \in \mathbb{N}$ mit $N > \frac{1}{\varepsilon}$.
                Dann gilt für alle $n \geq N$:
                \[
                  \left| \frac{1}{n} - 0 \right| = \frac{1}{n} \leq \frac{1}{N} < \varepsilon.
                \]

          \item Berechne $\displaystyle\sum_{k=1}^{n} k$.

                \textbf{Lösung:}
        \end{enumerate}

        \section*{Aufgabe 2}
        Beweise: Für alle $n \in \mathbb{N}$ ist $n^2 + n$ gerade.

        \begin{proof}
          Es ist $n^2 + n = n(n+1)$, und von zwei aufeinanderfolgenden Zahlen ist eine gerade.
        \end{proof}

        \end{document}

        """#
    )

    public static let notes = DocumentTemplate(
        id: "notes",
        title: "Mitschrift",
        subtitle: "Vorlesungsnotizen mit Definition, Satz und Beweis",
        symbol: "book.pages",
        text: #"""
        \documentclass[a4paper,11pt]{article}
        \usepackage[ngerman]{babel}
        \usepackage[margin=2.5cm]{geometry}
        \usepackage{amsmath,amssymb,amsthm}
        \usepackage[hidelinks]{hyperref}

        % Sätze, Definitionen und Beispiele werden gemeinsam nummeriert (1.1, 1.2, …).
        \theoremstyle{plain}
        \newtheorem{satz}{Satz}[section]
        \newtheorem{lemma}[satz]{Lemma}
        \newtheorem{korollar}[satz]{Korollar}
        \theoremstyle{definition}
        \newtheorem{definition}[satz]{Definition}
        \newtheorem{beispiel}[satz]{Beispiel}
        \theoremstyle{remark}
        \newtheorem*{bemerkung}{Bemerkung}

        \title{Lineare Algebra I -- Mitschrift}
        \author{Vorname Nachname}
        \date{Wintersemester 2026/27}

        \begin{document}
        \maketitle
        \tableofcontents

        \section{Vektorräume}
        \subsection*{Vorlesung vom 3.~November}

        \begin{definition}
          Ein \emph{Vektorraum} über einem Körper $K$ ist eine Menge $V$ mit einer
          Addition und einer Skalarmultiplikation, die die bekannten Rechenregeln erfüllen.
        \end{definition}

        \begin{beispiel}
          $\mathbb{R}^n$ ist ein Vektorraum über $\mathbb{R}$.
        \end{beispiel}

        \begin{satz}
          Jeder endlich erzeugte Vektorraum besitzt eine Basis.
        \end{satz}

        \begin{proof}
          Man streicht aus einem Erzeugendensystem so lange Vektoren, bis es linear unabhängig ist.
        \end{proof}

        \begin{bemerkung}
          Hier ist Platz für eigene Gedanken und Fragen an die Übung.
        \end{bemerkung}

        \end{document}

        """#
    )

    public static let summary = DocumentTemplate(
        id: "summary",
        title: "Zusammenfassung",
        subtitle: "Kompakt in zwei Spalten – für die Prüfungsvorbereitung",
        symbol: "rectangle.split.2x1",
        text: #"""
        \documentclass[a4paper,10pt]{article}
        \usepackage[ngerman]{babel}
        \usepackage[margin=1.5cm]{geometry}
        \usepackage{amsmath,amssymb}
        \usepackage{multicol}
        \usepackage{enumitem}

        % Kompakt: wenig Rand, keine Einzüge, enge Listen, zwei Spalten.
        \setlist{nosep}
        \setlength{\parindent}{0pt}
        \setlength{\columnsep}{1cm}

        \begin{document}

        \begin{center}
          {\Large\bfseries Zusammenfassung Analysis I}
        \end{center}

        \begin{multicols}{2}
        \section*{Folgen und Grenzwerte}
        \begin{itemize}
          \item $a_n \to a$, wenn es zu jedem $\varepsilon > 0$ ein $N$ gibt mit
                $|a_n - a| < \varepsilon$ für alle $n \geq N$.
          \item Jede konvergente Folge ist beschränkt.
          \item Monoton und beschränkt $\Rightarrow$ konvergent.
        \end{itemize}

        \section*{Ableitungsregeln}
        \begin{align*}
          (f g)'                      &= f' g + f g' \\
          \left( \frac{f}{g} \right)' &= \frac{f' g - f g'}{g^2} \\
          (f \circ g)'                &= (f' \circ g) \cdot g'
        \end{align*}

        \section*{Wichtige Grenzwerte}
        \[
          \lim_{x \to 0} \frac{\sin x}{x} = 1, \qquad
          \lim_{n \to \infty} \left( 1 + \frac{1}{n} \right)^{n} = e
        \]
        \end{multicols}

        \end{document}

        """#
    )

    public static let report = DocumentTemplate(
        id: "report",
        title: "Versuchsprotokoll",
        subtitle: "Theorie, Messwerte als Tabelle, Auswertung",
        symbol: "flask",
        text: #"""
        \documentclass[a4paper,11pt]{article}
        \usepackage[ngerman]{babel}
        \usepackage[margin=2.5cm]{geometry}
        \usepackage{amsmath,amssymb}
        \usepackage{graphicx}
        \usepackage{booktabs}
        \usepackage[hidelinks]{hyperref}

        \title{Versuchsprotokoll: Das Fadenpendel}
        \author{Vorname Nachname \and Name der Partnerin}
        \date{\today}

        \begin{document}
        \maketitle

        \section{Einleitung}
        Worum geht es im Versuch, und was soll gemessen werden?

        \section{Theorie}
        Für kleine Auslenkungen gilt für die Schwingungsdauer
        \begin{equation}
          T = 2\pi \sqrt{\frac{l}{g}}.
          \label{eq:periode}
        \end{equation}

        \section{Durchführung}
        Beschreibe den Aufbau. Bilder ziehst du einfach in den Editor
        oder fügst sie über die Schaltfläche „Bild“ ein.

        \section{Messwerte}
        \begin{table}[htbp]
          \centering
          \begin{tabular}{ccc}
            \toprule
            Länge $l$ in m & Zeit für 10 Schwingungen in s & $T$ in s \\
            \midrule
            0{,}50         & 14{,}2                        & 1{,}42 \\
            1{,}00         & 20{,}1                        & 2{,}01 \\
            \bottomrule
          \end{tabular}
          \caption{Gemessene Schwingungsdauern}
          \label{tab:messwerte}
        \end{table}

        \section{Auswertung}
        Mit Gleichung~\eqref{eq:periode} und den Werten aus Tabelle~\ref{tab:messwerte}
        ergibt sich für die Fallbeschleunigung \dots

        \section{Fazit}
        Was ist herausgekommen, und wie genau war die Messung?

        \end{document}

        """#
    )

    public static let paper = DocumentTemplate(
        id: "paper",
        title: "Seminararbeit",
        subtitle: "Titelseite, Inhaltsverzeichnis und Literaturverzeichnis",
        symbol: "text.book.closed",
        text: #"""
        \documentclass[a4paper,12pt]{article}
        \usepackage[ngerman]{babel}
        \usepackage[margin=2.5cm]{geometry}
        \usepackage{amsmath,amssymb}
        \usepackage{graphicx}
        \usepackage{setspace}
        \usepackage[hidelinks]{hyperref}
        \onehalfspacing

        \begin{document}

        \begin{titlepage}
          \centering
          {\large Universität Musterstadt\par}
          {\large Seminar: Thema des Seminars\par}
          \vspace{4cm}
          {\LARGE\bfseries Titel der Seminararbeit\par}
          \vspace{2cm}
          {\large Vorname Nachname\par}
          Matrikelnummer 12345678\par
          \vfill
          Betreut von Prof.~Dr.~Muster\par
          \today
        \end{titlepage}

        \tableofcontents
        \newpage

        \section{Einleitung}
        Hier stehen Fragestellung und Aufbau der Arbeit. Quellen zitierst du so: \cite{forster}.

        \section{Grundlagen}
        \subsection{Begriffe}
        Erkläre die wichtigsten Begriffe.

        \section{Hauptteil}
        Der eigentliche Inhalt.

        \section{Fazit}
        Fasse die Ergebnisse zusammen.

        \begin{thebibliography}{9}
          \bibitem{forster} Otto Forster: \emph{Analysis 1}. Springer Spektrum, 2016.
        \end{thebibliography}

        \end{document}

        """#
    )

    public static let presentation = DocumentTemplate(
        id: "presentation",
        title: "Präsentation",
        subtitle: "Folien für einen Vortrag (beamer)",
        symbol: "rectangle.on.rectangle",
        text: #"""
        \documentclass{beamer}
        \usepackage[ngerman]{babel}
        \usepackage{amsmath,amssymb}
        \setbeamertemplate{navigation symbols}{}

        \title{Titel des Vortrags}
        \author{Vorname Nachname}
        \date{\today}

        \begin{document}

        \begin{frame}
          \titlepage
        \end{frame}

        \begin{frame}{Überblick}
          \tableofcontents
        \end{frame}

        \section{Einführung}
        \begin{frame}{Worum geht es?}
          \begin{itemize}
            \item Erster Punkt
            \item Zweiter Punkt
            \item Dritter Punkt
          \end{itemize}
        \end{frame}

        \section{Ergebnis}
        \begin{frame}{Die wichtigste Formel}
          \[
            e^{i\pi} + 1 = 0
          \]
        \end{frame}

        \end{document}

        """#
    )

    public static let studyPlan = DocumentTemplate(
        id: "studyPlan",
        title: "Lernplan",
        subtitle: "Alle Fächer der Prüfungsphase: Termine, Fortschritt, grosse und kleine Aufgaben",
        symbol: "checklist",
        text: #"""
        \documentclass[a4paper,11pt]{article}
        \usepackage[ngerman]{babel}
        \usepackage[margin=2cm]{geometry}
        \usepackage{amsmath,amssymb}
        \usepackage{enumitem}
        \usepackage{tabularx}
        \usepackage{booktabs}
        \usepackage[table]{xcolor}
        \usepackage{tikz}

        % Schlichte, gut lesbare Schrift ohne Einzüge.
        \renewcommand{\familydefault}{\sfdefault}
        \setlength{\parindent}{0pt}
        \setlength{\parskip}{4pt}

        % Aufgabenlisten: \item ist offen, \erledigt ist abgehakt.
        \newlist{aufgaben}{itemize}{2}
        \setlist[aufgaben]{label=$\square$, leftmargin=1.8em, itemsep=1pt, topsep=2pt}
        \newcommand{\erledigt}{\item[$\boxtimes$]}

        % Frist rechtsbündig; passt sie nicht mehr in die Zeile, rutscht sie darunter.
        \newcommand{\frist}[1]{%
          \unskip\nobreak\hfill\penalty50\hskip1em\null\nobreak\hfill
          \mbox{\small\textcolor{black!60}{bis #1}}%
        }

        % Fortschrittsbalken: \fortschritt{erledigt}{gesamt}
        \newcommand{\fortschritt}[2]{%
          \begin{tikzpicture}[baseline=-0.6ex]
            \fill[black!10] (0,-0.12) rectangle (3,0.12);
            \fill[blue!55] (0,-0.12) rectangle ({3*#1/#2},0.12);
          \end{tikzpicture}\ #1/#2%
        }

        \begin{document}

        {\LARGE\bfseries Lernplan Prüfungsphase}\hfill Wintersemester 2026/27

        \section*{Prüfungen auf einen Blick}
        \rowcolors{2}{black!4}{white}
        \begin{tabularx}{\textwidth}{Xlll}
          \toprule
          \textbf{Fach}                   & \textbf{Datum} & \textbf{Art}         & \textbf{Fortschritt} \\
          \midrule
          Analysis I                      & Mo 19.01.      & schriftlich, 180 min & \fortschritt{4}{10} \\
          Lineare Algebra I               & Fr 23.01.      & schriftlich, 120 min & \fortschritt{2}{8} \\
          Algorithmen und Datenstrukturen & Do 29.01.      & schriftlich, 120 min & \fortschritt{1}{12} \\
          \bottomrule
        \end{tabularx}

        \section*{Analysis I}
        \begin{minipage}[t]{0.48\textwidth}
          \raggedright
          \textbf{Grosse Aufgaben}
          \begin{aufgaben}
            \erledigt Skript Kapitel 1--4 zusammenfassen \frist{05.01.}
            \item Alle Übungsblätter nochmals lösen \frist{10.01.}
            \item Zwei alte Prüfungen unter Zeitdruck \frist{15.01.}
          \end{aufgaben}
        \end{minipage}\hfill
        \begin{minipage}[t]{0.48\textwidth}
          \raggedright
          \textbf{Kleine Aufgaben}
          \begin{aufgaben}
            \erledigt Definition Stetigkeit auswendig
            \item Beweis Zwischenwertsatz verstehen
            \item Frage zu Aufgabe 7.3 an die Assistenz
          \end{aufgaben}
        \end{minipage}

        \section*{Lineare Algebra I}
        \begin{minipage}[t]{0.48\textwidth}
          \raggedright
          \textbf{Grosse Aufgaben}
          \begin{aufgaben}
            \item Lernzettel zu Basis und Dimension \frist{08.01.}
            \item Alte Prüfung 2025 lösen \frist{18.01.}
          \end{aufgaben}
        \end{minipage}\hfill
        \begin{minipage}[t]{0.48\textwidth}
          \raggedright
          \textbf{Kleine Aufgaben}
          \begin{aufgaben}
            \item Gauss-Verfahren an drei Beispielen üben
            \item Regeln für Determinanten aufschreiben
          \end{aufgaben}
        \end{minipage}

        \section*{Algorithmen und Datenstrukturen}
        \begin{minipage}[t]{0.48\textwidth}
          \raggedright
          \textbf{Grosse Aufgaben}
          \begin{aufgaben}
            \item Sortierverfahren mit Laufzeiten zusammenfassen \frist{12.01.}
            \item Graphenalgorithmen üben \frist{22.01.}
          \end{aufgaben}
        \end{minipage}\hfill
        \begin{minipage}[t]{0.48\textwidth}
          \raggedright
          \textbf{Kleine Aufgaben}
          \begin{aufgaben}
            \item Master-Theorem an Beispielen
            \item Code-Judge-Aufgabe 10 abschliessen
          \end{aufgaben}
        \end{minipage}

        \section*{Notizen}
        Was ist diese Woche wichtig? Wo hänge ich fest?

        \end{document}

        """#
    )

    public static let subjectSheet = DocumentTemplate(
        id: "subjectSheet",
        title: "Lernzettel",
        subtitle: "Ein Fach: Themen zum Abhaken, Fristen, To-dos, Formeln, offene Fragen",
        symbol: "list.bullet.clipboard",
        text: #"""
        \documentclass[a4paper,11pt]{article}
        \usepackage[ngerman]{babel}
        \usepackage[margin=2cm]{geometry}
        \usepackage{amsmath,amssymb}
        \usepackage{enumitem}
        \usepackage{tabularx}
        \usepackage{booktabs}
        \usepackage[table]{xcolor}

        % Schlichte, gut lesbare Schrift ohne Einzüge.
        \renewcommand{\familydefault}{\sfdefault}
        \setlength{\parindent}{0pt}
        \setlength{\parskip}{4pt}

        % Aufgabenlisten: \item ist offen, \erledigt ist abgehakt.
        \newlist{aufgaben}{itemize}{2}
        \setlist[aufgaben]{label=$\square$, leftmargin=1.8em, itemsep=1pt, topsep=2pt}
        \newcommand{\erledigt}{\item[$\boxtimes$]}

        % Frist rechtsbündig; passt sie nicht mehr in die Zeile, rutscht sie darunter.
        \newcommand{\frist}[1]{%
          \unskip\nobreak\hfill\penalty50\hskip1em\null\nobreak\hfill
          \mbox{\small\textcolor{black!60}{bis #1}}%
        }

        % Kästchen für die Themenliste: \ja (erledigt) und \nein (offen).
        \newcommand{\ja}{$\boxtimes$}
        \newcommand{\nein}{$\square$}

        \begin{document}

        {\LARGE\bfseries Lernzettel: Analysis I}

        \rowcolors{1}{black!4}{black!4}
        \begin{tabularx}{\textwidth}{lXlX}
          \textbf{Prüfung} & Mo 19.01., 9:00 Uhr & \textbf{Ort}         & HG F1 \\
          \textbf{Dauer}   & 180 Minuten         & \textbf{Hilfsmittel} & 2 A4-Seiten eigene Notizen \\
        \end{tabularx}
        \rowcolors{2}{black!4}{white}

        \section*{Themen}
        \begin{tabularx}{\textwidth}{Xccc}
          \toprule
          \textbf{Thema}                  & \textbf{Verstanden} & \textbf{Geübt} & \textbf{Wiederholt} \\
          \midrule
          Folgen und Grenzwerte           & \ja                 & \ja            & \nein \\
          Reihen und Konvergenzkriterien  & \ja                 & \nein          & \nein \\
          Stetigkeit und Zwischenwertsatz & \ja                 & \nein          & \nein \\
          Differenzierbarkeit             & \nein               & \nein          & \nein \\
          Integration                     & \nein               & \nein          & \nein \\
          \bottomrule
        \end{tabularx}

        \section*{Grosse Aufgaben}
        \begin{aufgaben}
          \erledigt Skript Kapitel 1--4 zusammenfassen \frist{05.01.}
          \item Alle Übungsblätter nochmals lösen \frist{10.01.}
          \item Zwei alte Prüfungen unter Zeitdruck \frist{15.01.}
        \end{aufgaben}

        \section*{Kleine Aufgaben}
        \begin{aufgaben}
          \erledigt Definition Stetigkeit auswendig
          \item Beweis Zwischenwertsatz verstehen
          \item Wurzelkriterium an zwei Beispielen
        \end{aufgaben}

        \section*{Wichtigste Formeln}
        \begin{align*}
          \sum_{k=0}^{\infty} q^k         &= \frac{1}{1 - q} \quad \text{für } |q| < 1 \\
          \lim_{x \to 0} \frac{\sin x}{x} &= 1
        \end{align*}

        \section*{Offene Fragen}
        \begin{itemize}[itemsep=1pt]
          \item Warum braucht der Zwischenwertsatz ein abgeschlossenes Intervall?
        \end{itemize}

        \end{document}

        """#
    )

    public static let weekPlan = DocumentTemplate(
        id: "weekPlan",
        title: "Wochenplan",
        subtitle: "Montag bis Sonntag im Querformat, mit Wochenzielen und Rückblick",
        symbol: "calendar",
        text: #"""
        \documentclass[a4paper,11pt]{article}
        \usepackage[ngerman]{babel}
        \usepackage[a4paper,landscape,margin=1.5cm]{geometry}
        \usepackage{amssymb}
        \usepackage{enumitem}
        \usepackage{tabularx}
        \usepackage{array}
        \usepackage[table]{xcolor}

        % Schlichte, gut lesbare Schrift ohne Einzüge.
        \renewcommand{\familydefault}{\sfdefault}
        \setlength{\parindent}{0pt}
        \setlength{\parskip}{4pt}

        % Aufgabenlisten: \item ist offen, \erledigt ist abgehakt.
        \newlist{aufgaben}{itemize}{2}
        \setlist[aufgaben]{label=$\square$, leftmargin=1.8em, itemsep=1pt, topsep=2pt}
        \newcommand{\erledigt}{\item[$\boxtimes$]}

        % Spalten für die Wochentage: linksbündig, alle gleich breit; \platz macht
        % eine Zeile hoch genug zum Hineinschreiben.
        \newcolumntype{T}{>{\raggedright\arraybackslash}X}
        \newcommand{\platz}{\rule[-2.6cm]{0pt}{3cm}}

        \begin{document}

        {\LARGE\bfseries Wochenplan}\hfill Woche vom 12.01. bis 18.01.

        \rowcolors{2}{black!4}{white}
        \begin{tabularx}{\textwidth}{>{\bfseries}lTTTTTTT}
          \rule{0pt}{2.6ex} & \textbf{Mo} & \textbf{Di} & \textbf{Mi} & \textbf{Do} & \textbf{Fr} & \textbf{Sa} & \textbf{So} \\
          \hline
          Vormittag\platz   & Analysis    & LinAlg      & Analysis    & A\&D        & LinAlg      & Analysis    & frei \\
          Nachmittag\platz  & A\&D        & Analysis    & A\&D        & LinAlg      & A\&D        & Wiederholen & Planen \\
          Abend\platz       & --          & Sport       & --          & Lerngruppe  & --          & frei        & -- \\
          \hline
        \end{tabularx}

        \vspace{6pt}
        \begin{minipage}[t]{0.32\textwidth}
          \textbf{Wochenziele}
          \begin{aufgaben}
            \item Alte Prüfung Analysis 2024 lösen
            \item LinAlg Kapitel 5 zusammenfassen
            \item A\&D Graphenalgorithmen üben
          \end{aufgaben}
        \end{minipage}\hfill
        \begin{minipage}[t]{0.32\textwidth}
          \textbf{Kleine Aufgaben}
          \begin{aufgaben}
            \erledigt Fragen für die Lerngruppe sammeln
            \item Formelsammlung ausdrucken
            \item Übungsstunde am Donnerstag besuchen
          \end{aufgaben}
        \end{minipage}\hfill
        \begin{minipage}[t]{0.32\textwidth}
          \textbf{Rückblick am Sonntag}
          \begin{aufgaben}
            \item Was hat gut geklappt?
            \item Was schiebe ich in die nächste Woche?
          \end{aufgaben}
        \end{minipage}

        \end{document}

        """#
    )
}
