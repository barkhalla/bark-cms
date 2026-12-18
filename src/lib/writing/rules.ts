// Feature 045: the writing check's rules. Phrase lists per language; the measured
// rules (same-length, nothing-concrete, ending-repeats) work in every language.
// Each rule points at a habit and gives one tip. Tips never suggest inventing
// anything: a pattern is replaced with a fact, a source, a scene or a [TK].

export const WRITING_LANGS = ['es', 'en', 'de'] as const;
export type WritingLang = (typeof WRITING_LANGS)[number];

export const RULE_IDS = [
	'not-x-but-y',
	'stock-opener',
	'signpost',
	'inflated',
	'connectors',
	'closer',
	'triad',
	'question-answer',
	'punchline',
	'same-length',
	'even-paragraphs',
	'nothing-concrete',
	'ending-repeats',
	'own'
] as const;
export type RuleId = (typeof RULE_IDS)[number];

/** What the writer reads: a short name and one tip, in the content's language */
export const TEXTS: Record<WritingLang, Record<RuleId, { name: string; tip: string; when?: string }>> = {
	es: {
		'not-x-but-y': {
			name: '«No es X, sino Y»',
			tip: 'Di Y directamente, con el dato que lo sostiene.'
		},
		'stock-opener': {
			name: 'Arranque hecho',
			tip: 'Quítalo y empieza por lo que quieres contar.'
		},
		signpost: {
			name: 'Fórmula hecha',
			tip: 'Quítala. Si importa, la frase ya lo muestra.'
		},
		inflated: {
			name: 'Palabra inflada',
			tip: 'Di qué hace, con un número o un nombre.'
		},
		connectors: {
			name: 'Conectores en fila',
			tip: 'Quita el conector; deja que el orden lo diga.'
		},
		closer: {
			name: 'Cierre de resumen',
			tip: 'Termina con el dato más fuerte, no con un resumen.'
		},
		triad: { name: 'Listas de tres', tip: 'Deja alguna en dos, o en un solo ejemplo concreto.', when: 'Desde dos listas en un texto' },
		'question-answer': {
			name: 'Pregunta y respuesta',
			tip: 'Di la respuesta.'
		},
		punchline: { name: 'Remate al final', tip: 'Quédate con uno o dos; deja que los otros párrafos terminen sin más.', when: 'Desde tres párrafos' },
		'even-paragraphs': { name: 'Párrafos iguales', tip: 'Deja que uno se alargue y que otro sea una sola línea.', when: 'Desde seis párrafos' },
		'same-length': {
			name: 'Frases del mismo largo',
			tip: 'Varía el ritmo: una corta, luego una larga.'
		},
		'nothing-concrete': {
			name: 'Nada concreto',
			tip: 'Añade lo que solo tú sabes, o un [TK: …].'
		},
		'ending-repeats': {
			name: 'Final que repite',
			tip: 'Termina con el dato más fuerte.'
		},
		own: { name: 'Frase del sitio', tip: 'Este sitio prefiere evitarla.' }
	},
	en: {
		'not-x-but-y': {
			name: '“Not X, but Y”',
			tip: 'Say Y directly, with the fact behind it.'
		},
		'stock-opener': {
			name: 'Stock opener',
			tip: 'Cut it; start with the thing itself.'
		},
		signpost: {
			name: 'Signpost',
			tip: 'Cut it. If it matters, the sentence shows it.'
		},
		inflated: {
			name: 'Inflated word',
			tip: 'Say what it does, with a number or a name.'
		},
		connectors: {
			name: 'Stacked connectors',
			tip: 'Drop the connector; let the order carry it.'
		},
		closer: {
			name: 'Summary closer',
			tip: 'End on the strongest fact, not a recap.'
		},
		triad: { name: 'Lists of three', tip: 'Make some of them two, or one specific example.', when: 'From two lists in one text' },
		'question-answer': {
			name: 'Question, then its answer',
			tip: 'State the answer.'
		},
		punchline: { name: 'Punchline endings', tip: 'Keep the best one or two; let the other paragraphs just end.', when: 'From three paragraphs' },
		'even-paragraphs': { name: 'Even paragraphs', tip: 'Let one run long and make another a single line.', when: 'From six paragraphs' },
		'same-length': {
			name: 'Same-length sentences',
			tip: 'Vary the rhythm: a short one, then a long one.'
		},
		'nothing-concrete': {
			name: 'Nothing concrete',
			tip: 'Add what only you know, or a [TK: …].'
		},
		'ending-repeats': {
			name: 'Ending that repeats',
			tip: 'End on the strongest fact.'
		},
		own: { name: 'Site phrase', tip: 'This site prefers to avoid it.' }
	},
	de: {
		'not-x-but-y': {
			name: '„Nicht X, sondern Y“',
			tip: 'Sag Y direkt, mit der Tatsache dahinter.'
		},
		'stock-opener': {
			name: 'Floskel am Anfang',
			tip: 'Streich sie; fang mit der Sache selbst an.'
		},
		signpost: {
			name: 'Hinweisfloskel',
			tip: 'Streich sie. Wenn es wichtig ist, zeigt es der Satz.'
		},
		inflated: {
			name: 'Aufgeblasenes Wort',
			tip: 'Sag, was es tut, mit einer Zahl oder einem Namen.'
		},
		connectors: {
			name: 'Verbindungswörter in Reihe',
			tip: 'Lass das Verbindungswort weg; die Reihenfolge trägt.'
		},
		closer: {
			name: 'Zusammenfassung am Ende',
			tip: 'Ende mit der stärksten Tatsache, nicht mit einer Wiederholung.'
		},
		triad: { name: 'Dreierlisten', tip: 'Mach manche zu zweien, oder zu einem einzigen Beispiel.', when: 'Ab zwei Listen in einem Text' },
		'question-answer': {
			name: 'Frage, dann die Antwort',
			tip: 'Sag die Antwort.'
		},
		punchline: { name: 'Pointe am Absatzende', tip: 'Behalte die besten ein, zwei; lass die anderen Absätze einfach enden.', when: 'Ab drei Absätzen' },
		'even-paragraphs': { name: 'Gleich lange Absätze', tip: 'Lass einen lang werden und einen anderen nur eine Zeile.', when: 'Ab sechs Absätzen' },
		'same-length': {
			name: 'Sätze gleicher Länge',
			tip: 'Wechsle den Rhythmus: ein kurzer, dann ein langer.'
		},
		'nothing-concrete': {
			name: 'Nichts Konkretes',
			tip: 'Ergänze, was nur du weißt, oder ein [TK: …].'
		},
		'ending-repeats': {
			name: 'Schluss, der wiederholt',
			tip: 'Ende mit der stärksten Tatsache.'
		},
		own: {
			name: 'Wendung der Website',
			tip: 'Diese Website vermeidet sie lieber.'
		}
	}
};

/** Regular-expression sources; matched case-insensitively, as whole words */
export type PhraseRules = Partial<Record<RuleId, string[]>>;

const ANY = '[^.;:!?\\n]';

export const PHRASES: Record<WritingLang, PhraseRules> = {
	es: {
		'not-x-but-y': [
			`no (?:es|son|era|eran|fue|fueron|será|serán|está|están|se trata de) ${ANY}{1,80}?,? sino`,
			`no (?:solo|sólo|solamente|únicamente|tanto) ${ANY}{1,80}?,? sino`,
			`no se trata (?:de|tanto de) ${ANY}{1,80}?[,;] (?:se trata|sino)`
		],
		'stock-opener': ['en un mundo (?:donde|en el que|cada vez más)', 'en la era (?:de|digital|actual)', 'hoy en día', 'en el panorama actual', 'en los tiempos que corren'],
		signpost: [
			'cabe (?:destacar|señalar|mencionar|resaltar|recordar)',
			'es importante (?:señalar|destacar|recordar|tener en cuenta|mencionar|subrayar|entender)',
			'vale la pena (?:mencionar|destacar|señalar|recordar)',
			'es fundamental (?:entender|comprender|recordar)',
			'no hay que olvidar que',
			// Feature 062: sentences that announce the next one
			'lo que (?:pasó|ocurrió|sucedió) es (?:sencillo|simple|esto)',
			'esto es lo que (?:pasó|ocurrió)',
			'la respuesta corta es',
			'(?:te lo|os lo|se lo) explico',
			'déjame (?:explicar|contar)(?:te|lo|telo)?',
			'he aquí'
		],
		inflated: [
			'juegan? un papel (?:crucial|clave|fundamental|esencial|vital|determinante)',
			'sumérgete',
			'descubre (?:cómo|por qué|qué|los|las|el|la|todo)',
			'sin precedentes',
			'en constante evolución',
			'un antes y un después',
			'revolucionar(?:á|ía)?',
			'piedra angular',
			'(?:abanico|sinfín) de (?:posibilidades|opciones)'
		],
		closer: ['en definitiva', 'en resumen', 'en conclusión', 'en resumidas cuentas', 'para concluir', 'en última instancia', 'a fin de cuentas']
	},
	en: {
		'not-x-but-y': [
			`(?:is|are|was|were|it's|it is|this is)? ?not (?:just|only|merely|simply|about) ${ANY}{1,60}?[,;—–] ?(?:but|it's|it is)`,
			`(?:isn't|aren't|wasn't|is not|are not) (?:just |only |merely )?[^.;:!?\\n,]{1,50}?[.;—–] ?(?:it's|it is|they're|they are|this is)`,
			`it's not about ${ANY}{1,60}?[,;.] ?it's about`
		],
		'stock-opener': [
			"in today's (?:fast-paced |digital |ever-changing |modern )?(?:world|landscape|age|era)",
			'in an (?:era|age|world) (?:where|of|when)',
			'in the (?:ever-evolving|ever-changing|fast-paced) (?:world|landscape|realm) of',
			'in the realm of',
			'when it comes to'
		],
		signpost: [
			"it'?s worth (?:noting|mentioning|pointing out|remembering)",
			"it'?s important to (?:note|remember|understand|recognize|keep in mind)",
			'it is (?:worth noting|important to note)',
			'notably,',
			'importantly,',
			"let's dive in",
			"let's explore",
			// Feature 062: sentences that announce the next one
			"here(?:'s| is) (?:how|what|why|the thing)",
			'what happened is (?:simple|this)',
			'the (?:short|simple) (?:answer|version) is',
			'let me explain',
			"if this is the first (?:you(?:'ve| have)? heard|you hear) of (?:it|this)"
		],
		inflated: [
			'play(?:s|ed|ing)? an? (?:crucial|pivotal|key|vital|significant|central) role',
			'delv(?:e|es|ed|ing) (?:into|deeper)',
			'seamless(?:ly)?',
			'unlock(?:s|ing)? (?:the|your|new|a)',
			'elevate(?:s)? (?:your|the)',
			'game[- ]changer',
			'(?:rich|vibrant) tapestry',
			'a testament to',
			'navigat(?:e|es|ing) the (?:complex|ever|intricate)',
			'cutting[- ]edge',
			'revolutioni[sz]e(?:s|d)?'
		],
		closer: ['in conclusion', 'ultimately,', 'at the end of the day', 'in summary', 'to sum up', 'all in all', 'final thoughts']
	},
	de: {
		'not-x-but-y': [`nicht (?:nur|bloß|allein|einfach|etwa)? ?${ANY}{1,80}?,? sondern`, `es geht nicht (?:um|darum) ${ANY}{1,80}?[,;] (?:sondern|es geht)`],
		'stock-opener': ['in der heutigen (?:schnelllebigen |digitalen |modernen )?(?:welt|zeit|gesellschaft)', 'in einer (?:zeit|welt), in der', 'in zeiten (?:von|der|des|wie diesen)', 'heutzutage'],
		signpost: [
			'es ist (?:wichtig|entscheidend),? zu (?:beachten|betonen|erwähnen|verstehen|bedenken)',
			'es (?:sei|ist) darauf hin(?:zuweisen|gewiesen)',
			'grundsätzlich gilt',
			'es lohnt sich,? (?:zu erwähnen|einen blick)',
			'nicht zu vergessen',
			// Feature 062: sentences that announce the next one
			'was (?:passiert|geschehen) ist, ist (?:schnell erzählt|einfach|simpel)',
			'die kurze antwort (?:lautet|ist)',
			'lass(?:t)? mich erklären',
			'hier ist (?:der punkt|warum|wie|was)'
		],
		inflated: [
			'spiel(?:t|en) eine (?:entscheidende|zentrale|wichtige|maßgebliche) rolle',
			'tauch(?:en sie|e|t) (?:ein|tiefer ein)',
			'nahtlos(?:e|en|er)?',
			'ganzheitlich(?:e|en|er)?',
			'auf (?:das|ein) (?:nächste|neues) level',
			'aufs nächste level',
			'revolutionier(?:t|en|te)',
			'bahnbrechend(?:e|en|er)?',
			'maßgeschneidert(?:e|en|er)?'
		],
		closer: ['zusammenfassend(?: lässt sich sagen| kann man sagen)?', 'letztendlich', 'fazit:', 'abschließend', 'alles in allem', 'unterm strich']
	}
};

/** Words that open a sentence and tie it to the one before (`connectors`) */
export const CONNECTORS: Record<WritingLang, string[]> = {
	es: ['además', 'asimismo', 'por otro lado', 'por otra parte', 'por último', 'en primer lugar', 'en segundo lugar', 'de igual manera', 'del mismo modo', 'no obstante', 'sin embargo'],
	en: ['moreover', 'furthermore', 'additionally', 'in addition', 'on the other hand', 'lastly', 'firstly', 'secondly', 'however'],
	de: ['darüber hinaus', 'zudem', 'des weiteren', 'außerdem', 'ferner', 'nicht zuletzt', 'zum einen', 'zum anderen', 'allerdings']
};

/** "and"/"or" for `triad`; the answer words for `question-answer` */
export const AND: Record<WritingLang, string> = {
	es: '(?:y|e|o|u)',
	en: '(?:and|or)',
	de: '(?:und|oder)'
};
export const ANSWER: Record<WritingLang, string> = {
	es: '(?:porque|la respuesta|sencillo|simple)',
	en: '(?:because|the answer|simple|it turns out)',
	de: '(?:weil|denn|die antwort|ganz einfach)'
};

/** Words that make a paragraph concrete for `nothing-concrete`, besides digits, quotes and links */
export const MONTHS: Record<WritingLang, string> = {
	es: 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|lunes|martes|miércoles|jueves|viernes|sábado|domingo',
	en: 'january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday',
	de: 'januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag'
};

/** Short words left out when comparing the ending with the opening (`ending-repeats`) */
export const STOP: Record<WritingLang, string[]> = {
	es: 'que como para pero porque cuando donde entre sobre desde hasta este esta estos estas ellos ellas todo todos todas cada muy más menos también solo sólo hacer puede pueden sido será están estaba tiene tienen hay'.split(
		' '
	),
	en: 'that this these those with from have will would could should about which their there where when what into more most some such than then they them were been being also just only very your yours does doing make made'.split(
		' '
	),
	de: 'dass diese dieser dieses einem einen einer eines nicht noch auch aber wenn weil oder sind sein seine ihre ihren haben hatte wird werden wurde kann können muss müssen mehr sehr schon immer etwas dann denn doch'.split(
		' '
	)
};
