import { act, renderHook } from '@testing-library/react';
import {
  ADAPTIVE_COMPLETION_RATIO,
  BUCKET_ENTRY_MARGIN_DEG,
  MAX_TARGET_FRAMES_COUNT,
  MIN_TARGET_FRAMES_COUNT,
  useSegmentFrameSelection,
  UseSegmentFrameSelectionParams,
} from '../../../src/VideoCapture/hooks';

const DEFAULT_TARGET_FRAMES_COUNT = 40;
const BUCKET_SIZE = 360 / DEFAULT_TARGET_FRAMES_COUNT;

function createProps(): UseSegmentFrameSelectionParams {
  return {
    targetFramesCount: DEFAULT_TARGET_FRAMES_COUNT,
    walkaroundPosition: 0,
    isRecording: true,
    hasBufferedFrame: true,
    flushBestFrame: jest.fn(() => true),
    discardBestFrame: jest.fn(),
  };
}

function middleOf(bucket: number): number {
  return bucket * BUCKET_SIZE + BUCKET_SIZE / 2;
}

function renderSegmentHook(initialProps: UseSegmentFrameSelectionParams) {
  const hook = renderHook(
    (props: UseSegmentFrameSelectionParams) => useSegmentFrameSelection(props),
    { initialProps },
  );
  act(() => {
    hook.result.current.startSegmentTracking();
  });
  return hook;
}

describe('useSegmentFrameSelection hook', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should count the current bucket provisionally only once a frame is buffered for it', () => {
    const initialProps = { ...createProps(), hasBufferedFrame: false };
    const { result, rerender, unmount } = renderSegmentHook(initialProps);

    expect(result.current.capturedFramesCount).toBe(0);
    rerender({ ...initialProps, hasBufferedFrame: true });
    expect(result.current.capturedFramesCount).toBe(1);

    unmount();
  });

  it('should flush the frame of the bucket being left, and mark it as captured', () => {
    const initialProps = createProps();
    const { result, rerender, unmount } = renderSegmentHook(initialProps);

    rerender({ ...initialProps, walkaroundPosition: middleOf(1) });
    expect(initialProps.flushBestFrame).toHaveBeenCalledTimes(1);
    expect(result.current.capturedFramesCount).toBe(2);
    expect(result.current.capturedSegments).toEqual([{ start: 0, end: 2 * BUCKET_SIZE }]);

    unmount();
  });

  it('should not mark a bucket as captured when its buffer was empty when leaving it', () => {
    const initialProps = { ...createProps(), flushBestFrame: jest.fn(() => false) };
    const { result, rerender, unmount } = renderSegmentHook(initialProps);

    rerender({ ...initialProps, walkaroundPosition: middleOf(1), hasBufferedFrame: false });
    expect(initialProps.flushBestFrame).toHaveBeenCalledTimes(1);
    expect(result.current.capturedFramesCount).toBe(0);
    expect(result.current.capturedSegments).toEqual([]);

    unmount();
  });

  it('should leave the paused bucket uncaptured when the user walks into a new bucket during a pause', () => {
    const initialProps = createProps();
    const flushBestFrame = jest.fn(() => true);
    const { result, rerender, unmount } = renderSegmentHook({ ...initialProps, flushBestFrame });

    rerender({ ...initialProps, flushBestFrame, walkaroundPosition: middleOf(1) });
    expect(result.current.capturedFramesCount).toBe(2);

    // Pause : the buffer is discarded by the caller, and the user keeps walking.
    flushBestFrame.mockReturnValue(false);
    rerender({
      ...initialProps,
      flushBestFrame,
      isRecording: false,
      hasBufferedFrame: false,
      walkaroundPosition: middleOf(2),
    });
    expect(result.current.capturedFramesCount).toBe(1);

    // Resume in bucket 2 : bucket 1 is left with an empty buffer and must stay uncaptured.
    rerender({
      ...initialProps,
      flushBestFrame,
      hasBufferedFrame: false,
      walkaroundPosition: middleOf(2),
    });
    expect(flushBestFrame).toHaveBeenCalledTimes(2);
    expect(result.current.capturedFramesCount).toBe(1);
    expect(result.current.capturedSegments).toEqual([{ start: 0, end: BUCKET_SIZE }]);

    // Walking back to bucket 1 and leaving it with a buffered frame fills the gap.
    flushBestFrame.mockReturnValue(true);
    rerender({ ...initialProps, flushBestFrame, walkaroundPosition: middleOf(1) });
    rerender({ ...initialProps, flushBestFrame, walkaroundPosition: middleOf(2) });
    expect(result.current.capturedFramesCount).toBe(3);

    unmount();
  });

  it('should not enter a new bucket until the position goes past the bucket edge by BUCKET_ENTRY_MARGIN_DEG', () => {
    const initialProps = createProps();
    const { rerender, unmount } = renderSegmentHook(initialProps);

    rerender({ ...initialProps, walkaroundPosition: BUCKET_SIZE + BUCKET_ENTRY_MARGIN_DEG / 2 });
    expect(initialProps.flushBestFrame).not.toHaveBeenCalled();

    rerender({ ...initialProps, walkaroundPosition: BUCKET_SIZE + BUCKET_ENTRY_MARGIN_DEG });
    expect(initialProps.flushBestFrame).toHaveBeenCalledTimes(1);

    unmount();
  });

  it('should not leave the first bucket when the compass slightly drifts backwards at the start', () => {
    const initialProps = createProps();
    const { rerender, unmount } = renderSegmentHook(initialProps);

    rerender({ ...initialProps, walkaroundPosition: 360 - BUCKET_ENTRY_MARGIN_DEG / 2 });
    rerender({ ...initialProps, walkaroundPosition: 0.5 });
    expect(initialProps.flushBestFrame).not.toHaveBeenCalled();
    expect(initialProps.discardBestFrame).not.toHaveBeenCalled();

    unmount();
  });

  it('should discard instead of flushing when leaving an already captured bucket', () => {
    const initialProps = createProps();
    const { result, rerender, unmount } = renderSegmentHook(initialProps);

    rerender({ ...initialProps, walkaroundPosition: middleOf(1) });
    rerender({ ...initialProps, walkaroundPosition: middleOf(2) });
    expect(initialProps.flushBestFrame).toHaveBeenCalledTimes(2);

    rerender({ ...initialProps, walkaroundPosition: middleOf(1) });
    rerender({ ...initialProps, walkaroundPosition: middleOf(0) });
    expect(initialProps.flushBestFrame).toHaveBeenCalledTimes(3);
    expect(initialProps.discardBestFrame).toHaveBeenCalledTimes(1);
    expect(result.current.capturedFramesCount).toBe(3);

    unmount();
  });

  it('should capture every bucket over a full clockwise walkaround', () => {
    const initialProps = createProps();
    const { result, rerender, unmount } = renderSegmentHook(initialProps);

    for (let bucket = 1; bucket < DEFAULT_TARGET_FRAMES_COUNT; bucket += 1) {
      rerender({ ...initialProps, walkaroundPosition: middleOf(bucket) });
    }
    expect(initialProps.flushBestFrame).toHaveBeenCalledTimes(DEFAULT_TARGET_FRAMES_COUNT - 1);
    expect(result.current.capturedFramesCount).toBe(DEFAULT_TARGET_FRAMES_COUNT);
    expect(result.current.capturedSegments).toEqual([{ start: 0, end: 360 }]);

    unmount();
  });

  it('should capture every bucket over a full counter-clockwise walkaround', () => {
    const initialProps = createProps();
    const { result, rerender, unmount } = renderSegmentHook(initialProps);

    for (let bucket = DEFAULT_TARGET_FRAMES_COUNT - 1; bucket >= 1; bucket -= 1) {
      rerender({ ...initialProps, walkaroundPosition: middleOf(bucket) });
    }
    expect(initialProps.flushBestFrame).toHaveBeenCalledTimes(DEFAULT_TARGET_FRAMES_COUNT - 1);
    expect(result.current.capturedFramesCount).toBe(DEFAULT_TARGET_FRAMES_COUNT);

    unmount();
  });

  it('should not track buckets while not recording', () => {
    const initialProps = createProps();
    const { rerender, unmount } = renderSegmentHook(initialProps);

    rerender({ ...initialProps, isRecording: false, walkaroundPosition: middleOf(5) });
    expect(initialProps.flushBestFrame).not.toHaveBeenCalled();

    unmount();
  });

  it('should reset the captured buckets when startSegmentTracking is called', () => {
    const initialProps = createProps();
    const { result, rerender, unmount } = renderSegmentHook(initialProps);

    rerender({ ...initialProps, walkaroundPosition: middleOf(1) });
    rerender({ ...initialProps, walkaroundPosition: middleOf(2) });
    expect(result.current.capturedFramesCount).toBe(3);

    rerender({ ...initialProps, walkaroundPosition: 0 });
    act(() => {
      result.current.startSegmentTracking();
    });
    expect(result.current.capturedFramesCount).toBe(1);

    unmount();
  });

  it('should flush the current bucket on finishSegmentTracking only if it has not been captured yet', () => {
    const initialProps = createProps();
    const { result, rerender, unmount } = renderSegmentHook(initialProps);

    rerender({ ...initialProps, walkaroundPosition: middleOf(1) });
    act(() => {
      result.current.finishSegmentTracking();
    });
    expect(initialProps.flushBestFrame).toHaveBeenCalledTimes(2);
    expect(result.current.capturedFramesCount).toBe(2);

    // A new walkaround always starts back at position 0 (see useVehicleWalkaround.startWalkaround).
    rerender({ ...initialProps, walkaroundPosition: 0 });
    act(() => {
      result.current.startSegmentTracking();
    });
    rerender({ ...initialProps, walkaroundPosition: middleOf(1) });
    rerender({ ...initialProps, walkaroundPosition: middleOf(0) });
    act(() => {
      result.current.finishSegmentTracking();
    });
    expect(initialProps.flushBestFrame).toHaveBeenCalledTimes(4);
    expect(initialProps.discardBestFrame).toHaveBeenCalledTimes(1);

    unmount();
  });

  it('should return a required frames count based on ADAPTIVE_COMPLETION_RATIO', () => {
    expect(ADAPTIVE_COMPLETION_RATIO).toBe(0.95);
    [
      [36, 35],
      [40, 38],
      [72, 69],
    ].forEach(([targetFramesCount, expected]) => {
      const { result, unmount } = renderHook(() =>
        useSegmentFrameSelection({ ...createProps(), targetFramesCount }),
      );
      expect(result.current.requiredFramesCount).toBe(expected);
      unmount();
    });
  });

  it('should clamp targetFramesCount between MIN_TARGET_FRAMES_COUNT and MAX_TARGET_FRAMES_COUNT', () => {
    const high = renderHook(() =>
      useSegmentFrameSelection({
        ...createProps(),
        targetFramesCount: MAX_TARGET_FRAMES_COUNT + 100,
      }),
    );
    expect(high.result.current.effectiveTargetFramesCount).toBe(MAX_TARGET_FRAMES_COUNT);
    high.unmount();

    const low = renderHook(() =>
      useSegmentFrameSelection({
        ...createProps(),
        targetFramesCount: MIN_TARGET_FRAMES_COUNT - 10,
      }),
    );
    expect(low.result.current.effectiveTargetFramesCount).toBe(MIN_TARGET_FRAMES_COUNT);
    low.unmount();

    const regular = renderHook(() => useSegmentFrameSelection(createProps()));
    expect(regular.result.current.effectiveTargetFramesCount).toBe(DEFAULT_TARGET_FRAMES_COUNT);
    regular.unmount();
  });
});
