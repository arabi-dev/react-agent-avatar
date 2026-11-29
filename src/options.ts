import type {
  AccessoryStyle,
  BodyType,
  BottomStyle,
  EarringStyle,
  EarSize,
  EyeBrowStyle,
  EyeStyle,
  FaceShape,
  FacialHairStyle,
  GlassesStyle,
  HairStyle,
  HatStyle,
  MouthStyle,
  NoseStyle,
  Pose,
  Sex,
  Shape,
  ShoeStyle,
  SkinDetail,
  TopStyle,
} from './types';

/** Every allowed value of every style option, handy for building pickers. */
export const AVATAR_OPTIONS = {
  sex: ['man', 'woman'] as Sex[],
  bodyType: ['slim', 'regular', 'athletic', 'broad', 'plus'] as BodyType[],
  pose: ['standing', 'wave', 'hips', 'pockets', 'raised', 'crossed'] as Pose[],
  faceShape: ['oval', 'round', 'long', 'square', 'heart'] as FaceShape[],
  earSize: ['small', 'big'] as EarSize[],
  hairStyle: [
    'normal', 'thick', 'mohawk', 'curly', 'bun', 'ponytail', 'womanShort', 'womanLong', 'bald', 'buzz',
    'sidePart', 'spiky', 'slickBack', 'afro', 'pixie', 'wavy', 'braids', 'pigtails', 'dreadlocks', 'topKnot',
  ] as HairStyle[],
  hatStyle: [
    'none', 'beanie', 'cap', 'turban', 'egal', 'hijab', 'fedora', 'beret', 'bucket', 'headband',
    'hardHat', 'cowboy', 'graduation', 'crown',
  ] as HatStyle[],
  eyeStyle: ['circle', 'oval', 'smile', 'wide', 'lashes', 'wink', 'sleepy', 'happy', 'closed', 'side'] as EyeStyle[],
  eyeBrowStyle: ['none', 'natural', 'raised', 'angry', 'thick', 'thin', 'sad', 'unibrow'] as EyeBrowStyle[],
  glassesStyle: ['none', 'round', 'square', 'sunglasses', 'cat', 'aviator', 'halfRim', 'monocle'] as GlassesStyle[],
  noseStyle: ['short', 'long', 'round', 'pointed', 'wide', 'button'] as NoseStyle[],
  mouthStyle: [
    'smile', 'laugh', 'peace', 'grin', 'open', 'tongue', 'smirk', 'frown', 'neutral', 'surprised', 'lipstick',
  ] as MouthStyle[],
  facialHairStyle: [
    'none', 'stubble', 'beard', 'mustache', 'goatee', 'handlebar', 'longBeard', 'chinstrap', 'soulPatch',
  ] as FacialHairStyle[],
  skinDetail: ['none', 'blush', 'freckles', 'mole', 'wrinkles'] as SkinDetail[],
  earringStyle: ['none', 'studs', 'hoops', 'drops'] as EarringStyle[],
  topStyle: [
    'tshirt', 'vneck', 'polo', 'tank', 'striped', 'graphic', 'jersey', 'shirt', 'turtleneck', 'sweater',
    'hoodie', 'cardigan', 'jacket', 'blazer', 'suit', 'labCoat', 'dress', 'overalls',
  ] as TopStyle[],
  bottomStyle: ['pants', 'jeans', 'ripped', 'cargo', 'joggers', 'leggings', 'shorts', 'skirt', 'longSkirt'] as BottomStyle[],
  shoeStyle: ['sneakers', 'highTops', 'boots', 'formal', 'loafers', 'heels', 'flats', 'sandals', 'barefoot'] as ShoeStyle[],
  accessoryStyle: [
    'none', 'watch', 'necklace', 'badge', 'bag', 'backpack', 'headset', 'tie', 'bowtie', 'scarf',
    'laptop', 'coffee', 'phone', 'clipboard',
  ] as AccessoryStyle[],
  shape: ['rounded', 'square', 'circle', 'none'] as Shape[],
};

/** Colour palettes `genConfig()` picks from. */
export const AVATAR_PALETTES = {
  faceColor: [
    '#FFE0CC', '#FFDBAC', '#F9C9B6', '#F1C27D', '#E8B48A', '#E0AC69', '#D19A6A', '#C68642',
    '#AC6651', '#8D5524', '#6E4227', '#5C3A21', '#3E2A1E',
  ],
  hairColor: [
    '#000000', '#2C1B18', '#4A312C', '#724133', '#A55728', '#B58143', '#D6B370', '#E8D3A0',
    '#E8E1E1', '#9CA3AF', '#C2410C', '#F59797', '#FC6C85', '#6BD9E9', '#9287FF', '#4ADE80',
  ],
  hatColor: [
    '#000000', '#FFFFFF', '#77311D', '#FC909F', '#D2EFF3', '#506AF4', '#F48150', '#74D153',
    '#1F2937', '#B45309', '#7C3AED', '#FACC15', '#DC2626',
  ],
  eyeColor: ['#1F1F1F', '#4B2E1E', '#6B4423', '#2563EB', '#0E7490', '#15803D', '#6B7280', '#92400E'],
  topColor: [
    '#9287FF', '#6BD9E9', '#FC909F', '#F4D150', '#506AF4', '#F48150', '#74D153', '#1F2937',
    '#FFFFFF', '#DC2626', '#0F766E', '#E0DDFF', '#7C3AED', '#DB2777', '#F97316', '#84CC16',
    '#0EA5E9', '#475569', '#A16207', '#BE185D',
  ],
  topAccentColor: ['#FFFFFF', '#F3F4F6', '#1F2937', '#F4D150', '#FC909F', '#6BD9E9', '#DC2626', '#2563EB', '#16A34A'],
  bottomColor: [
    '#1F2937', '#374151', '#2B4C7E', '#3B5998', '#6B4F3A', '#C2B280', '#4B5563', '#7C3AED',
    '#0F766E', '#111827', '#9CA3AF', '#78350F', '#BE123C', '#556B2F',
  ],
  shoeColor: ['#111827', '#FFFFFF', '#7C2D12', '#DC2626', '#2563EB', '#6B7280', '#F59E0B', '#EC4899', '#10B981', '#A16207'],
  accessoryColor: ['#F59E0B', '#E5E7EB', '#111827', '#DC2626', '#2563EB', '#10B981', '#8B5CF6', '#EC4899'],
  bgColor: [
    '#9287FF', '#6BD9E9', '#FC909F', '#F4D150', '#E0DDFF', '#D2EFF3', '#FFEDEF', '#FFEBA4',
    '#506AF4', '#F48150', '#74D153', '#C7F0D8', '#FDE2C4', '#E5E7EB', '#1F2937',
  ],
};
