import bedroomDay from '../../assets/environment/bedroom/bedroom-day.webp';
import bedroomNight from '../../assets/environment/bedroom/bedroom-night.webp';
import bedroomProps from '../../assets/objects/bedroom/bedroom-props.webp';
import bathroom from '../../assets/environment/bathroom/bathroom.webp';
import bathProps from '../../assets/objects/bath/bath-props.webp';
import healthProps from '../../assets/objects/health/health-props.webp';
import shopProps from '../../assets/objects/shop/shop-props.webp';
import yarnBallBlue from '../../assets/objects/toys/yarn-ball-blue.webp';
import kitchen from '../../assets/environment/kitchen/kitchen-background.webp';
import kittenWalk from '../../assets/characters/kitten/kitten-walk.webp';
import kittenPlay from '../../assets/characters/kitten/kitten-play.webp';
import kittenGuess from '../../assets/characters/kitten/kitten-guess.webp';
import fish from '../../assets/objects/fish.webp';
import kittenMotion from '../../assets/characters/kitten/kitten-feeding-motion.webp';
import kittenRig from '../../assets/characters/kitten/kitten-rig.webp';
import ownerRig from '../../assets/characters/owner/owner-rig.webp';
import lowHand from '../../assets/characters/owner/owner-feeding-low.webp';
import bowls from '../../assets/objects/bowls/ceramic-bowls.webp';
import yarnBall from '../../assets/objects/toys/yarn-ball.webp';
import treats from '../../assets/objects/food/food-atlas.webp';

/** Wearable overlays, named sheet-item (walk-hat, play-bow, ...). */
export const wearSheets = Object.fromEntries(Object.entries(
  import.meta.glob<string>('../../assets/characters/kitten/wear/*.webp', { eager: true, query: '?url', import: 'default' }),
).map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url])) as Record<string, string>;

/** The wall and ceiling above each room, for tall screens (only the rooms that have one). */
export const roomTops = Object.fromEntries(Object.entries(import.meta.glob<string>('../../assets/environment/*/*-top.webp', { eager: true, query: '?url', import: 'default' }))
  .map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url]));
/** Lamp-lit evening pictures of the rooms that have one. */
export const roomNights = Object.fromEntries(Object.entries(import.meta.glob<string>('../../assets/environment/{kitchen,bathroom}/*-night*.webp', { eager: true, query: '?url', import: 'default' }))
  .filter(([path]) => !path.endsWith('-top.webp'))
  .map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url]));
/** The drawn UI icons, also used inside the scene (wish bubbles, butterfly, dust, foam). */
export const uiIcons = Object.fromEntries(Object.entries(import.meta.glob<string>('../../assets/ui/icons/*.png', { eager: true, query: '?url', import: 'default' }))
  .map(([path, url]) => [path.split('/').pop()!.replace('.png', ''), url]));
export const feedingAssets = { kitchen, shopProps, yarnBallBlue, healthProps, bathroom, bathProps, bedroomDay, bedroomNight, bedroomProps, kittenRig, kittenWalk, kittenPlay, kittenGuess, fish, kittenMotion, ownerRig, lowHand, bowls, treats, yarnBall };
