import { useCallback, useRef, useState } from 'react';
import { MonkApiConfig, useInspectionPoll } from '@monkvision/network';
import { useObjectMemo } from '@monkvision/common';
import {
  CoverageSector,
  InspectionCompliances,
  InspectionComplianceCoverageSector,
  InspectionComplianceStatus,
  MissingAngleSights,
  ProgressStatus,
  TaskName,
  VehicleType,
} from '@monkvision/types';

const COMPLIANCE_POLLING_DELAY_MS = 2000;
const MAX_COMPLIANCE_POLL_ATTEMPTS = 15;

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

/**
 * Params accepted by the useVideoComplianceCheck hook.
 */
export interface UseVideoComplianceCheckParams {
  /**
   * The ID of the inspection to check the compliance of.
   */
  inspectionId: string;
  /**
   * The api config used to communicate with the API.
   */
  apiConfig: MonkApiConfig;
}

/**
 * Handle returned by the useVideoComplianceCheck hook.
 */
export interface VideoComplianceCheckHandle {
  /**
   * Starts polling the inspection until its video compliance result is available.
   */
  checkCompliance: () => void;
  /**
   * Boolean indicating if the compliance result is currently being polled for.
   */
  isChecking: boolean;
  /**
   * The compliance result of the inspection, once available.
   */
  result?: InspectionCompliances;
}

/**
 * Custom hook used to poll an inspection until its video compliance result (coverage status and missing angles) is
 * available. If no result is available after a number of attempts, the compliance status resolves to `UNKNOWN`
 * instead of polling indefinitely.
 */
export function useVideoComplianceCheck({
  inspectionId,
  apiConfig,
}: UseVideoComplianceCheckParams): VideoComplianceCheckHandle {
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<InspectionCompliances>();
  const attemptCountRef = useRef(0);

  const resolveAsUnknownIfOutOfAttempts = useCallback(() => {
    attemptCountRef.current += 1;
    if (attemptCountRef.current >= MAX_COMPLIANCE_POLL_ATTEMPTS) {
      setResult({ status: InspectionComplianceStatus.UNKNOWN });
      setIsChecking(false);
    }
  }, []);

  useInspectionPoll({
    id: inspectionId,
    apiConfig,
    delay: isChecking ? COMPLIANCE_POLLING_DELAY_MS : null,
    onSuccess: (state) => {
      const compliancesTask = state.tasks.find(
        (task) => task.inspectionId === inspectionId && task.name === TaskName.COMPLIANCES_VIDEO,
      );
      if (compliancesTask?.status === ProgressStatus.DONE) {
        const inspection = state.inspections.find((entity) => entity.id === inspectionId);
        setResult(inspection?.compliances ?? { status: InspectionComplianceStatus.UNKNOWN });
        setIsChecking(false);
      } else if (compliancesTask?.status === ProgressStatus.ERROR) {
        setResult({ status: InspectionComplianceStatus.UNKNOWN });
        setIsChecking(false);
      } else {
        resolveAsUnknownIfOutOfAttempts();
      }
    },
    onError: resolveAsUnknownIfOutOfAttempts,
  });

  const checkCompliance = useCallback(() => {
    attemptCountRef.current = 0;
    setResult(undefined);
    setIsChecking(true);
  }, []);

  return useObjectMemo({ checkCompliance, isChecking, result });
}
