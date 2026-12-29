/* SPDX-License-Identifier: AGPL-3.0-or-later. Portions © 2026 PhysyApps. Adapted for Guida, 26 Dec 2026. Extracted from public_html/app.js at 5ed9026. Bilingual study material CC BY-SA 4.0. See legal/Licensing.txt. */
'use strict';
let questions=[], vocabulary={}, topicReviews={}, _vocabMapAll;
function reviewEntry(topic) {return topicReviews[topic]}
const EXAM_QUESTION_COUNT = 30;
const EXAM_MAX_WRONG      = 3;
const EXAM_SECONDS        = 20 * 60;

// The topics course books mark as most relevant to safety (the ones that get a
// second statement on the sheet). Keys are the bank's own topic strings.
const SAFETY_TOPICS = new Set([
  'Segnali di precedenza',
  'Distanza di sicurezza',
  'Dispositivi di equipaggiamento: funzione ed uso; cinture di sicurezza e sistemi di ritenuta per bambini; casco protettivo;',
  'Fermata, sosta, arresto e partenza',
  'Norme sulla circol. dei veicoli; pos. dei veicoli sulla carreggiata; cambio di direz. di corsia (svolta); comp. in presenza di funerali, cortei, convogli militari; comp. agli incroci; norme di prec.; obblighi verso veicoli di Polizia e di emergenza; rischi legati a manovra e a guida dei diversi tipi di veicolo e relativo campo visivo del cond.',
  'Ingombro della carreggiata; segnalazione di veicolo fermo; norme sulla circolazione in autostrada e strade extraurbane',
  'Guida in relazione alle qualità e condizioni fisiche e psichiche; alcool, droga e farmaci ; primo soccorso',
  'Comportamenti per prevenire  incidenti stradali; comportamento in caso di incidente stradale; peculiarità della guida di',
]);

// One random element of an array (empty array gives undefined).
function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// Draw the 30 statements for a mock exam, per the mix setting above.
// Variety across mocks (20261009v, maintainer, 2026-10-03): the sheet's
// composition is unchanged, one statement per topic plus five from the
// safety topics, but a statement met in the last EXAM_FRESH_MOCKS mocks is
// not drawn again while its topic has others left, and neither is one whose
// wording matches it word for word (465 statements in the bank share their
// exact wording with another). The smallest topic holds 103 statements and
// twenty mocks take at most 40 from it, so the fallback never fires in
// practice; it is there so a topic can never come up empty.
const EXAM_FRESH_MOCKS = 20;
function examTextKey(st) { return String(st.italian_text || '').toLowerCase().replace(/[^a-zàèéìòù0-9]+/g, ' ').trim(); }
function recentExamKeys() {
  const nums = new Set(), texts = new Set();
  const byNum = new Map();
  for (const q of questions) for (const st of q.statements) byNum.set(String(st.number), st);
  for (const r of loadExamHistory().slice(0, EXAM_FRESH_MOCKS)) {
    for (const it of (r.items || [])) {
      const n = String(it.n ?? it.stmtNumber ?? '');
      if (!n) continue;
      nums.add(n);
      const st = byNum.get(n);
      if (st) texts.add(examTextKey(st));
    }
  }
  return { nums, texts };
}
function buildExamItems() {
  const all = [];
  for (const q of questions) for (const stmt of q.statements) if (stmt.official!==false) all.push({ q, stmt });
  const recent = recentExamKeys();
  const fresh = it => !recent.nums.has(String(it.stmt.number)) && !recent.texts.has(examTextKey(it.stmt));

  let picked;
  if (examMix() === 'random') {
    const pool = all.filter(fresh);
    picked = (pool.length >= EXAM_QUESTION_COUNT ? pool : all).slice();
    shuffleFirst(picked, EXAM_QUESTION_COUNT);
    picked = picked.slice(0, EXAM_QUESTION_COUNT);
  } else {
    const byTopic = new Map();
    for (const it of all) {
      const k = it.q.topic;
      if (!byTopic.has(k)) byTopic.set(k, []);
      byTopic.get(k).push(it);
    }
    const topics = [...byTopic.keys()];
    const used = new Set(), usedText = new Set();   // no statement, or wording, twice on a sheet
    const take = (k) => {
      const open = byTopic.get(k).filter(it => !used.has(it.stmt) && !usedText.has(examTextKey(it.stmt)));
      const pool = open.filter(fresh);
      const it = pickOne(pool.length ? pool : open.length ? open : byTopic.get(k));
      if (it) { used.add(it.stmt); usedText.add(examTextKey(it.stmt)); }
      return it;
    };
    picked = topics.map(take).filter(Boolean);
    // The extra statements: from the safety-relevant topics, each at most once
    // more, then from any topic if the bank ever lacks them.
    const extraPool = topics.filter(k => SAFETY_TOPICS.has(k));
    shuffleFirst(extraPool, extraPool.length);
    let i = 0;
    while (picked.length < EXAM_QUESTION_COUNT) {
      const k = (extraPool[i++] ?? pickOne(topics));
      const it = take(k);
      if (it) picked.push(it);
      if (i > topics.length * 2) break;           // safety valve
    }
    picked = picked.slice(0, EXAM_QUESTION_COUNT);
    shuffleFirst(picked, picked.length);          // topics must not arrive in order
  }
  return picked;
}

// Partial Fisher-Yates: only the first n slots need to be randomized.
function shuffleFirst(arr, n) {
  const m = Math.min(n, arr.length);
  for (let i = 0; i < m; i++) {
    const j = i + Math.floor(Math.random() * (arr.length - i));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildTopicVocabMap() {
  if (_vocabMapAll) return _vocabMapAll;
  const map = new Map();
  for (const entry of (vocabulary.common ?? [])) {
    map.set(entry.term.toLowerCase(), entry);
  }
  const topics = vocabulary.topics ?? {};
  for (const key of Object.keys(topics)) {
    for (const entry of (topics[key].vocabulary ?? [])) {
      const k = entry.term.toLowerCase();
      if (!map.has(k)) map.set(k, entry);   // don't override a common gloss
    }
  }
  _vocabMapAll = map;
  return map;
}

function vocabSearchStem(s) {
  return (s || '').toLowerCase().split(/\s+/)
    .map(w => (w.length >= 5 ? w.replace(/[oaei]$/, '') : w)).join(' ');
}

function ttsPad(text) {
  const s = (text || '').trim().replace(/\s+/g, ' ');
  if (!s) return s;
  return (/[.!?…]$/.test(s) ? s : s + '.') + '   ';
}

function reviewBlockHash(text) {
  let h = 0x811C9DC5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h.toString(36);
}

const _blockCache = new Map();
function reviewBlocks(topic, lang) {
  const key = lang + '\n' + topic;
  if (_blockCache.has(key)) return _blockCache.get(key);
  const md = (reviewEntry(topic) || {})[lang] || '';
  const out = [];
  let para = [], stack = [];
  const push = src => { if (src.trim()) out.push({ src, hash: reviewBlockHash(src), heads: stack.map(s => s.text) }); };
  const flush = () => { if (para.length) { push(para.join(' ')); para = []; } };
  for (const raw of md.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    let m;
    if ((m = line.match(/^(#{1,6}) (.*)$/))) {
      flush();
      const lv = m[1].length;
      while (stack.length && stack[stack.length - 1].level >= lv) stack.pop();
      stack.push({ level: lv, text: m[2].trim() });
      continue;
    }
    if (!line.trim() || /^(?:\s*!\[[^\]]*\]\([^)]+\)\s*)+$/.test(line)) { flush(); continue; }
    if ((m = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)$/))) { flush(); push(m[1].trim()); continue; }
    if (line.startsWith('>')) { flush(); push(line.slice(1).trim()); continue; }
    para.push(line.trim());
  }
  flush();
  _blockCache.set(key, out);
  return out;
}
function reviewItBlocks(topic) {
  return reviewBlocks(topic, 'it').map(b => b.src);
}

const DP_MOVE_OFF = [
  ['Look in the interior mirror and the side mirrors.', 'Guarda nello specchio interno e negli specchi esterni.'],
  ['Signal if you are leaving the edge of the road or a parking space.', 'Metti la freccia se lasci il margine della strada o un parcheggio.'],
  ['Turn your head and look out the side window, toward the side traffic could come from.', 'Gira la testa e guarda dal finestrino laterale, dal lato da cui può arrivare il traffico.'],
  ['Move off only then, smoothly.', 'Solo allora parti, con dolcezza.'],
];
const DP_MOVE_OFF_FAIL = [
  ['Moving off after looking in the mirrors only, without turning your head.', 'Partire dopo aver guardato solo negli specchi, senza girare la testa.'],
  ['Skipping the check because the space ahead is empty. The check is judged, not the result.', 'Saltare il controllo perché davanti non c\u2019è nessuno. Si valuta il controllo, non il risultato.'],
];
const DRIVE_CARDS = [
  // ── Part 1: the examiner's requests and questions before driving ──
  { id: 'p1-cintura', deck: 'p1', sit: true, q: 'La cintura di sicurezza', en: 'The seat belt', sec: 'part1',
    do: [
      ['Fasten the belt before you start the engine.', 'Allaccia la cintura prima di avviare il motore.'],
      ['Set its height, if the car allows it, so that it crosses your shoulder and not your neck.', 'Regolane l\u2019altezza, se l\u2019auto lo consente, in modo che passi sulla spalla e non sul collo.'],
      ['Check that your passengers have fastened theirs.', 'Controlla che i passeggeri abbiano allacciato le loro.'],
    ],
    fail: [] },
  { id: 'p1-sedile', deck: 'p1', sit: true, q: 'Il sedile e gli specchi, prima di partire', en: 'The seat and the mirrors, before you start', sec: 'part1',
    do: [
      ['Set the seat\u2019s distance from the pedals and the wheel.', 'Regola la distanza del sedile dai pedali e dal volante.'],
      ['Set its height and the angle of the backrest, then the head restraint.', 'Regola l\u2019altezza e l\u2019inclinazione dello schienale, poi il poggiatesta.'],
      ['Only then adjust the interior mirror and both side mirrors, since what they show depends on where you sit.', 'Solo allora regola lo specchio interno ed entrambi gli specchi esterni, perché ciò che mostrano dipende da come sei seduto.'],
    ],
    fail: [
      ['Adjusting the mirrors before the seat.', 'Regolare gli specchi prima del sedile.'],
      ['Adjusting a mirror or the seat while the car is moving.', 'Regolare uno specchio o il sedile mentre l\u2019auto è in movimento.'],
    ] },
  { id: 'p1-porte', deck: 'p1', sit: true, q: 'Le porte e il bagagliaio', en: 'The doors and the trunk', sec: 'part1',
    do: [
      ['Look at the dashboard for the open-door warning light.', 'Guarda sul cruscotto la spia delle porte aperte.'],
      ['Check the doors and the trunk, and close any that is open.', 'Controlla le porte e il bagagliaio, e chiudi ciò che è aperto.'],
    ],
    fail: [['Moving off with a door or the trunk open.', 'Partire con una porta o il bagagliaio aperti.']] },
  { id: 'p1-anabb', deck: 'p1', q: 'Accenda gli anabbaglianti.', en: 'Switch on the low beams.', sec: 'part1', img: 'domandeb_images/4580.jpeg',
    know: [
      ['The two words differ by one syllable. Low beams is *a-nab-ba-GLIAN-ti*. High beams is *ab-ba-GLIAN-ti*.', 'Le due parole differiscono per una sillaba: *a-nab-ba-GLIAN-ti* e *ab-ba-GLIAN-ti*.'],
      ['*Abbagliante* means dazzling, which is the high beam. *An-* means not, so *anabbaglianti* are the lights that do not dazzle, the low beams.', '*Abbagliante* è la luce che abbaglia. *An-* significa non: gli *anabbaglianti* sono le luci che non abbagliano.'],
      ['If you are not sure which one you heard, ask before you touch the switch. *Può ripetere, per favore?*', 'Se non sei sicuro di quale hai sentito, chiedi prima di toccare il comando. *Può ripetere, per favore?*'],
    ],
    do: [
      ['Turn the light switch to the low-beam position, marked with this symbol.', 'Porta il comando delle luci sulla posizione degli anabbaglianti, indicata da questo simbolo.'],
      ['A green light on the dashboard shows that they are on.', 'Una spia verde sul cruscotto indica che sono accesi.'],
    ],
    fail: [['Switching on the high beams or the fog lights in their place.', 'Accendere gli abbaglianti o i fendinebbia al loro posto.']] },
  { id: 'p1-abb', deck: 'p1', q: 'Accenda gli abbaglianti.', en: 'Switch on the high beams.', sec: 'part1', img: 'domandeb_images/4579.jpeg',
    know: [
      ['The two words differ by one syllable. Low beams is *a-nab-ba-GLIAN-ti*. High beams is *ab-ba-GLIAN-ti*.', 'Le due parole differiscono per una sillaba: *a-nab-ba-GLIAN-ti* e *ab-ba-GLIAN-ti*.'],
      ['*Abbagliante* means dazzling, which is the high beam. *An-* means not, so *anabbaglianti* are the lights that do not dazzle, the low beams.', '*Abbagliante* è la luce che abbaglia. *An-* significa non: gli *anabbaglianti* sono le luci che non abbagliano.'],
      ['If you are not sure which one you heard, ask before you touch the switch. *Può ripetere, per favore?*', 'Se non sei sicuro di quale hai sentito, chiedi prima di toccare il comando. *Può ripetere, per favore?*'],
    ],
    do: [
      ['With the low beams on, move the stalk to the high-beam position, marked with this symbol.', 'Con gli anabbaglianti accesi, sposta la leva sulla posizione degli abbaglianti, indicata da questo simbolo.'],
      ['A blue light on the dashboard shows that they are on.', 'Una spia blu sul cruscotto indica che sono accesi.'],
      ['Switch them off again when you have shown them.', 'Spegnili di nuovo dopo averli mostrati.'],
    ],
    fail: [['Leaving the high beams on when you drive off.', 'Lasciare gli abbaglianti accesi quando parti.']] },
  { id: 'p1-freccia', deck: 'p1', q: 'Metta la freccia a sinistra.', en: 'Switch on the left turn signal.', sec: 'part1', img: 'domandeb_images/4581.jpeg',
    do: [
      ['Move the stalk for the turn signals to the left position.', 'Sposta la leva degli indicatori di direzione verso la posizione di sinistra.'],
      ['A flashing green light on the dashboard shows that the signal is on.', 'Una spia verde lampeggiante sul cruscotto indica che la freccia è inserita.'],
    ],
    fail: [['Signaling to the right. Sinistra is left, and destra is right.', 'Mettere la freccia a destra.']] },
  { id: 'p1-quattro', deck: 'p1', q: 'Metta le quattro frecce.', en: 'Switch on the hazard lights.', sec: 'part1', img: 'domandeb_images/4582.jpeg',
    do: [
      ['Press the button marked with this symbol, a triangle.', 'Premi il pulsante indicato da questo simbolo, un triangolo.'],
      ['All the turn signals flash together, and a red light shows that they are on.', 'Tutti gli indicatori di direzione lampeggiano insieme, e una spia rossa indica che sono accesi.'],
    ],
    fail: [['Switching on one turn signal only.', 'Mettere una sola freccia.']] },
  { id: 'p1-fendi', deck: 'p1', q: 'Accenda i fendinebbia.', en: 'Switch on the fog lights.', sec: 'part1',
    do: [
      ['Find the fog light control, on the light switch or beside it.', 'Trova il comando dei fendinebbia, sul comando delle luci o accanto.'],
      ['The front fog lights are the fendinebbia. The rear fog light is the retronebbia.', 'Quelli anteriori sono i fendinebbia. Quello posteriore è il retronebbia.'],
      ['Switch them off again when you have shown them.', 'Spegnili di nuovo dopo averli mostrati.'],
    ],
    fail: [['Driving off with the rear fog light on in clear weather.', 'Partire con il retronebbia acceso quando la visibilità è buona.']] },
  { id: 'p1-clacson', deck: 'p1', q: 'Suoni il clacson.', en: 'Sound the horn.', sec: 'part1',
    do: [['Press the horn once, briefly. It is usually at the center of the steering wheel.', 'Premi il clacson una volta, brevemente. Di solito è al centro del volante.']],
    fail: [] },
  { id: 'p1-tergi', deck: 'p1', q: 'Azioni il tergicristallo.', en: 'Operate the windshield wipers.', sec: 'part1',
    do: [
      ['Move the wiper stalk to its first position.', 'Sposta la leva del tergicristallo sulla prima posizione.'],
      ['Switch the wipers off again when you have shown them.', 'Spegni di nuovo il tergicristallo dopo averlo mostrato.'],
    ],
    fail: [] },
  { id: 'p1-cofano', deck: 'p1', q: 'Apra il cofano.', en: 'Open the hood.', sec: 'part1',
    do: [
      ['Pull the release lever inside the car. It is usually under the dashboard on the driver\u2019s side.', 'Tira la leva di sblocco all\u2019interno dell\u2019auto. Di solito è sotto il cruscotto dal lato del conducente.'],
      ['Go to the front, and release the safety catch under the edge of the hood.', 'Vai davanti all\u2019auto, e sgancia la sicura sotto il bordo del cofano.'],
      ['Lift the hood and secure it with its rod.', 'Solleva il cofano e bloccalo con l\u2019asta di sostegno.'],
    ],
    fail: [['Not knowing where the lever is. Ask to be shown it on the test car beforehand.', 'Non sapere dov\u2019è la leva. Chiedi di vederla sull\u2019auto d\u2019esame prima dell\u2019esame.']] },
  { id: 'p1-olio', deck: 'p1', q: 'Come si controlla il livello dell\u2019olio?', en: 'How do you check the oil level?', sec: 'part1',
    a: 'A motore spento, con l\u2019astina. L\u2019olio deve essere tra minimo e massimo.',
    aEn: 'With the engine off, with the dipstick. The oil must be between minimum and maximum.',
    know: [
      ['Pull out the dipstick, wipe it, put it back in and pull it out again to read it.', 'Estrai l\u2019astina, puliscila, reinseriscila ed estraila di nuovo per leggerla.'],
      ['The car must be on level ground.', 'L\u2019auto deve essere in piano.'],
      ['The dipstick is the astina.', 'L\u2019astina ha due segni, il minimo e il massimo.'],
    ],
    fail: [['Checking with the engine running.', 'Controllare con il motore acceso.']] },
  { id: 'p1-raffr', deck: 'p1', q: 'Che cos\u2019è il liquido di raffreddamento, e dov\u2019è?', en: 'What is the coolant, and where is it?', sec: 'part1',
    a: 'Raffredda il motore. È nella vaschetta sotto il cofano.',
    aEn: 'It cools the engine. It is in the tank under the hood.',
    know: [
      ['The tank is called the vaschetta di espansione.', 'La vaschetta si chiama vaschetta di espansione.'],
      ['With the engine cold, the level must be between the minimum and maximum marks.', 'A motore freddo, il livello deve essere tra i segni di minimo e di massimo.'],
      ['Never open the tank with the engine hot.', 'Non aprire mai la vaschetta a motore caldo.'],
    ],
    fail: [] },
  { id: 'p1-liq-freni', deck: 'p1', q: 'Dove si controlla il liquido dei freni?', en: 'Where do you check the brake fluid?', sec: 'part1',
    a: 'Nella vaschetta sotto il cofano, tra minimo e massimo.',
    aEn: 'In the reservoir under the hood, between minimum and maximum.',
    know: [['A low level can switch on the red brake warning light.', 'Un livello scarso può far accendere la spia rossa dei freni.']],
    fail: [] },
  { id: 'p1-lavavetri', deck: 'p1', q: 'Dove si aggiunge il liquido lavavetri?', en: 'Where do you add the washer fluid?', sec: 'part1',
    a: 'Nella vaschetta sotto il cofano.',
    aEn: 'In the reservoir under the hood.',
    know: [['Its cap usually carries a symbol of a windshield with a jet of water.', 'Il tappo ha di solito il simbolo di un parabrezza con uno spruzzo d\u2019acqua.']],
    fail: [] },
  { id: 'p1-gomme', deck: 'p1', q: 'Come controlla gli pneumatici?', en: 'How do you check the tires?', sec: 'part1',
    a: 'Controllo pressione, battistrada e fianchi.',
    aEn: 'I check the pressure, the tread and the sidewalls.',
    know: [
      ['On the sidewalls you look for cuts and bulges.', 'Sui fianchi cerchi tagli e rigonfiamenti.'],
      ['The tread of a car tire must be at least 1.6 mm deep.', 'Il battistrada di uno pneumatico per auto deve avere almeno 1,6 mm di profondità.'],
      ['The pressure is checked with the tires cold.', 'La pressione si controlla a pneumatici freddi.'],
    ],
    fail: [] },
  { id: 'p1-sicura', deck: 'p1', q: 'Come funziona la sicura per bambini?', en: 'How do the child locks work?', sec: 'part1',
    a: 'Con la levetta sulla porta posteriore. Da dentro non si apre.',
    aEn: 'With the small lever on the rear door. It does not open from inside.',
    know: [['The door still opens from the outside.', 'La porta si apre comunque dall\u2019esterno.']],
    fail: [] },
  { id: 'p1-poggiatesta', deck: 'p1', sit: true, q: 'Il poggiatesta', en: 'The head restraint', sec: 'part1',
    do: [
      ['Set its height and, if the car allows it, its angle, to suit your height.', 'Regolane l\u2019altezza e, se l\u2019auto lo consente, l\u2019inclinazione, secondo la tua statura.'],
    ],
    know: [
      ['It serves to prevent whiplash, and only when it is set correctly.', 'Serve a prevenire il colpo di frusta, e solo se è regolato correttamente.'],
    ],
    fail: [] },
  { id: 'p1-gomme-misura', deck: 'p1', q: 'Come verifica che gli pneumatici siano della misura giusta?', en: 'How do you verify that the tires are the right size?', sec: 'part1',
    a: 'Confronto la misura sullo pneumatico con la carta di circolazione.',
    aEn: 'I compare the size on the tire with the registration document.',
    know: [
      ['The size is printed on the sidewall of the tire.', 'La misura è stampata sul fianco dello pneumatico.'],
      ['On the registration document the sizes allowed are listed under ELENCO PNEUMATICI AMMESSI.', 'Sulla carta di circolazione le misure ammesse sono sotto ELENCO PNEUMATICI AMMESSI.'],
      ['Concepts, at the top of this page, shows an example of a registration document with that line marked, and a tire marking taken apart.', 'Concetti, in cima a questa pagina, mostra un esempio di carta di circolazione con quella riga evidenziata, e una marcatura di pneumatico spiegata.'],
    ],
    fail: [] },
  { id: 'p1-gomme-pressione', deck: 'p1', q: 'Dove trova la pressione di gonfiaggio consigliata?', en: 'Where do you find the recommended tire pressure?', sec: 'part1',
    a: 'Nel libretto di uso e manutenzione, o sull\u2019etichetta nella porta del guidatore.',
    aEn: 'In the car\u2019s manual, or on the label in the driver\u2019s door.',
    know: [
      ['The label is on the inside edge of the driver\u2019s door or on the door frame. On some cars it is inside the fuel flap.', 'L\u2019etichetta è sul bordo interno della porta del guidatore o sul montante. Su alcune auto è nello sportello del carburante.'],
      ['The pressure is checked with the tires cold, and the spare wheel\u2019s is checked too.', 'La pressione si controlla a pneumatici freddi, e si controlla anche quella della ruota di scorta.'],
      ['Ask your instructor about the school\u2019s car before the test.', 'Chiedi all\u2019istruttore com\u2019è sull\u2019auto della scuola prima dell\u2019esame.'],
    ],
    fail: [] },
  { id: 'p1-scorta', deck: 'p1', q: 'L\u2019auto ha la ruota di scorta, il ruotino o il kit di riparazione?', en: 'Does the car have a full-size spare wheel, a compact spare or a repair kit?', sec: 'part1',
    know: [
      ['The answer depends on the car. Find out which one the school\u2019s car carries and where it is kept.', 'La risposta dipende dall\u2019auto. Informati su che cosa ha l\u2019auto della scuola e dove si trova.'],
      ['The ruotino is a compact spare wheel. With it you drive at a moderate speed.', 'Il ruotino è una ruota di scorta di dimensioni ridotte. Con il ruotino si viaggia a velocità moderata.'],
      ['The kit is called the kit gonfia e ripara.', 'Il kit si chiama kit gonfia e ripara.'],
    ],
    fail: [] },
  { id: 'p1-volante-comandi', deck: 'p1', q: 'Mi indichi i comandi sul volante.', en: 'Show me the controls on the steering wheel.', sec: 'part1',
    do: [
      ['Point to each control on the wheel and beside it, and name it.', 'Indica ogni comando sul volante e accanto, e nominalo.'],
    ],
    know: [
      ['The names are *clacson* for the horn, *frecce* for the turn signals, *luci* for the lights and *tergicristalli* for the wipers.', 'I nomi sono clacson, frecce, luci e tergicristalli.'],
      ['Which controls are on the wheel depends on the car. Look at the school\u2019s car before the test.', 'Quali comandi sono sul volante dipende dall\u2019auto. Guarda l\u2019auto della scuola prima dell\u2019esame.'],
    ],
    fail: [] },
  { id: 'p1-sterzo', deck: 'p1', q: 'Come controlla lo sterzo?', en: 'How do you check the steering?', sec: 'part1',
    a: 'Giro un po\u2019 il volante. Non deve avere gioco.',
    aEn: 'I turn the wheel a little. It must have no play.',
    fail: [] },
  { id: 'p1-freno-pedale', deck: 'p1', q: 'Come controlla il pedale del freno?', en: 'How do you check the brake pedal?', sec: 'part1',
    a: 'Premo il pedale. Deve essere duro subito.',
    aEn: 'I press the pedal. It must be firm at once.',
    know: [
      ['Free travel, the *corsa a vuoto*, is the distance the pedal moves before the brakes begin to act.', 'La *corsa a vuoto* è il tratto che il pedale percorre prima che i freni comincino ad agire.'],
      ['A good pedal resists almost at once. A pedal that goes a long way down before you feel resistance has too much free travel, and the brakes must be checked.', 'Un pedale in buono stato oppone resistenza quasi subito. Un pedale che scende molto prima di opporre resistenza ha troppa corsa a vuoto, e i freni vanno fatti controllare.'],
      ['Make the check with the car standing still.', 'Fai il controllo a veicolo fermo.'],
    ],
    fail: [] },
  { id: 'p1-freno-mano', deck: 'p1', q: 'Inserisca il freno di stazionamento.', en: 'Apply the parking brake.', sec: 'part1',
    do: [
      ['Find it. It is a lever between the seats, or an electric switch marked with a P.', 'Individualo. È una leva tra i sedili, oppure un comando elettrico contrassegnato da una P.'],
      ['Apply it, and release it again when asked.', 'Inseriscilo, e disinseriscilo di nuovo quando ti viene chiesto.'],
    ],
    know: [
      ['The *freno di stazionamento* is also called the *freno a mano*.', 'Il freno di stazionamento si chiama anche freno a mano.'],
    ],
    fail: [] },
  { id: 'p1-olio-rabbocco', deck: 'p1', q: 'Dove si aggiunge l\u2019olio del motore?', en: 'Where do you add the engine oil?', sec: 'part1',
    a: 'Dal tappo dell\u2019olio, sopra il motore.',
    aEn: 'Through the oil cap, on top of the engine.',
    know: [
      ['The cap carries the oil can symbol.', 'Il tappo porta il simbolo dell\u2019oliatore.'],
      ['The dipstick only measures the level. The oil is not added there.', 'L\u2019astina serve solo a misurare il livello. L\u2019olio non si aggiunge da lì.'],
    ],
    fail: [] },
  { id: 'p1-fari-stato', deck: 'p1', q: 'Come controlla i fari e i catadiottri?', en: 'How do you check the lights and the reflectors?', sec: 'part1',
    a: 'Controllo che siano puliti, integri e funzionanti.',
    aEn: 'I check that they are clean, undamaged and working.',
    know: [
      ['The catadiottri are the reflectors.', 'I catadiottri riflettono la luce dei fari degli altri veicoli.'],
    ],
    fail: [] },
  { id: 'p1-spia-abb', deck: 'p1', q: 'Dov\u2019è la spia degli abbaglianti?', en: 'Where is the indicator light for the high beams?', sec: 'part1', img: 'domandeb_images/4579.jpeg',
    a: 'È la spia blu.',
    aEn: 'It is the blue light.',
    know: [
      ['It is lit while the high beams are on.', 'È accesa mentre gli abbaglianti sono accesi.'],
    ],
    fail: [] },
  { id: 'p1-fari-assetto', deck: 'p1', q: 'Regoli l\u2019altezza dei fari in base al carico.', en: 'Set the height of the headlights for the load.', sec: 'part1',
    do: [
      ['Find the leveling control, a small numbered wheel near the light switch.', 'Trova il comando di regolazione, una rotella numerata vicino al comando delle luci.'],
      ['With passengers in the back or a loaded trunk, turn it to a higher number, which lowers the beams.', 'Con passeggeri dietro o il bagagliaio carico, portala su un numero più alto, che abbassa il fascio luminoso.'],
    ],
    know: [
      ['Badly aimed headlights can reduce what you see or dazzle other road users.', 'Un orientamento errato dei proiettori può ridurre la visibilità o abbagliare gli altri utenti.'],
      ['Some cars level the headlights automatically and have no control. Ask your instructor about the school\u2019s car before the test.', 'Alcune auto regolano i fari automaticamente e non hanno il comando. Chiedi all\u2019istruttore com\u2019è sull\u2019auto della scuola prima dell\u2019esame.'],
    ],
    fail: [] },
  { id: 'p1-retronebbia', deck: 'p1', q: 'Accenda la luce posteriore per nebbia.', en: 'Switch on the rear fog light.', sec: 'part1',
    do: [
      ['Find its control, on the light switch or beside it.', 'Trova il comando, sul comando delle luci o accanto.'],
      ['Switch it off again when you have shown it.', 'Spegnila di nuovo dopo averla mostrata.'],
    ],
    know: [
      ['It is also called the retronebbia.', 'Si chiama anche retronebbia.'],
      ['It is used in fog with visibility under 50 meters, in heavy rain and in heavy snow.', 'Si usa con nebbia e visibilità inferiore a 50 metri, con pioggia intensa e con fitta nevicata.'],
    ],
    fail: [] },
  { id: 'p2-retro-sinistra', deck: '3', q: 'Faccia retromarcia girando a sinistra.', en: 'Reverse around the corner to the left.', sec: 'rev',
    do: [
      ['Look in the interior mirror and the left mirror.', 'Guarda nello specchio interno e nello specchio sinistro.'],
      ['Switch on the left turn signal.', 'Metti la freccia a sinistra.'],
      ['Turn your head and upper body to check the blind spot on the left directly.', 'Gira la testa e il busto per controllare direttamente l\u2019angolo cieco a sinistra.'],
      ['Keep both hands on the wheel.', 'Tieni entrambe le mani sul volante.'],
      ['Reverse slowly around the corner, and keep looking to the right too, since the front of the car swings out.', 'Fai retromarcia lentamente lungo la curva, e continua a guardare anche a destra, perché la parte anteriore dell\u2019auto si allarga.'],
      ['Stop in the correct lane, parallel to the edge, and switch the signal off.', 'Fermati nella corsia corretta, parallelo al margine, e spegni la freccia.'],
    ],
    fail: [
      ['Reversing without first looking directly to the left and behind.', 'Fare retromarcia senza aver prima guardato direttamente a sinistra e dietro.'],
      ['Ending outside the correct lane.', 'Finire fuori dalla corsia corretta.'],
      ['Failing to yield to a vehicle or a pedestrian.', 'Non dare la precedenza a un veicolo o a un pedone.'],
    ] },
  { id: 'p2-park-pendenza', deck: '3', q: 'Parcheggi qui, in pendenza.', en: 'Park here, on the slope.', sec: 'park',
    do: [
      ['Park as on level ground, with the signal and the checks.', 'Parcheggia come in piano, con la freccia e i controlli.'],
      ['Apply the parking brake.', 'Inserisci il freno di stazionamento.'],
      ['Select the lowest gear.', 'Inserisci il rapporto più basso del cambio.'],
      ['Leave the front wheels turned toward the curb.', 'Lascia le ruote sterzate verso il marciapiede.'],
    ],
    fail: [
      ['Leaving the car held by the parking brake alone, in neutral.', 'Lasciare l\u2019auto trattenuta dal solo freno di stazionamento, in folle.'],
      ['Letting the car roll while you park.', 'Lasciare che l\u2019auto si muova da sola mentre parcheggi.'],
    ] },
  { id: 'sit-secondaria', deck: '3', sit: true, q: 'Uscita da una strada secondaria', en: 'Coming out of a side road', sec: 'off',
    do: [
      ['Slow down as you approach, ready to stop.', 'Rallenta avvicinandoti, pronto a fermarti.'],
      ['Obey the yield sign or the STOP sign. With no sign, yield to vehicles from the right.', 'Rispetta il segnale di dare precedenza o lo STOP. Senza segnali, dai la precedenza ai veicoli da destra.'],
      ['Coming out of a driveway or a private area, yield to everyone on the road.', 'Uscendo da un passo carrabile o da un\u2019area privata, dai la precedenza a tutti i veicoli sulla strada.'],
      ['Look both ways, signal, and pull out without making anyone brake.', 'Guarda da entrambi i lati, metti la freccia, e immettiti senza costringere nessuno a frenare.'],
    ],
    fail: [
      ['Pulling out and making another driver brake or swerve.', 'Immetterti costringendo un altro conducente a frenare o a deviare.'],
      ['Rolling past a STOP sign without stopping.', 'Superare uno STOP senza fermarti.'],
    ] },
  { id: 'sit-posizione', deck: '3', sit: true, q: 'Guida su strada rettilinea', en: 'Driving on a straight road', sec: 'part3',
    do: [
      ['Keep to the right of your lane, and in the right lane where there are several.', 'Tieniti a destra nella tua corsia, e nella corsia di destra dove ce ne sono più di una.'],
      ['Keep a safe distance from the vehicle ahead.', 'Mantieni la distanza di sicurezza dal veicolo che precede.'],
      ['Keep to the limit and adapt your speed to the traffic and the road.', 'Rispetta il limite e adegua la velocità al traffico e alla strada.'],
      ['Look in the mirrors regularly, and look far ahead.', 'Guarda regolarmente negli specchi, e guarda lontano.'],
    ],
    fail: [
      ['Driving in the middle of the road or in the left lane for no reason.', 'Guidare al centro della strada o nella corsia di sinistra senza motivo.'],
      ['Following too closely.', 'Seguire troppo da vicino.'],
      ['Driving much slower than the traffic for no reason.', 'Guidare molto più piano del traffico senza motivo.'],
    ] },
  { id: 'sit-stretto', deck: '3', sit: true, q: 'Incrocio con un veicolo in una strada stretta', en: 'Meeting an oncoming vehicle on a narrow road', sec: 'part3',
    do: [
      ['Slow down and move as far to the right as you can.', 'Rallenta e spostati il più possibile a destra.'],
      ['If a parked car, roadworks or another obstacle is on your side, stop and let the oncoming vehicles through.', 'Se un\u2019auto in sosta, un cantiere o un altro ostacolo è dalla tua parte, fermati e lascia passare i veicoli che arrivano di fronte.'],
      ['Stop if there is not room for both.', 'Fermati se non c\u2019è spazio per entrambi.'],
    ],
    fail: [
      ['Forcing an oncoming vehicle to brake or stop when the obstacle is on your side.', 'Costringere un veicolo di fronte a frenare o fermarsi quando l\u2019ostacolo è dalla tua parte.'],
    ] },
  { id: 'sit-curva', deck: '3', sit: true, q: 'Guida in curva', en: 'Driving through a curve', sec: 'part3',
    do: [
      ['Slow down before the curve, not inside it.', 'Rallenta prima della curva, non dentro.'],
      ['Select the gear before you enter.', 'Scegli la marcia prima di entrare.'],
      ['Keep to the right, without cutting the curve or drifting wide.', 'Tieniti a destra, senza tagliare la curva e senza allargarti.'],
      ['Accelerate gently as the road straightens.', 'Accelera dolcemente quando la strada torna dritta.'],
    ],
    fail: [
      ['Crossing the center line in the curve.', 'Oltrepassare la linea di mezzeria in curva.'],
      ['Braking hard inside the curve because you entered too fast.', 'Frenare bruscamente in curva perché sei entrato troppo veloce.'],
      ['Passing where you cannot see far enough ahead.', 'Sorpassare dove non vedi abbastanza lontano.'],
    ] },
  { id: 'sit-incrocio', deck: '3', sit: true, q: 'Incrocio senza segnali', en: 'A junction with no signs', sec: 'part3',
    do: [
      ['Slow down and look left and right.', 'Rallenta e guarda a sinistra e a destra.'],
      ['Yield to vehicles coming from the right.', 'Dai la precedenza ai veicoli che arrivano da destra.'],
      ['Cross only when the way is clear, without stopping in the middle.', 'Attraversa solo quando la via è libera, senza fermarti al centro.'],
    ],
    fail: [
      ['Failing to yield to a vehicle from the right.', 'Non dare la precedenza a un veicolo da destra.'],
      ['Crossing at a speed that would not let you stop.', 'Attraversare a una velocità che non ti permetterebbe di fermarti.'],
    ] },
  { id: 'sit-stop', deck: '3', sit: true, q: 'Segnale di STOP', en: 'A STOP sign', sec: 'part3',
    do: [
      ['Stop completely at the stop line, even when no one is coming.', 'Fermati completamente alla linea di arresto, anche se non arriva nessuno.'],
      ['Yield to vehicles from both the right and the left.', 'Dai la precedenza ai veicoli sia da destra sia da sinistra.'],
      ['Move off with the mirror check and the turn of the head.', 'Riparti con il controllo degli specchi e girando la testa.'],
    ],
    know: [
      ['Italy has no all-way stop. The traffic on the other road does not stop.', 'Chi arriva dall\u2019altra strada non ha lo STOP e non si ferma.'],
      ['Wait until the road is clear in both directions, however long that takes.', 'Aspetta finché la strada è libera in entrambe le direzioni, per tutto il tempo che serve.'],
    ],
    fail: [
      ['Slowing down without coming to a complete stop.', 'Rallentare senza fermarti del tutto.'],
      ['Stopping past the line.', 'Fermarti oltre la linea.'],
    ] },
  { id: 'sit-precedenza', deck: '3', sit: true, q: 'Segnale di dare precedenza', en: 'A yield sign', sec: 'part3',
    do: [
      ['Slow down, ready to stop.', 'Rallenta, pronto a fermarti.'],
      ['Yield to vehicles from both the right and the left.', 'Dai la precedenza ai veicoli sia da destra sia da sinistra.'],
      ['Stop only when yielding requires it.', 'Fermati solo quando la precedenza lo richiede.'],
    ],
    fail: [
      ['Making a vehicle with priority brake.', 'Far frenare un veicolo che ha la precedenza.'],
      ['Stopping for no reason when the way is clear.', 'Fermarti senza motivo quando la via è libera.'],
    ] },
  { id: 'sit-giallo', deck: '3', sit: true, q: 'Il semaforo diventa giallo', en: 'The traffic light turns yellow', sec: 'part3',
    do: [
      ['Stop before the stop line, if you can do so without danger.', 'Fermati prima della linea di arresto, se puoi farlo senza creare pericolo.'],
      ['Go on only when you are too close to stop safely.', 'Prosegui solo se sei troppo vicino per fermarti in sicurezza.'],
    ],
    fail: [
      ['Accelerating to get through.', 'Accelerare per passare.'],
    ] },
  { id: 'sit-sorpasso', deck: '3', sit: true, q: 'Sorpasso di un veicolo più lento', en: 'Passing a slower vehicle', sec: 'part3',
    do: [
      ['Check that passing is allowed there and that the road ahead is clear far enough.', 'Controlla che lì il sorpasso sia consentito e che la strada davanti sia libera abbastanza a lungo.'],
      ['Look in the mirrors and check that no one is passing you.', 'Guarda negli specchi e controlla che nessuno ti stia sorpassando.'],
      ['Signal left, move out, and pass with enough room to the side.', 'Metti la freccia a sinistra, spostati, e sorpassa tenendo una distanza laterale adeguata.'],
      ['Signal right and move back without cutting in.', 'Metti la freccia a destra e rientra senza stringere il veicolo sorpassato.'],
    ],
    fail: [
      ['Passing across a continuous line, near a curve or a hump, or at a junction.', 'Sorpassare oltre una linea continua, vicino a una curva o a un dosso, o a un incrocio.'],
    ] },
  { id: 'sit-ostacolo', deck: '3', sit: true, q: 'Superamento di auto in sosta o di un ostacolo', en: 'Getting past parked cars or an obstacle', sec: 'part3',
    do: [
      ['Look in the mirrors and signal left before you move out.', 'Guarda negli specchi e metti la freccia a sinistra prima di spostarti.'],
      ['If you must enter the other lane, wait for oncoming vehicles to pass first.', 'Se devi invadere l\u2019altra corsia, aspetta prima che passino i veicoli di fronte.'],
      ['Leave room for a door that may open.', 'Lascia spazio per una portiera che può aprirsi.'],
      ['Move back to the right when you are past.', 'Rientra a destra quando hai superato l\u2019ostacolo.'],
    ],
    fail: [
      ['Moving out without looking or signaling.', 'Spostarti senza guardare o senza freccia.'],
      ['Passing very close to a parked car with people in it.', 'Passare molto vicino a un\u2019auto in sosta con persone a bordo.'],
    ] },
  { id: 'sit-ciclista', deck: '3', sit: true, q: 'Sorpasso di un ciclista', en: 'Passing a cyclist', sec: 'part3',
    do: [
      ['Slow down and stay behind until there is room.', 'Rallenta e resta dietro finché non c\u2019è spazio.'],
      ['Pass with a wide gap to the side, at least 1.5 meters where the road allows it.', 'Sorpassa con un\u2019ampia distanza laterale, almeno 1,5 metri dove la strada lo consente.'],
    ],
    fail: [
      ['Passing when you cannot leave enough room to the side.', 'Sorpassare quando non puoi lasciare una distanza laterale sufficiente.'],
    ] },
  { id: 'sit-sorpassato', deck: '3', sit: true, q: 'Un veicolo ti sorpassa', en: 'A vehicle passes you', sec: 'part3',
    do: [
      ['Keep as close as you can to the right edge.', 'Tieniti il più vicino possibile al margine destro.'],
      ['Do not accelerate.', 'Non accelerare.'],
      ['If a vehicle is coming the other way, slow down to make the pass shorter.', 'Se arriva un veicolo dal senso opposto, rallenta per abbreviare il sorpasso.'],
    ],
    fail: [
      ['Accelerating while you are being passed.', 'Accelerare mentre vieni sorpassato.'],
    ] },
  { id: 'sit-pedoni', deck: '3', sit: true, q: 'Attraversamento pedonale', en: 'A pedestrian crossing', sec: 'part3',
    do: [
      ['Approach slowly enough to stop, and look at both sidewalks.', 'Avvicinati a una velocità che ti permetta di fermarti, e guarda entrambi i marciapiedi.'],
      ['Yield to a pedestrian who is on the crossing or close to it.', 'Dai la precedenza al pedone che è sull\u2019attraversamento o lì vicino.'],
      ['Stop also for a pedestrian who looks about to cross. Do not wait until you are sure.', 'Fermati anche per un pedone che sembra sul punto di attraversare. Non aspettare di esserne sicuro.'],
      ['Slow down gradually and stop before the crossing, not on it.', 'Rallenta gradualmente e fermati prima dell\u2019attraversamento, non sopra.'],
    ],
    know: [
      ['When you turn into another road, yield to the pedestrians on the crossing at its entrance.', 'Quando svolti in un\u2019altra strada, dai la precedenza ai pedoni sull\u2019attraversamento al suo ingresso.'],
      ['Where there is no crossing, let a pedestrian who has started to cross reach the other side.', 'Dove non c\u2019è un attraversamento, lascia che il pedone che ha già iniziato ad attraversare raggiunga l\u2019altro lato.'],
    ],
    fail: [
      ['Failing to yield to a pedestrian.', 'Non dare la precedenza a un pedone.'],
      ['Passing a vehicle that has stopped to let pedestrians cross.', 'Sorpassare un veicolo che si è fermato per far attraversare i pedoni.'],
    ] },
  { id: 'sit-pl', deck: '3', sit: true, q: 'Passaggio a livello', en: 'A railroad crossing', sec: 'part3',
    do: [
      ['Slow down as you approach, and look and listen.', 'Rallenta avvicinandoti, guarda e ascolta.'],
      ['Stop when the red lights flash or the barriers start to come down.', 'Fermati quando le luci rosse lampeggiano o le barriere cominciano ad abbassarsi.'],
      ['Start to cross only when you can clear the tracks without stopping.', 'Impegna il passaggio solo se puoi liberare i binari senza fermarti.'],
    ],
    fail: [
      ['Crossing with the red lights flashing.', 'Attraversare con le luci rosse lampeggianti.'],
      ['Stopping on the tracks in a line of traffic.', 'Fermarti sui binari in coda.'],
    ] },
  { id: 'sit-tram', deck: '3', sit: true, q: 'Fermata di autobus o di tram', en: 'A bus or tram stop', sec: 'part3',
    do: [
      ['Slow down, and watch for people crossing in front of or behind the bus.', 'Rallenta, e fai attenzione a chi attraversa davanti o dietro l\u2019autobus.'],
      ['Watch for a bus signaling to pull out.', 'Fai attenzione a un autobus che segnala di ripartire.'],
      ['When a tram is stopped in the middle of the road with no safety island, stop and let the passengers get on and off.', 'Quando un tram è fermo al centro della strada senza salvagente, fermati e lascia salire e scendere i passeggeri.'],
    ],
    fail: [
      ['Passing on the right a tram stopped for passengers where there is no safety island.', 'Sorpassare a destra un tram fermo per i passeggeri dove non c\u2019è il salvagente.'],
    ] },
  { id: 'sit-discesa', deck: '3', sit: true, q: 'Lunga salita o lunga discesa', en: 'A long climb or a long descent', sec: 'part3',
    do: [
      ['Going down, select a low gear and let the engine hold the car.', 'In discesa, inserisci una marcia bassa e lascia che il motore trattenga l\u2019auto.'],
      ['Keep your speed under control without riding the brakes.', 'Tieni la velocità sotto controllo senza frenare in continuazione.'],
      ['Going up, shift down in time so that the engine does not labor.', 'In salita, scala in tempo perché il motore non vada sotto sforzo.'],
    ],
    fail: [
      ['Going down in neutral or with the clutch pressed.', 'Scendere in folle o con la frizione premuta.'],
    ] },
  { id: 'sit-galleria', deck: '3', sit: true, q: 'Galleria', en: 'A tunnel', sec: 'part3',
    do: [
      ['Switch on the low beams before you enter.', 'Accendi gli anabbaglianti prima di entrare.'],
      ['Keep a safe distance and a steady speed.', 'Mantieni la distanza di sicurezza e una velocità costante.'],
      ['Do not stop inside, unless a sign allows it.', 'Non fermarti all\u2019interno, salvo diversa segnalazione.'],
    ],
    fail: [
      ['Entering without lights.', 'Entrare senza luci.'],
    ] },
  { id: 'p1-documenti', deck: 'p1', q: 'Quali documenti deve avere con sé quando guida?', en: 'Which documents must you have with you when you drive?', sec: 'part1',
    a: 'Patente, carta di circolazione e assicurazione.',
    aEn: 'License, registration document and insurance.',
    know: [['At the test itself you carry the foglio rosa in place of the license.', 'All\u2019esame porti il foglio rosa al posto della patente.']],
    fail: [] },
  { id: 'p1-spia-freni', deck: 'p1', q: 'Che cosa indica questa spia?', en: 'What does this warning light mean?', tag: ['brakes', 'freni'], sec: 'part1', img: 'domandeb_images/4591.jpeg', imgQ: true,
    a: 'È la spia dei freni. C\u2019è un guasto ai freni.', aEn: 'It is the brake light. There is a fault in the brakes.',
    know: [
      ['It is red.', 'È rossa.'],
      ['It can mean worn brake pads or a low level of brake fluid.', 'Può indicare l\u2019usura delle pastiglie o un livello scarso del liquido dei freni.'],
      ['On most cars the same light stays on while the parking brake is applied, so check that first.', 'Su quasi tutte le auto la stessa spia resta accesa con il freno di stazionamento inserito, quindi controlla prima quello.'],
      ['Have the brakes checked without delay.', 'Fai controllare i freni senza ritardo.'],
    ],
    fail: [['Saying that you would go on driving as usual.', 'Dire che continueresti a guidare come sempre.']] },
  { id: 'p1-spia-olio', deck: 'p1', q: 'Che cosa indica questa spia?', en: 'What does this warning light mean?', tag: ['oil', 'olio'], sec: 'part1', img: 'domandeb_images/4590.jpeg', imgQ: true,
    a: 'È la spia dell\u2019olio. La pressione è bassa.', aEn: 'It is the oil light. The pressure is low.',
    know: [
      ['It is red.', 'È rossa.'],
      ['Stop where it is safe and switch off the engine at once, to avoid serious damage.', 'Fermati dove puoi farlo in sicurezza e spegni subito il motore, per evitare gravi danni.'],
    ],
    fail: [['Saying that you would drive on to a garage.', 'Dire che proseguiresti fino a un\u2019officina.']] },
  { id: 'p1-spia-temp', deck: 'p1', q: 'Che cosa indica questa spia?', en: 'What does this warning light mean?', tag: ['temperature', 'temperatura'], sec: 'part1', img: 'domandeb_images/4588.jpeg', imgQ: true,
    a: 'È la temperatura del liquido di raffreddamento. Il motore è troppo caldo.', aEn: 'It is the temperature of the coolant. The engine is too hot.',
    know: [
      ['It is red.', 'È rossa.'],
      ['The light measures the temperature of the coolant, the liquid that circulates through the engine and the radiator. It comes on when the coolant is hotter than the limit the maker sets.', 'La spia misura la temperatura del liquido di raffreddamento, che circola nel motore e nel radiatore. Si accende quando il liquido supera la temperatura stabilita dal costruttore.'],
      ['It does not show the level of the coolant, and it does not show the temperature of the oil.', 'Non indica il livello del liquido di raffreddamento, e non indica la temperatura dell\u2019olio.'],
      ['Stop as soon as you safely can and let the engine cool. Do not open the coolant tank while it is hot.', 'Fermati appena puoi farlo in sicurezza e lascia raffreddare il motore. Non aprire la vaschetta finché è caldo.'],
    ],
    fail: [] },
  { id: 'p1-spia-batt', deck: 'p1', q: 'Che cosa indica questa spia?', en: 'What does this warning light mean?', tag: ['battery', 'batteria'], sec: 'part1', img: 'domandeb_images/4589.jpeg', imgQ: true,
    a: 'È la spia della batteria. La batteria non si carica.', aEn: 'It is the battery light. The battery is not charging.',
    know: [
      ['The alternator is the part that charges the battery.', 'È l\u2019alternatore a ricaricare la batteria.'],
      ['It is red.', 'È rossa.'],
      ['The battery will run down, so have the car checked soon.', 'La batteria si scaricherà, quindi fai controllare presto l\u2019auto.'],
    ],
    fail: [] },
  { id: 'p1-spia-cinture', deck: 'p1', q: 'Che cosa indica questa spia?', en: 'What does this warning light mean?', tag: ['seat belts', 'cinture'], sec: 'part1', img: 'domandeb_images/4592.jpeg', imgQ: true,
    a: 'È la spia delle cinture. Qualcuno non ha la cintura.', aEn: 'It is the seat belt light. Someone has no belt on.',
    know: [
      ['It is red, and a sound usually goes with it.', 'È rossa, e di solito è accompagnata da un segnale acustico.'],
    ],
    fail: [] },
  { id: 'p1-freni-aut', deck: 'p1', q: 'Che cosa fa se si accende la spia dei freni in autostrada?', en: 'What do you do if the brake warning light comes on on the autostrada?', sec: 'part1',
    a: 'Mi fermo in corsia di emergenza e chiamo il soccorso stradale.',
    aEn: 'I stop in the emergency lane and call roadside assistance.',
    do: [
      ['Slow down gently and switch on the hazard lights.', 'Rallento con dolcezza e accendo le quattro frecce.'],
      ['Stop in the emergency lane or in a lay-by.', 'Mi fermo sulla corsia di emergenza o in una piazzola di sosta.'],
      ['Put on the reflective vest before getting out.', 'Indosso il giubbotto riflettente prima di scendere.'],
      ['Call roadside assistance. Use the nearest SOS column, or phone the assistance number of your insurance or your auto club.', 'Chiamo il soccorso stradale. Uso la colonnina SOS più vicina, o telefono al numero di assistenza della mia assicurazione o del mio club automobilistico.'],
    ],
    fail: [
      ['Saying that you would drive on to a mechanic.', 'Dire che proseguiresti fino a un meccanico.'],
      ['Saying that you would stop on the carriageway.', 'Dire che ti fermeresti sulla carreggiata.'],
    ] },
  { id: 'p1-guasto', deck: 'p1', q: 'Che cosa fa se l\u2019auto ha un guasto fuori città?', en: 'What do you do if the car breaks down outside town?', sec: 'part1',
    a: 'Mi fermo, accendo le quattro frecce, metto il giubbotto e il triangolo.',
    aEn: 'I stop, switch on the hazard lights, put on the vest and place the triangle.',
    know: [
      ['Stop off the carriageway if you can.', 'Fermati fuori dalla carreggiata se puoi.'],
      ['The triangle goes at least 50 m behind the car, where it can be seen from 100 m.', 'Il triangolo va almeno 50 m dietro l\u2019auto, dove sia visibile da 100 m.'],
    ],
    fail: [['Getting out without the vest.', 'Scendere senza il giubbotto.']] },
  { id: 'p1-chi-chiama', deck: 'p1', q: 'Chi chiama se l\u2019auto ha un guasto?', en: 'Whom do you call if the car breaks down?', sec: 'part1',
    a: 'Il soccorso stradale.',
    aEn: 'Roadside assistance.',
    know: [
      ['On the autostrada you can call from the SOS column, with no phone and no number.', 'In autostrada puoi chiamare dalla colonnina SOS, senza telefono e senza numero.'],
      ['By phone, call the assistance number of your insurance or your auto club. The number of ACI, the Italian auto club, is 803.116.', 'Con il telefono, chiama il numero di assistenza della tua assicurazione o del tuo club automobilistico. Il numero dell\u2019ACI è 803.116.'],
      ['If someone is hurt, the emergency number is 112.', 'Se c\u2019è un ferito, il numero di emergenza è il 112.']],
    fail: [] },
  { id: 'p1-giubbotto', deck: 'p1', q: 'Quando deve indossare il giubbotto riflettente?', en: 'When must you wear the reflective vest?', sec: 'part1',
    a: 'Quando scendo dall\u2019auto fuori città, di notte o con poca visibilità.',
    aEn: 'When I get out of the car outside town, at night or in poor visibility.',
    know: [
      ['The rule concerns a vehicle stopped on the carriageway.', 'La regola riguarda un veicolo fermo sulla carreggiata.'],
      ['Also when you get out in an emergency lane or a lay-by.', 'Anche quando scendi su una corsia di emergenza o in una piazzola di sosta.']],
    fail: [] },
  { id: 'p1-neo-aut', deck: 'p1', q: 'Qual è il limite di velocità in autostrada per un neopatentato?', en: 'What is the speed limit on the autostrada for a new driver?', sec: 'part3',
    a: 'Cento chilometri all\u2019ora.', aEn: '100 km/h.',
    know: [['For other drivers it is 130 km/h.', 'Per gli altri conducenti è 130 km/h.']],
    fail: [['Answering 110 or 130.', 'Rispondere 110 o 130.']] },
  { id: 'p1-neo-princ', deck: 'p1', q: 'Qual è il limite di velocità sulle strade extraurbane principali per un neopatentato?', en: 'What is the speed limit on main extra-urban roads for a new driver?', sec: 'part3',
    a: 'Novanta chilometri all\u2019ora.', aEn: '90 km/h.',
    know: [['For other drivers it is 110 km/h.', 'Per gli altri conducenti è 110 km/h.']],
    fail: [['Answering 100 or 110.', 'Rispondere 100 o 110.']] },
  { id: 'p1-neo-tempo', deck: 'p1', q: 'Per quanto tempo valgono i limiti per i neopatentati?', en: 'How long do the new-driver limits apply?', sec: 'part3',
    a: 'Per i primi tre anni dalla patente.', aEn: 'For the first three years after the license.',
    know: [['Neopatentato is the word for a new driver.', 'I tre anni si contano dal conseguimento della patente.']],
    fail: [] },
  { id: 'p1-neo-alcol', deck: 'p1', q: 'Quanto alcol può bere un neopatentato prima di guidare?', en: 'How much alcohol may a new driver drink before driving?', sec: 'part3',
    a: 'Zero.', aEn: 'Zero.',
    know: [
      ['The zero limit lasts for the first three years.', 'Il limite zero vale per i primi tre anni.'],
      ['For other drivers the limit is 0.5 grams per liter.', 'Per gli altri conducenti il limite è 0,5 grammi per litro.']],
    fail: [] },
  // A question the learner cannot answer (20261107c, maintainer).
  { id: 'p1-non-ricordo', deck: 'p1', sit: true, q: 'Una domanda di teoria a cui non sai rispondere', en: 'A theory question you cannot answer', sec: 'part1',
    a: 'Non lo ricordo con precisione.', aEn: 'I do not remember it exactly.',
    know: [
      ['An examiner may ask a rule from the written test, such as a new driver\u2019s speed limit.', 'Un esaminatore può chiedere una regola dell\u2019esame di teoria, come il limite di velocità di un neopatentato.'],
      ['The Ministry\u2019s instructions to examiners say that Part 1 is not an extension of the written test.', 'Le istruzioni del Ministero agli esaminatori dicono che la prima fase non è un\u2019estensione dell\u2019esame di teoria.'],
      ['By the Ministry\u2019s instructions to examiners, a wrong answer is not by itself a reason to fail the road test. It is fine to say that you do not remember.', 'Secondo le istruzioni del Ministero agli esaminatori, una risposta sbagliata non è da sola un motivo per non superare l\u2019esame di guida. Puoi dire che non ricordi.'],
    ],
    do: [
      ['Say calmly that you do not remember. Do not guess at length.', 'Di\u2019 con calma che non ricordi. Non tirare a indovinare a lungo.'],
      ['Let the question go. Give your whole attention to the next thing you are asked to do.', 'Lascia andare la domanda. Dedica tutta l\u2019attenzione alla prossima cosa che ti viene chiesta.'],
      ['When you are told to move off, make the check as always: the mirrors, then the turn of the head.', 'Quando ti dicono di partire, fai il controllo come sempre: gli specchi, poi la testa girata.'],
    ],
    fail: [['Letting a question you could not answer hurry your next check.', 'Lasciare che una domanda senza risposta ti faccia affrettare il controllo successivo.']] },
  // ── Part 2: the maneuvers ──
  // Moving off is not one of the circular's four maneuvers, but Part 2 begins
  // with the car standing still, so it is the first thing judged there. The
  // card leads the deck, as the first row of its first group, and keeps the id it had in 'dir'.
  { id: 'dir-avanti', deck: 'dir', q: 'Vada avanti.', en: 'Go forward.', sec: 'off',
    know: [
      ['The examination sheet lists moving off first among the items of driving in traffic. It is judged from the first time the car moves, even in an empty parking lot and even when you are going straight ahead.', 'La scheda d\u2019esame mette la partenza da fermo al primo posto tra le voci del comportamento nel traffico. Viene valutata dalla prima volta che l\u2019auto si muove, anche in un parcheggio vuoto e anche quando vai dritto.'],
    ],
    do: DP_MOVE_OFF, fail: DP_MOVE_OFF_FAIL },
  { id: 'p2-retro-linea', deck: 'p2', q: 'Faccia retromarcia in linea retta.', en: 'Reverse in a straight line.', sec: 'rev',
    do: [
      ['Look in the interior mirror and the right mirror.', 'Guarda nello specchio interno e nello specchio destro.'],
      ['Switch on the right turn signal.', 'Metti la freccia a destra.'],
      ['Turn your head and upper body to the right and look back directly. The examiner must see you do it.', 'Gira la testa e il busto a destra e guarda indietro direttamente. L\u2019esaminatore deve vederti farlo.'],
      ['Keep one hand on top of the wheel and, if you can, your right arm behind the passenger seat.', 'Tieni una mano sulla parte alta del volante e, se puoi, il braccio destro dietro il sedile del passeggero.'],
      ['Reverse slowly, parallel to the curb, with small corrections of the wheel.', 'Fai retromarcia lentamente, parallelo al marciapiede, con piccole correzioni del volante.'],
      ['Stop, and switch the signal off.', 'Fermati, e spegni la freccia.'],
    ],
    fail: [
      ['Reversing on the mirrors alone, without turning to look back.', 'Fare retromarcia solo con gli specchi, senza girarti a guardare indietro.'],
      ['Reversing without the signal.', 'Fare retromarcia senza freccia.'],
      ['Reversing fast, or drifting away from the curb.', 'Fare retromarcia velocemente, o allontanarti dal marciapiede.'],
      ['Failing to yield to a vehicle or a pedestrian behind you.', 'Non dare la precedenza a un veicolo o a un pedone dietro di te.'],
    ] },
  { id: 'p2-retro-curva', deck: 'p2', q: 'Faccia retromarcia girando a destra.', en: 'Reverse around the corner to the right.', sec: 'rev',
    do: [
      ['Look in the interior mirror and the right mirror.', 'Guarda nello specchio interno e nello specchio destro.'],
      ['Switch on the right turn signal.', 'Metti la freccia a destra.'],
      ['Turn your head and upper body to check the blind spot on the right directly.', 'Gira la testa e il busto per controllare direttamente l\u2019angolo cieco a destra.'],
      ['Keep both hands on the wheel and rely more on the mirrors than in a straight line.', 'Tieni entrambe le mani sul volante e affidati agli specchi più che in linea retta.'],
      ['Reverse slowly, following the curb around the corner.', 'Fai retromarcia lentamente, seguendo il marciapiede lungo la curva.'],
      ['Stop parallel to the curb, and switch the signal off.', 'Fermati parallelo al marciapiede, e spegni la freccia.'],
    ],
    fail: [
      ['Reversing without first looking directly to the right and behind.', 'Fare retromarcia senza aver prima guardato direttamente a destra e dietro.'],
      ['Swinging wide into the road you are reversing into.', 'Allargarti nella strada in cui entri in retromarcia.'],
      ['Failing to yield to a vehicle or a pedestrian.', 'Non dare la precedenza a un veicolo o a un pedone.'],
    ] },
  { id: 'p2-inversione', deck: 'p2', q: 'Faccia inversione di marcia.', en: 'Turn around.', sec: 'turn',
    know: [
      ['Do it in several moves, forward and in reverse, even where the road is wide enough to turn in one.', 'Falla in più manovre, in avanti e in retromarcia, anche dove la strada è abbastanza larga per girare in una sola.'],
    ],
    do: [
      ['Start at the right edge, in first gear. Look ahead, behind and to both sides, and turn your head to the left.', 'Parti dal margine destro, in prima. Guarda avanti, dietro e ai lati, e gira la testa a sinistra.'],
      ['When nothing is coming, signal left and check the left mirror again.', 'Quando non arriva nessuno, metti la freccia a sinistra e ricontrolla lo specchio sinistro.'],
      ['Move forward at walking pace, steering quickly to the left.', 'Avanza a passo d\u2019uomo, sterzando rapidamente a sinistra.'],
      ['Stop before the left edge. If there is no sidewalk, stop about a meter from the wall or the parked cars.', 'Fermati prima del margine sinistro. Se il marciapiede manca, fermati a circa un metro dal muro o dalle auto parcheggiate.'],
      ['Just before you reach that point, steer quickly to the right.', 'Poco prima di quel punto, sterza rapidamente a destra.'],
      ['Signal right and select reverse.', 'Metti la freccia a destra e inserisci la retromarcia.'],
      ['Keep your left hand on top of the wheel and, if possible, your right arm on the back of the passenger seat.', 'Tieni la mano sinistra sulla parte alta del volante e, se possibile, il braccio destro sullo schienale del sedile del passeggero.'],
      ['Look back through the rear window, then glance ahead, right and left.', 'Guarda indietro dal lunotto, poi dai un\u2019occhiata avanti, a destra e a sinistra.'],
      ['Reverse far enough to leave room for the last move. Steer quickly to the left before the end.', 'Fai retromarcia quanto basta per lasciare spazio all\u2019ultima manovra. Prima della fine sterza rapidamente a sinistra.'],
      ['Select first gear and signal left. Look right and left, and yield to any vehicle that is coming.', 'Inserisci la prima e metti la freccia a sinistra. Guarda a destra e a sinistra, e dai la precedenza a chi arriva.'],
      ['Move promptly into the right lane.', 'Portati prontamente nella corsia di destra.'],
    ],
    fail: [
      ['Turning in a single move.', 'Girare in una sola manovra.'],
      ['Letting the front of the car go over the sidewalk.', 'Far passare la parte anteriore dell\u2019auto sopra il marciapiede.'],
      ['Starting a move without looking, or without its signal.', 'Cominciare una manovra senza guardare, o senza la sua freccia.'],
      ['Making a vehicle that is coming brake or swerve.', 'Costringere un veicolo che arriva a frenare o a deviare.'],
    ] },
  { id: 'p2-park-linea', deck: 'p2', q: 'Parcheggi in linea.', en: 'Park parallel to the curb.', sec: 'park',
    do: [
      ['Check behind and to both sides.', 'Controlla dietro e ai lati.'],
      ['Signal toward the side of the space before you slow down.', 'Metti la freccia verso il lato dello spazio prima di rallentare.'],
      ['Stop beside the car ahead of the space, select reverse, and turn to look back.', 'Fermati accanto all\u2019auto davanti allo spazio, inserisci la retromarcia, e girati a guardare indietro.'],
      ['Reverse slowly into the space, checking your angle as you go.', 'Entra lentamente in retromarcia, controllando l\u2019angolo mentre ti muovi.'],
      ['Finish parallel to the curb and inside the bay, then switch the signal off.', 'Finisci parallelo al marciapiede e dentro lo stallo, poi spegni la freccia.'],
    ],
    fail: [
      ['Hitting another vehicle.', 'Urtare un altro veicolo.'],
      ['Finishing at an angle to the curb, or outside the bay.', 'Finire obliquo rispetto al marciapiede, o fuori dallo stallo.'],
      ['Blocking traffic, or putting someone at risk.', 'Intralciare il traffico, o mettere qualcuno in pericolo.'],
      ['Parking without the signal, or without looking back.', 'Parcheggiare senza freccia, o senza guardare indietro.'],
    ] },
  { id: 'p2-park-pettine', deck: 'p2', q: 'Parcheggi a pettine.', en: 'Park in a bay at a right angle to the curb.', sec: 'park',
    do: [
      ['Check behind and to both sides.', 'Controlla dietro e ai lati.'],
      ['Signal toward the side of the bay before you slow down.', 'Metti la freccia verso il lato dello stallo prima di rallentare.'],
      ['Turn into the bay slowly, forward or in reverse as the examiner asked.', 'Entra lentamente nello stallo, in avanti o in retromarcia come ha chiesto l\u2019esaminatore.'],
      ['Finish straight, between the lines, then switch the signal off.', 'Finisci dritto, tra le linee, poi spegni la freccia.'],
    ],
    fail: [
      ['Hitting the vehicle beside you.', 'Urtare il veicolo accanto.'],
      ['Finishing across a line, or at an angle.', 'Finire sopra una linea, o obliquo.'],
      ['Entering without the signal, or without looking.', 'Entrare senza freccia, o senza guardare.'],
    ] },
  { id: 'p2-park-spina', deck: 'p2', q: 'Parcheggi a spina di pesce.', en: 'Park in a bay at an angle to the curb.', sec: 'park',
    do: [
      ['Check behind and to both sides.', 'Controlla dietro e ai lati.'],
      ['Signal toward the side of the bay before you slow down.', 'Metti la freccia verso il lato dello stallo prima di rallentare.'],
      ['Turn into the bay slowly, following its angle.', 'Entra lentamente nello stallo, seguendone l\u2019inclinazione.'],
      ['Finish between the lines, then switch the signal off.', 'Finisci tra le linee, poi spegni la freccia.'],
    ],
    fail: [
      ['Hitting the vehicle beside you.', 'Urtare il veicolo accanto.'],
      ['Finishing across a line.', 'Finire sopra una linea.'],
      ['Entering without the signal, or without looking.', 'Entrare senza freccia, o senza guardare.'],
    ] },
  { id: 'p2-park-retro', deck: 'p2', q: 'Parcheggi in retromarcia.', en: 'Park in reverse.', sec: 'park',
    do: [
      ['Check behind and to both sides.', 'Controlla dietro e ai lati.'],
      ['Signal toward the side of the space before you slow down.', 'Metti la freccia verso il lato dello spazio prima di rallentare.'],
      ['Stop past the space, select reverse, and turn to look back.', 'Fermati oltre lo spazio, inserisci la retromarcia, e girati a guardare indietro.'],
      ['Reverse slowly into the space, glancing at the mirrors.', 'Entra lentamente in retromarcia, con brevi occhiate agli specchi.'],
      ['Finish inside the bay, then switch the signal off.', 'Finisci dentro lo stallo, poi spegni la freccia.'],
    ],
    fail: [
      ['Reversing on the mirrors alone.', 'Fare retromarcia solo con gli specchi.'],
      ['Hitting another vehicle, or blocking traffic.', 'Urtare un altro veicolo, o intralciare il traffico.'],
    ] },
  { id: 'p2-esca', deck: 'p2', q: 'Esca dal parcheggio.', en: 'Pull out of the parking space.', sec: 'park',
    do: [
      ['Signal toward the road.', 'Metti la freccia verso la strada.'],
      ['Check every mirror.', 'Controlla tutti gli specchi.'],
      ['Turn your head to check both blind spots.', 'Gira la testa per controllare entrambi gli angoli ciechi.'],
      ['Yield to the vehicles on the road, then move off promptly and join the right lane.', 'Dai la precedenza ai veicoli sulla strada, poi parti prontamente e portati nella corsia di destra.'],
      ['Switch the signal off.', 'Spegni la freccia.'],
    ],
    fail: [
      ['Pulling out on the mirrors alone, without turning your head.', 'Uscire solo con gli specchi, senza girare la testa.'],
      ['Pulling out in front of a vehicle that is coming.', 'Uscire davanti a un veicolo che arriva.'],
      ['Pulling out without the signal.', 'Uscire senza freccia.'],
    ] },
  { id: 'p2-precisione', deck: 'p2', q: 'Si fermi all\u2019altezza del cartello.', en: 'Stop level with the sign.', sec: 'stop',
    know: [
      ['This is the *frenata di precisione*. The examiner names a point, and you stop exactly there.', 'È la frenata di precisione. L\u2019esaminatore indica un punto, e ti fermi esattamente lì.'],
    ],
    do: [
      ['Look in the mirrors, and signal right if you are pulling over to the edge.', 'Guarda negli specchi, e metti la freccia a destra se accosti al margine.'],
      ['Slow down early and smoothly.', 'Rallenta per tempo e con dolcezza.'],
      ['Stop with the car level with the point named.', 'Fermati con l\u2019auto all\u2019altezza del punto indicato.'],
    ],
    fail: [
      ['Stopping well short of the point, or past it.', 'Fermarti molto prima del punto, o oltre.'],
      ['Braking hard at the last moment.', 'Frenare bruscamente all\u2019ultimo momento.'],
    ] },
  { id: 'p2-emergenza', deck: 'p2', q: 'Faccia una frenata di emergenza.', en: 'Make an emergency stop.', sec: 'stop',
    know: [
      ['The emergency stop may be asked for, but it is optional.', 'La frenata di emergenza può essere richiesta, ma è facoltativa.'],
      ['Ask your instructor how your examiners want it done, and practice it in the test car.', 'Chiedi all\u2019istruttore come la vogliono i tuoi esaminatori, e provala sull\u2019auto d\u2019esame.'],
    ],
    fail: [] },
  { id: 'p2-salita', deck: 'p2', q: 'Parta in salita.', en: 'Move off uphill.', sec: 'p2',
    do: [
      ['With the parking brake on, select first gear.', 'Con il freno a mano inserito, inserisci la prima.'],
      ['Look in the mirrors, signal, and turn your head.', 'Guarda negli specchi, metti la freccia, e gira la testa.'],
      ['Lift the clutch until the car begins to pull, and add a little gas.', 'Alza la frizione finché l\u2019auto comincia a tirare, e dai un po\u2019 di acceleratore.'],
      ['Release the parking brake and move off without rolling back.', 'Togli il freno a mano e parti senza arretrare.'],
    ],
    know: [
      ['Many newer cars hold the brakes for about 2 seconds after you lift your foot from the brake pedal. Ask how the test car behaves.', 'Molte auto recenti tengono i freni per circa 2 secondi dopo che alzi il piede dal freno. Chiedi come si comporta l\u2019auto d\u2019esame.'],
    ],
    fail: [
      ['Rolling back toward the vehicle behind.', 'Arretrare verso il veicolo che segue.'],
      ['Stalling the engine several times.', 'Far spegnere il motore più volte.'],
      ['Moving off without looking.', 'Partire senza guardare.'],
    ] },
  // ── Directions in traffic ──
  { id: 'dir-riparta', deck: 'dir', q: 'Riparta.', en: 'Move off again.', sec: 'off', do: DP_MOVE_OFF, fail: DP_MOVE_OFF_FAIL },
  { id: 'dir-destra', deck: 'dir', q: 'Giri a destra.', en: 'Turn right.', sec: 'part3',
    do: [
      ['Look in the interior mirror and the right mirror.', 'Guarda nello specchio interno e nello specchio destro.'],
      ['Signal right in good time.', 'Metti la freccia a destra con sufficiente anticipo.'],
      ['Keep close to the right edge and slow down.', 'Tieniti vicino al margine destro e rallenta.'],
      ['Yield to pedestrians and cyclists crossing the road you are entering.', 'Dai la precedenza a pedoni e ciclisti che attraversano la strada in cui entri.'],
      ['Turn into the right lane, then switch the signal off.', 'Entra nella corsia di destra, poi spegni la freccia.'],
    ],
    fail: [
      ['Turning without a signal.', 'Girare senza freccia.'],
      ['Failing to yield to a pedestrian who is crossing.', 'Non dare la precedenza a un pedone che attraversa.'],
      ['Swinging wide into the lane for oncoming traffic.', 'Allargarti nella corsia del senso opposto.'],
    ] },
  { id: 'dir-sinistra', deck: 'dir', q: 'Giri a sinistra.', en: 'Turn left.', sec: 'part3',
    do: [
      ['Look in the interior mirror and the left mirror, and turn your head to the left.', 'Guarda nello specchio interno e nello specchio sinistro, e gira la testa a sinistra.'],
      ['Signal left in good time.', 'Metti la freccia a sinistra con sufficiente anticipo.'],
      ['On a two-way road, move toward the center of the carriageway. On a one-way road, keep to the left edge.', 'Su una strada a doppio senso, avvicinati al centro della carreggiata. Su una strada a senso unico, tieniti sul margine sinistro.'],
      ['Yield to vehicles coming from the right and to oncoming vehicles, unless a sign says otherwise. Yield to pedestrians crossing the road you are entering.', 'Dai la precedenza ai veicoli che arrivano da destra e a quelli che arrivano di fronte, salvo diversa segnalazione. Dai la precedenza ai pedoni che attraversano la strada in cui entri.'],
      ['Turn leaving the center of the junction on your right, without cutting the corner. Then switch the signal off.', 'Gira lasciando il centro dell\u2019incrocio alla tua destra, senza tagliare la curva. Poi spegni la freccia.'],
    ],
    fail: [
      ['Turning across a vehicle that has priority, from the right or from ahead.', 'Girare davanti a un veicolo che ha la precedenza, da destra o di fronte.'],
      ['Turning without a signal, or without looking.', 'Girare senza freccia, o senza guardare.'],
      ['Cutting the corner into the lane for oncoming traffic.', 'Tagliare la curva entrando nella corsia del senso opposto.'],
    ] },
  { id: 'dir-prossima', deck: 'dir', q: 'Alla prossima, a destra.', en: 'At the next street, turn right.', sec: 'part3',
    do: [
      ['The next street is the first one on the right. Find it before you act.', 'La prossima è la prima strada a destra. Individuala prima di agire.'],
      ['Mirrors, then the right signal in good time.', 'Specchi, poi la freccia a destra con sufficiente anticipo.'],
      ['Keep right, slow down, and yield to anyone crossing the road you are entering.', 'Tieni la destra, rallenta, e dai la precedenza a chi attraversa la strada in cui entri.'],
      ['Turn into the right lane, then switch the signal off.', 'Entra nella corsia di destra, poi spegni la freccia.'],
    ],
    fail: [
      ['Signaling or braking late because the direction was not understood. Ask the examiner to repeat it.', 'Mettere la freccia o frenare tardi perché l\u2019indicazione non era chiara. Chiedi all\u2019esaminatore di ripeterla.'],
      ['Failing to yield to a pedestrian who is crossing.', 'Non dare la precedenza a un pedone che attraversa.'],
    ] },
  { id: 'dir-semaforo', deck: 'dir', q: 'Al semaforo giri a sinistra.', en: 'At the traffic light, turn left.', sec: 'part3',
    do: [
      ['Mirrors, a turn of the head to the left, then the left signal.', 'Specchi, la testa girata a sinistra, poi la freccia a sinistra.'],
      ['Take the lane for the left turn early.', 'Prendi per tempo la corsia per la svolta a sinistra.'],
      ['Stop at the line on red and on yellow, when you can stop safely.', 'Fermati alla linea con il rosso e con il giallo, quando puoi fermarti in sicurezza.'],
      ['On green, yield to oncoming vehicles and to pedestrians crossing, then turn.', 'Con il verde, dai la precedenza ai veicoli di fronte e ai pedoni che attraversano, poi gira.'],
    ],
    fail: [
      ['Going through a red light.', 'Passare con il rosso.'],
      ['Turning across an oncoming vehicle that has priority.', 'Girare davanti a un veicolo di fronte che ha la precedenza.'],
      ['Entering the junction when you cannot clear it.', 'Entrare nell\u2019incrocio quando non puoi liberarlo.'],
    ] },
  { id: 'dir-dritto', deck: 'dir', q: 'Prosegua dritto.', en: 'Continue straight ahead.', sec: 'part3',
    do: [
      ['Keep your lane and give no signal.', 'Mantieni la corsia e non mettere la freccia.'],
      ['At each junction, slow down, look, and yield as the signs or the right-hand rule require.', 'A ogni incrocio rallenta, guarda, e dai la precedenza come richiedono i segnali o la regola della destra.'],
    ],
    fail: [
      ['Failing to yield at a junction.', 'Non dare la precedenza a un incrocio.'],
      ['Entering a junction you cannot clear.', 'Entrare in un incrocio che non puoi liberare.'],
    ] },
  { id: 'dir-indicazioni', deck: 'dir', q: 'Segua le indicazioni per Firenze.', en: 'Follow the signs for Florence.', sec: 'part3',
    do: [
      ['Read the direction signs and decide where you will turn before you reach the junction.', 'Leggi i segnali di direzione e decidi dove girare prima di arrivare all\u2019incrocio.'],
      ['Take the correct lane early.', 'Prendi per tempo la corsia giusta.'],
      ['Make every lane change and every turn with its mirrors, signal and look.', 'Fai ogni cambio di corsia e ogni svolta con specchi, freccia e sguardo.'],
    ],
    fail: [
      ['Changing lanes at the last moment and cutting off another vehicle.', 'Cambiare corsia all\u2019ultimo momento tagliando la strada a un altro veicolo.'],
      ['Braking hard or stopping in traffic to read a sign.', 'Frenare bruscamente o fermarti nel traffico per leggere un segnale.'],
    ] },
  { id: 'dir-corsia', deck: 'dir', q: 'Cambi corsia.', en: 'Change lanes.', sec: 'part3',
    do: [
      ['Look in the interior mirror and the mirror on the side you are moving to.', 'Guarda nello specchio interno e nello specchio del lato verso cui ti sposti.'],
      ['Signal.', 'Metti la freccia.'],
      ['Turn your head to check the blind spot.', 'Gira la testa per controllare l\u2019angolo cieco.'],
      ['Yield to vehicles already in that lane, then move over gradually.', 'Dai la precedenza ai veicoli già in quella corsia, poi spostati gradualmente.'],
      ['Switch the signal off.', 'Spegni la freccia.'],
    ],
    fail: [
      ['Moving over without turning your head.', 'Spostarti senza girare la testa.'],
      ['Cutting off a vehicle in the other lane.', 'Tagliare la strada a un veicolo nell\u2019altra corsia.'],
      ['Changing lanes without a signal.', 'Cambiare corsia senza freccia.'],
    ] },
  { id: 'dir-rot1', deck: 'dir', q: 'Alla rotatoria prenda la prima uscita.', en: 'At the roundabout, take the first exit.', sec: 'round',
    do: [
      ['Approach near the right edge, slowly, and signal right as you approach.', 'Avvicinati tenendo il margine destro, piano, e metti la freccia a destra mentre ti avvicini.'],
      ['Yield at the entrance where the sign says so. Where there is no sign, yield to the right.', 'Dai la precedenza all\u2019ingresso dove il segnale lo indica. Dove non c\u2019è segnale, dai la precedenza a destra.'],
      ['Keep to the right lane and keep the signal on until you have left.', 'Tieni la corsia di destra e lascia la freccia inserita finché non sei uscito.'],
    ],
    fail: [
      ['Entering without yielding to a vehicle already inside, where there is a yield sign.', 'Entrare senza dare la precedenza a un veicolo già dentro, dove c\u2019è il segnale di dare precedenza.'],
      ['Leaving without the right signal.', 'Uscire senza la freccia a destra.'],
    ] },
  { id: 'dir-rot2', deck: 'dir', q: 'Alla rotatoria prenda la seconda uscita.', en: 'At the roundabout, take the second exit.', sec: 'round',
    do: [
      ['Approach slowly and be ready to yield. Give no signal as you enter.', 'Avvicinati piano e preparati a dare la precedenza. Non mettere la freccia entrando.'],
      ['In light traffic keep to the right lane.', 'Con poco traffico tieni la corsia di destra.'],
      ['Signal right just after you pass the first exit.', 'Metti la freccia a destra subito dopo aver superato la prima uscita.'],
      ['Leave by the second exit, then switch the signal off.', 'Esci alla seconda uscita, poi spegni la freccia.'],
    ],
    fail: [
      ['Entering without yielding where there is a yield sign.', 'Entrare senza dare la precedenza dove c\u2019è il segnale.'],
      ['Leaving without the right signal.', 'Uscire senza la freccia a destra.'],
      ['Counting the exits wrongly because the number was not understood. Ask the examiner to repeat it.', 'Contare male le uscite perché il numero non era chiaro. Chiedi all\u2019esaminatore di ripeterlo.'],
    ] },
  { id: 'dir-rot3', deck: 'dir', q: 'Alla rotatoria prenda la terza uscita.', en: 'At the roundabout, take the third exit.', sec: 'round',
    do: [
      ['On a roundabout with one lane, you do not need to signal left as you enter.', 'In una rotatoria a una corsia non è necessario segnalare a sinistra entrando.'],
      ['With two or more lanes and an exit on the left, approach in the left lane, signal left as you enter, and stay in the left lane.', 'Con due o più corsie e un\u2019uscita a sinistra, avvicinati nella corsia di sinistra, metti la freccia a sinistra entrando, e resta nella corsia di sinistra.'],
      ['Just after you pass the exit before yours, signal right.', 'Subito dopo aver superato l\u2019uscita prima della tua, metti la freccia a destra.'],
      ['Move to the right lane without cutting anyone off, and leave.', 'Spostati nella corsia di destra senza tagliare la strada a nessuno, ed esci.'],
    ],
    fail: [
      ['Moving to the right lane across a vehicle that is in it.', 'Spostarti nella corsia di destra tagliando la strada a un veicolo che la occupa.'],
      ['Leaving without the right signal.', 'Uscire senza la freccia a destra.'],
      ['Entering without yielding where there is a yield sign.', 'Entrare senza dare la precedenza dove c\u2019è il segnale.'],
    ] },
  { id: 'dir-accosti', deck: 'dir', q: 'Accosti a destra.', en: 'Pull over to the right.', sec: 'part3',
    do: [
      ['Look in the interior mirror and the right mirror.', 'Guarda nello specchio interno e nello specchio destro.'],
      ['Signal right.', 'Metti la freccia a destra.'],
      ['Choose a place where stopping is allowed, and slow down gradually.', 'Scegli un punto dove la fermata è consentita, e rallenta gradualmente.'],
      ['Stop close to the right edge and parallel to it.', 'Fermati vicino al margine destro e parallelo ad esso.'],
    ],
    fail: [
      ['Stopping where it is forbidden, such as on a pedestrian crossing, at a junction or in a bend.', 'Fermarti dove è vietato, per esempio su un attraversamento pedonale, a un incrocio o in curva.'],
      ['Pulling over without a signal.', 'Accostare senza freccia.'],
      ['Braking hard in front of the vehicle behind.', 'Frenare bruscamente davanti al veicolo che segue.'],
    ] },
  { id: 'dir-fermi-qui', deck: 'dir', q: 'Si fermi qui.', en: 'Stop here.', sec: 'part3',
    do: [
      ['Mirrors, then the right signal.', 'Specchi, poi la freccia a destra.'],
      ['Slow down gradually and stop at the right edge, where the examiner pointed.', 'Rallenta gradualmente e fermati al margine destro, dove ha indicato l\u2019esaminatore.'],
      ['If stopping is forbidden at that point, stop at the first place where it is allowed.', 'Se in quel punto la fermata è vietata, fermati nel primo punto dove è consentita.'],
    ],
    fail: [
      ['Stopping without a signal or without looking in the mirrors.', 'Fermarti senza freccia o senza guardare negli specchi.'],
      ['Stopping where it is forbidden.', 'Fermarti dove è vietato.'],
    ] },
  { id: 'dir-entri', deck: 'dir', q: 'Entri in autostrada.', en: 'Enter the autostrada.', sec: 'part3',
    do: [
      ['Use the acceleration lane to bring your speed up to that of the traffic.', 'Usa la corsia di accelerazione per portarti alla velocità del traffico.'],
      ['Signal left, look in the left mirror, and turn your head.', 'Metti la freccia a sinistra, guarda nello specchio sinistro, e gira la testa.'],
      ['Yield to the vehicles already on the carriageway, then move in.', 'Dai la precedenza ai veicoli già sulla carreggiata, poi entra.'],
      ['Keep to the right. As a new driver your limit is 100 km/h.', 'Tieni la destra. Da neopatentato il tuo limite è 100 km/h.'],
    ],
    fail: [
      ['Moving in across a vehicle that is on the carriageway.', 'Entrare tagliando la strada a un veicolo che è sulla carreggiata.'],
      ['Misusing the acceleration lane or the emergency lane.', 'Usare male la corsia di accelerazione o la corsia di emergenza.'],
    ] },
  { id: 'dir-esca', deck: 'dir', q: 'Esca alla prossima uscita.', en: 'Leave at the next exit.', sec: 'part3',
    do: [
      ['Move to the right lane in good time.', 'Portati per tempo nella corsia di destra.'],
      ['Signal right.', 'Metti la freccia a destra.'],
      ['Enter the deceleration lane at its beginning.', 'Entra nella corsia di decelerazione al suo inizio.'],
      ['Slow down in the deceleration lane, not on the carriageway.', 'Rallenta nella corsia di decelerazione, non sulla carreggiata.'],
    ],
    fail: [
      ['Cutting across lanes at the last moment to reach the exit.', 'Attraversare le corsie all\u2019ultimo momento per prendere l\u2019uscita.'],
      ['Reversing or stopping on the carriageway after missing the exit.', 'Fare retromarcia o fermarti sulla carreggiata dopo aver mancato l\u2019uscita.'],
    ] },
  { id: 'dir-spenga', deck: 'dir', q: 'Spenga il motore. Può scendere.', en: 'Turn off the engine. You may get out.', sec: 'part3',
    do: [
      ['Apply the parking brake, select first gear and turn off the engine.', 'Inserisci il freno a mano, inserisci la prima e spegni il motore.'],
      ['Before you open the door, look in the left mirror and turn your head.', 'Prima di aprire la porta, guarda nello specchio sinistro e gira la testa.'],
      ['Open the door only when no vehicle or cyclist is coming.', 'Apri la porta solo quando non arriva nessun veicolo o ciclista.'],
    ],
    fail: [
      ['Opening the door without looking.', 'Aprire la porta senza guardare.'],
      ['Leaving the car without the parking brake applied.', 'Lasciare l\u2019auto senza il freno a mano inserito.'],
    ] },
  // ── Corrections ──
  // Not understanding the examiner (20261107n, maintainer).
  { id: 'corr-non-capisco', deck: 'corr', sit: true, q: 'Non capisci che cosa ha detto l\u2019esaminatore', en: 'You do not understand what the examiner said', sec: 'how',
    a: 'Mi scusi, non ho capito. Più lentamente, per favore.', aEn: 'Excuse me, I did not understand. More slowly, please.',
    know: [
      ['Treat every sentence you did not follow as a possible correction.', 'Tratta ogni frase che non hai capito come una possibile correzione.'],
      ['Acting on a guess is how one mistake becomes two.', 'Agire tirando a indovinare è il modo in cui un errore diventa due.'],
      ['If Italian is not your language, you can say so before the test starts: *Il mio italiano non è perfetto. Se non capisco, chiedo di ripetere.*', 'Se l\u2019italiano non è la tua lingua, puoi dirlo prima che l\u2019esame cominci: *Il mio italiano non è perfetto. Se non capisco, chiedo di ripetere.*'],
    ],
    do: [
      ['Keep the car still.', 'Tieni l\u2019auto ferma.'],
      ['Say that you did not understand, and ask the examiner to repeat more slowly.', 'Di\u2019 che non hai capito, e chiedi all\u2019esaminatore di ripetere più lentamente.'],
      ['Move only when you know what was asked.', 'Muoviti solo quando sai che cosa ti è stato chiesto.'],
    ],
    fail: [['Doing what you think was said.', 'Fare ciò che pensi sia stato detto.']] },
  { id: 'corr-parole', deck: 'corr', sit: true, q: 'Parole che segnalano un errore', en: 'Words that signal a mistake', sec: 'how',
    know: [
      ['*errore*, *sbagliato*: a mistake, wrong.', '*errore*, *sbagliato*: hai sbagliato qualcosa.'],
      ['*no*, *attenzione*: no, watch out.', '*no*, *attenzione*: fermati e ascolta.'],
      ['*fermo*, *si fermi*: stop.', '*fermo*, *si fermi*: ferma l\u2019auto.'],
      ['*non ha ...*: you did not do something.', '*non ha ...*: non hai fatto qualcosa.'],
      ['*deve ...*: you must do something.', '*deve ...*: devi fare qualcosa.'],
      ['*di nuovo*, *ripeta*, *riprovi*: again, repeat, try again.', '*di nuovo*, *ripeta*, *riprovi*: devi rifare la manovra.'],
    ],
    do: [
      ['When you hear one of these words, keep the car still.', 'Quando senti una di queste parole, tieni l\u2019auto ferma.'],
      ['Ask what to change before you try again.', 'Chiedi che cosa cambiare prima di riprovare.'],
    ],
    fail: [] },
  { id: 'corr-capito', deck: 'corr', q: 'Ha capito?', en: 'Did you understand?', sec: 'how',
    a: 'No, mi scusi. Può ripetere, per favore?', aEn: 'No, excuse me. Could you repeat that, please?',
    do: [
      ['If you did not understand, say so before you act.', 'Se non hai capito, dillo prima di agire.'],
      ['Act only when you know what was asked.', 'Agisci solo quando sai che cosa ti è stato chiesto.'],
    ],
    fail: [
      ['Answering yes and then doing the wrong thing.', 'Rispondere di sì e poi fare la cosa sbagliata.'],
    ] },
  { id: 'corr-si-fermi', deck: 'corr', q: 'Si fermi.', en: 'Stop.', sec: 'how',
    do: [
      ['Brake smoothly and stop the car at once.', 'Frena con dolcezza e ferma subito l\u2019auto.'],
      ['Wait for the examiner to speak.', 'Aspetta che l\u2019esaminatore parli.'],
    ],
    fail: [
      ['Driving on because the word was not understood.', 'Proseguire perché la parola non era chiara.'],
    ] },
  { id: 'corr-errore', deck: 'corr', q: 'Ha commesso un errore.', en: 'You made a mistake.', sec: 'how',
    a: 'Che errore ho fatto?', aEn: 'What mistake did I make?',
    know: [
      ['This sentence is a warning, not the end of the test.', 'Questa frase è un avvertimento, non la fine dell\u2019esame.'],
      ['The examiner may say only that you made a mistake, without saying which. The Ministry\u2019s instructions do not oblige the examiner to name it before you repeat.', 'L\u2019esaminatore può dire solo che hai commesso un errore, senza dire quale. Le istruzioni del Ministero non lo obbligano a indicarlo prima che tu ripeta.'],
      ['Asking is not a mistake. Repeating without knowing what to change is the risk.', 'Chiedere non è un errore. Il rischio è ripetere senza sapere che cosa cambiare.'],
    ],
    do: [
      ['Keep the car still. Do not try again yet.', 'Tieni l\u2019auto ferma. Non riprovare ancora.'],
      ['Ask which mistake it was, unless you are certain.', 'Chiedi quale errore era, a meno che tu ne sia certo.'],
      ['If you do not understand the reply, ask again: *Può ripetere, per favore?*', 'Se non capisci la risposta, chiedi di nuovo: *Può ripetere, per favore?*'],
      ['Say what you will change, and wait for the examiner to agree.', 'Di\u2019 che cosa cambierai, e aspetta che l\u2019esaminatore sia d\u2019accordo.'],
      ['Only then repeat, and correct that mistake.', 'Solo allora ripeti, e correggi quell\u2019errore.'],
    ],
    fail: [
      ['Repeating the maneuver without knowing what the mistake was.', 'Ripetere la manovra senza sapere qual era l\u2019errore.'],
    ] },
  { id: 'corr-sinistra', deck: 'corr', q: 'Non ha guardato a sinistra.', en: 'You did not look to the left.', sec: 'part1',
    do: [
      ['Before the car moves, look in the mirrors.', 'Prima che l\u2019auto si muova, guarda negli specchi.'],
      ['Then turn your head to the left and look out the side window.', 'Poi gira la testa a sinistra e guarda dal finestrino laterale.'],
      ['Make the movement large enough for the examiner to see it.', 'Fai un movimento abbastanza ampio perché l\u2019esaminatore lo veda.'],
    ],
    fail: [
      ['Looking in the mirrors only, a second time.', 'Guardare solo negli specchi, una seconda volta.'],
    ] },
  { id: 'corr-testa', deck: 'corr', q: 'Deve girare la testa e guardare.', en: 'You must turn your head and look.', sec: 'part1',
    do: [
      ['Turn your head toward the side the examiner means, and look directly.', 'Gira la testa verso il lato indicato dall\u2019esaminatore, e guarda direttamente.'],
      ['Do it before every start, every lane change and every maneuver.', 'Fallo prima di ogni partenza, di ogni cambio di corsia e di ogni manovra.'],
    ],
    fail: [
      ['Relying on the mirrors alone.', 'Affidarti solo agli specchi.'],
    ] },
  { id: 'corr-freccia', deck: 'corr', q: 'Non ha messo la freccia.', en: 'You did not signal.', sec: 'how',
    do: [
      ['Signal before you move off from the edge, turn, change lanes, pull over or leave a roundabout.', 'Metti la freccia prima di partire dal margine, girare, cambiare corsia, accostare o uscire da una rotatoria.'],
      ['Keep the signal on for the whole maneuver, then switch it off.', 'Tieni la freccia inserita per tutta la manovra, poi spegnila.'],
    ],
    fail: [
      ['Leaving the signal out again in the same maneuver.', 'Dimenticare di nuovo la freccia nella stessa manovra.'],
    ] },
  { id: 'corr-ripeta', deck: 'corr', q: 'Ripeta la manovra.', en: 'Repeat the maneuver.', sec: 'how',
    do: [
      ['Begin again from the start, with every check and every signal.', 'Ricomincia dall\u2019inizio, con ogni controllo e ogni segnalazione.'],
      ['If you do not know what was wrong the first time, ask before you begin.', 'Se non sai che cosa era sbagliato la prima volta, chiedilo prima di cominciare.'],
    ],
    fail: [] },
  { id: 'corr-riprovi', deck: 'corr', q: 'Riprovi.', en: 'Try again.', sec: 'how',
    do: [
      ['Do the same maneuver again from the start, with the mistake corrected.', 'Rifai la stessa manovra dall\u2019inizio, correggendo l\u2019errore.'],
    ],
    fail: [
      ['Doing it the same way as before.', 'Farla nello stesso modo di prima.'],
    ] },
  { id: 'corr-piano', deck: 'corr', q: 'Vada più piano.', en: 'Go more slowly.', sec: 'how',
    do: [
      ['Ease off the accelerator and slow down smoothly.', 'Alza il piede dall\u2019acceleratore e rallenta con dolcezza.'],
      ['Check the speed limit for the road you are on.', 'Controlla il limite di velocità della strada su cui sei.'],
    ],
    fail: [
      ['Continuing at the same speed.', 'Continuare alla stessa velocità.'],
    ] },
  { id: 'corr-precedenza', deck: 'corr', q: 'Non ha dato la precedenza.', en: 'You did not yield.', sec: 'ends',
    do: [
      ['At every junction, slow down and look before you enter.', 'A ogni incrocio rallenta e guarda prima di entrare.'],
      ['Yield as the signs require, and to the right where there is no sign.', 'Dai la precedenza come richiedono i segnali, e a destra dove non c\u2019è segnale.'],
      ['Yield to pedestrians on a crossing.', 'Dai la precedenza ai pedoni sull\u2019attraversamento.'],
    ],
    fail: [] },
  { id: 'corr-non-superato', deck: 'corr', q: 'L\u2019esame non è superato.', en: 'You did not pass the test.', sec: 'how',
    a: 'Può dirmi che errore ho fatto?', aEn: 'Can you tell me what mistake I made?',
    do: [
      ['Ask for the reason. The examiner gives it with the result.', 'Chiedi il motivo. L\u2019esaminatore lo comunica con l\u2019esito.'],
      ['You may try again after one month.', 'Puoi riprovare dopo un mese.'],
    ],
    fail: [] },
];

const DRIVE_TOPICS = [
  { id: 't-seat', part: '1', tag: 'every', sec: 'seat', en: 'Seat, mirrors, belt and doors', it: 'Sedile, specchi, cintura e porte', cards: ['p1-sedile', 'p1-poggiatesta', 'p1-cintura', 'p1-porte', 'p1-sicura', 'p1-cofano'] },
  { id: 't-tires', part: '1', tag: 'random', sec: 'tires', en: 'Tires', it: 'Pneumatici', cards: ['p1-gomme', 'p1-gomme-misura', 'p1-gomme-pressione', 'p1-scorta'] },
  { id: 't-steer', part: '1', tag: 'random', sec: 'steer', en: 'Steering', it: 'Sterzo', cards: ['p1-volante-comandi', 'p1-sterzo'] },
  { id: 't-brakes', part: '1', tag: 'random', sec: 'brakes', en: 'Brakes', it: 'Freni', cards: ['p1-freno-pedale', 'p1-freno-mano', 'p1-spia-freni', 'p1-freni-aut'] },
  { id: 't-fluids', part: '1', tag: 'random', sec: 'fluids', en: 'Fluid levels', it: 'Livelli', cards: ['p1-olio', 'p1-olio-rabbocco', 'p1-raffr', 'p1-liq-freni', 'p1-lavavetri'] },
  { id: 't-lights', part: '1', tag: 'random', sec: 'lights', en: 'Lights', it: 'Luci', cards: ['p1-anabb', 'p1-abb', 'p1-spia-abb', 'p1-freccia', 'p1-quattro', 'p1-fendi', 'p1-retronebbia', 'p1-fari-stato', 'p1-fari-assetto'] },
  { id: 't-horn', part: '1', tag: 'random', sec: 'horn', en: 'Horn and wipers', it: 'Clacson e tergicristallo', cards: ['p1-clacson', 'p1-tergi'] },
  { id: 't-rev', part: '2', sec: 'rev', en: 'Reversing', it: 'Retromarcia', cards: ['p2-retro-linea', 'p2-retro-curva', 'p2-retro-sinistra'] },
  { id: 't-turn', part: '2', sec: 'turn', en: 'Turning around', it: 'Inversione di marcia', cards: ['p2-inversione'] },
  { id: 't-park', part: '2', sec: 'park', en: 'Parking', it: 'Parcheggio', cards: ['p2-park-linea', 'p2-park-pettine', 'p2-park-spina', 'p2-park-retro', 'p2-park-pendenza', 'p2-esca'] },
  { id: 't-stop', part: '2', sec: 'stop', en: 'Stops and the hill start', it: 'Frenate e partenza in salita', cards: ['p2-precisione', 'p2-emergenza', 'p2-salita'] },
  { id: 't-off', part: '3', sec: 'off', en: 'Moving off', it: 'Partenza da fermo', cards: ['dir-avanti', 'dir-riparta', 'sit-secondaria'] },
  { id: 't-straight', part: '3', sec: 'straight', en: 'Straight roads and oncoming traffic', it: 'Rettilinei e veicoli dal senso opposto', cards: ['dir-dritto', 'sit-posizione', 'sit-stretto'] },
  { id: 't-curve', part: '3', sec: 'curve', en: 'Curves', it: 'Curve', cards: ['sit-curva'] },
  { id: 't-junction', part: '3', sec: 'junction', en: 'Junctions', it: 'Incroci', cards: ['sit-incrocio', 'sit-stop', 'sit-precedenza', 'sit-giallo'] },
  { id: 't-turns', part: '3', sec: 'turns', en: 'Turns and lane changes', it: 'Svolte e cambi di corsia', cards: ['dir-destra', 'dir-sinistra', 'dir-prossima', 'dir-semaforo', 'dir-indicazioni', 'dir-corsia'] },
  { id: 't-aut', part: '3', sec: 'aut', en: 'The autostrada', it: 'Autostrada', cards: ['dir-entri', 'dir-esca'] },
  { id: 't-pass', part: '3', sec: 'pass', en: 'Passing and being passed', it: 'Sorpasso', cards: ['sit-sorpasso', 'sit-ostacolo', 'sit-ciclista', 'sit-sorpassato'] },
  { id: 't-round', part: '3', sec: 'round', en: 'Roundabouts', it: 'Rotatorie', cards: ['dir-rot1', 'dir-rot2', 'dir-rot3'] },
  { id: 't-special', part: '3', sec: 'special', en: 'Crossings, stops, hills and tunnels', it: 'Attraversamenti, fermate, pendenze e gallerie', cards: ['sit-pedoni', 'sit-pl', 'sit-tram', 'sit-discesa', 'sit-galleria'] },
  { id: 't-out', part: '3', sec: 'out', en: 'Stopping and getting out', it: 'Fermarsi e scendere', cards: ['dir-accosti', 'dir-fermi-qui', 'dir-spenga'] },
  { id: 't-corr-stop', part: 'x', sec: 'stopped', enOnly: 'If you do not understand, or the examiner stops you', en: 'When the examiner stops you', it: 'Quando l\u2019esaminatore ti ferma', cards: ['corr-non-capisco', 'corr-parole', 'corr-capito', 'corr-si-fermi', 'corr-errore', 'corr-ripeta', 'corr-riprovi', 'corr-non-superato'] },
  { id: 't-corr-what', part: 'x', sec: 'judges', en: 'What the examiner corrects', it: 'Che cosa corregge l\u2019esaminatore', cards: ['corr-sinistra', 'corr-testa', 'corr-freccia', 'corr-piano', 'corr-precedenza'] },
  // Questions outside the Ministry's sheet (20261107d): last, and not counted.
  { id: 't-warn', part: 'q', tag: 'aloud', sec: 'warn', en: 'Warning lights', it: 'Spie', cards: ['p1-spia-olio', 'p1-spia-temp', 'p1-spia-batt', 'p1-spia-cinture'] },
  { id: 't-break', part: 'q', tag: 'aloud', sec: 'brk', en: 'Breakdowns and documents', it: 'Guasti e documenti', cards: ['p1-guasto', 'p1-chi-chiama', 'p1-giubbotto', 'p1-documenti'] },
  { id: 't-neo', part: 'q', tag: 'aloud', sec: 'neo', en: 'New-driver rules', it: 'Regole per i neopatentati', cards: ['p1-neo-aut', 'p1-neo-princ', 'p1-neo-tempo', 'p1-neo-alcol', 'p1-non-ricordo'] },
];

