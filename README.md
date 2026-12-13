# Darttoernooi

Offline webapp voor het beheren van een darttoernooi op één tablet.

**Gebruik:** open `darttoernooi.html` in de browser van de tablet (Chrome/Safari).
Er is geen internet nodig. Alle gegevens worden automatisch in de browser opgeslagen.
Maak tussendoor een back-up via **Beheer → Back-up exporteren**.

Stappen: Inschrijven → Poules (voorstel kiezen, loten, verplaatsen) → Eindstanden per poule
→ Knock-out (winnaars- en verliezersronde) → Briefjes / Overzicht.
Elke stap is terug te draaien met **↶ Ongedaan** bovenin.

## Tests

```bash
node tests/logic.test.js     # logica: 8/13/24/37 deelnemers × 2/4/6 borden, alle voorstellen, volledige simulatie
node tests/ui.smoke.js       # klikt complete toernooien door in Chromium (Playwright)
```
