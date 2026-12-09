jest.mock('../../../src/VideoCapture/VideoCaptureHUD/VideoCaptureRecording', () => ({
  VideoCaptureRecording: jest.fn(() => <></>),
}));
jest.mock('../../../src/VideoCapture/VideoCaptureProcessing', () => ({
  VideoCaptureProcessing: jest.fn(() => <></>),
}));
jest.mock('../../../src/VideoCapture/VideoCaptureHUD/VideoCaptureComplete', () => ({
  VideoCaptureComplete: jest.fn(() => <></>),
}));
jest.mock('../../../src/VideoCapture/hooks', () => ({
  ...jest.requireActual('../../../src/VideoCapture/hooks'),
  useVehicleWalkaround: jest.fn(() => ({
    walkaroundPosition: 334,
    startWalkaround: jest.fn(),
    coveredSegments: [],
    coveragePercentage: 85,
  })),
  useVideoUploadQueue: jest.fn(() => ({
    uploadedFrames: 154,
    totalUploadingFrames: 987,
    onFrameSelected: jest.fn(),
    discardUploadedImages: jest.fn(),
  })),
  useFrameSelection: jest.fn(() => ({
    processedFrames: 986,
    totalProcessingFrames: 6782,
    onCaptureVideoFrame: jest.fn(),
    hasBufferedFrame: true,
    flushBestFrame: jest.fn(),
    discardBestFrame: jest.fn(),
    cancelPendingFlushes: jest.fn(),
    resetProcessingCounters: jest.fn(),
  })),
  useSegmentFrameSelection: jest.fn(() => ({
    capturedFramesCount: 8,
    effectiveTargetFramesCount: 40,
    requiredFramesCount: 38,
    capturedSegments: [{ start: 0, end: 72 }],
    startSegmentTracking: jest.fn(),
    finishSegmentTracking: jest.fn(),
  })),
  useVideoRecording: jest.fn(() => ({
    isRecordingPaused: true,
    onClickRecordVideo: jest.fn(),
    onDiscardDialogKeepRecording: jest.fn(),
    onDiscardDialogDiscardVideo: jest.fn(),
    isDiscardDialogDisplayed: false,
    isMissingTargetFrames: false,
    recordingDurationMs: 234,
    pauseRecording: jest.fn(),
    resumeRecording: jest.fn(),
    tooltip: null,
  })),
}));

import { act, render, screen } from '@testing-library/react';
import { CameraHandle } from '@monkvision/camera-web';
import { expectPropsOnChildMock } from '@monkvision/test-utils';
import { DeviceOrientation, VideoUploadStrategy } from '@monkvision/types';
import { LoadingState } from '@monkvision/common';
import { ImageUploadType, useMonkApi } from '@monkvision/network';
import { BackdropDialog } from '@monkvision/common-ui-web';
import { VideoCaptureHUD, VideoCaptureHUDProps } from '../../../src/VideoCapture/VideoCaptureHUD';
import { VideoCaptureRecording } from '../../../src/VideoCapture/VideoCaptureHUD/VideoCaptureRecording';
import { VideoCaptureProcessing } from '../../../src/VideoCapture/VideoCaptureProcessing';
import { VideoCaptureComplete } from '../../../src/VideoCapture/VideoCaptureHUD/VideoCaptureComplete';
import {
  FastMovementType,
  useFrameSelection,
  useSegmentFrameSelection,
  useVehicleWalkaround,
  useVideoRecording,
  useVideoUploadQueue,
  VideoRecordingTooltip,
} from '../../../src/VideoCapture/hooks';

const CAMERA_TEST_ID = 'test-id';

function createProps(): VideoCaptureHUDProps {
  return {
    handle: {
      takePicture: jest.fn(),
    } as unknown as CameraHandle,
    cameraPreview: <div data-testid={CAMERA_TEST_ID}></div>,
    inspectionId: 'test-inspection-id',
    apiConfig: {
      apiDomain: 'test-api-domain',
      authToken: 'test-auth-token',
      thumbnailDomain: 'test-thumbnail-domain',
    },
    isRecording: true,
    setIsRecording: jest.fn(),
    enforceOrientation: DeviceOrientation.LANDSCAPE,
    alpha: 12,
    fastMovementsWarning: null,
    onWarningDismiss: jest.fn(),
    maxRetryCount: 24,
    frameSelectionInterval: 1357,
    minRecordingDuration: 667,
    videoUploadStrategy: VideoUploadStrategy.ADAPTIVE_UPLOAD_RATE,
    targetFramesCount: 40,
    startTasksLoading: { isLoading: false } as unknown as LoadingState,
    inspectionLoading: { isLoading: false } as unknown as LoadingState,
    onComplete: jest.fn(),
    onVideoCaptured: jest.fn(),
    resetDetection: jest.fn(),
    onSelectedFrameScore: jest.fn(),
    onCloseVideo: jest.fn(),
    showCloseVideoButton: true,
  };
}

function mockNotPaused(): void {
  (useVideoRecording as jest.Mock).mockImplementationOnce(() => ({
    isRecordingPaused: false,
    onClickRecordVideo: jest.fn(),
    onDiscardDialogKeepRecording: jest.fn(),
    onDiscardDialogDiscardVideo: jest.fn(),
    isDiscardDialogDisplayed: false,
    isMissingTargetFrames: false,
    recordingDurationMs: 234,
    pauseRecording: jest.fn(),
    resumeRecording: jest.fn(),
    tooltip: null,
  }));
}

describe('VideoCaptureHUD component', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should show the camera preview on the screen', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expect(screen.queryByTestId(CAMERA_TEST_ID)).not.toBeNull();

    unmount();
  });

  it('should show the loading overlay when inspectionLoading is loading', () => {
    const props = createProps();
    props.inspectionLoading = { isLoading: true } as unknown as LoadingState;
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expect(screen.queryByTestId('inspection-loading-overlay')).not.toBeNull();

    unmount();
  });

  it('should not show the loading overlay when inspectionLoading is not loading', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expect(screen.queryByTestId('inspection-loading-overlay')).toBeNull();

    unmount();
  });

  it('should pass the proper params to the useVehicleWalkaround hook', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expect(useVehicleWalkaround).toHaveBeenCalledWith(
      expect.objectContaining({ alpha: props.alpha }),
    );

    unmount();
  });

  it('should pass the apiConfig to the useMonkApi hook', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expect(useMonkApi).toHaveBeenCalledWith(props.apiConfig);

    unmount();
  });

  it('should pass the proper props to the useVideoUploadQueue hook', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expect(useVideoUploadQueue).toHaveBeenCalledWith(
      expect.objectContaining({
        apiConfig: props.apiConfig,
        inspectionId: props.inspectionId,
        maxRetryCount: props.maxRetryCount,
        alpha: props.alpha,
      }),
    );

    unmount();
  });

  it('should pass the proper params to the useSegmentFrameSelection hook', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { walkaroundPosition } = (useVehicleWalkaround as jest.Mock).mock.results[0].value;
    const { hasBufferedFrame, flushBestFrame, discardBestFrame } = (useFrameSelection as jest.Mock)
      .mock.results[0].value;
    expect(useSegmentFrameSelection).toHaveBeenCalledWith({
      walkaroundPosition,
      isRecording: props.isRecording,
      targetFramesCount: props.targetFramesCount,
      hasBufferedFrame,
      flushBestFrame,
      discardBestFrame,
    });

    unmount();
  });

  it('should not track segments when videoUploadStrategy is fixedUploadRate', () => {
    const props = createProps();
    props.videoUploadStrategy = VideoUploadStrategy.FIXED_UPLOAD_RATE;
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expect(useSegmentFrameSelection).toHaveBeenCalledWith(
      expect.objectContaining({ isRecording: false }),
    );

    unmount();
  });

  it('should pass the proper props to the useFrameSelection hook', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { onFrameSelected } = (useVideoUploadQueue as jest.Mock).mock.results[0].value;
    expect(useFrameSelection).toHaveBeenCalledWith(
      expect.objectContaining({
        handle: props.handle,
        frameSelectionInterval: props.frameSelectionInterval,
        manualFlush: true,
        onFrameSelected,
        onFrameScored: props.onSelectedFrameScore,
      }),
    );

    unmount();
  });

  it('should not use manual flushes in the useFrameSelection hook when videoUploadStrategy is fixedUploadRate', () => {
    const props = createProps();
    props.videoUploadStrategy = VideoUploadStrategy.FIXED_UPLOAD_RATE;
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expect(useFrameSelection).toHaveBeenCalledWith(expect.objectContaining({ manualFlush: false }));

    unmount();
  });

  it('should pass the proper props to the useVideoRecording hook', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { onCaptureVideoFrame } = (useFrameSelection as jest.Mock).mock.results[0].value;
    const { coveragePercentage } = (useVehicleWalkaround as jest.Mock).mock.results[0].value;
    const { capturedFramesCount, requiredFramesCount } = (useSegmentFrameSelection as jest.Mock)
      .mock.results[0].value;
    expect(useVideoRecording).toHaveBeenCalledWith(
      expect.objectContaining({
        isRecording: props.isRecording,
        setIsRecording: props.setIsRecording,
        screenshotInterval: 100,
        minRecordingDuration: props.minRecordingDuration,
        enforceOrientation: props.enforceOrientation,
        videoUploadStrategy: props.videoUploadStrategy,
        capturedFramesCount,
        targetFramesCount: requiredFramesCount,
        coveragePercentage,
        startWalkaround: expect.any(Function),
        onCaptureVideoFrame,
        onRecordingComplete: expect.any(Function),
        resetFastMovementDetection: expect.any(Function),
        onDiscardVideo: expect.any(Function),
      }),
    );

    unmount();
  });

  it('should show the VideoCaptureRecording at the start', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expect(VideoCaptureRecording).toHaveBeenCalled();
    expect(VideoCaptureProcessing).not.toHaveBeenCalled();
    expect(BackdropDialog).not.toHaveBeenCalledWith(
      expect.objectContaining({ show: true }),
      expect.anything(),
    );

    unmount();
  });

  it('should pass the proper props to the VideoCaptureRecording component', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { walkaroundPosition } = (useVehicleWalkaround as jest.Mock).mock.results[0].value;
    const useVideoRecordingResults = (useVideoRecording as jest.Mock).mock.results;
    const { isRecordingPaused, recordingDurationMs, onClickRecordVideo } =
      useVideoRecordingResults[useVideoRecordingResults.length - 1].value;
    expectPropsOnChildMock(VideoCaptureRecording, {
      walkaroundPosition,
      isRecording: props.isRecording,
      isRecordingPaused,
      recordingDurationMs,
      onClickRecordVideo,
      tooltip: undefined,
      onCloseVideo: props.onCloseVideo,
      showCloseVideoButton: props.showCloseVideoButton,
    });

    unmount();
  });

  it('should pass the proper tooltip label for the Start tooltip', () => {
    const mockResult = (useVideoRecording as jest.Mock)();
    (useVideoRecording as jest.Mock).mockImplementation(() => ({
      ...mockResult,
      tooltip: VideoRecordingTooltip.START,
    }));

    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expectPropsOnChildMock(VideoCaptureRecording, {
      tooltip: 'video.recording.tooltip.start',
    });

    unmount();
  });

  it('should pass the proper tooltip label for the End tooltip', () => {
    const mockResult = (useVideoRecording as jest.Mock)();
    (useVideoRecording as jest.Mock).mockImplementation(() => ({
      ...mockResult,
      tooltip: VideoRecordingTooltip.END,
    }));

    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    expectPropsOnChildMock(VideoCaptureRecording, {
      tooltip: 'video.recording.tooltip.end',
    });

    unmount();
  });

  it('should take a picture and upload it when pressing on the take picture button', async () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const picture = { test: 'picture' };
    (props.handle.takePicture as jest.Mock).mockImplementationOnce(() => Promise.resolve(picture));
    const { addImage } = (useMonkApi as jest.Mock).mock.results[0].value;
    expectPropsOnChildMock(VideoCaptureRecording, { onClickTakePicture: expect.any(Function) });
    const { onClickTakePicture } = (VideoCaptureRecording as jest.Mock).mock.calls[0][0];

    expect(props.handle.takePicture).not.toHaveBeenCalled();
    expect(addImage).not.toHaveBeenCalled();
    await act(async () => {
      await onClickTakePicture();
    });
    expect(props.handle.takePicture).toHaveBeenCalled();
    expect(addImage).toHaveBeenCalledWith(
      expect.objectContaining({
        uploadType: ImageUploadType.VIDEO_MANUAL_PHOTO,
        inspectionId: props.inspectionId,
        picture,
      }),
    );

    unmount();
  });

  it('should move on to the VideoCaptureProcessing on recording complete', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { onRecordingComplete } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    expect(VideoCaptureProcessing).not.toHaveBeenCalled();
    act(() => {
      onRecordingComplete();
    });
    expect(VideoCaptureProcessing).toHaveBeenCalled();
    expect(BackdropDialog).not.toHaveBeenCalledWith(
      expect.objectContaining({ show: true }),
      expect.anything(),
    );

    unmount();
  });

  it('should pass onVideoCaptured as the onUploadComplete callback of the VideoCaptureProcessing component', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { onRecordingComplete } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    act(() => {
      onRecordingComplete();
    });
    expect(props.onVideoCaptured).not.toHaveBeenCalled();
    expectPropsOnChildMock(VideoCaptureProcessing, {
      onUploadComplete: props.onVideoCaptured,
    });

    unmount();
  });

  it('should call onVideoCaptured directly when the recording completes in hybrid mode', () => {
    const props = { ...createProps(), enableHybridVideo: true };
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { onRecordingComplete } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    expect(props.onVideoCaptured).not.toHaveBeenCalled();
    act(() => {
      onRecordingComplete();
    });
    expect(props.onVideoCaptured).toHaveBeenCalled();

    unmount();
  });

  it('should pass the proper props to the VideoCaptureProcessing component', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { onRecordingComplete } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    expect(VideoCaptureProcessing).not.toHaveBeenCalled();
    act(() => {
      onRecordingComplete();
    });
    const { processedFrames, totalProcessingFrames } = (useFrameSelection as jest.Mock).mock
      .results[0].value;
    const { uploadedFrames, totalUploadingFrames } = (useVideoUploadQueue as jest.Mock).mock
      .results[0].value;
    expectPropsOnChildMock(VideoCaptureProcessing, {
      inspectionId: props.inspectionId,
      processedFrames,
      totalProcessingFrames,
      uploadedFrames,
      totalUploadingFrames,
      loading: props.startTasksLoading,
      onComplete: props.onComplete,
    });

    unmount();
  });

  it('should display a backdrop dialog when the user quits the video early', () => {
    const props = createProps();
    const { rerender, unmount } = render(<VideoCaptureHUD {...props} />);

    const onDiscardDialogKeepRecording = jest.fn();
    const onDiscardDialogDiscardVideo = jest.fn();
    (useVideoRecording as jest.Mock).mockImplementationOnce(() => ({
      isRecordingPaused: true,
      onClickRecordVideo: jest.fn(),
      onDiscardDialogKeepRecording,
      onDiscardDialogDiscardVideo,
      isDiscardDialogDisplayed: true,
      recordingDurationMs: 234,
      pauseRecording: jest.fn(),
      resumeRecording: jest.fn(),
    }));
    expect(BackdropDialog).not.toHaveBeenCalledWith(
      expect.objectContaining({ show: true }),
      expect.anything(),
    );
    rerender(<VideoCaptureHUD {...props} />);
    expectPropsOnChildMock(BackdropDialog, {
      show: true,
      message: 'video.recording.discardDialog.message',
      confirmLabel: 'video.recording.discardDialog.keepRecording',
      cancelLabel: 'video.recording.discardDialog.discardVideo',
      onConfirm: onDiscardDialogKeepRecording,
      onCancel: onDiscardDialogDiscardVideo,
    });

    unmount();
  });

  it('should display the missing frames message in the backdrop dialog when isMissingTargetFrames is true', () => {
    const props = createProps();
    const { rerender, unmount } = render(<VideoCaptureHUD {...props} />);

    (useVideoRecording as jest.Mock).mockImplementationOnce(() => ({
      isRecordingPaused: true,
      onClickRecordVideo: jest.fn(),
      onDiscardDialogKeepRecording: jest.fn(),
      onDiscardDialogDiscardVideo: jest.fn(),
      isDiscardDialogDisplayed: true,
      isMissingTargetFrames: true,
      recordingDurationMs: 234,
      pauseRecording: jest.fn(),
      resumeRecording: jest.fn(),
    }));
    rerender(<VideoCaptureHUD {...props} />);
    expectPropsOnChildMock(BackdropDialog, {
      show: true,
      message: 'video.recording.discardDialog.messageMissingFrames',
    });

    unmount();
  });

  it('should display a backdrop dialog when the user moves too fast', () => {
    const props = createProps();
    const { rerender, unmount } = render(<VideoCaptureHUD {...props} />);

    expect(BackdropDialog).not.toHaveBeenCalledWith(
      expect.objectContaining({ show: true }),
      expect.anything(),
    );
    props.fastMovementsWarning = FastMovementType.WALKING_TOO_FAST;
    rerender(<VideoCaptureHUD {...props} />);
    expectPropsOnChildMock(BackdropDialog, {
      show: true,
      message: 'video.recording.fastMovementsDialog.walkingTooFast',
      confirmLabel: 'video.recording.fastMovementsDialog.confirm',
      onConfirm: props.onWarningDismiss,
      showCancelButton: false,
      dialogIcon: 'warning-outline',
      dialogIconPrimaryColor: 'caution',
    });
    props.fastMovementsWarning = FastMovementType.PHONE_SHAKING;
    (BackdropDialog as jest.Mock).mockClear();
    rerender(<VideoCaptureHUD {...props} />);
    expectPropsOnChildMock(BackdropDialog, {
      show: true,
      message: 'video.recording.fastMovementsDialog.phoneShaking',
      confirmLabel: 'video.recording.fastMovementsDialog.confirm',
      onConfirm: props.onWarningDismiss,
      showCancelButton: false,
      dialogIcon: 'warning-outline',
      dialogIconPrimaryColor: 'caution',
    });
    props.fastMovementsWarning = FastMovementType.BLURRY_FRAMES;
    (BackdropDialog as jest.Mock).mockClear();
    rerender(<VideoCaptureHUD {...props} />);
    expectPropsOnChildMock(BackdropDialog, {
      show: true,
      message: 'video.recording.fastMovementsDialog.blurryFrames',
      confirmLabel: 'video.recording.fastMovementsDialog.confirm',
      onConfirm: props.onWarningDismiss,
      showCancelButton: false,
      dialogIcon: 'warning-outline',
      dialogIconPrimaryColor: 'caution',
    });

    unmount();
  });

  it('should move on to VideoCaptureComplete instead of Processing when enableHybridVideo is true', () => {
    const props = createProps();
    props.enableHybridVideo = true;
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { onRecordingComplete } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    expect(VideoCaptureComplete).not.toHaveBeenCalled();
    expect(VideoCaptureProcessing).not.toHaveBeenCalled();
    act(() => {
      onRecordingComplete();
    });
    expect(VideoCaptureComplete).toHaveBeenCalled();
    expect(VideoCaptureProcessing).not.toHaveBeenCalled();

    unmount();
  });

  it('should pass onComplete to the VideoCaptureComplete component', () => {
    const props = createProps();
    props.enableHybridVideo = true;
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { onRecordingComplete } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    act(() => {
      onRecordingComplete();
    });
    expectPropsOnChildMock(VideoCaptureComplete, {
      onComplete: props.onComplete,
    });

    unmount();
  });

  it('should move on to VideoCaptureProcessing when enableHybridVideo is false', () => {
    const props = createProps();
    props.enableHybridVideo = false;
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { onRecordingComplete } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    act(() => {
      onRecordingComplete();
    });
    expect(VideoCaptureProcessing).toHaveBeenCalled();
    expect(VideoCaptureComplete).not.toHaveBeenCalled();

    unmount();
  });

  it('should cancel the pending flushes before deleting the uploaded images when the video is discarded', () => {
    const props = createProps();
    mockNotPaused();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { cancelPendingFlushes } = (useFrameSelection as jest.Mock).mock.results[0].value;
    const { discardUploadedImages } = (useVideoUploadQueue as jest.Mock).mock.results[0].value;
    const { onDiscardVideo } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    expect(cancelPendingFlushes).not.toHaveBeenCalled();
    expect(discardUploadedImages).not.toHaveBeenCalled();
    act(() => {
      onDiscardVideo();
    });
    expect(cancelPendingFlushes).toHaveBeenCalled();
    expect(discardUploadedImages).toHaveBeenCalled();
    expect((cancelPendingFlushes as jest.Mock).mock.invocationCallOrder[0]).toBeLessThan(
      (discardUploadedImages as jest.Mock).mock.invocationCallOrder[0],
    );

    unmount();
  });

  it('should reset the processing counters when the video is discarded', () => {
    const props = createProps();
    mockNotPaused();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { resetProcessingCounters } = (useFrameSelection as jest.Mock).mock.results[0].value;
    const { onDiscardVideo } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    expect(resetProcessingCounters).not.toHaveBeenCalled();
    act(() => {
      onDiscardVideo();
    });
    expect(resetProcessingCounters).toHaveBeenCalled();

    unmount();
  });

  it('should mark the capture as complete in adaptive upload rate mode once the required frame count is reached', () => {
    const props = createProps();
    const { unmount: unmountIncomplete } = render(<VideoCaptureHUD {...props} />);
    // Default mocks: 8 captured frames out of 38 required.
    expectPropsOnChildMock(VideoCaptureRecording, { isComplete: false });
    unmountIncomplete();

    const defaultImplementation = (useSegmentFrameSelection as jest.Mock).getMockImplementation();
    (useSegmentFrameSelection as jest.Mock).mockImplementation(() => ({
      capturedFramesCount: 38,
      effectiveTargetFramesCount: 40,
      requiredFramesCount: 38,
      capturedSegments: [],
      startSegmentTracking: jest.fn(),
      finishSegmentTracking: jest.fn(),
    }));
    try {
      const { unmount } = render(<VideoCaptureHUD {...props} />);
      expectPropsOnChildMock(VideoCaptureRecording, { isComplete: true });
      unmount();
    } finally {
      (useSegmentFrameSelection as jest.Mock).mockImplementation(defaultImplementation);
    }
  });

  it('should mark the capture as complete in fixed upload rate mode once the walkaround coverage is reached', () => {
    const props = { ...createProps(), videoUploadStrategy: VideoUploadStrategy.FIXED_UPLOAD_RATE };
    const { unmount: unmountIncomplete } = render(<VideoCaptureHUD {...props} />);
    // Default mocks: 85% of coverage, below MINIMUM_PERCENTAGE_VEHICLE_WALKAROUND_COVERAGE.
    expectPropsOnChildMock(VideoCaptureRecording, { isComplete: false });
    unmountIncomplete();

    const defaultImplementation = (useVehicleWalkaround as jest.Mock).getMockImplementation();
    (useVehicleWalkaround as jest.Mock).mockImplementation(() => ({
      walkaroundPosition: 334,
      startWalkaround: jest.fn(),
      coveredSegments: [],
      coveragePercentage: 88,
    }));
    try {
      const { unmount } = render(<VideoCaptureHUD {...props} />);
      expectPropsOnChildMock(VideoCaptureRecording, { isComplete: true });
      unmount();
    } finally {
      (useVehicleWalkaround as jest.Mock).mockImplementation(defaultImplementation);
    }
  });

  it('should finish the segment tracking before showing the processing screen when the recording completes', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { flushBestFrame } = (useFrameSelection as jest.Mock).mock.results[0].value;
    const { finishSegmentTracking } = (useSegmentFrameSelection as jest.Mock).mock.results[0].value;
    const { onRecordingComplete } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    expect(finishSegmentTracking).not.toHaveBeenCalled();
    act(() => {
      onRecordingComplete();
    });
    expect(finishSegmentTracking).toHaveBeenCalled();
    expect(flushBestFrame).not.toHaveBeenCalled();
    expect(VideoCaptureProcessing).toHaveBeenCalled();
    expect((finishSegmentTracking as jest.Mock).mock.invocationCallOrder[0]).toBeLessThan(
      (VideoCaptureProcessing as jest.Mock).mock.invocationCallOrder[0],
    );

    unmount();
  });

  it('should flush the buffered frame before showing the processing screen when the recording completes in fixed upload rate mode', () => {
    const props = { ...createProps(), videoUploadStrategy: VideoUploadStrategy.FIXED_UPLOAD_RATE };
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { flushBestFrame } = (useFrameSelection as jest.Mock).mock.results[0].value;
    const { onRecordingComplete } = (useVideoRecording as jest.Mock).mock.calls[0][0];
    expect(flushBestFrame).not.toHaveBeenCalled();
    expect(VideoCaptureProcessing).not.toHaveBeenCalled();
    act(() => {
      onRecordingComplete();
    });
    expect(flushBestFrame).toHaveBeenCalled();
    expect(VideoCaptureProcessing).toHaveBeenCalled();
    expect((flushBestFrame as jest.Mock).mock.invocationCallOrder[0]).toBeLessThan(
      (VideoCaptureProcessing as jest.Mock).mock.invocationCallOrder[0],
    );

    unmount();
  });

  it('should cancel the pending flushes when a new walkaround starts', () => {
    const props = createProps();
    mockNotPaused();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { cancelPendingFlushes } = (useFrameSelection as jest.Mock).mock.results[0].value;
    const { startWalkaround } = (useVehicleWalkaround as jest.Mock).mock.results[0].value;
    const { startSegmentTracking } = (useSegmentFrameSelection as jest.Mock).mock.results[0].value;
    const { startWalkaround: handleStartWalkaround } = (useVideoRecording as jest.Mock).mock
      .calls[0][0];
    expect(cancelPendingFlushes).not.toHaveBeenCalled();
    act(() => {
      handleStartWalkaround();
    });
    expect(cancelPendingFlushes).toHaveBeenCalled();
    expect(startWalkaround).toHaveBeenCalled();
    expect(startSegmentTracking).toHaveBeenCalled();

    unmount();
  });

  it('should discard the buffered frame when the recording is paused', () => {
    const props = createProps();
    mockNotPaused();
    const { rerender, unmount } = render(<VideoCaptureHUD {...props} />);

    const resultsBeforeRerender = (useFrameSelection as jest.Mock).mock.results.length;
    rerender(<VideoCaptureHUD {...props} />);
    const { results } = (useFrameSelection as jest.Mock).mock;
    expect(results.length).toBeGreaterThan(resultsBeforeRerender);
    const { discardBestFrame } = results[results.length - 1].value;
    expect(discardBestFrame).toHaveBeenCalled();

    unmount();
  });

  it('should display the captured segments on the walkaround ring in adaptive upload rate mode', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { capturedSegments } = (useSegmentFrameSelection as jest.Mock).mock.results[0].value;
    expectPropsOnChildMock(VideoCaptureRecording, { coveredSegments: capturedSegments });

    unmount();
  });

  it('should display the walkaround coverage on the ring in fixed upload rate mode', () => {
    const props = { ...createProps(), videoUploadStrategy: VideoUploadStrategy.FIXED_UPLOAD_RATE };
    const { unmount } = render(<VideoCaptureHUD {...props} />);

    const { coveredSegments } = (useVehicleWalkaround as jest.Mock).mock.results[0].value;
    expectPropsOnChildMock(VideoCaptureRecording, { coveredSegments });

    unmount();
  });
});
