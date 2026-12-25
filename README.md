# GT4 Spec II Nuzlocke Manager (PWA)

Applicazione **offline-first Progressive Web App (PWA)** installabile su **Android, Windows e macOS** per gestire una Nuzlocke Challenge su **Gran Turismo 4 Spec II v1.10** con **Randomizer**.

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

## Fonti dati & verifica
Vedi [ARCHITECTURE.md](./ARCHITECTURE.md). Nessun dato mancante viene inventato: per ottenere il dump completo di tutte le 700+ auto e i roster esatti dalla tua ISO GT4 Spec II v1.10, è possibile usare [Nenkai/GTSpecDB](https://github.com/Nenkai/GTSpecDB).
