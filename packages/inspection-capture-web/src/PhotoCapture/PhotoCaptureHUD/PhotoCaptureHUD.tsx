import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PhotoCaptureAppConfig,
  Image,
  ImageStatus,
  MonkPicture,
  MonkTestId,
  OcrMode,
  OcrSightConfig,
  Sight,
  VehiclePart,
  VehicleType,
  MileageUnit,
} from '@monkvision/types';
import { useTranslation } from 'react-i18next';
import { BackdropDialog } from '@monkvision/common-ui-web';
import { CameraHUDProps } from '@monkvision/camera-web';
import { LoadingState } from '@monkvision/common';
import { useAnalytics } from '@monkvision/analytics';
import { usePhotoCaptureHUDStyle } from './hooks';
import { TutorialSteps, PhotoCaptureOcrConfig, isSightImageForgiven } from '../hooks';
import { PhotoCaptureHUDElements } from './PhotoCaptureHUDElements';
import { PhotoCaptureHUDTutorial } from './PhotoCaptureHUDTutorial';
import { CaptureMode } from '../../types';
import { HUDButtons, HUDOverlay, OrientationEnforcer } from '../../components';
import { PhotoCaptureHUDSightTutorial } from './PhotoCaptureHUDSightTutorial';
import { PhotoCaptureHUDOcrOverlay } from './OcrOverlay';

/**
 * Props of the PhotoCaptureHUD component.
 */
export interface PhotoCaptureHUDProps
  extends CameraHUDProps,
    Pick<
      PhotoCaptureAppConfig,
      | 'sightGuidelines'
      | 'addDamage'
      | 'showCloseButton'
      | 'allowSkipTutorial'
      | 'enforceOrientation'
      | 'enableSightTutorial'
      | 'sightTutorial'
    > {
  /**
   * The inspection ID.
   */
  inspectionId: string;
  /**
   * The list of sights provided to the PhotoCapture component.
   */
  sights: Sight[];
  /**
   * The currently selected sight in the PhotoCapture component : the sight that the user needs to capture.
   */
  selectedSight: Sight;
  /**
   * Array containing the list of sights that the user has already captured.
   */
  sightsTaken: Sight[];
  /**
   * Value storing the last picture taken by the user. If no picture has been taken yet, this value is null.
   */
  lastPictureTakenUri: string | null;
  /**
   * The current mode of the component.
   */
  mode: CaptureMode;
  /**
   * Global loading state of the PhotoCapture component.
   */
  loading: LoadingState;
  /**
   * The current tutorial step in PhotoCapture component.
   */
  currentTutorialStep: TutorialSteps | null;
  /**
   * Current vehicle parts selected to take a picture of.
   */
  vehicleParts: VehiclePart[];
  /**
   * Callback called when the user clicks on "Next" button in PhotoCapture tutorial.
   */
  onNextTutorialStep: () => void;
  /**
   * Callback called when the user clicks on "Close" button in PhotoCapture tutorial.
   */
  onCloseTutorial: () => void;
  /**
   * Callback called when the user manually select a new sight.
   */
  onSelectSight: (sight: Sight) => void;
  /**
   * Callback called when the user manually select a sight to retake.
   */
  onRetakeSight: (sight: string) => void;
  /**
   * Callback called when the user clicks on the "Add Damage" button.
   */
  onAddDamage: () => void;
  /**
   * Callback called when the user selects the parts to take a picture of.
   */
  onAddDamagePartsSelected?: (parts: VehiclePart[]) => void;
  /**
   * Callback called when the user clicks on the "Cancel" button of the Add Damage mode.
   */
  onCancelAddDamage: () => void;
  /**
   * Callback that can be used to retry fetching this state object from the API in case the previous fetch failed.
   */
  onRetry: () => void;
  /**
   * Callback called when the user clicks on the gallery icon.
   */
  onOpenGallery: () => void;
  /**
   * Callback called when the user clicks on the "Validate" button of the Add Damage mode.
   */
  onValidateVehicleParts: () => void;
  /**
   * Callback called when the user clicks on both: 'disable' checkbox and 'okay' button.
   */
  onDisableSightGuidelines: () => void;
  /**
   * Callback called when the user clicks on the close button. If this callback is not provided, the close button is not
   * displayed.
   */
  onClose?: () => void;
  /**
   * The current images taken by the user (ignoring retaken pictures etc.).
   */
  images: Image[];
  /**
   * Sight IDs that always block completion when non-compliant, ignoring `maxRetakes`.
   */
  mandatorySights?: string[];
  /**
   * Number of retakes after which a non-mandatory, non-compliant sight is forgiven.
   */
  maxRetakes?: number;
  /**
   * The vehicle type of the inspection.
   */
  vehicleType: VehicleType;
  /**
   * Boolean indicating whether the sight guidelines should be displayed.
   */
  showSightGuidelines: boolean;
  /**
   * Boolean indicating whether the sight tutorial should be displayed.
   */
  showSightTutorial: boolean;
  /**
   * Callback called when the user clicks on the "help" button in PhotoCapture.
   */
  toggleSightTutorial: () => void;
  /**
   * Global default mileage unit used when OCR cannot detect a unit from an odometer reading.
   * Per-sight `defaultMileageUnit` in `ocrSights` takes precedence over this value.
   *
   * @default MileageUnit.KM
   */
  odometerUnit?: MileageUnit;
  /**
   * When provided, enables OCR on the live camera preview. A text overlay shows the detected
   * text and turns green once enough consistent readings confirm it.
   */
  ocrConfig?: PhotoCaptureOcrConfig;
  /**
   * Maps sight IDs to their OCR mode. OCR overlay is only active on listed sights.
   */
  ocrSights?: OcrSightConfig[];
  /**
   * Called when the user confirms the OCR-detected text in the modal.
   * Receives the confirmed text, the crop picture used for recognition, and the active OCR mode.
   */
  onOcrConfirm?: (
    text: string,
    picture: MonkPicture,
    mode: OcrMode | undefined,
    defaultMileageUnit: MileageUnit | undefined,
  ) => void;
  /**
   * Whether the OCR retry/timeout limit has been reached and the shutter should be unlocked.
   */
  isOcrFallbackReady?: boolean;
  /**
   * Called by PhotoCaptureHUDOcrOverlay when the retry/timeout limit is reached (shutter should be unlocked).
   */
  onOcrFallbackReady?: () => void;
  /**
   * Full-frame picture taken by the user in OCR fallback mode, to run OCR on.
   */
  ocrFallbackPicture?: MonkPicture | null;
}

/**
 * This component implements the Camera HUD (head-up display) displayed in the PhotoCapture component over the Camera
 * preview. It implements elements such as buttons to interact with the camera, PhotoCapture indicators, error messages,
 * loaders etc.
 */
export function PhotoCaptureHUD({
  inspectionId,
  sights,
  selectedSight,
  sightsTaken,
  lastPictureTakenUri,
  mode,
  vehicleParts,
  onSelectSight,
  onRetakeSight,
  onAddDamage,
  onAddDamagePartsSelected,
  onValidateVehicleParts,
  onCancelAddDamage,
  onOpenGallery,
  onRetry,
  onClose,
  showCloseButton,
  loading,
  handle,
  cameraPreview,
  images,
  mandatorySights,
  maxRetakes,
  addDamage,
  sightGuidelines,
  showSightGuidelines,
  currentTutorialStep,
  allowSkipTutorial,
  onNextTutorialStep,
  onCloseTutorial,
  enforceOrientation,
  vehicleType,
  onDisableSightGuidelines,
  sightTutorial,
  enableSightTutorial,
  showSightTutorial,
  toggleSightTutorial,
  ocrConfig,
  ocrSights,
  odometerUnit,
  onOcrConfirm,
  isOcrFallbackReady,
  onOcrFallbackReady,
  ocrFallbackPicture,
}: PhotoCaptureHUDProps) {
  const { t } = useTranslation();
  const [showCloseModal, setShowCloseModal] = useState(false);
  const style = usePhotoCaptureHUDStyle();
  const { trackEvent } = useAnalytics();
  const getImageDataRef = useRef(handle.getImageData);
  useEffect(() => {
    getImageDataRef.current = handle.getImageData;
  }, [handle.getImageData]);
  // Stable reference so PhotoCaptureHUDOcrOverlay's useEffect deps don't change on every render.
  const stableGetImageData = useRef(() => getImageDataRef.current()).current;

  const matchedOcrSight = useMemo(
    () => ocrSights?.find((s) => s.sightId === selectedSight.id),
    [ocrSights, selectedSight.id],
  );

  const retakeCount = useMemo(
    () =>
      images.filter(
        (image) =>
          image.additionalData?.frame_index === undefined &&
          [ImageStatus.NOT_COMPLIANT, ImageStatus.UPLOAD_FAILED, ImageStatus.UPLOAD_ERROR].includes(
            image.status,
          ) &&
          !isSightImageForgiven(image, mandatorySights, maxRetakes),
      ).length,
    [images, mandatorySights, maxRetakes],
  );

  const isOcrBlockingShutter = !!ocrConfig && !!matchedOcrSight && !isOcrFallbackReady;
  const isCaptureDisabled =
    !!loading.error || !!handle.error || handle.isLoading || loading.isLoading;

  const handleCloseConfirm = () => {
    setShowCloseModal(false);
    trackEvent('Capture Closed');
    onClose?.();
  };

  return (
    <div style={style.container}>
      <div style={style.previewContainer} data-testid={MonkTestId.CAMERA_PREVIEW}>
        {cameraPreview}
        <PhotoCaptureHUDElements
          selectedSight={selectedSight}
          sights={sights}
          sightsTaken={sightsTaken}
          mode={mode}
          vehicleParts={vehicleParts}
          onAddDamage={onAddDamage}
          onCancelAddDamage={onCancelAddDamage}
          onAddDamagePartsSelected={onAddDamagePartsSelected}
          onSelectSight={onSelectSight}
          onRetakeSight={onRetakeSight}
          onValidateVehicleParts={onValidateVehicleParts}
          error={loading.error ?? handle.error}
          previewDimensions={handle.previewDimensions}
          images={images}
          mandatorySights={mandatorySights}
          maxRetakes={maxRetakes}
          addDamage={addDamage}
          sightGuidelines={sightGuidelines}
          showSightGuidelines={showSightGuidelines}
          tutorialStep={currentTutorialStep}
          vehicleType={vehicleType}
          onDisableSightGuidelines={onDisableSightGuidelines}
          enableSightTutorial={enableSightTutorial}
          toggleSightTutorial={toggleSightTutorial}
          hideSightOverlay={!!matchedOcrSight}
        />
        {ocrConfig && (
          <PhotoCaptureHUDOcrOverlay
            config={ocrConfig}
            getImageData={stableGetImageData}
            isCameraLoading={handle.isLoading}
            isActive={!!matchedOcrSight}
            previewDimensions={handle.previewDimensions}
            mode={matchedOcrSight?.mode}
            defaultMileageUnit={matchedOcrSight?.defaultMileageUnit ?? odometerUnit}
            onConfirm={onOcrConfirm}
            sightId={selectedSight.id}
            onFallbackReady={onOcrFallbackReady}
            fallbackPicture={ocrFallbackPicture}
          />
        )}
      </div>
      {mode !== CaptureMode.ADD_DAMAGE_PART_SELECT && (
        <HUDButtons
          onOpenGallery={onOpenGallery}
          onTakePicture={handle?.takePicture}
          onClose={() => setShowCloseModal(true)}
          galleryPreview={lastPictureTakenUri ?? undefined}
          closeDisabled={isCaptureDisabled}
          galleryDisabled={isCaptureDisabled}
          takePictureDisabled={isCaptureDisabled || isOcrBlockingShutter}
          showCloseButton={showCloseButton}
          showGalleryBadge={retakeCount > 0}
          retakeCount={retakeCount}
        />
      )}
      <HUDOverlay
        inspectionId={inspectionId}
        handle={handle}
        isCaptureLoading={loading.isLoading}
        captureError={loading.error}
        onRetry={onRetry}
      />
      <BackdropDialog
        show={showCloseModal}
        message={t('photo.hud.closeConfirm.message')}
        cancelLabel={t('photo.hud.closeConfirm.cancel')}
        confirmLabel={t('photo.hud.closeConfirm.confirm')}
        onCancel={() => setShowCloseModal(false)}
        onConfirm={handleCloseConfirm}
      />
      <PhotoCaptureHUDTutorial
        currentTutorialStep={handle.error || loading.error ? null : currentTutorialStep}
        onNextTutorialStep={onNextTutorialStep}
        onCloseTutorial={onCloseTutorial}
        allowSkipTutorial={allowSkipTutorial}
        sightId={selectedSight.id}
        sightGuidelines={sightGuidelines}
        addDamage={addDamage}
        toggleSightTutorial={toggleSightTutorial}
      />
      <PhotoCaptureHUDSightTutorial
        show={showSightTutorial}
        sightTutorial={sightTutorial}
        selectedSight={selectedSight}
        onClose={toggleSightTutorial}
        enableSightTutorial={enableSightTutorial}
      />
      <OrientationEnforcer orientation={enforceOrientation} />
    </div>
  );
}
