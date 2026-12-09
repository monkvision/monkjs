import { useTranslation } from 'react-i18next';
import { Icon, IconName, Spinner } from '@monkvision/common-ui-web';
import { ColorProp, InspectionCompliances, InspectionComplianceStatus } from '@monkvision/types';
import { getCoverageSectorLabelKey } from '../hooks';
import { VideoCapturePageLayout } from '../VideoCapturePageLayout';
import { styles } from './VideoCaptureComplianceResult.styles';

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

function getStatusMessageKey(status?: InspectionComplianceStatus): string {
  switch (status) {
    case InspectionComplianceStatus.COMPLIANT:
      return 'video.compliance.result.compliant';
    case InspectionComplianceStatus.NON_COMPLIANT:
      return 'video.compliance.result.nonCompliant';
    default:
      return 'video.compliance.result.unknown';
  }
}

/**
 * Props accepted by the VideoCaptureComplianceResult component.
 */
export interface VideoCaptureComplianceResultProps {
  /**
   * Boolean indicating if the compliance result is currently being fetched.
   */
  isChecking: boolean;
  /**
   * The compliance result to display, once available.
   */
  result?: InspectionCompliances;
  /**
   * Callback called when the user clicks the continue button.
   */
  onContinue?: () => void;
}

/**
 * Screen displayed inside the VideoCapture flow after the inspection tasks are started. It shows a
 * loading indicator while the compliance check is in progress, then displays whether the video inspection
 * is compliant and lists any uncovered vehicle sectors when it is not.
 */
export function VideoCaptureComplianceResult({
  isChecking,
  result,
  onContinue,
}: VideoCaptureComplianceResultProps) {
  const { t } = useTranslation();

  if (isChecking || !result) {
    return (
      <VideoCapturePageLayout
        showBackdrop
        showLogo={false}
        showTitle={false}
        showConfirmButton={false}
      >
        <div style={styles['content']}>
          <Spinner size={60} primaryColor='primary' />
          <p style={styles['message']}>{t('video.compliance.checking')}</p>
        </div>
      </VideoCapturePageLayout>
    );
  }

  const { icon, color } = getStatusIcon(result.status);
  const missingLabels =
    result.issues?.completeness?.coverageByAngle
      .filter((sector) => !sector.isCovered)
      .map((sector) => getCoverageSectorLabelKey(sector))
      .filter((labelKey): labelKey is string => !!labelKey)
      .map((labelKey) => t(labelKey)) ?? [];
  const message =
    result.status === InspectionComplianceStatus.NON_COMPLIANT
      ? t('video.compliance.result.nonCompliant', { sectors: missingLabels.join(', ') })
      : t(getStatusMessageKey(result.status));

  return (
    <VideoCapturePageLayout
      showBackdrop
      showLogo={false}
      showTitle={false}
      showConfirmButton
      confirmButtonProps={{
        children: t('video.compliance.result.continue'),
        onClick: onContinue,
      }}
    >
      <div style={styles['content']}>
        <Icon icon={icon} primaryColor={color} size={80} />
        <p style={styles['message']}>{message}</p>
      </div>
    </VideoCapturePageLayout>
  );
}
