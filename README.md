# Dochádzka

Jednoduchá webová aplikácia na zaznamenávanie príchodov a odchodov na jednom firemnom mobile.

## Funkcie

- **Hlavná obrazovka:** čas `HH:MM:SS`, dátum `DD.MM.RR` a názov dňa, výber mena, tlačidlá **Príchod** (vľavo) a **Odchod** (vpravo), dole tlačidlo **Prehľad**.
- Po zaznamenaní sa na 3 sekundy zobrazí potvrdenie a výber mena sa zruší, aby ďalší zamestnanec omylom nezapísal čas za predchádzajúceho. Výber mena sa zruší aj po 60 sekundách nečinnosti.
- **Prehľad:** zamestnanec ťukne na svoje meno a zobrazí sa:
  - koľko odpracoval dnes (ak je práve v práci, čas sa priebežne pripočítava),
  - odpracované hodiny za mesiac, mesačný fond a koľko do fondu ešte chýba (alebo nadčas),
  - porovnanie s fondom k dnešnému dňu,
  - **dovolenku a PN** za mesiac, čerpanie a zostatok dovolenky za rok,
  - tlačidlo **Zadať dovolenku / PN** na viac dní naraz (od – do, víkendy a sviatky sa preskočia),
  - **dni, kedy chýba odchod**, s tlačidlom *Doplniť*,
  - zoznam dní v mesiaci – ťuknutím na deň ho možno **ručne upraviť** (zmeniť časy, pridať alebo zmazať záznam, nastaviť dovolenku, ½ dňa dovolenky alebo PN). Ručne upravené dni sú označené štítkom *ručne*.
- **Nastavenia (⚙):** zamestnanci, ich denný úväzok a nárok na dovolenku, sviatky, PIN, export do CSV (Excel) pre mzdy, záloha a obnovenie údajov.

## Pravidlá výpočtu

- Mesačný fond = (počet pracovných dní Po–Pi bez sviatkov − dni dovolenky a PN) × hodiny/deň zamestnanca.
- Dovolenka a PN sa počítajú len v pracovné dni; pol dňa dovolenky zníži fond o polovicu denného úväzku.
- Nárok na dovolenku je predvolene 25 dní/rok (dá sa zmeniť pri zamestnancovi). Prenos dovolenky z minulého roka sa nepočíta.
- Sviatky sa dajú upraviť v Nastaveniach; Veľký piatok a Veľkonočný pondelok sa počítajú automaticky.
- Ak príchod nemá odchod viac ako 16 hodín, deň sa označí ako *chýba odchod* a nezapočíta sa, kým sa nedoplní.
- V jeden deň môže byť viac príchodov a odchodov (napr. odchod na obed).
- Ak je pri úprave odchod skôr ako príchod, počíta sa do nasledujúceho dňa (nočná zmena).

## Kde sú údaje

Všetko sa ukladá **len v prehliadači telefónu** (localStorage) – netreba server ani databázu.
Preto si v Nastaveniach pravidelne sťahujte **zálohu**. Vymazanie údajov prehliadača by záznamy zmazalo.

## Spustenie

Aplikácia sú len statické súbory (`index.html`, `styles.css`, `app.js`, …). Stačí ich nahrať na akýkoľvek web hosting s HTTPS
(napr. GitHub Pages, Netlify, firemný web) a otvoriť adresu v Chrome na firemnom mobile.
V Chrome potom cez menu **⋮ → Pridať na plochu / Inštalovať aplikáciu** vznikne ikona, ktorá sa otvára na celú obrazovku a funguje aj bez internetu.

**Ukážka s vymyslenými údajmi** je v priečinku `demo/` (napr. `https://vasa-adresa/demo/`). Má vlastné úložisko, takže sa nepomieša so skutočnými údajmi.

Lokálne na vyskúšanie:

```bash
python3 -m http.server 8000
```

a otvorte `http://localhost:8000`.
