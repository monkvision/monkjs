import {
  CoverageSector,
  InspectionComplianceCoverageSector,
  MissingAngleSights,
  VehicleType,
} from '@monkvision/types';

const COVERAGE_SECTORS = Object.values(CoverageSector);

/**
 * Maps a 360° coverage sector to its directional sector, assuming the first sector (centered on 0°) corresponds to
 * the front of the vehicle, since the user is always instructed to start recording there. Returns `undefined` if the
 * sector's width doesn't divide 360° into as many bins as `COVERAGE_SECTORS` has : this means the API is returning a
 * different number of coverage bins than this mapping supports, so the index can't be trusted to point to the right
 * direction anymore.
 */
export function getCoverageSector(
  sector: InspectionComplianceCoverageSector,
): CoverageSector | undefined {
  const sectorSize = sector.end - sector.start;
  if (Math.round(360 / sectorSize) !== COVERAGE_SECTORS.length) {
    return undefined;
  }
  const midAngle = (((sector.start + sectorSize / 2) % 360) + 360) % 360;
  const index = Math.round(midAngle / sectorSize) % COVERAGE_SECTORS.length;
  return COVERAGE_SECTORS[index];
}

/**
 * Maps a 360° coverage sector to the i18n key of its directional label, or `undefined` if the sector could not be
 * mapped to a known direction.
 *
 * @see getCoverageSector
 */
export function getCoverageSectorLabelKey(
  sector: InspectionComplianceCoverageSector,
): string | undefined {
  const coverageSector = getCoverageSector(sector);
  return coverageSector ? `video.compliance.sectors.${coverageSector}` : undefined;
}

/**
 * Resolves the IDs of the Sights that should be used to take a picture of the vehicle sectors that were not covered
 * by the video, using the `missingAngleSights` mapping for the given vehicle type.
 */
export function getMissingSightIds(
  coverageByAngle: InspectionComplianceCoverageSector[],
  vehicleType: VehicleType,
  missingAngleSights?: MissingAngleSights,
): string[] {
  const sightsByCoverageSector = missingAngleSights?.[vehicleType];
  if (!sightsByCoverageSector) {
    return [];
  }
  const sightIds = coverageByAngle
    .filter((sector) => !sector.isCovered)
    .flatMap((sector) => {
      const coverageSector = getCoverageSector(sector);
      return coverageSector ? sightsByCoverageSector[coverageSector] ?? [] : [];
    })
    .filter((sightId): sightId is string => !!sightId);
  return Array.from(new Set(sightIds));
}
