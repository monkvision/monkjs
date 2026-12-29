import { CameraResolution, CompressionOptions } from './camera';
import { SightGuideline, SightTutorial, SteeringWheelPosition, VehicleType } from './sights';
import { MonkPalette } from './theme';
import { ComplianceOptions, CoverageSector, MileageUnit, TaskName } from './state';
import { DeviceOrientation } from './utils';
import { CreateInspectionOptions, MonkApiPermission } from './api';

/**
 * Mapping used to resolve, for a given vehicle type, which Sight(s) should be used to take a picture of a given
 * directional sector of the vehicle. Used as a fallback to fill in gaps left by an insufficient video coverage. Each
 * sector can be mapped to a single Sight ID, or to an array of Sight IDs if several pictures are needed.
 */
export type MissingAngleSights = Partial<
  Record<VehicleType, Partial<Record<CoverageSector, string[] | string>>>
>;

/**
 * The types of insepction capture workflow.
 */
export enum CaptureWorkflow {
  /**
   * PhotoCapture workflow.
   */
  PHOTO = 'photo',
  /**
   * VideoCapture workflow.
   */
  VIDEO = 'video',
}

/**
 * Enumeration of the Sight guidelines options.
 */
export enum PhotoCaptureSightGuidelinesOption {
  /**
   * Sight guidelines disabled.
   */
  DISABLED = 'disabled',
  /**
   * Sight guidelines enabled.
   */
  ENABLED = 'enabled',
  /**
   * Sight guidelines is enabled only during ephemeral time.
   */
  EPHEMERAL = 'ephemeral',
}

/**
 * Enumeration of the tutorial options.
 */
export enum PhotoCaptureTutorialOption {
  /**
   * Photo capture tutorial is disabled.
   */
  DISABLED = 'disabled',
  /**
   * Photo capture tutorial is enabled.
   */
  ENABLED = 'enabled',
  /**
   * Photo capture tutorial is enabled only time.
   */
  FIRST_TIME_ONLY = 'first_time_only',
}

/**
 * Enumeration of available tutorial layout styles for photo capture sight tutorial.
 * - CLASSIC: Traditional design.
 * - MODERN: Contemporary design.
 */
export enum PhotoCaptureSightTutorialOption {
  /**
   * No tutorial will be shown.
   */
  DISABLED = 'disabled',
  /**
   * Classic tutorial layout (traditional design).
   */
  CLASSIC = 'classic',
  /**
   * Modern tutorial layout (updated design).
   */
  MODERN = 'modern',
}

/**
 * Enumeration of the Add Damage options.
 */
export enum AddDamage {
  /**
   * Add Damage is disabled.
   */
  DISABLED = 'disabled',
  /**
   * Add Damage is enabled with Two Shot:
   * First shot for the zoom out image and second for the close up. The vehicle part will be infered.
   */
  TWO_SHOT = 'two_shot',
  /**
   * Add Damage is enabled with Part select:
   * Parts must be selected before taken a single close up shot.
   */
  PART_SELECT = 'part_select',
}

/**
 * Enumeration of the strategies used to decide when a frame of the video should be selected and uploaded.
 */
export enum VideoUploadStrategy {
  /**
   * Frames are selected and uploaded at a fixed interval (`frameSelectionInterval`), regardless of the user's
   * position around the vehicle.
   */
  FIXED_UPLOAD_RATE = 'fixedUploadRate',
  /**
   * Frames are selected and uploaded based on the user's angular position around the vehicle, so that
   * `targetFramesCount` frames are captured, evenly spread over the full 360° walkaround.
   */
  ADAPTIVE_UPLOAD_RATE = 'adaptiveUploadRate',
}

/**
 * Configuration used to configure the Camera and picture output of the SDK.
 */
export type CameraConfig = Partial<CompressionOptions> & {
  /**
   * This option specifies the resolution of the pictures taken by the Camera. This option does not affect the
   * resolution of the Camera preview (it will always be the highest resolution possible). If the specified resolution
   * is not equal to the one used by the device's native camera, the pictures taken will be scaled to fit the
   * requirements. Note that if the aspect ratio of the specified resolution differs from the one of the device's
   * camera, pictures taken will always have the same aspect ratio as the native camera one, and will be scaled in a way
   * to make sure that neither the width, nor the height of the output picture will exceed the dimensions of the
   * specified resolution.
   *
   * Note: If the specified resolution is higher than the best resolution available on the current device, output
   * pictures will only be scaled up to the specified resolution if the `allowImageUpscaling` property is set to `true`.
   *
   * @default CameraResolution.UHD_4K
   */
  resolution?: CameraResolution;
  /**
   * When the native resolution of the device Camera is smaller than the resolution asked in the `resolution` prop,
   * resulting pictures will only be scaled up if this property is set to `true`.
   *
   * @default false
   */
  allowImageUpscaling?: boolean;
};

/**
 * Shared config used by both PhotoCapture and VideoCapture apps.
 */
export type SharedCaptureAppConfig = CameraConfig & {
  /**
   * An optional list of additional tasks to run on every image of the inspection.
   */
  additionalTasks?: TaskName[];
  /**
   * Value indicating if tasks should be started at the end of the inspection :
   * - If not provided or if value is set to `false`, no tasks will be started.
   * - If set to `true`, for photo capture apps : the tasks described by the `tasksBySight` param (or, if not provided,
   * the default tasks of each sight) will be started, but only if all images are compliant.
   * - If set to `true`, for video capture apps : the default tasks of each sight (and also optionally the ones
   *   described by the `additionalTasks` param) will be started.
   * - If an array of tasks is provided, the tasks started will be the ones contained in the array.
   *
   * @default true
   */
  startTasksOnComplete?: boolean | TaskName[];
  /**
   * Use this prop to enforce a specific device orientation for the Camera screen.
   */
  enforceOrientation?: DeviceOrientation;
  /**
   * Boolean indicating if manual login and logout in the app should be enabled or not.
   */
  allowManualLogin: boolean;
  /**
   * Boolean indicating if the application state (such as auth token, inspection ID etc.) should be fetched from the
   * URL search params or not.
   */
  fetchFromSearchParams: boolean;
  /**
   * The API domain used to communicate with the API.
   */
  apiDomain: string;
  /**
   * The API domain used to communicate with the resize microservice.
   */
  thumbnailDomain: string;
  /**
   * Required API permissions to use the app.
   */
  requiredApiPermissions?: MonkApiPermission[];
  /**
   * Optional color palette to extend the default Monk palette.
   */
  palette?: Partial<MonkPalette>;
} & (
    | {
        /**
         * Boolean indicating if automatic inspection creation should be allowed or not.
         */
        allowCreateInspection: false;
      }
    | {
        /**
         * Boolean indicating if automatic inspection creation should be allowed or not.
         */
        allowCreateInspection: true;
        /**
         * Options used when automatically creating an inspection.
         */
        createInspectionOptions: CreateInspectionOptions;
      }
  );

/**
 * The configuration options for inspection capture applications using the PhotoCapture workflow.
 */
export type PhotoCaptureAppConfig = SharedCaptureAppConfig &
  ComplianceOptions & {
    /**
     * The capture workflow of the capture app.
     */
    workflow: CaptureWorkflow.PHOTO;
    /**
     * Record associating each sight with a list of tasks to execute for it. If not provided, the default tasks of the
     * sight will be used.
     */
    tasksBySight?: Record<string, TaskName[]>;
    /**
     * Boolean indicating if the close button should be displayed in the HUD on top of the Camera preview.
     *
     * @default false
     */
    showCloseButton?: boolean;
    /**
     * A number indicating the maximum allowed duration in milliseconds for an upload before raising a "Bad Connection"
     * warning to the user. Set this value to -1 to never show this warning to the user.
     *
     * @default 15000
     */
    maxUploadDurationWarning?: number;
    /**
     * Boolean indicating if the image quality should be downgraded automatically in case of low connection.
     *
     * @default true
     */
    useAdaptiveImageQuality?: boolean;
    /**
     * Boolean indicating if the network availability and quality should be monitored during the capture. When enabled,
     * the user is warned when the connection is lost or too poor, and the pictures that failed to upload because of a
     * bad connection are automatically uploaded again once the connection is back. When disabled, the failed pictures
     * can still be uploaded again manually from the gallery.
     *
     * @default true
     */
    enableNetworkMonitoring?: boolean;
    /**
     * The upload throughput (in kilobits per second) under which the connection is considered too poor for pictures to
     * be uploaded. Only used if `enableNetworkMonitoring` is set to `true`.
     *
     * @default 150
     */
    networkPoorThroughputKbps?: number;
    /**
     * If compliance is enabled, this prop indicate if the user is allowed to skip the retaking process if pictures are
     * not compliant.
     *
     * @default false
     */
    allowSkipRetake?: boolean;
    /**
     * Boolean indicating if a "Rerun" button should be displayed in the gallery top bar when the inspection is
     * completed. Clicking this button re-queues all inspection tasks so they can be processed again.
     *
     * @default false
     */
    allowRerunTasks?: boolean;
    /**
     * Options for Add Damage. If disabled, the `Add Damage` button will be hidden.
     *
     * @default AddDamage.PART_SELECT.
     */
    addDamage?: AddDamage;
    /**
     * Option for displaying the Sight guidelines. If disabled, the guideline text will be hidden.
     *
     * @default SightGuidelinesOption.EPHMERAL.
     */
    enableSightGuidelines?: PhotoCaptureSightGuidelinesOption;
    /**
     * A collection of sight guidelines in different language with a list of sightIds associate to it.
     */
    sightGuidelines?: SightGuideline[];
    /**
     * The default vehicle type used if no vehicle type is defined.
     */
    defaultVehicleType: VehicleType;
    /**
     * Boolean indicating if vehicle type selection should be enabled if the vehicle type is not defined.
     */
    allowVehicleTypeSelection: boolean;
    /**
     * Options for displaying the photo capture tutorial.
     *
     * @default PhotoCaptureTutorialOption.FIRST_TIME_ONLY.
     */
    enableTutorial?: PhotoCaptureTutorialOption;
    /**
     * Boolean indicating if the user can skip the PhotoCapture tutorial.
     *
     * @default true
     */
    allowSkipTutorial?: boolean;
    /**
     * Options for displaying the Sight Tutorial. If disabled, the sight tutorial icon displayed
     * on the top left will be hidden.
     *
     * @default PhotoCaptureSightTutorial.DISABLED
     */
    enableSightTutorial?: PhotoCaptureSightTutorialOption;
    /**
     * A collection of sight tutorial in different language with a list of sightIds associate to it.
     */
    sightTutorial?: SightTutorial[];
    /**
     * Boolean indicating if previous images for a sight should be automatically deleted when a new image is taken.
     *
     * @default true
     */
    autoDeletePreviousSightImages?: boolean;
  } & (
    | {
        /**
         * Boolean indicating if the capture Sights should vary based on the steering wheel position.
         */
        enableSteeringWheelPosition: false;
        /**
         * The capture Sights per vehicle type.
         */
        sights: Partial<Record<VehicleType, string[]>>;
      }
    | {
        /**
         * Boolean indicating if the capture Sights should vary based on the steering wheel position.
         */
        enableSteeringWheelPosition: true;
        /**
         * The default value for the steering wheel position.
         */
        defaultSteeringWheelPosition: SteeringWheelPosition;
        /**
         * The capture Sights per vehicle type.
         */
        sights: Record<SteeringWheelPosition, Partial<Record<VehicleType, string[]>>>;
      }
  );

/**
 * The configuration options for inspection capture applications using the VideoCapture workflow.
 */
export type VideoCaptureAppConfig = SharedCaptureAppConfig &
  (
    | {
        /**
         * The capture workflow of the capture app.
         */
        workflow: CaptureWorkflow.VIDEO;
        /**
         * The minimum duration of a recording in milliseconds.
         *
         * @default 15000
         */
        minRecordingDuration?: number;
        /**
         * The maximum number of retries for failed image uploads.
         *
         * @default 3
         */
        maxRetryCount?: number;
        /**
         * The strategy used to decide when a frame of the video should be selected and uploaded.
         *
         * @default VideoUploadStrategy.ADAPTIVE_UPLOAD_RATE
         */
        videoUploadStrategy?: VideoUploadStrategy;
        /**
         * The interval (in milliseconds) at which frames are selected and uploaded when `videoUploadStrategy` is set
         * to `VideoUploadStrategy.FIXED_UPLOAD_RATE`. Has no effect otherwise.
         *
         * @default 1000
         */
        frameSelectionInterval?: number;
        /**
         * The target number of frames to capture over a full 360° walkaround when `videoUploadStrategy` is set to
         * `VideoUploadStrategy.ADAPTIVE_UPLOAD_RATE`. Has no effect otherwise. This value is clamped between 36 and
         * 72 so that the spacing between two captured frames always stays between 5° and 10°.
         * The recording can be completed once 95% of these frames (rounded up, e.g. 38 / 40) have actually been
         * captured. Angles that are still missing are shown on the walkaround ring, so the user can go back to them.
         *
         * @default 40
         */
        targetFramesCount?: number;
        /**
         * Boolean indicating if a warning should be shown to the user when they are walking too fast
         * around the vehicle.
         *
         * @default true
         */
        enableFastWalkingWarning?: boolean;
        /**
         * Boolean indicating if a warning should be shown to the user when they are shaking their phone too much.
         *
         * @default true
         */
        enablePhoneShakingWarning?: boolean;
        /**
         * The duration (in milliseconds) to wait between fast walking warnings. We recommend setting this value to at
         * least 1000.
         *
         * @default 4000
         */
        fastWalkingWarningCooldown?: number;
        /**
         * The duration (in milliseconds) to wait between phone shaking warnings. We recommend setting this value to at
         * least 1000.
         *
         * @default 4000
         */
        phoneShakingWarningCooldown?: number;
        /**
         * Boolean indicating if a warning should be shown to the user when the frames recently captured are too blurry
         * (because of fast movements, low lighting, or a combination of both). Blurriness is measured from the
         * sharpness of the frames selected for upload, relative to the sharpness of the previous frames of the
         * walkaround.
         *
         * @default true
         */
        enableBlurryFramesWarning?: boolean;
        /**
         * The duration (in milliseconds) to wait between blurry frames warnings. We recommend setting this value to at
         * least 1000.
         *
         * @default 1000
         */
        blurryFramesWarningCooldown?: number;
        /**
         * Boolean indicating if the video tutorial should be enabled or not.
         *
         * @default true
         */
        enableVideoTutorial?: boolean;
        /**
         * Boolean indicating if beauty shot extraction should be enabled or not. When enabled, the best frames of the
         * video.
         *
         * @default true
         */
        enableBeautyShotExtraction?: boolean;
        /**
         * Boolean indicating if the close video button should be displayed in the HUD during the video recording.
         *
         * @default false
         */
        showCloseVideoButton?: boolean;
        /**
         * Boolean indicating if the hybrid video capture mode should be enabled or not. When enabled, users will have
         * the option to take pictures of the vehicle during the video capture process, and these pictures will be added
         * to the inspection as normal images.
         *
         * @default false
         */
        enableHybridVideo?: false;
        /**
         * The default vehicle type used to resolve `missingAngleSights`, if no vehicle type is defined.
         *
         * @default VehicleType.SEDAN
         */
        defaultVehicleType?: VehicleType;
        /**
         * Mapping used to resolve which Sight should be used to take a picture of a vehicle sector that was not
         * covered by the video, if the video compliance check comes back non-compliant. If not provided, or if no
         * Sight is found for a non-covered sector, the user will not be asked to take additional pictures and the
         * inspection tasks will be started directly.
         *
         * @default DEFAULT_MISSING_ANGLE_SIGHTS
         */
        missingAngleSights?: MissingAngleSights;
      }
    | ({
        /**
         * The capture workflow of the capture app.
         */
        workflow: CaptureWorkflow.VIDEO;
        /**
         * The minimum duration of a recording in milliseconds.
         *
         * @default 15000
         */
        minRecordingDuration?: number;
        /**
         * The maximum number of retries for failed image uploads.
         *
         * @default 3
         */
        maxRetryCount?: number;
        /**
         * The strategy used to decide when a frame of the video should be selected and uploaded.
         *
         * @default VideoUploadStrategy.ADAPTIVE_UPLOAD_RATE
         */
        videoUploadStrategy?: VideoUploadStrategy;
        /**
         * The interval (in milliseconds) at which frames are selected and uploaded when `videoUploadStrategy` is set
         * to `VideoUploadStrategy.FIXED_UPLOAD_RATE`. Has no effect otherwise.
         *
         * @default 1000
         */
        frameSelectionInterval?: number;
        /**
         * The target number of frames to capture over a full 360° walkaround when `videoUploadStrategy` is set to
         * `VideoUploadStrategy.ADAPTIVE_UPLOAD_RATE`. Has no effect otherwise. This value is clamped between 36 and
         * 72 so that the spacing between two captured frames always stays between 5° and 10°.
         * The recording can be completed once 95% of these frames (rounded up, e.g. 38 / 40) have actually been
         * captured. Angles that are still missing are shown on the walkaround ring, so the user can go back to them.
         *
         * @default 40
         */
        targetFramesCount?: number;
        /**
         * Boolean indicating if a warning should be shown to the user when they are walking too fast around the
         * vehicle.
         *
         * @default true
         */
        enableFastWalkingWarning?: boolean;
        /**
         * Boolean indicating if a warning should be shown to the user when they are shaking their phone too much.
         *
         * @default true
         */
        enablePhoneShakingWarning?: boolean;
        /**
         * The duration (in milliseconds) to wait between fast walking warnings. We recommend setting this value to at
         * least 1000.
         *
         * @default 4000
         */
        fastWalkingWarningCooldown?: number;
        /**
         * The duration (in milliseconds) to wait between phone shaking warnings. We recommend setting this value to at
         * least 1000.
         *
         * @default 4000
         */
        phoneShakingWarningCooldown?: number;
        /**
         * Boolean indicating if a warning should be shown to the user when the frames recently captured are too blurry
         * (because of fast movements, low lighting, or a combination of both). Blurriness is measured from the
         * sharpness of the frames selected for upload, relative to the sharpness of the previous frames of the
         * walkaround.
         *
         * @default true
         */
        enableBlurryFramesWarning?: boolean;
        /**
         * The duration (in milliseconds) to wait between blurry frames warnings. We recommend setting this value to at
         * least 1000.
         *
         * @default 1000
         */
        blurryFramesWarningCooldown?: number;
        /**
         * Boolean indicating if the video tutorial should be enabled or not.
         *
         * @default true
         */
        enableVideoTutorial?: boolean;
        /**
         * Boolean indicating if the hybrid video capture mode should be enabled or not. When enabled, users will have
         * the option to take pictures of the vehicle during the video capture process, and these pictures will be added
         * to the inspection as normal images.
         *
         * @default false
         */
        enableHybridVideo: true;
        /**
         * Boolean indicating if beauty shot extraction should be enabled or not. When enabled, the best frames of the
         * video.
         *
         * @default true
         */
        enableBeautyShotExtraction?: boolean;
        /**
         * Boolean indicating if the close video button should be displayed in the HUD during the video recording.
         *
         * @default false
         */
        showCloseVideoButton?: boolean;
        /**
         * Enforces PhotoCapture's orientation in Hybrid Video mode.
         *
         * If not provided, defaults to the value of `enforceOrientation` if it is provided, otherwise, will not be
         * enforced at all.
         */
        enforcePhotoCaptureOrientation?: DeviceOrientation;
        /**
         * The default vehicle type used if no vehicle type is defined.
         */
        defaultVehicleType: VehicleType;
        /**
         * Boolean indicating if vehicle type selection should be enabled if the vehicle type is not defined.
         */
        allowVehicleTypeSelection: boolean;
        /**
         * Mapping used to resolve which Sight should be used to take a picture of a vehicle sector that was not
         * covered by the video, if the video compliance check comes back non-compliant. If not provided, or if no
         * Sight is found for a non-covered sector, no additional Sight will be added to the capture list.
         *
         * @default DEFAULT_MISSING_ANGLE_SIGHTS
         */
        missingAngleSights?: MissingAngleSights;
      } & ComplianceOptions &
        Pick<
          PhotoCaptureAppConfig,
          | 'tasksBySight'
          | 'showCloseButton'
          | 'maxUploadDurationWarning'
          | 'useAdaptiveImageQuality'
          | 'enableNetworkMonitoring'
          | 'networkPoorThroughputKbps'
          | 'allowSkipRetake'
          | 'addDamage'
          | 'enableSightGuidelines'
          | 'sightGuidelines'
          | 'enableTutorial'
          | 'allowSkipTutorial'
          | 'enableSightTutorial'
          | 'sightTutorial'
          | 'autoDeletePreviousSightImages'
        > &
        (
          | {
              /**
               * Boolean indicating if the capture Sights should vary based on the steering wheel position.
               */
              enableSteeringWheelPosition: false;
              /**
               * The capture Sights per vehicle type.
               */
              sights: Partial<Record<VehicleType, string[]>>;
            }
          | {
              /**
               * Boolean indicating if the capture Sights should vary based on the steering wheel position.
               */
              enableSteeringWheelPosition: true;
              /**
               * The default value for the steering wheel position.
               */
              defaultSteeringWheelPosition: SteeringWheelPosition;
              /**
               * The capture Sights per vehicle type.
               */
              sights: Record<SteeringWheelPosition, Partial<Record<VehicleType, string[]>>>;
            }
        ))
  );

/**
 * Helper type to omit config-file-specific properties.
 */
type OmitConfigFileProps<T> = Omit<
  T,
  | 'workflow'
  | 'allowManualLogin'
  | 'fetchFromSearchParams'
  | 'apiDomain'
  | 'thumbnailDomain'
  | 'requiredApiPermissions'
  | 'palette'
  | 'allowCreateInspection'
  | 'createInspectionOptions'
>;

/**
 * Base configuration properties for VideoCapture, without config-file-specific properties.
 */
export type BaseVideoCaptureConfig = OmitConfigFileProps<VideoCaptureAppConfig>;

/**
 * VideoCapture configuration.
 */
export type VideoCaptureConfig = OmitConfigFileProps<
  Extract<VideoCaptureAppConfig, { enableHybridVideo?: false }>
>;

/**
 * VideoCapture configuration when hybrid video mode is enabled.
 */
export type VideoCaptureHybridConfig = OmitConfigFileProps<
  Extract<VideoCaptureAppConfig, { enableHybridVideo: true }>
>;

/**
 * Live configuration used to configure Monk apps on the go.
 */
export type LiveConfig = (PhotoCaptureAppConfig | VideoCaptureAppConfig) & {
  /**
   * The ID of the live config, used to fetch it from the API.
   */
  id: string;
  /**
   * The description of the configuration.
   */
  description: string;
  /**
   * Optional API domain override.
   */
  apiDomain?: string;
  /**
   * Optional Thumbnail domain override.
   */
  thumbnailDomain?: string;
  /**
   * Default mileage unit used when OCR cannot detect a unit from an odometer reading.
   *
   * @default MileageUnit.KM
   */
  odometerUnit?: MileageUnit;
  /**
   * Boolean indicating if the user is allowed to manually correct a VIN / odometer reading when
   * OCR fails to confirm one, instead of only being able to retry the scan.
   *
   * @default false
   */
  allowOcrManualInput?: boolean;
};
