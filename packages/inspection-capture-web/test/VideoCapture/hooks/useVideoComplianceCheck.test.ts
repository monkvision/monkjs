import { renderHook, act } from '@testing-library/react';
import { useInspectionPoll } from '@monkvision/network';
import { InspectionComplianceStatus, MonkState } from '@monkvision/types';
import {
  getCoverageSectorLabelKey,
  useVideoComplianceCheck,
  UseVideoComplianceCheckParams,
} from '../../../src/VideoCapture/hooks/useVideoComplianceCheck';

function createProps(): UseVideoComplianceCheckParams {
  return {
    inspectionId: 'test-inspection-id',
    apiConfig: { apiDomain: 'test-api-domain', authToken: 'test-auth-token' } as any,
  };
}

function getLatestOnSuccess(): (state: MonkState) => void {
  const { calls } = (useInspectionPoll as jest.Mock).mock;
  return calls[calls.length - 1][0].onSuccess;
}

describe('useVideoComplianceCheck', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getCoverageSectorLabelKey', () => {
    it('should map each 60° sector to its directional label key', () => {
      expect(getCoverageSectorLabelKey({ start: -30, end: 30, isCovered: true })).toEqual(
        'video.compliance.sectors.front',
      );
      expect(getCoverageSectorLabelKey({ start: 30, end: 90, isCovered: true })).toEqual(
        'video.compliance.sectors.frontRight',
      );
      expect(getCoverageSectorLabelKey({ start: 90, end: 150, isCovered: false })).toEqual(
        'video.compliance.sectors.rearRight',
      );
      expect(getCoverageSectorLabelKey({ start: 150, end: 210, isCovered: true })).toEqual(
        'video.compliance.sectors.rear',
      );
      expect(getCoverageSectorLabelKey({ start: 210, end: 270, isCovered: true })).toEqual(
        'video.compliance.sectors.rearLeft',
      );
      expect(getCoverageSectorLabelKey({ start: 270, end: 330, isCovered: true })).toEqual(
        'video.compliance.sectors.frontLeft',
      );
    });
  });

  it('should not poll until checkCompliance is called', () => {
    renderHook(useVideoComplianceCheck, { initialProps: createProps() });

    const { delay } = (useInspectionPoll as jest.Mock).mock.calls[0][0];
    expect(delay).toBeNull();
  });

  it('should start polling when checkCompliance is called', () => {
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: createProps() });

    act(() => result.current.checkCompliance());

    expect(result.current.isChecking).toBe(true);
    const { calls } = (useInspectionPoll as jest.Mock).mock;
    const { delay } = calls[calls.length - 1][0];
    expect(delay).toEqual(2000);
  });

  it('should stop polling and expose the result once the inspection has a compliance result', () => {
    const props = createProps();
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
    act(() => result.current.checkCompliance());

    const compliances = { status: InspectionComplianceStatus.COMPLIANT };
    act(() => {
      getLatestOnSuccess()({
        inspections: [{ id: props.inspectionId, compliances }],
      } as unknown as MonkState);
    });

    expect(result.current.isChecking).toBe(false);
    expect(result.current.result).toEqual(compliances);
  });

  it('should resolve to an unknown status after too many attempts without a compliance result', () => {
    const props = createProps();
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
    act(() => result.current.checkCompliance());

    for (let i = 0; i < 15; i += 1) {
      act(() => {
        getLatestOnSuccess()({
          inspections: [{ id: props.inspectionId }],
        } as unknown as MonkState);
      });
    }

    expect(result.current.isChecking).toBe(false);
    expect(result.current.result).toEqual({ status: InspectionComplianceStatus.UNKNOWN });
  });

  it('should reset the result and attempt count when checkCompliance is called again', () => {
    const props = createProps();
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
    act(() => result.current.checkCompliance());
    act(() => {
      getLatestOnSuccess()({
        inspections: [{ id: props.inspectionId, compliances: { status: 'compliant' } }],
      } as unknown as MonkState);
    });

    act(() => result.current.checkCompliance());

    expect(result.current.isChecking).toBe(true);
    expect(result.current.result).toBeUndefined();
  });
});
