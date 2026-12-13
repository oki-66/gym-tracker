# Gym Tracker: Installation (kostenlos, ohne Mac)

## 1. Hosting mit GitHub Pages (einmalig, ca. 5 Minuten, am Windows-PC)
1. Kostenloses Konto auf github.com anlegen.
2. Neues Repository erstellen, z. B. `gym`, Sichtbarkeit "Public".
3. "Add file" > "Upload files": den gesamten Inhalt dieses Ordners hineinziehen (index.html, sw.js, manifest.webmanifest, Ordner css, js, icons). Commit.
4. Settings > Pages > Branch `main`, Ordner `/ (root)` > Save.
5. Nach 1 bis 2 Minuten ist die App unter `https://DEINNAME.github.io/gym/` erreichbar.

Alternative: Ordner auf app.netlify.com/drop ziehen (ebenfalls kostenlos, ohne Git).

## 2. Auf iPhone und iPad installieren
1. Die Adresse in **Safari** öffnen.
2. Teilen-Symbol > **Zum Home-Bildschirm**.
3. Von dort starten. Die App läuft dann offline.

## 3. Wichtig
- Daten liegen nur lokal auf dem jeweiligen Gerät. iPhone und iPad synchronisieren sich nicht automatisch.
- Einstellungen (Zahnrad) > **Exportieren** regelmäßig nutzen (z. B. in iCloud Drive speichern). Dort auch **Importieren** zum Wiederherstellen oder Übertragen aufs andere Gerät.
- Nach Updates der Dateien auf GitHub: App einmal schließen und neu öffnen, in `sw.js` die Zahl bei `VERSION` erhöhen.
- Offline-Cache: Safari kann Daten von Web-Apps löschen, die lange nicht geöffnet wurden. Deshalb Backup.
