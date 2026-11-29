export type Sex = 'man' | 'woman';
export type BodyType = 'slim' | 'regular' | 'athletic' | 'broad' | 'plus';
export type Pose = 'standing' | 'wave' | 'hips' | 'pockets' | 'raised' | 'crossed';
export type FaceShape = 'oval' | 'round' | 'long' | 'square' | 'heart';
export type EarSize = 'small' | 'big';
export type HairStyle =
  | 'normal'
  | 'thick'
  | 'mohawk'
  | 'curly'
  | 'bun'
  | 'ponytail'
  | 'womanShort'
  | 'womanLong'
  | 'bald'
  | 'buzz'
  | 'sidePart'
  | 'spiky'
  | 'slickBack'
  | 'afro'
  | 'pixie'
  | 'wavy'
  | 'braids'
  | 'pigtails'
  | 'dreadlocks'
  | 'topKnot';
export type HatStyle =
  | 'none'
  | 'beanie'
  | 'cap'
  | 'turban'
  | 'egal'
  | 'hijab'
  | 'fedora'
  | 'beret'
  | 'bucket'
  | 'headband'
  | 'hardHat'
  | 'cowboy'
  | 'graduation'
  | 'crown';
export type EyeStyle = 'circle' | 'oval' | 'smile' | 'wide' | 'lashes' | 'wink' | 'sleepy' | 'happy' | 'closed' | 'side';
export type EyeBrowStyle = 'none' | 'natural' | 'raised' | 'angry' | 'thick' | 'thin' | 'sad' | 'unibrow';
export type GlassesStyle = 'none' | 'round' | 'square' | 'sunglasses' | 'cat' | 'aviator' | 'halfRim' | 'monocle';
export type NoseStyle = 'short' | 'long' | 'round' | 'pointed' | 'wide' | 'button';
export type MouthStyle =
  | 'smile'
  | 'laugh'
  | 'peace'
  | 'grin'
  | 'open'
  | 'tongue'
  | 'smirk'
  | 'frown'
  | 'neutral'
  | 'surprised'
  | 'lipstick';
export type FacialHairStyle =
  | 'none'
  | 'stubble'
  | 'beard'
  | 'mustache'
  | 'goatee'
  | 'handlebar'
  | 'longBeard'
  | 'chinstrap'
  | 'soulPatch';
export type SkinDetail = 'none' | 'blush' | 'freckles' | 'mole' | 'wrinkles';
export type EarringStyle = 'none' | 'studs' | 'hoops' | 'drops';
export type TopStyle =
  | 'tshirt'
  | 'vneck'
  | 'polo'
  | 'tank'
  | 'striped'
  | 'graphic'
  | 'jersey'
  | 'shirt'
  | 'turtleneck'
  | 'sweater'
  | 'hoodie'
  | 'cardigan'
  | 'jacket'
  | 'blazer'
  | 'suit'
  | 'labCoat'
  | 'dress'
  | 'overalls';
export type BottomStyle = 'pants' | 'jeans' | 'ripped' | 'cargo' | 'joggers' | 'leggings' | 'shorts' | 'skirt' | 'longSkirt';
export type ShoeStyle = 'sneakers' | 'highTops' | 'boots' | 'formal' | 'loafers' | 'heels' | 'flats' | 'sandals' | 'barefoot';
export type AccessoryStyle =
  | 'none'
  | 'watch'
  | 'necklace'
  | 'badge'
  | 'bag'
  | 'backpack'
  | 'headset'
  | 'tie'
  | 'bowtie'
  | 'scarf'
  | 'laptop'
  | 'coffee'
  | 'phone'
  | 'clipboard';
export type Shape = 'rounded' | 'square' | 'circle' | 'none';

/** Every visual option of an avatar. `genConfig()` always returns a complete one. */
export interface AvatarFullConfig {
  sex: Sex;
  bodyType: BodyType;
  pose: Pose;
  /** Skin colour (face, neck, arms, legs). */
  faceColor: string;
  faceShape: FaceShape;
  earSize: EarSize;
  hairStyle: HairStyle;
  hairColor: string;
  hatStyle: HatStyle;
  hatColor: string;
  eyeStyle: EyeStyle;
  eyeColor: string;
  eyeBrowStyle: EyeBrowStyle;
  glassesStyle: GlassesStyle;
  noseStyle: NoseStyle;
  mouthStyle: MouthStyle;
  facialHairStyle: FacialHairStyle;
  skinDetail: SkinDetail;
  earringStyle: EarringStyle;
  topStyle: TopStyle;
  topColor: string;
  /** Secondary top colour: collars, stripes, inner shirt of a blazer, hoodie strings, tie. */
  topAccentColor: string;
  bottomStyle: BottomStyle;
  bottomColor: string;
  shoeStyle: ShoeStyle;
  shoeColor: string;
  accessoryStyle: AccessoryStyle;
  accessoryColor: string;
  /** Any CSS background value, including gradients. */
  bgColor: string;
}

export type AvatarConfig = Partial<AvatarFullConfig>;

export interface GenConfigOptions extends AvatarConfig {
  /** Same seed, same avatar. Without one, values are random. */
  seed?: string;
  /** Use a gradient background when `bgColor` is not given. */
  isGradient?: boolean;
}
