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
  // --- Fiche détaillée des éditions physiques ---
  synopsis?: string;         // Résumé long affiché sur la page du livre
  extras?: string[];         // Ce que contient l'édition (bonus, poster...)
  dimensions?: string;       // Ex : "17 x 24 cm"
  binding?: string;          // Reliure : "Broché", "Relié (couverture rigide)"...
  language?: string;         // Langue
  releaseDate?: string;      // Date de sortie (texte libre)
  preview?: string[];        // Pages d'extrait à feuilleter (images)
  // --- Fiche détaillée des autres produits (fond sombre) ---
  brand?: string;            // Marque
  highlights?: string[];     // Points forts affichés près du prix
  specs?: [string, string][]; // Caractéristiques techniques : [libellé, valeur]
  warranty?: string;         // Garantie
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
    image: "/assets/macbook_image.png",
    tag: "Best-seller",
    inStock: true,
    brand: "Apple",
    warranty: "Garantie 12 mois",
    highlights: ["Puce Apple M2 ultra-rapide", "Écran Liquid Retina 13,6 pouces", "Jusqu'à 18 h d'autonomie", "Design fin et silencieux (sans ventilateur)"],
    specs: [["Processeur", "Apple M2"], ["Écran", "13,6\" Liquid Retina"], ["Mémoire", "8 Go"], ["Stockage", "256 Go SSD"], ["Autonomie", "Jusqu'à 18 h"], ["Système", "macOS"]],
  },
  {
    id: "prod_002",
    name: "Asus ZenBook Pro 14",
    description: "Ultraportable performant avec écran OLED. Pensé pour la productivité extrême et la création de contenu.",
    price: 850000,
    formattedPrice: "850 000",
    category: "Ordinateurs",
    image: "/assets/asus_laptop_image.png",
    inStock: true,
    brand: "Asus",
    warranty: "Garantie 12 mois",
    highlights: ["Écran OLED aux couleurs éclatantes", "Pensé pour la création de contenu", "Format ultraportable 14 pouces"],
    specs: [["Écran", "14\" OLED"], ["Usage", "Productivité & création"], ["Format", "Ultraportable"], ["Système", "Windows 11"]],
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
    inStock: true,
    brand: "Sony",
    warranty: "Garantie 12 mois",
    highlights: ["Chargements ultra-rapides grâce au SSD", "Jeux en 4K avec ray tracing", "Manette DualSense : retour haptique et gâchettes adaptatives"],
    specs: [["Stockage", "SSD 825 Go"], ["Résolution", "Jusqu'à 4K"], ["Manette", "DualSense incluse"], ["Lecteur", "Disque Blu-ray Ultra HD"]],
  },
  {
    id: "prod_004",
    name: "Samsung Galaxy S23 Ultra",
    description: "Smartphone premium avec appareil photo 200 Mpx, processeur Snapdragon ultra-rapide et écran Dynamic AMOLED.",
    price: 680000,
    formattedPrice: "680 000",
    category: "Smartphones",
    image: "/assets/samsung_s23phone_image.png",
    inStock: true,
    brand: "Samsung",
    warranty: "Garantie 12 mois",
    highlights: ["Appareil photo 200 Mpx", "Écran Dynamic AMOLED 6,8\" 120 Hz", "Stylet S Pen intégré", "Batterie 5 000 mAh"],
    specs: [["Écran", "6,8\" Dynamic AMOLED 2X"], ["Appareil photo", "200 Mpx"], ["Batterie", "5 000 mAh"], ["Stylet", "S Pen intégré"], ["Réseau", "5G"]],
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
    inStock: true,
    brand: "Apple",
    warranty: "Garantie 12 mois",
    highlights: ["Réduction de bruit active", "Audio spatial personnalisé", "Mode Transparence adaptatif"],
    specs: [["Type", "Écouteurs intra-auriculaires"], ["Réduction de bruit", "Active"], ["Connexion", "Bluetooth"], ["Boîtier", "De charge inclus"]],
  },
  {
    id: "prod_006",
    name: "Bose QuietComfort 45",
    description: "Casque circum-auriculaire offrant le silence absolu, un confort premium et un son pur de très haute fidélité.",
    price: 245000,
    formattedPrice: "245 000",
    category: "Audio",
    image: "/assets/bose_headphone_image.png",
    inStock: true,
    brand: "Bose",
    warranty: "Garantie 12 mois",
    highlights: ["Silence total grâce à la réduction de bruit", "Confort premium pour de longues écoutes", "Jusqu'à 24 h d'autonomie"],
    specs: [["Type", "Casque circum-auriculaire"], ["Réduction de bruit", "Active"], ["Autonomie", "Jusqu'à 24 h"], ["Connexion", "Bluetooth"]],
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
    inStock: true,
    brand: "Bose",
    warranty: "Garantie 12 mois",
    highlights: ["11 niveaux de réduction de bruit", "Micros pour des appels d'une clarté parfaite", "Arceau en acier inoxydable"],
    specs: [["Type", "Casque circum-auriculaire"], ["Réduction de bruit", "11 niveaux"], ["Autonomie", "Jusqu'à 20 h"], ["Connexion", "Bluetooth"]],
  },
  {
    id: "prod_008",
    name: "Sony WF-1000XM5",
    description: "Écouteurs intra-auriculaires compacts dotés de la meilleure réduction de bruit du marché et d'un son Haute Résolution.",
    price: 195000,
    formattedPrice: "195 000",
    category: "Audio",
    image: "/assets/sony_airbuds_image.png",
    inStock: true,
    brand: "Sony",
    warranty: "Garantie 12 mois",
    highlights: ["Réduction de bruit de référence", "Son Haute Résolution", "Format compact et léger"],
    specs: [["Type", "Écouteurs intra-auriculaires"], ["Réduction de bruit", "Active"], ["Audio", "Haute Résolution"], ["Connexion", "Bluetooth"]],
  },
  {
    id: "prod_009",
    name: "JBL Charge 5",
    description: "Enceinte Bluetooth ultra-robuste et étanche. Offre un son JBL Original Pro puissant avec 20 heures d'autonomie.",
    price: 125000,
    formattedPrice: "125 000",
    category: "Audio",
    image: "/assets/jbl_soundbox_image.png",
    inStock: true,
    brand: "JBL",
    warranty: "Garantie 12 mois",
    highlights: ["Son JBL Original Pro puissant", "Étanche à l'eau et à la poussière (IP67)", "Jusqu'à 20 h d'autonomie", "Recharge vos appareils (Powerbank)"],
    specs: [["Type", "Enceinte Bluetooth portable"], ["Étanchéité", "IP67"], ["Autonomie", "Jusqu'à 20 h"], ["Bonus", "Fonction Powerbank"]],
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
    inStock: true,
    brand: "Garmin",
    warranty: "Garantie 12 mois",
    highlights: ["Écran AMOLED ultra-lumineux", "GPS intégré et coaching sportif", "Suivi avancé de la santé et du sommeil"],
    specs: [["Écran", "AMOLED"], ["GPS", "Intégré"], ["Suivi", "Cardio, sommeil, stress"], ["Compatibilité", "Android & iOS"]],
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
    synopsis: "Au XIIIe siècle, un enfant que l'on disait condamné à ne jamais marcher se relève pour devenir le plus grand roi du Mandé. Exil, trahisons, magie et batailles : redécouvrez l'épopée de Soundiata Keïta, fondateur de l'Empire du Mali, dans une adaptation en couleurs fidèle à la tradition des griots.",
    extras: ["Chapitres 1 à 12 en couleurs", "Carte illustrée de l'Empire du Mandé", "Lexique des personnages"],
    dimensions: "17 x 24 cm",
    binding: "Broché",
    releaseDate: "2026",
    language: "Français",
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
    synopsis: "Laura écrit des scénarios de romance… sans jamais avoir été amoureuse. Le jour où le nouveau stagiaire du studio commence à vivre exactement les scènes qu'elle imagine, la frontière entre fiction et réalité devient très floue. Une comédie romantique pétillante, à lire d'une traite.",
    extras: ["Chapitres 1 à 10", "Illustration bonus inédite", "Marque-page offert"],
    dimensions: "17 x 24 cm",
    binding: "Broché",
    releaseDate: "2026",
    language: "Français",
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
    synopsis: "Quand le trône devient un champ de bataille, chaque alliance a un prix. Ce coffret réunit l'intégralité du premier arc de Guerre au pouvoir : complots de palais, guerriers légendaires et un final qui a marqué tous les lecteurs de Toon.",
    extras: ["3 volumes réunis dans un coffret rigide", "Artbook de 24 pages", "Poster A3 exclusif", "Tirage limité et numéroté"],
    dimensions: "18 x 26 cm",
    binding: "Coffret rigide",
    releaseDate: "2026",
    language: "Français",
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
    synopsis: "Une rencontre au détour d'une rue, un regard qui change tout. Une belle rencontre raconte avec douceur la naissance d'un amour entre deux jeunes que tout oppose. Le webtoon original de K. Fayssal, enfin en version papier.",
    extras: ["Épisodes 1 à 15", "Couverture exclusive Toon", "Mot de l'auteur"],
    dimensions: "17 x 24 cm",
    binding: "Broché",
    releaseDate: "2026",
    preview: ["/images/belle-rencontre-epi1/1.jpg", "/images/belle-rencontre-epi1/2.jpg", "/images/belle-rencontre-epi1/3.jpg", "/images/belle-rencontre-epi1/4.jpg"],
    language: "Français",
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
    synopsis: "Dans un village où toutes les ethnies vivent ensemble, une menace venue de l'extérieur pousse quatre amis à partir à l'aventure. Humour, action et valeurs de solidarité dans un récit haletant pour toute la famille.",
    extras: ["Chapitres 1 à 12", "Carte du village en double page"],
    dimensions: "17 x 24 cm",
    binding: "Broché",
    releaseDate: "2026",
    language: "Français",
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
    synopsis: "Trahie par ceux qu'elle aimait, elle a tout perdu. Mais la Queen ne s'avoue jamais vaincue. Plongez dans le parcours d'une héroïne déterminée, entre business, famille et vengeance.",
    extras: ["Chapitres 1 à 11", "Galerie de looks de la Queen"],
    dimensions: "17 x 24 cm",
    binding: "Broché",
    releaseDate: "2026",
    language: "Français",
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
    synopsis: "Des premiers Nakomsé à la cour du Mogho Naaba, revivez les légendes fondatrices du royaume Mossi. Une BD historique richement documentée, idéale pour transmettre notre histoire aux plus jeunes.",
    extras: ["Chapitres 1 à 12", "Dossier historique illustré de 8 pages"],
    dimensions: "17 x 24 cm",
    binding: "Broché",
    releaseDate: "2026",
    language: "Français",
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
    synopsis: "Sali n'a que seize ans quand sa vie bascule. Un drame bouleversant et plein d'espoir, présenté ici dans une édition collector à couverture rigide.",
    extras: ["Couverture rigide", "Carnet de croquis de 16 pages", "Ex-libris signé"],
    dimensions: "18 x 26 cm",
    binding: "Relié (couverture rigide)",
    releaseDate: "2026",
    language: "Français",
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

/** Lien vers la page d'un produit : les livres ont leur propre page "Éditions physiques" */
export function productHref(p: Pick<Product, "id" | "type">): string {
  return p.type === "book" ? `/shop/editions/${p.id}` : `/shop/produit/${p.id}`;
}
