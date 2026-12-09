import { CoverageSector, MissingAngleSights, VehicleType } from '@monkvision/types';

/**
 * Default `missingAngleSights` mapping used by the VideoCapture component when no custom mapping is provided,
 * resolving one representative sight per vehicle type and coverage sector.
 *
 * For each vehicle type, the sight is picked from that type's model in the sight catalog as the one whose own
 * angle is the closest to the coverage sector's center angle (FRONT=0°, FRONT_LEFT=60°, REAR_LEFT=120°, REAR=180°,
 * REAR_RIGHT=240°, FRONT_RIGHT=300°).
 *
 * `VehicleType.CITY` is intentionally omitted : there is no dedicated model for it in the sight catalog to derive
 * fallback sights from.
 */
export const DEFAULT_MISSING_ANGLE_SIGHTS: MissingAngleSights = {
  [VehicleType.SEDAN]: {
    [CoverageSector.FRONT]: 'haccord-8YjMcu0D',
    [CoverageSector.FRONT_LEFT]: 'haccord-QKfhXU7o',
    [CoverageSector.REAR_LEFT]: 'haccord-Qel0qUky',
    [CoverageSector.REAR]: 'haccord-ps7cWy6K',
    [CoverageSector.REAR_RIGHT]: 'haccord-sorgeRJ7',
    [CoverageSector.FRONT_RIGHT]: 'haccord-EfRIciFr',
  },
  [VehicleType.CUV]: {
    [CoverageSector.FRONT]: 'fesc20-H1dfdfvH',
    [CoverageSector.FRONT_LEFT]: 'fesc20-hp3Tk53x',
    [CoverageSector.REAR_LEFT]: 'fesc20-P470Q-jm',
    [CoverageSector.REAR]: 'fesc20-X8k7UFGf',
    [CoverageSector.REAR_RIGHT]: 'fesc20-r_UeXQRO',
    [CoverageSector.FRONT_RIGHT]: 'fesc20-CEGtqHkk',
  },
  [VehicleType.HATCHBACK]: {
    [CoverageSector.FRONT]: 'ffocus18-XlfgjQb9',
    [CoverageSector.FRONT_LEFT]: 'ffocus18-QKfhXU7o',
    [CoverageSector.REAR_LEFT]: 'ffocus18-vFR9PKjB',
    [CoverageSector.REAR]: 'ffocus18-X2LDjCvr',
    [CoverageSector.REAR_RIGHT]: 'ffocus18-Wo8PkcLF',
    [CoverageSector.FRONT_RIGHT]: 'ffocus18-zgLKB-Do',
  },
  [VehicleType.VAN]: {
    [CoverageSector.FRONT]: 'ftransit18-wyXf7MTv',
    [CoverageSector.FRONT_LEFT]: 'ftransit18-xyp1rU0h',
    [CoverageSector.REAR_LEFT]: 'ftransit18-klUp8BS4',
    [CoverageSector.REAR]: 'ftransit18-NwBMLo3Z',
    [CoverageSector.REAR_RIGHT]: 'ftransit18-qmLP7A-b',
    [CoverageSector.FRONT_RIGHT]: 'ftransit18-TkXihCj4',
  },
  [VehicleType.MINIVAN]: {
    [CoverageSector.FRONT]: 'tsienna20-YwrRNr9n',
    [CoverageSector.FRONT_LEFT]: 'tsienna20-Ia0SGJ6z',
    [CoverageSector.REAR_LEFT]: 'tsienna20-ouPvuX-j',
    [CoverageSector.REAR]: 'tsienna20-qA3aAUUq',
    [CoverageSector.REAR_RIGHT]: 'tsienna20-QIMXlb0L',
    [CoverageSector.FRONT_RIGHT]: 'tsienna20-xtDcn3GS',
  },
  [VehicleType.PICKUP]: {
    [CoverageSector.FRONT]: 'ff150-zXbg0l3z',
    [CoverageSector.FRONT_LEFT]: 'ff150-g_xBOOS2',
    [CoverageSector.REAR_LEFT]: 'ff150-xbOhu7nK',
    [CoverageSector.REAR]: 'ff150-nF_oFvhI',
    [CoverageSector.REAR_RIGHT]: 'ff150-2WUJ179s',
    [CoverageSector.FRONT_RIGHT]: 'ff150-OviO2DlY',
  },
  [VehicleType.LARGE_SUV]: {
    [CoverageSector.FRONT]: 'jgc21-QIvfeg0X',
    [CoverageSector.FRONT_LEFT]: 'jgc21-RE3li6rE',
    [CoverageSector.REAR_LEFT]: 'jgc21-ESc0HCzy',
    [CoverageSector.REAR]: 'jgc21-tbF2Ax8v',
    [CoverageSector.REAR_RIGHT]: 'jgc21-JerG7oW5',
    [CoverageSector.FRONT_RIGHT]: 'jgc21-QwNQX0Cr',
  },
  [VehicleType.HGV]: {
    [CoverageSector.FRONT]: 'man12-AUlxkp6e',
    [CoverageSector.FRONT_LEFT]: 'man12-u8GNhGqe',
    [CoverageSector.REAR_LEFT]: 'man12-aOHkUnUo',
    [CoverageSector.REAR]: 'man12-E3yAloDS',
    [CoverageSector.REAR_RIGHT]: 'man12-2VHq5s6d',
    [CoverageSector.FRONT_RIGHT]: 'man12-YIhu2ntW',
  },
  [VehicleType.COUPE]: {
    [CoverageSector.FRONT]: 'bmwm2-l96AJ5de',
    [CoverageSector.FRONT_LEFT]: 'bmwm2-AqF5mNz9',
    [CoverageSector.REAR_LEFT]: 'bmwm2-KKPVA9pW',
    [CoverageSector.REAR]: 'bmwm2-Srim23pu',
    [CoverageSector.REAR_RIGHT]: 'bmwm2-9kWhK5rh',
    [CoverageSector.FRONT_RIGHT]: 'bmwm2-9fZT3SW8',
  },
  [VehicleType.SUV]: {
    [CoverageSector.FRONT]: 'jgc21-QIvfeg0X',
    [CoverageSector.FRONT_LEFT]: 'jgc21-RE3li6rE',
    [CoverageSector.REAR_LEFT]: 'jgc21-ESc0HCzy',
    [CoverageSector.REAR]: 'jgc21-tbF2Ax8v',
    [CoverageSector.REAR_RIGHT]: 'jgc21-JerG7oW5',
    [CoverageSector.FRONT_RIGHT]: 'jgc21-QwNQX0Cr',
  },
};
