/* Guida 2.0. Original bilingual teaching notes, CC BY-SA 4.0.
   The paired prompts teach the language of statements, never a shortcut to Vero/Falso. */
'use strict';
const contrasts=[
 ['Permission & duty','Permessi e obblighi','signpost',[
  ['può','may / can','deve','must','Può leaves room for choice or possibility. Deve expresses a duty.','Può indica una possibilità. Deve esprime un obbligo.'],
  ['è consentito','it is allowed','non è consentito','it is not allowed','Read non with the following verb. A single word reverses permission.','Leggi non insieme al verbo. Una sola parola trasforma il permesso in divieto.'],
  ['è necessario','it is necessary','è opportuno','it is advisable','The first requires an action. The second recommends it.','La prima espressione indica una necessità. La seconda dà un consiglio.'],
  ['obbligatorio','compulsory','consigliabile','advisable','Ask whether the driver has a choice. A recommendation does not create an obligation.','Chiediti se il conducente può scegliere. Un consiglio non crea un obbligo.'],
  ['consente','allows','vieta','forbids','Find what the sign or rule allows or forbids. Check for non before the verb.','Individua ciò che il segnale o la norma consente o vieta. Cerca non davanti al verbo.']
 ]],
 ['Exceptions & limits','Eccezioni e limiti','sliders-horizontal',[
  ['di norma','normally','sempre','always','Di norma describes the usual case. Sempre extends the claim to every case. Neither word predicts the answer.','Di norma descrive il caso abituale. Sempre comprende tutti i casi. Nessuna delle due espressioni determina da sola la risposta.'],
  ['soltanto','only','anche','also / even','Soltanto narrows a list. Anche adds a case. Ask who or what is included.','Soltanto restringe un elenco. Anche aggiunge un caso. Chiediti chi o che cosa è incluso.'],
  ['solo se','only if','anche se','even if','Solo se makes a condition necessary. Anche se says that the statement holds despite the condition.','Solo se introduce una condizione necessaria. Anche se indica che la frase resta valida nonostante la condizione.'],
  ['non superiore','no greater','non inferiore','no less','Both include the exact boundary. Non superiore a 50 allows 50 or less. Non inferiore a 50 allows 50 or more.','Entrambe includono il limite. Non superiore a 50 significa 50 o meno. Non inferiore a 50 significa 50 o più.'],
  ['almeno','at least','fino a','up to / as far as','With a number, almeno gives a lower bound and fino a gives an upper bound.','Con un numero, almeno indica il limite minimo e fino a il limite massimo.']
 ]],
 ['Directions & location','Direzioni e luoghi','route',[
  ['a destra','to the right','a sinistra','to the left','Read the direction from the driver’s perspective. Follow the arrow toward its tip.','Leggi la direzione dal punto di vista del conducente. Segui la freccia verso la punta.'],
  ['in salita','uphill','in discesa','downhill','Imagine moving forward along the road. Is the road rising or falling?','Immagina di avanzare lungo la strada. La strada sale o scende?'],
  ['in prossimità','near','in corrispondenza','at the location of','The first points to the area nearby. The second points to the place itself.','La prima espressione indica le vicinanze. La seconda indica il punto preciso.'],
  ['nei centri abitati','inside built-up areas','fuori dei centri abitati','outside built-up areas','Mark the boundary first. Nei places you inside it, fuori places you outside.','Individua prima il confine. Nei ti colloca dentro, fuori ti colloca oltre il confine.'],
  ['senso unico di circolazione','one-way traffic','doppio senso di circolazione','two-way traffic','Count the permitted directions of travel, regardless of how many lanes you see.','Conta le direzioni di marcia consentite, indipendentemente dal numero di corsie.']
 ]],
 ['Actions & timing','Azioni e tempi','timer',[
  ['preannuncia','gives advance warning of','indica','indicates / shows','Preannuncia points ahead. Indica is more general. An advance warning alone does not order a turn.','Preannuncia anticipa qualcosa. Indica è più generico. Un preavviso da solo non impone una svolta.'],
  ['prima di','before','dopo','after','Put the two actions in time order before deciding which one comes first.','Metti le due azioni in ordine di tempo per capire quale viene prima.'],
  ['precede','is ahead of','segue','follows','If A precede B, A is in front. If A segue B, A is behind. Read the subject carefully.','Se A precede B, A è davanti. Se A segue B, A è dietro. Cerca il soggetto.'],
  ['sorpassa','overtakes','sorpassato','overtaken','Sorpassa names what the passing driver does. Sorpassato describes the vehicle being passed.','Sorpassa indica ciò che fa chi supera. Sorpassato descrive il veicolo che viene superato.'],
  ['dare la precedenza','give way','diritto di precedenza','right of way','Find who yields and who has priority. The noun precedenza appears in both expressions.','Individua chi deve cedere il passo e chi ha la priorità. La parola precedenza compare in entrambe le espressioni.']
 ]],
 ['Roads & vehicles','Strade e veicoli','car-front',[
  ['fermata','brief stop / stopping place','sosta','parking / prolonged stop','Fermata can also mean a bus stop. In a manoeuvre, distinguish a brief stop from parking.','Fermata può indicare anche quella dell’autobus. Nelle manovre distingui la fermata breve dalla sosta.'],
  ['corsia','lane','carreggiata','carriageway','A carriageway can contain several lanes. Locate the part of the road named in the statement.','Una carreggiata può comprendere più corsie. Individua la parte della strada citata nella frase.'],
  ['passaggio a livello','level crossing','attraversamento pedonale','pedestrian crossing','A level crossing involves a railway. Pedonale refers to people on foot.','Il passaggio a livello riguarda una ferrovia. Pedonale si riferisce a chi si muove a piedi.'],
  ['distanza di sicurezza','safe following distance','spazio di frenatura','braking distance','One is the gap between vehicles. The other is the distance travelled during braking.','La prima è la distanza tra veicoli. Il secondo è lo spazio percorso durante la frenata.'],
  ['aumenta','increases','diminuisce','decreases','Find the quantity that changes. Ask whether it goes up or down.','Trova la grandezza che cambia. Chiediti se cresce o si riduce.']
 ]]
];
const pairInfo=new Map(),pairedIds=[];
function indexPairs(){
 pairInfo.clear();pairedIds.length=0;
 for(const [group,unit] of contrasts.entries())for(const [a,ae,b,be,en,it] of unit[3]){
  let x=lookup.get(a),y=lookup.get(b);
  if(x==null||y==null)throw Error('Missing course term: '+a+' / '+b);
  pairInfo.set(x,{group,other:y,gloss:ae,en,it});
  pairInfo.set(y,{group,other:x,gloss:be,en,it});
  pairedIds.push(x,y)
 }
}
function definition(id){return pairInfo.get(id)?.gloss||words[id].en.split('\n')[0]}
function pairedNote(id){
 const p=pairInfo.get(id);
 if(!p)return '';
 return `<div class="contrast-box"><div class="term-pair">${[id,p.other].map(i=>`<div>${pair(words[i].term,definition(i))}${say(words[i].term)}</div>`).join('')}</div>
 <p>${esc(p.en)}</p><p lang="it">${esc(p.it)}</p></div>`
}
