import { CartItem, CategoryMeta, Lang, Product } from '../types/store';

export const STORE_INFO = {
  brand: 'ZAAFAR MART',
  logo: '/assets/aistudio/logo_0424a25f.jpg',
  heroImage: '/assets/stitch/images/prod_spinach.jpg',
  address: '8/361, Shrinagar, Pitchampalayam Pudur, Tiruppur, Tamil Nadu 641603',
  whatsappDisplay: '+91 6383669659',
  whatsappDigits: '916383669659',
  defaultGps: '',
  freeDeliveryThreshold: 1000,
  deliveryFee: 40,
} as const;

export const IMAGE_PRESETS = [
  { label: 'Fresh Spinach', path: '/assets/stitch/images/prod_spinach.jpg' },
  { label: 'Carrots', path: '/assets/stitch/images/prod_carrots.jpg' },
  { label: 'Tomatoes', path: '/assets/stitch/images/prod_tomatoes.jpg' },
  { label: 'Onions', path: '/assets/stitch/images/prod_onion.jpg' },
  { label: 'Apples', path: '/assets/stitch/images/prod_apples.jpg' },
  { label: 'Bananas', path: '/assets/stitch/images/prod_banana.jpg' },
  { label: 'Rice', path: '/assets/stitch/images/prod_rice.jpg' },
  { label: 'Toor Dal', path: '/assets/stitch/images/prod_toor_dal.jpg' },
  { label: 'Fresh Milk', path: '/assets/stitch/images/prod_milk.jpg' },
] as const;

export const CATEGORIES: CategoryMeta[] = [
  { id: 'vegetables', img: '/assets/stitch/images/prod_carrots.jpg', labelKey: 'catVeg' },
  { id: 'fruits', img: '/assets/stitch/images/prod_apples.jpg', labelKey: 'catFruits' },
  { id: 'staples', img: '/assets/stitch/images/prod_toor_dal.jpg', labelKey: 'catStaples' },
  { id: 'dairy', img: '/assets/stitch/images/prod_milk.jpg', labelKey: 'catDairy' },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'carrot',
    cat: 'vegetables',
    unit: 'kg',
    price: 70,
    stock: true,
    hidden: false,
    img: '/assets/stitch/images/prod_carrots.jpg',
    names: { en: 'Carrot', ta: 'கேரட்', hi: 'गाजर' },
  },
  {
    id: 'tomato',
    cat: 'vegetables',
    unit: 'kg',
    price: 40,
    stock: true,
    hidden: false,
    img: '/assets/stitch/images/prod_tomatoes.jpg',
    names: { en: 'Tomato', ta: 'தக்காளி', hi: 'टमाटर' },
  },
  {
    id: 'onion',
    cat: 'vegetables',
    unit: 'kg',
    price: 50,
    stock: true,
    hidden: false,
    img: '/assets/stitch/images/prod_onion.jpg',
    names: { en: 'Onion', ta: 'வெங்காயம்', hi: 'प्याज' },
  },
  {
    id: 'apple',
    cat: 'fruits',
    unit: 'kg',
    price: 180,
    stock: true,
    hidden: false,
    img: '/assets/stitch/images/prod_apples.jpg',
    names: { en: 'Apple', ta: 'ஆப்பிள்', hi: 'सेब' },
  },
  {
    id: 'banana',
    cat: 'fruits',
    unit: 'kg',
    price: 60,
    stock: true,
    hidden: false,
    img: '/assets/stitch/images/prod_banana.jpg',
    names: { en: 'Banana', ta: 'வாழைப்பழம்', hi: 'केला' },
  },
  {
    id: 'rice',
    cat: 'staples',
    unit: 'kg',
    price: 60,
    stock: true,
    hidden: false,
    img: '/assets/stitch/images/prod_rice.jpg',
    names: { en: 'Rice', ta: 'அரிசி', hi: 'चावल' },
  },
  {
    id: 'toor_dal',
    cat: 'staples',
    unit: 'kg',
    price: 150,
    stock: false,
    hidden: false,
    img: '/assets/stitch/images/prod_toor_dal.jpg',
    names: { en: 'Toor Dal', ta: 'துவரம் பருப்பு', hi: 'तूर दाल' },
  },
  {
    id: 'milk',
    cat: 'dairy',
    unit: 'piece',
    price: 30,
    stock: true,
    hidden: false,
    img: '/assets/stitch/images/prod_milk.jpg',
    names: { en: 'Fresh Milk', ta: 'பசும்பால்', hi: 'ताजा दूध' },
  },
];

// First-time visitors always start with an empty cart.
export const INITIAL_CART: CartItem[] = [];

export interface Dictionary {
  ruleOrder: string;
  ruleOrderShort: string;
  ruleDelivery: string;
  ruleDeliveryShort: string;
  ruleCod: string;
  ruleCodShort: string;
  ruleFree: string;
  ruleFreeShort: string;
  brandLoc: string;
  navHome: string;
  navShop: string;
  navCategories: string;
  navOffers: string;
  navContact: string;
  heroTagline: string;
  heroTitle1: string;
  heroTitle2: string;
  heroSubtitle: string;
  shopNow: string;
  viewCartBtn: string;
  badge247: string;
  badgeSatSun: string;
  badgeCod: string;
  freeSealTop: string;
  catHeading: string;
  catSub: string;
  catAll: string;
  catVeg: string;
  catFruits: string;
  catStaples: string;
  catDairy: string;
  itemSingular: string;
  itemPlural: string;
  catalogHeading: string;
  catalogSub: string;
  calcBadge: string;
  whyHeading: string;
  why1Title: string;
  why1Desc: string;
  why2Title: string;
  why2Desc: string;
  why3Title: string;
  why3Desc: string;
  why4Title: string;
  why4Desc: string;
  footerDetails: string;
  footerSchedule: string;
  footerPayment: string;
  adminLink: string;
  cartTitle: string;
  billSubtotal: string;
  billDelivery: string;
  billTotal: string;
  checkoutTitle: string;
  lblName: string;
  lblAddress: string;
  lblGps: string;
  btnGps: string;
  lblNote: string;
  btnWhatsapp: string;
  whatsappCheckoutShort: string;
  inStock: string;
  outStock: string;
  addToCart: string;
  searchPlaceholder: string;
  noProductsFound: string;
  resetFilters: string;
  emptyCartTitle: string;
  emptyCartDesc: string;
  freeLabel: string;
  unlockedFree: string;
  addMoreForFree: (amount: number) => string;
  deliverySuffix: string;
  orderReadyTitle: string;
  orderReadyDesc: string;
  openWhatsappBtn: string;
  copyMessageBtn: string;
  copiedLabel: string;
  buyNowBtn: string;
  buyShort: string;
  swipeHint: string;
  addedToast: (name: string, qtyLabel: string) => string;
  gpsLocating: string;
  gpsDetected: string;
  gpsClear: string;
  gpsRetry: string;
  gpsUnsupported: string;
  gpsDenied: string;
  gpsUnavailable: string;
  gpsTimeout: string;
}

export const I18N: Record<Lang, Dictionary> = {
  en: {
    ruleOrder: 'Ordering Available 24/7',
    ruleOrderShort: '24/7 Orders',
    ruleDelivery: 'Delivery: Saturday & Sunday Only',
    ruleDeliveryShort: 'Sat & Sun Delivery',
    ruleCod: 'Cash on Delivery Only',
    ruleCodShort: 'COD Only',
    ruleFree: 'FREE Delivery on Orders ₹1,000+',
    ruleFreeShort: 'FREE ₹1,000+',
    brandLoc: 'Pitchampalayam Pudur, Tiruppur',
    navHome: 'Home',
    navShop: 'Shop',
    navCategories: 'Categories',
    navOffers: 'Offers',
    navContact: 'Contact',
    heroTagline: 'Your Everyday Needs, Delivered with Care.',
    heroTitle1: 'Fresh Groceries.',
    heroTitle2: 'Home. Delivered.',
    heroSubtitle:
      'Your everyday needs, delivered with care across Pitchampalayam Pudur, Tiruppur — order 24/7 on WhatsApp.',
    shopNow: 'Shop Now',
    viewCartBtn: 'View Cart & Checkout',
    badge247: '24/7 Ordering',
    badgeSatSun: 'Sat–Sun Delivery',
    badgeCod: 'Cash on Delivery',
    freeSealTop: 'FREE DELIVERY',
    catHeading: 'Shop by Category',
    catSub: 'Tap a category to filter fresh produce, staples, and daily dairy.',
    catAll: 'All Items',
    catVeg: 'Vegetables',
    catFruits: 'Fruits',
    catStaples: 'Staples',
    catDairy: 'Dairy',
    itemSingular: 'item',
    itemPlural: 'items',
    catalogHeading: 'Fresh Groceries & Daily Staples',
    catalogSub: 'Select quick weights or type any custom g / kg or piece count — live price updates instantly.',
    calcBadge: 'Custom Weight & Qty Calculator',
    whyHeading: 'Why Choose ZAAFAR MART',
    why1Title: 'Handpicked Local Quality',
    why1Desc: 'Sourced fresh from trusted Tiruppur farms and wholesale mandis every weekend.',
    why2Title: 'Weekend Fresh Drops',
    why2Desc: 'Order anytime 24/7; we pack and deliver fresh every Saturday & Sunday.',
    why3Title: '₹40 Flat Delivery (<₹1,000)',
    why3Desc: 'Transparent ₹40 neighborhood delivery fee, or FREE on orders ₹1,000+.',
    why4Title: 'Easy WhatsApp Ordering',
    why4Desc: 'One-tap itemized WhatsApp checkout with Cash on Delivery at your doorstep.',
    footerDetails: 'Store & Delivery Info',
    footerSchedule: 'Order 24/7 · Delivery Sat & Sun',
    footerPayment: 'Cash on Delivery only',
    adminLink: 'Admin Panel',
    cartTitle: 'Your Cart & Checkout',
    billSubtotal: 'Subtotal',
    billDelivery: 'Delivery Charge',
    billTotal: 'Final Total',
    checkoutTitle: 'Delivery Details (Cash on Delivery)',
    lblName: 'Customer Name',
    lblAddress: 'Delivery Address',
    lblGps: 'Google Maps Location Link',
    btnGps: 'Share GPS',
    lblNote: 'Optional Suggestion / Note',
    btnWhatsapp: 'Send Order on WhatsApp (+91 6383669659)',
    whatsappCheckoutShort: 'WhatsApp Checkout',
    inStock: 'In Stock',
    outStock: 'Out of Stock',
    addToCart: 'Add to Cart',
    searchPlaceholder: 'Search products (e.g., Carrot, கேரட், गाजर, Milk)...',
    noProductsFound: 'No matching groceries found.',
    resetFilters: 'Show All Products',
    emptyCartTitle: 'Your cart is empty',
    emptyCartDesc: 'Add fresh vegetables, fruits, staples, or dairy to start your weekend order.',
    freeLabel: 'FREE',
    unlockedFree: 'Unlocked FREE weekend delivery!',
    addMoreForFree: (amt) => `Add ₹${amt} more for FREE delivery!`,
    deliverySuffix: 'delivery',
    orderReadyTitle: 'WhatsApp Order Ready',
    orderReadyDesc: 'Review your itemized message below and open WhatsApp to send it to +91 6383669659.',
    openWhatsappBtn: 'Open in WhatsApp',
    copyMessageBtn: 'Copy Order',
    copiedLabel: 'Copied!',
    buyNowBtn: 'Buy Now',
    buyShort: 'Buy',
    swipeHint: 'Swipe for more',
    addedToast: (name, qty) => `Added ${name} (${qty}) to cart`,
    gpsLocating: 'Locating…',
    gpsDetected: 'Location captured',
    gpsClear: 'Clear',
    gpsRetry: 'Retry GPS',
    gpsUnsupported: 'Geolocation is not supported in this browser. Paste a map link manually.',
    gpsDenied: 'Location permission denied. Allow location access in browser settings or paste a map link.',
    gpsUnavailable: 'Unable to determine your location right now. Try moving outdoors or paste a link.',
    gpsTimeout: 'Location request timed out. Please retry or enter your address manually.',
  },
  ta: {
    ruleOrder: '24/7 ஆர்டர் செய்யலாம்',
    ruleOrderShort: '24/7 ஆர்டர்',
    ruleDelivery: 'டெலிவரி: சனி & ஞாயிறு மட்டும்',
    ruleDeliveryShort: 'சனி & ஞாயிறு',
    ruleCod: 'பணம் டெலிவரியில் மட்டும் (COD)',
    ruleCodShort: 'COD மட்டும்',
    ruleFree: '₹1,000+ ஆர்டர்களுக்கு இலவச டெலிவரி',
    ruleFreeShort: 'இலவசம் ₹1,000+',
    brandLoc: 'பிச்சம்பாளையம் புதூர், திருப்பூர்',
    navHome: 'முகப்பு',
    navShop: 'கடை',
    navCategories: 'வகைகள்',
    navOffers: 'சலுகைகள்',
    navContact: 'தொடர்பு',
    heroTagline: 'உங்கள் அன்றாட தேவைகள், அக்கறையுடன் டெலிவரி.',
    heroTitle1: 'புதிய மளிகை.',
    heroTitle2: 'வீட்டு வாசலில்.',
    heroSubtitle: 'பிச்சம்பாளையம் புதூர், திருப்பூர் முழுவதும் — வாட்ஸ்அப்பில் 24/7 எளிதாக ஆர்டர் செய்யுங்கள்.',
    shopNow: 'இப்போது வாங்க',
    viewCartBtn: 'கூடை & ஆர்டர்',
    badge247: '24/7 ஆர்டர்',
    badgeSatSun: 'சனி–ஞாயிறு டெலிவரி',
    badgeCod: 'கேஷ் ஆன் டெலிவரி',
    freeSealTop: 'இலவச டெலிவரி',
    catHeading: 'வகை வாரியாக வாங்க',
    catSub: 'காய்கறிகள், பழங்கள், மளிகை மற்றும் பால் பொருட்களைத் தேர்ந்தெடுக்கவும்.',
    catAll: 'அனைத்தும்',
    catVeg: 'காய்கறிகள்',
    catFruits: 'பழங்கள்',
    catStaples: 'மளிகை',
    catDairy: 'பால் பொருட்கள்',
    itemSingular: 'பொருள்',
    itemPlural: 'பொருட்கள்',
    catalogHeading: 'புதிய காய்கறிகள் & மளிகை பொருட்கள்',
    catalogSub: 'விரும்பிய எடை (g / kg) அல்லது எண்ணிக்கையை உள்ளிட்டு உடனடி விலையைப் பாருங்கள்.',
    calcBadge: 'எடை & அளவு கணக்கீடு',
    whyHeading: 'ZAAFAR MART சிறப்புகள்',
    why1Title: 'தேர்ந்தெடுத்த தரம்',
    why1Desc: 'திருப்பூர் பண்ணைகள் மற்றும் சந்தைகளில் இருந்து நேரடியாக தேர்ந்தெடுக்கப்பட்டது.',
    why2Title: 'வார இறுதி டெலிவரி',
    why2Desc: '24/7 ஆர்டர் செய்யுங்கள்; சனி மற்றும் ஞாயிற்றுக்கிழமைகளில் டெலிவரி.',
    why3Title: '₹40 டெலிவரி (<₹1,000)',
    why3Desc: '₹1,000க்கு மேல் இலவச டெலிவரி; அதற்குக் கீழ் ₹40 மட்டும்.',
    why4Title: 'எளிய வாட்ஸ்அப் ஆர்டர்',
    why4Desc: 'ஒரே தட்டில் வாட்ஸ்அப்பில் ஆர்டர் அனுப்பி வீட்டில் பணம் செலுத்துங்கள்.',
    footerDetails: 'கடை & டெலிவரி தகவல்',
    footerSchedule: 'ஆர்டர் 24/7 · டெலிவரி சனி & ஞாயிறு',
    footerPayment: 'கேஷ் ஆன் டெலிவரி மட்டும்',
    adminLink: 'நிர்வாகப் பக்கம்',
    cartTitle: 'உங்கள் கூடை & செக்அவுட்',
    billSubtotal: 'மொத்த மதிப்பு',
    billDelivery: 'டெலிவரி கட்டணம்',
    billTotal: 'இறுதி தொகை',
    checkoutTitle: 'டெலிவரி விவரங்கள் (COD)',
    lblName: 'வாடிக்கையாளர் பெயர்',
    lblAddress: 'டெலிவரி முகவரி',
    lblGps: 'கூகுள் மேப்ஸ் இடம்',
    btnGps: 'GPS பகிர்',
    lblNote: 'கூடுதல் குறிப்பு',
    btnWhatsapp: 'வாட்ஸ்அப்பில் ஆர்டர் அனுப்பு (+91 6383669659)',
    whatsappCheckoutShort: 'வாட்ஸ்அப் ஆர்டர்',
    inStock: 'கையிருப்பில் உள்ளது',
    outStock: 'கையிருப்பில் இல்லை',
    addToCart: 'கூடையில் சேர்',
    searchPlaceholder: 'பொருட்களைத் தேடுங்கள் (எ.கா. கேரட், Carrot, Milk)...',
    noProductsFound: 'பொருட்கள் எதுவும் கிடைக்கவில்லை.',
    resetFilters: 'அனைத்தையும் காட்டு',
    emptyCartTitle: 'உங்கள் கூடை காலியாக உள்ளது',
    emptyCartDesc: 'புதிய காய்கறிகள், பழங்கள் அல்லது மளிகை பொருட்களைச் சேர்க்கவும்.',
    freeLabel: 'இலவசம்',
    unlockedFree: 'இலவச வார இறுதி டெலிவரி கிடைத்தது!',
    addMoreForFree: (amt) => `இலவச டெலிவரிக்கு மேலும் ₹${amt} சேர்க்கவும்!`,
    deliverySuffix: 'டெலிவரி',
    orderReadyTitle: 'வாட்ஸ்அப் ஆர்டர் தயார்',
    orderReadyDesc: 'கீழே உள்ள விவரங்களைச் சரிபார்த்து +91 6383669659க்கு அனுப்பவும்.',
    openWhatsappBtn: 'வாட்ஸ்அப்பில் திற',
    copyMessageBtn: 'நகலெடு',
    copiedLabel: 'நகலெடுக்கப்பட்டது!',
    buyNowBtn: 'இப்போது வாங்கு',
    buyShort: 'வாங்கு',
    swipeHint: 'மேலும் காண தள்ளவும்',
    addedToast: (name, qty) => `${name} (${qty}) கூடையில் சேர்க்கப்பட்டது`,
    gpsLocating: 'தேடுகிறது…',
    gpsDetected: 'இடம் பெறப்பட்டது',
    gpsClear: 'நீக்கு',
    gpsRetry: 'மீண்டும் முயற்சி',
    gpsUnsupported: 'இந்த உலாவியில் GPS ஆதரவு இல்லை. மேப் இணைப்பை ஒட்டவும்.',
    gpsDenied: 'இருப்பிட அனுமதி மறுக்கப்பட்டது. அமைப்புகளில் அனுமதிக்கவும் அல்லது இணைப்பை ஒட்டவும்.',
    gpsUnavailable: 'உங்கள் இருப்பிடத்தைக் கண்டறிய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    gpsTimeout: 'இருப்பிடக் கோரிக்கை நேரம் முடிந்தது. மீண்டும் முயற்சிக்கவும்.',
  },
  hi: {
    ruleOrder: '24/7 ऑर्डर उपलब्ध',
    ruleOrderShort: '24/7 ऑर्डर',
    ruleDelivery: 'डिलीवरी: केवल शनिवार और रविवार',
    ruleDeliveryShort: 'शनि & रवि डिलीवरी',
    ruleCod: 'केवल कैश ऑन डिलीवरी',
    ruleCodShort: 'केवल COD',
    ruleFree: '₹1,000+ पर मुफ्त डिलीवरी',
    ruleFreeShort: 'मुफ्त ₹1,000+',
    brandLoc: 'पिचमपालयम पुदुर, तिरुप्पुर',
    navHome: 'होम',
    navShop: 'शॉप',
    navCategories: 'श्रेणियाँ',
    navOffers: 'ऑफर',
    navContact: 'संपर्क',
    heroTagline: 'आपकी रोज़मर्रा की ज़रूरतें, देखभाल के साथ डिलीवर।',
    heroTitle1: 'ताज़ा किराना।',
    heroTitle2: 'घर तक डिलीवरी।',
    heroSubtitle: 'पिचमपालयम पुदुर, तिरुप्पुर में — व्हाट्सएप पर 24/7 आसानी से ऑर्डर करें।',
    shopNow: 'अभी खरीदें',
    viewCartBtn: 'कार्ट और चेकआउट',
    badge247: '24/7 ऑर्डरिंग',
    badgeSatSun: 'शनि–रवि डिलीवरी',
    badgeCod: 'कैश ऑन डिलीवरी',
    freeSealTop: 'मुफ्त डिलीवरी',
    catHeading: 'श्रेणी के अनुसार खरीदें',
    catSub: 'ताज़ी सब्ज़ियाँ, फल, अनाज और डेयरी चुनें।',
    catAll: 'सभी उत्पाद',
    catVeg: 'सब्ज़ियाँ',
    catFruits: 'फल',
    catStaples: 'अनाज',
    catDairy: 'डेयरी',
    itemSingular: 'उत्पाद',
    itemPlural: 'उत्पाद',
    catalogHeading: 'ताज़ा सब्ज़ियाँ और दैनिक किराना',
    catalogSub: 'तुरंत कीमत देखने के लिए कोई भी ग्राम, किलो या संख्या दर्ज करें।',
    calcBadge: 'कस्टम वज़न कैलकुलेटर',
    whyHeading: 'ZAAFAR MART क्यों चुनें',
    why1Title: 'ताज़ा स्थानीय गुणवत्ता',
    why1Desc: 'हर सप्ताहांत तिरुप्पुर के भरोसेमंद खेतों से ताज़ा चुना गया।',
    why2Title: 'सप्ताहांत ताज़ा डिलीवरी',
    why2Desc: '24/7 ऑर्डर करें; हर शनिवार और रविवार को ताज़ा डिलीवरी।',
    why3Title: '₹40 फ्लैट डिलीवरी (<₹1,000)',
    why3Desc: '₹1,000+ पर मुफ्त डिलीवरी, अन्यथा केवल ₹40 शुल्क।',
    why4Title: 'आसान व्हाट्सएप ऑर्डर',
    why4Desc: 'एक टैप में व्हाट्सएप चेकआउट और घर पर कैश भुगतान।',
    footerDetails: 'स्टोर और डिलीवरी जानकारी',
    footerSchedule: 'ऑर्डर 24/7 · डिलीवरी शनि और रवि',
    footerPayment: 'केवल कैश ऑन डिलीवरी',
    adminLink: 'एडमिन पैनल',
    cartTitle: 'आपका कार्ट और चेकआउट',
    billSubtotal: 'उप-योग',
    billDelivery: 'डिलीवरी शुल्क',
    billTotal: 'कुल राशि',
    checkoutTitle: 'डिलीवरी विवरण (COD)',
    lblName: 'ग्राहक का नाम',
    lblAddress: 'डिलीवरी पता',
    lblGps: 'गूगल मैप्स लिंक',
    btnGps: 'GPS साझा करें',
    lblNote: 'अतिरिक्त नोट',
    btnWhatsapp: 'व्हाट्सएप पर ऑर्डर भेजें (+91 6383669659)',
    whatsappCheckoutShort: 'व्हाट्सएप चेकआउट',
    inStock: 'उपलब्ध',
    outStock: 'स्टॉक समाप्त',
    addToCart: 'कार्ट में जोड़ें',
    searchPlaceholder: 'उत्पाद खोजें (जैसे Carrot, கேரட், गाजर, Milk)...',
    noProductsFound: 'कोई उत्पाद नहीं मिला।',
    resetFilters: 'सभी उत्पाद दिखाएँ',
    emptyCartTitle: 'आपका कार्ट खाली है',
    emptyCartDesc: 'अपना ऑर्डर शुरू करने के लिए ताज़ी सब्ज़ियाँ, फल या डेयरी जोड़ें।',
    freeLabel: 'मुफ्त',
    unlockedFree: 'मुफ्त सप्ताहांत डिलीवरी मिल गई!',
    addMoreForFree: (amt) => `मुफ्त डिलीवरी के लिए ₹${amt} और जोड़ें!`,
    deliverySuffix: 'डिलीवरी',
    orderReadyTitle: 'व्हाट्सएप ऑर्डर तैयार है',
    orderReadyDesc: 'नीचे विवरण देखें और +91 6383669659 पर भेजने के लिए व्हाट्सएप खोलें।',
    openWhatsappBtn: 'व्हाट्सएप में खोलें',
    copyMessageBtn: 'ऑर्डर कॉपी करें',
    copiedLabel: 'कॉपी हो गया!',
    buyNowBtn: 'अभी खरीदें',
    buyShort: 'खरीदें',
    swipeHint: 'और देखने के लिए स्वाइप करें',
    addedToast: (name, qty) => `${name} (${qty}) कार्ट में जोड़ा गया`,
    gpsLocating: 'खोज रहा है…',
    gpsDetected: 'लोकेशन मिल गई',
    gpsClear: 'हटाएँ',
    gpsRetry: 'फिर से कोशिश करें',
    gpsUnsupported: 'इस ब्राउज़र में GPS उपलब्ध नहीं है। मैप लिंक पेस्ट करें।',
    gpsDenied: 'लोकेशन अनुमति अस्वीकार की गई। अनुमति दें या लिंक पेस्ट करें।',
    gpsUnavailable: 'आपकी लोकेशन अभी नहीं मिल पाई। कृपया फिर से कोशिश करें।',
    gpsTimeout: 'लोकेशन अनुरोध का समय समाप्त हो गया। कृपया फिर प्रयास करें।',
  },
};
