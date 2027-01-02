const nomSalle = (n => x => n[x] || x)({"Tout l’espace":"The whole venue","À conseiller":"Please advise me"});
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const garde = { lire: c => { try { return sessionStorage.getItem(c) } catch { return null } }, ecrire: (c, v) => { try { v === null ? sessionStorage.removeItem(c) : sessionStorage.setItem(c, v) } catch {} } };

  // Les salles ont quitté /coworking/ (29 déc. 2026) : les anciens liens vers une salle suivent
  if (/\/coworking\/$/.test(location.pathname) && /^#(salles|tout-l-espace|plan|audiovisuel|reserver)$/.test(location.hash)) location.replace(location.pathname.replace('/coworking/', '/location-salles/') + location.hash);

  // Mesure des visites : rien n'est demandé à Google avant l'accord. Le choix reste six mois, puis la question revient.
  const cookies = $('.cookies');
  if (cookies) {
    const GA = cookies.dataset.ga, SIX_MOIS = 15552e6;
    const lire = () => { try { const [c, t] = (localStorage.getItem('mesure') || '').split('|'); return Date.now() - t < SIX_MOIS ? c : '' } catch { return '' } };
    const lancer = () => {
      if (window.gtag) return;
      window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments) };
      gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      gtag('js', new Date()); gtag('config', GA, { allow_google_signals: false });
      const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA}`; document.head.append(s);
    };
    const choix = lire(); if (choix === 'oui') lancer(); else if (choix !== 'non') { // Après un premier défilement : la question ne cache pas les offres de l'ouverture
      const poser = () => { if (scrollY < 300) return; removeEventListener('scroll', poser); if (!lire()) cookies.hidden = false; };
      addEventListener('scroll', poser, { passive: true }); poser();
    }
    // Un formulaire commencé garde le bandeau caché tant qu'il est à l'écran : sinon il revient sous le doigt au moment d'envoyer
    let encours = null; const cacher = oui => document.body.classList.toggle('saisie', oui);
    document.addEventListener('focusin', ev => { if (ev.target.matches('input,textarea,select') && ev.target.form) { encours = ev.target.form; cacher(true); } });
    addEventListener('scroll', () => { if (!encours) return; const r = encours.getBoundingClientRect(); if (!encours.isConnected || r.bottom < 0 || r.top > innerHeight) { encours = null; cacher(false); } }, { passive: true });
    document.addEventListener('click', ev => {
      const c = ev.target.closest('[data-mesure]')?.dataset.mesure; if (!c) return;
      if (c === 'choix') { encours = null; cacher(false); cookies.hidden = false; $('button', cookies).focus(); return; }
      try { localStorage.setItem('mesure', `${c}|${Date.now()}`) } catch {}
      cookies.hidden = true;
      if (c === 'oui') return lancer();
      if (!window.gtag) return;
      window[`ga-disable-${GA}`] = true;
      document.cookie.split(';').map(x => x.split('=')[0].trim()).filter(n => n.startsWith('_ga')).forEach(n => ['', `;domain=.${location.hostname}`].forEach(d => { document.cookie = `${n}=;path=/;max-age=0${d}`; }));
    });
  }

  // Un appui vers WhatsApp est compté dans Analytics, seulement si le visiteur a accepté les cookies. Ni numéro ni message n'est envoyé.
  document.addEventListener('click', ev => { if (window.gtag && ev.target.closest('a[href*="wa.me/"]')) gtag('event', 'contact_whatsapp', { page_path: location.pathname }); });

  // Envoi au script Google (adresse dans data/envoi.json). Rend vrai seulement si la demande est bien enregistrée.
  // Même numéro à chaque nouvel essai : une demande n'est jamais enregistrée deux fois.
  const VIDE = { espaces: [], type: '', date: '', debut: '', fin: '', personnes: '', nom: '', telephone: '', email: '', message: '', site: '' };
  const numeros = {};
  window.envoyerDemande = async (adresse, demande) => {
    const cle = JSON.stringify(demande), id = numeros[cle] ||= Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    try {
      const rep = await fetch(adresse, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...VIDE, ...demande, id, message: (/*fr*/'Langue du visiteur : anglais\n' + (demande.message || '')).slice(0, 3000) }), signal: AbortSignal.timeout?.(20000) });
      return rep.ok && (await rep.json()).ok === true;
    } catch { return false; }
  };
  window.joignable = (tel, email) => tel.replace(/\D/g, '').length >= 8 || /^\S+@\S+\.\S+$/.test(email.trim());
  const RATE = 'Your message could not be sent. It is ready to go: tap “Continue on WhatsApp”.';

  // WhatsApp : le message suit la section à l'écran, les salles choisies, sinon la page
  const MESSAGES = JSON.parse($('.wa-direct').dataset.messages);
  // La bulle WhatsApp s'efface quand un bouton ou un champ passe dessous : elle ne couvre jamais une action.
  {
    const bulle = $('.wa-direct'), dessous = new Set(); let vigie;
    const guetter = () => {
      vigie?.disconnect(); dessous.clear();
      vigie = new IntersectionObserver(l => {
        l.forEach(x => x.isIntersecting ? dessous.add(x.target) : dessous.delete(x.target));
        bulle.classList.toggle('efface', dessous.size > 0);
      }, { rootMargin: `${84 - innerHeight}px 0px 0px ${84 - document.documentElement.clientWidth}px` });
      $$('main :is(a.bouton, button, input, textarea, select)').forEach(x => vigie.observe(x));
    };
    guetter(); let attente; addEventListener('resize', () => { clearTimeout(attente); attente = setTimeout(guetter, 200); });
  }
  const messageWa = a => {
    const h = innerHeight / 2, ici = a.closest('[data-parle]') || $$('[data-parle]').filter(x => { const r = x.getBoundingClientRect(); return x.offsetParent && r.top <= h && r.bottom > h; }).pop();
    const page = [location.pathname.replace(/^(\/djazairia)?\/(en|ar)(?=\/)/, '').split('/')[1], location.hash.slice(1).split('_')[0]].find(x => MESSAGES[x]), cle = ici?.dataset.parle || page || 'general';
    const pris = cle === 'salles' && ici ? $$('#location [name=espaces]:checked').filter(c => c.offsetParent && c.dataset.places).map(c => c.value) : [];
    if (pris.includes('Tout l’espace')) return MESSAGES.espace;
    pris.forEach((x, i) => { pris[i] = nomSalle(x); }); if (pris.length) return `I would like to rent ${pris.length > 1 ? `the ${pris.slice(0, -1).join(', ')} and ${pris.at(-1)} rooms` : `the ${pris[0]} room`}. What are your rates and availability?`;
    return MESSAGES[cle];
  };
  document.addEventListener('click', ev => { const a = ev.target.closest('[data-wa-auto]'); if (a) a.href = `${a.href.split('?')[0]}?text=${encodeURIComponent(`Hello DjazairIA, ${messageWa(a)}`)}`; }, true);

  // Petit message à côté de la bulle WhatsApp : au choix d'une salle, sinon une fois par visite après 25 s de lecture.
  // Il se retire seul, s'écarte des boutons et des champs, et ne revient plus une fois fermé ou suivi.
  {
    const bulle = $('.wa-direct'), MOTS = JSON.parse(bulle.dataset.mots), LU = 25, RESTE = 9;
    const mot = document.createElement('div'); mot.className = 'wa-mot'; mot.setAttribute('role', 'status');
    let reste = 0, lu = +garde.lire('mot-lu') || 0, ici = 0; const salles = new Set();
    const fini = () => garde.lire('mot-ferme');
    const montrer = (titre, message) => {
      const a = document.createElement('a'), x = document.createElement('button');
      if (titre) { const b = document.createElement('b'); b.textContent = titre.replace(' ?', '\u00a0?'); a.append(b, ' '); }
      a.append(MOTS.aide.replace(' ?', '\u00a0?')); a.target = '_blank'; a.rel = 'noopener'; a.href = bulle.href;
      if (message) a.href = `${bulle.href.split('?')[0]}?text=${encodeURIComponent(message)}`; else a.dataset.waAuto = '';
      x.type = 'button'; x.setAttribute('aria-label', MOTS.fermer); x.textContent = '×';
      const clore = () => { garde.ecrire('mot-ferme', '1'); reste = 0; mot.classList.remove('la'); };
      a.addEventListener('click', clore); x.addEventListener('click', clore);
      mot.replaceChildren(a, x); reste = RESTE;
    };
    const gene = () => {
      if (!bulle.offsetParent && getComputedStyle(bulle).display === 'none') return true;
      const m = mot.getBoundingClientRect();
      return $$('main :is(a, button, input, textarea, select), footer a').some(x => { const r = x.getBoundingClientRect(); return r.width && r.left < m.right + 6 && r.right > m.left - 6 && r.top < m.bottom + 6 && r.bottom > m.top - 6; });
    };
    const page = () => [location.pathname.replace(/^(\/djazairia)?\/(en|ar)(?=\/)/, '').split('/').filter(x => !/^(en|ar)$/.test(x))[1], location.hash.slice(1).split('_')[0]].find(x => MOTS[x]);
    bulle.parentElement.prepend(mot);
    setInterval(() => {
      if (document.hidden) return;
      if (reste > 0) {
        const libre = !gene(); mot.classList.toggle('la', libre);
        if (libre && !mot.matches(':hover, :focus-within') && (reste -= .25) <= 0) mot.classList.remove('la');
        return;
      }
      if (fini() || garde.lire('mot-vu')) return;
      lu += .25; ici += .25; if (lu % 1 === 0) garde.ecrire('mot-lu', lu);
      if (lu >= LU && ici >= 6) { garde.ecrire('mot-vu', '1'); montrer(MOTS[page()]); }
    }, 250);
    const salle = nom => {
      if (fini() || salles.has(nom)) return; salles.add(nom); garde.ecrire('mot-vu', '1');
      nom === 'Tout l’espace' ? montrer(MOTS.tout, `Hello DjazairIA, ${MESSAGES.espace}`) : montrer(MOTS.salle.replace('{salle}', nom), MOTS.demande.replace('{salle}', nom));
    };
    document.addEventListener('salle-vue', ev => salle(ev.detail));
    document.addEventListener('click', ev => { const b = ev.target.closest('[data-salle]'); if (b?.getAttribute('aria-pressed') === 'false') salle(b.dataset.salle); }, true);
  }

  // Menu mobile
  const burger = $('.burger'), menu = $('#menu');
  const ouvrir = o => { menu.classList.toggle('ouvert', o); burger.setAttribute('aria-expanded', o); };
  menu.addEventListener('click', ev => { if (ev.target.closest('a')) ouvrir(false); });
  burger.addEventListener('click', () => ouvrir(!menu.classList.contains('ouvert')));
  // Groupes du menu sur ordinateur : au clic, au clavier ou au survol
  const groupe = g => $$('.groupe').forEach(x => { const o = x === g && !x.classList.contains('ouvert'); x.classList.toggle('ouvert', o); $('button', x).setAttribute('aria-expanded', o); });
  $$('.groupe button').forEach(b => b.addEventListener('click', () => groupe(b.parentElement)));
  document.addEventListener('click', ev => { if (!ev.target.closest('.groupe')) groupe(null); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') groupe(null); if (ev.key === 'Escape' && menu.classList.contains('ouvert')) { ouvrir(false); burger.focus(); } });

  // Les événements dont la date n'est pas passée montent dans « À venir »
  const d = new Date(), jour = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  // Rangées de logos qui défilent sur téléphone : atteignables au clavier seulement quand elles débordent et n'ont pas de lien
  const rangees = () => $$('.preuve ul').forEach(u => { u.tabIndex = u.scrollWidth > u.clientWidth + 1 && !$('a', u) ? 0 : -1; });
  rangees(); addEventListener('resize', rangees);
  const ranger = () => $$('.avenir').forEach(avenir => {
    const zone = avenir.closest('main'), page = avenir.closest('[data-page]') || zone;
    $$('.passes .fiche', page).filter(f => f.dataset.fin >= jour && f.dataset.fin).reverse().forEach(f => avenir.append(f));
    // Une formation publiée sans date est à venir : après celles qui ont une date
    if (!$('.passes[data-replie]', page)) $$('.passes .fiche', page).filter(f => !f.dataset.fin).forEach(f => avenir.append(f));
    const vide = $('.vide', page), sessions = $('.sessions', page);
    if (vide) vide.hidden = avenir.children.length > 0;
    if (sessions) sessions.hidden = !avenir.children.length;
  });
  ranger();

  // Calendrier : ouvert sur le prochain rendez-vous, sinon sur le dernier mois passé
  const ouvrirCalendrier = cal => {
    const volets = $$('.cal-volet', cal), barre = $('.cal-mois', cal);
    if (!volets.length) return;
    $$('[data-fin]', cal).forEach(x => {
      if (x.dataset.fin < jour) return;
      x.classList.add('futur');
      const inscrire = $('.cal-inscrire', x), etat = $('.cal-etat', x);
      if (inscrire) { inscrire.hidden = false; etat.textContent = 'Upcoming'; }
    });
    const centrer = () => { const b = $('[aria-pressed=true]', barre); barre.scrollLeft = b.offsetLeft - barre.clientWidth / 2 + b.offsetWidth / 2; };
    const montrer = m => {
      volets.forEach(v => { v.hidden = v.dataset.mois !== m; });
      $$('button', barre).forEach(b => b.setAttribute('aria-pressed', b.dataset.vers === m));
      centrer();
    };
    barre.hidden = false;
    barre.onclick = ev => { const b = ev.target.closest('button'); if (b) montrer(b.dataset.vers); };
    const suivant = $('.cal-liste .futur', cal);
    montrer((suivant ? suivant.closest('.cal-volet') : volets.at(-1)).dataset.mois);
  };
  $$('.calendrier').forEach(ouvrirCalendrier);

  // Le Google Sheet des événements, lu en direct : un événement ajouté, déplacé ou retiré change sur le site sans nouvelle mise en ligne. Une fiche inchangée garde sa traduction.
  // Le script ne renvoie que les lignes « Publier = Oui », sans notes internes. S'il ne répond pas, le site reste tel qu'il a été construit.
  const lireScript = async (adresse, q) => { const d = await (await fetch(`${adresse}?${q}`, { signal: AbortSignal.timeout?.(30000) })).json(); if (!d.ok) throw new Error(); return d; };
  const NOMS_MOIS = 'January February March April May June July August September October November December'.split(' ');
  const empreinte = x => [...[x.titre, x.type, x.heure, x.lieu, x.places, x.organisateur, x.description, x.lien || ''].join('|')].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);
  const nombres = t => t.split('-').map(Number), deux = n => String(n).padStart(2, '0');
  const formation = x => x.type === /*fr*/'Formation', typeDe = x => formation(x) ? /*fr*/'Training' : 'Event';
  const el = (balise, texte, classe) => { const n = document.createElement(balise); if (texte !== undefined) n.textContent = texte; if (classe) n.className = classe; return n; };
  const inscription = (a, x) => { if (!a) return; Object.assign(a.dataset, { sujet: formation(x) ? /*fr*/'Formation' : /*fr*/'Événement', detail: x.titre, date: x.date }); };
  const dateLongue = x => { const [an, mo, jo] = nombres(x.date), [, mf, jf] = nombres(x.fin || ''), suite = x.fin && x.fin !== x.date; return `${suite && mf === mo ? `${jo}–${jf}` : jo} ${NOMS_MOIS[mo - 1]}${suite && mf !== mo ? ` – ${jf} ${NOMS_MOIS[mf - 1]}` : ''} ${an}`; };
  const lienEv = u => {
    if (!/^https:\/\/[^\s"<>]+$/.test(u || '')) return [];
    const p = el('p', undefined, 'lien-ev'), a = el('a', /^https:\/\/(www\.)?instagram\.com\//.test(u) ? 'View on Instagram' : 'Learn more', 'lien');
    Object.assign(a, { href: u, target: '_blank', rel: 'noopener' }); p.append(a); return [p];
  };
  const phrase = t => (/^.+?[.!?…](?=\s|$)/s.exec(t || '')?.[0] || t || '');
  // Dessin selon le sujet : même règle que src/dessins.mjs, lue dans la page
  const nu = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const illustrer = (cadre, x) => {
    const liste = $$('symbol[data-sujet]'), choix = [x.titre, x.description, x.type].map(t => t && liste.find(s => s.dataset.sujet && new RegExp(s.dataset.sujet).test(nu(t)))).find(Boolean) || liste.at(-1);
    let s = $('svg.illu', cadre); if (!s) { s = $('svg.illu')?.cloneNode(true); if (!s) return; $('img', cadre)?.remove(); cadre.prepend(s); }
    if (choix) $('use', s).setAttribute('href', `#${choix.id}`);
  };
  const details = x => { const l = [x.organisateur.replace(/;\s*/g, ', '), [x.heure, x.lieu, x.places && /*fr*/`${x.places} seats`].filter(Boolean).join(', '), x.description].filter(Boolean); return l.length || x.lien ? l : [/*fr*/'Description à venir.']; };
  const accorderFiche = (f, x) => {
    const memeTexte = f.dataset.sig === empreinte(x); if (memeTexte && f.dataset.date === x.date && f.dataset.fin === (x.fin || x.date)) return;
    const legende = $('.legende', f), lien = $('.si-avenir a', f) || $('.legende > a', f), pastille = $('.affiche-date', f);
    Object.assign(f.dataset, { ev: x.ev, date: x.date, fin: x.fin || x.date });
    const quand = $('p', legende); quand.replaceChildren(x.date ? Object.assign(el('time', dateLongue(x)), { dateTime: x.date }) : formation(x) ? 'Dates to come' : 'Date to be confirmed');
    if (pastille) { pastille.replaceChildren(); if (x.date) { const [an, mo, jo] = nombres(x.date), m = el('span'); m.append(NOMS_MOIS[mo - 1], el('br'), String(an)); pastille.append(el('b', jo), m); } }
    if (!memeTexte) {
      f.dataset.sig = empreinte(x); $('h3', f).textContent = x.titre; if ($('.affiche .illu', f)) illustrer($('.affiche', f), x);
      $$('p', legende).slice(1).forEach(p => p.remove());
      quand.after(...[x.organisateur.replace(/;\s*/g, ', '), [x.heure, x.lieu, x.places && /*fr*/`${x.places} seats`].filter(Boolean).join(', '), x.description].filter(Boolean).map(t => el('p', t)), ...lienEv(x.lien));
      const poser = (c, t) => { const n = $(c, f); if (n) n.textContent = t; };
      poser('.affiche-resume', phrase(x.description)); poser('.affiche-qui', x.organisateur.replace(/;\s*/g, ', ')); poser('.affiche-ou', [x.heure, x.lieu].filter(Boolean).join(', '));
      inscription(lien, x);
    } else if (lien) lien.dataset.date = x.date;
  };
  const accorderMur = (mur, evs) => {
    const fiches = $$('.fiche', mur), modeles = fiches.filter(f => !$('.affiche img', f)); if (!fiches.length) return;
    fiches.forEach(f => { const x = evs.find(y => y.ev === f.dataset.ev); if (x) accorderFiche(f, x); else f.remove(); });
    if (modeles.length) evs.filter(x => !fiches.some(f => f.dataset.ev === x.ev)).forEach(x => { const f = modeles[parseInt(empreinte(x), 36) % modeles.length].cloneNode(true); // un motif et des couleurs différents d'un événement à l'autre
      f.dataset.sig = ''; accorderFiche(f, x); mur.append(f); });
    const rang = f => f.dataset.date || '0';
    mur.append(...$$('.fiche', mur).sort((a, b) => rang(b).localeCompare(rang(a))));
  };
  const accorderCalendrier = (cal, evs) => {
    const signe = (...t) => t.join('|'), lignes = $$('.cal-liste > li', cal), dates = evs.filter(x => x.date).sort((a, b) => a.date.localeCompare(b.date));
    if (!lignes.length || !dates.length || lignes.map(l => signe(l.dataset.ev, l.dataset.sig, l.dataset.date, l.dataset.fin)).sort().join() === dates.map(x => signe(x.ev, empreinte(x), x.date, x.fin || x.date)).sort().join()) return;
    const semaine = $$('.cal-volet:first-of-type .cal-jours i', cal), barre = $('.cal-mois', cal), mois = [...new Set(dates.map(x => x.date.slice(0, 7)))], vierge = lignes.find(l => !$('img', l)) || lignes[0];
    const ligne = x => {
      const l = (lignes.find(y => y.dataset.ev === x.ev) || vierge).cloneNode(true), neuf = l.dataset.ev !== x.ev, [, mo, jo] = nombres(x.date), [, mf, jf] = nombres(x.fin || '');
      const cadre = $('.cal-photo', l), vues = details(x); if (neuf) { $('.cal-presse', l)?.replaceChildren(); illustrer(cadre, x); cadre.setAttribute('aria-expanded', 'false'); }
      l.classList.remove('futur'); $('.cal-inscrire', l).hidden = true;
      const quand = $('time', l); quand.dateTime = x.date; quand.replaceChildren(String(jo)); if (x.fin && x.fin !== x.date) quand.append(el('small', `– ${jf}${mf !== mo ? ` ${NOMS_MOIS[mf - 1]}` : ''}`));
      if (l.dataset.sig !== empreinte(x)) { $('.cal-texte', l).replaceChildren(...vues.map(t => el('p', t)), ...lienEv(x.lien)); $('h4', l).textContent = x.titre; $('p', l).replaceChildren(el('span', '', 'cal-etat'), `${typeDe(x)}${x.heure ? `, ${x.heure}` : ''}`); inscription($('a', l), x); } else { $('.cal-etat', l).textContent = ''; $('a', l).dataset.date = x.date; }
      Object.assign(l.dataset, { ev: x.ev, sig: empreinte(x), date: x.date, fin: x.fin || x.date }); return l;
    };
    const volets = mois.map(m => {
      const [an, mo] = nombres(m), evsMois = dates.filter(x => x.date.startsWith(m)), v = el('div', undefined, 'cal-volet'), g = el('div', undefined, 'cal-grille'), h = el('h3', `${NOMS_MOIS[mo - 1]} `), j = el('div', undefined, 'cal-jours'), o = el('ol', undefined, 'cal-liste');
      v.dataset.mois = m; h.append(el('span', an)); j.setAttribute('aria-hidden', 'true'); j.append(...semaine.map(i => i.cloneNode(true)));
      for (let n = 1; n <= new Date(Date.UTC(an, mo, 0)).getUTCDate(); n++) {
        const s = el('span', n), t = `${m}-${deux(n)}`, x = evsMois.find(y => y.date <= t && (y.fin || y.date) >= t);
        if (n === 1) s.style.gridColumn = new Date(Date.UTC(an, mo - 1, 1)).getUTCDay() + 1;
        if (x) { s.className = 'pris'; s.dataset.fin = x.fin || x.date; } j.append(s);
      }
      o.append(...evsMois.map(ligne)); g.append(h, j); v.append(g, o); return v;
    });
    barre.replaceChildren(...mois.map(m => { const [an, mo] = nombres(m), b = el('button', `${NOMS_MOIS[mo - 1]} `); b.type = 'button'; b.dataset.vers = m; b.append(el('span', an)); return b; }));
    $$('.cal-volet', cal).forEach(v => v.remove()); cal.append(...volets); ouvrirCalendrier(cal);
  };
  // Bande de photos : à venir d'abord (le plus proche en tête), puis du plus récent au plus ancien. Les copies de la boucle se refont après.
  const rangerBande = ul => {
    $$('[aria-hidden=true]', ul).filter(x => x.matches('li')).forEach(x => x.remove());
    const lis = [...ul.children], venir = lis.filter(l => l.dataset.fin >= jour).sort((a, b) => a.dataset.date.localeCompare(b.dataset.date)), passes = lis.filter(l => l.dataset.fin < jour).sort((a, b) => b.dataset.date.localeCompare(a.dataset.date));
    ul.append(...venir, ...passes);
    if (ul.dataset.boucle) [...ul.children].forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); ul.append(c); });
  };
  $$('.vie-bande ul').forEach(rangerBande);
  // La bande ne montre que de vraies photos : un événement dépublié dans le Sheet en sort, un nouveau y entre dès qu'une photo (pas une affiche) est dans son dossier Drive
  const accorderBande = (adresse, ul, evs, dossiers) => {
    const lis = [...ul.children].filter(l => l.getAttribute('aria-hidden') !== 'true'), connus = lis.map(l => l.dataset.ev), restent = lis.filter(l => evs.some(x => x.ev === l.dataset.ev));
    if (restent.length && restent.length < lis.length) { ul.replaceChildren(...restent); rangerBande(ul); }
    evs.filter(x => x.date && !connus.includes(x.ev) && dossiers[x.ev]?.p?.length).forEach(async x => {
      const src = await imageVive(adresse, dossiers[x.ev].p[0]); if (!src) return;
      const l = lis[0].cloneNode(true), img = new Image(); img.alt = ''; img.src = src; $('.vie-image', l).replaceChildren(img);
      $('b', l).textContent = x.titre; Object.assign(l.dataset, { ev: x.ev, date: x.date, fin: x.fin || x.date }); $('time', l).dateTime = x.date; $('time', l).textContent = dateLongue(x);
      ul.append(l); rangerBande(ul);
    });
  };
  // Une image du dossier Drive n'est demandée que lorsqu'elle arrive à l'écran
  const images = {};
  const imageVive = (adresse, id) => images[id] ||= lireScript(adresse, `photo=${encodeURIComponent(id)}&l=700`).then(d => `data:${d.type};base64,${d.image}`).catch(() => { images[id] = null; return ''; });
  const aVue = (els, f, marge) => { const v = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { v.unobserve(x.target); f(x.target); } }), { rootMargin: marge }); els.forEach(x => v.observe(x)); return v; };
  // Calendrier : la vraie affiche, sinon la première photo, remplace le dessin. Une photo déjà en place reste.
  const poserImages = (adresse, evs) => aVue($$('.cal-liste li').filter(l => evs[l.dataset.ev] && $('.illu', l)), async l => {
    const { a, p } = evs[l.dataset.ev], src = await imageVive(adresse, a || p[0]), dessin = $('.illu', l); if (!src || !dessin) return;
    const img = new Image(); img.alt = ''; img.src = src; dessin.replaceWith(img);
  }, '300px');
  document.addEventListener('click', ev => { const b = ev.target.closest('.cal-photo'); if (b) b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'); });
  // Formateurs qui ont rempli leur fiche (Amine, 27 déc. 2026). Tout vient de l'extérieur : du texte seulement, jamais de HTML.
  const pageFormateurs = () => $('.page-formateurs') || $('.adresse-formateurs');
  // Une formation renvoie à la fiche de son formateur
  const relierFormateurs = (gens, evs) => {
    const bouton = $('.page-formateurs'), vers = pageFormateurs(); if (!vers) return;
    if (bouton) bouton.hidden = !gens.length;
    evs.forEach(x => (x.formateurs || []).map(s => gens.find(g => g.slug === s)).filter(Boolean).forEach(g => $$('[data-ev]').filter(l => l.dataset.ev === x.ev).forEach(l => {
      const ou = $('.legende', l) || $('.cal-texte', l), deja = ou && $$('.vers-formateur a', ou).some(a => a.textContent === g.nom); if (!ou || deja) return;
      const p = el('p', undefined, 'vers-formateur'), a = el('a', g.nom, 'lien'); a.href = `${vers.href.split('#')[0]}#${encodeURIComponent(g.slug)}`; p.append(a);
      const meme = $$('p', ou).find(q => q.textContent === g.nom); if (meme) meme.replaceWith(p); else ou.append(p);
    })));
  };
  const poserFiches = (zone, adresse, gens, evs) => {
    const liste = $('.fiches-liste', zone), modele = $('template', zone).content.firstElementChild;
    $('.fiches-vide', zone).hidden = gens.length > 0;
    liste.replaceChildren(...gens.map((g, i) => {
      const li = modele.cloneNode(true), portrait = $('.portrait', li), poser = (c, t) => { const n = $(c, li); if (t) n.textContent = t; else n.remove(); };
      li.id = g.slug; li.dataset.photo = g.photo || ''; portrait.classList.add(`t${i % 4}`);
      $('span', portrait).textContent = g.nom.split(/\s+/).map(m => m[0]).filter((_, k, l) => !k || k === l.length - 1).join('').toUpperCase();
      poser('h2', g.nom); poser('.qui', g.metier); poser('.presente', g.presentation);
      if (/^https:\/\/[^\s"<>]+$/.test(g.lien || '')) $('.ailleurs a', li).href = g.lien; else $('.ailleurs', li).remove();
      const siennes = evs.filter(x => x.formateurs?.includes(g.slug) && (!x.date || (x.fin || x.date) >= jour)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9')), ul = $('.ses-formations ul', li), une = ul.firstElementChild;
      if (!siennes.length) $('.ses-formations', li).remove();
      else ul.replaceChildren(...siennes.map(x => { const f = une.cloneNode(true); $('h4', f).textContent = x.titre; if (x.date) $('.quand', f).textContent = dateLongue(x); if (x.description) $('.quoi', f).textContent = x.description; else $('.quoi', f).remove(); inscription($('a', f), x); return f; }));
      return li;
    }));
    aVue([...liste.children].filter(l => l.dataset.photo), async l => { const src = await imageVive(adresse, l.dataset.photo); if (!src) return; const img = new Image(); img.alt = ''; img.src = src; $('.portrait', l).replaceChildren(img); }, '400px');
    // L'adresse d'une fiche s'ouvre dessus, même si les fiches arrivent après la page
    const arriver = () => { let s = location.hash.slice(1); try { s = decodeURIComponent(s); } catch {} const l = [...liste.children].find(x => x.id === s); if (l) { l.scrollIntoView(); $('h2', l).focus({ preventScroll: true }); } };
    addEventListener('hashchange', arriver); arriver();
  };
  // « Événements à venir » : les prochains événements datés du Google Sheet, du plus proche au plus lointain (six sur l'accueil). Un événement passé s'en va tout seul ; sans événement daté, la partie disparaît.
  const poserProchains = (ul, evs) => {
    const lis = $$('.datee', ul), modele = $('template', ul.parentElement).content.firstElementChild;
    const futurs = evs.filter(x => x.date && (x.fin || x.date) >= jour).sort((a, b) => a.date.localeCompare(b.date)).slice(0, ul.closest('.vie') ? 6 : 12);
    const cartes = futurs.map(x => {
      const deja = lis.find(l => l.dataset.ev === x.ev && l.dataset.sig === empreinte(x) && l.dataset.date === x.date && l.dataset.fin === (x.fin || x.date)); if (deja) return deja;
      const l = modele.cloneNode(true), [, mo, jo] = nombres(x.date);
      Object.assign(l.dataset, { ev: x.ev, sig: empreinte(x), date: x.date, fin: x.fin || x.date });
      $('.jour b', l).textContent = jo; $('.jour span', l).textContent = NOMS_MOIS[mo - 1];
      $('.quand', l).textContent = dateLongue(x); $('.quoi', l).textContent = x.titre; $('.ou', l).textContent = [x.heure, x.lieu].filter(Boolean).join(', ');
      inscription($('a', l), x); return l;
    });
    lis.forEach(l => l.remove()); ul.prepend(...cartes);
    ul.closest('.a-venir').hidden = !ul.children.length;
  };
  $$('.prochains').forEach(ul => { $$('.datee', ul).filter(l => l.dataset.fin < jour).forEach(l => l.remove()); ul.closest('.a-venir').hidden = !ul.children.length; });
  let agendaLu;
  const agendaVif = adresse => agendaLu ||= lireScript(adresse, 'photos=1').then(d => {
    if (d.agenda?.length) {
      const murs = $$('.mur.passes').filter(m => $('.fiche[data-ev]', m));
      $$('.avenir .fiche').forEach(f => { const m = murs.find(x => x.closest('main') === f.closest('main')); if (m) m.prepend(f); });
      murs.forEach(m => {
        const pourFormations = !m.hasAttribute('data-replie');
        accorderMur(m, d.agenda.filter(x => formation(x) === pourFormations));
        const plus = m.nextElementSibling; if (plus?.matches('.plus')) plus.textContent = `See all ${m.children.length} events`;
      });
      ranger(); $$('.calendrier').forEach(c => accorderCalendrier(c, d.agenda)); $$('.vie-bande ul').forEach(u => accorderBande(adresse, u, d.agenda, d.evenements || {})); $$('.prochains').forEach(u => poserProchains(u, d.agenda));
    }
    if (d.evenements) poserImages(adresse, d.evenements);
    relierFormateurs(d.formateurs || [], d.agenda || []);
    return d;
  });

  // Bande de photos des événements : elle avance doucement, en boucle. Elle s'arrête au survol, au toucher, au clavier, hors de l'écran, par le bouton, et ne bouge pas si le visiteur a réduit les animations.
  $$('.vie-bande').forEach(bande => {
    const liste = $('ul', bande), bouton = $('.vie-pause', bande.closest('.vie'));
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    liste.dataset.boucle = '1'; rangerBande(liste);
    const moitie = () => liste.children[liste.children.length / 2].offsetLeft - liste.children[0].offsetLeft;
    let x = 0, avant = 0, vu = false, arret = false, survol = false, reprise = 0, image = 0;
    const pas = t => {
      image = 0;
      const ecoule = Math.min(t - avant, 50); avant = t;
      if (!vu || arret) return;
      if (survol || t < reprise) x = bande.scrollLeft;
      else { x += ecoule * .045; const m = moitie(); if (x >= m) x -= m; bande.scrollLeft = x; }
      image = requestAnimationFrame(pas);
    };
    const lancer = () => { if (!image && vu && !arret) { x = bande.scrollLeft; avant = performance.now(); image = requestAnimationFrame(pas); } };
    const main = () => { reprise = performance.now() + 4000; };
    bande.addEventListener('pointerenter', ev => { survol = ev.pointerType === 'mouse'; });
    bande.addEventListener('pointerleave', () => { survol = false; });
    ['touchstart', 'touchmove', 'wheel', 'keydown'].forEach(n => bande.addEventListener(n, main, { passive: true }));
    bouton.hidden = false;
    bouton.addEventListener('click', () => { arret = !arret; bouton.textContent = arret ? 'Resume' : 'Pause'; lancer(); });
    new IntersectionObserver(([v]) => { vu = v.isIntersecting; lancer(); }).observe(bande);
  });

  // Barre du haut : encore plus fine dès qu'on descend. Deux seuils, pour ne pas hésiter autour d'une même position.
  const haut = $('header');
  if (haut) addEventListener('scroll', () => { const f = haut.classList.contains('fine'); if (!f && scrollY > 120) haut.classList.add('fine'); else if (f && scrollY < 40) haut.classList.remove('fine'); }, { passive: true });

  // Panneau « Salles » de l'accueil : une salle toutes les 3 secondes. Bouton pour arrêter ; rien ne bouge si le visiteur a réduit les animations.
  $$('.defile').forEach(d => {
    const vues = $$('.vue', d);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches || !('IntersectionObserver' in window)) return;
    let n = 0, vu = false, arret = false;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'defile-pause'; b.textContent = 'Pause'; b.setAttribute('aria-label', 'Stop the room slideshow');
    d.closest('a').after(b);
    b.addEventListener('click', () => { arret = !arret; b.textContent = arret ? 'Resume' : 'Pause'; b.setAttribute('aria-label', arret ? 'Resume the room slideshow' : 'Stop the room slideshow'); });
    new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu) $$('img', d).forEach(i => { i.loading = 'eager'; }); }).observe(d);
    setInterval(() => {
      if (!vu || arret || document.hidden) return;
      n = (n + 1) % vues.length;
      vues.forEach((v, i) => { v.classList.toggle('ici', i === n); v.classList.toggle('avant', i === (n + vues.length - 1) % vues.length); v.toggleAttribute('aria-hidden', i !== n); if (i !== n) v.setAttribute('aria-hidden', 'true'); });
    }, 3000);
  });

  // Longues listes : huit cartes, le reste sur demande
  $$('[data-replie]').forEach(l => {
    if (l.children.length < 10) return;
    l.classList.add('replie');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bouton clair plus'; b.textContent = `See all ${l.children.length} events`;
    b.addEventListener('click', () => { l.classList.remove('replie'); b.hidden = true; l.children[8].tabIndex = -1; l.children[8].focus(); });
    l.after(b);
  });

  // Rangées à faire glisser sur téléphone : accessibles aussi au clavier
  if (innerWidth <= 760) $$('.escalier, .pack .trois').forEach(x => { x.tabIndex = 0; });

  $$('[data-jusqua]').forEach(x => { x.hidden = x.dataset.jusqua < jour; });

  // Le bloc d'offre a son propre lien WhatsApp : le bouton flottant s'efface tant qu'il est à l'écran, pour ne rien recouvrir
  const offre = $('.offre');
  const couverts = new Set(), sansBouton = [offre, ...$$('.confiance .vous, .preuve .vous')].filter(Boolean);
  if ('IntersectionObserver' in window) { const g = new IntersectionObserver(l => { l.forEach(x => couverts[x.isIntersecting ? 'add' : 'delete'](x.target)); document.body.classList.toggle('offre-visible', couverts.size > 0); }); sansBouton.forEach(x => g.observe(x)); }

  // Films en boucle (accueil, vernissage) : l'image d'abord, puis la vidéo une fois la page chargée et le film à l'écran. Un bouton l'arrête ; rien ne part seul si le visiteur limite les animations ou les données.
  $$('.film-boucle video').forEach(montage => {
    const cadre = montage.parentElement, bouton = $('.pause', cadre), petit = matchMedia('(max-width:760px)');
    let voulu = !matchMedia('(prefers-reduced-motion:reduce)').matches && !navigator.connection?.saveData, vu = false;
    // Accueil : sur téléphone, la photo de la baie est déjà sous le film, l'affiche ne sert à rien et retarderait la photo
    if (montage.dataset.affiche && !petit.matches) montage.poster = montage.dataset.affiche;
    const regler = () => {
      if (voulu && vu && !montage.src) montage.src = petit.matches ? montage.dataset.mobile : montage.dataset.large;
      if (voulu && vu) montage.play().catch(() => { voulu = false; etat(); }); else montage.pause();
      etat();
    };
    const etat = () => { bouton.classList.toggle('arret', !voulu); bouton.setAttribute('aria-label', voulu ? 'Stop the video' : 'Play the video'); };
    montage.addEventListener('playing', () => cadre.classList.add('joue'));
    bouton.addEventListener('click', () => { voulu = !voulu; regler(); });
    const partir = () => { bouton.hidden = false; new IntersectionObserver(([x]) => { vu = x.isIntersecting; regler(); }).observe(cadre); };
    // Le film de l'accueil laisse deux secondes à la photo : le téléphone finit d'abord la page
    const apres = () => montage.dataset.affiche && petit.matches ? setTimeout(partir, 2000) : partir();
    if (document.readyState === 'complete') apres(); else addEventListener('load', apres);
  });

  // Visite en vidéo : un grand bouton pour lancer, une liste pour aller droit à une salle
  const film = $('#visite-film');
  if (film) {
    const lancer = $('.lancer'), etapes = $$('.etapes-film button');
    const jouer = () => { lancer.hidden = true; film.controls = true; film.play().catch(() => {}); };
    film.controls = false; lancer.hidden = false;
    lancer.addEventListener('click', () => { jouer(); film.focus({ preventScroll: true }); });
    film.addEventListener('play', () => { lancer.hidden = true; film.controls = true; });
    // Certains hébergements ne savent pas envoyer un film par morceaux : on le charge alors en entier avant de sauter
    const aller = async t => {
      film.currentTime = t; jouer();
      if (film.readyState < 1) await new Promise(r => film.addEventListener('loadedmetadata', r, { once: true }));
      if (film.src.startsWith('blob:') || (film.seekable.length && film.seekable.end(film.seekable.length - 1) >= t)) return;
      try { film.src = URL.createObjectURL(await (await fetch(film.src)).blob()); film.currentTime = t; jouer(); } catch { /* la lecture continue depuis le début */ }
    };
    etapes.forEach(b => b.addEventListener('click', () => {
      aller(+b.dataset.t);
      const r = film.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) film.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    }));
    film.addEventListener('timeupdate', () => { const ici = etapes.filter(b => film.currentTime >= b.dataset.t - .05).pop(); etapes.forEach(b => b === ici ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); });
    addEventListener('hashchange', () => film.pause());
  }

  // Page Instagram en direct : le cadre officiel remplace les photos seulement quand Instagram confirme l'affichage. Sinon, le bloc et ses liens restent tels quels.
  const insta = document.querySelector('[data-insta]');
  if (insta && 'IntersectionObserver' in window && !navigator.connection?.saveData) new IntersectionObserver(([x], guet) => {
    if (!x.isIntersecting) return;
    guet.disconnect();
    const f = document.createElement('iframe');
    f.src = insta.dataset.insta; f.title = 'DjazairIA’s Instagram page, live'; f.className = 'insta'; f.tabIndex = -1;
    // Rendu transparent, pas « visibility: hidden » : Instagram ne mesure rien dans un cadre masqué
    addEventListener('message', ev => {
      if (ev.source !== f.contentWindow || ev.origin !== 'https://www.instagram.com') return;
      let m; try { m = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch { return; }
      if (m?.type !== 'MEASURE' || !(m.details?.height > 200)) return;
      f.style.height = `${Math.min(Math.ceil(m.details.height), 1200)}px`; insta.classList.add('en-direct'); f.removeAttribute('tabindex');
    });
    insta.append(f);
  }, { rootMargin: '400px' }).observe(insta);

  // Vidéos de la page Médias : YouTube n'est appelé qu'au clic
  // Deux photos pour une salle : le clic échange la grande et la petite
  document.addEventListener('click', ev => { const b = ev.target.closest('.deux-photos button'); if (!b) return; const g = b.previousElementSibling, p = b.firstElementChild; for (const k of ['srcset', 'src', 'alt']) { const v = g.getAttribute(k); g.setAttribute(k, p.getAttribute(k)); p.setAttribute(k, v); } });
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-yt]'); if (!b) return; const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&start=${b.dataset.debut}`; f.title = b.dataset.nom; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.className = 'video-presse'; b.closest('li').append(f); f.focus(); b.remove(); });

  // Globe de la diaspora : chargé à son approche
  const boule = $('.globe');
  if (boule && 'IntersectionObserver' in window) { const g = new IntersectionObserver(([x]) => { if (!x.isIntersecting) return; g.disconnect(); const s = document.createElement('script'); s.src = boule.dataset.script; document.body.append(s); }, { rootMargin: '400px' }); g.observe(boule); }

  // Sommaire de « Louer une salle » : on descend sans changer d'adresse, l'aperçu en une page comprend ainsi les liens
  $$('[data-ici]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); document.getElementById(a.dataset.ici)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }));

  // Plan 3D : le moteur ne se charge qu'à l'approche du plan. En cas d'échec, l'image fixe reste.
  if ('IntersectionObserver' in window) for (const plan of $$('.plan')) {
    const script = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.body.append(s); });
    const guet = new IntersectionObserver(async l => {
      if (!l.some(x => x.isIntersecting)) return; guet.disconnect();
      try { if (!window.plan3D) { await script(plan.dataset.moteur); await script(plan.dataset.script); } window.plan3D(plan); } catch (e) { console.warn(e); /* l'image fixe suffit */ }
    }, { rootMargin: '500px' });
    guet.observe(plan);
  }

  // Boutons qui ouvrent le questionnaire de création avec des réponses déjà données
  document.addEventListener('click', ev => { const a = ev.target.closest('[data-depart]'); if (a) { garde.ecrire('depart', a.dataset.depart); dispatchEvent(new Event('depart')); } });

  // Filtre des formateurs
  const boutons = $$('.filtres button');
  boutons.forEach(b => b.addEventListener('click', () => {
    boutons.forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('.filtrable .personne').forEach(p => p.hidden = !!b.dataset.domaine && !p.dataset.domaines.split('|').includes(b.dataset.domaine));
  }));

  // Contact : on choisit sa demande, le formulaire s'y adapte et ouvre WhatsApp ou l'email avec le message rédigé. Aucun serveur.
  const f = $('#formulaire'), infos = f && JSON.parse($('#demandes').textContent);
  let demande = null;
  const lireDemande = c => { try { return JSON.parse(garde.lire(c)) } catch { return null } };
  const noter = () => garde.ecrire('brouillon', demande && JSON.stringify({ demande, champs: Object.fromEntries(['date', 'personnes', 'organisation', 'nom', 'message'].map(c => [c, f[c].value])) }));
  const objet = () => demande.sujet === 'Autre' ? 'Question' : `${demande.titre || infos[demande.sujet].titre}`;
  const texte = () => {
    const visible = c => infos[demande.sujet].champs.includes(c) && f[c].value;
    return ['Hello DjazairIA,', '', `Request: ${objet()}`, demande.detail && demande.detail !== demande.titre && `Details: ${demande.detail}`,
      visible('date') && `Preferred date: ${f.date.value.split('-').reverse().join('/')}`, visible('personnes') && `Number of people: ${f.personnes.value}`,
      visible('organisation') && `Organisation: ${f.organisation.value.trim()}`, f.nom.value.trim() && `Name: ${f.nom.value.trim()}`, f.message.value.trim() && `\n${f.message.value.trim()}`].filter(x => x === '' || x).join('\n');
  };
  const liens = () => {
    const t = encodeURIComponent(texte());
    $('#par-wa').href = `https://wa.me/213770651122?text=${t}`;
    $('#par-mail').href = `mailto:contact@djazairia.com?subject=${encodeURIComponent(objet())}&body=${t}`;
  };
  const afficher = d => {
    demande = d && infos[d.sujet] ? d : null;
    const i = demande && infos[demande.sujet], zone = $('#demande');
    const h1 = $('h1', zone); h1.dataset.accueil ??= h1.innerHTML; if (i) h1.textContent = demande.titre || i.titre; else h1.innerHTML = h1.dataset.accueil;
    $('.choix', zone).hidden = !!i; f.hidden = $('#changer').hidden = !i;
    if (!i) return noter();
    const detail = demande.detail && demande.detail !== demande.titre;
    $('#rappel').hidden = !detail; $('#rappel').textContent = detail ? demande.detail : '';
    $$('[data-champ]', f).forEach(x => { x.hidden = !i.champs.includes(x.dataset.champ); });
    $('#question').textContent = i.question; $('#facultatif').hidden = demande.sujet === 'Autre'; $('#suite').textContent = i.suite;
    $('#par-mail').classList.toggle('clair', !i.email); $('#par-wa').classList.toggle('clair', i.email); $('#par-mail').style.order = i.email ? -1 : '';
    $$('.erreur', f).forEach(x => { x.hidden = true; }); $$('[aria-invalid]', f).forEach(x => x.removeAttribute('aria-invalid'));
    // Demandes enregistrées : un moyen de contact et un bouton d'envoi, WhatsApp reste à côté
    const direct = !!i.formulaire;
    if (f.dataset.envoi) { $('#joindre').hidden = $('#envoyer').hidden = !direct; if (direct) $('#par-wa').classList.add('clair'); }
    $('#par-mail').hidden = $('#ouvre').hidden = direct; $('.retour-envoi', f).textContent = '';
    liens(); noter();
  };
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a'); if (!a) return;
    if (a.dataset.sujet) {
      const { sujet, detail = '', type = '', titre = '', date = '' } = a.dataset, d = sujet === 'Autre' ? {} : { sujet, detail, type, titre, date };
      garde.ecrire('demande', JSON.stringify(d)); if (f) { garde.ecrire('demande', null); afficher(d); }
    }
    if (menu.contains(a)) { ouvrir(false); groupe(null); a.blur(); }
  });
  if (f) {
    const b = lireDemande('brouillon'), neuve = lireDemande('demande'); garde.ecrire('demande', null);
    if (b) Object.entries(b.champs).forEach(([c, v]) => { if (f[c]) f[c].value = v; });
    if (neuve || b) afficher(neuve || b.demande);
    f.date.min = jour;
    const allerAuTitre = () => { scrollTo(0, 0); $('#demande h1').focus({ preventScroll: true }); };
    $$('[data-choix]').forEach(x => x.addEventListener('click', () => { afficher({ sujet: x.dataset.choix }); allerAuTitre(); }));
    $('#changer').addEventListener('click', () => { afficher(null); allerAuTitre(); });
    f.addEventListener('input', ev => { liens(); noter(); if (f.telephone && [f.telephone, f.email].includes(ev.target) && joignable(f.telephone.value, f.email.value)) { $('#telephone-erreur').hidden = true; [f.telephone, f.email].forEach(c => c.removeAttribute('aria-invalid')); return; } if (['telephone', 'email', 'c-site'].includes(ev.target.id)) return; const er = $(`#${ev.target.id}-erreur`); if (er && ev.target.value.trim()) { er.hidden = true; ev.target.removeAttribute('aria-invalid'); } });
    const valide = () => {
      const faux = [f.nom, ...(demande.sujet === 'Autre' ? [f.message] : [])].filter(c => { const ko = !c.value.trim(); $(`#${c.id}-erreur`).hidden = !ko; ko ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid'); return ko; });
      const muet = !!infos[demande.sujet].formulaire && !joignable(f.telephone.value, f.email.value);
      if (f.telephone) { $('#telephone-erreur').hidden = !muet; [f.telephone, f.email].forEach(c => muet ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid')); if (muet) faux.push(f.telephone); }
      faux[0]?.focus(); return !faux.length;
    };
    ['#par-wa', '#par-mail'].forEach(x => $(x).addEventListener('click', ev => { if (!valide()) ev.preventDefault(); }));
    let part = false;
    f.addEventListener('submit', async ev => {
      ev.preventDefault(); const i = infos[demande.sujet]; if (!i.formulaire) return $(i.email ? '#par-mail' : '#par-wa').click();
      if (part || !valide()) return;
      const b = $('#envoyer'), dit = $('.retour-envoi', f), v = c => i.champs.includes(c) ? f[c].value.trim() : ''; part = true; b.setAttribute('aria-disabled', 'true'); b.textContent = 'Sending…'; dit.textContent = '';
      const ok = await envoyerDemande(f.dataset.envoi, { formulaire: i.formulaire, type: demande.detail || '', date: demande.date || v('date'), personnes: v('personnes'), nom: f.nom.value.trim(), telephone: f.telephone.value.trim(), email: f.email.value.trim(), message: f.message.value.trim(), site: f.site.value });
      if (ok) { f.reset(); garde.ecrire('brouillon', null); liens(); }
      dit.textContent = ok ? `We have received your request. ${i.suite}` : RATE;
      part = false; b.removeAttribute('aria-disabled'); b.textContent = 'Send my request';
    });
  }

  // Location : les salles se choisissent dans le formulaire ou sur le plan 3D, les deux restent d'accord
  const loc = $('#location');
  if (loc) {
    const cases = $$('[name=espaces]', loc), paniers = $$('.plan-panier'), retour = $('.retour-envoi', loc), CHAMPS = ['type', 'date', 'debut', 'fin', 'personnes', 'nom', 'telephone', 'email', 'message'];
    const choisis = () => cases.filter(c => c.checked), noms = () => choisis().map(c => c.value);
    const envoi = loc.dataset.envoi, garder = () => garde.ecrire('location', JSON.stringify({ espaces: noms(), ...Object.fromEntries(CHAMPS.map(c => [c, loc.elements[c].value])) }));
    const jourFr = d => d.split('-').reverse().join('/');
    const redige = () => {
      const v = c => loc.elements[c].value.trim();
      return ['Hello DjazairIA,', '', 'Request: venue rental', noms().length && `Space: ${noms().map(nomSalle).join(', ')}`, v('type') && `Event: ${loc.elements.type.selectedOptions[0].text}`, v('date') && `Date: ${jourFr(v('date'))}`, (v('debut') || v('fin')) && `Times: ${[v('debut') && `from ${v('debut')}`, v('fin') && `to ${v('fin')}`].filter(Boolean).join(' ')}`,
        v('personnes') && `People: ${v('personnes')}`, v('nom') && `Name: ${v('nom')}`, v('telephone') && `Phone: ${v('telephone')}`, v('email') && `Email: ${v('email')}`, v('message') && `\n${v('message')}`].filter((x, i) => i === 1 || x).join('\n');
    };
    const majour = () => {
      const c = choisis(), n = +loc.elements.personnes.value || 0, places = c.reduce((t, x) => t + (+x.dataset.places || 0), 0), tout = c.some(x => x.dataset.seul !== undefined && x.dataset.places), libre = !c.length || c.some(x => !x.dataset.places);
      $('#l-places').textContent = n > 300 ? 'The whole venue holds up to 300 people standing. Write to us and we will talk it through.' : !libre && !tout && n > places ? `${c.length > 1 ? 'These rooms hold' : 'This room holds'} ${places} people. Add a room, or choose the whole venue.` : '';
      const t = encodeURIComponent(redige()), wa = $('[data-par=wa]', loc), mail = $('[data-par=mail]', loc);
      wa.href = `https://wa.me/${loc.dataset.wa}?text=${t}`; if (mail) mail.href = `mailto:${loc.dataset.email}?subject=${encodeURIComponent('Venue rental request')}&body=${t}`;
      // Le plan suit : boutons, étiquettes et sols des salles choisies
      const pris = noms(), entier = pris.includes('Tout l’espace');
      $$('[data-salle]').forEach(b => { const o = pris.includes(b.dataset.salle); b.setAttribute('aria-pressed', o); b.textContent = o ? 'Selected, remove' : b.dataset.texte; });
      $$('.plan-nom[data-piece]:not(.venue)').forEach(b => b.classList.toggle('choisie', entier || pris.map(nomSalle).includes(b.textContent)));
      const p = $('#plan .plan'); p.dataset.choisies = JSON.stringify(entier ? ['*'] : pris); p.dispatchEvent(new Event('choix'));
      const lieux = pris.filter(x => x !== 'À conseiller'); paniers.forEach(x => { x.hidden = !lieux.length; $('p', x).textContent = lieux.length ? `Your selection: ${lieux.map(nomSalle).join(', ')}` : ''; });
    };
    // « Tout l'espace » et « Conseillez-moi » ne se cumulent pas avec une salle
    const cocher = (nom, oui) => { const c = cases.find(x => x.value === nom); if (!c) return; c.checked = oui; if (oui) cases.forEach(x => { if (x !== c && ('seul' in c.dataset || 'seul' in x.dataset)) x.checked = false; }); $('#l-espaces-erreur').hidden = true; majour(); garder(); };
    cases.forEach(c => c.addEventListener('change', () => cocher(c.value, c.checked)));
    document.addEventListener('click', ev => { const b = ev.target.closest('[data-salle]'); if (b) cocher(b.dataset.salle, b.getAttribute('aria-pressed') !== 'true'); });

    const appliquer = () => {
      let d; try { d = JSON.parse(garde.lire('reserver')) } catch {} if (!d || !loc.offsetParent) return;
      garde.ecrire('reserver', null); if (d.type) loc.elements.type.value = d.type; if (d.salle) cocher(d.salle, true); majour(); garder();
      const but = $('#reserver'), h = $('h2', but); h.focus({ preventScroll: true }); but.scrollIntoView({ block: 'start' });
    };
    let brouillon; try { brouillon = JSON.parse(garde.lire('location')) } catch {}
    if (brouillon) { CHAMPS.forEach(c => { if (brouillon[c]) loc.elements[c].value = brouillon[c]; }); cases.forEach(c => { c.checked = (brouillon.espaces || []).includes(c.value); }); }
    loc.elements.date.min = jour; majour();
    addEventListener('hashchange', () => setTimeout(appliquer)); setTimeout(appliquer);
    document.addEventListener('click', ev => { const a = ev.target.closest('[data-reserver]'); if (!a || !loc.offsetParent) return; ev.preventDefault(); garde.ecrire('reserver', a.dataset.reserver); appliquer(); });

    const REGLES = { date: v => v >= jour, personnes: v => +v >= 1, nom: v => v.trim(), telephone: v => v.replace(/\D/g, '').length >= 8 };
    loc.addEventListener('input', ev => { majour(); garder(); const c = ev.target; if (REGLES[c.name]?.(c.value)) { $(`#l-${c.name}-erreur`).hidden = true; c.removeAttribute('aria-invalid'); } });
    const valide = () => {
      const sansSalle = !choisis().length; $('#l-espaces-erreur').hidden = !sansSalle;
      const faux = Object.keys(REGLES).filter(c => { const x = loc.elements[c], ko = !REGLES[c](x.value); $(`#l-${c}-erreur`).hidden = !ko; ko ? x.setAttribute('aria-invalid', 'true') : x.removeAttribute('aria-invalid'); return ko; });
      (sansSalle ? cases[0] : loc.elements[faux[0]])?.focus(); return !sansSalle && !faux.length;
    };
    $$('[data-par]', loc).forEach(a => a.addEventListener('click', ev => { if (!valide()) ev.preventDefault(); }));
    // Salles déjà prises : le script lit le calendrier et répond libre ou occupé. Sans réponse, rien ne s'affiche. Une salle prise reste demandable.
    let tour = 0, question = '';
    const disponibilites = async () => {
      const [date, debut, fin] = ['date', 'debut', 'fin'].map(c => loc.elements[c].value), heures = debut && fin;
      const q = envoi && date >= jour ? new URLSearchParams({ dispo: date, ...(heures ? { debut, fin } : {}) }).toString() : '';
      if (q === question) return; question = q; const n = ++tour;
      const montrer = pris => {
        cases.forEach(c => { $('b', c.parentElement).dataset.etat = heures ? 'Already booked' : 'One booking that day'; c.parentElement.classList.toggle('prise', pris.includes(c.value) || (c.value === 'Tout l’espace' && pris.length > 0)); });
        $('#l-dispo').textContent = pris.length ? `${heures ? 'Already booked at that time' : 'There is already a booking that day'} : ${pris.map(nomSalle).join(', ')}. ${heures ? 'Change the room or the time, or send your request anyway.' : 'Add your times, or send your request anyway.'}` : '';
      };
      montrer([]); if (!q) return;
      try {
        const d = await (await fetch(`${envoi}?${q}`, { signal: AbortSignal.timeout?.(20000) })).json();
        if (n === tour && d.ok) montrer(Object.keys(d.salles).filter(s => d.salles[s] === 'occupé' && cases.some(c => c.value === s)));
      } catch { if (n === tour) question = ''; }
    };
    ['date', 'debut', 'fin'].forEach(c => loc.elements[c].addEventListener('change', disponibilites)); disponibilites();

    let part = false;
    loc.addEventListener('submit', async ev => {
      ev.preventDefault(); if (part || !valide()) return; if (!envoi) return $('[data-par=wa]', loc).click();
      const b = $('[type=submit]', loc); part = true; b.setAttribute('aria-disabled', 'true'); b.textContent = 'Sending…'; retour.textContent = '';
      const ok = await envoyerDemande(envoi, { formulaire: 'location', espaces: noms(), ...Object.fromEntries([...CHAMPS, 'site'].map(c => [c, loc.elements[c].value.trim()])) });
      if (ok) { loc.reset(); garde.ecrire('location', null); majour(); disponibilites(); }
      retour.textContent = ok ? 'We have received your request. We will check the date and come back to you with a quote.' : RATE;
      part = false; b.removeAttribute('aria-disabled'); b.textContent = 'Send my request';
    });
  } else document.addEventListener('click', ev => { const a = ev.target.closest('[data-reserver]'); if (a) garde.ecrire('reserver', a.dataset.reserver); });
  if (loc) document.addEventListener('click', ev => { const a = ev.target.closest('[data-reserver]'); if (a && !loc.offsetParent) garde.ecrire('reserver', a.dataset.reserver); });

  // Proposer un défi, candidater à l'incubateur : même envoi que les autres demandes, l'entreprise part dans « type »
  const COURTS = {
    defi: { p: 'd', champs: ['prenom', 'nom', 'telephone', 'entreprise', 'email', 'message'], demande: 'submit a challenge', qui: 'Company', colonne: /*fr*/'Entreprise', code: 'innovation', bouton: 'Send my challenge', merci: 'We have received your challenge. We will call you back to discuss it.' },
    candidature: { p: 'c', champs: ['prenom', 'nom', 'telephone', 'email', 'entreprise', 'lien', 'message'], demande: 'apply to the incubator', qui: 'Startup', colonne: /*fr*/'Startup', code: 'incubateur', bouton: 'Join the waiting list', merci: 'You are on the waiting list. We will contact you as soon as applications officially open.' },
  };
  const versCourt = id => { const s = $(`#${id}`).closest('section'); $('h2', s).focus({ preventScroll: true }); s.scrollIntoView({ block: 'start' }); };
  const arriver = () => { const id = garde.lire('versCourt'); if (id && $(`#${id}`)?.offsetParent) { garde.ecrire('versCourt', null); versCourt(id); } };
  document.addEventListener('click', ev => { const id = ev.target.closest('a[data-vers]')?.dataset.vers; if (!COURTS[id]) return; if ($(`#${id}`)?.offsetParent) { ev.preventDefault(); versCourt(id); } else garde.ecrire('versCourt', id); });
  Object.entries(COURTS).forEach(([id, d]) => {
    const f = $(`#${id}`); if (!f) return;
    const x = c => f.elements[c], v = c => x(c)?.value.trim() || '';
    const REGLES = { prenom: t => t, nom: t => t, telephone: t => t.replace(/\D/g, '').length >= 8, entreprise: t => t, message: t => t, ...(id === 'candidature' && { email: t => /^\S+@\S+\.\S+$/.test(t) }) };
    const majour = () => { $('[data-par=wa]', f).href = `https://wa.me/${f.dataset.wa}?text=${encodeURIComponent(['Hello DjazairIA,', '', `Request: ${d.demande}`, (v('prenom') || v('nom')) && `Name: ${`${v('prenom')} ${v('nom')}`.trim()}`, v('entreprise') && `${d.qui} : ${v('entreprise')}`, v('lien') && `Website: ${v('lien')}`, v('telephone') && `Phone: ${v('telephone')}`, v('message') && `\n${v('message')}`].filter((t, i) => i === 1 || t).join('\n'))}`; };
    const marquer = (c, ko) => { $(`#${d.p}-${c}-erreur`).hidden = !ko; ko ? x(c).setAttribute('aria-invalid', 'true') : x(c).removeAttribute('aria-invalid'); return ko; };
    const valide = () => { const faux = d.champs.filter(c => REGLES[c] && marquer(c, !REGLES[c](v(c)))); x(faux[0])?.focus(); return !faux.length; };
    try { Object.entries(JSON.parse(garde.lire(id)) || {}).forEach(([c, t]) => { if (x(c)) x(c).value = t; }); } catch {}
    majour();
    f.addEventListener('input', ev => { majour(); garde.ecrire(id, JSON.stringify(Object.fromEntries(d.champs.map(c => [c, x(c).value])))); const c = ev.target.name; if (REGLES[c]?.(v(c))) marquer(c, false); });
    $('[data-par=wa]', f).addEventListener('click', ev => { if (!valide()) ev.preventDefault(); });
    let part = false;
    f.addEventListener('submit', async ev => {
      ev.preventDefault(); if (part || !valide()) return; if (!f.dataset.envoi) return $('[data-par=wa]', f).click();
      const b = $('[type=submit]', f), dit = $('.retour-envoi', f); part = true; b.setAttribute('aria-disabled', 'true'); b.textContent = 'Sending…'; dit.textContent = '';
      const ok = await envoyerDemande(f.dataset.envoi, { formulaire: d.code, type: `${d.colonne} : ${v('entreprise')}`, nom: `${v('prenom')} ${v('nom')}`, telephone: v('telephone'), email: v('email'), message: [v('lien') && /*fr*/`Site : ${v('lien')}`, v('message')].filter(Boolean).join('\n'), site: x('site').value });
      if (ok) { f.reset(); garde.ecrire(id, null); majour(); }
      dit.textContent = ok ? d.merci : RATE;
      part = false; b.removeAttribute('aria-disabled'); b.textContent = d.bouton;
    });
  });
  addEventListener('hashchange', () => setTimeout(arriver)); setTimeout(arriver);

  // Documents : un contact d'abord, le téléchargement ensuite. Déjà donné pendant cette visite : on ne le redemande pas.
  $$('dialog.document:not(.photos-ev)').forEach(boite => {
    const form = $('form', boite), pret = $('.pret', boite), secours = $('[data-secours]', form), bouton = $('[type=submit]', form), dit = $('.retour-envoi', form), cle = boite.id, x = c => form.elements[c], v = c => x(c).value.trim();
    const REGLES = { nom: t => t, entreprise: t => t, email: t => /^\S+@\S+\.\S+$/.test(t) };
    const marquer = (c, ko) => { $(`#${cle}-${c}-erreur`).hidden = !ko; ko ? x(c).setAttribute('aria-invalid', 'true') : x(c).removeAttribute('aria-invalid'); return ko; };
    const montrer = donne => { form.hidden = donne; pret.hidden = !donne; };
    const message = () => `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(['Hello DjazairIA,', '', `I would like to receive this document. ${form.dataset.type}`, `Name: ${v('nom')}`, `Company: ${v('entreprise')}`, `Email: ${v('email')}`, v('telephone') && `Phone: ${v('telephone')}`].filter((t, i) => i === 1 || t).join('\n'))}`;
    $$(`[data-document="${cle.slice(4)}"]`).forEach(b => b.addEventListener('click', () => { const donne = !!garde.lire(cle); montrer(donne); if (donne) $('p', pret).textContent = 'You have already given us your details. The document is yours.'; boite.showModal(); (donne ? $('h2', boite) : x('nom')).focus(); }));
    boite.addEventListener('click', ev => { if (ev.target === boite || ev.target.closest('.fermer, .mention a')) boite.close(); });
    form.addEventListener('input', ev => { const c = ev.target.name; if (REGLES[c]?.(v(c))) marquer(c, false); if (!secours.hidden) secours.href = message(); });
    let part = false;
    form.addEventListener('submit', async ev => {
      ev.preventDefault(); if (part) return;
      const faux = Object.keys(REGLES).filter(c => marquer(c, !REGLES[c](v(c)))); if (faux.length) return x(faux[0]).focus();
      if (!form.dataset.envoi) { window.open(message(), '_blank', 'noopener'); return; }
      part = true; bouton.setAttribute('aria-disabled', 'true'); bouton.textContent = 'One moment…'; dit.textContent = '';
      const ok = await envoyerDemande(form.dataset.envoi, { formulaire: form.dataset.formulaire, type: form.dataset.type, nom: v('nom'), telephone: v('telephone'), email: v('email'), message: /*fr*/`Entreprise : ${v('entreprise')}\nAccepte un rappel : ${x('rappel').checked ? 'oui' : 'non'}`, site: x('site').value });
      part = false; bouton.removeAttribute('aria-disabled'); bouton.textContent = ok ? 'Download' : 'Try again';
      if (!ok) { dit.textContent = 'Your request could not be sent. Try again, or ask for the document on WhatsApp: the message is ready.'; secours.href = message(); secours.hidden = false; return; }
      garde.ecrire(cle, '1'); form.reset(); secours.hidden = true; montrer(true); $('p', pret).textContent = 'Thank you! Your download has started. If it does not open, tap the button.'; $('h2', boite).focus(); $('a', pret).click();
    });
  });

  // Affiches et photos des événements : le script Google lit les dossiers Drive de l'équipe. Une image n'est demandée que lorsqu'elle arrive à l'écran.
  $$('dialog.photos-ev').forEach(boite => {
    const adresse = boite.dataset.envoi, grille = $('.photos-grille', boite), image = id => imageVive(adresse, id);
    const habiller = async (f, id, photo) => {
      const src = await image(id); if (!src) return;
      const cadre = $('.affiche', f), h = $('h3', cadre); let img = $('img', cadre);
      if (h) $('.legende', f).prepend(h);
      if (!img) { img = new Image(); img.alt = `Visual: ${$('.legende h3', f).textContent}`; cadre.append(img); }
      img.removeAttribute('srcset'); img.classList.toggle('photo', photo); img.src = src;
    };
    let vigie; boite.addEventListener('close', () => { vigie?.disconnect(); grille.replaceChildren(); });
    boite.addEventListener('click', ev => { if (ev.target === boite || ev.target.closest('.fermer')) boite.close(); });
    const ouvrir = (titre, ids) => {
      $('h2', boite).textContent = titre;
      grille.replaceChildren(...ids.map((id, i) => { const c = document.createElement('div'); c.dataset.id = id; c.dataset.n = i + 1; return c; }));
      boite.showModal(); boite.scrollTop = 0; $('h2', boite).focus();
      vigie = aVue([...grille.children], async c => { const src = await image(c.dataset.id); if (!src) { c.hidden = true; return; } const img = new Image(); img.alt = `Photo ${c.dataset.n}: ${titre}`; img.src = src; c.replaceChildren(img); c.classList.add('la'); }, '200px');
    };
    agendaVif(adresse).then(({ evenements: evs }) => {
      const avec = $$('.fiche[data-ev]').filter(f => evs[f.dataset.ev]);
      avec.forEach(f => { const { p } = evs[f.dataset.ev], b = $('.voir-photos', f); if (!p.length) return; b.textContent += ` (${p.length})`; b.hidden = false; b.addEventListener('click', () => ouvrir($('h3', f).textContent, p)); });
      aVue(avec, f => { const { a, p } = evs[f.dataset.ev]; if (a) habiller(f, a, false); else if (!$('.affiche img', f)) habiller(f, p[0], true); }, '300px');
    }).catch(() => {});
  });
  // Accueil : la bande de photos ; ailleurs : le calendrier. Lus quand ils approchent de l'écran
  $$('.fiches[data-envoi]').forEach(z => agendaVif(z.dataset.envoi).then(d => poserFiches(z, z.dataset.envoi, d.formateurs || [], d.agenda || [])).catch(() => {}));
  $$('.calendrier[data-envoi], .vie-bande[data-envoi]').forEach(c => { const v = new IntersectionObserver(([x]) => { if (x.isIntersecting) { v.disconnect(); agendaVif(c.dataset.envoi).catch(() => {}); } }, { rootMargin: '600px' }); v.observe(c); });

  const vues = $$('[data-page]');
  // Étapes d'un article : le numéro mène au paragraphe
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a[data-etape]'), but = a && document.getElementById(a.hash.slice(1)); if (!but) return;
    ev.preventDefault(); but.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); but.focus({ preventScroll: true }); if (vues.length < 2) history.replaceState(null, '', a.hash);
  });
  // Chemins numérotés : une ligne relie les numéros, là où ils sont vraiment, et avance avec la lecture
  const NS = 'http://www.w3.org/2000/svg', calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const arrondi = p => p.reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y}`; if (i === p.length - 1) return `${d}L${x} ${y}`;
    const vers = ([u, v]) => { const l = Math.hypot(u - x, v - y) || 1, r = Math.min(14, l / 2); return `${x + (u - x) / l * r} ${y + (v - y) / l * r}`; };
    return `${d}L${vers(p[i - 1])}Q${x} ${y} ${vers(p[i + 1])}`;
  }, '');
  for (const ol of $$('.chemin')) {
    const nums = $$('.pas', ol); if (nums.length < 2 || !('ResizeObserver' in window)) continue;
    const svg = document.createElementNS(NS, 'svg'), fond = document.createElementNS(NS, 'path'), vif = document.createElementNS(NS, 'path');
    svg.setAttribute('class', 'trace'); svg.setAttribute('aria-hidden', 'true'); fond.setAttribute('class', 'fond'); vif.setAttribute('class', 'vif'); svg.append(fond, vif);
    let total = 0, bornes = [], fait = calme ? Infinity : 0, avant = 0, image = 0;
    const mesurer = () => {
      const o = ol.getBoundingClientRect(); if (!o.width) return;
      const pts = nums.map(n => { const r = n.getBoundingClientRect(), l = n.closest('li').getBoundingClientRect(), dx = ol.scrollLeft - o.left; return { x: r.left + r.width / 2 + dx, y: r.top + r.height / 2 - o.top, g: l.left + dx, d: l.right + dx }; });
      let suite = [[pts[0].x, pts[0].y]]; bornes = [0];
      pts.slice(1).forEach((b, i) => {
        const a = pts[i];
        if (Math.abs(a.y - b.y) > 4 && Math.abs(a.x - b.x) > 4) suite.push(...(b.x < a.x ? [[a.d, a.y], [a.d, b.y - 46], [b.x, b.y - 46]] : [[b.g, a.y], [b.g, b.y]]));
        suite.push([b.x, b.y]); fond.setAttribute('d', arrondi(suite)); bornes.push(fond.getTotalLength());
      });
      const part = total ? fait / total : 0; total = bornes.at(-1); if (fait !== Infinity) fait = part * total;
      svg.style.width = `${ol.scrollWidth}px`; svg.style.height = `${o.height}px`; vif.setAttribute('d', fond.getAttribute('d')); vif.style.strokeDasharray = `${total} ${total}`; peindre();
    };
    const peindre = () => { vif.style.strokeDashoffset = Math.max(0, total - fait); vif.style.visibility = fait > 0 ? '' : 'hidden'; nums.forEach((n, i) => n.closest('li').classList.toggle('la', lance && fait >= bornes[i] - 1)); };
    let lance = calme;
    const but = () => { let k = -1; nums.forEach((n, i) => { if (n.getBoundingClientRect().top < innerHeight * .78) k = i; }); return k < 0 ? -1 : bornes[k]; };
    const avancer = t => {
      const b = but(); if (b >= 0) lance = true;
      const dt = Math.min(50, avant ? t - avant : 16); avant = t; if (fait < b) fait = Math.min(b, fait + total / (nums.length * 480) * dt);
      peindre(); if (fait < b) image = requestAnimationFrame(avancer); else image = avant = 0;
    };
    const suivreLecture = () => { if (!image && fait < total) image = requestAnimationFrame(avancer); };
    ol.append(svg); if (!calme) { ol.classList.add('anime'); addEventListener('scroll', suivreLecture, { passive: true }); }
    new ResizeObserver(() => { mesurer(); if (!calme) suivreLecture(); }).observe(ol);
  }

  // Aperçu en une seule page : chaque rubrique s'affiche selon l'adresse (#incubateur…)
  if (vues.length > 1) {
    const ANCRES = { location: 'tout-l-espace', audiovisuel: 'audiovisuel', 'tout-l-espace': 'tout-l-espace', salles: 'salles', reserver: 'reserver' };
    const montrer = (ev) => {
      const h = location.hash.slice(1), ancre = ANCRES[h], id = ancre ? 'louer' : h; if (id === 'contenu') return;
      const v = vues.find(x => x.dataset.page === id) || vues[0];
      vues.forEach(x => x.hidden = x !== v);
      $$('header a, footer a').forEach(a => a.getAttribute('href') === `#${v.dataset.page}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
      if (ancre) { const but = document.getElementById(ancre); $('h2', but).focus({ preventScroll: true }); but.scrollIntoView(); }
      else if (ev) { scrollTo(0, 0); $('h1', v).focus({ preventScroll: true }); }
    };
    addEventListener('hashchange', montrer); montrer(); addEventListener('load', () => setTimeout(montrer));
  }
}
