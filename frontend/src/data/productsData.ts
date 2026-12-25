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
  // --- Vente directe par WhatsApp (snacks, boissons, fait maison) ---
  sellerName?: string;       // Prénom de la vendeuse
  sellerWhatsapp?: string;   // Numéro avec indicatif (chiffres) : le produit ne passe pas par le panier
  unit?: string;             // « le lot de 4 », « la bouteille de 50 cl »
  // --- Sections de la page boutique (gérées dans l'admin) ---
  inTrending?: boolean;      // « Nouveautés & Tendances »
  inSelection?: boolean;     // « Notre Sélection »
}

// 2. DONNÉES LOCALES DE SECOURS
// Les vrais produits sont gérés dans l'admin (backend). Ces données servent seulement
// quand le backend n'est pas configuré (NEXT_PUBLIC_API_URL vide).
export const PRODUCTS_DATA: Product[] = [
  {
    id: "prod_001",
    name: "MacBook Air M2",
    description: "La puce M2 d'Apple dans un design incroyablement fin. Puissance et autonomie exceptionnelles pour les professionnels.",
    price: 950000,
    formattedPrice: "950 000",
    category: "Électronique",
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
    category: "Électronique",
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
    category: "Jeux & Fun",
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
    category: "Électronique",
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
    category: "Électronique",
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
    category: "Électronique",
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
    category: "Électronique",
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
    category: "Électronique",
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
    category: "Électronique",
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
    category: "Accessoires",
    image: "/assets/venu_watch_image.png",
    tag: "Santé",
    inStock: true,
    brand: "Garmin",
    warranty: "Garantie 12 mois",
    highlights: ["Écran AMOLED ultra-lumineux", "GPS intégré et coaching sportif", "Suivi avancé de la santé et du sommeil"],
    specs: [["Écran", "AMOLED"], ["GPS", "Intégré"], ["Suivi", "Cardio, sommeil, stress"], ["Compatibilité", "Android & iOS"]],
  }
];

// 3. OUTILS UTILES POUR TOUTE LA BOUTIQUE
// NB : les Éditions physiques (livres) sont archivées dans _archive/editions-physiques
export const ALL_PRODUCTS: Product[] = [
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

/** Recherche dans les produits de la boutique (nom, marque, catégorie, description) */
export function searchProducts(query: string): Product[] {
  const q = normalizeText(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  return ALL_PRODUCTS.filter((p) => {
    const haystack = normalizeText(`${p.name} ${p.brand ?? ""} ${p.category} ${p.description}`);
    return words.every((w) => haystack.includes(w));
  });
}

// Frais de livraison (modifiable ici)
export const DELIVERY_FEE = 1500;
export const FREE_DELIVERY_FROM = 50000; // Livraison offerte à partir de ce montant

/** Lien vers la page d'un produit */
export function productHref(p: Pick<Product, "id">): string {
  return `/shop/produit/${p.id}`;
}

/** Produit vendu directement par WhatsApp (pas de panier) */
export const isWhatsappProduct = (p: Pick<Product, "sellerWhatsapp">) => !!p.sellerWhatsapp;

/** Lien WhatsApp vers la vendeuse, avec la commande déjà écrite */
export function whatsappOrderLink(p: Product, qty = 1): string {
  const hello = p.sellerName ? `Bonjour ${p.sellerName}` : "Bonjour";
  const what = `${qty > 1 ? `${qty} × ` : ""}${p.name}${p.unit ? ` (${p.unit})` : ""}`;
  const text = `${hello}, je voudrais commander : ${what} à ${formatPrice(p.price * qty)}. Je vous ai trouvée sur Talen Shop.`;
  return `https://wa.me/${p.sellerWhatsapp}?text=${encodeURIComponent(text)}`;
}
