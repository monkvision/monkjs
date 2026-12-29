import {
  useDeviceOrientation,
  useI18nSync,
  useLoadingState,
  usePreventExit,
} from '@monkvision/common';
import { useCallback, useState } from 'react';

import { Camera, CameraHUDProps } from '@monkvision/camera-web';
import { MonkApiConfig, useMonkApi } from '@monkvision/network';
import {
  TaskName,
  VehicleType,
  VideoUploadStrategy,
  type BaseVideoCaptureConfig,
  type VideoCaptureHybridConfig,
} from '@monkvision/types';
import { useMonitoring } from '@monkvision/monitoring';
import { InspectionGallery } from '@monkvision/common-ui-web';
import { DEFAULT_MISSING_ANGLE_SIGHTS } from './constants';
import { styles } from './VideoCapture.styles';
import { VideoCapturePermissions } from './VideoCapturePermissions';
import { VideoCaptureHUD, VideoCaptureHUDProps } from './VideoCaptureHUD';
import { useStartTasksOnComplete } from '../hooks';
import {
  useFastMovementsDetection,
  useGetInspection,
  useHybridVideoState,
  useMissingAngleRecovery,
  useVideoComplianceCheck,
} from './hooks';
import { VideoCaptureComplianceResult } from './VideoCaptureComplianceResult';
import { VideoCaptureTutorial } from './VideoCaptureTutorial';
import { PhotoCapture, PhotoCaptureProps } from '../PhotoCapture/PhotoCapture';
import { VideoCaptureScreen } from './types';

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
    missingAngleSights = DEFAULT_MISSING_ANGLE_SIGHTS,
    defaultVehicleType = VehicleType.SEDAN,
  } = props;
  useI18nSync(lang);
  const [screen, setScreen] = useState(VideoCaptureScreen.PERMISSIONS);
  const [isRecording, setIsRecording] = useState(false);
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
  const { handleError } = useMonitoring();
  const { startInspectionTasks } = useMonkApi(apiConfig);
  const {
    checkCompliance,
    isChecking: isCheckingCompliance,
    result: complianceResult,
  } = useVideoComplianceCheck({ inspectionId, apiConfig });
  const handlePhotoCaptureCompleted = useCallback(() => {
    setScreen(VideoCaptureScreen.COMPLIANCE_RESULT);
  }, []);
  const { enableHybridVideo, photoCaptureConfig } = useHybridVideoState({
    props,
    allowRedirect,
    onPhotoCaptureComplete: handlePhotoCaptureCompleted,
  });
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

  const { missingSights, missingSightsPhotoCaptureConfig } = useMissingAngleRecovery({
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
    isComplianceResultScreenActive: screen === VideoCaptureScreen.COMPLIANCE_RESULT,
    startTasks,
    onMissingSightsPhotoCaptureComplete: () => setScreen(VideoCaptureScreen.COMPLIANCE_RESULT),
    onNavigateToPhotoCapture: () => setScreen(VideoCaptureScreen.PHOTO_CAPTURE),
  });

  // Re-runs the compliance check when the user validates the Gallery of an already-completed inspection, so that
  // any outstanding missing-angle recovery (e.g. if a prior attempt was interrupted) is routed again.
  const handleGalleryValidated = () => {
    allowRedirect();
    setScreen(VideoCaptureScreen.COMPLIANCE_RESULT);
    checkCompliance();
  };

  const handleVideoRecorded = useCallback(() => {
    startInspectionTasks({ inspectionId, names: [TaskName.COMPLIANCES_VIDEO] }).catch(handleError);
    checkCompliance();
  }, [startInspectionTasks, inspectionId, checkCompliance, handleError]);

  const handleVideoCaptureCompleted = () => {
    if (enableHybridVideo) {
      setScreen(VideoCaptureScreen.PHOTO_CAPTURE);
    } else {
      allowRedirect();
      setScreen(VideoCaptureScreen.COMPLIANCE_RESULT);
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
    onVideoCaptured: handleVideoRecorded,
    onCloseVideo,
    showCloseVideoButton,
  };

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
          onValidate={handleGalleryValidated}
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
          sights={[...photoCaptureConfig.sights, ...missingSights]}
          enableBeautyShotExtraction={enableBeautyShotExtraction}
        />
      )}
      {screen === VideoCaptureScreen.PHOTO_CAPTURE &&
        !photoCaptureConfig &&
        missingSightsPhotoCaptureConfig && <PhotoCapture {...missingSightsPhotoCaptureConfig} />}
      {screen === VideoCaptureScreen.COMPLIANCE_RESULT && (
        <VideoCaptureComplianceResult
          inspectionId={inspectionId}
          isChecking={isCheckingCompliance}
          result={complianceResult}
          startTasksLoading={startTasksLoading}
          onContinue={onComplete}
        />
      )}
    </div>
  );
}
