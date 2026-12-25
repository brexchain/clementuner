# Gitarren-Stimmgerät

Ein browserbasiertes Gitarren-Stimmgerät mit drehbarer Rosette, Nadelanzeige, 3-Sekunden-Durchschnitt am Steg, Saiten-Sperre über die Wirbel und gezupftem Referenzton (Karplus-Strong-Synthese).

## Funktionen

- **Tonhöhenerkennung** direkt im Browser über McLeod / normierte Autokorrelation (ohne Server, ohne Datenübertragung)
- **Stimmungen**: Standard, Drop D, Halbton tiefer, Ganzton tiefer, DADGAD, Open G, Open D
- **Modi**: Automatische Saitenerkennung (`Saiten`) und chromatisch (`Alle Töne`)
- **Kammerton a¹**: einstellbar von `415 Hz` bis `466 Hz`
- **Notennamen**: deutsch (`B, H`) oder englisch (`A♯, B`)
- **Speicherung**: Einstellungen werden lokal im Browser (`localStorage`) gesichert
- **Referenzton**: synthetisch gezupfte Saite zum Nachstimmen nach Gehör

## Lokal starten

```bash
npm install
npm run dev
```

Für einen Produktions-Build:

```bash
npm run build
npm run preview
```

## Auf GitHub & Vercel veröffentlichen

1. **GitHub**: Repository erstellen und das Projekt hochladen (z. B. direkt über den GitHub-Button oder per `git push`).
2. **Vercel**: Auf [vercel.com](https://vercel.com) anmelden, **Add New → Project** wählen und das GitHub-Repository importieren.
3. **Einstellungen**: Vercel erkennt Vite automatisch über die enthaltene `vercel.json` (`Build Command: npm run build`, `Output Directory: dist`). Es sind **keine Umgebungsvariablen** nötig.
4. **Deploy**: Danach ist das Stimmgerät unter einer `https://`-Adresse erreichbar, sodass der Mikrofonzugriff in allen modernen Browsern funktioniert.
