# GT4 Spec II Nuzlocke Manager

[English](README.md) · [Italiano](README.it.md)

Applicazione **offline-first Progressive Web App (PWA)** installabile su **Android, Windows e macOS** per gestire una Nuzlocke Challenge su **Gran Turismo 4 Spec II v1.10** con **Randomizer**.

- **UX mobile-first**: layout con safe area (barra di stato/gesture non coprono i contenuti), navigazione inferiore su telefono, quadrati per casa automobilistica con emblemi veri (Simple Icons, file CC0; marchi dei rispettivi proprietari) → card modelli, catalogo GT4 completo 700+ auto, categorie eventi con progresso, slot garage visivi, prossima gara in evidenza e tutorial iniziale (riapribile da Regole & Backup).

## Cosa include
- **Patenti Starter B, A, IB, IA** (Bronzo) con selezione auto premio Randomizer direttamente dal catalogo.
- **Garage con massimo 6 auto vive** (configurabile), selezione da catalogo, setup CV/peso/gomme/downforce/AWD Swap Spec II v1.10, cimitero e auto ritirate.
- **Race Engineer** che verifica regolamenti, confronta il rapporto peso/potenza con gli avversari, applica le regole Spec II v1.10 (es. fix Suzuki GSX-R/4) e stima i **punti A-Spec** (incluso l'effetto gomme anteriori e N2O neutro).
- **Eventi per il 100%** (Beginner, Professional, Extreme, European, American, Japanese, Special Condition, Endurance, Driving Missions) con stato di verifica trasparente (`verified`, `partial`, `unverified`).
- **Registro gare, campionati, eliminazioni e statistiche**.
- **Database persistente locale** (IndexedDB via Dexie v1 versionato) + **Backup/Ripristino JSON** versionato.
- **Test automatici** con Vitest.

## Immagine originale Mappa GT4 Mode
Copia il file immagine originale della mappa GT4 Mode in:
```text
public/assets/gt4-mode-map.png
```
L'app la caricherà automaticamente nella scheda **GT Mode** con i pulsanti hotspot di navigazione sovrapposti.

## Avvio in locale
```bash
npm install
npm run dev
```

## Test e Build
```bash
npm test
npm run build
npm run preview
```

## Installazione come App su Android, Windows e macOS
Dopo il deploy su HTTPS (es. GitHub Pages, Netlify, Vercel) o in locale su `http://localhost`:
- **Android (Chrome)**: Menu `⋮` → *Installa app* / *Aggiungi a schermata Home*.
- **Windows (Edge / Chrome)**: icona *Installa* nella barra degli indirizzi.
- **macOS (Safari / Chrome)**: *File → Aggiungi al Dock* (Safari) o icona *Installa* (Chrome).

## Lingue

L'app è disponibile in **inglese e italiano**: di default segue la **lingua del dispositivo** (dispositivi in italiano vedono l'italiano, gli altri ricadono sull'inglese) e puoi forzarla in **Regole & Backup → Lingua**. La scelta è salvata sul dispositivo.

## APK Android

Ogni push su `main` esegue il workflow GitHub Actions **Build Android APK** (test → build web → sync Capacitor → APK debug): scarica l'artifact `gt4-spec-ii-nuzlocke-debug-apk` dalla run e installalo sul dispositivo. È una build debug per uso personale, non una release Play Store. In locale: `npm run build && npx cap sync android && cd android && ./gradlew assembleDebug`.

### Aggiornare l'APK senza perdere i dati

Le build CI hanno `versionCode` incrementale (`1000 + numero run`) e, una volta impostati i secret `DEBUG_KEYSTORE_BASE64` / `DEBUG_KEYSTORE_PASSWORD`, una **firma debug stabile**: ogni nuovo APK si installa **sopra** il precedente e i dati della run restano. Senza secret ogni runner firma con una chiave effimera diversa e Android rifiuta l'aggiornamento ("app non installata").

> ⚠️ Migrazione una tantum: un APK installato da una build con chiave effimera non si aggiorna in place verso la firma stabile. Prima di disinstallarlo **esporta il backup** da Regole & Backup, disinstalla, installa l'APK con firma stabile e **reimporta il backup**. Da lì in poi gli aggiornamenti vanno sopra.

## Onestà sui dati: stime, punti A-Spec e dataset parziale

GT4 non ha un rating "PP": i punti di difficoltà sono i **punti A-Spec** (1–200 a gara, ~60 con auto pari, ~100 se leggermente svantaggiata). La formula non è pubblica: il Race Engineer usa un modello empirico calibrato su osservazioni della community e mostra la stima con intervallo e confidenza, mai come numero esatto. Il catalogo copre il **parco GT4 completo (700+ auto, 80+ case)**: fatti casa/modello/anno trascritti dalla lista ufficiale GT4 (Giappone) pubblicata da GTPlanet, più voci curate (incluse le aggiunte Spec II v1.10) con specifiche verificate dove disponibili; stato di verifica per voce (`verified`/`partial`/`unverified`); CV/peso mancanti restano sconosciuti invece di essere inventati. Controlla sempre i punti mostrati dal gioco prima della partenza.

## Disclaimer

Strumento fan-made non ufficiale: **non è affiliato, approvato o sponsorizzato da Polyphony Digital, Sony Interactive Entertainment o dal franchise Gran Turismo**. Gran Turismo è un marchio di Sony Interactive Entertainment Inc. Nomi ed emblemi delle case automobilistiche sono marchi dei rispettivi proprietari, mostrati solo per identificare ogni casa; i vettori degli emblemi provengono da Simple Icons (file CC0). Vedi [CREDITS.md](CREDITS.md).

## Fonti dati & verifica
Vedi [ARCHITECTURE.md](./ARCHITECTURE.md). Nessun dato mancante viene inventato: per ottenere il dump completo di tutte le 700+ auto e i roster esatti dalla tua ISO GT4 Spec II v1.10, è possibile usare [Nenkai/GTSpecDB](https://github.com/Nenkai/GTSpecDB).
