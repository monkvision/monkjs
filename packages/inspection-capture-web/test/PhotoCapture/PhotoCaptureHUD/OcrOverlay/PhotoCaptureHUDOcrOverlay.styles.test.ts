import { OcrMode } from '@monkvision/types';
import { getCropRegion } from '../../../../src/PhotoCapture/PhotoCaptureHUD/OcrOverlay/PhotoCaptureHUDOcrOverlay.styles';

describe('getCropRegion', () => {
  it('returns the default landscape box when no mode is given', () => {
    expect(getCropRegion(false)).toEqual({ x: 0.2, y: 0.4, w: 0.6, h: 0.2 });
  });

  it('returns the default portrait box when no mode is given', () => {
    expect(getCropRegion(true)).toEqual({ x: 0.05, y: 0.45, w: 0.9, h: 0.1 });
  });

  it('returns the default box for odometer mode', () => {
    expect(getCropRegion(false, OcrMode.ODOMETER)).toEqual({ x: 0.2, y: 0.4, w: 0.6, h: 0.2 });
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
