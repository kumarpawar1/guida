/* Guida 3 · curated visual vocabulary. SPDX-License-Identifier: AGPL-3.0-or-later
   Each row in plan is one existing topic, in stable lesson order. Section
   captions and diagrams are independent of scoring and the timed exam. */
'use strict';
const atlasData=(()=>{
 const lex={};
 for(const l of `
power potenza|power
triangle triangolo mobile|warning triangle
brakeLever freno di stazionamento|parking brake
horse cavallo|horse
handGrip manopola|handlebar grip
num:cm³ cilindrata|engine displacement
num:20m venti metri|twenty metres
doc:RCA responsabilità civile auto|motor liability insurance
doc:+ recupero punti|points recovery
card:20 venti punti|twenty points
car automobile|car
truck autocarro|truck
cycle velocipede|bicycle
moto motociclo|motorcycle
ped pedone|pedestrian
cargo carico|cargo
bus autobus|bus
tram tram|tram
quad quadriciclo|quad bike
tractor macchina agricola|farm vehicle
scooter monopattino elettrico|electric scooter
trailer rimorchio|trailer
tow complesso di veicoli|car and trailer
towbar gancio di traino|tow hitch
load carico fissato|secured load
dog animale domestico|pet
head casco integrale|full-face helmet
vest giubbotto riflettente|reflective vest
jacket giacca protettiva|protective jacket
gloves guanti|gloves
boots stivali|boots
belt cintura di sicurezza|seat belt
child seggiolino|child seat
adult adulto e bambino|adult and child
pads protezione dagli urti|impact protection
crash collisione|collision
done protezione|protection
clock tempo|time
watch tempo di reazione|reaction time
speed velocità|speed
look campo visivo|field of view
mirror specchio retrovisore|rear-view mirror
lane corsie parallele|parallel lanes
curve curva|bend
bend spinta verso l’esterno|outward motion
rail binari|rails
junction incrocio|junction
queue colonna di veicoli|line of vehicles
gap distanza tra veicoli|gap between vehicles
signpost direzione|direction
oncoming senso opposto|opposite direction
left svolta a sinistra|left turn
passRight passaggio a destra|passing on the right
uturn inversione di marcia|U-turn
reverse retromarcia|reversing
door apertura della portiera|opening the door
key chiave di accensione|ignition key
amber luce gialla|amber light
red luce rossa|red light
go luce verde|green light
crossing attraversamento pedonale|pedestrian crossing
horn clacson|horn
whistle fischietto|whistle
officer agente del traffico|traffic officer
stopsignal paletta|stop paddle
beam fascio luminoso|beam of light
reflect catadiottro|reflector
bulb lampadina|light bulb
plate targa|number plate
night notte|night
fog nebbia|fog
rain pioggia|rain
snow neve|snow
wind vento laterale|crosswind
water aquaplaning|aquaplaning
slope discesa|downhill slope
tunnel galleria|tunnel
steering volante|steering wheel
tyre pneumatico|tyre
shock molla|suspension spring
wrench manutenzione|maintenance
brake freno a disco|disc brake
pedal pedale del freno|brake pedal
drift sbandamento|skid
spring sospensione|suspension
air pressione|pressure
fuel carburante|fuel
exhaust gas di scarico|exhaust gases
wipe tergicristallo|windscreen wiper
waste rifiuti|waste
leaf ambiente|environment
cone cono|traffic cone
fire incendio|fire
medical primo soccorso|first aid
call chiamata al 112|call to 112
phone cellulare|mobile phone
position posizione sdraiata|lying down
stophand azione da evitare|action to avoid
bandage medicazione|dressing
sleep sonnolenza|drowsiness
alcohol alcol|alcohol
pill farmaco|medicine
meal pasto|meal
cert certificato|certificate
warn sanzione|penalty
law codice della strada|highway code
record documento|document
money costo|cost
court tribunale|court
calendar scadenza|expiry date
camera rilevamento automatico|camera enforcement
mass massa|mass
track distanza|distance
mirrorCheck controllo dello specchio|mirror check
4299 inizio del centro abitato|start of built-up area
4290 strada extraurbana|extra-urban road
4267 autostrada|motorway
4298 numero dell’autostrada|motorway number
4268 itinerario europeo|European route
4269 strada statale|state road
4275 progressiva chilometrica|kilometre marker
4291 fine del centro abitato|end of built-up area
4281 preavviso di intersezione|junction ahead
4286 preselezione|lane selection
4274 senso unico parallelo|side-facing one-way sign
4273 senso unico frontale|forward-facing one-way sign
4316 divieto per corsia|lane restriction
4317 corsie in autostrada|motorway lanes
4296 inizio strada extraurbana principale|main extra-urban road
4309 riservata ai veicoli a motore|motor vehicles only
4310 galleria autostradale|motorway tunnel
4303 attraversamento pedonale|pedestrian crossing here
4312 attraversamento ciclabile|cycle crossing here
4297 limiti in Italia|limits in Italy
4327 confine di Stato UE|EU border
4294 passo aperto|pass open
4295 passo chiuso|pass closed
4308 velocità consigliata|advisory speed
4321 percorso consigliato|recommended route
4278 distributore|petrol station
4326 officina|repair shop
4277 telefono|telephone
4279 preavviso di deviazione|detour ahead
4151 diritto|straight ahead
4152 a sinistra|left
4154 a destra|right
4166 passaggio a sinistra|keep left of obstacle
4167 passaggio a destra|keep right of obstacle
4170 rotatoria|roundabout
4172 limite minimo|minimum speed
4174 fine del limite minimo|end of minimum speed
4178 pista ciclabile|cycle track
4176 percorso pedonale|footpath
4184 percorso per cavalieri|bridle path
4175 catene o pneumatici invernali|chains or winter tyres
4186 dogana|customs
4187 alt polizia|police checkpoint
4057 curva a destra|right bend
4059 curva a sinistra|left bend
4061 doppia curva|double bend
4053 dosso|crest
4055 cunetta|dip
4051 strada deformata|uneven road
4065 con barriere|with barriers
4067 senza barriere|without barriers
4071 pannelli distanziometrici|countdown markers
4074 pedoni più avanti|pedestrians ahead
4087 bambini|children
4085 strada sdrucciolevole|slippery road
4093 materiale instabile|loose gravel
4098 vento laterale|crosswind
4102 altri pericoli|other dangers
4111 limite massimo|maximum speed
4107 divieto di sorpasso|no overtaking
4114 divieto per autocarri|truck overtaking ban
4113 divieto di segnalazioni acustiche|no horn
4116 vietato ai pedoni|no pedestrians
4117 vietato ai velocipedi|no bicycles
4121 vietato agli autobus|no buses
4129 larghezza|width
4130 altezza|height
4131 lunghezza|length
4105 divieto di transito|closed to traffic
4106 senso vietato|no entry
4138 divieto di sosta|no parking
4141 divieto di fermata|no stopping
4143 parcheggio|parking
4145 passo carrabile|driveway
4146 sosta riservata|reserved parking
4139 zona rimozione|tow-away zone
4140 eccetto autobus|except buses
4134 via libera|end of restrictions
4135 fine del limite di velocità|end of speed limit
4136 fine del divieto di sorpasso|end of overtaking ban
4192 fermarsi e dare precedenza|stop and give way
4190 dare precedenza|give way
4206 diritto di precedenza|priority road
4199 fine del diritto di precedenza|end of priority road
4195 intersezione con precedenza a destra|priority from the right
4201 intersezione con diritto di precedenza|junction with priority
4196 dare precedenza nei sensi unici alternati|yield to oncoming traffic
4208 diritto di precedenza nei sensi unici alternati|priority over oncoming traffic
4332 lavori|roadworks
4347 semaforo temporaneo|temporary lights
4338 corsia chiusa|lane closed
4336 cantiere mobile|moving works
4333 barriera|barrier
4334 cono|cone
4340 strada a senso unico|one-way road
4341 strada a doppio senso|two-way road
4342 delineatore di galleria|tunnel marker
4344 curva stretta|sharp bend
4345 intersezione a T|T-junction
4210 striscia discontinua|broken line
4234 striscia continua|solid line
4212 doppia striscia continua|double solid line
4238 corsia di emergenza|emergency lane
4236 striscia di margine|edge line
4229 striscia di arresto|stop line
4228 strisce pedonali|zebra crossing
4214 frecce direzionali|lane arrows
4220 isola di traffico|traffic island
4221 strisce di guida|guide lines
4235 velocità consigliata|advisory speed
4237 passaggio a livello|level crossing
4218 bordo giallo e nero|yellow and black kerb
4219 fermata dell’autobus|bus stop
4349 distanza|distance to hazard
4350 estesa|length of hazard
4351 fascia oraria|time window
4352 festivi|holidays
4353 feriali|working days
4354 categoria interessata|vehicle class affected
4373 eccetto|except
4355 inizio|start
4356 continuazione|continuation
4357 fine|end
4369 corsia interessata|affected lane
4372 andamento della strada principale|priority road layout
4359 incidente|accident
4363 coda|traffic queue
4361 sgombraneve|snowplough
4368 rimozione forzata|tow-away
4370 tornante|hairpin
4579 abbaglianti|high beams
4580 anabbaglianti|low beams
4581 indicatori di direzione|turn indicators
4582 segnalazione luminosa di pericolo|hazard lights
4588 temperatura del refrigerante|coolant temperature
4589 batteria|battery
4590 pressione dell’olio|oil pressure
4591 spia dei freni|brake warning
4592 spia della cintura|seat belt warning
4240 semaforo|traffic light
4242 semaforo di corsia|lane lights
4249 corsia reversibile|reversible lane
4250 semaforo pedonale|pedestrian signal
4255 semaforo per ciclisti|cycle signal
4253 trasporto pubblico|public transport
4257 onda verde|green wave
4245 luci rosse lampeggianti|flashing red lights
4259 agente di fronte|officer facing you
4260 agente di fianco|officer side-on
4261 braccio alzato|arm raised
4001 una carreggiata|one carriageway
4003 tre carreggiate|three carriageways
4029 autocarro|goods vehicle
4029_18610 rimorchio|trailer
4029_18613 merce pericolosa|dangerous goods
4029_18614 carico sporgente|projecting load
`.trim().split('\n')){
  const at=l.indexOf(' ');lex[l.slice(0,at)]=l.slice(at+1).split('|')
 }
 const pieces={
  road:'Carreggiata|Carriageway;Corsia|Lane;Banchina|Shoulder;Spartitraffico|Central reservation;Marciapiede|Pavement',
  mark:'Discontinua|Broken;Temporanea|Temporary;Continua|Solid',
  bays:'Bianco|White;Blu|Blue;Giallo|Yellow',
  gap:'Chi segue|Following car;Distanza|Gap;Chi precede|Lead car',
  space:'Spazio libero|Clear gap;Troppo vicino|Too close',
  queue:'Incrocio libero|Keep it clear;Incrocio bloccato|Blocked junction',
  cut:'Rientro con spazio|Clear return;Rientro anticipato|Cutting in',
  blind:'Dietro|Behind;Angolo cieco|Blind spot;Motociclo|Motorcycle',
  junction:'Avvicinamento|Approach;Da destra|From the right;Via libera|Path clear',
  pass:'Controllo|Check;A sinistra|Move left;Sorpasso|Pass;Rientro|Return',
  park:'Affiancarsi|Line up;Arretrare|Reverse;Allinearsi|Straighten',
  lane:'Specchi|Mirrors;Cambio di corsia|Change lanes;Nuova corsia|New lane',
  distance:'Reazione|Reaction;Frenata|Braking;Arresto|Total stop',
  load:'Motrice|Towing car;Gancio|Hitch;Rimorchio|Trailer;Carico|Load',
  vehicle:'Ruota|Wheel;Motore|Engine;Scarico|Exhaust;Volante|Steering wheel',
  tyre:'Battistrada|Tread;Fianco|Sidewall;Cerchio|Rim;Impronta|Contact patch',
  seat:'Tratto diagonale|Shoulder strap;Tratto addominale|Lap belt;Poggiatesta|Headrest;Airbag|Airbag',
  belt:'Sulla spalla|Over the shoulder;Sotto il braccio|Under the arm',
  helmet:'Calotta|Shell;Visiera|Visor;Cinturino|Chin strap',
  headlights:'Anabbaglianti|Low beams;Abbaglianti|High beams;Luci posteriori|Rear lights',
  stops:'Arresto|Traffic stop;Fermata|Brief halt;Sosta|Parking',
  track:'Veicolo fermo|Stopped vehicle;Barriera|Barrier;Binari|Rails',
  exit:'Corsia di destra|Right lane;Corsia di sinistra|Left lane;Uscita|Exit'
 };
 const spots={road:[[91,150],[291,214],[490,251],[504,116],[130,273]],mark:[[100,240],[300,240],[500,240]],bays:[[107,220],[301,220],[495,220]],
 gap:[[104,139],[242,194],[396,132]],space:[[535,72],[535,228]],cut:[[535,72],[535,228]],queue:[[297,71],[300,224]],
 load:[[416,111],[258,207],[117,155],[145,69]],vehicle:[[185,190],[427,147],[91,173],[309,109]],tyre:[[137,116],[509,89],[420,131],[438,248]],
 seat:[[188,143],[219,233],[165,51],[375,103]],belt:[[81,219],[381,219]],helmet:[[191,108],[350,101],[282,263]],headlights:[[291,200],[333,93],[49,205]],
 stops:[[99,239],[299,239],[499,239]],track:[[129,149],[283,74],[405,153]],exit:[[112,132],[334,62],[397,226]]};
 const ticks={blind:[0,.48,.96],junction:[0,.45,1],pass:[0,.26,.52,1],park:[0,.51,1],lane:[0,.43,1],distance:[0,.52,1]};
 const plan=[];
 function row(i,source){plan[i]=source.split('/').map(group=>group.trim())}
 // Each code starting with @ selects a labelled scene instead of a comparison strip.
 row(0,'4278 4326 4277/4299 4290 4267/4298 4268 4269/4275 track/4299 4291/4281 4286/4274 4273/4316 4317/4296 4309 4310/4303 4312/4297 4327/4294 4295/4308 4111/4278 4326 4277/4279 4332/4274 4303 4326')
 row(1,'4151 4178 4175/4151 4152 4154/4172 4111 4174/4178 4176 4184/4175 4186 4187/4152 4166 4170/4166 4167 4151')
 row(2,'4057 4074 4087/4057 4332/4349 4350/4053 4055 4051/4065 4067 4071/4085 4093 4098/4102 4359 4363/4057 4059 4061')
 row(3,'4105 4106 4107/4111 4113 4107/4107 4114/4116 4117 4121/4129 4130 4131/4105 4106/4138 4141/4143 4145 4146/4138 4351 4368/4355 4356 4357/4134 4135 4136/4138 4141 4143')
 row(4,'4190 4192 4206/4192 4190/4206 4199/4195 4201/4196 4208/4240 4192 officer/4190 4195 4206')
 row(5,'4332 4333 4334/4332 4347/4338 4336/4333 4334/4340 4341 4342/4344 4345/4332 speed gap/4347 4338 4333')
 row(6,'4210 4234 4228/@bays/4210 4234 4212/4238 4236/4229 4192/4228 4303/4214 lane/4220 4221/4235 4237/4218 4219/@mark')
 row(7,'4349 4350 4351/4349 4350/4351 4352 4353/4354 4373/4355 4356 4357/4369 4372/4359 4363 4361/4368 4370/4351 4373 4357')
 row(8,'@gap/@space/speed watch rain/tyre sleep speed/fuel num:cm³ power/@distance/@distance/@distance/watch track gap/@gap/@distance/4361 num:20m/phone watch track/@distance/@space')
 row(9,'@pass/@blind/@pass/left passRight/4107 crossing curve/lane curve 4053/speed gap oncoming/@cut/track oncoming speed/@pass')
 row(10,'4111 speed 4065/speed look rain/4299 4290 4267/4299 4296 4267/car tow trailer/truck bus car/4087 4074 fog/curve bend rain/slope pedal brake/@track/4111 4067 4245')
 row(11,'@park/@stops/clock ped car/4141 crossing 4065/4138 4145 4219/4138 clock ped/key brakeLever 4591/@bays/door mirror cycle/@park')
 row(12,'@lane/4001 4003/lane queue/@blind/@lane/4214 4151 4152/door mirrorCheck lane/uturn reverse/@junction/queue officer/4029_18614 load truck/@queue')
 row(13,'4580 4579 4581/night tunnel 4580/@headlights/fog 4580 rain/bulb plate 4143/beam reflect/4581 4582/horn 4113/4588 4589 4590/4579 4580 4582')
 row(14,'4240 4250 officer/red amber go/4242 4249/4250 4255 4253/4257 speed/4245 4065/4259 4260 4261/whistle red officer/officer stopsignal/card:B record doc:RCA/4259 4260 4261')
 row(15,'@road/@road/4001 4003/4220 4221/4299 4296 4267/junction 4065 4067/cycle moto car/cycle horse ped/moto quad cycle/car truck bus/tractor truck/@load/calendar wrench record/4029 4029_18610 4029_18614/look speed gap/ped cycle 4087/@queue/@road')
 row(16,'sleep pill medical/sleep watch clock/alcohol watch look/pill record look/meal sleep look/crash call medical/position call/bandage medical call/stophand alcohol call/sleep alcohol pill')
 row(17,'look tyre rain/phone speed sleep/wrench tyre brake/door cycle mirror/rain water tyre/snow 4175 tyre/fog tunnel 4580/moto head gloves/crash vest call/phone mirror gap')
 row(18,'belt head child/@belt/belt adult child/4592 belt wrench/cert belt/child adult belt/@seat/@seat/moto head/@helmet/head pads calendar/@helmet/scooter head/cert pads jacket/jacket pads/gloves handGrip/boots pedal/jacket gloves boots')
 row(19,'@vehicle/@tyre/curve drift bend/pedal brake 4591/pedal gap brake/brake wrench 4591/brake drift tyre/@tyre/spring shock tyre/steering tyre wrench/fire wipe bulb/signpost 4332/exhaust leaf/moto brake tyre/@vehicle')
 row(20,'@exit/adult dog load/@load/load mass trailer/tow wind gap/mass trailer car/cycle tractor/@exit/@lane/4238 4236/triangle car track/vest car/4029_18614 cargo cone/towbar car warn/4029 4029_18610 4029_18613/truck mirror gap/4238 vest triangle')
 row(21,'card:B plate record/card:A card:B card:C/moto car/card:AM card:A1 card:A/card:B1 card:B card:BE/truck bus/power mass car/card:B record plate/card:20 warn doc:+/camera plate money/card:B calendar warn/calendar card:B/card:B doc:RCA plate')
 row(22,'money court warn/money court warn/court law crash/doc:RCA crash money/fire key done/phone look watch/doc:RCA court phone')
 row(23,'fuel exhaust waste/speed air fuel/exhaust wrench leaf/horn 4113 exhaust/waste tyre leaf/fuel horn leaf')
 row(24,'@junction/@junction/truck car speed/@junction/tram bus truck/truck bus car/@junction/4190 4206/lane junction/left junction/4190 4192 junction/@queue')

 const notes={
 road:[
 'La carreggiata comprende le corsie di marcia. Qui ne vedi due nello stesso senso.|The carriageway includes the traffic lanes. Here two run in the same direction.',
 'La corsia è una parte della carreggiata. Segui una sola fila di veicoli.|A lane is part of the carriageway. Trace a single line of traffic.',
 'Guarda la fascia grigia oltre la linea di margine.|Look at the grey strip just beyond the edge line.',
 'La fascia verde separa due carreggiate. Confronta le frecce.|The green strip separates two carriageways. Compare the arrows.',
 'Il percorso pedonale è esterno alla carreggiata.|The pedestrian path lies outside the carriageway.'],
 mark:['Guarda gli intervalli tra i tratti bianchi.|Look for the gaps between white segments.','Qui la striscia gialla indica un tracciato provvisorio.|Here a yellow line marks a temporary layout.','La striscia bianca non ha interruzioni.|This white line has no breaks.'],
 bays:['Stallo gratuito. Controlla eventuali limiti di tempo.|Free parking bay. Check for time limits.','Stallo a pagamento. Controlla gli orari.|Paid parking bay. Check the hours.','Stallo riservato. Verifica a chi è destinato.|Reserved bay. Check who can use it.'],
 gap:['Segui l’auto gialla. La distanza si misura dalla parte anteriore della tua auto.|You follow the yellow car. Measure the gap from the front of your car.','Considera lo spazio libero tra i due veicoli. Prova a cambiare le condizioni.|Look at the clear space between the two cars. Try changing the conditions.','L’auto gialla è davanti a te. Quella blu viaggia in senso opposto.|The yellow car is ahead of you. The blue one is coming the other way.'],
 space:['Più spazio lascia più tempo per reagire alla stessa velocità.|At the same speed, a larger gap gives you more time to react.','Con poco spazio basta una frenata per rischiare un tamponamento.|A small gap leaves little room when the car in front brakes.'],
 queue:['Aspetta prima di entrare se la coda blocca l’uscita.|Wait outside the junction while the queue blocks your exit.','L’auto verde blocca il traffico trasversale.|The green car now blocks cross traffic.'],
 cut:['Prima di rientrare lascia spazio anche al veicolo superato.|Leave room for the other vehicle before returning to the right.','Rientrare troppo presto può costringere chi segue a frenare.|Cutting in can force the driver behind to brake.'],
 blind:['Il motociclo si avvicina da dietro. Gli specchi mostrano solo parte dello spazio.|The motorcycle approaches from behind. Mirrors show only part of the scene.','Nel settore giallo il motociclo può sfuggire agli specchi. Controlla il lato prima di spostarti.|The rider in the yellow zone may be hidden from the mirrors. Check beside you before moving over.','Il motociclo è ora davanti. Forma e ampiezza della zona cieca variano.|The rider is now ahead. The shape and size of blind spots vary.'],
 junction:['Due auto arrivano a un incrocio senza segnali. Mettiti al posto del conducente dell’auto verde.|Two cars reach an unsigned junction. Take the green driver’s viewpoint.','L’auto gialla arriva da destra rispetto alla verde. In questo esempio passa per prima.|The yellow car approaches from the green car’s right. In this example yellow goes first.','La traiettoria è libera. Può passare l’auto verde.|The paths no longer conflict. The green car can go.'],
 pass:['Qui ci sono due corsie nello stesso senso. Controlla visibilità, spazio, specchi e angolo cieco.|Both lanes go the same way. Check visibility, space, mirrors and the blind spot.','Segnala e spostati a sinistra solo se la corsia è libera.|Signal and move left only when the lane is clear.','Mantieni una distanza laterale adeguata durante il sorpasso.|Keep enough lateral clearance while passing.','Controlla lo spazio, segnala e rientra senza tagliare la strada.|Check the gap, signal and return without cutting in.'],
 park:['Individua lo spazio a destra. Controlla ciò che ti circonda e segnala la manovra.|Find the gap on the right. Check your surroundings and signal.','Arretra lentamente controllando tutti i lati. Il muso si sposta verso la corsia.|Reverse slowly and keep checking all around. The front swings out into the lane.','Raddrizza e lascia spazio davanti e dietro. La traiettoria è indicativa.|Straighten up with room at each end. The path is schematic.'],
 lane:['Controlla gli specchi e l’angolo cieco prima di spostarti.|Check mirrors and blind spot before moving over.','Segnala e cambia corsia solo se hai spazio. La freccia non dà precedenza.|Signal and move over only when clear. Signalling gives no priority.','Completa lo spostamento e disattiva l’indicatore.|Finish the lane change and cancel your indicator.'],
 distance:['In arancione, lo spazio percorso prima della frenata. A velocità costante raddoppia se raddoppia il tempo di reazione.|Orange shows travel before braking. At a fixed speed, twice the reaction time means twice the distance.','In blu, lo spazio di frenata. A decelerazione costante raddoppiare la velocità lo quadruplica.|Blue shows braking distance. With fixed deceleration, doubling speed makes it four times as long.','Somma lo spazio di reazione e quello di frenata per ottenere lo spazio di arresto.|Add reaction and braking distances to get the total stopping distance.'],
 load:['L’auto traina il rimorchio.|The car pulls the trailer.','Il gancio unisce i due veicoli.|The hitch connects the vehicles.','Le ruote del rimorchio seguono una traiettoria diversa in curva.|Trailer wheels follow a different path in a bend.','Le cinghie trattengono il carico.|The straps secure the load.'],
 vehicle:['Lo pneumatico è a contatto con la strada.|The tyre is in contact with the road.','In questo esempio il motore è nella parte anteriore.|In this example the engine sits at the front.','Segui il tubo fino alla parte posteriore del veicolo.|Trace the pipe to the rear of the car.','Il conducente usa il volante per dirigere il veicolo.|The driver uses the steering wheel to guide the vehicle.'],
 tyre:['I solchi aiutano a evacuare l’acqua.|The grooves help channel water away.','Osserva la parete laterale tra battistrada e cerchio.|Look at the side between the tread and the rim.','Il cerchio sostiene lo pneumatico.|The rim supports the tyre.','La zona di contatto con la strada è piccola.|Only a small area touches the road.'],
 seat:['La fascia diagonale passa sulla spalla e sul torace.|The diagonal strap crosses the shoulder and chest.','La fascia inferiore passa in basso sul bacino.|The lap belt sits low across the hips.','Il poggiatesta si trova dietro la testa.|The head restraint sits behind the head.','Il cuscino gonfio integra la protezione della cintura.|The inflated bag supplements the seat belt.'],
 belt:['La fascia diagonale passa sulla spalla.|The diagonal strap lies across the shoulder.','Qui la fascia passa sotto il braccio. La spalla è scoperta.|Here the belt runs under the arm, leaving the shoulder unrestrained.'],
 helmet:['La parte esterna protegge la testa.|The outer shell protects the head.','La parte trasparente protegge il viso e permette di vedere.|The clear visor shields the face while allowing vision.','Il cinturino allacciato trattiene il casco.|The fastened chin strap holds the helmet in place.'],
 headlights:['Osserva il fascio più corto rivolto verso il fondo stradale.|Notice the shorter beam directed towards the road surface.','Il fascio più lungo può abbagliare chi arriva di fronte. In questa situazione passa agli anabbaglianti.|The longer beam can dazzle the oncoming driver. Switch to low beams here.','Le luci posteriori rendono visibile il veicolo a chi segue.|Rear lights make the car visible to following traffic.'],
 stops:['Il traffico impone di fermarsi, come al semaforo rosso.|Traffic requires you to stop, as at a red light.','Una breve pausa, ad esempio per far salire un passeggero. Il conducente resta pronto a ripartire.|A brief halt, for example to pick up a passenger. The driver stays ready to move.','La sospensione della marcia si prolunga. Il conducente può allontanarsi.|The vehicle stays for longer. The driver can leave it.'],
 track:['L’auto aspetta prima della linea di arresto.|The car waits before the stop line.','La barriera è abbassata. Il passaggio è chiuso.|The barrier is down. The crossing is closed.','I binari attraversano la strada allo stesso livello.|The rails cross the road at the same level.'],
 exit:['In questo esempio si esce a destra. Posizionati per tempo.|Here the exit is on the right. Get into position in good time.','L’auto gialla prosegue. Evita di tagliare le corsie per uscire.|The yellow car continues ahead. Avoid cutting across lanes for an exit.','L’auto blu ha già imboccato la corsia di decelerazione.|The blue car has already entered the deceleration lane.']
 };
 // Contrast reminders for easily confused pairs and abstract vocabulary.
 const tips={
  "0.0":"Quale segnale cercheresti per fare rifornimento, per una riparazione o per telefonare?|Which sign would you look for to refuel, get repairs or make a call?",
  "0.15":"Una freccia indica un senso di marcia, una figura può indicare un attraversamento o un servizio.|An arrow indicates traffic direction. A picture may identify a crossing or a service.",
  "1.0":"Guarda il simbolo nel cerchio. Distingui direzione, percorso ed equipaggiamento.|Read the symbol in the circle. Distinguish direction, path and equipment.",
  "1.6":"Confronta la punta delle frecce. Dove devi passare rispetto all’ostacolo?|Compare the arrowheads. Which side of the obstacle should you pass?",
  "2.7":"La prima curva si riconosce seguendo il simbolo dal basso verso l’alto.|Trace the symbol from the bottom up to identify the first bend.",
  "3.0":"Confronta il disco vuoto, la barra bianca e la coppia di auto.|Compare the empty disc, the white bar and the pair of cars.",
  "3.11":"Una diagonale, due diagonali o una P. Ciascun simbolo cambia la regola.|One diagonal, two diagonals or a P. Each symbol changes the rule.",
  "4.0":"Quale dei tre richiede di fermarsi anche se la strada sembra libera?|Which of the three requires a stop even when the road looks clear?",
  "4.6":"Il triangolo capovolto e quello con la punta in alto hanno funzioni diverse.|The inverted triangle and the upright one have different purposes.",
  "5.0":"Il triangolo preavvisa del pericolo. Barriere e coni delimitano lo spazio.|The triangle warns of a hazard. Barriers and cones mark the limits of the area.",
  "5.7":"Distingui la regolazione del traffico, il cambio di corsia e la chiusura fisica.|Distinguish traffic control, a lane change and a physical closure.",
  "6.0":"Le strisce longitudinali seguono la strada. Le strisce pedonali indicano dove attraversare.|Longitudinal lines run along the road. Zebra stripes mark where pedestrians cross.",
  "7.8":"Leggi prima il segnale principale. Poi cerca il periodo, l’eccezione o la fine.|Read the main sign first. Then look for the time, the exception or the end.",
  "8.2":"A parità di velocità, una reazione più lenta o una strada bagnata cambiano lo spazio necessario.|At the same speed, slower reactions or a wet surface can change how much space you need.",
  "8.3":"Considera insieme il veicolo, le condizioni del conducente e la velocità.|Consider the vehicle, the driver’s condition and speed together.",
  "10.0":"Distingui il limite indicato, la velocità effettiva e il pericolo che ti precede.|Distinguish the posted limit, your actual speed and the hazard ahead.",
  "10.1":"Puoi fermarti nello spazio che riesci a vedere libero?|Can you stop within the clear stretch you can see?",
  "10.3":"Identifica il tipo di strada prima di cercare il limite nella tabella.|Identify the road type before looking up its limit in the table.",
  "10.6":"Cerca ciò che può comparire davanti all’auto e ciò che riduce la visibilità.|Look for what might enter the road and what might limit your view.",
  "10.7":"La pioggia può ridurre l’aderenza proprio dove devi curvare.|Rain can reduce grip just where you need to turn.",
  "10.8":"In discesa distingui il contributo del freno motore da quello dei freni di servizio.|On a descent, distinguish engine braking from the action of the service brakes.",
  "10.10":"Confronta il limite di velocità, il preavviso del passaggio e il segnale luminoso.|Compare the speed limit, the crossing warning and the light signal.",
  "11.2":"Nella fermata il conducente resta presente e pronto a ripartire.|During a brief halt, the driver remains present and ready to move off.",
  "11.3":"Individua il simbolo con due diagonali e i punti di possibile conflitto.|Find the sign with two diagonals and the places where paths can cross.",
  "11.6":"Distingui il comando che immobilizza l’auto dalla spia di controllo.|Distinguish the control that secures the car from the dashboard warning.",
  "12.7":"Nell’inversione cambi il senso di marcia. In retromarcia arretri.|A U-turn reverses your direction of travel. Reversing moves you backwards.",
  "12.10":"Un carico può sporgere oltre il veicolo. Individua il pannello che lo segnala.|A load can extend beyond the vehicle. Identify the panel that marks it.",
  "13.0":"Le prime due spie riguardano il fascio luminoso. La terza indica una manovra.|The first two symbols concern the headlight beam. The third signals a manoeuvre.",
  "13.1":"Riconosci la spia con i raggi inclinati verso il basso.|Find the indicator whose rays slope downwards.",
  "13.3":"Nebbia e pioggia ostacolano la visione. Distingui le luci anteriori da quelle posteriori nel testo.|Fog and rain reduce visibility. Below, distinguish front lights from rear lights.",
  "13.4":"Distingui la luce che rende leggibile la targa da quelle che mostrano la posizione del veicolo.|Distinguish number plate lighting from lights that show the vehicle’s position.",
  "13.6":"Gli indicatori segnalano una direzione. Le quattro frecce segnalano un pericolo.|Indicators signal a direction. Hazard lights signal danger.",
  "13.7":"Abbina il dispositivo al segnale che ne limita l’uso.|Match the device to the sign restricting its use.",
  "13.9":"Confronta i raggi orizzontali con quelli inclinati e poi individua il triangolo.|Compare horizontal rays with angled ones, then identify the triangle.",
  "14.0":"Individua il destinatario del segnale e osserva le indicazioni dell’agente.|Identify whom the signal addresses and look at the officer’s instructions.",
  "14.8":"Riconosci la persona che dirige il traffico e la paletta che usa.|Identify the person directing traffic and the paddle they carry.",
  "14.9":"La patente riguarda chi guida. Gli altri documenti riguardano il veicolo e la copertura.|A licence concerns the driver. Other documents concern the vehicle and its cover.",
  "14.10":"Guarda il busto e il braccio dell’agente prima di decidere come comportarti.|Check the officer’s torso and arm position before deciding how to respond.",
  "15.5":"Distingui un incrocio stradale dai due preavvisi di passaggio a livello.|Distinguish a road junction from the two level-crossing warnings.",
  "15.6":"Per classificare il veicolo osserva la propulsione e la configurazione delle ruote.|Look at propulsion and wheel layout to classify the vehicle.",
  "15.8":"Il numero di ruote da solo non basta. Cerca anche tipo di motore e caratteristiche tecniche.|Wheel count alone is insufficient. Check the motor and technical specifications too.",
  "15.9":"Chi o che cosa trasporta ciascun veicolo?|Who or what does each vehicle carry?",
  "15.10":"Confronta la macchina agricola con il veicolo destinato al trasporto di merci.|Compare the farm machine with the goods vehicle.",
  "15.12":"Distingui la scadenza della revisione dagli interventi di manutenzione.|Distinguish the inspection deadline from vehicle maintenance.",
  "15.14":"Guarda lontano, adegua la velocità e osserva lo spazio davanti.|Look ahead, adapt speed and watch the gap in front.",
  "15.15":"Chi è meno protetto se i percorsi si incrociano?|Who has less protection if the paths intersect?",
  "16.0":"Distingui i fattori che influenzano la guida dall’assistenza dopo un incidente.|Separate factors that affect driving from help after a crash.",
  "16.1":"La sonnolenza può allungare il tempo di reazione.|Drowsiness can increase reaction time.",
  "16.2":"L’alcol può rallentare i riflessi e compromettere la visione.|Alcohol can slow reactions and impair vision.",
  "16.3":"Leggi le avvertenze del farmaco sugli effetti alla guida.|Check the medicine’s warnings about effects on driving.",
  "16.4":"Considera come ti senti dopo un pasto e quanto chiaramente riesci a vedere.|Consider your alertness after a meal and how clearly you can see.",
  "16.7":"Riconosci il materiale di medicazione e il numero per chiedere aiuto.|Recognise a dressing and the number used to call for help.",
  "16.9":"Tutti e tre possono compromettere l’attenzione. Verifica le avvertenze dei medicinali.|All three can affect alertness. Check warnings on medicines.",
  "17.0":"Considera insieme visibilità, pneumatici e condizioni del fondo.|Consider visibility, tyres and surface conditions together.",
  "17.1":"Quali fattori riducono il tempo utile per rispondere a un pericolo?|Which factors reduce the time available to respond to danger?",
  "17.2":"Pneumatici e freni svolgono funzioni diverse durante la frenata.|Tyres and brakes play different roles in stopping.",
  "17.3":"Prima di aprire controlla lo specchio e lo spazio a fianco del veicolo.|Before opening the door check the mirror and the space alongside the vehicle.",
  "17.5":"Riconosci il segnale che indica l’equipaggiamento invernale.|Find the sign that indicates winter equipment.",
  "17.6":"La nebbia e l’ingresso in galleria cambiano ciò che vedi. Riconosci la spia degli anabbaglianti.|Fog and a tunnel entrance change what you see. Find the low-beam indicator.",
  "17.7":"Collega ogni protezione alla parte del corpo che protegge.|Match each item of protection to the part of the body it protects.",
  "17.8":"Distingui l’incidente, il dispositivo che aumenta la visibilità e la richiesta di soccorso.|Identify the crash, the item that makes you more visible and the call for help.",
  "17.9":"Quale oggetto ti distrae dal controllo del traffico e delle distanze?|Which object distracts you from watching traffic and judging gaps?",
  "18.0":"I sistemi di ritenuta in auto e il casco proteggono in modi diversi.|Car restraints and a helmet protect in different ways.",
  "18.2":"Individua il dispositivo di ritenuta adatto alla persona trasportata.|Identify the restraint appropriate to the passenger.",
  "18.3":"Distingui la spia della cintura dalla cintura stessa e dai controlli sul suo stato.|Distinguish the warning light from the belt itself and the checks on its condition.",
  "18.5":"Un seggiolino deve essere adatto al bambino e compatibile con il veicolo.|A child seat must suit the child and be compatible with the vehicle.",
  "18.8":"Associa il veicolo alla protezione per la testa.|Match the vehicle with head protection.",
  "18.12":"Riconosci il mezzo e il dispositivo di protezione della testa.|Identify the vehicle and the item that protects the head.",
  "18.13":"Cerca la certificazione relativa alla protezione offerta dal capo.|Look for certification of the protection offered by the garment.",
  "18.14":"Localizza le protezioni della giacca sulle spalle e sui gomiti.|Locate the jacket’s shoulder and elbow protection.",
  "18.15":"I guanti proteggono le mani e devono consentire la presa sui comandi.|Gloves protect the hands while allowing a grip on the controls.",
  "18.16":"Gli stivali proteggono i piedi e devono consentire l’uso dei comandi.|Boots protect the feet while allowing use of the controls.",
  "18.17":"Associa gli indumenti a busto, mani e piedi.|Match each item to the torso, hands or feet.",
  "19.2":"Segui la curva e identifica la direzione dello sbandamento.|Trace the bend and identify the direction of the skid.",
  "19.4":"Prima di frenare considera anche lo spazio disponibile.|Consider the available space before braking.",
  "19.5":"Distingui il componente meccanico, il controllo e il segnale sul cruscotto.|Distinguish the mechanical component, maintenance and the dashboard warning.",
  "19.8":"La molla fa parte della sospensione. La ruota segue il profilo della strada.|The spring is part of the suspension. The wheel follows the road surface.",
  "19.9":"Segui il comando dal volante alle ruote. Anche lo stato delle gomme conta.|Trace steering input from the steering wheel to the wheels. Tyre condition matters too.",
  "19.10":"Separa il rischio d’incendio dai dispositivi per vedere ed essere visti.|Separate fire risk from equipment for seeing and being seen.",
  "19.11":"Un pannello può comunicare un cambiamento lungo il percorso, ad esempio un cantiere.|A message board can warn of a change along the route, such as roadworks.",
  "19.12":"Collega lo scarico del veicolo alle emissioni nell’ambiente.|Link the exhaust system to emissions into the environment.",
  "19.13":"Individua i componenti che permettono di rallentare e mantenere il contatto con la strada.|Identify the parts that slow the motorcycle and keep it in contact with the road.",
  "20.1":"Controlla separatamente passeggeri, animali e sistemazione del carico.|Check passengers, animals and load security separately.",
  "20.3":"Considera la massa del carico, la distribuzione e il fissaggio.|Consider load weight, distribution and securing points.",
  "20.4":"Il vento laterale può cambiare la stabilità del complesso. Riconsidera la distanza.|Crosswinds can affect stability when towing. Reassess the gap.",
  "20.6":"Individua due categorie di veicoli escluse dall’autostrada.|Identify two types of vehicle excluded from motorways.",
  "20.9":"Individua la striscia di margine che separa lo spazio per le emergenze.|Locate the edge line that separates the emergency area.",
  "20.11":"Il giubbotto rende più visibile la persona fuori dall’auto.|The vest makes a person outside the car more visible.",
  "20.12":"Un carico sporgente e un carico caduto sono due pericoli diversi.|Projecting cargo and fallen cargo are different hazards.",
  "20.15":"Il conducente di un mezzo pesante può avere ampie zone cieche.|A large vehicle’s driver can have extensive blind spots.",
  "20.16":"Distingui lo spazio di emergenza, la protezione personale e il segnale mobile.|Distinguish the emergency space, personal protection and portable warning sign.",
  "21.0":"Collega la patente alla persona e la targa al veicolo.|Match the licence to the person and the plate to the vehicle.",
  "21.2":"Confronta i veicoli tipici delle categorie A e B.|Compare typical vehicles in categories A and B.",
  "21.3":"Leggi tutta la sigla. Anche una lettera o un numero può cambiare la categoria.|Read the full code. A single letter or number can change the category.",
  "21.5":"Confronta trasporto di merci e trasporto di persone.|Compare goods transport with passenger transport.",
  "21.7":"Identifica conducente, documento del veicolo e segno di immatricolazione.|Identify the driver’s licence, the vehicle document and the registration plate.",
  "21.9":"La targa identifica il veicolo. Distingui proprietario e conducente.|The plate identifies the vehicle. Distinguish the owner from the driver.",
  "21.10":"Separa il ritiro del documento dalla durata del provvedimento.|Distinguish taking the document from how long the measure lasts.",
  "21.11":"Cerca nel testo la fascia di età e poi l’intervallo di rinnovo.|Find the age band in the text, then the renewal interval.",
  "21.12":"Abbina patente, assicurazione e targa alle loro funzioni.|Match the licence, insurance and plate to their functions.",
  "22.0":"Distingui il risarcimento, il procedimento giudiziario e la sanzione.|Distinguish compensation, court proceedings and a penalty.",
  "22.2":"Distingui un danno risarcibile da una condotta penalmente rilevante.|Distinguish compensable damage from conduct that may constitute an offence.",
  "22.3":"La responsabilità civile riguarda anche i danni causati a terzi.|Civil liability includes damage caused to third parties.",
  "22.5":"Distrarsi può aumentare il tempo necessario per accorgersi di un pericolo.|Distraction can increase the time it takes to notice danger.",
  "22.6":"Collega la copertura, le possibili conseguenze e il comportamento alla guida.|Connect insurance cover, potential consequences and behaviour behind the wheel.",
  "23.0":"Osserva tre aspetti diversi. Consumo, emissioni e smaltimento.|Compare three issues. Fuel use, emissions and waste disposal.",
  "23.2":"La manutenzione può contribuire a ridurre le emissioni.|Maintenance can help reduce emissions.",
  "23.3":"Associa il segnale al clacson e individua un’altra fonte di rumore.|Match the sign to the horn and identify another source of noise.",
  "23.4":"Uno pneumatico usato richiede uno smaltimento adeguato.|A worn tyre needs appropriate disposal.",
  "23.5":"Collega ogni azione al consumo, al rumore o all’ambiente.|Relate each action to fuel use, noise or the environment.",
 '0.1':'Leggi il colore di fondo e poi la destinazione.|Read the background colour, then the destination.',
 '1.5':'Guarda se la freccia punta in orizzontale o verso il basso.|Look for the difference between a horizontal arrow and one angled down.',
 '2.0':'Il simbolo nel triangolo indica il pericolo che incontrerai.|The symbol inside the triangle identifies the hazard ahead.',
 '3.8':'Cerca l’orario e il simbolo della rimozione nei pannelli sotto il segnale.|Look below the sign for the hours and the tow-away symbol.',
 '4.5':'Confronta le fonti di indicazioni prima di leggere la regola di precedenza.|Compare the sources of instructions before reading the priority rule.',
 '5.6':'Riconosci il cantiere, adegua la velocità e ricontrolla lo spazio davanti.|Recognise the work zone, adjust speed and check the gap ahead.',
 '7.0':'Distingui la distanza dal pericolo dalla lunghezza del tratto interessato.|Distinguish the distance to the hazard from the length of the affected stretch.',
 '8.4':'Questi dati non determinano la distanza da tenere dal veicolo davanti.|These specifications do not determine the gap to the vehicle ahead.',
 '8.8':'Lo spazio di reazione è solo una parte dello spazio totale di arresto.|Reaction distance is only one part of total stopping distance.',
 '8.11':'La figura si riferisce allo sgombraneve in azione.|This example concerns a snowplough at work.',
 '8.12':'Un ritardo nella reazione aggiunge metri prima che inizi la frenata.|A delayed reaction adds distance before braking begins.',
 '9.3':'Esempio particolare. Il veicolo davanti ha segnalato e iniziato la svolta a sinistra. Verifica che ci sia spazio a destra.|Special case. The vehicle ahead has signalled and begun turning left. Check for sufficient space on the right.',
 '9.4':'Cerca il divieto, il rischio per i pedoni e la visibilità ridotta. Leggi sotto le condizioni.|Look for a ban, pedestrian risk and restricted visibility. Read the conditions below.',
 '9.5':'Conta le corsie nel tuo senso di marcia prima di valutare le eccezioni.|Count the lanes in your direction before considering exceptions.',
 '9.6':'Se ti sorpassano, non accelerare.|When being overtaken, do not accelerate.',
 '9.8':'Un veicolo in senso opposto riduce rapidamente lo spazio libero.|An oncoming vehicle rapidly closes the available gap.',
 '10.4':'Distingui l’auto da sola dall’auto con rimorchio.|Distinguish the car alone from the car towing a trailer.',
 '11.5':'Il divieto di sosta e la breve fermata non sono equivalenti.|A parking ban and a ban on brief halts have different meanings.',
 '11.8':'Prima di aprire la portiera cerca anche i ciclisti in arrivo.|Look for approaching cyclists before opening the door.',
 '12.9':'Una colonna organizzata va considerata nel suo insieme.|Treat an organised convoy as a whole.',
 '13.5':'Il catadiottro rinvia la luce ricevuta. Non ha una lampadina.|A reflector sends incoming light back. It has no bulb.',
 '14.7':'Associa il fischio prolungato all’ordine di arresto prima dell’incrocio.|Associate a long whistle with stopping before the junction.',
 '15.7':'La bicicletta è un veicolo anche senza motore.|The bicycle is a vehicle even without an engine.',
 '16.5':'Per un’emergenza reale chiama il 112 e segui le istruzioni dell’operatore.|In a real emergency call 112 and follow the dispatcher’s instructions.',
 '16.6':'La posizione dipende dalle condizioni della persona. Segui le istruzioni del 112.|Position depends on the person’s condition. Follow the emergency dispatcher’s instructions.',
 '16.8':'Non somministrare alcol a un ferito.|Do not give alcohol to an injured person.',
 '17.4':'Il velo d’acqua può separare lo pneumatico dalla strada.|A film of water can separate the tyre from the road.',
 '18.4':'Un certificato medico è uno dei casi descritti nel testo.|A medical certificate is one of the cases described below.',
 '18.10':'Dopo un forte urto possono esserci danni invisibili.|Damage after a strong impact can be invisible.',
 '19.3':'Distingui la funzione dei freni dai comandi e dalle spie.|Distinguish braking functions from controls and warning lights.',
 '19.6':'Una frenata asimmetrica può deviare il veicolo dalla traiettoria.|Uneven braking can pull the vehicle off course.',
 '20.5':'Nel rapporto di traino confronti la massa del rimorchio con quella della motrice.|The towing ratio compares trailer mass with towing vehicle mass.',
 '20.10':'Osserva le tre parti del problema. La distanza dipende dalla situazione descritta sotto.|Identify the three elements. The required distance depends on the circumstances below.',
 '20.13':'Un collegamento di emergenza e il normale traino di un rimorchio sono situazioni diverse.|An emergency tow differs from normal trailer towing.',
 '21.6':'La potenza specifica mette in rapporto la potenza e la massa.|Specific power relates power to mass.',
 '21.8':'Segui il saldo iniziale, la decurtazione e il recupero dei punti.|Follow the starting balance, deductions and recovery of points.',
 '22.1':'Risarcimento, processo penale e sanzione amministrativa sono conseguenze distinte.|Compensation, criminal proceedings and administrative penalties are different consequences.',
 '22.4':'Furto e incendio sono esempi di garanzie facoltative.|Theft and fire are examples of optional cover.',
 '23.1':'Confronta velocità, pressione degli pneumatici e consumo.|Compare speed, tyre pressure and fuel use.',
 '24.2':'Dimensioni e velocità non stabiliscono da sole la precedenza.|Size and speed alone do not decide priority.',
 '24.4':'Guarda le rotaie nella figura dell’esercizio. Un autobus non è un tram.|Find the rails in the exercise below. A bus is different from a tram.'
 };
 const chosen={'8.3':1,'8.6':1,'8.7':2,'8.9':1,'11.0':0,'15.1':1,'18.6':3,'18.7':2,'18.9':2,'18.11':1,'19.1':3,'19.7':0,'20.2':1,'20.3':0,'20.7':2};
 const terms=key=>lex[key]||(key.startsWith('card:')?['Patente '+key.slice(5),'Category '+key.slice(5)]:null);
 function get(i,k){
  const key=i+'.'+k,config=plan[i][k],name=config.startsWith('@')?config.slice(1):'strip';
  const pics=name==='strip'?config.split(' '):null;
  const labels=pics?pics.map(terms):pieces[name].split(';').map(a=>a.split('|'));
  const pts=pics?pics.map((_,j)=>[(j+.5)*600/pics.length,247]):spots[name];
  return {key,name,kind:['space','queue','cut'].includes(name)?'compare':name,labels,pics,pts,ticks:ticks[name],steps:notes[name]?.map(t=>t.split('|')),hint:tips[key]?.split('|'),focus:chosen[key]||0,wet:key==='8.9'}
 }
 return {get,plan}
})();
