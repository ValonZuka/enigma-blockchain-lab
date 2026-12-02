export type LabQuizQuestion = {
  id: string;
  lab: string;
  text: string;
  options: string[];
  answer: number;
};

const question = (
  lab: string,
  id: string,
  text: string,
  options: string[],
  answer: number,
): LabQuizQuestion => ({ lab, id: `${lab}-${id}`, text, options, answer });

export const quizQuestions: Record<string, LabQuizQuestion[]> = {
  "lab-2": [
    question(
      "lab-2",
      "editor",
      "Për çfarë përdoret VS Code në këtë kurs?",
      ["Për të ruajtur seed phrase", "Për të shkruar dhe redaktuar kod", "Për të minuar Bitcoin"],
      1,
    ),
    question(
      "lab-2",
      "node",
      "Çfarë nënkupton versioni LTS i Node.js?",
      [
        "Version prove që skadon shpejt",
        "Version me mbështetje afatgjatë",
        "Version vetëm për Linux",
      ],
      1,
    ),
    question(
      "lab-2",
      "git",
      "Çfarë na ndihmon të bëjmë Git?",
      ["Të ndjekim ndryshimet e kodit", "Të krijojmë ETH", "Të enkriptojmë wallet-in"],
      0,
    ),
    question(
      "lab-2",
      "python",
      "Cila komandë përdoret zakonisht në Mac për të kontrolluar Python 3?",
      ["python3 --version", "git --version", "node --version"],
      0,
    ),
    question(
      "lab-2",
      "remix",
      "Pse përdorim Remix IDE në kurs?",
      [
        "Për të ruajtur PIN-in",
        "Për të zëvendësuar wallet-in",
        "Për të shkruar e provuar kontrata në shfletues",
      ],
      2,
    ),
  ],
  "lab-6": [
    question("lab-6", "length", "Sa karaktere hex ka dalja e SHA-256?", ["32", "64", "256"], 1),
    question(
      "lab-6",
      "avalanche",
      "Çfarë ndodh kur ndryshon një shkronjë në tekstin e hash-uar?",
      [
        "Ndryshon vetëm karakteri i fundit",
        "Hash-i mbetet i njëjtë",
        "Hash-i ndryshon pothuajse krejt",
      ],
      2,
    ),
    question(
      "lab-6",
      "leaves",
      "Çfarë përfaqësojnë gjethet në pemën Merkle?",
      ["Hash-et e të dhënave hyrëse", "Çelësat privatë", "Tarifat e transaksioneve"],
      0,
    ),
    question(
      "lab-6",
      "root",
      "Për çfarë shërben Merkle root?",
      [
        "Për të matur gas-in",
        "Për të përmbledhur dhe verifikuar të dhënat e pemës",
        "Për të nënshkruar transaksionin",
      ],
      1,
    ),
    question(
      "lab-6",
      "nonce",
      "Çfarë është nonce në provën e thjeshtë të mining-ut?",
      [
        "Një vlerë që provohet derisa hash-i të plotësojë kushtin",
        "Adresa e marrësit",
        "Hash-i përfundimtar",
      ],
      0,
    ),
  ],
  "lab-8": [
    question(
      "lab-8",
      "utxo",
      "Çfarë është një UTXO?",
      [
        "Një transaksion i pakonfirmuar",
        "Një dalje transaksioni e pashpenzuar",
        "Një lloj wallet-i",
      ],
      1,
    ),
    question(
      "lab-8",
      "change",
      "Ku shkon kusuri kur inputet e Bitcoin tejkalojnë shumën e dërguar dhe tarifën?",
      ["Kthehet si dalje e re te dërguesi", "Humbet gjithmonë", "Shkon te miner-i"],
      0,
    ),
    question(
      "lab-8",
      "fee",
      "Si llogaritet balanca e një transaksioni të vlefshëm Bitcoin?",
      ["Inputet = daljet + tarifa", "Inputet = daljet - tarifa", "Tarifa = të gjitha inputet"],
      0,
    ),
    question(
      "lab-8",
      "signature",
      "Çfarë provon nënshkrimi digjital ECDSA?",
      [
        "Se transaksioni është pa tarifë",
        "Se nënshkruesi zotëron çelësin privat përkatës",
        "Se blloku është minuar",
      ],
      1,
    ),
    question(
      "lab-8",
      "private-key",
      "Çfarë duhet bërë me çelësin privat?",
      [
        "Ta publikosh për verifikim",
        "Ta dërgosh te faucet-i",
        "Ta mbash sekret; verifikimi bëhet me çelësin publik",
      ],
      2,
    ),
  ],
  "lab-10": [
    question(
      "lab-10",
      "sepolia",
      "Çfarë është Sepolia?",
      ["Rrjeti kryesor i Ethereum", "Një testnet pa vlerë reale", "Një token ERC-20"],
      1,
    ),
    question(
      "lab-10",
      "explorer",
      "Ku kontrollojmë statusin dhe fushat e transaksionit Sepolia?",
      ["Në një block explorer si Etherscan Sepolia", "Në VS Code", "Në MetaMask settings"],
      0,
    ),
    question(
      "lab-10",
      "gas",
      "Çfarë mat gas-i?",
      [
        "Vlerën e ETH në wallet",
        "Numrin e blloqeve",
        "Punën llogaritëse të një veprimi në Ethereum",
      ],
      2,
    ),
    question(
      "lab-10",
      "eip1559",
      "Si përcaktohet tarifa efektive sipas EIP-1559?",
      [
        "Base fee plus priority fee, deri te max fee",
        "Vetëm max fee",
        "Vetëm numri i transaksioneve",
      ],
      0,
    ),
    question(
      "lab-10",
      "phrase",
      "Si duhet trajtuar një seed phrase e krijuar për mësim?",
      [
        "Dërgoje te ligjëruesi",
        "Mos e ndaj dhe mos e përdor me fonde reale",
        "Ruaje në kodin e projektit",
      ],
      1,
    ),
  ],
  "lab-12": [
    question(
      "lab-12",
      "compile",
      "Çfarë kontrollon hapi Compile në Remix?",
      ["Sintaksën dhe përgatit kodin për deploy", "Saldoja në wallet", "Hash-in e bllokut"],
      0,
    ),
    question(
      "lab-12",
      "vm",
      "Çfarë është Remix VM?",
      ["Rrjet publik me ETH real", "Një mjedis lokal simulimi", "Një block explorer"],
      1,
    ),
    question(
      "lab-12",
      "state",
      "Ku ruhet vlera e SimpleStorage pas thirrjes set(42)?",
      ["Në gjendjen e kontratës", "Vetëm në shfletues", "Në calldata e thirrjes get"],
      0,
    ),
    question(
      "lab-12",
      "view",
      "Çfarë karakterizon zakonisht një funksion Solidity view?",
      ["Ndryshon gjendjen e kontratës", "Lexon gjendjen pa e ndryshuar", "Nis një deploy"],
      1,
    ),
    question(
      "lab-12",
      "selector",
      "Çfarë paraqet function selector në calldata EVM?",
      [
        "4 bajtet e para të Keccak-256 të firmës së funksionit",
        "Adresën e deployer-it",
        "Hash-in e bllokut",
      ],
      0,
    ),
  ],
  "lab-14": [
    question(
      "lab-14",
      "escrow",
      "Pse përdoret një kontratë Escrow?",
      [
        "Për të mbajtur fondet derisa të plotësohen kushtet",
        "Për të minuar tokena",
        "Për të ruajtur fjalëkalime",
      ],
      0,
    ),
    question(
      "lab-14",
      "buyer",
      "Në ushtrimin e Escrow, kush autorizohet të lirojë pagesën?",
      ["Çdo adresë", "Blerësi, sipas rregullit të kontratës", "Vetëm miner-i"],
      1,
    ),
    question(
      "lab-14",
      "state",
      "Pse një Escrow duhet të kontrollojë gjendjen para çdo veprimi?",
      [
        "Për të mos lejuar kalime të pavlefshme ose të përsëritura",
        "Për të ulur numrin e adresave",
        "Për ta fshehur kodin",
      ],
      0,
    ),
    question(
      "lab-14",
      "events",
      "Për çfarë shërbejnë events në smart contract?",
      [
        "Për të regjistruar sinjale të lexueshme nga aplikacionet",
        "Për të ndryshuar çelësin privat",
        "Për të anuluar gas-in",
      ],
      0,
    ),
    question(
      "lab-14",
      "role",
      "Çfarë demonstron testi me llogarinë e gabuar?",
      ["Kontrollin e qasjes sipas rolit", "Konfirmimin e bllokut", "Krijimin e tokenit"],
      0,
    ),
  ],
  "lab-16": [
    question(
      "lab-16",
      "erc20",
      "Çfarë standardizon ERC-20?",
      ["Tokenët e këmbyeshëm në Ethereum", "NFT-të vetëm", "Blloqet e Bitcoin"],
      0,
    ),
    question(
      "lab-16",
      "decimals",
      "Çfarë përcakton decimals në një token ERC-20?",
      ["Si shfaqen njësitë e tokenit", "Kush mund ta lexojë kodin", "Sa blloqe ka rrjeti"],
      0,
    ),
    question(
      "lab-16",
      "testnet",
      "Pse deploy-ohet fillimisht në Remix VM ose Sepolia?",
      [
        "Për të provuar pa përdorur fonde reale",
        "Për të fshehur kontratën",
        "Për të anashkaluar wallet-in",
      ],
      0,
    ),
    question(
      "lab-16",
      "address",
      "Cila adresë futet në MetaMask për të importuar tokenin?",
      ["Adresa e kontratës së tokenit", "Adresa e faucet-it", "Adresa e block explorer-it"],
      0,
    ),
    question(
      "lab-16",
      "verification",
      "Çfarë duhet kontrolluar para se të konfirmosh deploy?",
      [
        "Që rrjeti dhe detajet e kontratës janë ato të testimit",
        "Që ke zgjedhur Mainnet",
        "Që seed phrase është kopjuar në Remix",
      ],
      0,
    ),
  ],
};
