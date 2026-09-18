import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  X, 
  Plus, 
  Minus, 
  Trash2, 
  CheckCircle2, 
  Sparkles, 
  Apple, 
  Heart, 
  Package, 
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Clock,
  Database
} from 'lucide-react';
import { ShopItem, CartItem, Order } from '../types';
import { saveOrderToDb, getUserOrdersFromDb } from '../lib/firebase';

interface GlowShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onAddToCart: (product: ShopItem) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onClearCart: () => void;
  userId?: string;
  userName?: string;
}

export const CATALOGUE_ITEMS: ShopItem[] = [
  // Fruits & Healthy Indian Diets
  {
    id: 'fruit-1',
    brand: 'Glow Organics India',
    name: 'Fresh Nagpur Papaya & Alphonso Mango Salad',
    category: 'fruit',
    price: 180,
    currency: '₹',
    rating: 4.9,
    ratingCount: '12.8k+ reviews',
    description: 'Fresh organic Maharashtra papaya and Alphonso mango loaded with natural papain enzymes and Vitamin C to stimulate collagen and fade acne scars.',
    skinBenefits: 'Natural papain exfoliation & scar mark fading',
    badge: 'Popular Diet',
    iconName: 'fruit',
    image: 'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1601004890684-d8cbf643f5f2?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1528825871115-3581a5387919?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'fruit-2',
    brand: 'Glow Organics India',
    name: 'Kashmiri Pomegranate & Wild Jamun Plate',
    category: 'fruit',
    price: 240,
    currency: '₹',
    rating: 4.8,
    ratingCount: '9.4k+ reviews',
    description: 'Fresh ruby pomegranate seeds and Jamun rich in punicalagins and anthocyanins to fight environmental pollution, calm acne, and control sebum.',
    skinBenefits: 'Punicalagin antioxidants & blemish control',
    badge: 'Acne Defense',
    iconName: 'fruit',
    image: 'https://images.unsplash.com/photo-1563746098251-d35aef196e83?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1563746098251-d35aef196e83?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1498557850523-fd3d118b962e?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1577069861033-55d04ace4ef0?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'fruit-3',
    brand: 'Glow Organics India',
    name: 'Fresh Tender Coconut Water & Mint Cooler',
    category: 'fruit',
    price: 120,
    currency: '₹',
    rating: 4.9,
    ratingCount: '18.1k+ reviews',
    description: 'Natural tender coconut electrolytes (potassium, magnesium) for cellular epidermal hydration and cooling excess sebum heat.',
    skinBenefits: 'Deep cellular hydration & sebum cooling',
    badge: 'Hydration Star',
    iconName: 'fruit',
    image: 'https://images.unsplash.com/photo-1589984662646-e7b2e4962f18?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1589984662646-e7b2e4962f18?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1587049352847-812048f02967?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'fruit-4',
    brand: 'Glow Organics India',
    name: 'Nagpur Orange & Shimla Green Apple Crunch',
    category: 'fruit',
    price: 160,
    currency: '₹',
    rating: 4.7,
    ratingCount: '8.2k+ reviews',
    description: 'Fresh Nagpur citrus slices and crispy green apples packed with bioflavonoids for brightening dull skin tone and fading spots.',
    skinBenefits: 'Vitamin C bioflavonoids & spot fading',
    badge: 'Vitamin C Boost',
    iconName: 'fruit',
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1585059895524-72fd5965c4b8?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=600&q=80'
    ]
  },
  
  // Lip Care Products (Top-Rated in India)
  {
    id: 'lip-1',
    brand: 'Minimalist',
    name: 'Minimalist L-Ascorbic Acid 8% Lip Treatment Balm SPF 30',
    category: 'lip',
    price: 399,
    currency: '₹',
    rating: 4.7,
    ratingCount: '11.8k+ reviews',
    description: 'Clinical brightening lip balm with pure Vitamin C, Ceramides, and SPF 30 to heal chapped lips and prevent dark lip hyperpigmentation.',
    skinBenefits: 'Fades dark lip pigmentation & SPF 30 defense',
    badge: 'Derm Favorite',
    iconName: 'lip',
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'lip-2',
    brand: 'Dot & Key',
    name: 'Dot & Key Gloss Boss Tinted Lip Balm (Strawberry Crush)',
    category: 'lip',
    price: 249,
    currency: '₹',
    rating: 4.8,
    ratingCount: '22.4k+ reviews',
    description: 'Enriched with Vitamin C + E and Shea Butter for luscious juicy lips with a natural rosy tint and SPF 30 UV barrier defense.',
    skinBenefits: 'Juicy natural pink flush & 24h moisture',
    badge: 'Bestseller',
    iconName: 'lip',
    image: 'https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'lip-3',
    brand: 'Plum Goodness',
    name: 'Plum Candy Melts Vegan Lip Butter Mask',
    category: 'lip',
    price: 295,
    currency: '₹',
    rating: 4.7,
    ratingCount: '14.9k+ reviews',
    description: 'Overnight rich lip butter mask loaded with Shea butter and plant peptides to smooth fine lines and repair dry flaky lips.',
    skinBenefits: 'Overnight peptide lip repair & silky softness',
    badge: 'Overnight Care',
    iconName: 'lip',
    image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80'
    ]
  },

  // Indian Top-Rated Skincare Products
  {
    id: 'prod-1',
    brand: 'Cipla Health',
    name: 'Cipla Saslic DS 2% Salicylic Acid Foaming Wash',
    category: 'skincare',
    price: 420,
    currency: '₹',
    rating: 4.8,
    ratingCount: '24.5k+ reviews',
    description: 'India’s #1 dermatologist prescribed 2% BHA foaming wash that purges congested pores, controls excess sebum, and clears active pimples.',
    skinBenefits: 'Unclogs pores & rapidly clears active pimples',
    badge: 'Dermatologist Prescribed',
    iconName: 'skincare',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1608248597309-15822dd517ff?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1567928256511-2ee54d41007b?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'prod-2',
    brand: 'Minimalist',
    name: 'Minimalist 10% Niacinamide + Zinc 1% Face Serum',
    category: 'skincare',
    price: 599,
    currency: '₹',
    rating: 4.8,
    ratingCount: '48.6k+ reviews',
    description: 'Pure Vitamin B3 clinical serum infused with EUK-134 antioxidant. Proven to fade stubborn post-acne dark marks, regulate sebum, and tighten pores.',
    skinBenefits: 'Fades post-acne dark marks & tightens pores',
    badge: 'India #1 Serum',
    iconName: 'skincare',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1608248597309-15822dd517ff?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'prod-3',
    brand: 'The Derma Co',
    name: 'The Derma Co 1% Hyaluronic Sunscreen Aqua Gel SPF 50 PA++++',
    category: 'skincare',
    price: 499,
    currency: '₹',
    rating: 4.9,
    ratingCount: '52.1k+ reviews',
    description: 'Ultra-lightweight aqua gel with Zero White Cast. Essential under Indian sun exposure to prevent post-acne marks and scars from turning dark.',
    skinBenefits: 'Blocks UV mark darkening & zero white cast',
    badge: 'Top Rated Sunscreen',
    iconName: 'skincare',
    image: 'https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1512290900673-700201264332?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'prod-4',
    brand: "Re'equil",
    name: "Re'equil Oil Free Mattifying Moisturiser",
    category: 'skincare',
    price: 490,
    currency: '₹',
    rating: 4.8,
    ratingCount: '16.8k+ reviews',
    description: 'Engineered specifically for Indian humid climates to provide non-greasy, weightless hydration with an all-day matte, shine-free finish.',
    skinBenefits: 'All-day matte finish & weightless hydration',
    badge: 'Oily Skin Star',
    iconName: 'skincare',
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'prod-5',
    brand: 'The Derma Co',
    name: 'The Derma Co 10% Kojic Acid Face Serum with Alpha Arbutin',
    category: 'skincare',
    price: 599,
    currency: '₹',
    rating: 4.7,
    ratingCount: '19.4k+ reviews',
    description: 'Dermatologist formulation with 1% Alpha Arbutin and Niacinamide designed to break down deep melanin pigment deposits and fade dark acne scars.',
    skinBenefits: 'Fades deep post-acne melanin scars',
    badge: 'Scar Specialist',
    iconName: 'skincare',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1608248597309-15822dd517ff?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'prod-6',
    brand: 'The Derma Co',
    name: 'The Derma Co 5% Caffeine Under Eye Serum',
    category: 'skincare',
    price: 499,
    currency: '₹',
    rating: 4.6,
    ratingCount: '15.7k+ reviews',
    description: 'Pure Caffeine, Hyaluronic Acid, and Peptides to boost micro-circulation, deflate puffiness, and brighten under-eye dark circles.',
    skinBenefits: 'Brightens dark circles & deflates eye bags',
    badge: 'Eye Care Star',
    iconName: 'skincare',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1608248597309-15822dd517ff?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1567928256511-2ee54d41007b?auto=format&fit=crop&w=600&q=80'
    ]
  },

  // Lenisa / Laneige Luxury Skincare & Lip Care Line
  {
    id: 'lenisa-1',
    brand: 'Lenisa',
    name: 'Lenisa Lip Sleeping Mask (Berry Antioxidant Complex)',
    category: 'lip',
    price: 600,
    currency: '₹',
    rating: 4.9,
    ratingCount: '34.2k+ reviews',
    description: 'Iconic overnight lip repair treatment powered by Vitamin C and Moisture Wrap™ berry antioxidants. Melts dry flakiness and restores plump, supple, and naturally flushed lips by morning.',
    skinBenefits: 'Overnight flakiness repair & berry lip plumping',
    badge: 'Lenisa Star Bestseller',
    iconName: 'lip',
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'lenisa-2',
    brand: 'Lenisa',
    name: 'Lenisa Water Bank Blue Hyaluronic Moisture Barrier Cream',
    category: 'skincare',
    price: 1450,
    currency: '₹',
    rating: 4.8,
    ratingCount: '18.9k+ reviews',
    description: 'Advanced barrier repair cream engineered with micro-low molecular Blue Hyaluronic Acid (2000x smaller). Penetrates 10 epidermal layers deep to alleviate tightness and deliver 100-hour barrier hydration.',
    skinBenefits: '100-hour barrier hydration & tight skin relief',
    badge: 'Deep Moisture Star',
    iconName: 'skincare',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1608248597309-15822dd517ff?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'lenisa-3',
    brand: 'Lenisa',
    name: 'Lenisa Cream Skin Cerapeptide 2-in-1 Toner & Moisturizer',
    category: 'skincare',
    price: 1200,
    currency: '₹',
    rating: 4.8,
    ratingCount: '15.4k+ reviews',
    description: 'Breakthrough 2-in-1 hybrid formula melting an entire jar of ceramide moisturizer into a refreshing toner. Enriched with White Tea Leaf peptides to firm, soothe redness, and replenish elasticity.',
    skinBenefits: 'Ceramide barrier fusion & redness calming',
    badge: 'K-Beauty Cult Favorite',
    iconName: 'skincare',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'lenisa-4',
    brand: 'Lenisa',
    name: 'Lenisa Radian-C Dark Spot Brightening Vitamin Cream',
    category: 'skincare',
    price: 950,
    currency: '₹',
    rating: 4.7,
    ratingCount: '11.1k+ reviews',
    description: 'Formulated with 8.5% Vitamin C derivative (3-O-Ethyl Ascorbic Acid) and patented Melasolv to visibly lighten post-acne dark marks, reduce UV dullness, and promote glassy skin translucency.',
    skinBenefits: 'Fades post-acne marks & brightens UV dullness',
    badge: 'Spot Brightener',
    iconName: 'skincare',
    image: 'https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1512290900673-700201264332?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80'
    ]
  },
  {
    id: 'lenisa-5',
    brand: 'Lenisa',
    name: 'Lenisa Lip Glowy Balm (Peach Flush SPF 25)',
    category: 'lip',
    price: 690,
    currency: '₹',
    rating: 4.8,
    ratingCount: '20.6k+ reviews',
    description: 'Pocket-sized daytime companion loaded with Murumuru and Shea butter for all-day glossy hydration with a subtle, juicy peach tint and SPF 25 photo-protection.',
    skinBenefits: 'Glossy daytime hydration & SPF 25 protection',
    badge: 'Everyday Glow',
    iconName: 'lip',
    image: 'https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=600&q=80'
    ]
  }
];

export const GlowShopModal: React.FC<GlowShopModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  onAddToCart,
  onUpdateQuantity,
  onRemoveFromCart,
  onClearCart,
  userId = 'glow_user',
  userName = 'User'
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'lenisa' | 'fruit' | 'skincare' | 'lip'>('all');
  const [viewMode, setViewMode] = useState<'shop' | 'orders'>('shop');
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [isCheckoutSuccess, setIsCheckoutSuccess] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [lastPlacedOrderId, setLastPlacedOrderId] = useState<string | null>(null);

  // Gallery Lightbox State
  const [selectedGalleryItem, setSelectedGalleryItem] = useState<ShopItem | null>(null);
  const [galleryIndex, setGalleryIndex] = useState<number>(0);

  // Load orders from database on open
  useEffect(() => {
    if (isOpen) {
      getUserOrdersFromDb(userId).then((orders) => {
        setUserOrders(orders);
      });
    }
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const filteredProducts = activeCategory === 'all'
    ? CATALOGUE_ITEMS
    : activeCategory === 'lenisa'
    ? CATALOGUE_ITEMS.filter(item => item.brand === 'Lenisa')
    : CATALOGUE_ITEMS.filter(item => item.category === activeCategory);

  const totalItemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const shipping = subtotal >= 499 || totalItemCount === 0 ? 0 : 49;
  const totalPrice = subtotal + shipping;

  const handleSimulatedCheckout = async () => {
    if (cartItems.length === 0) return;
    setIsCheckingOut(true);
    try {
      const newOrder: Order = {
        id: `ord_${Date.now()}`,
        userId,
        userName,
        items: cartItems.map(c => ({
          productId: c.product.id,
          name: c.product.name,
          brand: c.product.brand,
          price: c.product.price,
          quantity: c.quantity,
          image: c.product.image
        })),
        subtotal,
        shipping,
        totalPrice,
        currency: '₹',
        status: 'Confirmed',
        createdAt: new Date().toISOString(),
        deliveryEstimate: '2-3 Business Days'
      };
      const savedId = await saveOrderToDb(userId, newOrder);
      setLastPlacedOrderId(savedId);
      setUserOrders(prev => [newOrder, ...prev]);
      setIsCheckingOut(false);
      setIsCheckoutSuccess(true);
      onClearCart();
    } catch (err) {
      console.warn('Checkout database notice:', err);
      setIsCheckingOut(false);
      setIsCheckoutSuccess(true);
      onClearCart();
    }
  };

  const openGalleryModal = (item: ShopItem, initialIndex = 0) => {
    setSelectedGalleryItem(item);
    setGalleryIndex(initialIndex);
  };

  return (
    <div 
      data-lenis-prevent
      className="fixed inset-0 z-50 bg-[#020617]/85 backdrop-blur-2xl flex items-center justify-center p-2 sm:p-4 overflow-y-auto overscroll-contain"
    >
      <div 
        data-lenis-prevent
        className="glass-card-luxury rounded-3xl w-full max-w-5xl shadow-[0_25px_70px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col my-auto max-h-[92vh] sm:max-h-[90vh] relative border border-white/10"
      >
        
        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#030712]/90 sticky top-0 z-20 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center shadow-lg shadow-teal-500/20">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <span>Glow Care Marketplace</span>
                  <span className="text-xs bg-gradient-to-r from-pink-500/20 to-teal-500/20 text-pink-300 border border-pink-500/30 px-2 py-0.5 rounded-full font-bold">
                    Lenisa & India Top-Rated
                  </span>
                </h2>
              </div>
              <p className="text-xs text-slate-400">Shop Lenisa luxury care, Indian dermatological skincare & fresh antioxidant diets</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* View Mode Switcher: Products vs Past Orders */}
            <div className="flex items-center bg-slate-800/90 p-1 rounded-xl border border-slate-700 text-xs">
              <button
                onClick={() => setViewMode('shop')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'shop'
                    ? 'bg-teal-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Marketplace
              </button>
              <button
                onClick={() => setViewMode('orders')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
                  viewMode === 'orders'
                    ? 'bg-teal-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>My Orders ({userOrders.length})</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Grid split into Products Marketplace and Cart Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 flex-1 overflow-hidden min-h-0">
          
          {/* Main Content Area (2 Columns) */}
          <div 
            data-lenis-prevent
            className="lg:col-span-2 p-4 sm:p-6 overflow-y-auto space-y-6 border-b lg:border-b-0 lg:border-r border-slate-800/80 min-h-0 overscroll-contain"
          >
            
            {viewMode === 'orders' ? (
              /* Order History View (Stored in Firestore Database) */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-teal-400" />
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                      Orders Stored in Database
                    </h3>
                  </div>
                  <span className="text-[10px] bg-teal-500/10 text-teal-300 border border-teal-500/20 px-2 py-0.5 rounded-full font-medium">
                    Cloud Firestore Synced
                  </span>
                </div>

                {userOrders.length === 0 ? (
                  <div className="p-8 text-center bg-slate-800/30 rounded-2xl border border-slate-800 space-y-3">
                    <ShoppingBag className="w-10 h-10 text-slate-600 mx-auto" />
                    <p className="text-sm text-slate-300 font-semibold">No orders stored yet.</p>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Add Lenisa skincare or fruit diet bowls to your cart and checkout to save orders permanently to the database.
                    </p>
                    <button
                      onClick={() => setViewMode('shop')}
                      className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl text-xs font-bold transition-all"
                    >
                      Start Shopping
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {userOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 space-y-3 hover:border-slate-700 transition-all"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <div>
                            <span className="text-xs font-mono font-bold text-teal-400">#{ord.id}</span>
                            <span className="text-[11px] text-slate-400 ml-2">
                              {new Date(ord.createdAt).toLocaleDateString()} at {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{ord.status}</span>
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs text-slate-300">
                              <span className="truncate max-w-[280px]">
                                {it.quantity}x {it.name}
                              </span>
                              <span className="font-mono text-slate-400">₹{it.price * it.quantity}</span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs font-bold">
                          <span className="text-slate-400">Total (Inc. Delivery)</span>
                          <span className="text-teal-300 font-mono text-sm">₹{ord.totalPrice}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Marketplace Shop View */
              <>
                {/* Category Filter Tabs */}
                <div className="flex flex-wrap gap-2 p-1 bg-slate-800/60 rounded-2xl border border-slate-800">
                  <button
                    onClick={() => setActiveCategory('all')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      activeCategory === 'all'
                        ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    All Items ({CATALOGUE_ITEMS.length})
                  </button>

                  <button
                    onClick={() => setActiveCategory('lenisa')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      activeCategory === 'lenisa'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-400 text-white shadow-md shadow-pink-500/30'
                        : 'text-slate-300 hover:text-white bg-slate-800/80 border border-pink-500/30'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                    <span>Lenisa Luxury (5)</span>
                  </button>

                  <button
                    onClick={() => setActiveCategory('fruit')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      activeCategory === 'fruit'
                        ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Apple className="w-3.5 h-3.5" />
                    <span>Healthy Fruits & Diet</span>
                  </button>

                  <button
                    onClick={() => setActiveCategory('lip')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      activeCategory === 'lip'
                        ? 'bg-rose-400 text-slate-950 shadow-md shadow-rose-400/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>Lip Glow Care</span>
                  </button>

                  <button
                    onClick={() => setActiveCategory('skincare')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      activeCategory === 'skincare'
                        ? 'bg-teal-400 text-slate-950 shadow-md shadow-teal-400/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Skincare Products</span>
                  </button>
                </div>

                {/* Products Grid with Multi-Image Thumbnails & Gallery View */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredProducts.map((prod) => {
                    const isInCart = cartItems.some((item) => item.product.id === prod.id);
                    const productImages = prod.images && prod.images.length > 0 ? prod.images : [prod.image || ''];

                    return (
                      <div
                        key={prod.id}
                        className="p-4 rounded-2xl glass-card-luxury hover:border-teal-400/40 transition-all flex flex-col justify-between space-y-3 relative group overflow-hidden hover:shadow-[0_15px_30px_rgba(0,0,0,0.6)] hover:-translate-y-1"
                      >
                        <div>
                          {/* Top Product Image Container */}
                          <div className="relative w-full h-40 rounded-xl overflow-hidden mb-3 bg-slate-900 group/img">
                            <img
                              src={prod.image}
                              alt={prod.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-500"
                            />

                            {/* Category Badge Overlay */}
                            <div className="absolute top-2 left-2 z-10 flex items-center gap-1">
                              <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border backdrop-blur-md shadow-md ${
                                prod.brand === 'Lenisa'
                                  ? 'bg-pink-950/80 text-pink-300 border-pink-500/40'
                                  : prod.category === 'fruit'
                                  ? 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                                  : prod.category === 'lip'
                                  ? 'bg-rose-950/80 text-rose-300 border-rose-500/40'
                                  : 'bg-teal-950/80 text-teal-300 border-teal-500/40'
                              }`}>
                                {prod.badge || prod.category}
                              </span>
                            </div>

                            {/* Multi-Image Quick Gallery Launcher */}
                            <button
                              onClick={() => openGalleryModal(prod, 0)}
                              className="absolute bottom-2 right-2 z-10 bg-slate-950/80 hover:bg-teal-500 hover:text-slate-950 text-white border border-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 backdrop-blur-md transition-all shadow-lg"
                            >
                              <Eye className="w-3 h-3" />
                              <span>{productImages.length} Photos</span>
                            </button>
                          </div>

                      {/* Multi-Image Thumbnails Row */}
                      <div className="flex items-center gap-1.5 mb-3">
                        {productImages.map((imgUrl, imgIdx) => (
                          <button
                            key={imgIdx}
                            onClick={() => openGalleryModal(prod, imgIdx)}
                            className="w-12 h-10 rounded-lg overflow-hidden border border-slate-700/80 hover:border-teal-400 transition-all relative group/thumb"
                          >
                            <img
                              src={imgUrl}
                              alt={`${prod.name} photo ${imgIdx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover/thumb:scale-110 transition-transform"
                            />
                            <div className="absolute inset-0 bg-teal-500/20 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                              <Maximize2 className="w-3 h-3 text-white" />
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Brand Tag & Rating */}
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded-md bg-slate-800 text-teal-300 border border-slate-700">
                          {prod.brand || 'Dermatologist Verified'}
                        </span>
                        {prod.rating && (
                          <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                            ★ {prod.rating} <span className="text-[10px] text-slate-500 font-normal">({prod.ratingCount || '10k+'})</span>
                          </span>
                        )}
                      </div>

                      {/* Title & Price */}
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-white group-hover:text-teal-400 transition-colors leading-snug">
                          {prod.name}
                        </h3>
                        <span className="text-sm font-extrabold text-teal-300 font-mono shrink-0">₹{prod.price}</span>
                      </div>

                      <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {prod.description}
                      </p>
                      
                      <div className="mt-2 text-[11px] text-teal-300 font-medium bg-slate-900/60 p-2 rounded-lg border border-slate-800 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                        <span>{prod.skinBenefits}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => onAddToCart(prod)}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        isInCart
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : prod.category === 'fruit'
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md shadow-amber-400/20'
                          : prod.category === 'lip'
                          ? 'bg-rose-400 hover:bg-rose-300 text-slate-950 shadow-md shadow-rose-400/20'
                          : 'bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-md shadow-teal-500/20'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isInCart ? 'Add Another to Cart' : 'Add to Glow Cart'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

          </div>

          {/* Right Column: Shopping Cart Sidebar */}
          <div 
            data-lenis-prevent
            className="p-4 sm:p-6 bg-slate-900/90 flex flex-col justify-between space-y-6 overflow-y-auto min-h-0 overscroll-contain"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-teal-400" />
                  <span>Your Glow Cart</span>
                </h3>
                <span className="text-xs font-bold text-teal-400 bg-teal-500/10 px-2.5 py-1 rounded-full border border-teal-500/20">
                  {totalItemCount} Items
                </span>
              </div>

              {/* Success Checkout Receipt */}
              {isCheckoutSuccess ? (
                <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3 animate-in fade-in">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h4 className="text-base font-bold text-white">Order Confirmed!</h4>
                  <div className="flex items-center justify-center gap-1 text-[11px] text-teal-300 font-medium">
                    <Database className="w-3.5 h-3.5 text-teal-400" />
                    <span>Stored in Database {lastPlacedOrderId ? `(#${lastPlacedOrderId})` : ''}</span>
                  </div>
                  <p className="text-xs text-emerald-200">
                    Your Lenisa luxury items and skin diet products are confirmed and saved in your account history!
                  </p>
                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      onClick={() => {
                        setIsCheckoutSuccess(false);
                        setViewMode('orders');
                      }}
                      className="w-full py-2.5 rounded-xl bg-teal-500 text-slate-950 text-xs font-bold hover:bg-teal-400 transition-all shadow"
                    >
                      View in My Orders
                    </button>
                    <button
                      onClick={() => setIsCheckoutSuccess(false)}
                      className="w-full py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              ) : cartItems.length === 0 ? (
                <div className="py-12 text-center text-slate-500 space-y-2">
                  <ShoppingBag className="w-10 h-10 mx-auto text-slate-700" />
                  <p className="text-xs font-medium">Your shopping cart is empty.</p>
                  <p className="text-[11px] text-slate-600">Select recommended fruits or lip glow products from the left to add.</p>
                </div>
              ) : (
                /* Cart Items List */
                <div data-lenis-prevent className="space-y-3 max-h-[340px] overflow-y-auto pr-1 overscroll-contain">
                  {cartItems.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="p-3 rounded-xl bg-slate-800/50 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                    >
                      {/* Product Mini Image */}
                      {product.image && (
                        <img
                          src={product.image}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-700"
                        />
                      )}

                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-white truncate">{product.name}</h4>
                        <span className="text-slate-400 font-mono text-[11px]">₹{product.price} each</span>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                        <button
                          onClick={() => onUpdateQuantity(product.id, -1)}
                          className="text-slate-400 hover:text-white p-0.5"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-bold font-mono text-teal-300 px-1">{quantity}</span>
                        <button
                          onClick={() => onUpdateQuantity(product.id, 1)}
                          className="text-slate-400 hover:text-white p-0.5"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => onRemoveFromCart(product.id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cart Order Summary & Checkout Button */}
            {cartItems.length > 0 && !isCheckoutSuccess && (
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <span className="font-mono text-white">₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Express Delivery</span>
                    <span className="font-mono text-emerald-400">{shipping === 0 ? 'FREE (Orders above ₹499)' : `₹${shipping}`}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-800">
                    <span>Total Order</span>
                    <span className="font-mono text-teal-400">₹{totalPrice}</span>
                  </div>
                </div>

                <button
                  onClick={handleSimulatedCheckout}
                  disabled={isCheckingOut}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20 hover:scale-[1.02] transition-all disabled:opacity-50"
                >
                  {isCheckingOut ? (
                    <span>Processing Order...</span>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>Checkout Now (₹{totalPrice})</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                  <span>Secure 100% Organic & Dermatologist Verified</span>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>

      {/* FULLSCREEN MULTI-IMAGE LIGHTBOX GALLERY MODAL */}
      {selectedGalleryItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="relative max-w-3xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col space-y-4">
            
            {/* Gallery Top Navigation */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider bg-teal-500/10 px-2.5 py-0.5 rounded-full border border-teal-500/20">
                  Multi-Angle Photo Inspection ({galleryIndex + 1} of {(selectedGalleryItem.images || [selectedGalleryItem.image]).length})
                </span>
                <h3 className="text-lg font-bold text-white mt-1">{selectedGalleryItem.name}</h3>
              </div>
              <button
                onClick={() => setSelectedGalleryItem(null)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Main High-Res Image View with Navigation Arrows */}
            <div className="relative w-full h-80 bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center border border-slate-800 group">
              <img
                src={(selectedGalleryItem.images || [selectedGalleryItem.image])[galleryIndex]}
                alt={`${selectedGalleryItem.name} angle ${galleryIndex + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-all duration-300"
              />

              {/* Prev / Next Arrows */}
              {(selectedGalleryItem.images || []).length > 1 && (
                <>
                  <button
                    onClick={() => setGalleryIndex((prev) => (prev === 0 ? (selectedGalleryItem.images!.length - 1) : prev - 1))}
                    className="absolute left-3 p-2 rounded-full bg-slate-950/70 hover:bg-teal-500 text-white hover:text-slate-950 backdrop-blur-md transition-all border border-slate-700"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setGalleryIndex((prev) => (prev === selectedGalleryItem.images!.length - 1 ? 0 : prev + 1))}
                    className="absolute right-3 p-2 rounded-full bg-slate-950/70 hover:bg-teal-500 text-white hover:text-slate-950 backdrop-blur-md transition-all border border-slate-700"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Row selector */}
            <div className="flex items-center justify-center gap-3 py-2">
              {(selectedGalleryItem.images || [selectedGalleryItem.image]).map((imgUrl, idx) => (
                <button
                  key={idx}
                  onClick={() => setGalleryIndex(idx)}
                  className={`w-16 h-12 rounded-xl overflow-hidden border-2 transition-all ${
                    galleryIndex === idx
                      ? 'border-teal-400 scale-105 shadow-lg shadow-teal-500/30'
                      : 'border-slate-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt="thumb" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>

            {/* Product Details & Action inside Gallery */}
            <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-800">
              <div>
                <p className="text-xs text-slate-300 leading-relaxed max-w-lg">{selectedGalleryItem.description}</p>
                <div className="text-[11px] text-teal-300 mt-1 flex items-center gap-1 font-medium">
                  <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                  <span>{selectedGalleryItem.skinBenefits}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  onAddToCart(selectedGalleryItem);
                  setSelectedGalleryItem(null);
                }}
                className="px-5 py-3 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-teal-500/20 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Cart (₹{selectedGalleryItem.price})</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

