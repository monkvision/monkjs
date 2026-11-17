import { useCallback, useRef, useState } from 'react';
import { MonkApiConfig, useInspectionPoll } from '@monkvision/network';
import { useObjectMemo } from '@monkvision/common';
import {
  InspectionCompliances,
  InspectionComplianceCoverageSector,
  InspectionComplianceStatus,
} from '@monkvision/types';

const COMPLIANCE_POLLING_DELAY_MS = 2000;
const MAX_COMPLIANCE_POLL_ATTEMPTS = 15;

const COVERAGE_SECTOR_LABEL_KEYS = [
  'video.compliance.sectors.front',
  'video.compliance.sectors.frontRight',
  'video.compliance.sectors.rearRight',
  'video.compliance.sectors.rear',
  'video.compliance.sectors.rearLeft',
  'video.compliance.sectors.frontLeft',
];

/**
 * Maps a 360° coverage sector to the i18n key of its directional label, assuming the first sector (centered on 0°)
 * corresponds to the front of the vehicle, since the user is always instructed to start recording there.
 */
export function getCoverageSectorLabelKey(sector: InspectionComplianceCoverageSector): string {
  const sectorSize = sector.end - sector.start;
  const midAngle = (((sector.start + sectorSize / 2) % 360) + 360) % 360;
  const index = Math.round(midAngle / sectorSize) % COVERAGE_SECTOR_LABEL_KEYS.length;
  return COVERAGE_SECTOR_LABEL_KEYS[index];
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

  useInspectionPoll({
    id: inspectionId,
    apiConfig,
    delay: isChecking ? COMPLIANCE_POLLING_DELAY_MS : null,
    onSuccess: (state) => {
      attemptCountRef.current += 1;
      const inspection = state.inspections.find((entity) => entity.id === inspectionId);
      if (inspection?.compliances) {
        setResult(inspection.compliances);
        setIsChecking(false);
      } else if (attemptCountRef.current >= MAX_COMPLIANCE_POLL_ATTEMPTS) {
        setResult({ status: InspectionComplianceStatus.UNKNOWN });
        setIsChecking(false);
      }
    },
  });

  const checkCompliance = useCallback(() => {
    attemptCountRef.current = 0;
    setResult(undefined);
    setIsChecking(true);
  }, []);

  return useObjectMemo({ checkCompliance, isChecking, result });
}
