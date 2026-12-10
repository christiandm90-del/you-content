// Argomenti del feed Crescita. Gli id sono stabili (non cambiarli mai: finiscono negli indirizzi dei pacchetti e nello stato degli utenti).
// hubs:   voci "madre" di it.wikipedia: si prendono le voci a cui puntano (introduzione + "Voci correlate"/"Vedi anche"); i redirect vengono seguiti.
// deep:   espande di un secondo livello partendo dalle voci più lunghe (utile per animali, piante...).
// people: quota massima di voci su persone (0-1, predefinito 0.2). places: ammette luoghi (stati, città, monti...).
// seeds/match: ricerche e parole chiave di appoggio (le voci trovate solo per ricerca devono contenere l'argomento nel titolo o nel testo).
export const LANGS = ['it', 'en', 'fr', 'es']

const T = (id, it, en, fr, es, extra = {}) => ({ id, l: { it, en, fr, es }, ...extra })

export const CATS = [
  { id: 'mind', l: { it: 'Mente', en: 'Mind', fr: 'Esprit', es: 'Mente' }, topics: [
    T('psicologia', 'Psicologia', 'Psychology', 'Psychologie', 'Psicología', { hubs: ['Psicologia', 'Psicologia sociale', 'Psicologia cognitiva', 'Psicologia dello sviluppo', 'Psicologia clinica'], people: 0.35 }),
    T('comunicazione', 'Comunicazione', 'Communication', 'Communication', 'Comunicación', { hubs: ['Comunicazione', 'Comunicazione non verbale', 'Teoria della comunicazione', 'Linguaggio del corpo', 'Ascolto attivo'] }),
    T('emozioni', 'Emozioni', 'Emotions', 'Émotions', 'Emociones', { hubs: ['Emozione', 'Intelligenza emotiva', 'Sentimento', 'Paura', 'Rabbia', 'Gioia'], match: ['emozion', 'emotiv', 'sentiment'], people: 0.15 }),
    T('memoria', 'Memoria', 'Memory', 'Mémoire', 'Memoria', { hubs: ['Memoria (psicologia)', 'Memoria a breve termine', 'Memoria a lungo termine', 'Mnemotecnica', 'Amnesia'], match: ['memoria', 'ricord', 'mnemo'] }),
    T('palazzo-della-memoria', 'Palazzo della memoria', 'Memory palace', 'Palais de mémoire', 'Palacio de la memoria', { hubs: ['Metodo dei loci', 'Mnemotecnica', 'Arte della memoria', 'Memoria (psicologia)'], match: ['mnemo', 'loci', 'palazzo della memoria', 'arte della memoria'] }),
    T('filosofia', 'Filosofia', 'Philosophy', 'Philosophie', 'Filosofía', { hubs: ['Filosofia', 'Storia della filosofia', 'Metafisica', 'Epistemologia', 'Logica', 'Filosofia della mente'], people: 0.45 }),
  ] },
  { id: 'people', l: { it: 'Persone e relazioni', en: 'People and relationships', fr: 'Personnes et relations', es: 'Personas y relaciones' }, topics: [
    T('psicologia-quotidiana', 'Psicologia nella vita reale', 'Everyday psychology', 'Psychologie du quotidien', 'Psicología cotidiana', { hubs: ['Bias cognitivo', 'Effetto Dunning-Kruger', 'Dissonanza cognitiva', 'Euristica', 'Effetto alone', 'Conformismo', 'Pregiudizio di conferma', 'Effetto framing'], match: ['bias', 'cognitiv', 'euristic'], people: 0.1 }),
    T('psicologia-oscura', 'Psicologia oscura', 'Dark psychology', 'Psychologie noire', 'Psicología oscura', { hubs: ['Triade oscura', 'Machiavellismo', 'Narcisismo', 'Psicopatia', 'Manipolazione psicologica', 'Gaslighting', 'Persuasione', 'Propaganda', 'Ingegneria sociale (sicurezza informatica)'], match: ['manipolaz', 'narcis', 'psicopat', 'machiavell', 'persuasi'], people: 0.15 }),
    T('carisma', 'Carisma', 'Charisma', 'Charisme', 'Carisma', { hubs: ['Carisma', 'Leadership', 'Persuasione', 'Influenza sociale', 'Autorità', 'Retorica'], match: ['carism', 'leadership', 'persuasi'], people: 0.3 }),
    T('leggere-le-persone', 'Leggere le persone', 'Reading people', 'Lire les gens', 'Leer a las personas', { hubs: ['Linguaggio del corpo', 'Comunicazione non verbale', 'Microespressione', 'Prossemica', 'Espressione facciale', 'Paul Ekman'], match: ['linguaggio del corpo', 'non verbal', 'espression', 'gestualit'], people: 0.2 }),
    T('empatia', 'Empatia', 'Empathy', 'Empathie', 'Empatía', { hubs: ['Empatia', 'Neuroni specchio', 'Intelligenza emotiva', 'Compassione', 'Altruismo', 'Simpatia'], match: ['empati', 'compassion', 'altruism'], people: 0.15 }),
    T('relazioni-amorose', 'Relazioni amorose', 'Romantic relationships', 'Relations amoureuses', 'Relaciones amorosas', { hubs: ['Amore', 'Innamoramento', 'Teoria dell\'attaccamento', 'Relazione sentimentale', 'Matrimonio', 'Amicizia', 'Gelosia'], match: ['amore', 'amoros', 'innamor', 'relazione sentimentale', 'attaccamento'], people: 0.2 }),
  ] },
  { id: 'society', l: { it: 'Società e valori', en: 'Society and values', fr: 'Société et valeurs', es: 'Sociedad y valores' }, topics: [
    T('rispetto-e-galateo', 'Rispetto e buone maniere', 'Respect and manners', 'Respect et savoir-vivre', 'Respeto y buenos modales', { hubs: ['Galateo', 'Etichetta', 'Cortesia', 'Rispetto', 'Buon costume', 'Costume (società)'], match: ['galateo', 'etichett', 'cortesi', 'rispett', 'buon costume', 'maniere'], people: 0.1 }),
    T('etica', 'Etica', 'Ethics', 'Éthique', 'Ética', { hubs: ['Etica', 'Bioetica', 'Morale', 'Deontologia', 'Utilitarismo', 'Etica applicata'], people: 0.35 }),
    T('giustizia', 'Giustizia', 'Justice', 'Justice', 'Justicia', { hubs: ['Giustizia', 'Teoria della giustizia', 'Giustizia riparativa', 'Diritto naturale', 'Equità', 'Stato di diritto'], match: ['giustizi', 'equit', 'stato di diritto'], people: 0.3 }),
    T('diritto', 'Diritto e leggi', 'Law', 'Droit et lois', 'Derecho y leyes', { hubs: ['Diritto', 'Diritto civile', 'Diritto penale', 'Diritto costituzionale', 'Costituzione della Repubblica Italiana', 'Diritto internazionale', 'Diritto dell\'Unione europea'], match: ['diritto', 'giuridic', 'legge', 'costituzion'], people: 0.25 }),
    T('relazioni-pubbliche', 'Relazioni pubbliche', 'Public relations', 'Relations publiques', 'Relaciones públicas', { hubs: ['Relazioni pubbliche', 'Comunicazione d\'impresa', 'Marketing', 'Reputazione', 'Networking', 'Ufficio stampa'], match: ['relazioni pubbliche', 'reputazion', 'ufficio stampa', 'networking'], people: 0.2 }),
    T('moda', 'Moda', 'Fashion', 'Mode', 'Moda', { hubs: ['Moda', 'Storia della moda', 'Alta moda', 'Abbigliamento', 'Stile (moda)', 'Tessuto'], people: 0.3 }),
    T('comicita', 'Comicità e umorismo', 'Humor', 'Humour', 'Humor', { hubs: ['Umorismo', 'Comicità', 'Satira', 'Commedia', 'Ironia', 'Barzelletta', 'Cabaret'], match: ['umor', 'comic', 'satir', 'ironi', 'barzellett'], people: 0.35 }),
  ] },
  { id: 'words', l: { it: 'Parole', en: 'Words', fr: 'Mots', es: 'Palabras' }, topics: [
    T('etimologia', 'Etimologia', 'Etymology', 'Étymologie', 'Etimología', { hubs: ['Etimologia', 'Prestito linguistico', 'Neologismo', 'Latinismo', 'Calco linguistico', 'Eponimo'], match: ['etimolog', 'prestit', 'neologism', 'latinism'], people: 0.05 }),
    T('modi-di-dire', 'Modi di dire', 'Idioms', 'Expressions idiomatiques', 'Modismos', { hubs: ['Frase idiomatica', 'Locuzioni latine', 'Proverbio', 'Metafora', 'Detto popolare'], match: ['modo di dire', 'modi di dire', 'locuzion', 'idiomatic', 'espressione idiomatica'], people: 0.05 }),
    T('linguistica', 'Linguistica', 'Linguistics', 'Linguistique', 'Lingüística', { hubs: ['Linguistica', 'Fonologia', 'Morfologia (linguistica)', 'Sintassi', 'Semantica', 'Pragmatica', 'Sociolinguistica'], people: 0.2 }),
    T('retorica', 'Retorica', 'Rhetoric', 'Rhétorique', 'Retórica', { hubs: ['Retorica', 'Figura retorica', 'Argomentazione', 'Fallacia logica', 'Oratoria'], match: ['retoric', 'argomentaz', 'fallaci'], people: 0.2 }),
    T('proverbi', 'Proverbi', 'Proverbs', 'Proverbes', 'Proverbios', { hubs: ['Proverbio', 'Aforisma', 'Massima', 'Detto popolare', 'Sapienza popolare'], match: ['proverb', 'detto', 'massima', 'aforism', 'adagio'], people: 0.05 }),
  ] },
  { id: 'geo', l: { it: 'Geografia', en: 'Geography', fr: 'Géographie', es: 'Geografía' }, topics: [
    T('geografia', 'Geografia', 'Geography', 'Géographie', 'Geografía', { hubs: ['Geografia', 'Geografia fisica', 'Geografia umana', 'Cartografia', 'Continente', 'Clima'], places: true, people: 0.05 }),
    T('capitali-del-mondo', 'Capitali del mondo', 'World capitals', 'Capitales du monde', 'Capitales del mundo', { hubs: ['Capitale (città)', 'Capitali dell\'Europa', 'Capitali dell\'Asia', 'Capitali dell\'Africa', 'Capitali dell\'America', 'Capitali dell\'Oceania', 'Elenco delle capitali degli Stati del mondo'], places: true, people: 0, match: ['capitale'] }),
    T('vulcani', 'Vulcani', 'Volcanoes', 'Volcans', 'Volcanes', { hubs: ['Vulcano', 'Eruzione vulcanica', 'Vulcanologia', 'Supervulcano', 'Magma', 'Lista di vulcani'], places: true, people: 0.05, match: ['vulcan'] }),
    T('oceani', 'Oceani', 'Oceans', 'Océans', 'Océanos', { hubs: ['Oceano', 'Oceano Pacifico', 'Oceano Atlantico', 'Oceano Indiano', 'Oceano Artico', 'Oceano Antartico', 'Corrente oceanica'], places: true, people: 0.05, match: ['ocean'] }),
    T('culture-del-mondo', 'Culture del mondo', 'World cultures', 'Cultures du monde', 'Culturas del mundo', { hubs: ['Cultura', 'Antropologia culturale', 'Tradizione', 'Etnia', 'Patrimonio mondiale dell\'umanità', 'Festa'], places: true, people: 0.1 }),
  ] },
  { id: 'science', l: { it: 'Scienza', en: 'Science', fr: 'Science', es: 'Ciencia' }, topics: [
    T('fisica', 'Fisica', 'Physics', 'Physique', 'Física', { hubs: ['Fisica', 'Meccanica classica', 'Termodinamica', 'Elettromagnetismo', 'Meccanica quantistica', 'Relatività generale', 'Fisica delle particelle'], people: 0.35 }),
    T('chimica', 'Chimica', 'Chemistry', 'Chimie', 'Química', { hubs: ['Chimica', 'Tavola periodica degli elementi', 'Legame chimico', 'Reazione chimica', 'Chimica organica', 'Acido', 'Metallo'], people: 0.2 }),
    T('biologia', 'Biologia', 'Biology', 'Biologie', 'Biología', { hubs: ['Biologia', 'Cellula', 'Evoluzione', 'Genetica', 'DNA', 'Metabolismo'], people: 0.25 }),
    T('matematica', 'Matematica', 'Mathematics', 'Mathématiques', 'Matemáticas', { hubs: ['Matematica', 'Algebra', 'Geometria', 'Analisi matematica', 'Teoria dei numeri', 'Probabilità', 'Statistica'], people: 0.4 }),
    T('neuroscienze', 'Neuroscienze', 'Neuroscience', 'Neurosciences', 'Neurociencia', { hubs: ['Neuroscienze', 'Cervello', 'Neurone', 'Sistema nervoso', 'Neuropsicologia', 'Neurotrasmettitore'], match: ['neuro', 'cervell'], people: 0.25 }),
  ] },
  { id: 'space', l: { it: 'Spazio', en: 'Space', fr: 'Espace', es: 'Espacio' }, topics: [
    T('astronomia', 'Astronomia', 'Astronomy', 'Astronomie', 'Astronomía', { hubs: ['Astronomia', 'Stella', 'Galassia', 'Costellazione', 'Cosmologia', 'Telescopio'], people: 0.3 }),
    T('sistema-solare', 'Sistema solare', 'Solar System', 'Système solaire', 'Sistema solar', { hubs: ['Sistema solare', 'Sole', 'Mercurio (astronomia)', 'Venere (astronomia)', 'Terra', 'Marte (astronomia)', 'Giove (astronomia)', 'Saturno (astronomia)', 'Urano (astronomia)', 'Nettuno (astronomia)', 'Luna', 'Cometa', 'Asteroide', 'Pianeta nano'], people: 0.1 }),
    T('esplorazione-spaziale', 'Esplorazione spaziale', 'Space exploration', 'Exploration spatiale', 'Exploración espacial', { hubs: ['Esplorazione spaziale', 'Astronautica', 'Programma Apollo', 'Agenzia spaziale', 'Stazione spaziale internazionale', 'Razzo vettore'], people: 0.3 }),
    T('buchi-neri', 'Buchi neri', 'Black holes', 'Trous noirs', 'Agujeros negros', { hubs: ['Buco nero', 'Relatività generale', 'Stella di neutroni', 'Supernova', 'Orizzonte degli eventi', 'Radiazione di Hawking'], people: 0.15 }),
    T('esopianeti', 'Esopianeti', 'Exoplanets', 'Exoplanètes', 'Exoplanetas', { hubs: ['Pianeta extrasolare', 'Zona abitabile', 'Metodo del transito', 'Metodo della velocità radiale', 'Telescopio spaziale Kepler'], people: 0.1 }),
  ] },
  { id: 'skills', l: { it: 'Skills', en: 'Skills', fr: 'Compétences', es: 'Habilidades' }, topics: [
    T('produttivita', 'Produttività', 'Productivity', 'Productivité', 'Productividad', { hubs: ['Produttività', 'Gestione del tempo', 'Tecnica del pomodoro', 'Getting Things Done', 'Procrastinazione', 'Abitudine'], seeds: ['Gestione del tempo', 'Procrastinazione'], match: ['produttiv', 'gestione del tempo', 'procrastin'], people: 0.1 }),
    T('public-speaking', 'Public speaking', 'Public speaking', 'Prise de parole en public', 'Hablar en público', { hubs: ['Oratoria', 'Retorica', 'Discorso', 'Comunicazione non verbale', 'Linguaggio del corpo', 'Ansia da prestazione'], seeds: ['public speaking', 'parlare in pubblico'], match: ['public speaking', 'oratoria', 'parlare in pubblico', 'discorso'], people: 0.3 }),
    T('scrittura', 'Scrittura', 'Writing', 'Écriture', 'Escritura', { hubs: ['Scrittura', 'Scrittura creativa', 'Narratologia', 'Stile (letteratura)', 'Punteggiatura', 'Sceneggiatura'], people: 0.2 }),
    T('problem-solving', 'Problem solving', 'Problem solving', 'Résolution de problèmes', 'Resolución de problemas', { hubs: ['Problem solving', 'Pensiero critico', 'Pensiero laterale', 'Decision making', 'Euristica', 'Creatività'], seeds: ['Problem solving', 'Pensiero laterale'], match: ['problem solving', 'pensiero critico', 'pensiero laterale', 'decision'], people: 0.15 }),
    T('apprendimento', 'Apprendimento', 'Learning', 'Apprentissage', 'Aprendizaje', { hubs: ['Apprendimento', 'Metodo di studio', 'Pedagogia', 'Didattica', 'Teoria delle intelligenze multiple', 'Mappa mentale'], match: ['apprendiment', 'metodo di studio', 'didattic', 'pedagog'], people: 0.25 }),
  ] },
  { id: 'music', l: { it: 'Musica', en: 'Music', fr: 'Musique', es: 'Música' }, topics: [
    T('teoria-musicale', 'Teoria musicale', 'Music theory', 'Théorie musicale', 'Teoría musical', { hubs: ['Teoria musicale', 'Armonia (musica)', 'Scala musicale', 'Accordo (musica)', 'Intervallo (musica)', 'Ritmo', 'Notazione musicale', 'Tonalità'], people: 0.15 }),
    T('storia-della-musica', 'Storia della musica', 'Music history', 'Histoire de la musique', 'Historia de la música', { hubs: ['Storia della musica', 'Musica medievale', 'Musica rinascimentale', 'Musica barocca', 'Musica classica', 'Romanticismo musicale', 'Musica contemporanea'], people: 0.4 }),
    T('strumenti-musicali', 'Strumenti musicali', 'Musical instruments', 'Instruments de musique', 'Instrumentos musicales', { hubs: ['Strumento musicale', 'Strumento a corda', 'Strumento a fiato', 'Strumento a percussione', 'Strumento a tastiera', 'Orchestra'], deep: true, people: 0.05 }),
    T('jazz', 'Jazz', 'Jazz', 'Jazz', 'Jazz', { hubs: ['Jazz', 'Storia del jazz', 'Swing (genere musicale)', 'Bebop', 'Free jazz', 'Jazz fusion', 'Blues'], people: 0.5 }),
    T('musica-classica', 'Musica classica', 'Classical music', 'Musique classique', 'Música clásica', { hubs: ['Musica classica', 'Compositore', 'Sinfonia', 'Opera lirica', 'Concerto', 'Sonata'], people: 0.5 }),
  ] },
  { id: 'nature', l: { it: 'Natura', en: 'Nature', fr: 'Nature', es: 'Naturaleza' }, topics: [
    T('animali', 'Animali', 'Animals', 'Animaux', 'Animales', { hubs: ['Animalia', 'Mammiferi', 'Uccelli', 'Rettili', 'Anfibi', 'Pesci', 'Insetti', 'Predatore', 'Migrazione animale'], deep: true, people: 0 }),
    T('piante', 'Piante', 'Plants', 'Plantes', 'Plantas', { hubs: ['Plantae', 'Albero', 'Fiore', 'Fotosintesi', 'Botanica', 'Pianta carnivora', 'Pianta medicinale'], deep: true, people: 0.05 }),
    T('ecologia', 'Ecologia', 'Ecology', 'Écologie', 'Ecología', { hubs: ['Ecologia', 'Ecosistema', 'Biodiversità', 'Catena alimentare', 'Cambiamento climatico', 'Bioma'], places: true, people: 0.1 }),
    T('dinosauri', 'Dinosauri', 'Dinosaurs', 'Dinosaures', 'Dinosaurios', { hubs: ['Dinosauria', 'Mesozoico', 'Paleontologia', 'Tyrannosaurus', 'Cretaceo', 'Giurassico', 'Estinzione di massa del Cretaceo-Paleogene'], deep: true, people: 0.05, match: ['dinosaur'] }),
    T('insetti', 'Insetti', 'Insects', 'Insectes', 'Insectos', { hubs: ['Insecta', 'Ape', 'Formica', 'Farfalla', 'Coleotteri', 'Entomologia'], deep: true, people: 0.05 }),
  ] },
  { id: 'history', l: { it: 'Storia e arte', en: 'History and art', fr: 'Histoire et art', es: 'Historia y arte' }, topics: [
    T('storia', 'Storia', 'History', 'Histoire', 'Historia', { hubs: ['Storia', 'Storia antica', 'Storia medievale', 'Storia moderna', 'Storia contemporanea', 'Preistoria', 'Impero romano'], places: true, people: 0.35 }),
    T('arte', 'Arte', 'Art', 'Art', 'Arte', { hubs: ['Arte', 'Storia dell\'arte', 'Pittura', 'Scultura', 'Rinascimento', 'Impressionismo', 'Cubismo', 'Barocco'], people: 0.4 }),
    T('architettura', 'Architettura', 'Architecture', 'Architecture', 'Arquitectura', { hubs: ['Architettura', 'Storia dell\'architettura', 'Architettura gotica', 'Architettura romanica', 'Architettura barocca', 'Architettura moderna'], people: 0.3 }),
    T('mitologia', 'Mitologia', 'Mythology', 'Mythologie', 'Mitología', { hubs: ['Mitologia', 'Mitologia greca', 'Mitologia romana', 'Mitologia norrena', 'Mitologia egizia', 'Divinità'], deep: true, people: 0.1, match: ['mitolog', 'divinit'] }),
    T('archeologia', 'Archeologia', 'Archaeology', 'Archéologie', 'Arqueología', { hubs: ['Archeologia', 'Archeologia classica', 'Preistoria', 'Egittologia', 'Sito archeologico', 'Datazione al radiocarbonio'], places: true, people: 0.15 }),
  ] },
  { id: 'well', l: { it: 'Benessere', en: 'Wellbeing', fr: 'Bien-être', es: 'Bienestar' }, topics: [
    T('sonno-e-salute', 'Sonno e salute', 'Sleep and health', 'Sommeil et santé', 'Sueño y salud', { hubs: ['Sonno', 'Insonnia', 'Ritmo circadiano', 'Igiene del sonno', 'Sogno', 'Melatonina'], match: ['sonno', 'insonn', 'dormi', 'circad'], people: 0.05 }),
    T('nutrizione', 'Nutrizione', 'Nutrition', 'Nutrition', 'Nutrición', { hubs: ['Nutrizione', 'Alimentazione', 'Dieta mediterranea', 'Vitamina', 'Proteina', 'Carboidrato', 'Lipidi'], match: ['nutri', 'aliment', 'dieta'], people: 0.05 }),
    T('meditazione', 'Meditazione', 'Meditation', 'Méditation', 'Meditación', { hubs: ['Meditazione', 'Mindfulness', 'Yoga', 'Respirazione', 'Zen'], people: 0.15 }),
    T('sport', 'Sport', 'Sport', 'Sport', 'Deporte', { hubs: ['Sport', 'Atletica leggera', 'Nuoto', 'Ciclismo', 'Giochi olimpici', 'Allenamento', 'Pallacanestro'], people: 0.3 }),
    T('finanza-personale', 'Finanza personale', 'Personal finance', 'Finances personnelles', 'Finanzas personales', { hubs: ['Finanza personale', 'Risparmio', 'Investimento', 'Bilancio familiare', 'Interesse composto', 'Inflazione', 'Fondo comune di investimento'], match: ['finanz', 'rispar', 'invest', 'denaro', 'bilanc'], people: 0.1 }),
  ] },
]

export const TOPICS = CATS.flatMap((c) => c.topics.map((t) => ({ ...t, cat: c.id, seeds: t.seeds ?? [t.l.it], hubs: t.hubs ?? [] })))