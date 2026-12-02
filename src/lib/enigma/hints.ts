const stepHints: Record<string, string> = {
  "lab-2:0":
    "Shkarko instaluesin për sistemin tënd nga code.visualstudio.com dhe prano opsionet e parazgjedhura. Hape VS Code nga Start ose Applications.",
  "lab-2:1":
    "Instalo Node.js LTS nga nodejs.org. Mbylle dhe rihape PowerShell-in pas instalimit, pastaj provo node -v dhe npm -v.",
  "lab-2:2":
    "Shkarko Git vetëm nga git-scm.com. Mund t'i lësh zgjedhjet standarde të instaluesit; rihape terminalin para git --version.",
  "lab-2:3":
    "Në Windows shëno Add Python to PATH gjatë instalimit. Në Mac përdor python3 --version. Nëse komanda nuk njihet, hape terminal të ri.",
  "lab-2:4":
    "Instalo MetaMask vetëm nga metamask.io ose dyqani zyrtar i shfletuesit. Përdor wallet testimi; seed phrase mbahet offline dhe nuk vendoset në këtë faqe.",
  "lab-2:5":
    "Remix hapet në shfletues dhe nuk kërkon instalim. Për ushtrimet e para përdor Remix VM, jo një rrjet publik.",
  "lab-6:0":
    "Krijo hash.py në VS Code, ngjit kodin dhe ekzekutoje në terminal. Nëse python nuk njihet në Mac, provo python3.",
  "lab-8:0":
    "Pyet ligjëruesin cilin wallet dhe faucet përdor klasa. Përdor testnet-in e caktuar dhe kurrë mos paguaj për coin testimi.",
  "lab-8:2":
    "Faucet-et testnet shpesh kanë limit ose janë jashtë linje. Provo lidhjen që ka dhënë ligjëruesi ose kërko një faucet tjetër; coin testimi duhet të jetë falas.",
  "lab-10:0":
    "Në MetaMask hap Networks, aktivizo Show test networks dhe zgjidh Sepolia. Mos shto rrjet me të dhëna të rastësishme.",
  "lab-10:2":
    "ETH në Sepolia nuk ka vlerë reale. Përdor vetëm faucet-in që ka rekomanduar ligjëruesi; disa kanë limit ditor.",
  "lab-12:3":
    "Te Deploy & Run zgjidh Remix VM. Ky është sandbox-i i Remix, jo rrjet publik; lëre versionin EVM në Default.",
  "lab-12:4":
    "Pas Deploy hap Deployed Contracts, thirr set(42), pastaj get(). Remix VM përdor llogari testimi të krijuara për simulim.",
  "lab-14:1":
    "Kopjo adresën e llogarisë së dytë te Remix VM dhe vendose si seller gjatë deploy. Këto adresa janë vetëm për simulim.",
  "lab-14:2":
    "Te Value vendos 1 dhe zgjidh njësinë ether para se të thërrasësh deposit. Kontrollo që llogaria aktive është buyer.",
  "lab-16:2":
    "Për testnet zgjidh Browser Extension ose Injected Provider, lidhu me MetaMask dhe kontrollo që rrjeti është Sepolia.",
  "lab-16:3":
    "Konfirmo vetëm kur MetaMask tregon Sepolia dhe veprimin e duhur. Mos konfirmo transaksion në Mainnet.",
};

export function hintForStep(labId: string, stepIndex: number, fallback: string) {
  return stepHints[`${labId}:${stepIndex}`] ?? fallback;
}
