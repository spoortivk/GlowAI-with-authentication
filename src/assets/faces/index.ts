/**
 * GlowAI Face Portrait Asset Definitions
 * Professional, diverse skincare & beauty portrait imagery.
 * Easily swappable for local asset paths or custom CDNs.
 */

export interface FaceCardAsset {
  id: string;
  name: string;
  skinTone: string;
  aspect: string;
  imageUrl: string;
  alt: string;
  telemetryTag?: string;
}

export const HERO_FACE_CARDS: FaceCardAsset[] = [
  {
    id: 'face-01',
    name: 'Dewy Epidermal Hydration',
    skinTone: 'Fair / Warm Undertone',
    aspect: '3/4 Portrait Angle',
    imageUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=700&q=80',
    alt: 'Natural luminous skin with dewy hydration and clear complexion',
    telemetryTag: '98.4% Moisture Barrier'
  },
  {
    id: 'face-02',
    name: 'Pore-Refined Glass Complexion',
    skinTone: 'Olive / Balanced Complexion',
    aspect: 'Frontal Close-Up',
    imageUrl: 'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=700&q=80',
    alt: 'Smooth balanced skin with even texture and natural radiance',
    telemetryTag: 'Refined Follicles'
  },
  {
    id: 'face-03',
    name: 'Melanin Radiance & Uniformity',
    skinTone: 'Deep Melanin / Radiant Undertone',
    aspect: 'Profile Highlight',
    imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=80',
    alt: 'Even melanin distribution and smooth radiant skin barrier',
    telemetryTag: 'Melanin Shield Active'
  },
  {
    id: 'face-04',
    name: 'Firm Barrier & Elasticity',
    skinTone: 'Natural / Neutral Undertone',
    aspect: 'Dynamic 3D Angle',
    imageUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=700&q=80',
    alt: 'Healthy skin firmness and natural hydration sheen',
    telemetryTag: 'Stratum Corneum Intact'
  },
  {
    id: 'face-05',
    name: 'Mature Vitality & Resilience',
    skinTone: 'Medium Warm Complexion',
    aspect: 'Elevated Perspective',
    imageUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=700&q=80',
    alt: 'Mature healthy skin with clinical radiance and smooth lines',
    telemetryTag: 'Ceramide Bilayers Fortified'
  },
  {
    id: 'face-06',
    name: 'Microbiome Balance & Clarity',
    skinTone: 'Porcelain / Cool Undertone',
    aspect: 'Editorial Beauty Angle',
    imageUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=700&q=80',
    alt: 'Calm skin with zero erythema and balanced microbiome',
    telemetryTag: 'Zero Erythema Vascularity'
  },
  {
    id: 'face-07',
    name: 'Sun-Defended Golden Glow',
    skinTone: 'Warm Wheatish / Indian Complexion',
    aspect: 'Subtle Side Tilt',
    imageUrl: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=700&q=80',
    alt: 'Glowing radiant skin with antioxidant protection',
    telemetryTag: 'Photoprotective Defense'
  }
];
