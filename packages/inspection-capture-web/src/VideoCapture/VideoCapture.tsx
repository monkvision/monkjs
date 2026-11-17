import {
  useDeviceOrientation,
  useI18nSync,
  useLoadingState,
  usePreventExit,
} from '@monkvision/common';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, CameraHUDProps } from '@monkvision/camera-web';
import { MonkApiConfig } from '@monkvision/network';
import {
  ColorProp,
  InspectionComplianceStatus,
  TaskName,
  VideoUploadStrategy,
  type BaseVideoCaptureConfig,
  type VideoCaptureHybridConfig,
} from '@monkvision/types';
import { useMonitoring } from '@monkvision/monitoring';
import { BackdropDialog, IconName, InspectionGallery, Spinner } from '@monkvision/common-ui-web';
import { styles, useVideoCaptureStyles } from './VideoCapture.styles';
import { VideoCapturePermissions } from './VideoCapturePermissions';
import { VideoCaptureHUD, VideoCaptureHUDProps } from './VideoCaptureHUD';
import { useStartTasksOnComplete } from '../hooks';
import {
  getCoverageSectorLabelKey,
  useFastMovementsDetection,
  useGetInspection,
  useHybridVideoState,
  useVideoComplianceCheck,
} from './hooks';
import { VideoCaptureTutorial } from './VideoCaptureTutorial';
import { PhotoCapture, PhotoCaptureProps } from '../PhotoCapture/PhotoCapture';
import { VideoCaptureScreen } from './types';

function getComplianceResultIcon(status?: InspectionComplianceStatus): {
  icon: IconName;
  color: ColorProp;
} {
  switch (status) {
    case InspectionComplianceStatus.COMPLIANT:
      return { icon: 'check-circle', color: 'success' };
    case InspectionComplianceStatus.NON_COMPLIANT:
      return { icon: 'error-outline', color: 'alert' };
    default:
      return { icon: 'warning-outline', color: 'caution' };
  }
}

function getComplianceResultMessageKey(status?: InspectionComplianceStatus): string {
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
 * Base props shared by all VideoCapture configurations.
 */
export interface BaseVideoCaptureProps {
  /**
   * The ID of the inspection to add the video frames to.
   */
  inspectionId: string;
  /**
   * The api config used to communicate with the API. Make sure that the user described in the auth token is the same
   * one as the one that created the inspection provided in the `inspectionId` prop.
   */
  apiConfig: MonkApiConfig;
  /**
   * Callback called when the inspection is complete (after all workflows are finished).
   */
  onComplete?: () => void;
  /**
   * The language to be used by this component.
   *
   * @default en
   */
  lang?: string;
  /**
   * Callback called after a picture is taken. Hybrid mode only.
   */
  onPictureTaken?: PhotoCaptureProps['onPictureTaken'];
  /**
   * Callback called when the user clicks on the close video button.
   */
  onCloseVideo?: () => void;
}

/**
 * Props of the VideoCapture component.
 */
export type VideoCaptureProps = BaseVideoCaptureProps & BaseVideoCaptureConfig;

/**
 * Props of the VideoCapture component when photo capture is enabled (hybrid mode).
 */
export type HybridVideoProps = BaseVideoCaptureProps & VideoCaptureHybridConfig;

// No ts-doc for this component : the component exported is VideoCaptureHOC
export function VideoCapture(props: VideoCaptureProps) {
  const {
    inspectionId,
    apiConfig,
    additionalTasks,
    startTasksOnComplete,
    enforceOrientation,
    minRecordingDuration = 15000,
    maxRetryCount = 3,
    videoUploadStrategy = VideoUploadStrategy.ADAPTIVE_UPLOAD_RATE,
    frameSelectionInterval = 1000,
    targetFramesCount = 40,
    enableFastWalkingWarning = true,
    enablePhoneShakingWarning = false,
    fastWalkingWarningCooldown = 1000,
    phoneShakingWarningCooldown = 1000,
    enableBlurryFramesWarning = true,
    blurryFramesWarningCooldown = 1000,
    enableVideoTutorial = true,
    enableBeautyShotExtraction = true,
    onComplete,
    lang,
    onCloseVideo,
    showCloseVideoButton,
  } = props;
  useI18nSync(lang);
  const { t } = useTranslation();
  const { complianceCheckOverlayStyle, complianceCheckLabelStyle } = useVideoCaptureStyles();
  const [screen, setScreen] = useState(VideoCaptureScreen.PERMISSIONS);
  const [isRecording, setIsRecording] = useState(false);
  const { handleError } = useMonitoring();
  const {
    onDeviceOrientationEvent,
    onSelectedFrameScore,
    fastMovementsWarning,
    onWarningDismiss,
    resetDetection,
  } = useFastMovementsDetection({
    isRecording,
    enableFastWalkingWarning,
    enablePhoneShakingWarning,
    fastWalkingWarningCooldown,
    phoneShakingWarningCooldown,
    enableBlurryFramesWarning,
    blurryFramesWarningCooldown,
  });
  const { alpha, requestCompassPermission } = useDeviceOrientation({ onDeviceOrientationEvent });
  const { allowRedirect } = usePreventExit(true);
  const { enableHybridVideo, photoCaptureConfig } = useHybridVideoState({ props, allowRedirect });
  const inspectionLoading = useLoadingState();
  const { isInspectionCompleted, shouldSkipVideo } = useGetInspection({
    inspectionId,
    apiConfig,
    loading: inspectionLoading,
    enableHybridVideo,
    onCompleted: () => setScreen(VideoCaptureScreen.GALLERY),
    onShouldSkipVideo: () => {
      setScreen((current) =>
        current !== VideoCaptureScreen.PERMISSIONS ? VideoCaptureScreen.PHOTO_CAPTURE : current,
      );
    },
  });
  const startTasksLoading = useLoadingState();

  const startTasks = useStartTasksOnComplete({
    inspectionId,
    apiConfig,
    additionalTasks: [...(additionalTasks ?? []), TaskName.DAMAGE_DETECTION],
    startTasksOnComplete,
    loading: startTasksLoading,
  });

  const {
    checkCompliance,
    isChecking: isCheckingCompliance,
    result: complianceResult,
  } = useVideoComplianceCheck({ inspectionId, apiConfig });

  const handleInspectionCompleted = () => {
    startTasks()
      .then(() => {
        allowRedirect();
        checkCompliance();
      })
      .catch((err) => {
        startTasksLoading.onError(err);
        handleError(err);
      });
  };

  const handleVideoCaptureCompleted = () => {
    if (enableHybridVideo) {
      setScreen(VideoCaptureScreen.PHOTO_CAPTURE);
    } else {
      handleInspectionCompleted();
    }
  };

  const handlePermissionsSuccess = () => {
    if (isInspectionCompleted) {
      setScreen(VideoCaptureScreen.GALLERY);
    } else if (shouldSkipVideo) {
      setScreen(VideoCaptureScreen.PHOTO_CAPTURE);
    } else {
      setScreen(enableVideoTutorial ? VideoCaptureScreen.TUTORIAL : VideoCaptureScreen.CAPTURE);
    }
  };

  const videoCaptureHudProps: Omit<VideoCaptureHUDProps, keyof CameraHUDProps> = {
    inspectionId,
    maxRetryCount,
    apiConfig,
    minRecordingDuration,
    videoUploadStrategy,
    frameSelectionInterval,
    targetFramesCount,
    enforceOrientation,
    isRecording,
    setIsRecording,
    alpha,
    fastMovementsWarning,
    onWarningDismiss,
    resetDetection,
    onSelectedFrameScore,
    startTasksLoading,
    inspectionLoading,
    enableHybridVideo,
    onComplete: handleVideoCaptureCompleted,
    onCloseVideo,
    showCloseVideoButton,
  };

  const missingCoverageSectorLabels =
    complianceResult?.issues?.completeness?.coverageByAngle
      .filter((sector) => !sector.isCovered)
      .map((sector) => t(getCoverageSectorLabelKey(sector))) ?? [];
  const { icon: complianceResultIcon, color: complianceResultIconColor } = getComplianceResultIcon(
    complianceResult?.status,
  );
  const complianceResultMessage =
    complianceResult?.status === InspectionComplianceStatus.NON_COMPLIANT
      ? t('video.compliance.result.nonCompliant', {
          sectors: missingCoverageSectorLabels.join(', '),
        })
      : t(getComplianceResultMessageKey(complianceResult?.status));

  return (
    <div style={styles['container']}>
      {screen === VideoCaptureScreen.PERMISSIONS && (
        <VideoCapturePermissions
          requestCompassPermission={requestCompassPermission}
          onSuccess={handlePermissionsSuccess}
        />
      )}
      {screen === VideoCaptureScreen.TUTORIAL && (
        <VideoCaptureTutorial
          enforceOrientation={enforceOrientation}
          onClose={() => setScreen(VideoCaptureScreen.CAPTURE)}
        />
      )}
      {screen === VideoCaptureScreen.GALLERY && (
        <InspectionGallery
          inspectionId={inspectionId}
          apiConfig={apiConfig}
          captureMode={enableHybridVideo}
          sights={photoCaptureConfig?.sights ?? []}
          lang={lang}
          showBackButton={!isInspectionCompleted}
          enableBeautyShotExtraction={enableBeautyShotExtraction}
          onBack={() => setScreen(VideoCaptureScreen.PHOTO_CAPTURE)}
          onValidate={handleInspectionCompleted}
          addDamage={photoCaptureConfig?.addDamage}
          isInspectionCompleted={isInspectionCompleted}
        />
      )}
      {screen === VideoCaptureScreen.CAPTURE && (
        <Camera HUDComponent={VideoCaptureHUD} hudProps={videoCaptureHudProps} />
      )}
      {screen === VideoCaptureScreen.PHOTO_CAPTURE && photoCaptureConfig && (
        <PhotoCapture
          {...photoCaptureConfig}
          enableBeautyShotExtraction={enableBeautyShotExtraction}
        />
      )}
      {isCheckingCompliance && (
        <div style={complianceCheckOverlayStyle} data-testid='compliance-checking-overlay'>
          <Spinner size={60} primaryColor='primary' />
          <div style={complianceCheckLabelStyle}>{t('video.compliance.checking')}</div>
        </div>
      )}
      <BackdropDialog
        show={!!complianceResult}
        dialogIcon={complianceResultIcon}
        dialogIconPrimaryColor={complianceResultIconColor}
        message={complianceResultMessage}
        confirmLabel={t('video.compliance.result.continue')}
        showCancelButton={false}
        onConfirm={() => onComplete?.()}
      />
    </div>
  );
}
