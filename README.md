# Slovník AJ - PWA Aplikace

## Varianta A: Progressive Web App

Toto je webová aplikace, která funguje na všech zařízeních (PC, tablet, mobil) a lze ji nainstalovat jako běžnou aplikaci.

## Instalace

### Na PC (Windows, Mac, Linux)

1. Otevřete aplikaci v prohlížeči Chrome, Edge nebo Firefox
2. V adresním řádku klikněte na ikonu "Instalovat" nebo "+
3. Potvrďte instalaci
4. Aplikace se zobrazí jako samostatná aplikace v systému

Alternativně:
- Chrome: Menu (⋮) → Další nástroje → Vytvořit zástupce → Zaškrtnout "Otevřít jako okno"
- Edge: Menu (⋯) → Aplikace → Instalovat tuto stránku jako aplikaci

### Na Android (tablet/mobil)

1. Otevřete aplikaci v prohlížeči Chrome
2. Menu (⋮) → Přidat na plochu
3. Ikona se přidá na domovskou obrazovku
4. Klikněte na ikonu pro spuštění jako aplikace

### Na iOS (iPhone/iPad)

1. Otevřete aplikaci v Safari
2. Tlačítko "Sdílet" 
3. "Přidat na plochu"
4. Ikona se přidá na domovskou obrazovku

## Spuštění

Pro vývoj a testování:

```bash
# Jednoduchý HTTP server (Python)
cd slovnik-aj-pwa
python3 -m http.server 8000

# Nebo použijte Node.js
npx http-server -p 8000
```

Poté otevřete v prohlížeči: `http://localhost:8000`

## Funkce

✅ **Offline podpora** - Aplikace funguje i bez internetu
✅ **Automatický překlad** - Česky ↔ Anglicky
✅ **Výslovnost** - Poslech anglických slov
✅ **Test výslovnosti** - Hodnocení vaší výslovnosti
✅ **Skrývání sloupců** - Pro procvičování
✅ **Více tabulek** - Organizace podle témat
✅ **Export/Import** - Přenos dat mezi zařízeními
✅ **Responsivní design** - Funguje na všech velikostech obrazovek

## Přenos dat mezi zařízeními

1. Na zdrojovém zařízení: Menu (⋮) → Import - Export → Export
2. Stáhne se soubor `slovnik-aj-backup.json`
3. Přeneste soubor na cílové zařízení (email, USB, cloud, Bluetooth)
4. Na cílovém zařízení: Menu (⋮) → Import - Export → Import
5. Vyberte stažený soubor

## Technologie

- HTML5, CSS3, JavaScript (vanilla)
- Web Speech API (text-to-speech, rozpoznávání řeči)
- LocalStorage (ukládání dat)
- Service Worker (offline podpora)
- LibreTranslate API (překlad)

## Omezení

- **Překlad**: Vyžaduje internetové připojení
- **Výslovnost**: Vyžaduje internetové připojení
- **Test výslovnosti**: Dostupný pouze v Chrome/Edge (Web Speech API)
- **Rozpoznávání řeči**: Může mít různou přesnost podle prohlížeče

## Offline režim

Když není připojení k internetu:
- ✅ Prohlížení slovíček
- ✅ Editace existujících slovíček
- ✅ Přidávání nových řádků
- ❌ Automatický překlad (doplní se po připojení)
- ❌ Reproduktor (přehrávání)
- ❌ Test výslovnosti

## Podpora prohlížečů

- ✅ Chrome 90+ (plná podpora)
- ✅ Edge 90+ (plná podpora)
- ✅ Firefox 88+ (bez testu výslovnosti)
- ✅ Safari 14+ (bez testu výslovnosti)
- ✅ Chrome Android (plná podpora)
- ✅ Safari iOS (omezená podpora rozpoznávání řeči)

## Zabezpečení dat

- Data jsou uložena pouze lokálně na vašem zařízení
- **Žádný cloud** - data nejsou nikam posílána
- Export/Import pro zálohování a přenos
- Doporučujeme pravidelné exporty jako zálohu

## Struktura souborů

```
slovnik-aj-pwa/
├── index.html          # Hlavní HTML soubor
├── app.js              # JavaScript logika
├── sw.js               # Service Worker (offline)
├── manifest.json       # PWA manifest
├── icon-192.png        # Ikona 192x192
├── icon-512.png        # Ikona 512x512
└── README.md           # Tento soubor
```

## Hostování

Aplikaci lze hostovat na:
- **GitHub Pages** (zdarma)
- **Netlify** (zdarma)
- **Vercel** (zdarma)
- **Vlastní server** (Apache, Nginx)

Důležité: Aplikace vyžaduje HTTPS pro plnou funkcionalitu PWA (kromě localhost).

## Další vývoj

Možná vylepšení:
- [ ] Integrace s Google Translate API (lepší překlad)
- [ ] Offline audio (předem stažená výslovnost)
- [ ] Statistiky učení
- [ ] Režim quizu
- [ ] Kategorie a tagy
- [ ] Synchronizace přes vlastní server (volitelná)
- [ ] Dark mode

## Licence

Tento projekt je vytvořen pro osobní použití.
