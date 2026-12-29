import { useEffect, useRef, useState } from 'react';
import { sights as sightsCatalog } from '@monkvision/sights';
import { useObjectMemo } from '@monkvision/common';
import { MonkApiConfig } from '@monkvision/network';
import {
  DeviceOrientation,
  InspectionCompliances,
  InspectionComplianceStatus,
  MissingAngleSights,
  Sight,
  TaskName,
  VehicleType,
} from '@monkvision/types';
import { PhotoCaptureProps } from '../../PhotoCapture/PhotoCapture';
import { getMissingSightIds } from '../utils';

/**
 * Params accepted by the useMissingAngleRecovery hook.
 */
export interface UseMissingAngleRecoveryParams {
  /**
   * The ID of the inspection being captured.
   */
  inspectionId: string;
  /**
   * The api config used to communicate with the API.
   */
  apiConfig: MonkApiConfig;
  /**
   * The language used by the recovery PhotoCapture screen, in non-hybrid mode.
   */
  lang?: string;
  /**
   * The additional tasks to start, in non-hybrid mode.
   */
  additionalTasks?: TaskName[];
  /**
   * The tasks to start once the recovery PhotoCapture screen is complete, in non-hybrid mode.
   */
  startTasksOnComplete?: boolean | TaskName[];
  /**
   * The device orientation to enforce on the recovery PhotoCapture screen, in non-hybrid mode.
   */
  enforceOrientation?: DeviceOrientation;
  /**
   * The vehicle type used to resolve `missingAngleSights`.
   */
  defaultVehicleType: VehicleType;
  /**
   * Mapping used to resolve which Sight(s) to use for a vehicle sector not covered by the video.
   */
  missingAngleSights?: MissingAngleSights;
  /**
   * Boolean indicating if the VideoCapture component is configured in hybrid mode.
   */
  enableHybridVideo: boolean;
  /**
   * The hybrid mode PhotoCapture config, used to avoid adding duplicate sights to its sight list.
   */
  photoCaptureConfig: PhotoCaptureProps | null;
  /**
   * The video compliance result, once available.
   */
  complianceResult?: InspectionCompliances;
  /**
   * Boolean indicating, in non-hybrid mode, if the compliance result screen is currently being displayed. The
   * recovery flow (starting the tasks, or navigating to the recovery PhotoCapture screen) only runs once this is
   * true, so it doesn't run ahead of the user confirming the end of the video capture.
   */
  isComplianceResultScreenActive: boolean;
  /**
   * Callback called, in non-hybrid mode, to start the inspection tasks directly when no additional picture is
   * needed to cover the missing angles.
   */
  startTasks: () => void;
  /**
   * Callback called, in non-hybrid mode, once the recovery PhotoCapture screen is complete.
   */
  onMissingSightsPhotoCaptureComplete: () => void;
  /**
   * Callback called, in non-hybrid mode, to navigate to the recovery PhotoCapture screen.
   */
  onNavigateToPhotoCapture: () => void;
}

/**
 * Handle returned by the useMissingAngleRecovery hook.
 */
export interface MissingAngleRecoveryHandle {
  /**
   * The Sights resolved for the vehicle sectors not covered by the video, to be added to the hybrid mode
   * PhotoCapture sight list.
   */
  missingSights: Sight[];
  /**
   * The config of the recovery PhotoCapture screen used, in non-hybrid mode, to take pictures of the vehicle
   * sectors not covered by the video.
   */
  missingSightsPhotoCaptureConfig: PhotoCaptureProps | null;
}

/**
 * Custom hook used to resolve, once the video compliance result is available, which Sights should be used to cover
 * the vehicle sectors that were not covered by the video, and route the capture flow accordingly : merging them into
 * the hybrid mode PhotoCapture sight list, directing the user to a dedicated recovery PhotoCapture screen in
 * non-hybrid mode, or starting the inspection tasks directly if the video is compliant (or no Sight could be
 * resolved for the missing angles).
 */
export function useMissingAngleRecovery({
  inspectionId,
  apiConfig,
  lang,
  additionalTasks,
  startTasksOnComplete,
  enforceOrientation,
  defaultVehicleType,
  missingAngleSights,
  enableHybridVideo,
  photoCaptureConfig,
  complianceResult,
  isComplianceResultScreenActive,
  startTasks,
  onMissingSightsPhotoCaptureComplete,
  onNavigateToPhotoCapture,
}: UseMissingAngleRecoveryParams): MissingAngleRecoveryHandle {
  const [missingSights, setMissingSights] = useState<Sight[]>([]);
  const [missingSightsPhotoCaptureConfig, setMissingSightsPhotoCaptureConfig] =
    useState<PhotoCaptureProps | null>(null);
  const handledResultRef = useRef<InspectionCompliances | undefined>(undefined);

  useEffect(() => {
    if (!complianceResult) {
      return;
    }
    const coverageByAngle = complianceResult.issues?.completeness?.coverageByAngle ?? [];
    const newMissingSights = getMissingSightIds(
      coverageByAngle,
      defaultVehicleType,
      missingAngleSights,
    )
      .map((id) => sightsCatalog[id])
      .filter((sight): sight is Sight => !!sight);

    if (enableHybridVideo) {
      if (complianceResult.status === InspectionComplianceStatus.NON_COMPLIANT) {
        setMissingSights((prev) => {
          const existingIds = [...(photoCaptureConfig?.sights ?? []), ...prev].map((s) => s.id);
          const additions = newMissingSights.filter((sight) => !existingIds.includes(sight.id));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      }
      return;
    }

    // Only video mode : wait for the user to confirm the end of the video capture (compliance result screen
    // active) before routing the flow, so a result arriving earlier (e.g. while frames are still uploading)
    // doesn't navigate away or start tasks behind the still-displayed processing screen.
    if (!isComplianceResultScreenActive) {
      return;
    }

    // This result was already routed once (e.g. the user went through the recovery PhotoCapture screen and
    // returned here) : don't route it again, or the user would be sent back to the recovery screen in a loop.
    if (handledResultRef.current === complianceResult) {
      return;
    }
    handledResultRef.current = complianceResult;

    // If the video isn't compliant and sights can be resolved for the missing angles, take pictures of these
    // angles before starting the inspection tasks. Otherwise (compliant, unknown, or no sight configured for the
    // missing angles), just start the tasks directly.
    if (
      complianceResult.status === InspectionComplianceStatus.NON_COMPLIANT &&
      newMissingSights.length > 0
    ) {
      setMissingSightsPhotoCaptureConfig({
        inspectionId,
        apiConfig,
        lang,
        sights: newMissingSights,
        additionalTasks,
        startTasksOnComplete,
        enforceOrientation,
        onComplete: onMissingSightsPhotoCaptureComplete,
      });
      onNavigateToPhotoCapture();
    } else {
      startTasks();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complianceResult, isComplianceResultScreenActive]);

  return useObjectMemo({ missingSights, missingSightsPhotoCaptureConfig });
}
