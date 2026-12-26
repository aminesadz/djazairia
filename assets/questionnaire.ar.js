// Questionnaire « Créer mon entreprise ». Les questions et les règles sont séparées de l'affichage pour servir plus tard à une vraie plateforme.
// Tout reste dans le navigateur (sessionStorage) jusqu'à l'envoi par WhatsApp ou email. Ne jamais demander de numéro de pièce, de date de naissance ni de document.
// Sources lues le 24 déc. 2026 : AAPI (formes, étapes, pièces), KPMG Algérie 2025 (SPA, SARL, notaire, apports), loi 22-23 (auto-entrepreneur, art. 2, 3 et 7),
// loi 22-09 (SPAS), loi 20-07 art. 49 et 50 modifiés (51 % national résident), décret 06-454 (carte professionnelle), ministère de l'Intérieur (même carte),
// consulats d'Algérie à Londres et Washington (procuration : en personne, citoyens algériens), code civil art. 571 à 589 (mandat, procuration spéciale).
// Ce qui n'est pas certain s'affiche « à confirmer ». Relire ces règles à chaque loi de finances.
{
  // Une page, un questionnaire : le script lit celui qui le précède. data-parcours="diaspora" fixe la création, la procuration et la vie à l'étranger (Amine, 26 déc. 2026).
  const zone = document.currentScript.previousElementSibling.querySelector('[data-questionnaire]'), DIASPORA = zone.dataset.parcours === 'diaspora', FIXE = DIASPORA ? { projet: 'creation', signature: 'pack' } : {};
  const NSP = ['nsp', 'لا أعرف بعد'];
  const cree = v => v.projet === 'creation', seul = v => v.equipe === 'seul', plusieurs = v => v.equipe === 'plusieurs';
  const resident = v => v.profil === 'resident' || v.residence === 'carte';
  const liensEtranger = v => v.profil === 'diaspora' || v.profil === 'etranger' || v.associes_etranger === 'oui';
  const absent = v => !!v.signature && v.signature !== 'oui', pack = v => v.signature === 'pack';
  // Auto-entrepreneur : résider en Algérie, hors professions réglementées, libérales et artisanat
  const autoPossible = v => seul(v) && resident(v) && ['numerique', 'services'].includes(v.secteur) && v.reglementee === 'non' && v.label !== 'oui';
  const NOMS = { auto: 'المقاول الذاتي', pp: 'شخص طبيعي', eurl: 'EURL', sarl: 'SARL', snc: 'SNC', spa: 'SPA', spas: 'SPAS' };
  const DIRE = {
    auto: 'بطاقة، دون سجل تجاري، ومداخيل أقل من 5 ملايين دج في السنة', pp: 'باسمكم الشخصي ودون قانون أساسي. أملاككم الشخصية تضمن الديون',
    eurl: 'شركة لشخص واحد، برأس مال حر', sarl: 'من 2 إلى 50 شريكًا، برأس مال حر', snc: 'شريكان على الأقل، مسؤولان عن الديون بأملاكهما',
    spa: '7 مساهمين على الأقل ورأس مال قدره مليون دج', spas: 'مخصصة للمؤسسات الناشئة الحاصلة على العلامة، بشخص واحد أو أكثر',
  };
  const possibles = v => v.label === 'oui' ? ['spas', ...(seul(v) ? ['eurl'] : ['sarl'])]
    : seul(v) ? ['eurl', ...(autoPossible(v) ? ['auto'] : []), ...(v.profil !== 'etranger' || v.residence === 'carte' ? ['pp'] : [])]
    : [...(v.nombre !== 'plus' ? ['sarl'] : []), ...(v.nombre !== 'petit' ? ['spa'] : []), 'snc'];
  const suggestion = v => v.label === 'oui' ? 'spas' : seul(v) ? (autoPossible(v) && v.recettes === 'moins' ? 'auto' : 'eurl') : v.nombre === 'plus' ? 'spa' : 'sarl';
  const forme = v => v.forme && v.forme !== 'conseil' ? v.forme : suggestion(v);
  const societe = v => cree(v) && !['auto', 'pp'].includes(forme(v));
  const POURQUOI = {
    auto: 'تنطلقون بمفردكم، بنشاط خدماتي ومداخيل محدودة. هذه هي الصيغة الأخف.', pp: 'تمارسون النشاط باسمكم، دون قانون أساسي للتوقيع.',
    eurl: 'تنطلقون بمفردكم، والشركة تحمي أملاككم الشخصية. ويمكنكم ضم شركاء لاحقًا.', sarl: 'أنتم عدة شركاء، ولا يخاطر كل واحد إلا بما قدّمه.',
    snc: 'أنتم عدة شركاء وتقبلون تحمّل الديون معًا.', spa: 'عددكم كبير، أو تخططون لرأس مال مهم.', spas: 'لديكم علامة «مؤسسة ناشئة»: هذه الصيغة المرنة أُنشئت من أجلكم.',
  };

  // etape, id, question, aide, choix (ou champ texte), si
  const ETAPES = ['مشروعكم', 'أنتم', 'نشاطكم', 'شركتكم', 'عنوانكم'];
  const QUESTIONS = [
    { e: 0, id: 'projet', q: 'ما الذي تحتاجون إليه؟', choix: [['creation', 'إنشاء مؤسستي', 'نرافقكم سؤالًا بسؤال'], ['domiciliation', 'توطين فقط', 'سؤالان وينتهي الأمر']] },
    { e: 4, id: 'situation', q: 'ما وضع مؤسستكم؟', si: v => v.projet === 'domiciliation', choix: [['transfert', 'قائمة، وأنقل مقرها'], ['annexe', 'قائمة، وأفتح فرعًا لها'], ['cours', 'قيد الإنشاء', 'لا ينقصني سوى العنوان']] },
    { e: 1, id: 'pays', q: 'في أي بلد تعيشون؟', aide: 'يدلّنا ذلك على القنصلية أو الموثق المعني بحالتكم.', si: () => DIASPORA, choix: ['فرنسا', 'كندا', 'إسبانيا', 'بلجيكا', 'المملكة المتحدة', 'إيطاليا', 'ألمانيا', 'الولايات المتحدة'].map(p => [p, p]).concat([['autre', 'بلد آخر']]) },
    { e: 1, id: 'pays_autre', q: 'ما هو هذا البلد؟', si: v => v.pays === 'autre', champ: 'مثلًا: سويسرا' },
    { e: 1, id: 'profil', q: DIASPORA ? 'هل تحملون الجنسية الجزائرية؟' : 'ما وضعكم؟', aide: DIASPORA ? 'يغيّر ذلك طريقة توقيع الوكالة.' : 'إن كنتم تحملون جنسيتين إحداهما جزائرية، فاختاروا أحد الجوابين الأولين.', si: cree, choix: DIASPORA ? [['diaspora', 'نعم، وحدها أو مع جنسية أخرى'], ['etranger', 'لا']] : [['resident', 'جنسية جزائرية وأعيش في الجزائر'], ['diaspora', 'جنسية جزائرية وأعيش في الخارج'], ['etranger', 'جنسية أخرى']] },
    { e: 1, id: 'residence', q: 'هل تعيشون في الجزائر؟', si: v => !DIASPORA && v.profil === 'etranger', choix: [['carte', 'نعم، مع بطاقة مقيم'], ['sans', 'نعم، دون بطاقة مقيم'], ['non', 'لا، أعيش في بلد آخر']] },
    { e: 1, id: 'wilaya', q: 'هل أنتم في الجزائر العاصمة؟', si: v => v.profil === 'resident', choix: [['alger', 'نعم'], ['autre', 'لا، في ولاية أخرى']] },
    { e: 1, id: 'signature', q: 'من سيتولى الإجراءات في الجزائر العاصمة؟', aide: 'بموجب وكالة، يمكن لشخص تثقون به أن يقوم بها نيابة عنكم.', si: v => !DIASPORA && (v.profil === 'diaspora' || v.residence === 'non'), choix: [['pack', 'فريقكم، بوكالة مني', 'هذه هي باقة الجالية'], ['proche', 'أحد المقربين، بوكالة مني'], ['oui', 'أنا، سآتي للتوقيع'], NSP] },
    { e: 1, id: 'procuration', q: 'أين وصلت وكالتكم؟', aide: 'تسمح لنا بالتقدّم نيابة عنكم في الجزائر العاصمة. لا توقّعوها قبل أن يصادق الموثق على النص.', si: () => DIASPORA, choix: [['non', 'ليست لديّ بعد'], ['texte', 'لديّ نص يحتاج إلى مصادقة'], ['oui', 'تم توقيعها'], NSP] },
    { e: 2, id: 'secteur', q: 'في أي مجال؟', si: cree, choix: [['numerique', 'الرقمنة والذكاء الاصطناعي'], ['services', 'الاستشارة والخدمات'], ['commerce', 'التجارة'], ['import', 'الاستيراد لإعادة البيع'], ['production', 'الإنتاج أو الصناعة'], ['batiment', 'البناء والأشغال'], ['restauration', 'الإطعام والسياحة'], ['strategique', 'الطاقة أو المناجم أو الصيدلة أو النقل'], ['autre', 'مجال آخر']] },
    { e: 2, id: 'activite', q: 'نشاطكم في جملة واحدة؟', aide: 'تساعدنا على إيجاد رمز النشاط المناسب في السجل التجاري. يمكنكم تجاوز السؤال.', si: cree, champ: 'مثلًا: إنشاء مواقع إلكترونية للمحلات' },
    { e: 2, id: 'reglementee', q: 'هل تتطلب ممارسته رخصة؟', aide: 'هذا هو الحال مثلًا مع الصيدلية أو وكالة السفر أو مدرسة تعليم السياقة.', si: cree, choix: [['non', 'لا'], ['oui', 'نعم، اعتماد أو رخصة'], NSP] },
    { e: 2, id: 'label', q: 'هل لديكم علامة «مؤسسة ناشئة»؟', aide: 'تمنحها الوزارة المكلفة بالمؤسسات الناشئة.', si: v => cree(v) && ['numerique', 'production', 'autre', 'strategique'].includes(v.secteur), choix: [['oui', 'نعم'], ['cours', 'ليس بعد، لكنني أريدها'], ['non', 'لا']] },
    { e: 3, id: 'equipe', q: 'بمفردكم أم مع شركاء؟', si: cree, choix: [['seul', 'بمفردي'], ['plusieurs', 'مع شركاء']] },
    { e: 3, id: 'nombre', q: 'كم عدد الشركاء، بمن فيهم أنتم؟', si: plusieurs, choix: [['petit', 'من 2 إلى 6'], ['moyen', 'من 7 إلى 50'], ['plus', 'أكثر من 50'], NSP] },
    { e: 3, id: 'associes_etranger', q: 'هل أحد شركائكم أجنبي أو مقيم في الخارج؟', si: plusieurs, choix: [['non', 'لا'], ['oui', 'نعم'], NSP] },
    { e: 3, id: 'parts', q: 'كيف تتقاسمون الشركة؟', si: plusieurs, choix: [['egales', 'بالتساوي'], ['majoritaire', 'شريك واحد يملك الأغلبية'], ['autre', 'بطريقة أخرى'], NSP] },
    { e: 3, id: 'recettes', q: 'كم تتوقعون من المداخيل سنويًا في البداية؟', si: v => cree(v) && autoPossible(v), choix: [['moins', 'أقل من 5 ملايين دج'], ['plus', '5 ملايين دج أو أكثر'], NSP] },
    { e: 3, id: 'forme', q: 'هل لديكم شكل قانوني محدد في ذهنكم؟', aide: 'لا نعرض إلا الأشكال الممكنة حسب إجاباتكم.', si: cree, choix: v => [['conseil', 'انصحوني', `حسب إجاباتكم: ${NOMS[suggestion(v)]}`], ...possibles(v).map(f => [f, NOMS[f], DIRE[f]])] },
    { e: 3, id: 'noms', q: 'ما اسم شركتكم؟', aide: 'اقترحوا حتى أربعة أسماء حسب الأفضلية. يتحقق المركز الوطني للسجل التجاري من الاسم المتاح. يمكنكم تجاوز السؤال.', si: societe, champs: ['الاختيار الأول', 'الاختيار الثاني', 'الاختيار الثالث', 'الاختيار الرابع'] },
    { e: 3, id: 'capital', q: 'ما رأس المال عند الانطلاق؟', aide: 'هو المال أو الأملاك التي يضعها الشركاء في الشركة.', si: societe, choix: v => [...(forme(v) === 'spa' ? [] : [['petit', '100 000 دج أو أقل'], ['moyen', 'من 100 000 إلى مليون دج']]), ['grand', 'مليون دج أو أكثر'], NSP] },
    { e: 3, id: 'apports', q: 'ماذا تقدّمون للشركة؟', si: societe, choix: [['argent', 'المال'], ['biens', 'عتاد أو محل أو براءة اختراع'], ['deux', 'الاثنان معًا'], NSP] },
    { e: 3, id: 'gerant', q: 'من سيسيّرها؟', si: societe, choix: v => [['moi', 'أنا'], ...(plusieurs(v) ? [['associe', 'شريك آخر']] : []), ['autre', 'شخص آخر'], NSP] },
    { e: 4, id: 'siege', q: 'أين سيكون عنوان المؤسسة؟', aide: v => forme(v) === 'auto' ? 'يمكن للمقاول الذاتي أن يعمل من بيته أو من فضاء عمل مشترك.' : 'يلزم عنوان مثبت للحصول على السجل التجاري.', si: cree, choix: [['djazairia', 'في DjazairIA، بالجزائر الوسطى'], ['local', 'لديّ محل'], NSP] },
    { e: 4, id: 'formule', q: 'أي صيغة تناسبكم؟', si: v => v.projet === 'domiciliation' || v.siege === 'djazairia', choix: [['simple', 'بسيطة', 'العنوان'], ['services', 'خدمات', 'العنوان والبريد و15 ساعة من العمل المشترك لشخص واحد و4 ساعات من القاعة شهريًا'], ['premium', 'بريميوم', 'العنوان والبريد وعمل مشترك غير محدود لشخص واحد و10 ساعات من القاعة شهريًا'], NSP] },
    { e: 4, id: 'date', q: 'متى تريدون الانطلاق؟', si: cree, choix: [['vite', 'في أقرب وقت'], ['trimestre', 'خلال ثلاثة أشهر'], ['tard', 'لاحقًا'], ['info', 'أستعلم فقط']] },
    { e: 4, id: 'paiement', q: 'كيف تفضلون الدفع؟', aide: 'لا شيء للدفع الآن. نراجع ملفكم معًا أولًا.', si: () => DIASPORA, choix: [['lien', 'عبر رابط دفع إلكتروني'], ['virement', 'عبر تحويل بنكي'], NSP] },
    { e: 4, id: 'plus', q: 'هل يفيدكم شيء آخر؟', aide: 'اختاروا كل ما يهمكم.', si: cree, multi: true, choix: [['coworking', 'مكتب في فضاء العمل المشترك'], ['incubateur', 'مرافقة من الحاضنة'], ['formation', 'التكوين'], ['label', 'فهم علامة «مؤسسة ناشئة»']] },
  ];
  const COURT = { projet: 'الحاجة', pays: 'البلد', pays_autre: 'بلد آخر', procuration: 'الوكالة', paiement: 'طريقة الدفع المفضلة', situation: 'الوضع', profil: DIASPORA ? 'الجنسية الجزائرية' : 'الملف الشخصي', residence: 'يعيش في الجزائر', wilaya: 'في الجزائر العاصمة', signature: 'الإجراءات في الجزائر العاصمة', secteur: 'المجال', activite: 'النشاط', reglementee: 'رخصة مطلوبة', label: 'علامة «مؤسسة ناشئة»', equipe: 'الفريق', nombre: 'الشركاء', associes_etranger: 'شريك أجنبي أو مقيم في الخارج', parts: 'التقاسم', recettes: 'المداخيل المتوقعة', forme: 'الشكل المرغوب', noms: 'الأسماء', capital: 'رأس المال', apports: 'الحصص', gerant: 'التسيير', siege: 'العنوان', formule: 'الصيغة', date: 'الانطلاق', plus: 'مهتم أيضًا بـ' };

  function etapes(v) {
    const f = forme(v), adresse = v.siege === 'local' ? ['إثبات المحل', 'بعقد إيجار أو سند ملكية.'] : ['اختيار العنوان', 'يوقّع عقد التوطين لدى DjazairIA عند الموثق.'];
    if (f === 'auto') return [['التسجيل عبر الإنترنت', 'لدى الوكالة الوطنية للمقاول الذاتي، على anae.dz.'], ['اختيار مكان العمل', 'في البيت أو في فضاء عمل مشترك.'], ['استلام البطاقة', 'تعوّض السجل التجاري. ويليها الضمان الاجتماعي.']];
    const fin = ['التسجيل لدى المركز الوطني للسجل التجاري', 'تستلمون السجل التجاري، ثم رقم التعريف الجبائي.'], apres = ['إتمام الإجراءات', 'الانتساب إلى الضمان الاجتماعي وفتح الحساب البنكي.'];
    if (f === 'pp') return [adresse, fin, apres];
    return [['حجز الاسم', 'يحتفظ به المركز الوطني للسجل التجاري ستة أشهر.'], adresse, ['توقيع القانون الأساسي', `عند الموثق${absent(v) ? '، من طرفكم أو من طرف من توكّلونه' : ''}. يودَع رأس المال النقدي في هذه المرحلة.`], ['نشر الشركة', 'في النشرة الرسمية للإعلانات القانونية.'], fin, apres];
  }
  function pieces(v) {
    if (!cree(v)) return v.situation === 'cours' ? ['الاسم المحجوز لدى المركز الوطني للسجل التجاري', 'شهادة ميلاد المسيّر', 'نسخة من وثيقة هويته'] : ['القانون الأساسي للمؤسسة', 'السجل التجاري الحالي', 'رقم التعريف الجبائي (NIF)', 'شهادة ميلاد المسيّر ووثيقة هويته'];
    const f = forme(v);
    if (f === 'auto') return ['وثيقة هويتكم', 'إثبات الإقامة', 'صورة شمسية'];
    return [...(f === 'pp' ? ['وثيقة هويتكم'] : ['شهادة حجز الاسم', plusieurs(v) || v.gerant !== 'moi' ? 'شهادات ميلاد الشركاء والمسيّر' : 'شهادة ميلادكم', plusieurs(v) || v.gerant !== 'moi' ? 'نسخ مصادق عليها من وثائق هويتهم' : 'نسخ مصادق عليها من وثيقة هويتكم', ...(v.apports === 'biens' ? [] : ['إثبات إيداع رأس المال'])]),
      v.siege === 'local' ? 'عقد إيجار المحل أو سند ملكيته' : 'عقد التوطين', ...(v.residence === 'carte' ? ['بطاقة المقيم الخاصة بكم'] : []), ...(v.reglementee === 'oui' ? ['رخصة نشاطكم أو اعتماده'] : []), ...(absent(v) ? ['الوكالة، إن لم تحضروا للتوقيع', ...(v.profil === 'diaspora' ? [] : ['تصديق الأبوستيل أو المصادقة عليها، وترجمتها عند الحاجة'])] : [])];
  }
  function attention(v) {
    if (!cree(v)) return [];
    const f = forme(v), a = [], restreint = ['import', 'strategique'].includes(v.secteur);
    if (restreint && liensEtranger(v)) a.push([v.secteur === 'import' ? 'الاستيراد لإعادة البيع' : 'قطاع استراتيجي', 'يشترط القانون أن يملك مواطنون مقيمون 51 % على الأقل من الشركة. على الموثق أن يؤكد كيفية تطبيقه على حالتكم.']);
    else if (v.profil === 'etranger' && societe(v)) a.push(['حصتكم في الشركة', 'في أغلب المجالات، يمكن للأجنبي أن يملك الشركة كلها. وحدهما الاستيراد لإعادة البيع والقطاعات الاستراتيجية يشترطان 51 % لمواطنين مقيمين.']);
    if (v.profil === 'etranger' && (v.gerant === 'moi' || f === 'pp')) a.push(['التسيير بجنسية أخرى', 'تُطلب البطاقة المهنية للتاجر الأجنبي من الولاية خلال 60 يومًا بعد التسجيل. ويجب التأكد معها من وضعية إقامتكم.']);
    if (v.residence === 'sans') a.push(['إقامتكم', 'ليست لديكم بطاقة مقيم: استفسروا أولًا لدى الولاية عمّا تسمح به إقامتكم.']);
    if (absent(v)) a.push(['وكالتكم', `${v.profil === 'diaspora' ? 'توقّعونها بأنفسكم في القنصلية الجزائرية، بجواز السفر أو بطاقة الهوية.' : 'تخصصها القنصلية للجزائريين. توقّعونها عند موثق في بلدكم، ثم تصدّقون عليها بالأبوستيل أو بالمصادقة القنصلية.'} يجب أن تذكر كل إجراء. اطلبوا من الموثق في الجزائر المصادقة على النص قبل التوقيع.`]);
    if ((v.profil === 'diaspora' || v.residence === 'non') && societe(v)) a.push(['البنك', 'قد يطلب حضور المسيّر لفتح الحساب، حتى مع وجود وكالة. ورأس المال المرسل من الخارج يجب أن يمر عبر البنك منذ البداية.']);
    if (v.profil === 'etranger') a.push(['الوثائق الأجنبية', 'ترجمة أو مصادقة أو أبوستيل: القاعدة تختلف حسب البلد، وتُؤكد مع الموثق.']);
    if (v.profil === 'diaspora' && f === 'pp') a.push(['ممارسة النشاط باسمكم من الخارج', 'يُؤكد مع المركز الوطني للسجل التجاري، والشركة أبسط في الغالب.']);
    if (v.reglementee === 'oui') a.push(['نشاط مقنن', 'الرخصة مطلوبة للتسجيل. ابدؤوا بها.']);
    if (v.reglementee === 'nsp') a.push(['هل النشاط مقنن؟', 'نتحقق من ذلك معكم قبل إطلاق الملف.']);
    if (['biens', 'deux'].includes(v.apports)) a.push(['تقديم حصص عينية', 'قد يتعيّن على محافظ الحصص تحديد قيمتها.']);
    if (['sarl', 'spa', 'spas'].includes(f)) a.push(['محافظ الحسابات', 'قد يطلب الموثق تعيينه عند التأسيس.']);
    if (f === 'spas') a.push(['علامتكم', 'شركة المساهمة البسيطة (SPAS) مخصصة للمؤسسات الناشئة الحاصلة على العلامة: احتفظوا بقرار منح العلامة في متناولكم.']);
    if (v.label === 'cours') a.push(['علامة «مؤسسة ناشئة»', `يمكنكم البدء بصيغة ${NOMS[f]} وطلب العلامة لاحقًا.`]);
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
    return ['مرحبا DjazairIA،', '', `الطلب: ${DIASPORA ? 'باقة الجالية' : cree(v) ? 'إنشاء مؤسستي' : 'التوطين'}`, ...(cree(v) ? [`الشكل المقترح: ${NOMS[forme(v)]}`] : []), ...(pack(v) && !DIASPORA ? ['العرض: باقة الجالية'] : []), ...l.filter(q => q.id !== 'projet' && dit(q, v)).map(q => `${COURT[q.id]} : ${dit(q, v)}`), `الاسم: ${nom.trim()}`, ...(mot.trim() ? ['', mot.trim()] : [])].join('\n');
  }
  function resume(v, l) {
    const c = cree(v), f = c && forme(v), alertes = attention(v), li = x => x.map(t => `<li>${t}</li>`).join('');
    return `<div class="q-fin${c ? '' : ' q-court'}"><h1 tabindex="-1">${c ? `مشروعكم: ${/^[AP]/.test(NOMS[f]) ? NOMS[f].toLowerCase() : NOMS[f]}` : 'طلب التوطين جاهز'}</h1>
${c ? `<p class="chapo">${v.forme && v.forme !== 'conseil' && v.forme !== suggestion(v) ? `هذا اختياركم. وحسب إجاباتكم، كنا سننظر أيضًا في: ${NOMS[suggestion(v)]}.` : POURQUOI[f]}</p>` : ''}
<div class="deux haut"><div>${c ? `<h2>المراحل</h2><ol class="q-etapes">${etapes(v).map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>` : ''}
${c && pack(v) ? `<div class="q-pack"><h2>باقة الجالية الخاصة بكم</h2><p>نحن أنفسنا من الجالية، وهذا تخصصنا. بوكالتكم، يتابع فريقنا الإنشاء والتوطين في الجزائر العاصمة، وتصلكم المستجدات عن بُعد.</p></div>` : ''}
<h2>وثائق للتحضير</h2><ul class="coches">${li(pieces(v))}</ul><p class="q-note">لا ترسلوا أي وثيقة هنا.${c && f === 'auto' ? '' : ' قد يطلب الموثق وثائق أخرى.'}</p>
${alertes.length ? `<h2>معلومات مفيدة</h2><dl class="q-alertes">${alertes.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>` : ''}</div>
<aside><form novalidate class="q-envoi"><h2>أرسلوا مشروعكم</h2><label for="q-nom">اسمكم</label><input id="q-nom" autocomplete="name" required aria-describedby="q-nom-erreur" value="${esc(nom)}"><p class="erreur" id="q-nom-erreur" hidden>هذه الخانة مطلوبة.</p>${envoi ? `<label for="q-tel">الهاتف أو واتساب</label><input id="q-tel" type="tel" autocomplete="tel" maxlength="30" aria-describedby="q-tel-erreur" value="${esc(tel)}"><label for="q-mail">أو البريد الإلكتروني</label><input id="q-mail" type="email" autocomplete="email" maxlength="160" aria-describedby="q-tel-erreur" value="${esc(mail)}"><p class="erreur" id="q-tel-erreur" hidden>أدخلوا رقمًا أو بريدًا صحيحًا لنتمكن من الرد عليكم.</p><div class="piege" aria-hidden="true"><label for="q-site">لا تملأ هذا الحقل</label><input id="q-site" name="site" tabindex="-1" autocomplete="off"></div>` : ''}<label for="q-mot">هل لديكم سؤال؟ <small>(اختياري)</small></label><textarea id="q-mot" rows="3">${esc(mot)}</textarea>
<div class="actions">${envoi ? '<button type="submit" class="bouton">إرسال مشروعي</button>' : ''}<a class="bouton${envoi ? ' clair' : ''}" data-envoi="wa" target="_blank" rel="noopener">المتابعة عبر واتساب</a>${envoi ? '' : '<a class="bouton clair" data-envoi="mail">المتابعة عبر البريد</a>'}</div><p class="rassure">${envoi ? 'تصلنا إجاباتكم مع طلبكم.' : 'تُفتح الرسالة جاهزة مع إجاباتكم. تراجعونها قبل إرسالها.'} لا دفع في هذه المرحلة.</p><p class="retour-envoi" role="status"></p></form></aside></div>
<details class="q-reponses"><summary>مراجعة إجاباتي أو تعديلها</summary><ul>${l.map(q => `<li><span><small>${COURT[q.id]}</small>${esc(dit(q, v)) || 'بلا إجابة'}</span><button type="button" data-aller="${q.id}">تعديل<span class="cache"> : ${COURT[q.id]}</span></button></li>`).join('')}</ul></details>
<p class="q-note">${c ? 'هذا التوجيه لا يعوّض رأي الموثق. ' : ''}<button type="button" class="lien changer" data-zero>البدء من جديد</button></p></div>`;
  }
  function question(q, v, l) {
    const x = v[q.id], i = l.indexOf(q), aide = typeof q.aide === 'function' ? q.aide(v) : q.aide;
    // La longueur totale dépend des réponses : on montre l'étape, et une barre qui avance toujours
    const part = v.projet ? Math.round(100 * QUESTIONS.indexOf(q) / QUESTIONS.length) : 0;
    const choix = q.choix && `<ul class="choix q-choix">${choixDe(q, v).map(([k, t, d]) => `<li><button type="button" data-${q.multi ? 'multi' : 'rep'}="${k}" aria-pressed="${q.multi ? (x || []).includes(k) : x === k}"><span>${t}${d ? `<small>${d}</small>` : ''}</span></button></li>`).join('')}</ul>`;
    const champ = q.champ ? `<input class="q-champ" aria-label="${q.q}" maxlength="140" placeholder="${q.champ}" value="${esc(x || '')}">` : q.champs ? q.champs.map((t, n) => `<label for="q-c${n}">${t}</label><input class="q-champ" id="q-c${n}" maxlength="60" value="${esc((x || [])[n] || '')}">`).join('') : '';
    return `<div class="q-page">${v.projet === 'creation' ? `<p class="q-ou">${DIASPORA ? 'باقة الجالية، ' + ETAPES[q.e].toLowerCase() : ETAPES[q.e]}</p>` : ''}${part ? `<div class="q-barre" aria-hidden="true"><i style="width:${part}%"></i></div>` : ''}<h1 tabindex="-1">${q.q}</h1>${aide ? `<p class="chapo">${aide}</p>` : ''}${choix || `<form class="q-texte" novalidate>${champ}</form>`}
<div class="actions">${i > 0 || relecture ? '<button type="button" class="bouton clair" data-retour>رجوع</button>' : ''}${q.choix && !q.multi ? '' : `<button type="button" class="bouton" data-suite>متابعة</button>`}</div></div>`;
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
    const m = $('[data-envoi=mail]', zone); if (m) m.href = `mailto:${zone.dataset.email}?subject=${encodeURIComponent(DIASPORA ? 'باقة الجالية' : cree(v) ? 'إنشاء مؤسستي' : 'التوطين')}&body=${t}`;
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
    const { v, l } = etat(), b = $('.q-envoi [type=submit]', zone), dit = $('.retour-envoi', zone); part = true; b.setAttribute('aria-disabled', 'true'); b.textContent = 'جارٍ الإرسال…'; dit.textContent = '';
    const ok = await envoyerDemande(envoi, { formulaire: cree(v) ? 'creation' : 'domiciliation', type: cree(v) ? (DIASPORA ? 'باقة الجالية، ' : '') + NOMS[forme(v)] : ditFormule(v, l), nom: nom.trim(), telephone: tel.trim(), email: mail.trim(), message: message(v, l).split('\n').slice(2).filter(x => !x.startsWith('الاسم: ')).join('\n').trim(), site: $('#q-site', zone).value });
    dit.textContent = ok ? 'وصلنا طلبكم. سنعود إليكم بخصوص الخطوات التالية.' : 'لم يتم الإرسال. رسالتكم جاهزة: اضغطوا على «المتابعة عبر واتساب».';
    part = false; b.removeAttribute('aria-disabled'); b.textContent = 'إرسال مشروعي';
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
