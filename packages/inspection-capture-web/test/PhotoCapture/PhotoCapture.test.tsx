import { sights } from '@monkvision/sights';
import {
  AddDamage,
  CameraResolution,
  ComplianceIssue,
  CompressionFormat,
  DeviceOrientation,
  MileageUnit,
  PhotoCaptureTutorialOption,
  PhotoCaptureSightGuidelinesOption,
  TaskName,
  VehicleType,
  PhotoCaptureSightTutorialOption,
  NetworkQuality,
} from '@monkvision/types';
import { Camera } from '@monkvision/camera-web';
import { useI18nSync, useLoadingState, useNetworkStatus } from '@monkvision/common';
import { BackdropDialog, InspectionGallery } from '@monkvision/common-ui-web';
import { expectPropsOnChildMock } from '@monkvision/test-utils';
import { act, render } from '@testing-library/react';
import { PhotoCapture, PhotoCaptureHUD, PhotoCaptureProps } from '../../src';
import {
  usePhotoCaptureSightState,
  usePhotoCaptureTutorial,
  usePhotoCaptureSightGuidelines,
  useInspectionComplete,
  usePhotoCaptureSightTutorial,
} from '../../src/PhotoCapture/hooks';
import {
  useStartTasksOnComplete,
  useAdaptiveCameraConfig,
  useAddDamageMode,
  useBadConnectionWarning,
  usePhotoCaptureImages,
  usePictureTaken,
  useUploadQueue,
  useCaptureDuration,
  useNetworkWarning,
} from '../../src/hooks';

const { CaptureMode } = jest.requireActual('../../src/types');

jest.mock('../../src/PhotoCapture/hooks', () => ({
  usePhotoCaptureSightState: jest.fn(() => ({
    selectedSight: sights['test-sight-2'],
    sightsTaken: [sights['test-sight-1']],
    selectSight: jest.fn(),
    takeSelectedSight: jest.fn(),
    lastPictureTakenUri: 'test-uri-test',
    setLastPictureTakenUri: jest.fn(),
    retryLoadingInspection: jest.fn(),
  })),
  useComplianceAnalytics: jest.fn(() => ({
    isInitialInspectionFetched: jest.fn(),
  })),
  usePhotoCaptureTutorial: jest.fn(() => ({
    currentTutorialStep: 'welcome',
    goToNextTutorialStep: jest.fn(),
    closeTutorial: jest.fn(),
  })),
  usePhotoCaptureSightGuidelines: jest.fn(() => ({
    showSightGuidelines: true,
  })),
  useInspectionComplete: jest.fn(() => ({
    handleInspectionCompleted: jest.fn(),
  })),
  usePhotoCaptureSightTutorial: jest.fn(() => ({
    showSightTutorial: false,
    toggleSightTutorial: jest.fn(),
  })),
  usePhotoCaptureOcrConfirm: jest.fn(() => ({
    handleOcrConfirm: jest.fn(),
  })),
  usePhotoCaptureOcr: jest.fn(() => ({
    isOcrFallbackReady: false,
    ocrFallbackPicture: null,
    onOcrFallbackReady: jest.fn(),
    resetOcrFallback: jest.fn(),
    handlePictureTaken: jest.fn(),
    handleOcrConfirm: jest.fn(),
  })),
}));

jest.mock('../../src/hooks', () => ({
  useStartTasksOnComplete: jest.fn(() => jest.fn()),
  useRerunInspectionTasks: jest.fn(() => jest.fn()),
  useAddDamageMode: jest.fn(() => ({
    mode: CaptureMode.SIGHT,
    handleAddDamage: jest.fn(),
    updatePhotoCaptureModeAfterPictureTaken: jest.fn(),
    handleCancelAddDamage: jest.fn(),
  })),
  usePhotoCaptureImages: jest.fn(() => [{ id: 'test' }]),
  usePictureTaken: jest.fn(() => jest.fn()),
  useUploadQueue: jest.fn(() => ({
    length: 3,
    failedUploads: [{ mode: 'sight' }, { mode: 'sight' }],
    retryingCount: 0,
    retryFailed: jest.fn(),
  })),
  useNetworkWarning: jest.fn(() => ({
    isNetworkWarningDialogDisplayed: false,
    networkWarningQuality: null,
    closeNetworkWarningDialog: jest.fn(),
  })),
  useBadConnectionWarning: jest.fn(() => ({
    isBadConnectionWarningDialogDisplayed: true,
    closeBadConnectionWarningDialog: jest.fn(),
    uploadEventHandlers: {
      onUploadSuccess: jest.fn(),
      onUploadTimeout: jest.fn(),
    },
  })),
  useAdaptiveCameraConfig: jest.fn(() => ({
    adaptiveCameraConfig: {
      resolution: CameraResolution.QHD_2K,
      format: CompressionFormat.JPEG,
      allowImageUpscaling: false,
      quality: 0.9,
    },
    uploadEventHandlers: {
      onUploadSuccess: jest.fn(),
      onUploadTimeout: jest.fn(),
    },
  })),
  useTracking: jest.fn(),
  useCaptureDuration: jest.fn(() => ({
    updateDuration: jest.fn(),
  })),
}));

function createProps(): PhotoCaptureProps {
  return {
    sights: [sights['test-sight-1'], sights['test-sight-2'], sights['test-sight-3']],
    inspectionId: 'test-inspection-test',
    apiConfig: {
      apiDomain: 'test-api-domain-test',
      authToken: 'test-auth-token-test',
      thumbnailDomain: 'test-thumbnail-domain',
    },
    enforceOrientation: DeviceOrientation.PORTRAIT,
    additionalTasks: [TaskName.DASHBOARD_OCR],
    tasksBySight: { 'test-sight-1': [TaskName.IMAGE_EDITING] },
    startTasksOnComplete: [TaskName.COMPLIANCES],
    enableCompliance: true,
    enableCompliancePerSight: ['test-sight-id'],
    useLiveCompliance: true,
    complianceIssues: [ComplianceIssue.INTERIOR_NOT_SUPPORTED],
    complianceIssuesPerSight: { test: [ComplianceIssue.OVEREXPOSURE] },
    customComplianceThresholds: { blurriness: 0.3 },
    customComplianceThresholdsPerSight: { test: { overexposure: 0.6 } },
    onClose: jest.fn(),
    onComplete: jest.fn(),
    onPictureTaken: jest.fn(),
    resolution: CameraResolution.NHD_360P,
    format: CompressionFormat.JPEG,
    quality: 0.4,
    showCloseButton: true,
    lang: 'de',
    allowImageUpscaling: true,
    useAdaptiveImageQuality: false,
    allowSkipRetake: true,
    addDamage: AddDamage.PART_SELECT,
    maxUploadDurationWarning: 456,
    enableSightGuidelines: PhotoCaptureSightGuidelinesOption.ENABLED,
    sightGuidelines: [
      {
        en: 'en-test',
        fi: 'fi-test',
        cs: 'cs-test',
        no: 'no-test',
        ro: 'ro-test',
        pl: 'pl-test',
        da: 'da-test',
        sv: 'sv-test',
        es: 'es-test',
        pt: 'pt-test',
        fr: 'fr-test',
        de: 'de-test',
        nl: 'nl-test',
        it: 'it-test',
        sightIds: ['sightId-test-1', 'sightId-test-2'],
      },
    ],
    enableTutorial: PhotoCaptureTutorialOption.ENABLED,
    allowSkipTutorial: true,
    vehicleType: VehicleType.SEDAN,
    enableSightTutorial: PhotoCaptureSightTutorialOption.MODERN,
    sightTutorial: [
      {
        en: 'en-test',
        fi: 'fi-test',
        cs: 'cs-test',
        no: 'no-test',
        ro: 'ro-test',
        pl: 'pl-test',
        da: 'da-test',
        sv: 'sv-test',
        es: 'es-test',
        pt: 'pt-test',
        fr: 'fr-test',
        de: 'de-test',
        nl: 'nl-test',
        it: 'it-test',
        imageReferenceBySightId: { keySight1: 'valueSight1' },
      },
    ],
  };
}

describe('PhotoCapture component', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should pass the proper params to the useAdaptiveCameraConfig hook', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useAdaptiveCameraConfig).toHaveBeenCalledWith({
      initialCameraConfig: expect.objectContaining({
        quality: props.quality,
        format: props.format,
        resolution: props.resolution,
        allowImageUpscaling: props.allowImageUpscaling,
      }),
      useAdaptiveImageQuality: props.useAdaptiveImageQuality,
    });

    unmount();
  });

  it('should use adaptive image quality by default', () => {
    const props = createProps();
    props.useAdaptiveImageQuality = undefined;
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useAdaptiveCameraConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        useAdaptiveImageQuality: true,
      }),
    );

    unmount();
  });

  it('should pass the proper params to the useStartTasksOnComplete hook', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useLoadingState).toHaveBeenCalled();
    const loading = (useLoadingState as jest.Mock).mock.results[0].value;
    expect(useStartTasksOnComplete).toHaveBeenCalledWith({
      inspectionId: props.inspectionId,
      apiConfig: props.apiConfig,
      sights: props.sights,
      additionalTasks: props.additionalTasks,
      tasksBySight: props.tasksBySight,
      startTasksOnComplete: props.startTasksOnComplete,
      loading,
    });

    unmount();
  });

  it('should pass the proper params to the usePhotoCaptureSightState hooks', () => {
    const props = { ...createProps(), tasksBySight: { test: [TaskName.DAMAGE_DETECTION] } };
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useLoadingState).toHaveBeenCalled();
    const loading = (useLoadingState as jest.Mock).mock.results[0].value;
    expect(usePhotoCaptureSightState).toHaveBeenCalledWith({
      inspectionId: props.inspectionId,
      captureSights: props.sights,
      apiConfig: props.apiConfig,
      loading,
      onLastSightTaken: expect.any(Function),
      toggleSightTutorial: expect.any(Function),
      tasksBySight: props.tasksBySight,
      complianceOptions: {
        enableCompliance: props.enableCompliance,
        enableCompliancePerSight: props.enableCompliancePerSight,
        useLiveCompliance: props.useLiveCompliance,
        complianceIssues: props.complianceIssues,
        complianceIssuesPerSight: props.complianceIssuesPerSight,
        customComplianceThresholds: props.customComplianceThresholds,
        customComplianceThresholdsPerSight: props.customComplianceThresholdsPerSight,
      },
    });

    unmount();
  });

  it('should pass the proper params to the useBadConnectionWarning hooks', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useBadConnectionWarning).toHaveBeenCalledWith({
      maxUploadDurationWarning: props.maxUploadDurationWarning,
    });

    unmount();
  });

  it('should pass the proper params to the useUploadQueue hook', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useAdaptiveCameraConfig).toHaveBeenCalled();
    const adaptiveConfigEventHandlers = (useAdaptiveCameraConfig as jest.Mock).mock.results[0].value
      .uploadEventHandlers;
    expect(useBadConnectionWarning).toHaveBeenCalled();
    const badConnectionEventHandlers = (useBadConnectionWarning as jest.Mock).mock.results[0].value
      .uploadEventHandlers;
    expect(useUploadQueue).toHaveBeenCalledWith({
      inspectionId: props.inspectionId,
      apiConfig: props.apiConfig,
      additionalTasks: props.additionalTasks,
      complianceOptions: {
        enableCompliance: props.enableCompliance,
        enableCompliancePerSight: props.enableCompliancePerSight,
        complianceIssues: props.complianceIssues,
        complianceIssuesPerSight: props.complianceIssuesPerSight,
        useLiveCompliance: props.useLiveCompliance,
        customComplianceThresholds: props.customComplianceThresholds,
        customComplianceThresholdsPerSight: props.customComplianceThresholdsPerSight,
      },
      eventHandlers: expect.arrayContaining([
        adaptiveConfigEventHandlers,
        badConnectionEventHandlers,
      ]),
      networkStatus: (useNetworkStatus as jest.Mock).mock.results[0].value,
      enableAutoRetry: true,
    });

    unmount();
  });

  it('should not monitor the network if enableNetworkMonitoring is false', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} enableNetworkMonitoring={false} />);

    expect(useUploadQueue).toHaveBeenCalledWith(
      expect.objectContaining({ networkStatus: undefined, enableAutoRetry: false }),
    );
    expect(useNetworkWarning).toHaveBeenCalledWith(expect.objectContaining({ enabled: false }));

    unmount();
  });

  it('should pass the proper params to the useNetworkStatus and useNetworkWarning hooks', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} networkPoorThroughputKbps={300} />);

    expect(useNetworkStatus).toHaveBeenCalledWith({ poorThroughputKbps: 300 });
    expect(useNetworkWarning).toHaveBeenCalledWith({
      enabled: true,
      quality: (useNetworkStatus as jest.Mock).mock.results[0].value.quality,
      failedUploadsCount: 2,
    });

    unmount();
  });

  it('should pass the proper params to the usePictureTaken hook', () => {
    const props = { ...createProps(), tasksBySight: { test: [TaskName.PRICING] } };
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useAddDamageMode).toHaveBeenCalled();
    const addDamageHandle = (useAddDamageMode as jest.Mock).mock.results[0].value;
    expect(usePhotoCaptureSightState).toHaveBeenCalled();
    const captureState = (usePhotoCaptureSightState as jest.Mock).mock.results[0].value;
    expect(useUploadQueue).toHaveBeenCalled();
    const uploadQueue = (useUploadQueue as jest.Mock).mock.results[0].value;
    expect(usePictureTaken).toHaveBeenCalledWith({
      addDamageHandle,
      captureState,
      uploadQueue,
      tasksBySight: props.tasksBySight,
      onPictureTaken: props.onPictureTaken,
    });

    unmount();
  });

  it('should pass the proper params to the useInspectionCompletehook', () => {
    const props = { ...createProps(), tasksBySight: { test: [TaskName.PRICING] } };
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useStartTasksOnComplete).toHaveBeenCalled();
    const startTasks = (useStartTasksOnComplete as jest.Mock).mock.results[0].value;
    expect(usePhotoCaptureSightState).toHaveBeenCalled();
    const sightState = (usePhotoCaptureSightState as jest.Mock).mock.results[0].value;
    expect(useLoadingState).toHaveBeenCalled();
    const loading = (useLoadingState as jest.Mock).mock.results[0].value;
    expect(useCaptureDuration).toHaveBeenCalled();
    const duration = (useCaptureDuration as jest.Mock).mock.results[0].value;
    expect(useInspectionComplete).toHaveBeenCalledWith({
      startTasksOnComplete: props.startTasksOnComplete,
      startTasks,
      sightState,
      onUpdateDuration: duration.updateDuration,
      cleanupImages: expect.any(Function),
      loading,
      onComplete: props.onComplete,
    });

    unmount();
  });

  it('should display a Camera with the config obtained from the useAdaptiveCameraConfig', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useAdaptiveCameraConfig).toHaveBeenCalled();
    const { adaptiveCameraConfig } = (useAdaptiveCameraConfig as jest.Mock).mock.results[0].value;
    expectPropsOnChildMock(Camera, adaptiveCameraConfig);

    unmount();
  });

  it('should use the PhotoCaptureHUD component as the Camera HUD', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    expectPropsOnChildMock(Camera, { HUDComponent: PhotoCaptureHUD });

    unmount();
  });

  it('should pass the callback from the usePictureTaken hook to the Camera component', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(usePictureTaken).toHaveBeenCalled();
    // onPictureTaken is now a useCallback wrapper around usePictureTaken's result (OCR fallback support).
    expectPropsOnChildMock(Camera, { onPictureTaken: expect.any(Function) });

    unmount();
  });

  it('should pass the proper props to the HUD component', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture showCloseButton={true} {...props} />);

    expect(useAddDamageMode).toHaveBeenCalled();
    const addDamageHandle = (useAddDamageMode as jest.Mock).mock.results[0].value;
    expect(usePhotoCaptureSightState).toHaveBeenCalled();
    const sightState = (usePhotoCaptureSightState as jest.Mock).mock.results[0].value;
    expect(useLoadingState).toHaveBeenCalled();
    const loading = (useLoadingState as jest.Mock).mock.results[0].value;
    expect(usePhotoCaptureImages).toHaveBeenCalledWith(props.inspectionId);
    const images = (usePhotoCaptureImages as jest.Mock).mock.results[0].value;
    const tutorial = (usePhotoCaptureTutorial as jest.Mock).mock.results[0].value;
    const sightGuidelines = (usePhotoCaptureSightGuidelines as jest.Mock).mock.results[0].value;
    const sightTutorial = (usePhotoCaptureSightTutorial as jest.Mock).mock.results[0].value;
    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({
        sights: props.sights,
        selectedSight: sightState.selectedSight,
        sightsTaken: sightState.sightsTaken,
        lastPictureTakenUri: sightState.lastPictureTakenUri,
        mode: addDamageHandle.mode,
        onSelectSight: sightState.selectSight,
        onAddDamage: addDamageHandle.handleAddDamage,
        onCancelAddDamage: addDamageHandle.handleCancelAddDamage,
        onRetry: sightState.retryLoadingInspection,
        loading,
        onClose: props.onClose,
        inspectionId: props.inspectionId,
        showCloseButton: props.showCloseButton,
        onOpenGallery: expect.any(Function),
        images,
        addDamage: props.addDamage,
        sightGuidelines: props.sightGuidelines,
        currentTutorialStep: tutorial.currentTutorialStep,
        onNextTutorialStep: tutorial.goToNextTutorialStep,
        onCloseTutorial: tutorial.closeTutorial,
        allowSkipTutorial: props.allowSkipRetake,
        enforceOrientation: props.enforceOrientation,
        vehicleType: props.vehicleType,
        showSightGuidelines: sightGuidelines.showSightGuidelines,
        enableSightTutorial: props.enableSightTutorial,
        sightTutorial: props.sightTutorial,
        showSightTutorial: sightTutorial.showSightTutorial,
        toggleSightTutorial: sightTutorial.toggleSightTutorial,
        ocrConfig: undefined,
        ocrSights: undefined,
        odometerUnit: undefined,
        onOcrConfirm: expect.any(Function),
        isOcrFallbackReady: false,
        onOcrFallbackReady: expect.any(Function),
        ocrFallbackPicture: null,
      }),
    });

    unmount();
  });

  it('should forward odometerUnit to the HUD component', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} odometerUnit={MileageUnit.MILES} />);

    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({ odometerUnit: MileageUnit.MILES }),
    });

    unmount();
  });

  it('should forward ocrConfig unchanged when allowOcrManualInput is not provided', () => {
    const props = createProps();
    const ocrConfig = {
      recModelUrl: 'test-rec-model-url',
      dictUrl: 'test-dict-url',
      allowManualInput: true,
    };
    const { unmount } = render(<PhotoCapture {...props} ocrConfig={ocrConfig} />);

    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({ ocrConfig }),
    });

    unmount();
  });

  it('should let allowOcrManualInput override ocrConfig.allowManualInput', () => {
    const props = createProps();
    const ocrConfig = {
      recModelUrl: 'test-rec-model-url',
      dictUrl: 'test-dict-url',
      allowManualInput: true,
    };
    const { unmount } = render(
      <PhotoCapture {...props} ocrConfig={ocrConfig} allowOcrManualInput={false} />,
    );

    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({
        ocrConfig: { ...ocrConfig, allowManualInput: false },
      }),
    });

    unmount();
  });

  it('should sync the local i18n language with the one passed as a prop', () => {
    const props = createProps();
    props.lang = 'fr';
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useI18nSync).toHaveBeenCalledWith(props.lang);

    unmount();
  });

  it('should display the gallery when the gallery button is pressed', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(InspectionGallery).not.toHaveBeenCalled();
    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({ onOpenGallery: expect.any(Function) }),
    });
    const { onOpenGallery } = (Camera as unknown as jest.Mock).mock.calls[0][0].hudProps;
    expect(InspectionGallery).not.toHaveBeenCalled();
    act(() => onOpenGallery());
    expectPropsOnChildMock(InspectionGallery, {
      inspectionId: props.inspectionId,
      apiConfig: props.apiConfig,
      captureMode: true,
      lang: props.lang,
      showBackButton: true,
      sights: props.sights,
      allowSkipRetake: props.allowSkipRetake,
      enableCompliance: props.enableCompliance,
      enableCompliancePerSight: props.enableCompliancePerSight,
      useLiveCompliance: props.useLiveCompliance,
      complianceIssues: props.complianceIssues,
      complianceIssuesPerSight: props.complianceIssuesPerSight,
      customComplianceThresholds: props.customComplianceThresholds,
      customComplianceThresholdsPerSight: props.customComplianceThresholdsPerSight,
      onBack: expect.any(Function),
      onNavigateToCapture: expect.any(Function),
      onValidate: expect.any(Function),
    });
    const { onBack } = (InspectionGallery as unknown as jest.Mock).mock.calls[0][0];
    (InspectionGallery as unknown as jest.Mock).mockClear();
    (Camera as unknown as jest.Mock).mockClear();
    expect(Camera).not.toHaveBeenCalled();
    act(() => onBack());
    expect(InspectionGallery).not.toHaveBeenCalled();
    expect(Camera).toHaveBeenCalled();

    unmount();
  });

  it('should call the onGalleryPress callback instead of displaying the internal gallery when provided', () => {
    const props = createProps();
    const onGalleryPress = jest.fn();
    const { unmount } = render(<PhotoCapture {...props} onGalleryPress={onGalleryPress} />);

    expect(InspectionGallery).not.toHaveBeenCalled();
    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({ onOpenGallery: expect.any(Function) }),
    });
    const { onOpenGallery } = (Camera as unknown as jest.Mock).mock.calls[0][0].hudProps;

    expect(onGalleryPress).not.toHaveBeenCalled();
    expect(InspectionGallery).not.toHaveBeenCalled();

    act(() => onOpenGallery());

    expect(onGalleryPress).toHaveBeenCalledTimes(1);
    expect(InspectionGallery).not.toHaveBeenCalled();

    unmount();
  });

  it('should pass enableBeautyShotExtraction to InspectionGallery', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} enableBeautyShotExtraction={true} />);

    expectPropsOnChildMock(Camera, {
      hudProps: expect.objectContaining({ onOpenGallery: expect.any(Function) }),
    });
    const { onOpenGallery } = (Camera as unknown as jest.Mock).mock.calls[0][0].hudProps;
    act(() => onOpenGallery());

    expectPropsOnChildMock(InspectionGallery, {
      enableBeautyShotExtraction: true,
    });

    unmount();
  });

  it('should pass the failed uploads and the resend callback to InspectionGallery', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    const { onOpenGallery } = (Camera as unknown as jest.Mock).mock.calls[0][0].hudProps;
    act(() => onOpenGallery());

    const { results } = (useUploadQueue as jest.Mock).mock;
    const uploadQueue = results[results.length - 1].value;
    expectPropsOnChildMock(InspectionGallery, {
      failedUploadsCount: 2,
      onResendFailedImages: uploadQueue.retryFailed,
      isResendingFailedImages: false,
    });

    unmount();
  });

  it('should display the network warning dialog', () => {
    (useNetworkWarning as jest.Mock).mockImplementationOnce(() => ({
      isNetworkWarningDialogDisplayed: true,
      networkWarningQuality: NetworkQuality.OFFLINE,
      closeNetworkWarningDialog: jest.fn(),
    }));
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    const { closeNetworkWarningDialog } = (useNetworkWarning as jest.Mock).mock.results[0].value;
    expectPropsOnChildMock(BackdropDialog, {
      show: true,
      dialogIcon: 'wifi-off',
      message: 'photo.networkWarning.offline',
      confirmLabel: 'photo.networkWarning.confirm',
      onConfirm: closeNetworkWarningDialog,
    });
    expectPropsOnChildMock(BackdropDialog, {
      show: false,
      message: 'photo.badConnectionWarning.message',
    });

    unmount();
  });

  it('should pass the proper params to the BackdropDialog component', () => {
    const props = createProps();
    const { unmount } = render(<PhotoCapture {...props} />);

    expect(useBadConnectionWarning).toHaveBeenCalled();
    const { isBadConnectionWarningDialogDisplayed, closeBadConnectionWarningDialog } = (
      useBadConnectionWarning as jest.Mock
    ).mock.results[0].value;
    expectPropsOnChildMock(BackdropDialog, {
      show: isBadConnectionWarningDialogDisplayed,
      dialogIcon: 'warning-outline',
      dialogIconPrimaryColor: 'caution-base',
      message: 'photo.badConnectionWarning.message',
      confirmLabel: 'photo.badConnectionWarning.confirm',
      onConfirm: expect.any(Function),
    });
    const { onConfirm } = (BackdropDialog as unknown as jest.Mock).mock.calls.find(
      ([dialogProps]) => dialogProps.message === 'photo.badConnectionWarning.message',
    )[0];
    expect(closeBadConnectionWarningDialog).not.toHaveBeenCalled();
    onConfirm();
    expect(closeBadConnectionWarningDialog).toHaveBeenCalled();

    unmount();
  });
});
