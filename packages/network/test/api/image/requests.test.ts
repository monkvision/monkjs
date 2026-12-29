jest.mock('@monkvision/common', () => ({
  ...jest.requireActual('@monkvision/common'),
  getFileExtensions: jest.fn(() => ['aaa', 'bbb']),
}));
jest.mock('../../../src/api/config', () => ({
  getDefaultOptions: jest.fn(() => ({ prefixUrl: 'getDefaultOptionsTest' })),
}));
jest.mock('../../../src/api/image/mappers', () => ({
  mapApiImage: jest.fn(() => ({ test: 'hello' })),
}));

jest.mock('ky', () => ({
  get: jest.fn(() => Promise.resolve({ json: jest.fn(() => Promise.resolve({ id: 'test-id' })) })),
  post: jest.fn(() => Promise.resolve({ json: jest.fn(() => Promise.resolve({ id: 'test-id' })) })),
  delete: jest.fn(() =>
    Promise.resolve({ json: jest.fn(() => Promise.resolve({ id: 'delete-test-fake-id' })) }),
  ),
  patch: jest.fn(() =>
    Promise.resolve({ json: jest.fn(() => Promise.resolve({ id: 'patch-test-fake-id' })) }),
  ),
}));

import { labels, sights } from '@monkvision/sights';
import ky from 'ky';
import {
  ComplianceIssue,
  ImageStatus,
  ImageSubtype,
  ImageType,
  ProgressStatus,
  TaskName,
  VehiclePart,
} from '@monkvision/types';
import { getFileExtensions, MonkActionType, vehiclePartLabels } from '@monkvision/common';
import { getDefaultOptions } from '../../../src/api/config';
import {
  Add2ShotCloseUpImageOptions,
  AddBeautyShotImageOptions,
  addImage,
  deleteImage,
  deleteImagesBulk,
  AddPartSelectCloseUpImageOptions,
  AddVideoFrameOptions,
  AddVideoManualPhotoOptions,
  ImageUploadType,
  DeleteImageOptions,
  DeleteImagesBulkOptions,
  updateImageAdditionalData,
  UpdateImageAdditionalDataOptions,
} from '../../../src/api/image';
import { mapApiImage } from '../../../src/api/image/mappers';

const apiConfig = {
  apiDomain: 'apiDomain',
  authToken: 'authToken',
  thumbnailDomain: 'thumbnailDomain',
};

function createBeautyShotImageOptions(): AddBeautyShotImageOptions {
  return {
    uploadType: ImageUploadType.BEAUTY_SHOT,
    picture: {
      blob: { size: 424 } as Blob,
      uri: 'test-uri',
      height: 720,
      width: 1280,
      mimetype: 'image/jpeg',
    },
    inspectionId: 'test-inspection-id',
    sightId: 'test-sight-1',
    tasks: [
      TaskName.DAMAGE_DETECTION,
      TaskName.WHEEL_ANALYSIS,
      TaskName.HUMAN_IN_THE_LOOP,
      TaskName.IMAGES_OCR,
      TaskName.ODOMETER,
      TaskName.WARNING_LIGHTS,
    ],
    compliance: {
      enableCompliance: true,
      complianceIssues: [ComplianceIssue.INTERIOR_NOT_SUPPORTED],
    },
    useThumbnailCaching: true,
  };
}

function create2ShotCloseUpImageOptions(): Add2ShotCloseUpImageOptions {
  return {
    uploadType: ImageUploadType.CLOSE_UP_2_SHOT,
    picture: {
      blob: { size: 424 } as Blob,
      uri: 'test-uri',
      height: 720,
      width: 1280,
      mimetype: 'image/jpeg',
    },
    inspectionId: 'test-inspection-id',
    siblingKey: 'test-sibling-key',
    firstShot: true,
    compliance: {
      enableCompliance: true,
      complianceIssues: [ComplianceIssue.INTERIOR_NOT_SUPPORTED],
    },
    useThumbnailCaching: true,
  };
}

function createPartSelectCloseUpImageOptions(): AddPartSelectCloseUpImageOptions {
  return {
    uploadType: ImageUploadType.PART_SELECT_SHOT,
    picture: {
      blob: { size: 424 } as Blob,
      uri: 'test-uri',
      height: 720,
      width: 1280,
      mimetype: 'image/jpeg',
    },
    inspectionId: 'test-inspection-id',
    vehicleParts: [VehiclePart.HEAD_LIGHT_RIGHT],
    compliance: {
      enableCompliance: true,
      complianceIssues: [ComplianceIssue.INTERIOR_NOT_SUPPORTED],
    },
    useThumbnailCaching: true,
  };
}

function createVideoFrameOptions(): AddVideoFrameOptions {
  return {
    uploadType: ImageUploadType.VIDEO_FRAME,
    picture: {
      blob: { size: 424 } as Blob,
      uri: 'test-uri',
      height: 720,
      width: 1280,
      mimetype: 'image/jpeg',
    },
    inspectionId: 'test-inspection-id',
    frameIndex: 12,
    timestamp: 2312,
    alpha: 180,
  };
}

function createVideoManualPhotoOptions(): AddVideoManualPhotoOptions {
  return {
    uploadType: ImageUploadType.VIDEO_MANUAL_PHOTO,
    picture: {
      blob: { size: 424 } as Blob,
      uri: 'test-uri',
      height: 720,
      width: 1280,
      mimetype: 'image/jpeg',
    },
    inspectionId: 'test-inspection-id',
  };
}

function createDeleteImageOptions(): DeleteImageOptions {
  return {
    id: 'test-inspection-id',
    imageId: 'test-image-id',
  };
}

function createUpdateImageAdditionalDataOptions(): UpdateImageAdditionalDataOptions {
  return {
    id: 'test-inspection-id',
    imageId: 'test-image-id',
    additionalData: { key1: 'value1', key2: 42 },
  };
}

describe('Image requests', () => {
  let fileMock: File;
  let fileConstructorSpy: jest.SpyInstance;

  beforeEach(() => {
    fileMock = { test: 'hello' } as unknown as File;
    fileConstructorSpy = jest.spyOn(global, 'File').mockImplementationOnce(() => fileMock);
  });
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('addImage request', () => {
    it('should make a request to the proper URL', async () => {
      const options = createBeautyShotImageOptions();
      const dispatch = jest.fn();
      const result = await addImage(options, apiConfig, dispatch);
      const response = await (ky.post as jest.Mock).mock.results[0].value;
      const body = await response.json();

      expect(mapApiImage).toHaveBeenCalledWith(
        body,
        options.inspectionId,
        apiConfig.thumbnailDomain,
        options.compliance,
      );
      const image = (mapApiImage as jest.Mock).mock.results[0].value;
      expect(getDefaultOptions).toHaveBeenCalledWith(apiConfig);
      expect(ky.post).toHaveBeenCalledWith(
        `inspections/${options.inspectionId}/images`,
        expect.objectContaining(getDefaultOptions(apiConfig)),
      );
      expect(result).toEqual({ image, response, body });
    });

    it('should properly update the state', async () => {
      const options = createBeautyShotImageOptions();
      const dispatch = jest.fn();
      const result = await addImage(options, apiConfig, dispatch);
      const response = await (ky.post as jest.Mock).mock.results[0].value;
      const body = await response.json();

      expect(mapApiImage).toHaveBeenCalledWith(
        body,
        options.inspectionId,
        apiConfig.thumbnailDomain,
        options.compliance,
      );
      expect(dispatch).toHaveBeenCalledWith({
        type: MonkActionType.CREATED_ONE_IMAGE,
        payload: {
          inspectionId: options.inspectionId,
          image: expect.objectContaining({
            id: expect.any(String),
            status: ImageStatus.UPLOADING,
          }),
        },
      });
      const localId = (dispatch as jest.Mock).mock.calls[0][0].payload.image.id;
      const image = (mapApiImage as jest.Mock).mock.results[0].value;
      expect(dispatch).toHaveBeenCalledWith({
        type: MonkActionType.CREATED_ONE_IMAGE,
        payload: {
          inspectionId: options.inspectionId,
          image,
          localId,
        },
      });
      expect(result).toEqual({ image, response, body });
    });

    it('should properly update the state in case of upload error', async () => {
      const err = new Error('Hello');
      jest.spyOn(ky, 'post').mockImplementationOnce(() => {
        throw err;
      });
      const options = createBeautyShotImageOptions();
      const dispatch = jest.fn();
      await expect(addImage(options, apiConfig, dispatch)).rejects.toThrow(err);

      expect(dispatch).toHaveBeenCalledWith({
        type: MonkActionType.CREATED_ONE_IMAGE,
        payload: {
          inspectionId: options.inspectionId,
          image: expect.objectContaining({
            id: expect.any(String),
            status: ImageStatus.UPLOADING,
          }),
        },
      });
      const localId = (dispatch as jest.Mock).mock.calls[0][0].payload.image.id;
      expect(dispatch).toHaveBeenCalledWith({
        type: MonkActionType.CREATED_ONE_IMAGE,
        payload: {
          inspectionId: options.inspectionId,
          image: expect.objectContaining({
            id: localId,
            status: ImageStatus.UPLOAD_ERROR,
          }),
        },
      });
    });

    it('should properly update the state in case of upload fail', async () => {
      const err = new Error('Failed to fetch');
      jest.spyOn(ky, 'post').mockImplementationOnce(() => {
        throw err;
      });
      const options = createBeautyShotImageOptions();
      const dispatch = jest.fn();
      await expect(addImage(options, apiConfig, dispatch)).rejects.toThrow(err);

      const localId = (dispatch as jest.Mock).mock.calls[0][0].payload.image.id;
      expect(dispatch).toHaveBeenCalledWith({
        type: MonkActionType.CREATED_ONE_IMAGE,
        payload: {
          inspectionId: options.inspectionId,
          image: expect.objectContaining({
            id: localId,
            status: ImageStatus.UPLOAD_FAILED,
          }),
        },
      });
    });

    it('should mark Safari network errors as upload fail', async () => {
      const err = new TypeError('Load failed');
      jest.spyOn(ky, 'post').mockImplementationOnce(() => {
        throw err;
      });
      const options = createBeautyShotImageOptions();
      const dispatch = jest.fn();
      await expect(addImage(options, apiConfig, dispatch)).rejects.toThrow(err);

      expect(dispatch).toHaveBeenLastCalledWith({
        type: MonkActionType.CREATED_ONE_IMAGE,
        payload: {
          inspectionId: options.inspectionId,
          image: expect.objectContaining({ status: ImageStatus.UPLOAD_FAILED }),
        },
      });
    });

    it('should use the given local image ID if provided', async () => {
      const options = { ...createBeautyShotImageOptions(), localImageId: 'failed-local-id' };
      const dispatch = jest.fn();
      await addImage(options, apiConfig, dispatch);

      expect(dispatch).toHaveBeenNthCalledWith(1, {
        type: MonkActionType.CREATED_ONE_IMAGE,
        payload: {
          inspectionId: options.inspectionId,
          image: expect.objectContaining({ id: 'failed-local-id' }),
        },
      });
      expect(dispatch).toHaveBeenNthCalledWith(2, {
        type: MonkActionType.CREATED_ONE_IMAGE,
        payload: expect.objectContaining({ localId: 'failed-local-id' }),
      });
    });

    it('should properly update the state in case of upload timeout', async () => {
      const err = new Error('Ftest');
      err.name = 'TimeoutError';
      jest.spyOn(ky, 'post').mockImplementationOnce(() => {
        throw err;
      });
      const options = createBeautyShotImageOptions();
      const dispatch = jest.fn();
      await expect(addImage(options, apiConfig, dispatch)).rejects.toThrow(err);

      const localId = (dispatch as jest.Mock).mock.calls[0][0].payload.image.id;
      expect(dispatch).toHaveBeenCalledWith({
        type: MonkActionType.CREATED_ONE_IMAGE,
        payload: {
          inspectionId: options.inspectionId,
          image: expect.objectContaining({
            id: localId,
            status: ImageStatus.UPLOAD_FAILED,
          }),
        },
      });
    });

    it('should share the same additional data between the local image and the POST body', async () => {
      let tick = 0;
      const toISOStringSpy = jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => {
        tick += 1;
        return `2024-01-01T00:00:00.${String(tick).padStart(3, '0')}Z`;
      });
      try {
        const dispatch = jest.fn();
        await addImage(createBeautyShotImageOptions(), apiConfig, dispatch);

        const localImage = dispatch.mock.calls[0][0].payload.image;
        const formData = (ky.post as jest.Mock).mock.calls[0][1].body as FormData;
        const { additional_data: postedData } = JSON.parse(formData.get('json') as string);
        expect(postedData.created_at).toBeDefined();
        expect(localImage.additionalData.created_at).toBe(postedData.created_at);
      } finally {
        toISOStringSpy.mockRestore();
      }
    });

    it('should properly create the formdata for a beautyshot', async () => {
      const options = createBeautyShotImageOptions();
      await addImage(options, apiConfig);

      expect(ky.post).toHaveBeenCalled();
      const formData = (ky.post as jest.Mock).mock.calls[0][1].body as FormData;
      expect(typeof formData?.get('json')).toBe('string');
      expect(JSON.parse(formData.get('json') as string)).toEqual({
        acquisition: {
          strategy: 'upload_multipart_form_keys',
          file_key: 'image',
        },
        image_type: ImageType.BEAUTY_SHOT,
        tasks: [
          ...options.tasks.filter(
            (task) =>
              ![
                TaskName.HUMAN_IN_THE_LOOP,
                TaskName.IMAGES_OCR,
                TaskName.ODOMETER,
                TaskName.WARNING_LIGHTS,
                TaskName.WHEEL_ANALYSIS,
              ].includes(task),
          ),
          {
            name: TaskName.COMPLIANCES,
            image_details: { sight_id: options.sightId },
          },
          {
            name: TaskName.HUMAN_IN_THE_LOOP,
            image_details: { sight_label: sights[options.sightId].label },
          },
          {
            name: TaskName.IMAGES_OCR,
            image_details: { image_type: 'VIN' },
          },
          {
            name: TaskName.ODOMETER,
            wait_for_result: true,
          },
          {
            name: TaskName.WARNING_LIGHTS,
            wait_for_result: true,
          },
          TaskName.WHEEL_ANALYSIS,
        ],
        additional_data: {
          sight_id: options.sightId,
          created_at: expect.any(String),
          ...(sights[options.sightId] ? { label: labels[sights[options.sightId].label] } : {}),
        },
      });
      expect(getFileExtensions).toHaveBeenCalledWith(options.picture.mimetype);
      const filetype = (getFileExtensions as jest.Mock).mock.results[0].value[0];
      expect(fileConstructorSpy).toHaveBeenCalledWith(
        [options.picture.blob],
        expect.stringMatching(
          new RegExp(`${options.sightId}-${options.inspectionId}-\\d{13}.${filetype}`),
        ),
        { type: filetype },
      );
    });

    it('should properly create the formdata for a 2Shot closeup', async () => {
      const options = create2ShotCloseUpImageOptions();
      await addImage(options, apiConfig);

      expect(ky.post).toHaveBeenCalled();
      const formData = (ky.post as jest.Mock).mock.calls[0][1].body as FormData;
      expect(typeof formData?.get('json')).toBe('string');
      expect(JSON.parse(formData.get('json') as string)).toEqual({
        acquisition: {
          strategy: 'upload_multipart_form_keys',
          file_key: 'image',
        },
        image_type: ImageType.CLOSE_UP,
        image_subtype: options.firstShot
          ? ImageSubtype.CLOSE_UP_PART
          : ImageSubtype.CLOSE_UP_DAMAGE,
        image_sibling_key: options.siblingKey,
        tasks: [TaskName.DAMAGE_DETECTION, { name: TaskName.COMPLIANCES }],
        additional_data: {
          label: {
            'en': options.firstShot ? 'Close Up (part)' : 'Close Up (damage)',
            'en-GB': options.firstShot ? 'Close Up (part)' : 'Close Up (damage)',
            'en-hag': options.firstShot ? 'Close Up (part)' : 'Close Up (damage)',
            'en-IE': options.firstShot ? 'Close Up (part)' : 'Close Up (damage)',
            'fi': options.firstShot ? 'Lähikuva (osa)' : 'Lähikuva (vahinko)',
            'cs': options.firstShot ? 'Detail (část)' : 'Detail (poškození)',
            'no': options.firstShot ? 'Nærbilde' : 'Detaljert bilde (skade)',
            'ro': options.firstShot ? 'Prim-plan (piesă)' : 'Prim-plan (deteriorare)',
            'pl': options.firstShot ? 'Zbliżenie (część)' : 'Zbliżenie (uszkodzenie)',
            'da': options.firstShot ? 'Nærbillede (del)' : 'Nærbillede (skade)',
            'sv': options.firstShot ? 'Närbild (del)' : 'Närbild (skada)',
            'es': options.firstShot ? 'Primer plano (parte)' : 'Primer plano (daño)',
            'pt': options.firstShot ? 'Plano Aproximado (parte)' : 'Plano Aproximado (dano)',
            'fr': options.firstShot ? 'Photo Zoomée (partie)' : 'Photo Zoomée (dégât)',
            'de': options.firstShot ? 'Gezoomtes Foto (Teil)' : 'Close Up (Schaden)',
            'de-CH': options.firstShot ? 'Gezoomtes Foto (Teil)' : 'Close Up (Schaden)',
            'nl': options.firstShot ? 'Nabij (onderdeel)' : 'Nabij (schade)',
            'it': options.firstShot ? 'Close Up (parte)' : 'Close Up (danno)',
          },
          created_at: expect.any(String),
        },
      });
      expect(getFileExtensions).toHaveBeenCalledWith(options.picture.mimetype);
      const filetype = (getFileExtensions as jest.Mock).mock.results[0].value[0];
      const prefix = options.firstShot ? 'closeup-part' : 'closeup-damage';
      expect(fileConstructorSpy).toHaveBeenCalledWith(
        [options.picture.blob],
        expect.stringMatching(new RegExp(`${prefix}-${options.inspectionId}-\\d{13}.${filetype}`)),
        { type: filetype },
      );
    });

    it('should properly create the formdata for a part select closeup', async () => {
      const options = createPartSelectCloseUpImageOptions();
      await addImage(options, apiConfig);

      expect(ky.post).toHaveBeenCalled();
      const formData = (ky.post as jest.Mock).mock.calls[0][1].body as FormData;
      expect(typeof formData?.get('json')).toBe('string');

      const partsTranslation = options.vehicleParts.map((part) => vehiclePartLabels[part]);
      expect(JSON.parse(formData.get('json') as string)).toEqual({
        acquisition: {
          strategy: 'upload_multipart_form_keys',
          file_key: 'image',
        },
        image_type: ImageType.CLOSE_UP,
        tasks: [TaskName.DAMAGE_DETECTION, { name: TaskName.COMPLIANCES }],
        additional_data: {
          label: {
            'en': `Close Up on ${partsTranslation.map((part) => part.en).join(', ')}`,
            'en-GB': `Close Up on ${partsTranslation.map((part) => part.en).join(', ')}`,
            'en-hag': `Close Up on ${partsTranslation.map((part) => part.en).join(', ')}`,
            'en-IE': `Close Up on ${partsTranslation.map((part) => part.en).join(', ')}`,
            'fi': `Lähikuva: ${partsTranslation.map((part) => part.fi).join(', ')}`,
            'cs': `Detail${partsTranslation.map((part) => part.cs).join(', ')}`,
            'no': `Zoom inn på${partsTranslation.map((part) => part.no).join(', ')}`,
            'ro': `Prim-plan pe ${partsTranslation.map((part) => part.ro).join(', ')}`,
            'pl': `Zbliżenie na ${partsTranslation.map((part) => part.pl).join(', ')}`,
            'da': `Nærbillede af ${partsTranslation.map((part) => part.da).join(', ')}`,
            'sv': `Närbild på ${partsTranslation.map((part) => part.sv).join(', ')}`,
            'es': `Primer plano de ${partsTranslation.map((part) => part.es).join(', ')}`,
            'pt': `Plano Aproximado de ${partsTranslation.map((part) => part.pt).join(', ')}`,
            'fr': `Photo Zoomée sur ${partsTranslation.map((part) => part.en).join(', ')}`,
            'de': `Gezoomtes an ${partsTranslation.map((part) => part.en).join(', ')}`,
            'de-CH': `Gezoomtes an ${partsTranslation.map((part) => part['de-CH']).join(', ')}`,
            'nl': `Nabij aan ${partsTranslation.map((part) => part.en).join(', ')}`,
            'it': `Close Up su ${partsTranslation.map((part) => part.en).join(', ')}`,
          },
          created_at: expect.any(String),
        },
        detailed_viewpoint: {
          centers_on: options.vehicleParts,
        },
      });
      expect(getFileExtensions).toHaveBeenCalledWith(options.picture.mimetype);
      const filetype = (getFileExtensions as jest.Mock).mock.results[0].value[0];
      const prefix = 'part-select';
      expect(fileConstructorSpy).toHaveBeenCalledWith(
        [options.picture.blob],
        expect.stringMatching(new RegExp(`${prefix}-${options.inspectionId}-\\d{13}.${filetype}`)),
        { type: filetype },
      );
    });

    it('should properly create the formdata for a video frame', async () => {
      const options = createVideoFrameOptions();
      await addImage(options, apiConfig);

      expect(ky.post).toHaveBeenCalled();
      const formData = (ky.post as jest.Mock).mock.calls[0][1].body as FormData;
      expect(typeof formData?.get('json')).toBe('string');
      expect(JSON.parse(formData.get('json') as string)).toEqual({
        acquisition: {
          strategy: 'upload_multipart_form_keys',
          file_key: 'image',
        },
        tasks: [TaskName.COMPLIANCES_VIDEO, TaskName.DAMAGE_DETECTION],
        additional_data: {
          label: {
            'en': `Video Frame ${options.frameIndex}`,
            'en-GB': `Video Frame ${options.frameIndex}`,
            'en-hag': `Video Frame ${options.frameIndex}`,
            'en-IE': `Video Frame ${options.frameIndex}`,
            'fi': `Videokuva ${options.frameIndex}`,
            'cs': `Obraz z videa${options.frameIndex}`,
            'no': `Videobilde${options.frameIndex}`,
            'ro': `Cadru video ${options.frameIndex}`,
            'pl': `Klatka wideo ${options.frameIndex}`,
            'da': `Videoramme ${options.frameIndex}`,
            'sv': `Videoram ${options.frameIndex}`,
            'es': `Fotograma de video ${options.frameIndex}`,
            'pt': `Fotograma de vídeo ${options.frameIndex}`,
            'fr': `Trame Vidéo ${options.frameIndex}`,
            'de': `Videobild ${options.frameIndex}`,
            'de-CH': `Videobild ${options.frameIndex}`,
            'nl': `Videoframe ${options.frameIndex}`,
            'it': `Frame Video ${options.frameIndex}`,
          },
          created_at: expect.any(String),
          frame_index: options.frameIndex,
          timestamp: options.timestamp,
          alpha: options.alpha,
        },
      });
      expect(getFileExtensions).toHaveBeenCalledWith(options.picture.mimetype);
      const filetype = (getFileExtensions as jest.Mock).mock.results[0].value[0];
      expect(fileConstructorSpy).toHaveBeenCalledWith(
        [options.picture.blob],
        `video-frame-${options.frameIndex}.${filetype}`,
        { type: filetype },
      );
    });

    it('should properly create the formdata for a video manual photo', async () => {
      const options = createVideoManualPhotoOptions();
      await addImage(options, apiConfig);

      expect(ky.post).toHaveBeenCalled();
      const formData = (ky.post as jest.Mock).mock.calls[0][1].body as FormData;
      expect(typeof formData?.get('json')).toBe('string');
      expect(JSON.parse(formData.get('json') as string)).toEqual({
        acquisition: {
          strategy: 'upload_multipart_form_keys',
          file_key: 'image',
        },
        tasks: [TaskName.DAMAGE_DETECTION],
        additional_data: {
          label: {
            'en': `Video Manual Photo`,
            'en-GB': `Video Manual Photo`,
            'en-hag': `Video Manual Photo`,
            'en-IE': `Video Manual Photo`,
            'fi': `Manuaalinen videokuva`,
            'cs': `Manuální snímek z videa`,
            'no': `Manuelt bilde fra video`,
            'ro': `Fotografie manuală din video`,
            'pl': `Zdjęcie ręczne z wideo`,
            'da': `Manuelt foto fra video`,
            'sv': `Manuellt foto från video`,
            'es': `Foto manual del video`,
            'pt': `Foto manual do vídeo`,
            'fr': `Photo manuelle de vidéo`,
            'de': `Manuelles Videofoto`,
            'de-CH': `Manuelles Videofoto`,
            'nl': `Handmatige videofoto`,
            'it': `Foto manuale da video`,
          },
          created_at: expect.any(String),
        },
      });
      expect(getFileExtensions).toHaveBeenCalledWith(options.picture.mimetype);
      const filetype = (getFileExtensions as jest.Mock).mock.results[0].value[0];
      expect(fileConstructorSpy).toHaveBeenCalledWith(
        [options.picture.blob],
        expect.stringMatching(new RegExp(`video-manual-photo-\\d{13}.${filetype}`)),
        { type: filetype },
      );
    });

    it('should properly set up the live compliance', async () => {
      const options = createBeautyShotImageOptions();
      options.compliance = { enableCompliance: true, useLiveCompliance: true };
      await addImage(options, apiConfig);

      expect(ky.post).toHaveBeenCalled();
      const formData = (ky.post as jest.Mock).mock.calls[0][1].body as FormData;
      expect(typeof formData?.get('json')).toBe('string');
      expect(JSON.parse(formData.get('json') as string).tasks).toContainEqual(
        expect.objectContaining({
          name: 'compliances',
          wait_for_result: true,
        }),
      );
    });

    it('should not enable live compliance if compliance is not enabled', async () => {
      const options = createBeautyShotImageOptions();
      options.compliance = { enableCompliance: false, useLiveCompliance: true };
      await addImage(options, apiConfig);

      expect(ky.post).toHaveBeenCalled();
      const formData = (ky.post as jest.Mock).mock.calls[0][1].body as FormData;
      expect(typeof formData?.get('json')).toBe('string');
      expect(JSON.parse(formData.get('json') as string).tasks).toContainEqual(
        expect.objectContaining({
          name: 'compliances',
          wait_for_result: false,
        }),
      );
    });

    it('should remove the compliances task from the tasks of beautyshots', async () => {
      const options = createBeautyShotImageOptions();
      options.tasks.push(TaskName.COMPLIANCES);
      await addImage(options, apiConfig);

      expect(ky.post).toHaveBeenCalled();
      const formData = (ky.post as jest.Mock).mock.calls[0][1].body as FormData;
      expect(typeof formData?.get('json')).toBe('string');
      expect(JSON.parse(formData.get('json') as string).tasks).not.toContain(TaskName.COMPLIANCES);
    });

    it('should fetch thumbnail image for beautyshots or closeup if thumbnail enabled', async () => {
      const options = createBeautyShotImageOptions();
      const imageMock = { thumbnailPath: 'thumbnailPath' };
      options.tasks.push(TaskName.COMPLIANCES);
      (mapApiImage as jest.Mock).mockImplementationOnce(() => imageMock);
      await addImage(options, apiConfig);

      expect(ky.get).toHaveBeenCalled();
      expect(ky.get).toHaveBeenCalledWith(imageMock.thumbnailPath);
    });

    it('should not fetch thumbnail image if thumbnail disabled', async () => {
      const options = createBeautyShotImageOptions();
      const imageMock = { thumbnailPath: 'thumbnailPath' };
      options.tasks.push(TaskName.COMPLIANCES);
      (mapApiImage as jest.Mock).mockImplementationOnce(() => imageMock);
      await addImage({ ...options, useThumbnailCaching: false }, apiConfig);

      expect(ky.get).not.toHaveBeenCalled();
    });
  });

  describe('deleteImage request', () => {
    it('should properly make a request to the proper URL', async () => {
      const options = createDeleteImageOptions();
      const dispatch = jest.fn();
      const result = await deleteImage(options, apiConfig, dispatch);
      const response = await (ky.delete as jest.Mock).mock.results[0].value;
      const body = await response.json();

      expect(getDefaultOptions).toHaveBeenCalledWith(apiConfig);
      const kyOptions = getDefaultOptions(apiConfig);
      expect(ky.delete).toHaveBeenCalledWith(
        `inspections/${options.id}/images/${options.imageId}`,
        expect.objectContaining({
          ...kyOptions,
          json: { authorized_tasks_statuses: [ProgressStatus.NOT_STARTED] },
        }),
      );
      expect(dispatch).toHaveBeenCalledWith({
        type: MonkActionType.DELETED_ONE_IMAGE,
        payload: {
          inspectionId: options.id,
          imageId: body.id,
        },
      });
      expect(result).toEqual({
        id: body.id,
        response,
        body,
      });
    });

    it('should display an error if deletion fails', async () => {
      const err = new Error('test-delete-error');
      jest.spyOn(ky, 'delete').mockImplementationOnce(() => {
        throw err;
      });
      const options = createDeleteImageOptions();
      const dispatch = jest.fn();
      await expect(deleteImage(options, apiConfig, dispatch)).rejects.toThrow(err);
    });
  });

  describe('updateImageAdditionalData request', () => {
    it('should make a PATCH request to the correct URL with the correct body', async () => {
      const options = createUpdateImageAdditionalDataOptions();
      const dispatch = jest.fn();
      await updateImageAdditionalData(options, apiConfig, dispatch);

      expect(getDefaultOptions).toHaveBeenCalledWith(apiConfig);
      const kyOptions = getDefaultOptions(apiConfig);
      expect(ky.patch).toHaveBeenCalledWith(
        `inspections/${options.id}/images/${options.imageId}`,
        expect.objectContaining({
          ...kyOptions,
          json: { additional_data: options.additionalData },
        }),
      );
    });

    it('should dispatch the correct action with the correct payload', async () => {
      const options = createUpdateImageAdditionalDataOptions();
      const dispatch = jest.fn();
      await updateImageAdditionalData(options, apiConfig, dispatch);
      const response = await (ky.patch as jest.Mock).mock.results[0].value;
      const body = await response.json();

      expect(dispatch).toHaveBeenCalledWith({
        type: MonkActionType.UPDATED_ONE_IMAGE_ADDITIONAL_DATA,
        payload: {
          inspectionId: options.id,
          imageId: body.id,
          additionalData: options.additionalData,
        },
      });
    });

    it('should return the correct result shape', async () => {
      const options = createUpdateImageAdditionalDataOptions();
      const dispatch = jest.fn();
      const result = await updateImageAdditionalData(options, apiConfig, dispatch);
      const response = await (ky.patch as jest.Mock).mock.results[0].value;
      const body = await response.json();

      expect(result).toEqual({
        id: body.id,
        response,
        body,
      });
    });

    it('should throw an error if the request fails', async () => {
      const err = new Error('test-patch-error');
      jest.spyOn(ky, 'patch').mockImplementationOnce(() => {
        throw err;
      });
      const options = createUpdateImageAdditionalDataOptions();
      const dispatch = jest.fn();
      await expect(updateImageAdditionalData(options, apiConfig, dispatch)).rejects.toThrow(err);
    });
  });

  describe('deleteImagesBulk request', () => {
    const bulkDeleteResponse = {
      message: 'Deleted 2 images',
      deleted_image_ids: ['image-id-1', 'image-id-2'],
      failed: [{ image_id: 'image-id-3', reason: 'not found' }],
    };

    beforeEach(() => {
      jest.spyOn(ky, 'post').mockImplementation(
        () =>
          Promise.resolve({
            json: jest.fn(() => Promise.resolve(bulkDeleteResponse)),
          }) as never,
      );
    });

    it('should make a POST request to the correct URL with the correct body', async () => {
      const options: DeleteImagesBulkOptions = {
        inspectionId: 'test-inspection-id',
        imageIds: ['image-id-1', 'image-id-2', 'image-id-3'],
      };
      const dispatch = jest.fn();
      await deleteImagesBulk(options, apiConfig, dispatch);

      expect(getDefaultOptions).toHaveBeenCalledWith(apiConfig);
      const kyOptions = getDefaultOptions(apiConfig);
      expect(ky.post).toHaveBeenCalledWith(
        `inspections/${options.inspectionId}/images/delete`,
        expect.objectContaining({
          ...kyOptions,
          json: {
            image_ids: options.imageIds,
            authorized_tasks_statuses: [ProgressStatus.NOT_STARTED],
          },
        }),
      );
    });

    it('should dispatch DELETED_IMAGES_BULK with the deleted image IDs', async () => {
      const options: DeleteImagesBulkOptions = {
        inspectionId: 'test-inspection-id',
        imageIds: ['image-id-1', 'image-id-2', 'image-id-3'],
      };
      const dispatch = jest.fn();
      await deleteImagesBulk(options, apiConfig, dispatch);

      expect(dispatch).toHaveBeenCalledTimes(1);
      expect(dispatch).toHaveBeenCalledWith({
        type: MonkActionType.DELETED_IMAGES_BULK,
        payload: {
          inspectionId: options.inspectionId,
          imageIds: ['image-id-1', 'image-id-2'],
        },
      });
    });

    it('should return the correct result shape', async () => {
      const options: DeleteImagesBulkOptions = {
        inspectionId: 'test-inspection-id',
        imageIds: ['image-id-1', 'image-id-2', 'image-id-3'],
      };
      const dispatch = jest.fn();
      const result = await deleteImagesBulk(options, apiConfig, dispatch);

      expect(result.message).toBe('Deleted 2 images');
      expect(result.deletedImageIds).toEqual(['image-id-1', 'image-id-2']);
      expect(result.failed).toEqual([{ imageId: 'image-id-3', reason: 'not found' }]);
      expect(result.body).toEqual(bulkDeleteResponse);
    });

    it('should throw an error if the request fails', async () => {
      const err = new Error('test-bulk-delete-error');
      jest.spyOn(ky, 'post').mockImplementationOnce(() => {
        throw err;
      });
      const options: DeleteImagesBulkOptions = {
        inspectionId: 'test-inspection-id',
        imageIds: ['image-id-1'],
      };
      const dispatch = jest.fn();
      await expect(deleteImagesBulk(options, apiConfig, dispatch)).rejects.toThrow(err);
    });
  });
});
