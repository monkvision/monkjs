import { useCallback, useRef, useState } from 'react';
import { MonkPicture } from '@monkvision/types';
import { useInterval, useObjectMemo, useQueue } from '@monkvision/common';
import { CameraHandle } from '@monkvision/camera-web';
import { useMonitoring } from '@monkvision/monitoring';
import { calculateLaplaceScores } from './laplaceScores';

/**
 * Params accepted by the useFrameSelection hook.
 */
export interface UseFrameSelectionParams {
  /**
   * The camera handle.
   */
  handle: CameraHandle;
  /**
   * Interval (in milliseconds) at which camera frames should be taken. Ignored if `manualFlush` is `true`.
   */
  frameSelectionInterval: number;
  /**
   * When `true`, the best buffered frame is never flushed automatically: the caller is responsible for calling
   * `flushBestFrame` at the right time (instead of relying on `frameSelectionInterval`).
   *
   * Used for `VideoUploadStrategy.ADAPTIVE_UPLOAD_RATE` strategy.
   *
   * @default false
   */
  manualFlush?: boolean;
  /**
   * Callback called when a frame has been selected and should be uploaded to the API.
   */
  onFrameSelected?: (picture: MonkPicture) => void;
  /**
   * Callback called with the Laplace score (sharpness, see `calculateLaplaceScores`) of every frame selected to be
   * uploaded to the API, at the moment it is selected.
   */
  onFrameScored?: (score: number) => void;
}

/**
 * Handle used to manage the frame selection feature.
 */
export interface FrameSelectionHandle {
  /**
   * The number of frames that have successfully been processed and added to the upload queue.
   */
  processedFrames: number;
  /**
   * The total number of frames added to the processing queue.
   */
  totalProcessingFrames: number;
  /**
   * Boolean indicating if a scored frame is currently buffered, waiting to be flushed.
   */
  hasBufferedFrame: boolean;
  /**
   * Callback called when a video frame should be captured.
   */
  onCaptureVideoFrame: () => void;
  /**
   * Callback used to upload the currently buffered best frame (if any) to the API, and reset the buffer.
   *
   * @returns `true` if a frame was buffered and has been sent for compression and upload, `false` if the buffer was
   * empty and nothing has been uploaded.
   */
  flushBestFrame: () => boolean;
  /**
   * Callback used to discard the currently buffered best frame (if any), without uploading it. Used every time the
   * buffered frame should not be trusted anymore (e.g. when the recording is paused, since the frame may no longer
   * match the angle at which the recording resumes). Frames that have already been flushed are still uploaded.
   */
  discardBestFrame: () => void;
  /**
   * Callback used to discard the currently buffered best frame (if any), and to cancel the upload of every flushed
   * frame whose compression is still in flight. Used when a new walkaround starts, or when the current recording is
   * discarded.
   */
  cancelPendingFlushes: () => void;
  /**
   * Callback used to clear the processing queue and reset the `processedFrames` and `totalProcessingFrames` counters
   * back to zero. Used when the current recording is discarded, so that the progress displayed during the processing
   * of the next recording does not include the frames of the discarded one.
   *
   * Note: this should not be called when the recording is simply paused, since the frames processed so far are still
   * part of the current recording.
   */
  resetProcessingCounters: () => void;
}

/**
 * Custom hook used to manage the video frame selection. Basically, every time a camera screenshot is taken, it is added
 * to the frame selection processing queue. The blurriness score of the screenshot is calculated, and the best video
 * frame (the less blurry one) is always stored in memory. Finally, every `frameSelectionInterval` milliseconds, the
 * best video frame is "selected" (to be uploaded to the API) and the process resets.
 */
export function useFrameSelection({
  handle,
  frameSelectionInterval,
  manualFlush = false,
  onFrameSelected,
  onFrameScored,
}: UseFrameSelectionParams): FrameSelectionHandle {
  const bestScore = useRef<number | null>(null);
  const bestFrame = useRef<ImageData | null>(null);
  const generation = useRef(0);
  const [hasBufferedFrame, setHasBufferedFrame] = useState(false);
  const [startedFlushes, setStartedFlushes] = useState(0);
  const [settledFlushes, setSettledFlushes] = useState(0);
  const { handleError } = useMonitoring();

  const processingQueue = useQueue(
    (image: ImageData) =>
      new Promise<void>((resolve) => {
        const laplaceScores = calculateLaplaceScores(image.data, image.width, image.height);
        if (bestScore.current === null || laplaceScores.std > bestScore.current) {
          bestScore.current = laplaceScores.std;
          bestFrame.current = image;
          setHasBufferedFrame(true);
        }
        resolve();
      }),
    { storeFailedItems: false },
  );

  const onCaptureVideoFrame = useCallback(() => {
    processingQueue.push(handle.getImageData());
  }, [processingQueue.push, handle]);

  const flushBestFrame = useCallback(() => {
    const frame = bestFrame.current;
    const score = bestScore.current;
    bestScore.current = null;
    bestFrame.current = null;
    setHasBufferedFrame(false);
    if (frame === null) {
      return false;
    }
    if (score !== null) {
      onFrameScored?.(score);
    }
    const flushGeneration = generation.current;
    setStartedFlushes((count) => count + 1);
    handle
      .compressImage(frame)
      .then((picture) => {
        if (flushGeneration === generation.current) {
          onFrameSelected?.(picture);
        }
      })
      .catch(handleError)
      .finally(() => setSettledFlushes((count) => count + 1));
    return true;
  }, [handle, onFrameSelected, onFrameScored, handleError]);

  const discardBestFrame = useCallback(() => {
    bestScore.current = null;
    bestFrame.current = null;
    setHasBufferedFrame(false);
  }, []);

  const cancelPendingFlushes = useCallback(() => {
    generation.current += 1;
    discardBestFrame();
  }, [discardBestFrame]);

  const resetProcessingCounters = useCallback(() => {
    setStartedFlushes(0);
    setSettledFlushes(0);
    processingQueue.clear();
  }, [processingQueue.clear]);

  useInterval(flushBestFrame, manualFlush ? null : frameSelectionInterval);

  return useObjectMemo({
    processedFrames: processingQueue.totalItems - processingQueue.processingCount + settledFlushes,
    totalProcessingFrames: processingQueue.totalItems + startedFlushes,
    hasBufferedFrame,
    onCaptureVideoFrame,
    flushBestFrame,
    discardBestFrame,
    cancelPendingFlushes,
    resetProcessingCounters,
  });
}
