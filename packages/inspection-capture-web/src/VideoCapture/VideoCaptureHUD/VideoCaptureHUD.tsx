import { Dispatch, SetStateAction, useCallback, useEffect, useState } from 'react';
import { CameraHUDProps } from '@monkvision/camera-web';
import { BackdropDialog, Spinner } from '@monkvision/common-ui-web';
import { useTranslation } from 'react-i18next';
import { ImageUploadType, MonkApiConfig, useMonkApi } from '@monkvision/network';
import { LoadingState } from '@monkvision/common';
import { DeviceRotation, VideoCaptureAppConfig, VideoUploadStrategy } from '@monkvision/types';
import { useMonitoring } from '@monkvision/monitoring';
import { styles } from './VideoCaptureHUD.styles';
import { VideoCaptureRecording } from './VideoCaptureRecording';
import {
  FastMovementsDetectionHandle,
  FastMovementType,
  isCaptureComplete,
  useFrameSelection,
  useSegmentFrameSelection,
  useVehicleWalkaround,
  useVideoRecording,
  UseVideoRecordingParams,
  useVideoUploadQueue,
  VideoRecordingTooltip,
} from '../hooks';
import { VideoCaptureProcessing } from '../VideoCaptureProcessing';
import { OrientationEnforcer } from '../../components';
import { VideoCaptureComplete } from './VideoCaptureComplete';

/**
 * Props accepted by the VideoCaptureHUD component.
 */
export interface VideoCaptureHUDProps
  extends CameraHUDProps,
    Pick<
      UseVideoRecordingParams,
      'minRecordingDuration' | 'videoUploadStrategy' | 'targetFramesCount'
    >,
    Pick<VideoCaptureAppConfig, 'enforceOrientation' | 'enableHybridVideo'>,
    Pick<DeviceRotation, 'alpha'>,
    Pick<
      FastMovementsDetectionHandle,
      'fastMovementsWarning' | 'onWarningDismiss' | 'resetDetection' | 'onSelectedFrameScore'
    > {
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
   * The maximum number of retries for failed image uploads.
   */
  maxRetryCount: number;
  /**
   * The interval (in milliseconds) at which frames are selected and uploaded when `videoUploadStrategy` is set to
   * `VideoUploadStrategy.FIXED_UPLOAD_RATE`.
   */
  frameSelectionInterval: number;
  /**
   * Boolean indicating if the video is currently recording or not.
   */
  isRecording: boolean;
  /**
   * Callback called when setting the `isRecording` state.
   */
  setIsRecording: Dispatch<SetStateAction<boolean>>;
  /**
   * The loading state for the start task feature.
   */
  startTasksLoading: LoadingState;
  /**
   * The loading state for the inspection fetch.
   */
  inspectionLoading: LoadingState;
  /**
   * Callback called when the inspection capture is complete.
   */
  onComplete?: () => void;
  /**
   * Callback called once the video is ready for the compliance check : as soon as the recording stops in hybrid
   * mode (where there is no upload progress screen), or once all the frames have finished uploading on the
   * processing screen otherwise.
   */
  onVideoCaptured?: () => void;
  /**
   * Callback called when the user clicks on the close video button.
   */
  onCloseVideo?: () => void;
  /**
   * Boolean indicating if the close video button should be displayed in the HUD during the video recording.
   *
   * @default false
   */
  showCloseVideoButton?: boolean;
}

const SCREENSHOT_INTERVAL_MS = 100;

enum VideoCaptureHUDScreen {
  RECORDING = 'recording',
  COMPLETE = 'complete',
  PROCESSING = 'processing',
}

function getFastMovementsWarningMessage(type: FastMovementType | null): string {
  switch (type) {
    case FastMovementType.WALKING_TOO_FAST:
      return 'video.recording.fastMovementsDialog.walkingTooFast';
    case FastMovementType.PHONE_SHAKING:
      return 'video.recording.fastMovementsDialog.phoneShaking';
    case FastMovementType.BLURRY_FRAMES:
      return 'video.recording.fastMovementsDialog.blurryFrames';
    default:
      return '';
  }
}

function getTooltipLabel(tooltip: VideoRecordingTooltip | null): string {
  switch (tooltip) {
    case VideoRecordingTooltip.START:
      return 'video.recording.tooltip.start';
    case VideoRecordingTooltip.END:
      return 'video.recording.tooltip.end';
    default:
      return '';
  }
}

/**
 * HUD component displayed on top of the camera preview for the VideoCapture process.
 */
export function VideoCaptureHUD({
  handle,
  cameraPreview,
  inspectionId,
  apiConfig,
  isRecording,
  setIsRecording,
  enforceOrientation,
  alpha,
  fastMovementsWarning,
  onWarningDismiss,
  resetDetection,
  onSelectedFrameScore,
  maxRetryCount,
  frameSelectionInterval,
  minRecordingDuration,
  videoUploadStrategy,
  targetFramesCount,
  startTasksLoading,
  inspectionLoading,
  enableHybridVideo,
  onComplete,
  onVideoCaptured,
  onCloseVideo,
  showCloseVideoButton,
}: VideoCaptureHUDProps) {
  const [screen, setScreen] = useState(VideoCaptureHUDScreen.RECORDING);
  const { t } = useTranslation();
  const { handleError } = useMonitoring();
  const isAdaptiveUploadRate = videoUploadStrategy === VideoUploadStrategy.ADAPTIVE_UPLOAD_RATE;
  const { walkaroundPosition, startWalkaround, coveragePercentage, coveredSegments } =
    useVehicleWalkaround({
      alpha,
      isRecording,
    });
  const { addImage } = useMonkApi(apiConfig);

  const { uploadedFrames, totalUploadingFrames, onFrameSelected, discardUploadedImages } =
    useVideoUploadQueue({
      apiConfig,
      inspectionId,
      maxRetryCount,
      alpha,
    });

  const {
    processedFrames,
    totalProcessingFrames,
    hasBufferedFrame,
    onCaptureVideoFrame,
    flushBestFrame,
    discardBestFrame,
    cancelPendingFlushes,
    resetProcessingCounters,
  } = useFrameSelection({
    handle,
    frameSelectionInterval,
    manualFlush: isAdaptiveUploadRate,
    onFrameSelected,
    onFrameScored: onSelectedFrameScore,
  });

  const {
    capturedFramesCount,
    requiredFramesCount,
    capturedSegments,
    startSegmentTracking,
    finishSegmentTracking,
  } = useSegmentFrameSelection({
    walkaroundPosition,
    isRecording: isRecording && isAdaptiveUploadRate,
    targetFramesCount,
    hasBufferedFrame,
    flushBestFrame,
    discardBestFrame,
  });

  const handleStartWalkaround = useCallback(() => {
    cancelPendingFlushes();
    startWalkaround();
    startSegmentTracking();
  }, [cancelPendingFlushes, startWalkaround, startSegmentTracking]);

  const handleDiscardVideo = useCallback(() => {
    cancelPendingFlushes();
    resetProcessingCounters();
    discardUploadedImages();
  }, [cancelPendingFlushes, resetProcessingCounters, discardUploadedImages]);

  const handleRecordingComplete = useCallback(() => {
    if (isAdaptiveUploadRate) {
      finishSegmentTracking();
    } else {
      flushBestFrame();
    }
    if (enableHybridVideo) {
      // In hybrid mode, there is no processing screen to wait for the frames to be uploaded on, so the compliance
      // check is started directly when the recording stops.
      onVideoCaptured?.();
    }
    setScreen(
      enableHybridVideo ? VideoCaptureHUDScreen.COMPLETE : VideoCaptureHUDScreen.PROCESSING,
    );
  }, [
    isAdaptiveUploadRate,
    finishSegmentTracking,
    flushBestFrame,
    enableHybridVideo,
    onVideoCaptured,
  ]);

  const {
    isRecordingPaused,
    onClickRecordVideo,
    onDiscardDialogKeepRecording,
    onDiscardDialogDiscardVideo,
    isDiscardDialogDisplayed,
    isMissingTargetFrames,
    recordingDurationMs,
    pauseRecording,
    resumeRecording,
    tooltip,
  } = useVideoRecording({
    isRecording,
    setIsRecording,
    screenshotInterval: SCREENSHOT_INTERVAL_MS,
    minRecordingDuration,
    enforceOrientation,
    coveragePercentage,
    videoUploadStrategy,
    capturedFramesCount,
    targetFramesCount: requiredFramesCount,
    startWalkaround: handleStartWalkaround,
    onCaptureVideoFrame,
    onRecordingComplete: handleRecordingComplete,
    resetFastMovementDetection: resetDetection,
    onDiscardVideo: handleDiscardVideo,
  });

  useEffect(() => {
    if (isRecordingPaused) {
      discardBestFrame();
    }
  }, [isRecordingPaused, discardBestFrame]);

  const displayedSegments = isAdaptiveUploadRate ? capturedSegments : coveredSegments;

  const handleTakePictureClick = async () => {
    try {
      const picture = await handle.takePicture();
      await addImage({
        uploadType: ImageUploadType.VIDEO_MANUAL_PHOTO,
        inspectionId,
        picture,
      });
    } catch (err) {
      handleError(err);
    }
  };

  useEffect(() => {
    if (fastMovementsWarning) {
      pauseRecording();
    } else {
      resumeRecording();
    }
  }, [fastMovementsWarning, pauseRecording, resumeRecording]);

  return (
    <div style={styles['container']}>
      {cameraPreview}
      {inspectionLoading.isLoading && (
        <div style={styles['loadingOverlay']} data-testid='inspection-loading-overlay'>
          <Spinner size={80} primaryColor='primary' />
        </div>
      )}
      <div style={styles['hudContainer']}>
        {screen === VideoCaptureHUDScreen.RECORDING && (
          <VideoCaptureRecording
            walkaroundPosition={isRecording || isRecordingPaused ? walkaroundPosition : 0}
            isRecording={isRecording}
            isRecordingPaused={isRecordingPaused}
            coveredSegments={isRecording || isRecordingPaused ? displayedSegments : undefined}
            isComplete={isCaptureComplete({
              videoUploadStrategy,
              capturedFramesCount,
              targetFramesCount: requiredFramesCount,
              coveragePercentage,
            })}
            recordingDurationMs={recordingDurationMs}
            onClickRecordVideo={onClickRecordVideo}
            onClickTakePicture={handleTakePictureClick}
            tooltip={tooltip ? t(getTooltipLabel(tooltip)) : undefined}
            recordVideoDisabled={handle.isLoading}
            onCloseVideo={onCloseVideo}
            showCloseVideoButton={showCloseVideoButton}
          />
        )}
        {screen === VideoCaptureHUDScreen.PROCESSING && (
          <VideoCaptureProcessing
            inspectionId={inspectionId}
            processedFrames={processedFrames}
            totalProcessingFrames={totalProcessingFrames}
            uploadedFrames={uploadedFrames}
            totalUploadingFrames={totalUploadingFrames}
            loading={startTasksLoading}
            onComplete={onComplete}
            onUploadComplete={onVideoCaptured}
          />
        )}
        {screen === VideoCaptureHUDScreen.COMPLETE && (
          <VideoCaptureComplete onComplete={onComplete} />
        )}
      </div>
      <BackdropDialog
        show={isDiscardDialogDisplayed}
        message={t(
          isMissingTargetFrames
            ? 'video.recording.discardDialog.messageMissingFrames'
            : 'video.recording.discardDialog.message',
        )}
        confirmLabel={t('video.recording.discardDialog.keepRecording')}
        cancelLabel={t('video.recording.discardDialog.discardVideo')}
        onConfirm={onDiscardDialogKeepRecording}
        onCancel={onDiscardDialogDiscardVideo}
      />
      <BackdropDialog
        show={fastMovementsWarning !== null}
        message={t(getFastMovementsWarningMessage(fastMovementsWarning))}
        confirmLabel={t('video.recording.fastMovementsDialog.confirm')}
        onConfirm={onWarningDismiss}
        showCancelButton={false}
        dialogIcon='warning-outline'
        dialogIconPrimaryColor='caution'
      />
      <OrientationEnforcer orientation={enforceOrientation} />
    </div>
  );
}
