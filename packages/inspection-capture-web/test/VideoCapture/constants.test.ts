import { CoverageSector, VehicleType } from '@monkvision/types';
import { DEFAULT_MISSING_ANGLE_SIGHTS } from '../../src/VideoCapture/constants';

const ALL_SECTORS = Object.values(CoverageSector);

describe('DEFAULT_MISSING_ANGLE_SIGHTS constant', () => {
  it('should not define a mapping for VehicleType.CITY', () => {
    expect(DEFAULT_MISSING_ANGLE_SIGHTS[VehicleType.CITY]).toBeUndefined();
  });

  it.each(Object.values(VehicleType).filter((vehicleType) => vehicleType !== VehicleType.CITY))(
    'should map all 6 coverage sectors for VehicleType.%s',
    (vehicleType) => {
      expect(Object.keys(DEFAULT_MISSING_ANGLE_SIGHTS[vehicleType] ?? {}).sort()).toEqual(
        [...ALL_SECTORS].sort(),
      );
    },
  );

  it('should only use non-empty string sight IDs', () => {
    Object.values(DEFAULT_MISSING_ANGLE_SIGHTS).forEach((sightsBySector) => {
      Object.values(sightsBySector ?? {}).forEach((sightId) => {
        expect(typeof sightId).toBe('string');
        expect(sightId).not.toHaveLength(0);
      });
    });
  });
});
