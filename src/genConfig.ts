import { AVATAR_OPTIONS, AVATAR_PALETTES } from './options';
import { createRng, pick, pickWeighted } from './random';
import type { AvatarFullConfig, GenConfigOptions } from './types';

/**
 * Build a complete avatar config.
 *
 * - `genConfig()` gives a random avatar.
 * - `genConfig('alice@example.com')` always gives the same avatar for that string.
 * - `genConfig({ sex: 'woman', topColor: '#000' })` keeps the given values and fills in the rest
 *   (add `seed` to make the rest deterministic).
 */
export function genConfig(input?: string | GenConfigOptions): AvatarFullConfig {
  const opts: GenConfigOptions = typeof input === 'string' ? { seed: input } : { ...input };
  const { seed, isGradient, ...given } = opts;
  const rng = createRng(seed);
  const P = AVATAR_PALETTES;
  const O = AVATAR_OPTIONS;

  // Every field draws the same number of random values whatever the sex, so a
  // seed keeps producing the same values for the other fields when one is overridden.
  const sex = pick(rng, O.sex);
  const resolvedSex = given.sex ?? sex;
  const w = resolvedSex === 'woman';

  const bgA = pick(rng, P.bgColor);
  const bgB = pick(rng, P.bgColor);

  const generated: AvatarFullConfig = {
    sex: resolvedSex,
    bodyType: pickWeighted(rng, [['slim', 2], ['regular', 4], ['athletic', 2], ['broad', 1], ['plus', 1]] as const),
    pose: pickWeighted(rng, [['standing', 6], ['wave', 2], ['hips', 2], ['pockets', 2], ['raised', 1], ['crossed', 2]] as const),
    faceColor: pick(rng, P.faceColor),
    faceShape: pick(rng, O.faceShape),
    earSize: pick(rng, O.earSize),
    hairStyle: w
      ? pick(rng, ['womanLong', 'womanShort', 'ponytail', 'bun', 'curly', 'afro', 'pixie', 'wavy', 'braids', 'pigtails', 'topKnot', 'dreadlocks'] as const)
      : pick(rng, ['normal', 'thick', 'mohawk', 'curly', 'bald', 'buzz', 'sidePart', 'spiky', 'slickBack', 'afro', 'dreadlocks', 'topKnot'] as const),
    hairColor: pick(rng, P.hairColor),
    hatStyle: w
      ? pickWeighted(rng, [['none', 12], ['beanie', 1], ['cap', 1], ['hijab', 3], ['beret', 1], ['bucket', 1], ['headband', 1], ['fedora', 1]] as const)
      : pickWeighted(rng, [['none', 12], ['beanie', 1], ['cap', 1], ['turban', 1], ['egal', 1], ['fedora', 1], ['bucket', 1], ['hardHat', 1], ['cowboy', 1]] as const),
    hatColor: pick(rng, P.hatColor),
    eyeStyle: w
      ? pickWeighted(rng, [['circle', 2], ['oval', 2], ['smile', 1], ['wide', 1], ['lashes', 4], ['wink', 1], ['happy', 1], ['side', 1]] as const)
      : pickWeighted(rng, [['circle', 3], ['oval', 3], ['smile', 1], ['wide', 1], ['wink', 1], ['sleepy', 1], ['happy', 1], ['side', 1]] as const),
    eyeColor: pick(rng, P.eyeColor),
    eyeBrowStyle: w
      ? pickWeighted(rng, [['natural', 3], ['raised', 2], ['thin', 3], ['sad', 1], ['angry', 1]] as const)
      : pickWeighted(rng, [['natural', 4], ['raised', 1], ['angry', 1], ['thick', 3], ['sad', 1], ['unibrow', 1]] as const),
    glassesStyle: pickWeighted(rng, [['none', 10], ['round', 2], ['square', 2], ['sunglasses', 1], ['cat', 1], ['aviator', 1], ['halfRim', 1]] as const),
    noseStyle: pick(rng, O.noseStyle),
    mouthStyle: w
      ? pickWeighted(rng, [['smile', 3], ['laugh', 2], ['peace', 1], ['grin', 1], ['open', 1], ['smirk', 1], ['lipstick', 3], ['tongue', 1]] as const)
      : pickWeighted(rng, [['smile', 3], ['laugh', 2], ['peace', 1], ['grin', 2], ['open', 1], ['smirk', 1], ['neutral', 1], ['tongue', 1]] as const),
    facialHairStyle: w
      ? pickWeighted(rng, [['none', 1]] as const)
      : pickWeighted(rng, [['none', 8], ['stubble', 3], ['beard', 2], ['mustache', 1], ['goatee', 1], ['handlebar', 1], ['longBeard', 1], ['chinstrap', 1], ['soulPatch', 1]] as const),
    skinDetail: pickWeighted(rng, [['none', 5], ['blush', 4], ['freckles', 2], ['mole', 1], ['wrinkles', 1]] as const),
    earringStyle: w
      ? pickWeighted(rng, [['none', 3], ['studs', 2], ['hoops', 2], ['drops', 1]] as const)
      : pickWeighted(rng, [['none', 10], ['studs', 1]] as const),
    topStyle: w
      ? pick(rng, ['tshirt', 'vneck', 'tank', 'striped', 'graphic', 'shirt', 'turtleneck', 'sweater', 'hoodie', 'cardigan', 'jacket', 'blazer', 'labCoat', 'dress', 'dress', 'overalls'] as const)
      : pick(rng, ['tshirt', 'vneck', 'polo', 'tank', 'striped', 'graphic', 'jersey', 'shirt', 'turtleneck', 'sweater', 'hoodie', 'cardigan', 'jacket', 'blazer', 'suit', 'labCoat'] as const),
    topColor: pick(rng, P.topColor),
    topAccentColor: pick(rng, P.topAccentColor),
    bottomStyle: w
      ? pickWeighted(rng, [['pants', 2], ['jeans', 2], ['ripped', 1], ['leggings', 2], ['shorts', 1], ['skirt', 3], ['longSkirt', 2], ['joggers', 1]] as const)
      : pickWeighted(rng, [['pants', 3], ['jeans', 3], ['ripped', 1], ['cargo', 2], ['joggers', 2], ['shorts', 1]] as const),
    bottomColor: pick(rng, P.bottomColor),
    shoeStyle: w
      ? pickWeighted(rng, [['sneakers', 3], ['highTops', 1], ['boots', 2], ['heels', 2], ['flats', 2], ['loafers', 1], ['sandals', 1]] as const)
      : pickWeighted(rng, [['sneakers', 4], ['highTops', 2], ['boots', 2], ['formal', 2], ['loafers', 1], ['sandals', 1]] as const),
    shoeColor: pick(rng, P.shoeColor),
    accessoryStyle: pickWeighted(rng, [
      ['none', 6], ['watch', 1], ['necklace', 1], ['badge', 2], ['bag', 1], ['backpack', 1], ['headset', 1],
      ['tie', 1], ['bowtie', 1], ['scarf', 1], ['laptop', 2], ['coffee', 2], ['phone', 1], ['clipboard', 1],
    ] as const),
    accessoryColor: pick(rng, P.accessoryColor),
    bgColor: isGradient ? `linear-gradient(135deg, ${bgA} 0%, ${bgB === bgA ? '#FFFFFF' : bgB} 100%)` : bgA,
  };

  // Keep the top visible against the background.
  if (generated.topColor === bgA) {
    const i = P.topColor.indexOf(generated.topColor);
    generated.topColor = P.topColor[(i + 1) % P.topColor.length];
  }

  const defined = Object.fromEntries(
    Object.entries(given).filter(([, v]) => v !== undefined),
  ) as Partial<AvatarFullConfig>;

  return { ...generated, ...defined };
}
