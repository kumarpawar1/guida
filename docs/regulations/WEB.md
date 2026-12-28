# My licence · La mia patente
Guida Web 4.0.0 · Milan pilot · 28 December 2026

## Start

Choose **My licence → Set up my route**. Use **EN** or **IT** at any point in this section. Confirm step 1 after reviewing the route. Open later steps to preview their requirements. Only completed prerequisites, recorded dates and checked evidence count towards progress. The ordinary route has 19 stages, with extra practice excluded from its 18 core steps. Confirm an exemption or foreign-licence route with the office first.

- **Documents** builds your checklist, shows official links and exports a private PDF including the deadlines, costs and driving log. **Fill TT2112** writes common fields on the original 14-page Portal model for a new category B application by exam. Check every copy. Complete previous licence details, declarations, attachments, date, photo and signatures as directed. For a different template or unsupported characters use the original by hand. Keep exported files private.
- **Payments** tracks the three standard receipt purposes separately. Open PagoPA and check current tariffs yourself. **Services** lists the Milan UMC, medical contacts and example providers. Enter offers, including extra charges, to compare like services and transfer a quote into **Cost calculator**. Include package exclusions before comparing. Enter a zero for a genuinely included or waived cost. Missing costs keep the savings estimate incomplete.
- **Theory preparation** uses your recent practice results. Use the study plan to revisit weak topics. Log real exam bookings and results yourself. The calendar export uses all-day events with a generic title and one reminder a day before. Import the .ics file and verify notifications in your calendar. Repeated imports may produce duplicate reminders.
- **Driving log** separates certified hours from extra practice. Before choosing six hours, eight hours or an exemption, ask UMC which programme applies to the actual permit. Article 6 of DM 294/2025 refers to an implementing measure and the date of the permit. The transition date was not established in this snapshot. No personal record certifies training or permits driving.
- **Ask Guida** uses local search and bilingual explanations. Italian phrases and the optional MCP 1.1 prompt are for copying. No personal records are sent to agents. Check any generated response against the linked official source.

## Uso in italiano

Scegli **My licence → IT → Crea percorso**. Salva il profilo e verifica la prima tappa. Ogni attività mostra i documenti richiesti, le dipendenze e il soggetto competente. Le guide aggiuntive sono facoltative e sono escluse dal conteggio delle 18 tappe principali.

- In **Documenti** verifica i requisiti, scarica il fascicolo personale e precompila il TT2112 per l’esame B. Controlla ogni copia e completa a mano i campi residui, le dichiarazioni, gli allegati, le date e le firme. Verifica prima il modello ufficiale.
- Usa **Pagamenti** per le ricevute, **Servizi** per i contatti e i preventivi e **Calcolo costi** per confrontare le voci a parità di servizi. Conferma sempre tariffe, abilitazioni e disponibilità. Il programma non effettua pagamenti né prenotazioni.
- Consulta il piano di ripasso, registra gli esiti ufficiali e importa il file .ics nel calendario. Verifica gli avvisi e gli eventuali duplicati. In **Diario di guida** registra separatamente le ore certificate e facoltative. Prima di guidare chiedi conferma all’UMC sul regime applicabile al tuo foglio rosa. La data di applicazione del nuovo regime non è confermata in questa versione.
- **Chiedi a Guida** offre ricerca locale, glossario, frasi e modelli. Valuta le bozze dei sistemi di IA alla luce delle fonti ufficiali.

## Storage and privacy / Dati e privacy

Choose **Save in this browser** or **Remember here** on your own browser. **Use for this visit** keeps the plan in memory only. Saved plans use IndexedDB, a non-exportable Web Crypto key and AES-GCM. The key stays with that browser profile, so someone with access to that profile can open your plan. Use a protected device and only one editing tab. Changing browsers, sites, offline file locations or devices can result in separate stores. No server synchronization. Your existing study data and JSON backups use the original study format. They exclude the journey. TT2112 identity fields stay out of both stores. External websites, keyboard services, speech engines and calendars have their own policies. Clearing browser data can remove all progress.

**Data & privacy → Erase licence data** removes the local journey and key. It leaves study progress intact. Remove exported PDFs, calendar events and copies separately.

Usa **Salva nel browser** sul tuo dispositivo oppure **Usa per questa visita** su dispositivi condivisi. Il percorso salvato è cifrato nel profilo del browser. Chi ha accesso al profilo può aprirlo. Usa una sola scheda. Nessuna sincronizzazione tra dispositivi, indirizzi web, file offline o app Android. Il backup dello studio esclude il percorso. I dati anagrafici del TT2112 restano fuori dagli archivi. In **Dati e privacy → Cancella dati patente** puoi eliminare solo il percorso e la chiave. Elimina separatamente file PDF e promemoria esportati. Cancellando tutti i dati del browser puoi perdere anche i progressi dello studio.

## Maintainers

The shared [workflow](../dist/flow.js) and [public data](../dist/data/journey.json) match Android 4.0.0. Review the [source register](SOURCES.md) with the appropriate UMC. An unknown effective date is recorded as null. The 2026.12.28.1 dataset includes 45 references and a review reminder after 28 March 2027. Commercial examples, appointment availability, provider status, local exceptions, direct service links and foreign conversion require fresh checks. Procedures outside Milan are not mapped. There is no authorised submission integration, diagnosis, identity verification, booking, payment processing, impersonation or paid administrative representation.

Archive reviewed snapshots in releases/ and update SHA256SUMS. Check every language, not just numerical limits. Imports under **Data & privacy → Load JSON** support the full schema 1 dataset up to 450,000 bytes. Keep record keys, stable IDs, URL origins and shapes. Set tariff amounts in integer cents. Imports are marked unverified, require confirmation and can be reverted. They cannot install scripts or a new PDF layout. Check for replacement of the template even if the official URL stays unchanged. A changed TT2112 link disables auto-fill. Confirm the layout manually and test new overlays before distributing a new template.

Run `node scripts/licence.cjs`, `python3 scripts/package.py` and `node scripts/browser-licence.cjs` from the project root using Node 22+ and Python 3. The last test uses a memory fixture, the real Web Crypto implementation and the packaged HTML. It runs the 19 steps, a theory retry, both types of driving log, persistence and separate erasure, a simulated stale tab, blocked storage, calendar date rollover and a 14-page TT2112 export. Use a real browser as well to check local storage availability and downloads. The web app requires no server API for licence records. The embedded pdf-lib build and notices are under dist/. Keep personal files out of this project and its release downloads.

