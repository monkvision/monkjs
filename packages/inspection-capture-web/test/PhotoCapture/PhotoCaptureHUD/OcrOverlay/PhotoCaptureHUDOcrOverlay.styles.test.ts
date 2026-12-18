import { OcrMode } from '@monkvision/types';
import { getCropRegion } from '../../../../src/PhotoCapture/PhotoCaptureHUD/OcrOverlay/PhotoCaptureHUDOcrOverlay.styles';

describe('getCropRegion', () => {
  it('returns a 3.5:1 default landscape box when no mode is given', () => {
    const region = getCropRegion(false);
    expect(region.w / region.h).toBeCloseTo(3.5);
    expect(region).toEqual({ x: 0.15, y: 0.4, w: 0.7, h: 0.2 });
  });

  it('returns a 3.5:1 default portrait box when no mode is given', () => {
    const region = getCropRegion(true);
    expect(region.w / region.h).toBeCloseTo(3.5);
    expect(region).toEqual({ x: 0.325, y: 0.45, w: 0.35, h: 0.1 });
  });

  it('returns a 3.5:1 landscape box for odometer mode', () => {
    const region = getCropRegion(false, OcrMode.ODOMETER);
    expect(region.w / region.h).toBeCloseTo(3.5);
    expect(region).toEqual({ x: 0.15, y: 0.4, w: 0.7, h: 0.2 });
  });

  it('returns an 8:1 landscape box for VIN mode', () => {
    const region = getCropRegion(false, OcrMode.VIN);
    expect(region.w / region.h).toBe(8);
    expect(region).toEqual({ x: 0.18, y: 0.46, w: 0.64, h: 0.08 });
  });

  it('returns an 8:1 portrait box for VIN mode', () => {
    const region = getCropRegion(true, OcrMode.VIN);
    expect(region.w / region.h).toBe(8);
    expect(region).toEqual({ x: 0.1, y: 0.45, w: 0.8, h: 0.1 });
  });
});
