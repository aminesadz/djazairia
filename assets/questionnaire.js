// Questionnaire « Créer mon entreprise ». Les questions et les règles sont séparées de l'affichage pour servir plus tard à une vraie plateforme.
// Tout reste dans le navigateur (sessionStorage) jusqu'à l'envoi par WhatsApp ou email. Ne jamais demander de numéro de pièce, de date de naissance ni de document.
// Sources lues le 24 déc. 2026 : AAPI (formes, étapes, pièces), KPMG Algérie 2025 (SPA, SARL, notaire, apports), loi 22-23 (auto-entrepreneur, art. 2, 3 et 7),
// loi 22-09 (SPAS), loi 20-07 art. 49 et 50 modifiés (51 % national résident), décret 06-454 (carte professionnelle), ministère de l'Intérieur (même carte),
// consulats d'Algérie à Londres et Washington (procuration : en personne, citoyens algériens), code civil art. 571 à 589 (mandat, procuration spéciale).
// Ce qui n'est pas certain s'affiche « à confirmer ». Relire ces règles à chaque loi de finances.
{
  // Une page, un questionnaire : le script lit celui qui le précède. data-parcours="diaspora" fixe la création, la procuration et la vie à l'étranger (Amine, 26 déc. 2026).
  const zone = document.currentScript.previousElementSibling.querySelector('[data-questionnaire]'), DIASPORA = zone.dataset.parcours === 'diaspora', FIXE = DIASPORA ? { projet: 'creation', signature: 'pack' } : {};
  const NSP = ['nsp', 'Je ne sais pas encore'];
  const cree = v => v.projet === 'creation', seul = v => v.equipe === 'seul', plusieurs = v => v.equipe === 'plusieurs';
  const resident = v => v.profil === 'resident' || v.residence === 'carte';
  const liensEtranger = v => v.profil === 'diaspora' || v.profil === 'etranger' || v.associes_etranger === 'oui';
  const absent = v => !!v.signature && v.signature !== 'oui', pack = v => v.signature === 'pack';
  // Auto-entrepreneur : résider en Algérie, hors professions réglementées, libérales et artisanat
  const autoPossible = v => seul(v) && resident(v) && ['numerique', 'services'].includes(v.secteur) && v.reglementee === 'non' && v.label !== 'oui';
  const NOMS = { auto: 'Auto-entrepreneur', pp: 'Personne physique', eurl: 'EURL', sarl: 'SARL', snc: 'SNC', spa: 'SPA', spas: 'SPAS' };
  const DIRE = {
    auto: 'Une carte, pas de registre de commerce, moins de 5 millions de DA encaissés par an', pp: 'En votre nom, sans statuts. Vos biens personnels répondent des dettes',
    eurl: 'Une société pour une seule personne, au capital libre', sarl: 'De 2 à 50 associés, capital libre', snc: 'Au moins 2 associés, responsables des dettes sur leurs biens',
    spa: 'Au moins 7 associés et 1 million de DA de capital', spas: 'Réservée aux startups labellisées, en solo ou à plusieurs',
  };
  const possibles = v => v.label === 'oui' ? ['spas', ...(seul(v) ? ['eurl'] : ['sarl'])]
    : seul(v) ? ['eurl', ...(autoPossible(v) ? ['auto'] : []), ...(v.profil !== 'etranger' || v.residence === 'carte' ? ['pp'] : [])]
    : [...(v.nombre !== 'plus' ? ['sarl'] : []), ...(v.nombre !== 'petit' ? ['spa'] : []), 'snc'];
  const suggestion = v => v.label === 'oui' ? 'spas' : seul(v) ? (autoPossible(v) && v.recettes === 'moins' ? 'auto' : 'eurl') : v.nombre === 'plus' ? 'spa' : 'sarl';
  const forme = v => v.forme && v.forme !== 'conseil' ? v.forme : suggestion(v);
  const societe = v => cree(v) && !['auto', 'pp'].includes(forme(v));
  const POURQUOI = {
    auto: 'Vous démarrez en solo, avec une activité de service et des recettes limitées. C’est le statut le plus léger.', pp: 'Vous exercez en votre nom, sans statuts à signer.',
    eurl: 'Vous vous lancez en solo, et la société protège vos biens personnels. Vous pourrez accueillir des associés plus tard.', sarl: 'Vous êtes plusieurs, et chacun ne risque que ce qu’il apporte.',
    snc: 'Vous êtes plusieurs et vous acceptez de répondre des dettes ensemble.', spa: 'Vous êtes nombreux, ou vous prévoyez un capital important.', spas: 'Vous avez le label Startup : cette forme souple a été créée pour vous.',
  };

  // etape, id, question, aide, choix (ou champ texte), si
  const ETAPES = ['Votre projet', 'Vous', 'Votre activité', 'Votre société', 'Votre adresse'];
  const QUESTIONS = [
    { e: 0, id: 'projet', q: 'Quel est votre besoin ?', choix: [['creation', 'Créer mon entreprise', 'On vous guide question par question'], ['domiciliation', 'Seulement une domiciliation', 'Deux questions et c’est fini']] },
    { e: 4, id: 'situation', q: 'Où en est votre entreprise ?', si: v => v.projet === 'domiciliation', choix: [['transfert', 'Elle existe, je transfère son siège'], ['annexe', 'Elle existe, j’ouvre une annexe'], ['cours', 'Elle est en cours de création', 'Il ne me manque que l’adresse']] },
    { e: 1, id: 'pays', q: 'Dans quel pays vivez-vous ?', aide: 'Il nous dit quel consulat ou quel notaire vous concerne.', si: () => DIASPORA, choix: ['France', 'Canada', 'Espagne', 'Belgique', 'Royaume-Uni', 'Italie', 'Allemagne', 'États-Unis'].map(p => [p, p]).concat([['autre', 'Un autre pays']]) },
    { e: 1, id: 'pays_autre', q: 'Quel est ce pays ?', si: v => v.pays === 'autre', champ: 'Par exemple : Suisse' },
    { e: 1, id: 'profil', q: DIASPORA ? 'Avez-vous la nationalité algérienne ?' : 'Quelle est votre situation ?', aide: DIASPORA ? 'Elle change la façon de signer votre procuration.' : 'Si vous en avez deux, dont l’algérienne, prenez l’une des deux premières réponses.', si: cree, choix: DIASPORA ? [['diaspora', 'Oui, seule ou avec une autre'], ['etranger', 'Non']] : [['resident', 'Nationalité algérienne, je vis en Algérie'], ['diaspora', 'Nationalité algérienne, je vis à l’étranger'], ['etranger', 'Autre nationalité']] },
    { e: 1, id: 'residence', q: 'Vivez-vous en Algérie ?', si: v => !DIASPORA && v.profil === 'etranger', choix: [['carte', 'Oui, avec une carte de résident'], ['sans', 'Oui, sans carte de résident'], ['non', 'Non, je vis dans un autre pays']] },
    { e: 1, id: 'wilaya', q: 'Êtes-vous à Alger ?', si: v => v.profil === 'resident', choix: [['alger', 'Oui'], ['autre', 'Non, dans une autre wilaya']] },
    { e: 1, id: 'signature', q: 'Qui fera les démarches à Alger ?', aide: 'Avec une procuration, une personne de confiance peut les faire à votre place.', si: v => !DIASPORA && (v.profil === 'diaspora' || v.residence === 'non'), choix: [['pack', 'Votre équipe, avec ma procuration', 'C’est le Pack Diaspora'], ['proche', 'Un proche, avec ma procuration'], ['oui', 'Moi, je viendrai signer'], NSP] },
    { e: 1, id: 'procuration', q: 'Où en est votre procuration ?', aide: 'Elle nous permet d’avancer pour vous à Alger. Ne la signez pas avant que le notaire ait validé le texte.', si: () => DIASPORA, choix: [['non', 'Je ne l’ai pas encore'], ['texte', 'J’ai un texte, à faire valider'], ['oui', 'Elle est déjà signée'], NSP] },
    { e: 2, id: 'secteur', q: 'Dans quel domaine ?', si: cree, choix: [['numerique', 'Numérique et IA'], ['services', 'Conseil et services'], ['commerce', 'Commerce'], ['import', 'Importation pour revendre'], ['production', 'Production ou industrie'], ['batiment', 'Bâtiment et travaux'], ['restauration', 'Restauration et tourisme'], ['strategique', 'Énergie, mines, pharmacie ou transport'], ['autre', 'Autre domaine']] },
    { e: 2, id: 'activite', q: 'Votre activité, en une phrase ?', aide: 'Elle servira à trouver le bon code d’activité au registre de commerce. Vous pouvez passer.', si: cree, champ: 'Par exemple : création de sites web pour les commerces' },
    { e: 2, id: 'reglementee', q: 'Faut-il une autorisation pour l’exercer ?', aide: 'C’est le cas, par exemple, d’une pharmacie, d’une agence de voyages ou d’une auto-école.', si: cree, choix: [['non', 'Non'], ['oui', 'Oui, un agrément ou une autorisation'], NSP] },
    { e: 2, id: 'label', q: 'Avez-vous le label « Startup » ?', aide: 'Il est délivré par le ministère chargé des startups.', si: v => cree(v) && ['numerique', 'production', 'autre', 'strategique'].includes(v.secteur), choix: [['oui', 'Oui'], ['cours', 'Pas encore, mais je le veux'], ['non', 'Non']] },
    { e: 3, id: 'equipe', q: 'En solo ou à plusieurs ?', si: cree, choix: [['seul', 'En solo'], ['plusieurs', 'À plusieurs']] },
    { e: 3, id: 'nombre', q: 'Combien d’associés, vous compris ?', si: plusieurs, choix: [['petit', 'De 2 à 6'], ['moyen', 'De 7 à 50'], ['plus', 'Plus de 50'], NSP] },
    { e: 3, id: 'associes_etranger', q: 'L’un de vos associés est-il étranger, ou installé à l’étranger ?', si: plusieurs, choix: [['non', 'Non'], ['oui', 'Oui'], NSP] },
    { e: 3, id: 'parts', q: 'Comment partagez-vous la société ?', si: plusieurs, choix: [['egales', 'À parts égales'], ['majoritaire', 'Un associé a la majorité'], ['autre', 'Autrement'], NSP] },
    { e: 3, id: 'recettes', q: 'Combien pensez-vous encaisser par an, au début ?', si: v => cree(v) && autoPossible(v), choix: [['moins', 'Moins de 5 millions de DA'], ['plus', '5 millions de DA ou plus'], NSP] },
    { e: 3, id: 'forme', q: 'Une forme juridique en tête ?', aide: 'Seules les formes possibles avec vos réponses sont proposées.', si: cree, choix: v => [['conseil', 'Conseillez-moi', `D’après vos réponses : ${NOMS[suggestion(v)]}`], ...possibles(v).map(f => [f, NOMS[f], DIRE[f]])] },
    { e: 3, id: 'noms', q: 'Quel nom pour votre société ?', aide: 'Proposez-en jusqu’à quatre, dans l’ordre de préférence. Le CNRC vérifie lequel est libre. Vous pouvez passer.', si: societe, champs: ['Premier choix', 'Deuxième choix', 'Troisième choix', 'Quatrième choix'] },
    { e: 3, id: 'capital', q: 'Quel capital au départ ?', aide: 'C’est la somme ou les biens que les associés mettent dans la société.', si: societe, choix: v => [...(forme(v) === 'spa' ? [] : [['petit', '100 000 DA ou moins'], ['moyen', 'De 100 000 à 1 million de DA']]), ['grand', '1 million de DA ou plus'], NSP] },
    { e: 3, id: 'apports', q: 'Qu’apportez-vous à la société ?', si: societe, choix: [['argent', 'De l’argent'], ['biens', 'Du matériel, un local ou un brevet'], ['deux', 'Les deux'], NSP] },
    { e: 3, id: 'gerant', q: 'Qui va la diriger ?', si: societe, choix: v => [['moi', 'Moi'], ...(plusieurs(v) ? [['associe', 'Un autre associé']] : []), ['autre', 'Une autre personne'], NSP] },
    { e: 4, id: 'siege', q: 'Où sera l’adresse de l’entreprise ?', aide: v => forme(v) === 'auto' ? 'Un auto-entrepreneur peut s’installer chez lui ou dans un espace de travail partagé.' : 'Il faut une adresse justifiée pour obtenir le registre de commerce.', si: cree, choix: [['djazairia', 'Chez DjazairIA, à Alger Centre'], ['local', 'J’ai déjà un local'], NSP] },
    { e: 4, id: 'formule', q: 'Quelle formule vous convient ?', si: v => v.projet === 'domiciliation' || v.siege === 'djazairia', choix: [['simple', 'Simple', 'L’adresse'], ['services', 'Services', 'L’adresse, le courrier, 15 h de coworking pour une personne et 4 h de salle par mois'], ['premium', 'Premium', 'L’adresse, le courrier, le coworking illimité pour une personne et 10 h de salle par mois'], NSP] },
    { e: 4, id: 'date', q: 'Quand voulez-vous démarrer ?', si: cree, choix: [['vite', 'Le plus tôt possible'], ['trimestre', 'Dans les trois mois'], ['tard', 'Plus tard'], ['info', 'Je me renseigne']] },
    { e: 4, id: 'paiement', q: 'Comment préférez-vous payer ?', aide: 'Rien n’est à payer maintenant. Nous validons d’abord votre dossier ensemble.', si: () => DIASPORA, choix: [['lien', 'Par un lien de paiement en ligne'], ['virement', 'Par virement bancaire'], NSP] },
    { e: 4, id: 'plus', q: 'Autre chose vous aiderait ?', aide: 'Choisissez tout ce qui vous intéresse.', si: cree, multi: true, choix: [['coworking', 'Un bureau en coworking'], ['incubateur', 'Être accompagné par l’incubateur'], ['formation', 'Me former'], ['label', 'Comprendre le label Startup']] },
  ];
  const COURT = { projet: 'Besoin', pays: 'Pays', pays_autre: 'Autre pays', procuration: 'Procuration', paiement: 'Paiement souhaité', situation: 'Situation', profil: DIASPORA ? 'Nationalité algérienne' : 'Profil', residence: 'Vit en Algérie', wilaya: 'À Alger', signature: 'Démarches à Alger', secteur: 'Domaine', activite: 'Activité', reglementee: 'Autorisation nécessaire', label: 'Label Startup', equipe: 'Équipe', nombre: 'Associés', associes_etranger: 'Associé étranger ou à l’étranger', parts: 'Partage', recettes: 'Recettes prévues', forme: 'Forme souhaitée', noms: 'Noms', capital: 'Capital', apports: 'Apports', gerant: 'Direction', siege: 'Adresse', formule: 'Formule', date: 'Démarrage', plus: 'Intéressé aussi par' };

  function etapes(v) {
    const f = forme(v), adresse = v.siege === 'local' ? ['Justifier votre local', 'Avec un bail ou un titre de propriété.'] : ['Choisir l’adresse', 'La domiciliation chez DjazairIA se signe chez le notaire.'];
    if (f === 'auto') return [['S’inscrire en ligne', 'Auprès de l’Agence nationale de l’auto-entrepreneur, sur anae.dz.'], ['Choisir où travailler', 'Chez vous ou dans un espace de travail partagé.'], ['Recevoir la carte', 'Elle remplace le registre de commerce. La sécurité sociale suit.']];
    const fin = ['S’immatriculer au CNRC', 'Vous recevez le registre de commerce, puis le numéro fiscal.'], apres = ['Finir l’installation', 'Affiliation à la sécurité sociale et compte bancaire.'];
    if (f === 'pp') return [adresse, fin, apres];
    return [['Réserver le nom', 'Le CNRC le garde six mois.'], adresse, ['Signer les statuts', `Chez le notaire${absent(v) ? ', par vous ou par la personne que vous mandatez' : ''}. Le capital en argent est déposé à ce moment.`], ['Publier la société', 'Au bulletin officiel des annonces légales.'], fin, apres];
  }
  function pieces(v) {
    if (!cree(v)) return v.situation === 'cours' ? ['Le nom réservé auprès du CNRC', 'L’acte de naissance du gérant', 'Une copie de sa pièce d’identité'] : ['Les statuts de l’entreprise', 'Le registre de commerce actuel', 'Le NIF, numéro d’identification fiscale', 'L’acte de naissance et la pièce d’identité du gérant'];
    const f = forme(v);
    if (f === 'auto') return ['Votre pièce d’identité', 'Un justificatif de résidence', 'Une photo d’identité'];
    return [...(f === 'pp' ? ['Votre pièce d’identité'] : ['L’attestation de réservation du nom', plusieurs(v) || v.gerant !== 'moi' ? 'Les actes de naissance des associés et du gérant' : 'Votre acte de naissance', plusieurs(v) || v.gerant !== 'moi' ? 'Des copies légalisées de leurs pièces d’identité' : 'Des copies légalisées de votre pièce d’identité', ...(v.apports === 'biens' ? [] : ['Le justificatif de dépôt du capital'])]),
      v.siege === 'local' ? 'Le bail ou le titre de propriété du local' : 'Le contrat de domiciliation', ...(v.residence === 'carte' ? ['Votre carte de résident'] : []), ...(v.reglementee === 'oui' ? ['L’autorisation ou l’agrément de votre activité'] : []), ...(absent(v) ? ['La procuration, si vous ne venez pas signer', ...(v.profil === 'diaspora' ? [] : ['Son apostille ou sa légalisation, et sa traduction si besoin'])] : [])];
  }
  function attention(v) {
    if (!cree(v)) return [];
    const f = forme(v), a = [], restreint = ['import', 'strategique'].includes(v.secteur);
    if (restreint && liensEtranger(v)) a.push([v.secteur === 'import' ? 'Importer pour revendre' : 'Un secteur stratégique', 'La loi demande que 51 % au moins de la société appartiennent à des nationaux résidents. Le notaire doit confirmer comment elle s’applique à vous.']);
    else if (v.profil === 'etranger' && societe(v)) a.push(['Votre part dans la société', 'Dans la plupart des domaines, un étranger peut posséder toute la société. Seuls l’importation pour revendre et les secteurs stratégiques demandent 51 % de nationaux résidents.']);
    if (v.profil === 'etranger' && (v.gerant === 'moi' || f === 'pp')) a.push(['Diriger avec une autre nationalité', 'Une carte professionnelle de commerçant étranger se demande à la wilaya dans les 60 jours après l’immatriculation. Votre situation de séjour est à confirmer avec elle.']);
    if (v.residence === 'sans') a.push(['Votre séjour', 'Vous n’avez pas de carte de résident : voyez d’abord avec la wilaya ce que votre séjour permet.']);
    if (absent(v)) a.push(['Votre procuration', `${v.profil === 'diaspora' ? 'Vous la signez vous-même au consulat d’Algérie, avec votre passeport ou votre carte d’identité.' : 'Le consulat la réserve aux Algériens. Vous la signez chez un notaire de votre pays, puis vous la faites apostiller ou légaliser.'} Elle doit citer chaque démarche. Faites valider le texte par le notaire en Algérie avant de signer.`]);
    if ((v.profil === 'diaspora' || v.residence === 'non') && societe(v)) a.push(['La banque', 'Elle peut demander au gérant de venir pour ouvrir le compte, même avec une procuration. Un capital envoyé de l’étranger doit passer par la banque dès le départ.']);
    if (v.profil === 'etranger') a.push(['Documents étrangers', 'Traduction, légalisation ou apostille : la règle dépend du pays, à confirmer avec le notaire.']);
    if (v.profil === 'diaspora' && f === 'pp') a.push(['Exercer en votre nom depuis l’étranger', 'À confirmer avec le CNRC, une société est souvent plus simple.']);
    if (v.reglementee === 'oui') a.push(['Activité réglementée', 'L’autorisation est demandée pour l’immatriculation. Commencez par elle.']);
    if (v.reglementee === 'nsp') a.push(['Activité réglementée ou non', 'Nous le vérifions avec vous avant de lancer le dossier.']);
    if (['biens', 'deux'].includes(v.apports)) a.push(['Apporter des biens', 'Un commissaire aux apports peut devoir en fixer la valeur.']);
    if (['sarl', 'spa', 'spas'].includes(f)) a.push(['Commissaire aux comptes', 'Le notaire peut demander qu’il soit choisi dès la création.']);
    if (f === 'spas') a.push(['Votre label', 'La SPAS est réservée aux startups labellisées : gardez votre décision de label à portée de main.']);
    if (v.label === 'cours') a.push(['Le label Startup', `Vous pouvez commencer en ${NOMS[f]} et demander le label ensuite.`]);
    return a;
  }

  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)], esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const CLE = DIASPORA ? 'ouverture-diaspora' : 'ouverture';
  let r = {}, ou = 'projet', relecture = false, nom = '', mot = '', tel = '', mail = '', part = false;
  const envoi = zone.dataset.envoi;
  const lire = c => { try { return JSON.parse(sessionStorage.getItem(c)) } catch { return null } }, garder = () => { try { sessionStorage.setItem(CLE, JSON.stringify({ r, ou, relecture, nom, mot, tel, mail })) } catch {} };
  // Ne garde que les réponses aux questions encore visibles : changer un choix écarte ce qui n'a plus de sens
  const etat = () => { const v = { ...FIXE }, l = []; for (const q of QUESTIONS) { if (q.id in FIXE || q.si && !q.si(v)) continue; l.push(q); let x = r[q.id]; if (x !== undefined && q.choix && !q.multi && !choixDe(q, v).some(c => c[0] === x)) x = undefined; if (x !== undefined) v[q.id] = x; if (DIASPORA && x === 'etranger') v.residence = 'non'; } return { v, l }; };
  const choixDe = (q, v) => typeof q.choix === 'function' ? q.choix(v) : q.choix;
  const dit = (q, v) => { const x = v[q.id]; if (x === undefined || x === '' || x.length === 0) return ''; if (q.multi) return x.map(i => q.choix.find(c => c[0] === i)[1]).join(', '); if (q.champs) return x.filter(Boolean).join(', '); return q.choix ? choixDe(q, v).find(c => c[0] === x)[1] : x; };
  const suivant = () => { const { v, l } = etat(), i = l.findIndex(q => q.id === ou); const n = relecture ? l.find(q => v[q.id] === undefined) : l[i + 1]; ou = n ? n.id : 'fin'; if (!n) relecture = true; montrer(true); };
  const repondre = (id, x) => { r[id] = x; suivant(); };

  function message(v, l) {
    return ['Bonjour DjazairIA,', '', `Demande : ${DIASPORA ? 'Pack Diaspora' : cree(v) ? 'Créer mon entreprise' : 'Domiciliation'}`, ...(cree(v) ? [`Forme suggérée : ${NOMS[forme(v)]}`] : []), ...(pack(v) && !DIASPORA ? ['Offre : Pack Diaspora'] : []), ...l.filter(q => q.id !== 'projet' && dit(q, v)).map(q => `${COURT[q.id]} : ${dit(q, v)}`), `Nom : ${nom.trim()}`, ...(mot.trim() ? ['', mot.trim()] : [])].join('\n');
  }
  function resume(v, l) {
    const c = cree(v), f = c && forme(v), alertes = attention(v), li = x => x.map(t => `<li>${t}</li>`).join('');
    return `<div class="q-fin${c ? '' : ' q-court'}"><h1 tabindex="-1">${c ? `Votre projet : ${/^[AP]/.test(NOMS[f]) ? NOMS[f].toLowerCase() : `une ${NOMS[f]}`}` : 'Votre domiciliation est prête à demander'}</h1>
${c ? `<p class="chapo">${v.forme && v.forme !== 'conseil' && v.forme !== suggestion(v) ? `C’est votre choix. D’après vos réponses, nous aurions aussi regardé : ${NOMS[suggestion(v)]}.` : POURQUOI[f]}</p>` : ''}
<div class="deux haut"><div>${c ? `<h2>Les étapes</h2><ol class="q-etapes">${etapes(v).map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>` : ''}
${c && pack(v) ? `<div class="q-pack"><h2>Votre Pack Diaspora</h2><p>Nous sommes nous-mêmes de la diaspora, et c’est notre spécialité. Avec votre procuration, notre équipe suit la création et la domiciliation à Alger. Vous recevez l’avancement à distance.</p></div>` : ''}
<h2>À préparer</h2><ul class="coches">${li(pieces(v))}</ul><p class="q-note">N’envoyez aucun document ici.${c && f === 'auto' ? '' : ' Le notaire peut en demander d’autres.'}</p>
${alertes.length ? `<h2>Bon à savoir</h2><dl class="q-alertes">${alertes.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>` : ''}</div>
<aside><form novalidate class="q-envoi"><h2>Envoyez votre projet</h2><label for="q-nom">Votre nom</label><input id="q-nom" autocomplete="name" required aria-describedby="q-nom-erreur" value="${esc(nom)}"><p class="erreur" id="q-nom-erreur" hidden>Indiquez votre nom.</p>${envoi ? `<label for="q-tel">Téléphone ou WhatsApp</label><input id="q-tel" type="tel" autocomplete="tel" maxlength="30" aria-describedby="q-tel-erreur" value="${esc(tel)}"><label for="q-mail">ou email</label><input id="q-mail" type="email" autocomplete="email" maxlength="160" aria-describedby="q-tel-erreur" value="${esc(mail)}"><p class="erreur" id="q-tel-erreur" hidden>Indiquez un numéro ou un email valable pour vous répondre.</p><div class="piege" aria-hidden="true"><label for="q-site">Ne pas remplir</label><input id="q-site" name="site" tabindex="-1" autocomplete="off"></div>` : ''}<label for="q-mot">Une question ? <small>(facultatif)</small></label><textarea id="q-mot" rows="3">${esc(mot)}</textarea>
<div class="actions">${envoi ? '<button type="submit" class="bouton">Envoyer mon projet</button>' : ''}<a class="bouton${envoi ? ' clair' : ''}" data-envoi="wa" target="_blank" rel="noopener">Continuer sur WhatsApp</a>${envoi ? '' : '<a class="bouton clair" data-envoi="mail">Continuer par email</a>'}</div><p class="rassure">${envoi ? 'Vos réponses nous parviennent avec votre demande.' : 'Le message s’ouvre déjà rédigé, avec vos réponses. Vous le relisez avant de l’envoyer.'} Aucun paiement à cette étape.</p><p class="retour-envoi" role="status"></p></form></aside></div>
<details class="q-reponses"><summary>Relire ou modifier mes réponses</summary><ul>${l.map(q => `<li><span><small>${COURT[q.id]}</small>${esc(dit(q, v)) || 'Sans réponse'}</span><button type="button" data-aller="${q.id}">Modifier<span class="cache"> : ${COURT[q.id]}</span></button></li>`).join('')}</ul></details>
<p class="q-note">${c ? 'Cette orientation ne remplace pas l’avis du notaire. ' : ''}<button type="button" class="lien changer" data-zero>Tout recommencer</button></p></div>`;
  }
  function question(q, v, l) {
    const x = v[q.id], i = l.indexOf(q), aide = typeof q.aide === 'function' ? q.aide(v) : q.aide;
    // La longueur totale dépend des réponses : on montre l'étape, et une barre qui avance toujours
    const part = v.projet ? Math.round(100 * QUESTIONS.indexOf(q) / QUESTIONS.length) : 0;
    const choix = q.choix && `<ul class="choix q-choix">${choixDe(q, v).map(([k, t, d]) => `<li><button type="button" data-${q.multi ? 'multi' : 'rep'}="${k}" aria-pressed="${q.multi ? (x || []).includes(k) : x === k}"><span>${t}${d ? `<small>${d}</small>` : ''}</span></button></li>`).join('')}</ul>`;
    const champ = q.champ ? `<input class="q-champ" aria-label="${q.q}" maxlength="140" placeholder="${q.champ}" value="${esc(x || '')}">` : q.champs ? q.champs.map((t, n) => `<label for="q-c${n}">${t}</label><input class="q-champ" id="q-c${n}" maxlength="60" value="${esc((x || [])[n] || '')}">`).join('') : '';
    return `<div class="q-page">${v.projet === 'creation' ? `<p class="q-ou">${DIASPORA ? 'Pack Diaspora, ' + ETAPES[q.e].toLowerCase() : ETAPES[q.e]}</p>` : ''}${part ? `<div class="q-barre" aria-hidden="true"><i style="width:${part}%"></i></div>` : ''}<h1 tabindex="-1">${q.q}</h1>${aide ? `<p class="chapo">${aide}</p>` : ''}${choix || `<form class="q-texte" novalidate>${champ}</form>`}
<div class="actions">${i > 0 || relecture ? '<button type="button" class="bouton clair" data-retour>Retour</button>' : ''}${q.choix && !q.multi ? '' : `<button type="button" class="bouton" data-suite>Continuer</button>`}</div></div>`;
  }
  function montrer(deplacer) {
    const { v, l } = etat(), q = l.find(x => x.id === ou);
    if (!q && ou !== 'fin') ou = l[0].id;
    if (ou === 'fin' && l.some(x => v[x.id] === undefined)) ou = l.find(x => v[x.id] === undefined).id;
    const actuelle = l.find(x => x.id === ou);
    zone.innerHTML = (actuelle ? question(actuelle, v, l) : resume(v, l)).replace(/ ([?:!])/g, '\u00a0$1');
    if (!actuelle) lier();
    garder();
    if (deplacer) { scrollTo(0, 0); $('h1', zone).focus({ preventScroll: true }); }
  }
  function lier() {
    const { v, l } = etat(), t = encodeURIComponent(message(v, l));
    $('[data-envoi=wa]', zone).href = `https://wa.me/${zone.dataset.wa}?text=${t}`;
    const m = $('[data-envoi=mail]', zone); if (m) m.href = `mailto:${zone.dataset.email}?subject=${encodeURIComponent(DIASPORA ? 'Pack Diaspora' : cree(v) ? 'Créer mon entreprise' : 'Domiciliation')}&body=${t}`;
  }
  const valider = q => { const c = $$('.q-champ', zone).map(x => x.value.trim()); if (q.champs) repondre(q.id, c); else if (q.champ) repondre(q.id, c[0]); else repondre(q.id, r[q.id] || []); };
  const complet = () => {
    const sansNom = !nom.trim(), muet = !!envoi && !joignable(tel, mail), marque = (id, ko) => { const c = $(id, zone); if (c) ko ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid'); };
    $('#q-nom-erreur', zone).hidden = !sansNom; marque('#q-nom', sansNom);
    if (envoi) { $('#q-tel-erreur', zone).hidden = !muet; marque('#q-tel', muet); marque('#q-mail', muet); }
    if (sansNom || muet) $(sansNom ? '#q-nom' : '#q-tel', zone).focus();
    return !sansNom && !muet;
  };
  // Le résumé part sans le salut ni le nom, déjà dans leurs propres champs
  async function envoyer() {
    if (part || !complet()) return;
    const { v, l } = etat(), b = $('.q-envoi [type=submit]', zone), dit = $('.retour-envoi', zone); part = true; b.setAttribute('aria-disabled', 'true'); b.textContent = 'Envoi en cours…'; dit.textContent = '';
    const ok = await envoyerDemande(envoi, { formulaire: cree(v) ? 'creation' : 'domiciliation', type: cree(v) ? (DIASPORA ? 'Pack Diaspora, ' : '') + NOMS[forme(v)] : ditFormule(v, l), nom: nom.trim(), telephone: tel.trim(), email: mail.trim(), message: message(v, l).split('\n').slice(2).filter(x => !x.startsWith('Nom : ')).join('\n').trim(), site: $('#q-site', zone).value });
    dit.textContent = ok ? 'Votre demande est bien arrivée. Nous revenons vers vous pour la suite.' : 'L’envoi n’a pas abouti. Votre message est prêt : touchez « Continuer sur WhatsApp ».';
    part = false; b.removeAttribute('aria-disabled'); b.textContent = 'Envoyer mon projet';
  }
  const ditFormule = (v, l) => { const q = l.find(x => x.id === 'formule'); return q ? dit(q, v) : ''; };
  zone.addEventListener('click', ev => {
    const b = ev.target.closest('button,a'); if (!b) return; const d = b.dataset, { l } = etat(), q = l.find(x => x.id === ou);
    if (d.rep) repondre(q.id, d.rep);
    else if (d.multi) { const s = new Set(r[q.id] || []); s.has(d.multi) ? s.delete(d.multi) : s.add(d.multi); r[q.id] = [...s]; b.setAttribute('aria-pressed', s.has(d.multi)); garder(); }
    else if ('suite' in d) valider(q);
    else if ('retour' in d) { const i = l.indexOf(q); ou = relecture && etat().l.every(x => etat().v[x.id] !== undefined) ? 'fin' : l[Math.max(0, i - 1)].id; montrer(true); }
    else if (d.aller) { ou = d.aller; montrer(true); }
    else if ('zero' in d) { r = {}; ou = 'projet'; relecture = false; nom = mot = tel = mail = ''; montrer(true); }
    else if (d.envoi && !complet()) ev.preventDefault();
  });
  zone.addEventListener('input', ev => {
    if (ev.target.id === 'q-nom') { nom = ev.target.value; if (nom.trim()) { $('#q-nom-erreur', zone).hidden = true; ev.target.removeAttribute('aria-invalid'); } }
    if (ev.target.id === 'q-mot') mot = ev.target.value;
    if (ev.target.id === 'q-tel') tel = ev.target.value;
    if (ev.target.id === 'q-mail') mail = ev.target.value;
    if (/^q-(tel|mail)$/.test(ev.target.id) && joignable(tel, mail)) { $('#q-tel-erreur', zone).hidden = true; $$('#q-tel, #q-mail', zone).forEach(c => c.removeAttribute('aria-invalid')); }
    if (/^q-(nom|mot|tel|mail)$/.test(ev.target.id)) { lier(); garder(); }
  });
  zone.addEventListener('submit', ev => { ev.preventDefault(); const { l } = etat(), q = l.find(x => x.id === ou); q ? valider(q) : envoi ? envoyer() : $('[data-envoi=wa]', zone).click(); });

  // Un bouton du site peut répondre d'avance, par exemple « Seulement une domiciliation » ou « Choisir Premium »
  const partir = () => { const d = lire('depart'); if (!d || DIASPORA) return; sessionStorage.removeItem('depart'); r = d.projet && d.projet !== r.projet ? d : { ...r, ...d }; relecture = false; const { v, l } = etat(); ou = (l.find(x => v[x.id] === undefined) || { id: 'fin' }).id; };
  const b = lire(CLE); if (b) ({ r, ou, relecture, nom, mot, tel = '', mail = '' } = b);
  partir(); montrer();
  addEventListener('depart', () => { partir(); montrer(); });
}
