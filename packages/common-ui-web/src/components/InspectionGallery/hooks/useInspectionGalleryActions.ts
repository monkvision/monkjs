import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, ImageStatus, ImageType, Viewpoint } from '@monkvision/types';
import { useMonkState } from '@monkvision/common';
import { MonkApiConfig, useMonkApi } from '@monkvision/network';
import {
  BeautyShotCandidates,
  InspectionGalleryItem,
  NavigateToCaptureOptions,
  NavigateToCaptureReason,
} from '../types';
import { findLiveImage } from './findLiveImage';
import { isForgivenNonCompliant } from './useInspectionGalleryItems';

export interface UseInspectionGalleryActionsParams {
  inspectionId: string;
  apiConfig: MonkApiConfig;
  captureMode: boolean;
  onNavigateToCapture?: (options: NavigateToCaptureOptions) => void;
  mandatorySights?: string[];
  maxRetakes?: number;
}

export interface UseInspectionGalleryActionsResult {
  selectedImage: Image | null;
  selectedBeautyShotCandidates: BeautyShotCandidates | null;
  handleItemClick: (item: InspectionGalleryItem) => void;
  handleRetakeImage: (image: Image | null) => void;
  handleValidateNewBeautyShot: (image: Image, view: Viewpoint) => void;
  handleCloseImageDetailedView: () => void;
  imageDetailedViewCaptureProps:
    | {
        captureMode: true;
        showCaptureButton: true;
        onNavigateToCapture: () => void;
        onRetake: () => void;
      }
    | { captureMode: false };
}

export function useInspectionGalleryActions({
  inspectionId,
  apiConfig,
  captureMode,
  onNavigateToCapture,
  mandatorySights,
  maxRetakes,
}: UseInspectionGalleryActionsParams): UseInspectionGalleryActionsResult {
  const [clickedImage, setClickedImage] = useState<Image | null>(null);
  const [selectedBeautyShotCandidates, setSelectedBeautyShotCandidates] =
    useState<BeautyShotCandidates | null>(null);
  const { state } = useMonkState();
  const { updateAdditionalData } = useMonkApi(apiConfig);

  // Upload retries regenerate `created_at`, so the latest resolved image is the lookup reference.
  const latestImageRef = useRef<Image | null>(null);
  const selectedImage = useMemo(() => {
    if (!clickedImage) {
      return null;
    }
    const liveImage = findLiveImage(state.images, latestImageRef.current ?? clickedImage);
    return isForgivenNonCompliant(liveImage, mandatorySights, maxRetakes)
      ? { ...liveImage, status: ImageStatus.SUCCESS }
      : liveImage;
  }, [clickedImage, state.images, mandatorySights, maxRetakes]);
  useEffect(() => {
    latestImageRef.current = selectedImage;
  }, [selectedImage]);

  const handleItemClick = (item: InspectionGalleryItem) => {
    if (item.isAddDamage && captureMode) {
      onNavigateToCapture?.({ reason: NavigateToCaptureReason.ADD_DAMAGE });
    } else if (!item.isAddDamage && !item.isTaken && captureMode) {
      onNavigateToCapture?.({
        reason: NavigateToCaptureReason.CAPTURE_SIGHT,
        sightId: item.sightId,
      });
    } else if (!item.isAddDamage && item.isTaken) {
      latestImageRef.current = null;
      setClickedImage(item.image);
      if (item.beautyShotCandidates?.candidates) {
        setSelectedBeautyShotCandidates(item.beautyShotCandidates);
      }
    }
  };

  const handleRetakeImage = (image: Image | null) => {
    if (captureMode && image?.sightId) {
      onNavigateToCapture?.({
        reason: NavigateToCaptureReason.RETAKE_PICTURE,
        sightId: image.sightId,
      });
    } else if (captureMode && image?.type === ImageType.CLOSE_UP) {
      onNavigateToCapture?.({
        reason: NavigateToCaptureReason.ADD_DAMAGE,
      });
    }
  };

  const handleValidateNewBeautyShot = (image: Image, view: Viewpoint) => {
    try {
      updateAdditionalData({
        id: inspectionId,
        callback: () => {
          const addData = state.inspections.find((inspection) => inspection.id === inspectionId)
            ?.additionalData?.['beauty_shots'] as Record<Viewpoint, string>;
          return { beauty_shots: { ...addData, [view]: image.id } };
        },
      });
    } catch (error) {
      console.error('Failed to update beauty shot:', error);
    }
  };

  const handleCloseImageDetailedView = () => {
    latestImageRef.current = null;
    setClickedImage(null);
    setSelectedBeautyShotCandidates(null);
  };

  const imageDetailedViewCaptureProps = useMemo(
    () =>
      captureMode
        ? {
            captureMode: true as const,
            showCaptureButton: true as const,
            onNavigateToCapture: () =>
              onNavigateToCapture?.({ reason: NavigateToCaptureReason.NONE }),
            onRetake: () => handleRetakeImage(selectedImage),
          }
        : { captureMode: false as const },
    [captureMode, onNavigateToCapture, selectedImage],
  );

  return {
    selectedImage,
    selectedBeautyShotCandidates,
    handleItemClick,
    handleRetakeImage,
    handleValidateNewBeautyShot,
    handleCloseImageDetailedView,
    imageDetailedViewCaptureProps,
  };
}
