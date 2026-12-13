// Fichier : src/assets/data/productsData.ts (ou le chemin qui te convient)

// 1. DÉFINITION DU TYPE (Très important en Fintech pour éviter les erreurs)
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number; // En format numérique pour faciliter les calculs (ex: panier)
  formattedPrice: string; // Prêt à l'affichage
  category: string;
  image: string;
  tag?: string; // Tag optionnel (Nouveau, Promo, etc.)
  inStock: boolean;
  // --- Champs ajoutés pour la boutique (optionnels) ---
  type?: "book" | "product"; // "book" = Édition physique (BD), "product" = autre article
  author?: string;           // Auteur (livres uniquement)
  edition?: string;          // Ex : "Édition Standard", "Coffret Collector"
  pages?: number;            // Nombre de pages (livres)
  seriesId?: string;         // Lien vers la série webtoon correspondante
}

// 2. BASE DE DONNÉES FICTIVE (Mock Data)
export const PRODUCTS_DATA: Product[] = [
  {
    id: "prod_001",
    name: "MacBook Air M2",
    description: "La puce M2 d'Apple dans un design incroyablement fin. Puissance et autonomie exceptionnelles pour les professionnels.",
    price: 950000,
    formattedPrice: "950 000",
    category: "Ordinateurs",
    image: "/assets/asus_laptop_image.png", // Remplacer par macbook_image.png si besoin
    tag: "Best-seller",
    inStock: true
  },
  {
    id: "prod_002",
    name: "Asus ZenBook Pro 14",
    description: "Ultraportable performant avec écran OLED. Pensé pour la productivité extrême et la création de contenu.",
    price: 850000,
    formattedPrice: "850 000",
    category: "Ordinateurs",
    image: "/assets/asus_laptop_image.png",
    inStock: true
  },
  {
    id: "prod_003",
    name: "Sony PlayStation 5",
    description: "Console next-gen avec chargement ultra-rapide, retour haptique immersif et graphismes 4K époustouflants.",
    price: 420000,
    formattedPrice: "420 000",
    category: "Gaming",
    image: "/assets/playstation_image.png",
    tag: "Tendance",
    inStock: true
  },
  {
    id: "prod_004",
    name: "Samsung Galaxy S23 Ultra",
    description: "Smartphone premium avec appareil photo 200 Mpx, processeur Snapdragon ultra-rapide et écran Dynamic AMOLED.",
    price: 680000,
    formattedPrice: "680 000",
    category: "Smartphones",
    image: "/assets/samsung_s23phone_image.png",
    inStock: true
  },
  {
    id: "prod_005",
    name: "Apple AirPods Pro 2",
    description: "Écouteurs sans fil avec réduction de bruit active intelligente et Audio Spatial pour une immersion totale.",
    price: 185000,
    formattedPrice: "185 000",
    category: "Audio",
    image: "/assets/apple_earphone_image.png",
    tag: "Nouveau",
    inStock: true
  },
  {
    id: "prod_006",
    name: "Bose QuietComfort 45",
    description: "Casque circum-auriculaire offrant le silence absolu, un confort premium et un son pur de très haute fidélité.",
    price: 245000,
    formattedPrice: "245 000",
    category: "Audio",
    image: "/assets/bose_headphone_image.png",
    inStock: true
  },
  {
    id: "prod_007",
    name: "Bose Noise Cancelling 700",
    description: "Design épuré en acier inoxydable avec des microphones révolutionnaires pour des appels vocaux d'une clarté inégalée.",
    price: 275000,
    formattedPrice: "275 000",
    category: "Audio",
    image: "/assets/bose_headphone_image.png",
    tag: "Premium",
    inStock: true
  },
  {
    id: "prod_008",
    name: "Sony WF-1000XM5",
    description: "Écouteurs intra-auriculaires compacts dotés de la meilleure réduction de bruit du marché et d'un son Haute Résolution.",
    price: 195000,
    formattedPrice: "195 000",
    category: "Audio",
    image: "/assets/sony_airbuds_image.png",
    inStock: true
  },
  {
    id: "prod_009",
    name: "JBL Charge 5",
    description: "Enceinte Bluetooth ultra-robuste et étanche. Offre un son JBL Original Pro puissant avec 20 heures d'autonomie.",
    price: 125000,
    formattedPrice: "125 000",
    category: "Audio",
    image: "/assets/jbl_soundbox_image.png",
    inStock: true
  },
  {
    id: "prod_010",
    name: "Garmin Venu 3",
    description: "Montre connectée GPS élégante avec suivi avancé de la santé, coaching sportif et écran AMOLED ultra-lumineux.",
    price: 285000,
    formattedPrice: "285 000",
    category: "Wearables",
    image: "/assets/venu_watch_image.png",
    tag: "Santé",
    inStock: true
  }
];

// 3. ÉDITIONS PHYSIQUES (BANDES DESSINÉES)
// Pour ajouter un livre : copie un bloc, change l'id (unique) et les infos.
export const BOOKS_DATA: Product[] = [
  {
    id: "book_001",
    type: "book",
    name: "La légende du roi Soundiata - Tome 1",
    description: "L'épopée fondatrice de l'Empire du Mandé. Une édition richement illustrée qui retrace l'enfance et l'ascension du roi Soundiata Keïta.",
    price: 15000,
    formattedPrice: "15 000",
    category: "BD",
    edition: "Édition Standard",
    author: "O. Moussa",
    pages: 128,
    seriesId: "roi-soundiata",
    image: "/imagesDB/covers/roi-soundiata.jpg",
    tag: "Nouveau",
    inStock: true,
  },
  {
    id: "book_002",
    type: "book",
    name: "Love Script - Tome 1",
    description: "Comédie romantique. Quand le destin s'en mêle, l'amour n'est jamais loin. Le premier tome de la série culte en version papier.",
    price: 12500,
    formattedPrice: "12 500",
    category: "BD",
    edition: "Édition Standard",
    author: "Kabore Laura",
    pages: 112,
    seriesId: "love-script",
    image: "/imagesDB/covers/love-script.jpg",
    tag: "Best-Seller",
    inStock: true,
  },
  {
    id: "book_003",
    type: "book",
    name: "Guerre au pouvoir - Intégrale",
    description: "Le coffret collector ultime contenant l'intégralité du premier arc narratif, avec des illustrations inédites.",
    price: 45000,
    formattedPrice: "45 000",
    category: "BD",
    edition: "Coffret Collector",
    author: "K. Idriss",
    pages: 420,
    seriesId: "guerre-pouvoir",
    image: "/imagesDB/covers/guerre-pouvoir.jpg",
    tag: "Édition Limitée",
    inStock: true,
  },
  {
    id: "book_004",
    type: "book",
    name: "Une belle rencontre - Tome 1",
    description: "Deux destins qui se croisent par hasard. Une romance tendre et lumineuse, enfin disponible en édition papier.",
    price: 12500,
    formattedPrice: "12 500",
    category: "BD",
    edition: "Édition Standard",
    author: "K. Fayssal",
    pages: 120,
    seriesId: "une-belle-rencontre",
    image: "/imagesDB/covers/une-belle-rencontre.jpg",
    tag: "Original",
    inStock: true,
  },
  {
    id: "book_005",
    type: "book",
    name: "Le village sans frontière - Tome 1",
    description: "Aventure et action au cœur d'un village pas comme les autres. Un récit haletant pour toute la famille.",
    price: 14000,
    formattedPrice: "14 000",
    category: "BD",
    edition: "Édition Standard",
    author: "K. Fayssal",
    pages: 136,
    seriesId: "village-sans-frontiere",
    image: "/imagesDB/covers/village-sans-frontiere.jpg",
    inStock: true,
  },
  {
    id: "book_006",
    type: "book",
    name: "La Queen - Tome 1",
    description: "Elle a tout perdu, elle va tout reprendre. Le portrait d'une héroïne forte et inoubliable.",
    price: 13000,
    formattedPrice: "13 000",
    category: "BD",
    edition: "Édition Standard",
    author: "O. Djamii",
    pages: 118,
    seriesId: "la-queen",
    image: "/imagesDB/covers/la-queen.jpg",
    inStock: true,
  },
  {
    id: "book_007",
    type: "book",
    name: "Le royaume Mossi - Tome 1",
    description: "Plongez dans l'histoire et les légendes du royaume Mossi, dans une BD historique richement documentée.",
    price: 16000,
    formattedPrice: "16 000",
    category: "BD",
    edition: "Édition Standard",
    author: "N. Sato",
    pages: 144,
    seriesId: "royaume-mossi",
    image: "/imagesDB/covers/royaume-mossi.jpg",
    tag: "Nouveau",
    inStock: true,
  },
  {
    id: "book_008",
    type: "book",
    name: "Sali - Édition Collector",
    description: "Le drame bouleversant de Sali dans une édition collector avec couverture rigide et carnet de croquis.",
    price: 25000,
    formattedPrice: "25 000",
    category: "BD",
    edition: "Édition Collector",
    author: "O. Djamii",
    pages: 160,
    seriesId: "sali",
    image: "/imagesDB/covers/sali.jpg",
    inStock: false,
  },
];

// 4. OUTILS UTILES POUR TOUTE LA BOUTIQUE
export const ALL_PRODUCTS: Product[] = [
  ...BOOKS_DATA,
  ...PRODUCTS_DATA.map((p) => ({ ...p, type: p.type ?? ("product" as const) })),
];

export function getProductById(id: string): Product | undefined {
  return ALL_PRODUCTS.find((p) => p.id === id);
}

/** Formate un nombre en prix lisible : 15000 -> "15 000 FCFA" */
export function formatPrice(value: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(value).replace(/\u202f|\u00a0/g, " ")} FCFA`;
}

/** Normalise un texte pour la recherche (minuscules, sans accents) */
export function normalizeText(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

/** Recherche dans les livres (titre, auteur, édition, description) */
export function searchBooks(query: string): Product[] {
  const q = normalizeText(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  return BOOKS_DATA.filter((b) => {
    const haystack = normalizeText(`${b.name} ${b.author ?? ""} ${b.edition ?? ""} ${b.description}`);
    return words.every((w) => haystack.includes(w));
  });
}

// Frais de livraison (modifiable ici)
export const DELIVERY_FEE = 1500;
export const FREE_DELIVERY_FROM = 50000; // Livraison offerte à partir de ce montant
