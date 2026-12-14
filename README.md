# Aquilynx Blockchain Lab

Platformë laboratorësh për kursin **Blockchain Fundamentals**: profile studentësh me PIN, 6 karaktere të animuara, XP, laboratorë hap pas hapi me kohëmatës, kuize teorike për secilën seancë, playground-e të kyçura sipas progresit, panel ligjëruesi dhe **certifikata Soulbound ERC-721 e verifikueshme në blockchain**.

Ky është projekti i bashkuar: dizajni dhe logjika e certifikatës vijnë nga Lovable/v0, ndërsa nisja pa konfigurim, baza e brendshme, pyetjet e ruajtura në server dhe rregullimet e klasës vijnë nga `enigma-blockchain-lab`.

## Nisja në klasë (një komandë)

```sh
npm install
npm run classroom
```

Komanda ndërton versionin Node dhe e mban serverin aktiv në të njëjtin terminal; mos e mbyll terminalin gjatë orës. Ai shfaq adresën për studentët (`http://<IP>:4173`) dhe **PIN-in e krijuar të ligjëruesit**. Përdor të njëjtin PIN te dialogu “Ligjërues” ose në `/instructor`. Studentët duhet të jenë në të njëjtin Wi-Fi. Baza e të dhënave është e brendshme (`./data/pglite`), pa Postgres të jashtëm.

Për zhvillim me PIN të krijuar, përdor `npm run classroom:dev`; kjo nis Vite në portin 5173 dhe e mban terminalin aktiv. `npm run dev` i vetëm nuk gjeneron PIN ligjëruesi.

Opsione (shih `.env.example`): `INSTRUCTOR_PIN`, `PORT`, `DATABASE_URL` (Postgres i jashtëm, p.sh. Neon), `COOKIE_SECURE=true` vetëm me HTTPS.

## Zhvillim

```sh
npm run dev      # zhvillim lokal (baza e brendshme)
npm run classroom:dev # zhvillim lokal me PIN të krijuar për ligjëruesin
npm test         # teste: baza, serveri, pyetjet, certifikata, rrugët
npm run build    # ndërtim (Lovable/Cloudflare) · për klasën përdor `npm run classroom`
```

## Çka mbron serveri

- PIN-i i studentit ruhet i hash-uar (scrypt); 5 prova të gabuara bllokojnë hyrjen për 60 sekonda.
- PIN-i i ligjëruesit bllokohet për 60 sekonda pas 3 provave të gabuara. Ky kufi zbatohet për hyrjen e ligjëruesit në aplikacion; nuk dërgohet apo ruhet IP-ja e vizitorit.
- XP, seancat e përfunduara dhe certifikata llogariten në server: një progres i falsifikuar injorohet.
- Cookie e sesionit është `httpOnly`; është `secure` vetëm në HTTPS (që të funksionojë në rrjetin e klasës).
- Sesioni zgjat 7 ditë. Për publikim Cloudflare/Lovable vendos `DATABASE_URL` me Postgres të qëndrueshëm te variablat e hostit. PGlite ruhet në disk vetëm për server lokal; instancat serverless nuk ndajnë disk të qëndrueshëm, prandaj pa Postgres sesioni mund të humbet pas rifreskimit ose rinisjes, pavarësisht cookie-së.
- Kufi 35 profilesh; veprimet e ligjëruesit kërkojnë sesion ligjëruesi. Të dhënat e publikimit on-chain nuk mund të ndryshohen nga sesioni i studentit.

## Certifikata

1. Studenti përfundon të gjithë hapat.
2. Ligjëruesi e miraton te `/instructor` (prezenca dhe projekti final verifikohen prej tij).
3. Gjenerohet një kod verifikimi; kushdo e kontrollon te `/verify/<kodi>`.
4. Ligjëruesi publikon certifikatën si NFT të patransferueshme për wallet-in e studentit.
5. QR-ja hap `/verify/<kodi>` dhe e verifikon kontratën me RPC publike. Verifikimi nuk kërkon MetaMask.

### Publikimi në Sepolia / Polygon

Varësitë për kontratën dhe QR-të lokale:

```sh
npm install ethers qrcode @openzeppelin/contracts
npm install --save-dev @types/qrcode
```

Kontrata `EnigmaAcademyCertificate` është publikuar tashmë në **Ethereum Sepolia**:

- Chain ID: `11155111`
- RPC: `https://ethereum-sepolia-rpc.publicnode.com`
- Explorer: `https://sepolia.etherscan.io`
- Contract: `0x5730db4767c9f328a6eb362e14cd053eadd4cf8a`

Në `/instructor`, Sepolia dhe adresa e kontratës janë parazgjedhje. Sigurohu që MetaMask është te Sepolia dhe wallet-i i ligjëruesit është pronari i kontratës. Për secilin student vendos wallet-in e tij, pastaj përdor **Aprovo & Publiko në Ethereum Sepolia** dhe konfirmo transaksionin. Duhet ETH testues për gas. Paneli përdor ABI-në e `contracts/EnigmaAcademyCertificate.sol` në Sepolia.

Amoy dhe Polygon Mainnet mbeten opsione për kontrata të publikuara veçmas me ABI-në e `contracts/EnigmaCertificate.sol`; vendos adresën e kontratës përkatëse pasi ta zgjedhësh atë rrjet.

QR-ja përdor adresën publike aktuale të aplikacionit. Për skanim nga pajisje të tjera, aplikacioni duhet të jetë publikuar në një domain publik/HTTPS; URL lokale `localhost` funksionon vetëm në atë pajisje. Asnjë çelës privat nuk ruhet apo dërgohet nga aplikacioni; nënshkrimi bëhet vetëm në MetaMask.

Shablloni i redaktueshëm HTML/SVG është `cert/enigma-generator.html`; `npm run dev` dhe `npm run build` e publikojnë te `/cert/enigma-generator.html` bashkë me logon, nënshkrimin dhe bundle-in lokal të QR-së.

## Struktura

- `src/components/enigma/`, `src/routes/`: ekranet (React, TanStack Start)
- `src/lib/enigma/server.ts`, `db.ts`: serveri dhe baza
- `scripts/classroom.mjs`: nisja për klasën
- `contracts/`: kontrata e certifikatave

## Lovable

Projekti është i lidhur me Lovable: çdo `push` në `main` sinkronizohet. Mos rishkruaj historinë e Git.
