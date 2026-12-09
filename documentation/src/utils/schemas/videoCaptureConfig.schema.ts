import { z } from 'zod';
import {
  AddDamage,
  CaptureWorkflow,
  CoverageSector,
  DeviceOrientation,
  PhotoCaptureSightGuidelinesOption,
  PhotoCaptureSightTutorialOption,
  PhotoCaptureTutorialOption,
  VehicleType,
  VideoUploadStrategy,
} from '@monkvision/types';
import { SharedCaptureAppConfigSchema } from '@site/src/utils/schemas/sharedConfig.schema';
import { ComplianceOptionsSchema } from '@site/src/utils/schemas/compliance.schema';
import { SteeringWheelDiscriminatedUnionSchema } from '@site/src/utils/schemas/steeringWheel.schema';
import {
  getAllMissingAngleSightIds,
  getInvalidSightIdsMessage,
  validateSightIds,
} from '@site/src/utils/schemas/sights.validator';
import {
  SightGuidelineSchema,
  SightTutorialSchema,
} from '@site/src/utils/schemas/photoCaptureConfig.schema';

const SharedVideoCaptureAppConfigSchema = z.object({
  workflow: z.literal(CaptureWorkflow.VIDEO),
  minRecordingDuration: z.number().optional(),
  maxRetryCount: z.number().optional(),
  videoUploadStrategy: z.enum(VideoUploadStrategy).optional(),
  frameSelectionInterval: z.number().optional(),
  targetFramesCount: z.number().optional(),
  enableFastWalkingWarning: z.boolean().optional(),
  enablePhoneShakingWarning: z.boolean().optional(),
  fastWalkingWarningCooldown: z.number().gte(1000).optional(),
  phoneShakingWarningCooldown: z.number().gte(1000).optional(),
  enableBlurryFramesWarning: z.boolean().optional(),
  blurryFramesWarningCooldown: z.number().gte(1000).optional(),
  enableVideoTutorial: z.boolean().optional(),
  enableBeautyShotExtraction: z.boolean().optional(),
  showCloseVideoButton: z.boolean().optional(),
});

// Resolves the Sight(s) to use for a vehicle sector not covered by the video, per vehicle type.
export const MissingAngleSightsSchema = z
  .partialRecord(
    z.enum(VehicleType),
    z.partialRecord(z.enum(CoverageSector), z.array(z.string()).or(z.string())),
  )
  .optional()
  .refine((value) => validateSightIds(getAllMissingAngleSightIds(value)), {
    error: (issue) =>
      getInvalidSightIdsMessage(
        getAllMissingAngleSightIds(
          issue.input as Partial<Record<VehicleType, Partial<Record<CoverageSector, string[]>>>>,
        ),
      ),
  });

const NonHybridVideoCaptureAppConfigSchema = SharedVideoCaptureAppConfigSchema.extend({
  enableHybridVideo: z.literal(false).optional(),
  defaultVehicleType: z.enum(VehicleType).optional(),
  missingAngleSights: MissingAngleSightsSchema,
});

const HybridVideoCaptureAppConfigSchema = SharedVideoCaptureAppConfigSchema.extend({
  enableHybridVideo: z.literal(true),
  enforcePhotoCaptureOrientation: z.enum(DeviceOrientation).optional(),
  defaultVehicleType: z.enum(VehicleType),
  allowVehicleTypeSelection: z.boolean(),
  missingAngleSights: MissingAngleSightsSchema,
  tasksBySight: z.record(z.string(), z.array(z.string())).optional(),
  showCloseButton: z.boolean().optional(),
  maxUploadDurationWarning: z.number().optional(),
  useAdaptiveImageQuality: z.boolean().optional(),
  enableNetworkMonitoring: z.boolean().optional(),
  networkPoorThroughputKbps: z.number().optional(),
  allowSkipRetake: z.boolean().optional(),
  addDamage: z.enum(AddDamage).optional(),
  enableSightGuidelines: z.enum(PhotoCaptureSightGuidelinesOption).optional(),
  sightGuidelines: z.array(SightGuidelineSchema).optional(),
  enableTutorial: z.enum(PhotoCaptureTutorialOption).optional(),
  allowSkipTutorial: z.boolean().optional(),
  enableSightTutorial: z.enum(PhotoCaptureSightTutorialOption).optional(),
  sightTutorial: z.array(SightTutorialSchema).optional(),
  autoDeletePreviousSightImages: z.boolean().optional(),
})
  .and(ComplianceOptionsSchema)
  .and(SteeringWheelDiscriminatedUnionSchema);

// A plain union (not a discriminated one) is used here because `HybridVideoCaptureAppConfigSchema` is an
// intersection, which Zod's discriminatedUnion does not support as a member.
export const VideoCaptureAppConfigSchema = z
  .union([NonHybridVideoCaptureAppConfigSchema, HybridVideoCaptureAppConfigSchema])
  .and(SharedCaptureAppConfigSchema);
