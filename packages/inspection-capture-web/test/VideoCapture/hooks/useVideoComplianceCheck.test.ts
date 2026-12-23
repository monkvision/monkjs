import { renderHook, act } from '@testing-library/react';
import { useInspectionPoll } from '@monkvision/network';
import {
  InspectionComplianceStatus,
  MonkState,
  ProgressStatus,
  TaskName,
  VehicleType,
} from '@monkvision/types';
import {
  getCoverageSector,
  getCoverageSectorLabelKey,
  getMissingSightIds,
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

function getLatestOnError(): (err: unknown) => void {
  const { calls } = (useInspectionPoll as jest.Mock).mock;
  return calls[calls.length - 1][0].onError;
}

describe('useVideoComplianceCheck', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getCoverageSector', () => {
    it('should return undefined when the sector width implies a different number of bins than supported', () => {
      // 360 / 45 = 8 bins, but only 6 directional sectors are known
      expect(getCoverageSector({ start: 0, end: 45, isCovered: true })).toBeUndefined();
      // 360 / 30 = 12 bins
      expect(getCoverageSector({ start: 0, end: 30, isCovered: true })).toBeUndefined();
    });
  });

  describe('getCoverageSectorLabelKey', () => {
    it('should map each 60° sector to its directional label key', () => {
      expect(getCoverageSectorLabelKey({ start: -30, end: 30, isCovered: true })).toEqual(
        'video.compliance.sectors.front',
      );
      expect(getCoverageSectorLabelKey({ start: 30, end: 90, isCovered: true })).toEqual(
        'video.compliance.sectors.frontLeft',
      );
      expect(getCoverageSectorLabelKey({ start: 90, end: 150, isCovered: false })).toEqual(
        'video.compliance.sectors.rearLeft',
      );
      expect(getCoverageSectorLabelKey({ start: 150, end: 210, isCovered: true })).toEqual(
        'video.compliance.sectors.rear',
      );
      expect(getCoverageSectorLabelKey({ start: 210, end: 270, isCovered: true })).toEqual(
        'video.compliance.sectors.rearRight',
      );
      expect(getCoverageSectorLabelKey({ start: 270, end: 330, isCovered: true })).toEqual(
        'video.compliance.sectors.frontRight',
      );
    });

    it('should return undefined when the sector cannot be mapped to a known direction', () => {
      expect(getCoverageSectorLabelKey({ start: 0, end: 45, isCovered: true })).toBeUndefined();
    });
  });

  describe('getMissingSightIds', () => {
    const missingAngleSights = {
      [VehicleType.SEDAN]: {
        front: 'front-sight',
        rearLeft: 'rear-left-sight',
      },
    };

    it('should resolve the sight IDs of the non-covered sectors for the given vehicle type', () => {
      const coverageByAngle = [
        { start: -30, end: 30, isCovered: false },
        { start: 90, end: 150, isCovered: false },
        { start: 150, end: 210, isCovered: true },
      ];

      expect(getMissingSightIds(coverageByAngle, VehicleType.SEDAN, missingAngleSights)).toEqual([
        'front-sight',
        'rear-left-sight',
      ]);
    });

    it('should ignore covered sectors', () => {
      const coverageByAngle = [{ start: -30, end: 30, isCovered: true }];

      expect(getMissingSightIds(coverageByAngle, VehicleType.SEDAN, missingAngleSights)).toEqual(
        [],
      );
    });

    it('should return an empty array when no mapping is configured for the vehicle type', () => {
      const coverageByAngle = [{ start: -30, end: 30, isCovered: false }];

      expect(getMissingSightIds(coverageByAngle, VehicleType.SUV, missingAngleSights)).toEqual([]);
    });

    it('should return an empty array when missingAngleSights is not provided', () => {
      const coverageByAngle = [{ start: -30, end: 30, isCovered: false }];

      expect(getMissingSightIds(coverageByAngle, VehicleType.SEDAN, undefined)).toEqual([]);
    });

    it('should skip non-covered sectors that have no sight configured', () => {
      const coverageByAngle = [
        { start: -30, end: 30, isCovered: false },
        { start: 210, end: 270, isCovered: false },
      ];

      expect(getMissingSightIds(coverageByAngle, VehicleType.SEDAN, missingAngleSights)).toEqual([
        'front-sight',
      ]);
    });

    it('should deduplicate sight IDs mapped from several sectors', () => {
      const sameSightForAllSectors = {
        [VehicleType.SEDAN]: {
          front: 'shared-sight',
          frontLeft: 'shared-sight',
        },
      };
      const coverageByAngle = [
        { start: -30, end: 30, isCovered: false },
        { start: 30, end: 90, isCovered: false },
      ];

      expect(
        getMissingSightIds(coverageByAngle, VehicleType.SEDAN, sameSightForAllSectors),
      ).toEqual(['shared-sight']);
    });

    it('should resolve all sight IDs of a sector mapped to an array of sights', () => {
      const multiSightMapping = {
        [VehicleType.SEDAN]: {
          front: ['front-sight-1', 'front-sight-2'],
        },
      };
      const coverageByAngle = [{ start: -30, end: 30, isCovered: false }];

      expect(getMissingSightIds(coverageByAngle, VehicleType.SEDAN, multiSightMapping)).toEqual([
        'front-sight-1',
        'front-sight-2',
      ]);
    });

    it('should resolve sight IDs from a mix of single-sight and multi-sight sectors', () => {
      const mixedMapping = {
        [VehicleType.SEDAN]: {
          front: ['front-sight-1', 'front-sight-2'],
          rearLeft: 'rear-left-sight',
        },
      };
      const coverageByAngle = [
        { start: -30, end: 30, isCovered: false },
        { start: 90, end: 150, isCovered: false },
      ];

      expect(getMissingSightIds(coverageByAngle, VehicleType.SEDAN, mixedMapping)).toEqual([
        'front-sight-1',
        'front-sight-2',
        'rear-left-sight',
      ]);
    });

    it('should deduplicate sight IDs shared between array and string sector mappings', () => {
      const overlappingMapping = {
        [VehicleType.SEDAN]: {
          front: ['shared-sight', 'front-only-sight'],
          frontLeft: 'shared-sight',
        },
      };
      const coverageByAngle = [
        { start: -30, end: 30, isCovered: false },
        { start: 30, end: 90, isCovered: false },
      ];

      expect(getMissingSightIds(coverageByAngle, VehicleType.SEDAN, overlappingMapping)).toEqual([
        'shared-sight',
        'front-only-sight',
      ]);
    });

    it('should skip sectors that cannot be mapped to a known direction instead of resolving the wrong sight', () => {
      const coverageByAngle = [
        { start: -30, end: 30, isCovered: false },
        // 360 / 45 = 8 bins, not supported : should not be mistaken for another 60° sector
        { start: 0, end: 45, isCovered: false },
      ];

      expect(getMissingSightIds(coverageByAngle, VehicleType.SEDAN, missingAngleSights)).toEqual([
        'front-sight',
      ]);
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

  it('should stop polling and expose the compliance result once the COMPLIANCES task is DONE', () => {
    const props = createProps();
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
    act(() => result.current.checkCompliance());

    const compliances = { status: InspectionComplianceStatus.COMPLIANT };
    act(() => {
      getLatestOnSuccess()({
        tasks: [
          {
            inspectionId: props.inspectionId,
            name: TaskName.COMPLIANCES_VIDEO,
            status: ProgressStatus.DONE,
          },
        ],
        inspections: [{ id: props.inspectionId, compliances }],
      } as unknown as MonkState);
    });

    expect(result.current.isChecking).toBe(false);
    expect(result.current.result).toEqual(compliances);
  });

  it('should resolve to unknown when the COMPLIANCES task is DONE but compliances field is missing', () => {
    const props = createProps();
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
    act(() => result.current.checkCompliance());

    act(() => {
      getLatestOnSuccess()({
        tasks: [
          {
            inspectionId: props.inspectionId,
            name: TaskName.COMPLIANCES_VIDEO,
            status: ProgressStatus.DONE,
          },
        ],
        inspections: [{ id: props.inspectionId }],
      } as unknown as MonkState);
    });

    expect(result.current.isChecking).toBe(false);
    expect(result.current.result).toEqual({ status: InspectionComplianceStatus.UNKNOWN });
  });

  it.each([ProgressStatus.ERROR])(
    'should resolve to unknown when the COMPLIANCES task reaches %s status',
    (status) => {
      const props = createProps();
      const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
      act(() => result.current.checkCompliance());

      act(() => {
        getLatestOnSuccess()({
          tasks: [{ inspectionId: props.inspectionId, name: TaskName.COMPLIANCES_VIDEO, status }],
          inspections: [{ id: props.inspectionId }],
        } as unknown as MonkState);
      });

      expect(result.current.isChecking).toBe(false);
      expect(result.current.result).toEqual({ status: InspectionComplianceStatus.UNKNOWN });
    },
  );

  it('should resolve to an unknown status after too many attempts without the task completing', () => {
    const props = createProps();
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
    act(() => result.current.checkCompliance());

    for (let i = 0; i < 15; i += 1) {
      act(() => {
        getLatestOnSuccess()({
          tasks: [
            {
              inspectionId: props.inspectionId,
              name: TaskName.COMPLIANCES_VIDEO,
              status: ProgressStatus.IN_PROGRESS,
            },
          ],
          inspections: [{ id: props.inspectionId }],
        } as unknown as MonkState);
      });
    }

    expect(result.current.isChecking).toBe(false);
    expect(result.current.result).toEqual({ status: InspectionComplianceStatus.UNKNOWN });
  });

  it('should resolve to an unknown status after too many failed poll attempts', () => {
    const props = createProps();
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
    act(() => result.current.checkCompliance());

    for (let i = 0; i < 15; i += 1) {
      act(() => getLatestOnError()('test-error'));
    }

    expect(result.current.isChecking).toBe(false);
    expect(result.current.result).toEqual({ status: InspectionComplianceStatus.UNKNOWN });
  });

  it('should keep polling when only some attempts fail, below the cap', () => {
    const props = createProps();
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
    act(() => result.current.checkCompliance());

    act(() => getLatestOnError()('test-error'));
    act(() => {
      getLatestOnSuccess()({
        tasks: [
          {
            inspectionId: props.inspectionId,
            name: TaskName.COMPLIANCES_VIDEO,
            status: ProgressStatus.IN_PROGRESS,
          },
        ],
        inspections: [{ id: props.inspectionId }],
      } as unknown as MonkState);
    });

    expect(result.current.isChecking).toBe(true);
    expect(result.current.result).toBeUndefined();
  });

  it('should reset the result and attempt count when checkCompliance is called again', () => {
    const props = createProps();
    const { result } = renderHook(useVideoComplianceCheck, { initialProps: props });
    act(() => result.current.checkCompliance());
    act(() => {
      getLatestOnSuccess()({
        tasks: [
          {
            inspectionId: props.inspectionId,
            name: TaskName.COMPLIANCES_VIDEO,
            status: ProgressStatus.DONE,
          },
        ],
        inspections: [
          { id: props.inspectionId, compliances: { status: InspectionComplianceStatus.COMPLIANT } },
        ],
      } as unknown as MonkState);
    });

    act(() => result.current.checkCompliance());

    expect(result.current.isChecking).toBe(true);
    expect(result.current.result).toBeUndefined();
  });
});
