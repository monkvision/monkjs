import { AdditionalData } from './common';
import { MonkEntity, MonkEntityType } from './entity';
import { WheelAnalysis } from './wheelAnalysis';

/**
 * The compliance status of an inspection, as computed by the compliance task when the inspection is created with the
 * `'video'` capture mode.
 */
export enum InspectionComplianceStatus {
  /**
   * The inspection is compliant.
   */
  COMPLIANT = 'compliant',
  /**
   * The inspection is not compliant.
   */
  NON_COMPLIANT = 'non_compliant',
  /**
   * The compliance status of the inspection could not be determined yet.
   */
  UNKNOWN = 'unknown',
}

/**
 * The 6 directional sectors (60° each) used to split the 360° coverage of a vehicle, counterclockwise from the front
 * (0° = front, 90° = left).
 */
export enum CoverageSector {
  FRONT = 'front',
  FRONT_LEFT = 'frontLeft',
  REAR_LEFT = 'rearLeft',
  REAR = 'rear',
  REAR_RIGHT = 'rearRight',
  FRONT_RIGHT = 'frontRight',
}

/**
 * A 360° sector around the vehicle, used to describe which angles have been covered by the pictures/video frames
 * taken during a video-mode inspection.
 */
export interface InspectionComplianceCoverageSector {
  /**
   * The start angle of the sector, in degrees.
   */
  start: number;
  /**
   * The end angle of the sector, in degrees.
   */
  end: number;
  /**
   * Boolean indicating if this sector has been covered by the pictures/video frames of the inspection.
   */
  isCovered: boolean;
}

/**
 * Details about the compliance issues found on a video-mode inspection.
 */
export interface InspectionComplianceIssues {
  /**
   * Details about the completeness of the 360° coverage of the vehicle.
   */
  completeness?: {
    /**
     * The list of 360° sectors around the vehicle, indicating which ones have been covered.
     */
    coverageByAngle: InspectionComplianceCoverageSector[];
  };
}

/**
 * The result of the compliance task for a video-mode inspection.
 */
export interface InspectionCompliances {
  /**
   * The overall compliance status of the inspection.
   */
  status: InspectionComplianceStatus;
  /**
   * The compliance issues found on the inspection, if any.
   */
  issues?: InspectionComplianceIssues;
}

/**
 * A Monk inspection is an entity representing the status of a vehicle analysis. Users of the Monk SDK can take and send
 * pictures of a vehicle to Monk's API in order to analyse these pictures and run various tasks such as damage detection
 * etc.
 */
export interface Inspection extends MonkEntity {
  /**
   * The type of the entity.
   */
  entityType: MonkEntityType.INSPECTION;
  /**
   * The IDs of the tasks executed in this inspection.
   */
  tasks: string[];
  /**
   * The IDs of the images taken and uploaded by the user in this inspection.
   */
  images: string[];
  /**
   * The IDs of the damages detected in this inspection.
   */
  damages: string[];
  /**
   * The IDs of the vehicle parts detected in this inspection.
   */
  parts: string[];
  /**
   * The ID of the vehicle of the inspection.
   */
  vehicle?: string;
  /**
   * The IDs of the results of the wheel analysis performed on the inspeciton images if the task was performed.
   */
  wheelAnalysis?: WheelAnalysis[];
  /**
   * The IDs of the severity results (= damparts) in the inspection if they were generated.
   */
  severityResults?: string[];
  /**
   * The details about the cost of the vehicle reparations using the PricingV2 API if it was requested.
   */
  pricings?: string[];
  /**
   * The URL of the PDF report generated for this inspection.
   */
  pdfUrl?: string;
  /**
   * The type of inspection to create.
   */
  type?: string;
  /**
   * Additional data added during the creation of the inspection.
   */
  additionalData?: AdditionalData;
  /**
   * The result of the compliance task when this inspection was created with the `'video'` capture mode. This field
   * is undefined for photo-mode inspections (compliance results are available per-image instead).
   */
  compliances?: InspectionCompliances;
}
