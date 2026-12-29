import { useTranslation } from 'react-i18next';
import { Icon, Spinner } from '@monkvision/common-ui-web';
import { LoadingState } from '@monkvision/common';
import { InspectionCompliances } from '@monkvision/types';
import { VideoCapturePageLayout } from '../VideoCapturePageLayout';
import { useVideoCaptureComplianceResultView } from './hooks';
import { styles } from './VideoCaptureComplianceResult.styles';

/**
 * Props accepted by the VideoCaptureComplianceResult component.
 */
export interface VideoCaptureComplianceResultProps {
  /**
   * The ID of the inspection being captured, displayed alongside the error message if the inspection tasks fail
   * to start.
   */
  inspectionId: string;
  /**
   * Boolean indicating if the compliance result is currently being fetched.
   */
  isChecking: boolean;
  /**
   * The compliance result to display, once available.
   */
  result?: InspectionCompliances;
  /**
   * Loading state of the inspection tasks started once the compliance result is resolved.
   */
  startTasksLoading: LoadingState;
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
  inspectionId,
  isChecking,
  result,
  startTasksLoading,
  onContinue,
}: VideoCaptureComplianceResultProps) {
  const { t } = useTranslation();
  const { icon, color, message, hasTaskError } = useVideoCaptureComplianceResultView({
    result,
    startTasksLoading,
  });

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

  return (
    <VideoCapturePageLayout
      showBackdrop
      showLogo={false}
      showTitle={false}
      showConfirmButton
      confirmButtonProps={{
        children: t('video.compliance.result.continue'),
        onClick: onContinue,
        loading: startTasksLoading.isLoading,
        disabled: startTasksLoading.isLoading || hasTaskError,
      }}
    >
      <div style={styles['content']}>
        {hasTaskError ? (
          <>
            <Icon icon='error-outline' primaryColor='alert' size={80} />
            <p style={styles['message']}>
              {t('video.processing.error')} {inspectionId}
            </p>
          </>
        ) : (
          <>
            <Icon icon={icon} primaryColor={color} size={80} />
            <p style={styles['message']}>{message}</p>
          </>
        )}
      </div>
    </VideoCapturePageLayout>
  );
}
