import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CoveredSegment,
  getAngleDifference,
  segmentsToRanges,
  useObjectMemo,
} from '@monkvision/common';

/**
 * Lower bound of the target frame count, corresponding to the widest allowed spacing between two captured frames
 * (10°).
 */
export const MIN_TARGET_FRAMES_COUNT = 36;

/**
 * Upper bound of the target frame count, corresponding to the narrowest allowed spacing between two captured frames
 * (5°).
 */
export const MAX_TARGET_FRAMES_COUNT = 72;

/**
 * Hysteresis (in degrees) past the current bucket's edges before a new bucket is entered, so compass jitter doesn't
 * register unreached buckets. Capped at half a bucket so that small buckets can still be entered.
 */
export const BUCKET_ENTRY_MARGIN_DEG = 4;

/**
 * Ratio of the effective target frame count that must actually be captured before the walkaround can be completed.
 * Leaves a small tolerance (e.g. 38 / 40) so that a single hard-to-fill gap does not block the user.
 */
export const ADAPTIVE_COMPLETION_RATIO = 0.95;

function clampTargetFramesCount(targetFramesCount: number): number {
  return Math.min(MAX_TARGET_FRAMES_COUNT, Math.max(MIN_TARGET_FRAMES_COUNT, targetFramesCount));
}

function getDistanceToBucketEdges(
  position: number,
  bucket: number,
  bucketSizeDegrees: number,
): number {
  const bucketStart = bucket * bucketSizeDegrees;
  return Math.min(
    Math.abs(getAngleDifference(position, bucketStart)),
    Math.abs(getAngleDifference(position, bucketStart + bucketSizeDegrees)),
  );
}

/**
 * Params accepted by the useSegmentFrameSelection hook.
 */
export interface UseSegmentFrameSelectionParams {
  /**
   * The current angular position of the user relative to the start of the walkaround (between 0 and 360).
   */
  walkaroundPosition: number;
  /**
   * Boolean indicating if the video is currently recording or not.
   */
  isRecording: boolean;
  /**
   * The target number of frames to capture over a full 360° walkaround. This value is clamped between
   * MIN_TARGET_FRAMES_COUNT and MAX_TARGET_FRAMES_COUNT so that the spacing between two captured frames always stays
   * between 5° and 10°.
   */
  targetFramesCount: number;
  /**
   * Boolean indicating if a scored frame is currently buffered (see `useFrameSelection`).
   */
  hasBufferedFrame: boolean;
  /**
   * Callback used to upload the currently buffered frame. Must return `true` only if a frame has actually been sent
   * for upload (see `useFrameSelection`).
   */
  flushBestFrame: () => boolean;
  /**
   * Callback used to drop the currently buffered frame without uploading it (see `useFrameSelection`).
   */
  discardBestFrame: () => void;
}

/**
 * Handle returned by the useSegmentFrameSelection hook.
 */
export interface SegmentFrameSelectionHandle {
  /**
   * The number of angular buckets for which a frame has actually been captured so far during the current walkaround.
   * The bucket the user is currently standing in is included as soon as a frame has been buffered for it.
   */
  capturedFramesCount: number;
  /**
   * The effective target number of frames used by the hook (`targetFramesCount` clamped between
   * MIN_TARGET_FRAMES_COUNT and MAX_TARGET_FRAMES_COUNT).
   */
  effectiveTargetFramesCount: number;
  /**
   * The number of frames that must be captured for the walkaround to be considered complete
   * (`effectiveTargetFramesCount` multiplied by ADAPTIVE_COMPLETION_RATIO, rounded up).
   */
  requiredFramesCount: number;
  /**
   * The angle ranges (relative to the start of the walkaround) for which a frame has actually been captured. Gaps in
   * these ranges are the angles the user still needs to go back to.
   */
  capturedSegments: CoveredSegment[];
  /**
   * Callback called at the start of the walkaround to reset the frame capture tracking.
   */
  startSegmentTracking: () => void;
  /**
   * Callback called when the recording is completed: uploads the frame buffered for the current bucket if this bucket
   * has not been captured yet, and drops it otherwise (to avoid uploading a duplicate angle).
   */
  finishSegmentTracking: () => void;
}

/**
 * Custom hook used to capture one frame at evenly-spaced angular positions around the vehicle, so that
 * `targetFramesCount` frames are captured over a full 360° walkaround, regardless of the speed or pattern at which
 * the user walks around the vehicle.
 *
 * The walkaround is divided into `targetFramesCount` buckets. While the user stands in a bucket, the sharpest frame is
 * buffered. When the user leaves a bucket that has not been captured yet, its buffered frame is flushed, and the bucket
 * is only marked as captured if a frame was actually flushed. Buckets left with an empty buffer (e.g. because the
 * recording was paused, which discards the buffer) stay uncaptured, so the user can go back and fill them.
 *
 * Because captured buckets are tracked for the whole duration of the walkaround (and not reset when recording is
 * paused), pausing, moving backwards and resuming does not trigger duplicate captures on segments that have already
 * been photographed: frames buffered in an already captured bucket are discarded when leaving it.
 */
export function useSegmentFrameSelection({
  walkaroundPosition,
  isRecording,
  targetFramesCount,
  hasBufferedFrame,
  flushBestFrame,
  discardBestFrame,
}: UseSegmentFrameSelectionParams): SegmentFrameSelectionHandle {
  const totalBuckets = useMemo(
    () => clampTargetFramesCount(targetFramesCount),
    [targetFramesCount],
  );
  const bucketSizeDegrees = 360 / totalBuckets;
  const bucketEntryMargin = Math.min(BUCKET_ENTRY_MARGIN_DEG, bucketSizeDegrees / 2);
  const requiredFramesCount = Math.ceil(totalBuckets * ADAPTIVE_COMPLETION_RATIO);

  const capturedBuckets = useRef<Set<number>>(new Set());
  const currentBucket = useRef<number | null>(null);
  const [capturedBucketsSnapshot, setCapturedBucketsSnapshot] = useState<Set<number>>(new Set());
  const [currentBucketSnapshot, setCurrentBucketSnapshot] = useState<number | null>(null);

  const flushBestFrameRef = useRef(flushBestFrame);
  flushBestFrameRef.current = flushBestFrame;
  const discardBestFrameRef = useRef(discardBestFrame);
  discardBestFrameRef.current = discardBestFrame;

  const leaveCurrentBucket = useCallback(() => {
    const leftBucket = currentBucket.current;
    if (leftBucket === null) {
      return;
    }
    if (capturedBuckets.current.has(leftBucket)) {
      discardBestFrameRef.current();
      return;
    }
    if (flushBestFrameRef.current()) {
      capturedBuckets.current.add(leftBucket);
      setCapturedBucketsSnapshot(new Set(capturedBuckets.current));
    }
  }, []);

  const setCurrentBucket = useCallback((bucket: number | null) => {
    currentBucket.current = bucket;
    setCurrentBucketSnapshot(bucket);
  }, []);

  useEffect(() => {
    if (!isRecording) {
      return;
    }
    const bucket = Math.floor(walkaroundPosition / bucketSizeDegrees) % totalBuckets;
    if (currentBucket.current !== null) {
      if (bucket === currentBucket.current) {
        return;
      }
      const distance = getDistanceToBucketEdges(
        walkaroundPosition,
        currentBucket.current,
        bucketSizeDegrees,
      );
      if (distance < bucketEntryMargin) {
        return;
      }
    }
    leaveCurrentBucket();
    setCurrentBucket(bucket);
  }, [
    walkaroundPosition,
    isRecording,
    bucketSizeDegrees,
    bucketEntryMargin,
    totalBuckets,
    leaveCurrentBucket,
    setCurrentBucket,
  ]);

  const startSegmentTracking = useCallback(() => {
    capturedBuckets.current = new Set();
    setCapturedBucketsSnapshot(new Set());
    setCurrentBucket(0);
  }, [setCurrentBucket]);

  const finishSegmentTracking = useCallback(() => {
    leaveCurrentBucket();
    setCurrentBucket(null);
  }, [leaveCurrentBucket, setCurrentBucket]);

  const isCurrentBucketPending =
    currentBucketSnapshot !== null &&
    !capturedBucketsSnapshot.has(currentBucketSnapshot) &&
    hasBufferedFrame;

  const capturedSegments = useMemo(() => {
    const buckets = new Set(capturedBucketsSnapshot);
    if (isCurrentBucketPending && currentBucketSnapshot !== null) {
      buckets.add(currentBucketSnapshot);
    }
    return segmentsToRanges(buckets, bucketSizeDegrees);
  }, [capturedBucketsSnapshot, isCurrentBucketPending, currentBucketSnapshot, bucketSizeDegrees]);

  return useObjectMemo({
    capturedFramesCount: capturedBucketsSnapshot.size + (isCurrentBucketPending ? 1 : 0),
    effectiveTargetFramesCount: totalBuckets,
    requiredFramesCount,
    capturedSegments,
    startSegmentTracking,
    finishSegmentTracking,
  });
}
