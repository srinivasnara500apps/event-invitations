import WoodenDoor from './WoodenDoor.vue'
import HomeDoor from './HomeDoor.vue'
import TempleDoor from './TempleDoor.vue'
import GiftDoor from './GiftDoor.vue'
import GrandDoor from './GrandDoor.vue'
import MangoLeafToran from './MangoLeafToran.vue'
import MarigoldGarland from './MarigoldGarland.vue'
import BrassDiya from './BrassDiya.vue'
import BananaPlant from './BananaPlant.vue'
import KalashPot from './KalashPot.vue'
import TempleGopuram from './TempleGopuram.vue'
import TempleBell from './TempleBell.vue'
import BuntingFlags from './BuntingFlags.vue'
import BalloonBunch from './BalloonBunch.vue'
import GiftBox from './GiftBox.vue'
import FloralSwag from './FloralSwag.vue'
import FairyLights from './FairyLights.vue'
import GlowLantern from './GlowLantern.vue'
import RangoliMuggu from './RangoliMuggu.vue'

/**
 * What stands at the entrance for each event type. Every part is optional except the door:
 *
 *   door    artwork for one leaf (DoorLeaf hinges and mirrors it)
 *   crown   above the frame (the temple's gopuram)
 *   top     hung across the top of the doorway (toran, bunting, flowers)
 *   side    hung down both frame posts (garlands, bells, lights)
 *   flank   standing outside both posts (banana plants, balloons)
 *   floor   at both bottom corners; fades as the doors open (diyas, kalash, gifts, lanterns)
 *   mark    written on the lintel instead of the round medallion (Telugu)
 *   rangoli drawn on the floor in front of the threshold (a muggu)
 *
 * Colours of the frame, lintel, threshold and background are in EntranceScreen.vue (.entrance--<type>).
 */
export const ENTRANCE_SCENES = Object.freeze({
  wedding: { door: WoodenDoor, top: MangoLeafToran, side: MarigoldGarland, floor: BrassDiya },
  birthday: { door: GiftDoor, top: BuntingFlags, flank: BalloonBunch, floor: GiftBox },
  housewarming: { door: HomeDoor, top: MangoLeafToran, flank: BananaPlant, floor: KalashPot, mark: 'శ్రీ', rangoli: RangoliMuggu },
  temple: { door: TempleDoor, crown: TempleGopuram, side: TempleBell, floor: BrassDiya, mark: 'ఓం' },
  special: { door: GrandDoor, top: FloralSwag, side: FairyLights, floor: GlowLantern },
})

/** Props a decoration understands for the given side: `side`, or the garland's colour `offset`. */
export function sideProps(component, side) {
  const accepted = component?.props ?? {}
  if ('side' in accepted) return { side }
  if ('offset' in accepted) return { offset: side === 'left' ? 0 : 1 }
  return {}
}
