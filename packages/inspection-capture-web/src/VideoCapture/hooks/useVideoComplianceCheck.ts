import { useCallback, useRef, useState } from 'react';
import { MonkApiConfig, useInspectionPoll } from '@monkvision/network';
import { useObjectMemo } from '@monkvision/common';
import {
  InspectionCompliances,
  InspectionComplianceStatus,
  ProgressStatus,
  TaskName,
} from '@monkvision/types';

const COMPLIANCE_POLLING_DELAY_MS = 2000;
const MAX_COMPLIANCE_POLL_ATTEMPTS = 15;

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
