// Argomenti del feed Crescita. Gli id sono stabili (non cambiarli mai: finiscono negli indirizzi dei pacchetti e nello stato degli utenti).
// seeds: ricerche su it.wikipedia (se mancano si usa il nome italiano). match: radici di parole che rendono pertinente una voce.
export const LANGS = ['it', 'en', 'fr', 'es']

const T = (id, it, en, fr, es, extra = {}) => ({ id, l: { it, en, fr, es }, ...extra })

export const CATS = [
  { id: 'mind', l: { it: 'Mente', en: 'Mind', fr: 'Esprit', es: 'Mente' }, topics: [
    T('psicologia', 'Psicologia', 'Psychology', 'Psychologie', 'Psicología'),
    T('comunicazione', 'Comunicazione', 'Communication', 'Communication', 'Comunicación'),
    T('emozioni', 'Emozioni', 'Emotions', 'Émotions', 'Emociones', { match: ['emozion', 'emotiv', 'sentiment'] }),
    T('memoria', 'Memoria', 'Memory', 'Mémoire', 'Memoria', { seeds: ['memoria cognitiva', 'memoria psicologia', 'mnemotecnica'], match: ['memori', 'ricord', 'mnemo'] }),
    T('filosofia', 'Filosofia', 'Philosophy', 'Philosophie', 'Filosofía'),
  ] },
  { id: 'words', l: { it: 'Parole', en: 'Words', fr: 'Mots', es: 'Palabras' }, topics: [
    T('etimologia', 'Etimologia', 'Etymology', 'Étymologie', 'Etimología', { seeds: ['etimologia', 'origine delle parole'], match: ['etimolog', 'origine', 'deriva'] }),
    T('modi-di-dire', 'Modi di dire', 'Idioms', 'Expressions idiomatiques', 'Modismos', { seeds: ['modo di dire', 'locuzione idiomatica', 'espressione idiomatica'], match: ['modo di dire', 'modi di dire', 'locuzi', 'idiom', 'espress'] }),
    T('linguistica', 'Linguistica', 'Linguistics', 'Linguistique', 'Lingüística'),
    T('retorica', 'Retorica', 'Rhetoric', 'Rhétorique', 'Retórica', { seeds: ['retorica', 'figura retorica', 'oratoria'], match: ['retoric', 'orator', 'figura'] }),
    T('proverbi', 'Proverbi', 'Proverbs', 'Proverbes', 'Proverbios', { seeds: ['proverbio', 'detto popolare', 'massima'], match: ['proverb', 'detto', 'massima', 'adagio', 'motto'] }),
  ] },
  { id: 'geo', l: { it: 'Geografia', en: 'Geography', fr: 'Géographie', es: 'Geografía' }, topics: [
    T('geografia', 'Geografia', 'Geography', 'Géographie', 'Geografía'),
    T('capitali-del-mondo', 'Capitali del mondo', 'World capitals', 'Capitales du monde', 'Capitales del mundo', { seeds: ['capitale', 'capitali del mondo', 'capitale di stato'], match: ['capital'] }),
    T('vulcani', 'Vulcani', 'Volcanoes', 'Volcans', 'Volcanes', { match: ['vulcan'] }),
    T('oceani', 'Oceani', 'Oceans', 'Océans', 'Océanos', { match: ['ocean'] }),
    T('culture-del-mondo', 'Culture del mondo', 'World cultures', 'Cultures du monde', 'Culturas del mundo', { seeds: ['cultura', 'antropologia culturale', 'tradizioni popolari'], match: ['cultur', 'tradizion', 'popol', 'antropolog'] }),
  ] },
  { id: 'science', l: { it: 'Scienza', en: 'Science', fr: 'Science', es: 'Ciencia' }, topics: [
    T('fisica', 'Fisica', 'Physics', 'Physique', 'Física'),
    T('chimica', 'Chimica', 'Chemistry', 'Chimie', 'Química'),
    T('biologia', 'Biologia', 'Biology', 'Biologie', 'Biología'),
    T('matematica', 'Matematica', 'Mathematics', 'Mathématiques', 'Matemáticas'),
    T('neuroscienze', 'Neuroscienze', 'Neuroscience', 'Neurosciences', 'Neurociencia', { match: ['neuro', 'cervell'] }),
  ] },
  { id: 'space', l: { it: 'Spazio', en: 'Space', fr: 'Espace', es: 'Espacio' }, topics: [
    T('astronomia', 'Astronomia', 'Astronomy', 'Astronomie', 'Astronomía'),
    T('sistema-solare', 'Sistema solare', 'Solar System', 'Système solaire', 'Sistema solar', { seeds: ['sistema solare', 'pianeta del sistema solare'], match: ['solare', 'pianet', 'sole'] }),
    T('esplorazione-spaziale', 'Esplorazione spaziale', 'Space exploration', 'Exploration spatiale', 'Exploración espacial', { seeds: ['esplorazione spaziale', 'missione spaziale', 'astronauta'], match: ['spazial', 'spazio', 'astronaut', 'missione'] }),
    T('buchi-neri', 'Buchi neri', 'Black holes', 'Trous noirs', 'Agujeros negros', { seeds: ['buco nero'], match: ['buco nero', 'buchi neri', 'orizzonte degli eventi'] }),
    T('esopianeti', 'Esopianeti', 'Exoplanets', 'Exoplanètes', 'Exoplanetas', { seeds: ['esopianeta', 'pianeta extrasolare'], match: ['esopianet', 'extrasolar'] }),
  ] },
  { id: 'skills', l: { it: 'Skills', en: 'Skills', fr: 'Compétences', es: 'Habilidades' }, topics: [
    T('produttivita', 'Produttività', 'Productivity', 'Productivité', 'Productividad', { seeds: ['produttività personale', 'gestione del tempo', 'organizzazione personale'], match: ['produttiv', 'tempo', 'organizz'] }),
    T('public-speaking', 'Public speaking', 'Public speaking', 'Prise de parole en public', 'Hablar en público', { seeds: ['public speaking', 'parlare in pubblico', 'oratoria'], match: ['public', 'orator', 'parlare'] }),
    T('scrittura', 'Scrittura', 'Writing', 'Écriture', 'Escritura'),
    T('problem-solving', 'Problem solving', 'Problem solving', 'Résolution de problèmes', 'Resolución de problemas', { seeds: ['problem solving', 'risoluzione dei problemi', 'pensiero creativo'], match: ['problem', 'risoluz', 'pensier'] }),
    T('apprendimento', 'Apprendimento', 'Learning', 'Apprentissage', 'Aprendizaje', { seeds: ['apprendimento', 'metodo di studio', 'didattica'], match: ['apprend', 'studio', 'didatt'] }),
  ] },
  { id: 'music', l: { it: 'Musica', en: 'Music', fr: 'Musique', es: 'Música' }, topics: [
    T('teoria-musicale', 'Teoria musicale', 'Music theory', 'Théorie musicale', 'Teoría musical', { seeds: ['teoria musicale', 'armonia musicale', 'scala musicale'], match: ['music', 'armoni', 'scala', 'accord'] }),
    T('storia-della-musica', 'Storia della musica', 'Music history', 'Histoire de la musique', 'Historia de la música', { seeds: ['storia della musica', 'compositore'], match: ['music', 'compositor'] }),
    T('strumenti-musicali', 'Strumenti musicali', 'Musical instruments', 'Instruments de musique', 'Instrumentos musicales', { seeds: ['strumento musicale'], match: ['strument'] }),
    T('jazz', 'Jazz', 'Jazz', 'Jazz', 'Jazz'),
    T('musica-classica', 'Musica classica', 'Classical music', 'Musique classique', 'Música clásica', { seeds: ['musica classica', 'sinfonia', 'compositore classico'], match: ['classic', 'sinfoni', 'compositor'] }),
  ] },
  { id: 'nature', l: { it: 'Natura', en: 'Nature', fr: 'Nature', es: 'Naturaleza' }, topics: [
    T('animali', 'Animali', 'Animals', 'Animaux', 'Animales'),
    T('piante', 'Piante', 'Plants', 'Plantes', 'Plantas'),
    T('ecologia', 'Ecologia', 'Ecology', 'Écologie', 'Ecología'),
    T('dinosauri', 'Dinosauri', 'Dinosaurs', 'Dinosaures', 'Dinosaurios', { match: ['dinosaur'] }),
    T('insetti', 'Insetti', 'Insects', 'Insectes', 'Insectos'),
  ] },
  { id: 'history', l: { it: 'Storia e arte', en: 'History and art', fr: 'Histoire et art', es: 'Historia y arte' }, topics: [
    T('storia', 'Storia', 'History', 'Histoire', 'Historia'),
    T('arte', 'Arte', 'Art', 'Art', 'Arte', { seeds: ['arte', 'movimento artistico', 'pittura'], match: ['art', 'pittur', 'scultur'] }),
    T('architettura', 'Architettura', 'Architecture', 'Architecture', 'Arquitectura'),
    T('mitologia', 'Mitologia', 'Mythology', 'Mythologie', 'Mitología', { seeds: ['mitologia', 'divinità', 'mito'], match: ['mitolog', 'divinit', 'mito', 'dei '] }),
    T('archeologia', 'Archeologia', 'Archaeology', 'Archéologie', 'Arqueología'),
  ] },
  { id: 'well', l: { it: 'Benessere', en: 'Wellbeing', fr: 'Bien-être', es: 'Bienestar' }, topics: [
    T('sonno-e-salute', 'Sonno e salute', 'Sleep and health', 'Sommeil et santé', 'Sueño y salud', { seeds: ['sonno', 'insonnia', 'disturbi del sonno', 'ritmo circadiano'], match: ['sonno', 'insonn', 'dormi', 'circad'] }),
    T('nutrizione', 'Nutrizione', 'Nutrition', 'Nutrition', 'Nutrición', { match: ['nutri', 'aliment', 'dieta'] }),
    T('meditazione', 'Meditazione', 'Meditation', 'Méditation', 'Meditación'),
    T('sport', 'Sport', 'Sport', 'Sport', 'Deporte'),
    T('finanza-personale', 'Finanza personale', 'Personal finance', 'Finances personnelles', 'Finanzas personales', { seeds: ['finanza personale', 'risparmio', 'investimento', 'bilancio familiare'], match: ['finanz', 'rispar', 'invest', 'denaro', 'bilanc'] }),
  ] },
]

export const TOPICS = CATS.flatMap((c) => c.topics.map((t) => ({ ...t, cat: c.id, seeds: t.seeds ?? [t.l.it] })))
