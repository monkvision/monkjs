import { MileageUnit, TranslationObject, WarningLights } from '@monkvision/types';
import type { ApiAdditionalData, ApiCenterOnElement, ApiLabelPrediction } from './common';
import type { ApiRenderedOutputs } from './renderedOutput';
import type { ApiImageComplianceResults } from './compliance';
import type { ApiViews } from './view';
import {
  ApiBusinessTaskName,
  ApiHinlTaskPost,
  ApiImageCompliancesTaskPost,
  ApiImagesOCRTaskPost,
  ApiImagesOdometerTaskPost,
  ApiImagesWarningLightsTaskPost,
  ApiImagesWheelAnalysisTaskPost,
} from './task';

export type ApiImageType = 'unknown' | 'beauty_shot' | 'close_up';

export type ApiImageSubType = 'close_up_part' | 'close_up_damage';

export interface ApiRelatedImage {
  base_image_id: string;
  base_image_type: ApiImageType;
  order?: number;
  path: string;
}

export type ApiRelatedImages = ApiRelatedImage[];

export interface ApiViewpointComponent {
  centers_on: ApiCenterOnElement[];
  distance?: string;
  is_exterior?: boolean;
}

export interface ApiImageAdditionalData extends ApiAdditionalData {
  created_at?: string;
  sight_id?: string;
  label?: TranslationObject;
}

export interface ApiImageOdometer {
  unit?: MileageUnit;
  value?: number;
  confidence_score?: number;
  error?: string;
  rotation?: string;
  visualization_url?: string;
}

export interface ApiImageWarningLights {
  activated_warning_lights: WarningLights[];
  light_to_score: Record<WarningLights, number>;
}

export interface ApiImage {
  additional_data?: ApiImageAdditionalData;
  binary_size: number;
  compliances?: ApiImageComplianceResults;
  detailed_viewpoint?: ApiViewpointComponent;
  has_vehicle?: boolean;
  id: string;
  image_height: number;
  image_subtype?: ApiImageSubType;
  image_type: ApiImageType;
  image_sibling_key?: string;
  image_width: number;
  mimetype: string;
  name?: string;
  path: string;
  viewpoint?: ApiLabelPrediction;
  odometer?: ApiImageOdometer;
  warning_lights?: ApiImageWarningLights;
}

export interface ApiImageWithViews extends ApiImage {
  rendered_outputs?: ApiRenderedOutputs;
  views?: ApiViews;
}

export type ApiImages = ApiImageWithViews[];

export interface ApiAcquisitionUrl {
  strategy: 'download_from_url';
  url: string;
}

export interface ApiAcquisitionForm {
  strategy: 'upload_multipart_form_keys';
  file_key: string;
}

export type ApiAcquisition = ApiAcquisitionUrl | ApiAcquisitionForm;

export type ApiComplianceParameters = Record<string, never>;

export interface ApiCoverage360Parameters {
  sight_id: string;
}

export interface ApiCompliance {
  image_quality_assessment?: ApiComplianceParameters;
  coverage_360?: ApiCoverage360Parameters;
  zoom_level?: ApiComplianceParameters;
}

export type ApiImagePostTask =
  | Extract<
      ApiBusinessTaskName,
      'damage_detection' | 'wheel_analysis' | 'dashboard_ocr' | 'compliances' | 'compliances_video'
    >
  | ApiImageCompliancesTaskPost
  | ApiHinlTaskPost
  | ApiImagesOCRTaskPost
  | ApiImagesOdometerTaskPost
  | ApiImagesWarningLightsTaskPost
  | ApiImagesWheelAnalysisTaskPost;

export interface ApiImagePost {
  acquisition: ApiAcquisition;
  tasks?: ApiImagePostTask[];
  name?: string;
  image_type?: ApiImageType;
  image_subtype?: ApiImageSubType;
  image_sibling_key?: string;
  compliances?: ApiCompliance;
  detailed_viewpoint?: ApiViewpointComponent;
  additional_data?: ApiImageAdditionalData;
}

export interface ApiImageDeleteFailure {
  image_id: string;
  reason: string;
}

export interface ApiImagesBulkDeleteResponse {
  message: string;
  deleted_image_ids: string[];
  failed?: ApiImageDeleteFailure[];
}
