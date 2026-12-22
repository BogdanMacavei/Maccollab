# Turul 3D al birourilor Maccollab

Turul e o pagină statică în folderul `tur/` și apare pe site la **maccollab.com/tur/**. E inserat și în pagina Hot desk.

| Fișier | Ce conține | Se editează? |
|---|---|---|
| `birouri.json` | birourile: nume, prețuri, status, dotări, poze, linkuri | **da, aici faci toate schimbările** |
| `texte.js` | toate textele din interfață, în română | da, dacă vrei alt text |
| `camera.js` | geometria camerei la scară (pereți, grinzi, ferestre, poziția celor 9 birouri) | doar dacă se schimbă camera |
| `lumina.js`, `lumina.png`, `*.jpg` | lumina precalculată și texturile făcute din pozele camerei | nu |
| `scena.js` | scena 3D: materiale, reflexii, mers, tur ghidat, etichete | nu |
| `tur.js`, `tur.css`, `index.html` | logica și aspectul turului | nu, pentru schimbări obișnuite |

## Cum schimb un preț sau un status

Deschide `birouri.json` și găsește biroul după `"id"`:

```json
{ "id": "B4", "loc": 4, "nume": "Biroul 4", "descriere": "Lângă zidul scund",
  "pret": { "zi": 15, "saptamana": 50, "luna": 140 },
  "status": "ocupat", "disponibilDin": "2027-02-01",
  "langaFereastra": false, "dotari": [], "poze": [], "link": "" }
```

- `status` poate fi doar `"liber"`, `"ocupat"` sau `"rezervat"`. Schimbarea apare peste tot: în culoarea de sub birou, în eticheta din 3D, în fișă și în listă. Folosește `"ocupat"` pentru un birou închiriat pe termen lung: nu se mai poate alege nici în formular.
- Rezervările pe zile **nu** se scriu aici. Vin singure din formularul de pe site (vezi mai jos).
- Pentru un birou ocupat, butonul devine „Anunță-mă când se eliberează” și deschide un e-mail către adresa din `contact`. Pentru unul rezervat azi, butonul e „Rezervă pentru altă dată”.
- `disponibilDin` e data eliberării, în formatul `AAAA-LL-ZZ`. Dacă nu o știi, las-o `""`.
- `pret.zi` e și prețul folosit de filtrul „Preț maxim”. Dacă ștergi un preț, rândul lui dispare din fișă.
- `dotari` primește dotările specifice biroului. Cele din `dotariComune` apar automat la toate birourile.
- `echipat` spune dacă biroul are monitor, mini PC și tastatură. La `true`, fișa arată și lista din `echipament`; la `false` (acum B4 și B5), nu. În macheta 3D, birourile fără echipament sunt cele din `GOALE` din `camera.js`, deci dacă muți echipamentul, schimbă ambele locuri.
- `poze` primește pozele biroului, de exemplu `["../images/web/birou-4.jpg"]`. Dacă lista e goală, se folosesc pozele generale din `pozeCamera`, cu nota „poze reale din cameră”.
- `link` e linkul de rezervare al biroului. Dacă e gol, se folosește `linkRezervare`, unde `{id}` se înlocuiește cu id-ul biroului. Acum duce la formularul de pe `hot-desk.html`, care se deschide singur cu biroul ales deja completat.
- `langaFereastra` controlează filtrul „Lângă fereastră”.

Salvează fișierul, apoi publică site-ul (commit și push). Atenție la virgule și ghilimele, pentru că JSON-ul nu iartă greșelile. Dacă fișierul e stricat, turul arată un mesaj cu numărul de telefon.

## Rezervările din formular

Formularul „Rezervă o zi” de pe `hot-desk.html` (și de pe celelalte pagini de birouri) are acum alegerea biroului. Când cineva rezervă:

1. Apps Script verifică dacă biroul e liber în zilele alese. Dacă nu, rezervarea e refuzată și omul vede mesajul „alege altă dată sau alt birou”.
2. Dacă e liber, rezervarea se scrie în fila **Desk bookings** din foaia Google „Maccollab – Community chat” (aceeași cu chatul și evenimentele) și apare în Google Calendar ca „🪑 Biroul 3 – Nume”.
3. Turul și formularul citesc rezervările: un birou rezervat azi apare galben, „Rezervat”, iar în formular apare dezactivat pentru zilele acelea.

**Ca să anulezi o rezervare**, scrie `cancelled` în coloana `status` a rândului ei din Desk bookings. Biroul devine liber imediat.

**Ca să verifici că totul merge**, în editorul Apps Script alege funcția `testRezervareBirou` și apasă Run. Ea rezervă pentru azi un birou liber pe numele „TEST rezervare” și scrie în Execution log ce a verificat (rândul din foaie, evenimentul din Google Calendar, refuzul unei a doua rezervări, ce primește site-ul). La final rulează `stergeTestRezervare`, care anulează rândul și șterge evenimentul din calendar.

Site-ul primește de la Apps Script doar biroul și zilele, niciodată numele sau e-mailul clientului. „Oricare birou liber” nu blochează niciun birou anume.

`rezervariApi` din `birouri.json` e adresa Apps Script-ului, aceeași ca în `js/office-detail.js`. Dacă Apps Script-ul nu răspunde în 5 secunde, turul merge normal, fără rezervări.

## Cum adaug sau scot un birou

Macheta are 9 locuri de birou, numerotate 1–9 în `camera.js` (`POZITII`). Fiecare birou din `birouri.json` se leagă de un loc prin `"loc"`.

- **Scoți un birou din ofertă:** șterge-i blocul din `birouri.json`. Mobila rămâne în scenă, dar nu mai are etichetă, nu se mai poate alege și nu mai apare în listă.
- **Adaugi înapoi un birou:** copiază un bloc, dă-i un `id` nou și un `loc` liber, de la 1 la 9.
- **Muți fizic un birou sau adaugi un al zecelea:** trebuie modificat `camera.js` (`POZITII`). Turul merge mai departe, dar lumina precalculată nu se mai potrivește. Turul observă asta singur și trece la o lumină uniformă, deci obiectele vor părea mai plate. În cazul ăsta, macheta trebuie regenerată.

## Textul fix pentru Google și AI

Roboții de căutare și cei ai asistenților AI (ChatGPT, Perplexity etc.) nu rulează de obicei JavaScript, deci nu văd ce vine din `birouri.json`. De aceea, faptele de bază sunt scrise și direct în HTML. **Dacă schimbi prețurile, numărul de birouri sau echipamentul, actualizează de mână și:**

- textul de pe ecranul de start, `<p id="start-sub">` din `tur/index.html`;
- paragraful de sub tur din `hot-desk.html`;
- secțiunea „Coworking room” și linkurile turului din `llms.txt`.

Statusurile (liber, ocupat) apar doar în tur, nu și în aceste texte.

Imaginea pentru linkuri trimise pe WhatsApp sau Facebook e `images/og/tur-3d.jpg` (1200×630), o captură din tur.

## Cum public

Folderul `tur/` face parte din site. Un commit și un push pe `main` îl publică prin GitHub Pages la `https://maccollab.com/tur/`. Nu are nevoie de build sau de server. Three.js 0.170.0 (licență MIT) se încarcă de pe jsDelivr abia după ce vizitatorul apasă „Intră în cameră”.

Link direct către un birou: `https://maccollab.com/tur/#B5` intră în cameră și merge la Biroul 5.

## Cum inserez turul în altă pagină

```html
<div style="position:relative;width:100%;height:min(75vh,620px);min-height:420px;border-radius:12px;overflow:hidden;background:#38211a">
  <iframe src="https://maccollab.com/tur/" title="Tur 3D al birourilor Maccollab" loading="lazy" allow="fullscreen"
          style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>
</div>
<p><a href="https://maccollab.com/tur/" target="_blank" rel="noopener">Deschide turul 3D pe tot ecranul</a></p>
```

Înălțimea se adaptează la ecran, iar pe telefon are cel puțin 420 px. Butonul „Rezervă” deschide rezervarea într-o filă nouă.

## Ce face turul

- Un ecran de start cu o poză reală. Scena 3D se încarcă doar după click, cu procent de progres.
- Intrarea pe ușă, la 1,65 m înălțime. Se poate sări cu butonul „Sari peste”, cu orice tastă sau cu un click.
- Mersul: W A S D sau săgețile, click sau atingere pe podea. Privirea în jur: tragi cu mouse-ul sau cu degetul. Coliziunile cu pereții și cu mobila sunt active, iar drumul ocolește mobila.
- Click pe un birou sau pe eticheta lui: camera merge până la birou și se deschide fișa.
- Butoanele „Vezi de sus”, „Înapoi la ușă” și „Lista birourilor”, plus filtrele „Doar libere”, „Lângă fereastră” și „Preț maxim”.
- Statusul se vede prin culoare, prin text și prin pictogramă: ✓ Liber (verde-gălbui, #D5DB89), ✕ Ocupat (vișiniu închis, #560417), ◷ Rezervat (galben). Culorile se schimbă în `scena.js` (`CULORI`) și în `tur.css` (`--mint`, `--somon`).
- Un tur ghidat care pornește de pe hol și trece prin toată camera.
- Fără WebGL, apare automat lista completă de birouri, cu aceleași butoane.
- Se poate folosi din tastatură: etichetele sunt butoane, Esc închide fișa, iar focusul rămâne în fișă.
- Respectă setarea `prefers-reduced-motion`: fără animații de cameră, doar salturi directe.
- Desenează doar când se schimbă ceva și se oprește când fila nu e vizibilă. Pixel ratio e limitat la 2.
- Descarcă în total circa 3,5 MB comprimat: texturile (~2,1 MB), lumina (~1 MB), Three.js și codul. Pe dispozitive lente, turul scade singur rezoluția și efectele.
