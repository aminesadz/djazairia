// Questionnaire « Créer mon entreprise ». Les questions et les règles sont séparées de l'affichage pour servir plus tard à une vraie plateforme.
// Tout reste dans le navigateur (sessionStorage) jusqu'à l'envoi par WhatsApp ou email. Ne jamais demander de numéro de pièce, de date de naissance ni de document.
// Sources lues le 24 déc. 2026 : AAPI (formes, étapes, pièces), KPMG Algérie 2025 (SPA, SARL, notaire, apports), loi 22-23 (auto-entrepreneur, art. 2, 3 et 7),
// loi 22-09 (SPAS), loi 20-07 art. 49 et 50 modifiés (51 % national résident), décret 06-454 (carte professionnelle), ministère de l'Intérieur (même carte),
// consulats d'Algérie à Londres et Washington (procuration : en personne, citoyens algériens), code civil art. 571 à 589 (mandat, procuration spéciale).
// Ce qui n'est pas certain s'affiche « à confirmer ». Relire ces règles à chaque loi de finances.
{
  // Une page, un questionnaire : le script lit celui qui le précède. data-parcours="diaspora" fixe la création, la procuration et la vie à l'étranger (Amine, 26 déc. 2026).
  const zone = document.currentScript.previousElementSibling.querySelector('[data-questionnaire]'), DIASPORA = zone.dataset.parcours === 'diaspora', FIXE = DIASPORA ? { projet: 'creation', signature: 'pack' } : {};
  const NSP = ['nsp', 'I don’t know yet'];
  const cree = v => v.projet === 'creation', seul = v => v.equipe === 'seul', plusieurs = v => v.equipe === 'plusieurs';
  const resident = v => v.profil === 'resident' || v.residence === 'carte';
  const liensEtranger = v => v.profil === 'diaspora' || v.profil === 'etranger' || v.associes_etranger === 'oui';
  const absent = v => !!v.signature && v.signature !== 'oui', pack = v => v.signature === 'pack';
  // Auto-entrepreneur : résider en Algérie, hors professions réglementées, libérales et artisanat
  const autoPossible = v => seul(v) && resident(v) && ['numerique', 'services'].includes(v.secteur) && v.reglementee === 'non' && v.label !== 'oui';
  const NOMS = { auto: 'Auto-entrepreneur (self-employed)', pp: 'Sole trader', eurl: 'EURL', sarl: 'SARL', snc: 'SNC', spa: 'SPA', spas: 'SPAS' };
  const DIRE = {
    auto: 'A card, no trade register, under 5 million DZD in takings a year', pp: 'In your own name, no articles of association. Your personal assets cover the debts',
    eurl: 'A company for one person, with no minimum capital', sarl: '2 to 50 shareholders, no minimum capital', snc: 'At least 2 partners, liable for debts with their own assets',
    spa: 'At least 7 shareholders and 1 million DZD in capital', spas: 'For labelled startups only, solo or with others',
  };
  const possibles = v => v.label === 'oui' ? ['spas', ...(seul(v) ? ['eurl'] : ['sarl'])]
    : seul(v) ? ['eurl', ...(autoPossible(v) ? ['auto'] : []), ...(v.profil !== 'etranger' || v.residence === 'carte' ? ['pp'] : [])]
    : [...(v.nombre !== 'plus' ? ['sarl'] : []), ...(v.nombre !== 'petit' ? ['spa'] : []), 'snc'];
  const suggestion = v => v.label === 'oui' ? 'spas' : seul(v) ? (autoPossible(v) && v.recettes === 'moins' ? 'auto' : 'eurl') : v.nombre === 'plus' ? 'spa' : 'sarl';
  const forme = v => v.forme && v.forme !== 'conseil' ? v.forme : suggestion(v);
  const societe = v => cree(v) && !['auto', 'pp'].includes(forme(v));
  const POURQUOI = {
    auto: 'You are starting solo, with a service business and limited takings. This is the lightest status.', pp: 'You trade in your own name, with no articles to sign.',
    eurl: 'You are starting solo, and the company protects your personal assets. You can bring in shareholders later.', sarl: 'There are several of you, and each risks only what they put in.',
    snc: 'There are several of you and you agree to answer for debts together.', spa: 'There are many of you, or you are planning substantial capital.', spas: 'You hold the Startup label: this flexible form was created for you.',
  };

  // etape, id, question, aide, choix (ou champ texte), si
  const ETAPES = ['Your project', 'You', 'Your activity', 'Your company', 'Your address'];
  const QUESTIONS = [
    { e: 0, id: 'projet', q: 'What do you need?', choix: [['creation', 'Start my company', 'We guide you one question at a time'], ['domiciliation', 'Just a registered address', 'Two questions and you’re done']] },
    { e: 4, id: 'situation', q: 'Where does your company stand?', si: v => v.projet === 'domiciliation', choix: [['transfert', 'It exists, I’m moving its registered office'], ['annexe', 'It exists, I’m opening a branch'], ['cours', 'It is being created', 'All I need is the address']] },
    { e: 1, id: 'pays', q: 'Which country do you live in?', aide: 'This tells us which consulate or notary applies to you.', si: () => DIASPORA, choix: ['France', 'Canada', 'Spain', 'Belgium', 'United Kingdom', 'Italy', 'Germany', 'United States'].map(p => [p, p]).concat([['autre', 'Another country']]) },
    { e: 1, id: 'pays_autre', q: 'Which country?', si: v => v.pays === 'autre', champ: 'For example: Switzerland' },
    { e: 1, id: 'profil', q: DIASPORA ? 'Do you have Algerian nationality?' : 'What is your situation?', aide: DIASPORA ? 'It changes how you sign your power of attorney.' : 'If you have two nationalities, including Algerian, pick one of the first two answers.', si: cree, choix: DIASPORA ? [['diaspora', 'Yes, on its own or with another'], ['etranger', 'No']] : [['resident', 'Algerian national, living in Algeria'], ['diaspora', 'Algerian national, living abroad'], ['etranger', 'Another nationality']] },
    { e: 1, id: 'residence', q: 'Do you live in Algeria?', si: v => !DIASPORA && v.profil === 'etranger', choix: [['carte', 'Yes, with a resident card'], ['sans', 'Yes, without a resident card'], ['non', 'No, I live in another country']] },
    { e: 1, id: 'wilaya', q: 'Are you in Algiers?', si: v => v.profil === 'resident', choix: [['alger', 'Yes'], ['autre', 'No, in another wilaya']] },
    { e: 1, id: 'signature', q: 'Who will handle the paperwork in Algiers?', aide: 'With a power of attorney, someone you trust can do it for you.', si: v => !DIASPORA && (v.profil === 'diaspora' || v.residence === 'non'), choix: [['pack', 'Your team, with my power of attorney', 'This is the Diaspora Pack'], ['proche', 'A relative or friend, with my power of attorney'], ['oui', 'Me, I’ll come and sign'], NSP] },
    { e: 1, id: 'procuration', q: 'Where are you with your power of attorney?', aide: 'It lets us act for you in Algiers. Do not sign it before the notary has approved the wording.', si: () => DIASPORA, choix: [['non', 'I don’t have it yet'], ['texte', 'I have a draft that needs approval'], ['oui', 'It is already signed'], NSP] },
    { e: 2, id: 'secteur', q: 'In which field?', si: cree, choix: [['numerique', 'Digital and AI'], ['services', 'Consulting and services'], ['commerce', 'Retail and trade'], ['import', 'Importing for resale'], ['production', 'Manufacturing or industry'], ['batiment', 'Building and construction'], ['restauration', 'Restaurants and tourism'], ['strategique', 'Energy, mining, pharmaceuticals or transport'], ['autre', 'Another field']] },
    { e: 2, id: 'activite', q: 'Your activity, in one sentence?', aide: 'It helps us find the right activity code for the trade register. You can skip this.', si: cree, champ: 'For example: building websites for shops' },
    { e: 2, id: 'reglementee', q: 'Do you need a licence to carry it out?', aide: 'This applies, for example, to a pharmacy, a travel agency or a driving school.', si: cree, choix: [['non', 'No'], ['oui', 'Yes, an accreditation or licence'], NSP] },
    { e: 2, id: 'label', q: 'Do you hold the “Startup” label?', aide: 'It is granted by the ministry in charge of startups.', si: v => cree(v) && ['numerique', 'production', 'autre', 'strategique'].includes(v.secteur), choix: [['oui', 'Yes'], ['cours', 'Not yet, but I want it'], ['non', 'No']] },
    { e: 3, id: 'equipe', q: 'Solo or with others?', si: cree, choix: [['seul', 'Solo'], ['plusieurs', 'With others']] },
    { e: 3, id: 'nombre', q: 'How many shareholders, including you?', si: plusieurs, choix: [['petit', '2 to 6'], ['moyen', '7 to 50'], ['plus', 'More than 50'], NSP] },
    { e: 3, id: 'associes_etranger', q: 'Is any shareholder a foreign national, or based abroad?', si: plusieurs, choix: [['non', 'No'], ['oui', 'Yes'], NSP] },
    { e: 3, id: 'parts', q: 'How do you split the company?', si: plusieurs, choix: [['egales', 'Equal shares'], ['majoritaire', 'One shareholder has the majority'], ['autre', 'Another way'], NSP] },
    { e: 3, id: 'recettes', q: 'How much do you expect to take in per year at first?', si: v => cree(v) && autoPossible(v), choix: [['moins', 'Under 5 million DZD'], ['plus', '5 million DZD or more'], NSP] },
    { e: 3, id: 'forme', q: 'Do you have a legal form in mind?', aide: 'Only the forms that fit your answers are shown.', si: cree, choix: v => [['conseil', 'Advise me', `Based on your answers: ${NOMS[suggestion(v)]}`], ...possibles(v).map(f => [f, NOMS[f], DIRE[f]])] },
    { e: 3, id: 'noms', q: 'What name for your company?', aide: 'Suggest up to four, in order of preference. The CNRC checks which one is available. You can skip this.', si: societe, champs: ['First choice', 'Second choice', 'Third choice', 'Fourth choice'] },
    { e: 3, id: 'capital', q: 'How much starting capital?', aide: 'This is the money or assets the shareholders put into the company.', si: societe, choix: v => [...(forme(v) === 'spa' ? [] : [['petit', '100,000 DZD or less'], ['moyen', '100,000 to 1 million DZD']]), ['grand', '1 million DZD or more'], NSP] },
    { e: 3, id: 'apports', q: 'What are you putting into the company?', si: societe, choix: [['argent', 'Money'], ['biens', 'Equipment, premises or a patent'], ['deux', 'Both'], NSP] },
    { e: 3, id: 'gerant', q: 'Who will run it?', si: societe, choix: v => [['moi', 'Me'], ...(plusieurs(v) ? [['associe', 'Another shareholder']] : []), ['autre', 'Someone else'], NSP] },
    { e: 4, id: 'siege', q: 'Where will the company’s address be?', aide: v => forme(v) === 'auto' ? 'An auto-entrepreneur can work from home or from a shared workspace.' : 'You need a proven address to get the trade register.', si: cree, choix: [['djazairia', 'At DjazairIA, in central Algiers'], ['local', 'I already have premises'], NSP] },
    { e: 4, id: 'formule', q: 'Which plan suits you?', si: v => v.projet === 'domiciliation' || v.siege === 'djazairia', choix: [['simple', 'Simple', 'The address'], ['services', 'Services', 'The address, mail, 15 hours of coworking for one person and 4 hours of meeting room a month'], ['premium', 'Premium', 'The address, mail, unlimited coworking for one person and 10 hours of meeting room a month'], NSP] },
    { e: 4, id: 'date', q: 'When do you want to start?', si: cree, choix: [['vite', 'As soon as possible'], ['trimestre', 'Within three months'], ['tard', 'Later'], ['info', 'I’m just finding out']] },
    { e: 4, id: 'paiement', q: 'How would you like to pay?', aide: 'Nothing to pay now. We go over your file together first.', si: () => DIASPORA, choix: [['lien', 'By online payment link'], ['virement', 'By bank transfer'], NSP] },
    { e: 4, id: 'plus', q: 'Would anything else help?', aide: 'Choose everything that interests you.', si: cree, multi: true, choix: [['coworking', 'A coworking desk'], ['incubateur', 'Support from the incubator'], ['formation', 'Training'], ['label', 'Understanding the Startup label']] },
  ];
  const COURT = { projet: 'Need', pays: 'Country', pays_autre: 'Other country', procuration: 'Power of attorney', paiement: 'Preferred payment', situation: 'Situation', profil: DIASPORA ? 'Algerian nationality' : 'Profile', residence: 'Lives in Algeria', wilaya: 'In Algiers', signature: 'Paperwork in Algiers', secteur: 'Field', activite: 'Activity', reglementee: 'Licence needed', label: 'Startup label', equipe: 'Team', nombre: 'Shareholders', associes_etranger: 'Foreign or overseas shareholder', parts: 'Split', recettes: 'Expected takings', forme: 'Preferred legal form', noms: 'Names', capital: 'Capital', apports: 'Contributions', gerant: 'Management', siege: 'Address', formule: 'Plan', date: 'Start', plus: 'Also interested in' };

  function etapes(v) {
    const f = forme(v), adresse = v.siege === 'local' ? ['Prove your premises', 'With a lease or title deed.'] : ['Choose the address', 'The registered address agreement with DjazairIA is signed at the notary’s office.'];
    if (f === 'auto') return [['Register online', 'With the national auto-entrepreneur agency, at anae.dz.'], ['Choose where to work', 'At home or in a shared workspace.'], ['Receive the card', 'It replaces the trade register. Social security follows.']];
    const fin = ['Register with the CNRC', 'You receive the trade register, then the tax number.'], apres = ['Finish setting up', 'Social security registration and bank account.'];
    if (f === 'pp') return [adresse, fin, apres];
    return [['Reserve the name', 'The CNRC holds it for six months.'], adresse, ['Sign the articles of association', `At the notary’s office${absent(v) ? ', by you or the person you appoint' : ''}. Cash capital is deposited at this point.`], ['Publish the company', 'In the official bulletin of legal notices.'], fin, apres];
  }
  function pieces(v) {
    if (!cree(v)) return v.situation === 'cours' ? ['The name reserved with the CNRC', 'The manager’s birth certificate', 'A copy of their ID'] : ['The company’s articles of association', 'The current trade register', 'The NIF, the tax identification number', 'The manager’s birth certificate and ID'];
    const f = forme(v);
    if (f === 'auto') return ['Your ID', 'Proof of residence', 'An ID photo'];
    return [...(f === 'pp' ? ['Your ID'] : ['The name reservation certificate', plusieurs(v) || v.gerant !== 'moi' ? 'Birth certificates of the shareholders and manager' : 'Your birth certificate', plusieurs(v) || v.gerant !== 'moi' ? 'Certified copies of their IDs' : 'Certified copies of your ID', ...(v.apports === 'biens' ? [] : ['Proof that the capital was deposited'])]),
      v.siege === 'local' ? 'The lease or title deed for the premises' : 'The registered address agreement', ...(v.residence === 'carte' ? ['Your resident card'] : []), ...(v.reglementee === 'oui' ? ['The licence or accreditation for your activity'] : []), ...(absent(v) ? ['The power of attorney, if you are not coming to sign', ...(v.profil === 'diaspora' ? [] : ['Its apostille or legalisation, and a translation if needed'])] : [])];
  }
  function attention(v) {
    if (!cree(v)) return [];
    const f = forme(v), a = [], restreint = ['import', 'strategique'].includes(v.secteur);
    if (restreint && liensEtranger(v)) a.push([v.secteur === 'import' ? 'Importing for resale' : 'A strategic sector', 'The law requires at least 51% of the company to belong to resident nationals. The notary must confirm how this applies to you.']);
    else if (v.profil === 'etranger' && societe(v)) a.push(['Your share of the company', 'In most fields, a foreign national can own the whole company. Only importing for resale and strategic sectors require 51% resident nationals.']);
    if (v.profil === 'etranger' && (v.gerant === 'moi' || f === 'pp')) a.push(['Running a company with another nationality', 'A foreign trader’s professional card must be requested from the wilaya within 60 days of registration. Confirm your residence status with them.']);
    if (v.residence === 'sans') a.push(['Your residence status', 'You do not have a resident card: check with the wilaya first what your status allows.']);
    if (absent(v)) a.push(['Your power of attorney', `${v.profil === 'diaspora' ? 'You sign it in person at the Algerian consulate, with your passport or identity card.' : 'The consulate reserves it for Algerians. You sign it with a notary in your country, then have it apostilled or legalised.'} It must list every step. Have the notary in Algeria approve the wording before you sign.`]);
    if ((v.profil === 'diaspora' || v.residence === 'non') && societe(v)) a.push(['The bank', 'It may ask the manager to come in person to open the account, even with a power of attorney. Capital sent from abroad must go through the bank from the start.']);
    if (v.profil === 'etranger') a.push(['Foreign documents', 'Translation, legalisation or apostille: the rule depends on the country, to be confirmed with the notary.']);
    if (v.profil === 'diaspora' && f === 'pp') a.push(['Trading in your own name from abroad', 'To be confirmed with the CNRC; a company is often simpler.']);
    if (v.reglementee === 'oui') a.push(['Regulated activity', 'The licence is required for registration. Start there.']);
    if (v.reglementee === 'nsp') a.push(['Regulated activity or not', 'We check this with you before starting the file.']);
    if (['biens', 'deux'].includes(v.apports)) a.push(['Contributing assets', 'A contributions auditor may have to set their value.']);
    if (['sarl', 'spa', 'spas'].includes(f)) a.push(['Statutory auditor', 'The notary may ask for one to be appointed at the outset.']);
    if (f === 'spas') a.push(['Your label', 'The SPAS is reserved for labelled startups: keep your label decision to hand.']);
    if (v.label === 'cours') a.push(['The Startup label', `You can start as ${NOMS[f]} and apply for the label afterwards.`]);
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
    return ['Hello DjazairIA,', '', `Request: ${DIASPORA ? 'Diaspora Pack' : cree(v) ? 'Start my company' : 'Registered address'}`, ...(cree(v) ? [`Suggested form: ${NOMS[forme(v)]}`] : []), ...(pack(v) && !DIASPORA ? ['Offer: Diaspora Pack'] : []), ...l.filter(q => q.id !== 'projet' && dit(q, v)).map(q => `${COURT[q.id]} : ${dit(q, v)}`), `Name: ${nom.trim()}`, ...(mot.trim() ? ['', mot.trim()] : [])].join('\n');
  }
  function resume(v, l) {
    const c = cree(v), f = c && forme(v), alertes = attention(v), li = x => x.map(t => `<li>${t}</li>`).join('');
    return `<div class="q-fin${c ? '' : ' q-court'}"><h1 tabindex="-1">${c ? `Your project: ${/^[AP]/.test(NOMS[f]) ? NOMS[f].toLowerCase() : NOMS[f]}` : 'Your registered address is ready to request'}</h1>
${c ? `<p class="chapo">${v.forme && v.forme !== 'conseil' && v.forme !== suggestion(v) ? `This is your choice. Based on your answers, we would also have considered: ${NOMS[suggestion(v)]}.` : POURQUOI[f]}</p>` : ''}
<div class="deux haut"><div>${c ? `<h2>The steps</h2><ol class="q-etapes">${etapes(v).map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>` : ''}
${c && pack(v) ? `<div class="q-pack"><h2>Your Diaspora Pack</h2><p>We are part of the diaspora ourselves, and this is our speciality. With your power of attorney, our team handles the company set-up and registered address in Algiers. You get updates remotely.</p></div>` : ''}
<h2>To prepare</h2><ul class="coches">${li(pieces(v))}</ul><p class="q-note">Do not send any documents here.${c && f === 'auto' ? '' : ' The notary may ask for others.'}</p>
${alertes.length ? `<h2>Good to know</h2><dl class="q-alertes">${alertes.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>` : ''}</div>
<aside><form novalidate class="q-envoi"><h2>Send us your project</h2><label for="q-nom">Your name</label><input id="q-nom" autocomplete="name" required aria-describedby="q-nom-erreur" value="${esc(nom)}"><p class="erreur" id="q-nom-erreur" hidden>Enter your name.</p>${envoi ? `<label for="q-tel">Phone or WhatsApp</label><input id="q-tel" type="tel" autocomplete="tel" maxlength="30" aria-describedby="q-tel-erreur" value="${esc(tel)}"><label for="q-mail">or email</label><input id="q-mail" type="email" autocomplete="email" maxlength="160" aria-describedby="q-tel-erreur" value="${esc(mail)}"><p class="erreur" id="q-tel-erreur" hidden>Enter a valid phone number or email so we can reply.</p><div class="piege" aria-hidden="true"><label for="q-site">Leave blank</label><input id="q-site" name="site" tabindex="-1" autocomplete="off"></div>` : ''}<label for="q-mot">Any questions? <small>(optional)</small></label><textarea id="q-mot" rows="3">${esc(mot)}</textarea>
<div class="actions">${envoi ? '<button type="submit" class="bouton">Send my project</button>' : ''}<a class="bouton${envoi ? ' clair' : ''}" data-envoi="wa" target="_blank" rel="noopener">Continue on WhatsApp</a>${envoi ? '' : '<a class="bouton clair" data-envoi="mail">Continue by email</a>'}</div><p class="rassure">${envoi ? 'Your answers reach us with your request.' : 'The message opens already written, with your answers. You review it before sending.'} No payment at this stage.</p><p class="retour-envoi" role="status"></p></form></aside></div>
<details class="q-reponses"><summary>Review or change my answers</summary><ul>${l.map(q => `<li><span><small>${COURT[q.id]}</small>${esc(dit(q, v)) || 'No answer'}</span><button type="button" data-aller="${q.id}">Edit<span class="cache"> : ${COURT[q.id]}</span></button></li>`).join('')}</ul></details>
<p class="q-note">${c ? 'This guidance does not replace the notary’s advice. ' : ''}<button type="button" class="lien changer" data-zero>Start over</button></p></div>`;
  }
  function question(q, v, l) {
    const x = v[q.id], i = l.indexOf(q), aide = typeof q.aide === 'function' ? q.aide(v) : q.aide;
    // La longueur totale dépend des réponses : on montre l'étape, et une barre qui avance toujours
    const part = v.projet ? Math.round(100 * QUESTIONS.indexOf(q) / QUESTIONS.length) : 0;
    const choix = q.choix && `<ul class="choix q-choix">${choixDe(q, v).map(([k, t, d]) => `<li><button type="button" data-${q.multi ? 'multi' : 'rep'}="${k}" aria-pressed="${q.multi ? (x || []).includes(k) : x === k}"><span>${t}${d ? `<small>${d}</small>` : ''}</span></button></li>`).join('')}</ul>`;
    const champ = q.champ ? `<input class="q-champ" aria-label="${q.q}" maxlength="140" placeholder="${q.champ}" value="${esc(x || '')}">` : q.champs ? q.champs.map((t, n) => `<label for="q-c${n}">${t}</label><input class="q-champ" id="q-c${n}" maxlength="60" value="${esc((x || [])[n] || '')}">`).join('') : '';
    return `<div class="q-page">${v.projet === 'creation' ? `<p class="q-ou">${DIASPORA ? 'Diaspora Pack, ' + ETAPES[q.e].toLowerCase() : ETAPES[q.e]}</p>` : ''}${part ? `<div class="q-barre" aria-hidden="true"><i style="width:${part}%"></i></div>` : ''}<h1 tabindex="-1">${q.q}</h1>${aide ? `<p class="chapo">${aide}</p>` : ''}${choix || `<form class="q-texte" novalidate>${champ}</form>`}
<div class="actions">${i > 0 || relecture ? '<button type="button" class="bouton clair" data-retour>Back</button>' : ''}${q.choix && !q.multi ? '' : `<button type="button" class="bouton" data-suite>Continue</button>`}</div></div>`;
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
    const m = $('[data-envoi=mail]', zone); if (m) m.href = `mailto:${zone.dataset.email}?subject=${encodeURIComponent(DIASPORA ? 'Diaspora Pack' : cree(v) ? 'Start my company' : 'Registered address')}&body=${t}`;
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
    const { v, l } = etat(), b = $('.q-envoi [type=submit]', zone), dit = $('.retour-envoi', zone); part = true; b.setAttribute('aria-disabled', 'true'); b.textContent = 'Sending…'; dit.textContent = '';
    const ok = await envoyerDemande(envoi, { formulaire: cree(v) ? 'creation' : 'domiciliation', type: cree(v) ? (DIASPORA ? 'Diaspora Pack, ' : '') + NOMS[forme(v)] : ditFormule(v, l), nom: nom.trim(), telephone: tel.trim(), email: mail.trim(), message: message(v, l).split('\n').slice(2).filter(x => !x.startsWith('Name: ')).join('\n').trim(), site: $('#q-site', zone).value });
    dit.textContent = ok ? 'We have received your request. We will get back to you with the next steps.' : 'Your message could not be sent. It is ready to go: tap “Continue on WhatsApp”.';
    part = false; b.removeAttribute('aria-disabled'); b.textContent = 'Send my project';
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
