import { useTranslation } from 'react-i18next';
import { IconName } from '@monkvision/common-ui-web';
import { LoadingState } from '@monkvision/common';
import { ColorProp, InspectionCompliances, InspectionComplianceStatus } from '@monkvision/types';
import { getCoverageSectorLabelKey } from '../../utils';

function getStatusIcon(status?: InspectionComplianceStatus): { icon: IconName; color: ColorProp } {
  switch (status) {
    case InspectionComplianceStatus.COMPLIANT:
      return { icon: 'check-circle', color: 'success' };
    case InspectionComplianceStatus.NON_COMPLIANT:
      return { icon: 'error-outline', color: 'alert' };
    default:
      return { icon: 'warning-outline', color: 'caution' };
  }
}

/**
 * Params accepted by the useVideoCaptureComplianceResultView hook.
 */
export interface UseVideoCaptureComplianceResultViewParams {
  /**
   * The compliance result to build the view from, once available.
   */
  result?: InspectionCompliances;
  /**
   * Loading state of the inspection tasks started once the compliance result is resolved.
   */
  startTasksLoading: LoadingState;
}

/**
 * View model returned by the useVideoCaptureComplianceResultView hook.
 */
export interface VideoCaptureComplianceResultView {
  /**
   * The icon representing the compliance status.
   */
  icon: IconName;
  /**
   * The color associated with the compliance status.
   */
  color: ColorProp;
  /**
   * The translated message to display for the compliance result.
   */
  message: string;
  /**
   * Boolean indicating if the inspection tasks failed to start.
   */
  hasTaskError: boolean;
}

/**
 * Custom hook used to derive the icon, color and message displayed by the VideoCaptureComplianceResult component
 * from the compliance result and the state of the inspection tasks.
 */
export function useVideoCaptureComplianceResultView({
  result,
  startTasksLoading,
}: UseVideoCaptureComplianceResultViewParams): VideoCaptureComplianceResultView {
  const { t } = useTranslation();
  const { icon, color } = getStatusIcon(result?.status);

  let message: string;
  if (result?.status === InspectionComplianceStatus.NON_COMPLIANT) {
    const missingLabels = (result.issues?.completeness?.coverageByAngle ?? [])
      .filter((sector) => !sector.isCovered)
      .map((sector) => getCoverageSectorLabelKey(sector))
      .filter((labelKey): labelKey is string => !!labelKey)
      .map((labelKey) => t(labelKey));
    message = t('video.compliance.result.nonCompliant', { sectors: missingLabels.join(', ') });
  } else if (result?.status === InspectionComplianceStatus.COMPLIANT) {
    message = t('video.compliance.result.compliant');
  } else {
    message = t('video.compliance.result.unknown');
  }

  return { icon, color, message, hasTaskError: !!startTasksLoading.error };
}
