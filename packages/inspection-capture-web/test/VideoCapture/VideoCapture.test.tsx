const { FastMovementType } = jest.requireActual('../../src/VideoCapture/hooks');

jest.mock('../../src/VideoCapture/hooks', () => ({
  FastMovementType,
  useFastMovementsDetection: jest.fn(() => ({
    onDeviceOrientationEvent: jest.fn(),
    onSelectedFrameScore: jest.fn(),
    fastMovementsWarning: FastMovementType.PHONE_SHAKING,
    onWarningDismiss: jest.fn(),
  })),
  useGetInspection: jest.fn(() => ({ isInspectionCompleted: false, shouldSkipVideo: false })),
  useHybridVideoState: jest.fn(() => ({
    enableHybridVideo: false,
    photoCaptureConfig: null,
  })),
  useVideoComplianceCheck: jest.fn(() => ({
    checkCompliance: jest.fn(),
    isChecking: false,
    result: undefined,
  })),
  useMissingAngleRecovery: jest.fn(() => ({
    missingSights: [],
    missingSightsPhotoCaptureConfig: null,
  })),
}));
jest.mock('../../src/hooks', () => ({
  useStartTasksOnComplete: jest.fn(() => jest.fn(() => Promise.resolve())),
}));
jest.mock('../../src/VideoCapture/VideoCapturePermissions', () => ({
  VideoCapturePermissions: jest.fn(() => <></>),
}));
jest.mock('../../src/VideoCapture/VideoCaptureHUD', () => ({
  VideoCaptureHUD: jest.fn(() => <></>),
}));
jest.mock('../../src/VideoCapture/VideoCaptureTutorial', () => ({
  VideoCaptureTutorial: jest.fn(() => <></>),
}));
jest.mock('../../src/VideoCapture/VideoCaptureComplianceResult', () => ({
  VideoCaptureComplianceResult: jest.fn(({ onContinue }: { onContinue?: () => void }) => (
    <button data-testid='compliance-result' onClick={onContinue} />
  )),
}));
jest.mock('@monkvision/common-ui-web', () => ({
  ...jest.requireActual('@monkvision/common-ui-web'),
  VehicleTypeSelection: jest.fn(() => <></>),
  InspectionGallery: jest.fn(() => <></>),
}));
jest.mock('../../src/PhotoCapture/PhotoCapture', () => ({
  PhotoCapture: jest.fn(() => <></>),
}));

import { expectPropsOnChildMock, flushPromises } from '@monkvision/test-utils';
import { useDeviceOrientation } from '@monkvision/common';
import { MonkApi } from '@monkvision/network';
import { InspectionGallery } from '@monkvision/common-ui-web';
import {
  DeviceOrientation,
  InspectionComplianceStatus,
  TaskName,
  VehicleType,
  VideoUploadStrategy,
} from '@monkvision/types';
import { act, render, screen } from '@testing-library/react';
import { Camera } from '@monkvision/camera-web';
import { VideoCapture, VideoCaptureProps } from '../../src';
import {
  useFastMovementsDetection,
  useHybridVideoState,
  useGetInspection,
  useMissingAngleRecovery,
  useVideoComplianceCheck,
} from '../../src/VideoCapture/hooks';
import { useStartTasksOnComplete } from '../../src/hooks';
import { VideoCapturePermissions } from '../../src/VideoCapture/VideoCapturePermissions';
import { VideoCaptureHUD } from '../../src/VideoCapture/VideoCaptureHUD';
import { VideoCaptureTutorial } from '../../src/VideoCapture/VideoCaptureTutorial';
import { VideoCaptureComplianceResult } from '../../src/VideoCapture/VideoCaptureComplianceResult';
import { PhotoCapture } from '../../src/PhotoCapture/PhotoCapture';
import type { HybridVideoProps } from '../../src/VideoCapture/VideoCapture';
import { DEFAULT_MISSING_ANGLE_SIGHTS } from '../../src/VideoCapture/constants';

function createProps(): VideoCaptureProps {
  return {
    inspectionId: 'test-inspection-id',
    apiConfig: {
      apiDomain: 'test-api-domain',
      authToken: 'test-auth-token',
      thumbnailDomain: 'test-thumbnail-domain',
    },
    additionalTasks: [TaskName.INSPECTION_PDF],
    startTasksOnComplete: [TaskName.HUMAN_IN_THE_LOOP],
    enforceOrientation: DeviceOrientation.LANDSCAPE,
    minRecordingDuration: 1234,
    maxRetryCount: 13,
    enableFastWalkingWarning: true,
    enablePhoneShakingWarning: false,
    fastWalkingWarningCooldown: 4321,
    phoneShakingWarningCooldown: 6543,
    enableBlurryFramesWarning: false,
    blurryFramesWarningCooldown: 7654,
    onComplete: jest.fn(),
    lang: 'us',
    onCloseVideo: jest.fn(),
    showCloseVideoButton: true,
  };
}

function createHybridProps(): HybridVideoProps {
  return {
    ...createProps(),
    enableHybridVideo: true,
    defaultVehicleType: VehicleType.SEDAN,
    allowVehicleTypeSelection: false,
    enableSteeringWheelPosition: false,
    sights: {
      [VehicleType.SEDAN]: ['test-sight-1', 'test-sight-2'],
    },
    tasksBySight: {},
  };
}

describe('VideoCapture component', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should pass the proper params to the useFastMovementsDetection hook', () => {
    const props = createProps();
    const { unmount } = render(<VideoCapture {...props} />);

    expect(useFastMovementsDetection).toHaveBeenCalledWith(
      expect.objectContaining({
        isRecording: false,
        enableFastWalkingWarning: props.enableFastWalkingWarning,
        enablePhoneShakingWarning: props.enablePhoneShakingWarning,
        fastWalkingWarningCooldown: props.fastWalkingWarningCooldown,
        phoneShakingWarningCooldown: props.phoneShakingWarningCooldown,
        enableBlurryFramesWarning: props.enableBlurryFramesWarning,
        blurryFramesWarningCooldown: props.blurryFramesWarningCooldown,
      }),
    );

    unmount();
  });

  it('should pass the proper params to the useDeviceOrientation hook', () => {
    const props = createProps();
    const { unmount } = render(<VideoCapture {...props} />);

    const { onDeviceOrientationEvent } = (useFastMovementsDetection as jest.Mock).mock.results[0]
      .value;
    expect(useDeviceOrientation).toHaveBeenCalledWith(
      expect.objectContaining({
        onDeviceOrientationEvent,
      }),
    );

    unmount();
  });

  it('should pass the proper params to the useStartTasksOnComplete hook', () => {
    const props = createProps();
    const { unmount } = render(<VideoCapture {...props} />);

    expect(useStartTasksOnComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        inspectionId: props.inspectionId,
        apiConfig: props.apiConfig,
        additionalTasks: expect.arrayContaining([
          ...(props.additionalTasks ?? []),
          TaskName.DAMAGE_DETECTION,
        ]),
        startTasksOnComplete: props.startTasksOnComplete,
        loading: expect.anything(),
      }),
    );

    unmount();
  });

  it('should start by displaying the camera permissions', () => {
    const props = createProps();
    const { unmount } = render(<VideoCapture {...props} />);

    expect(VideoCapturePermissions).toHaveBeenCalled();
    expect(Camera).not.toHaveBeenCalled();

    unmount();
  });

  it('should pass the proper props to the VideoCapturePermissions component', () => {
    const props = createProps();
    const { unmount } = render(<VideoCapture {...props} />);

    const { requestCompassPermission } = (useDeviceOrientation as jest.Mock).mock.results[0].value;
    expectPropsOnChildMock(VideoCapturePermissions, {
      requestCompassPermission,
    });

    unmount();
  });

  it('should switch over to the camera once the permissions are granted', () => {
    const props = createProps();
    const { unmount } = render(<VideoCapture {...props} />);

    expectPropsOnChildMock(VideoCapturePermissions, {
      onSuccess: expect.any(Function),
    });
    const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
    expect(Camera).not.toHaveBeenCalled();
    act(() => {
      onSuccess();
    });

    expect(VideoCaptureTutorial).toHaveBeenCalled();
    const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
    act(() => {
      onClose();
    });

    expect(Camera).toHaveBeenCalled();

    unmount();
  });

  it('should use the VideoCaptureHUD component as the Camera HUD', () => {
    const props = createProps();
    const { unmount } = render(<VideoCapture {...props} />);

    const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
    act(() => {
      onSuccess();
    });

    const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
    act(() => {
      onClose();
    });

    expectPropsOnChildMock(Camera, {
      HUDComponent: VideoCaptureHUD,
    });

    unmount();
  });

  it('should pass the proper props to the VideoCaptureHUD component', () => {
    const props = createProps();
    const { unmount } = render(<VideoCapture {...props} />);

    const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
    act(() => {
      onSuccess();
    });

    const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
    act(() => {
      onClose();
    });

    const useDeviceOrientationResults = (useDeviceOrientation as jest.Mock).mock.results;
    const { alpha } = useDeviceOrientationResults[useDeviceOrientationResults.length - 1].value;

    const useFastMovementsDetectionResults = (useFastMovementsDetection as jest.Mock).mock.results;
    const { fastMovementsWarning, onWarningDismiss, onSelectedFrameScore } =
      useFastMovementsDetectionResults[useFastMovementsDetectionResults.length - 1].value;

    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({
        inspectionId: props.inspectionId,
        maxRetryCount: props.maxRetryCount,
        apiConfig: props.apiConfig,
        minRecordingDuration: props.minRecordingDuration,
        videoUploadStrategy: VideoUploadStrategy.ADAPTIVE_UPLOAD_RATE,
        frameSelectionInterval: 1000,
        targetFramesCount: 40,
        enforceOrientation: props.enforceOrientation,
        isRecording: expect.any(Boolean),
        setIsRecording: expect.any(Function),
        alpha,
        fastMovementsWarning,
        onWarningDismiss,
        onSelectedFrameScore,
        startTasksLoading: expect.anything(),
        inspectionLoading: expect.anything(),
        enableHybridVideo: false,
        onComplete: expect.any(Function),
        onVideoCaptured: expect.any(Function),
        onCloseVideo: props.onCloseVideo,
        showCloseVideoButton: props.showCloseVideoButton,
      }),
    });

    unmount();
  });

  it('should forward custom videoUploadStrategy, frameSelectionInterval and targetFramesCount values to the VideoCaptureHUD component', () => {
    const props = createProps();
    props.videoUploadStrategy = VideoUploadStrategy.FIXED_UPLOAD_RATE;
    props.frameSelectionInterval = 2468;
    props.targetFramesCount = 50;
    const { unmount } = render(<VideoCapture {...props} />);

    const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
    act(() => {
      onSuccess();
    });

    const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
    act(() => {
      onClose();
    });

    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({
        videoUploadStrategy: VideoUploadStrategy.FIXED_UPLOAD_RATE,
        frameSelectionInterval: 2468,
        targetFramesCount: 50,
      }),
    });

    unmount();
  });

  it('should transition to PHOTO_CAPTURE screen on capture complete', () => {
    const props = createProps();
    const { unmount } = render(<VideoCapture {...props} />);

    const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
    act(() => {
      onSuccess();
    });

    const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
    act(() => {
      onClose();
    });

    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({
        onComplete: expect.any(Function),
      }),
    });
    const { onComplete } = (Camera as jest.Mock).mock.calls[0][0].hudProps;

    act(() => {
      onComplete();
    });

    expect(PhotoCapture).not.toHaveBeenCalled();

    unmount();
  });

  describe('hybrid mode with photo capture', () => {
    it('should not render PhotoCapture when enableHybridVideo is false', () => {
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
      act(() => {
        onClose();
      });

      expect(PhotoCapture).not.toHaveBeenCalled();

      unmount();
    });

    it('should render PhotoCapture when enableHybridVideo is true and video capture is complete', () => {
      const props = createHybridProps();
      const mockPhotoCaptureConfig = {
        inspectionId: props.inspectionId,
        apiConfig: props.apiConfig,
        sights: [],
      };
      (useHybridVideoState as jest.Mock).mockReturnValue({
        enableHybridVideo: true,
        photoCaptureConfig: mockPhotoCaptureConfig,
      });

      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
      act(() => {
        onClose();
      });

      expect(PhotoCapture).not.toHaveBeenCalled();

      const { onComplete, onVideoCaptured } = (Camera as jest.Mock).mock.calls[0][0].hudProps;
      act(() => {
        onVideoCaptured();
        onComplete();
      });

      expect(PhotoCapture).toHaveBeenCalled();
      expect(MonkApi.startInspectionTasks).toHaveBeenCalledWith({
        inspectionId: props.inspectionId,
        names: [TaskName.COMPLIANCES_VIDEO],
      });

      unmount();
    });

    it('should pass the photo capture config to PhotoCapture component', () => {
      const props = createHybridProps();
      const mockPhotoCaptureConfig = {
        inspectionId: props.inspectionId,
        apiConfig: props.apiConfig,
        sights: [],
        vehicleType: props.defaultVehicleType,
        tasksBySight: props.tasksBySight,
      };
      (useHybridVideoState as jest.Mock).mockReturnValue({
        enableHybridVideo: true,
        photoCaptureConfig: mockPhotoCaptureConfig,
      });

      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
      act(() => {
        onClose();
      });

      const { onComplete: onVideoCaptureComplete } = (Camera as jest.Mock).mock.calls[0][0]
        .hudProps;
      act(() => {
        onVideoCaptureComplete();
      });

      expectPropsOnChildMock(PhotoCapture, {
        inspectionId: props.inspectionId,
        apiConfig: props.apiConfig,
        vehicleType: props.defaultVehicleType,
        sights: expect.any(Array),
        tasksBySight: props.tasksBySight,
      });

      unmount();
    });

    it('should not render PhotoCapture before video capture is complete', () => {
      const props = createHybridProps();
      (useHybridVideoState as jest.Mock).mockReturnValue({
        enableHybridVideo: true,
        photoCaptureConfig: {
          inspectionId: props.inspectionId,
          apiConfig: props.apiConfig,
          sights: [],
        },
      });

      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
      act(() => {
        onClose();
      });

      expect(PhotoCapture).not.toHaveBeenCalled();

      unmount();
    });

    it('should skip video capture and go directly to PhotoCapture when car coverage is sufficient', () => {
      const props = createHybridProps();
      const mockPhotoCaptureConfig = {
        inspectionId: props.inspectionId,
        apiConfig: props.apiConfig,
        sights: [],
      };
      (useHybridVideoState as jest.Mock).mockReturnValue({
        enableHybridVideo: true,
        photoCaptureConfig: mockPhotoCaptureConfig,
      });
      (useGetInspection as jest.Mock).mockReturnValue({
        isInspectionCompleted: false,
        shouldSkipVideo: true,
      });

      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      expect(Camera).not.toHaveBeenCalled();
      expect(VideoCaptureTutorial).not.toHaveBeenCalled();
      expect(PhotoCapture).toHaveBeenCalled();

      unmount();
    });

    it('should not skip video capture when car coverage is insufficient', () => {
      const props = createHybridProps();
      const mockPhotoCaptureConfig = {
        inspectionId: props.inspectionId,
        apiConfig: props.apiConfig,
        sights: [],
      };
      (useHybridVideoState as jest.Mock).mockReturnValue({
        enableHybridVideo: true,
        photoCaptureConfig: mockPhotoCaptureConfig,
      });
      (useGetInspection as jest.Mock).mockReturnValue({
        isInspectionCompleted: false,
        shouldSkipVideo: false,
      });

      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      expect(PhotoCapture).not.toHaveBeenCalled();
      expect(VideoCaptureTutorial).toHaveBeenCalled();

      unmount();
    });
  });

  describe('completed inspection', () => {
    it('should show the gallery screen when the inspection is completed', () => {
      const props = createProps();
      (useGetInspection as jest.Mock).mockReturnValue({
        isInspectionCompleted: true,
        shouldSkipVideo: false,
      });

      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      expect(InspectionGallery).toHaveBeenCalled();
      expect(Camera).not.toHaveBeenCalled();
      expect(VideoCaptureTutorial).not.toHaveBeenCalled();
      expect(PhotoCapture).not.toHaveBeenCalled();

      unmount();
    });

    it('should pass isInspectionCompleted to InspectionGallery', () => {
      const props = createProps();
      (useGetInspection as jest.Mock).mockReturnValue({
        isInspectionCompleted: true,
        shouldSkipVideo: false,
      });

      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      expectPropsOnChildMock(InspectionGallery, {
        inspectionId: props.inspectionId,
        apiConfig: props.apiConfig,
        isInspectionCompleted: true,
      });

      unmount();
    });

    it('should re-check compliance and show the compliance result screen when the gallery is validated', () => {
      const checkCompliance = jest.fn();
      (useVideoComplianceCheck as jest.Mock).mockReturnValue({
        checkCompliance,
        isChecking: false,
        result: undefined,
      });
      const props = createProps();
      (useGetInspection as jest.Mock).mockReturnValue({
        isInspectionCompleted: true,
        shouldSkipVideo: false,
      });
      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });
      const { onValidate } = (InspectionGallery as jest.Mock).mock.calls[0][0];
      act(() => {
        onValidate();
      });

      expect(checkCompliance).toHaveBeenCalled();
      expect(screen.getByTestId('compliance-result')).toBeDefined();

      unmount();
    });

    it('should not show gallery when the inspection is not completed', () => {
      const props = createProps();
      (useGetInspection as jest.Mock).mockReturnValue({
        isInspectionCompleted: false,
        shouldSkipVideo: false,
      });

      const { unmount } = render(<VideoCapture {...props} />);

      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      expect(InspectionGallery).not.toHaveBeenCalled();

      unmount();
    });
  });

  describe('video compliance check', () => {
    beforeEach(() => {
      (useHybridVideoState as jest.Mock).mockReturnValue({
        enableHybridVideo: false,
        photoCaptureConfig: null,
      });
    });

    function navigateToCaptureCompletion(): {
      onVideoCaptured: () => void;
      onComplete: () => void;
    } {
      const { onSuccess } = (VideoCapturePermissions as jest.Mock).mock.calls[0][0];
      act(() => {
        onSuccess();
      });

      const { onClose } = (VideoCaptureTutorial as jest.Mock).mock.calls[0][0];
      act(() => {
        onClose();
      });

      const { onComplete, onVideoCaptured } = (Camera as jest.Mock).mock.calls[0][0].hudProps;
      return { onComplete, onVideoCaptured };
    }

    it('should pass the proper params to useMissingAngleRecovery, defaulting missingAngleSights', () => {
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);

      expect(useMissingAngleRecovery).toHaveBeenCalledWith(
        expect.objectContaining({
          inspectionId: props.inspectionId,
          apiConfig: props.apiConfig,
          lang: props.lang,
          additionalTasks: props.additionalTasks,
          startTasksOnComplete: props.startTasksOnComplete,
          enforceOrientation: props.enforceOrientation,
          defaultVehicleType: VehicleType.SEDAN,
          missingAngleSights: DEFAULT_MISSING_ANGLE_SIGHTS,
          enableHybridVideo: false,
          photoCaptureConfig: null,
          complianceResult: undefined,
          startTasks: expect.any(Function),
          onMissingSightsPhotoCaptureComplete: expect.any(Function),
          onNavigateToPhotoCapture: expect.any(Function),
        }),
      );

      unmount();
    });

    it('should use the provided missingAngleSights and defaultVehicleType props instead of the defaults when given', () => {
      const customMissingAngleSights = { [VehicleType.CUV]: { front: 'custom-sight' } };
      const props = {
        ...createProps(),
        missingAngleSights: customMissingAngleSights,
        defaultVehicleType: VehicleType.CUV,
      };
      const { unmount } = render(<VideoCapture {...props} />);

      expect(useMissingAngleRecovery).toHaveBeenCalledWith(
        expect.objectContaining({
          defaultVehicleType: VehicleType.CUV,
          missingAngleSights: customMissingAngleSights,
        }),
      );

      unmount();
    });

    it('should pass the inspectionId and apiConfig to useVideoComplianceCheck', () => {
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);

      expect(useVideoComplianceCheck).toHaveBeenCalledWith({
        inspectionId: props.inspectionId,
        apiConfig: props.apiConfig,
      });

      unmount();
    });

    it('should start the compliances_video task as soon as the video capture is complete', () => {
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);
      const { onVideoCaptured } = navigateToCaptureCompletion();

      act(() => {
        onVideoCaptured();
      });

      expect(MonkApi.startInspectionTasks).toHaveBeenCalledWith({
        inspectionId: props.inspectionId,
        names: [TaskName.COMPLIANCES_VIDEO],
      });

      unmount();
    });

    it('should call checkCompliance instead of onComplete once the inspection tasks have started', async () => {
      const checkCompliance = jest.fn();
      (useVideoComplianceCheck as jest.Mock).mockReturnValue({
        checkCompliance,
        isChecking: false,
        result: undefined,
      });
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);
      const { onVideoCaptured } = navigateToCaptureCompletion();

      act(() => {
        onVideoCaptured();
      });
      await flushPromises();

      expect(checkCompliance).toHaveBeenCalled();
      expect(props.onComplete).not.toHaveBeenCalled();

      unmount();
    });

    it('should show the compliance result screen with isChecking while the result is being fetched', async () => {
      (useVideoComplianceCheck as jest.Mock).mockReturnValue({
        checkCompliance: jest.fn(),
        isChecking: true,
        result: undefined,
      });
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);
      const { onVideoCaptured, onComplete } = navigateToCaptureCompletion();

      act(() => {
        onVideoCaptured();
        onComplete();
      });
      await flushPromises();

      expectPropsOnChildMock(VideoCaptureComplianceResult as jest.Mock, { isChecking: true });

      unmount();
    });

    it('should not render the compliance result screen before tasks are started', () => {
      (useVideoComplianceCheck as jest.Mock).mockReturnValue({
        checkCompliance: jest.fn(),
        isChecking: false,
        result: undefined,
      });
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);

      expect(screen.queryByTestId('compliance-result')).toBeNull();

      unmount();
    });

    it('should show the compliance result screen and call onComplete when the user confirms it', async () => {
      const result = {
        status: InspectionComplianceStatus.NON_COMPLIANT,
        issues: {
          completeness: {
            coverageByAngle: [
              { start: -30, end: 30, isCovered: true },
              { start: 90, end: 150, isCovered: false },
            ],
          },
        },
      };
      (useVideoComplianceCheck as jest.Mock).mockReturnValue({
        checkCompliance: jest.fn(),
        isChecking: false,
        result,
      });
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);
      const { onVideoCaptured, onComplete } = navigateToCaptureCompletion();

      act(() => {
        onVideoCaptured();
        onComplete();
      });
      await flushPromises();

      expect(screen.getByTestId('compliance-result')).toBeDefined();
      act(() => {
        screen.getByTestId('compliance-result').click();
      });

      expect(props.onComplete).toHaveBeenCalled();

      unmount();
    });

    it('should render the recovery PhotoCapture screen given by useMissingAngleRecovery once it navigates to it', () => {
      const missingSightsPhotoCaptureConfig = {
        inspectionId: 'test-inspection-id',
        apiConfig: {},
        sights: [{ id: 'test-sight-3' }],
      };
      (useMissingAngleRecovery as jest.Mock).mockReturnValue({
        missingSights: [],
        missingSightsPhotoCaptureConfig,
      });
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);

      const { onNavigateToPhotoCapture } = (useMissingAngleRecovery as jest.Mock).mock.calls[0][0];
      act(() => {
        onNavigateToPhotoCapture();
      });

      expect(screen.queryByTestId('compliance-result')).toBeNull();
      expectPropsOnChildMock(PhotoCapture, missingSightsPhotoCaptureConfig);

      unmount();
    });

    it('should not render the recovery PhotoCapture screen when useMissingAngleRecovery returns none', () => {
      (useMissingAngleRecovery as jest.Mock).mockReturnValue({
        missingSights: [],
        missingSightsPhotoCaptureConfig: null,
      });
      const props = createProps();
      const { unmount } = render(<VideoCapture {...props} />);

      const { onNavigateToPhotoCapture } = (useMissingAngleRecovery as jest.Mock).mock.calls[0][0];
      act(() => {
        onNavigateToPhotoCapture();
      });

      expect(PhotoCapture).not.toHaveBeenCalled();

      unmount();
    });

    it('should merge the sights given by useMissingAngleRecovery into the hybrid mode PhotoCapture sights list', () => {
      const existingSight = {
        id: 'test-sight-1',
        category: 'exterior',
        label: 'test-label-1',
        overlay: '<svg></svg>',
        tasks: [TaskName.DAMAGE_DETECTION],
      };
      const missingSight = { id: 'test-sight-3' };
      const mockPhotoCaptureConfig = {
        inspectionId: 'test-inspection-id',
        apiConfig: {},
        sights: [existingSight],
      };
      (useHybridVideoState as jest.Mock).mockReturnValue({
        enableHybridVideo: true,
        photoCaptureConfig: mockPhotoCaptureConfig,
      });
      (useMissingAngleRecovery as jest.Mock).mockReturnValue({
        missingSights: [missingSight],
        missingSightsPhotoCaptureConfig: null,
      });
      const props = createHybridProps();
      const { unmount } = render(<VideoCapture {...props} />);
      const { onVideoCaptured, onComplete } = navigateToCaptureCompletion();

      act(() => {
        onVideoCaptured();
        onComplete();
      });

      expectPropsOnChildMock(PhotoCapture, {
        sights: [existingSight, missingSight],
      });

      unmount();
    });
  });
});
