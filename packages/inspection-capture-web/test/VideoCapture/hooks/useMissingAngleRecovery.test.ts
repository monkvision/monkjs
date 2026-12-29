jest.mock('@monkvision/sights', () => ({
  sights: {
    'test-sight-1': { id: 'test-sight-1', label: 'Test Sight 1' },
    'test-sight-2': { id: 'test-sight-2', label: 'Test Sight 2' },
    'test-sight-3': { id: 'test-sight-3', label: 'Test Sight 3' },
  },
}));

import { renderHook } from '@testing-library/react';
import { InspectionComplianceStatus, TaskName, VehicleType } from '@monkvision/types';
import {
  useMissingAngleRecovery,
  UseMissingAngleRecoveryParams,
} from '../../../src/VideoCapture/hooks/useMissingAngleRecovery';

function createProps(
  overrides: Partial<UseMissingAngleRecoveryParams> = {},
): UseMissingAngleRecoveryParams {
  return {
    inspectionId: 'test-inspection-id',
    apiConfig: { apiDomain: 'test-api-domain', authToken: 'test-auth-token' } as any,
    lang: 'en',
    additionalTasks: [TaskName.INSPECTION_PDF],
    startTasksOnComplete: true,
    defaultVehicleType: VehicleType.SEDAN,
    missingAngleSights: { [VehicleType.SEDAN]: { rearLeft: 'test-sight-3' } },
    enableHybridVideo: false,
    photoCaptureConfig: null,
    complianceResult: undefined,
    isComplianceResultScreenActive: true,
    startTasks: jest.fn(),
    onMissingSightsPhotoCaptureComplete: jest.fn(),
    onNavigateToPhotoCapture: jest.fn(),
    ...overrides,
  };
}

describe('useMissingAngleRecovery hook', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should not resolve any missing sight when no compliance result is available', () => {
    const props = createProps({ complianceResult: undefined });
    const { result } = renderHook(useMissingAngleRecovery, { initialProps: props });

    expect(result.current.missingSights).toEqual([]);
    expect(result.current.missingSightsPhotoCaptureConfig).toBeNull();
    expect(props.startTasks).not.toHaveBeenCalled();
    expect(props.onNavigateToPhotoCapture).not.toHaveBeenCalled();
  });

  describe('non-hybrid mode', () => {
    it('should start the tasks directly when the video is compliant', () => {
      const props = createProps({
        enableHybridVideo: false,
        complianceResult: { status: InspectionComplianceStatus.COMPLIANT },
      });
      renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(props.startTasks).toHaveBeenCalled();
      expect(props.onNavigateToPhotoCapture).not.toHaveBeenCalled();
    });

    it('should start the tasks directly when the video is non-compliant but no sight can be resolved for the missing angles', () => {
      const props = createProps({
        enableHybridVideo: false,
        missingAngleSights: undefined,
        complianceResult: {
          status: InspectionComplianceStatus.NON_COMPLIANT,
          issues: {
            completeness: { coverageByAngle: [{ start: 90, end: 150, isCovered: false }] },
          },
        },
      });
      renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(props.startTasks).toHaveBeenCalled();
      expect(props.onNavigateToPhotoCapture).not.toHaveBeenCalled();
    });

    it('should navigate to a recovery PhotoCapture screen instead of starting the tasks when sights can be resolved for the missing angles', () => {
      const props = createProps({
        enableHybridVideo: false,
        complianceResult: {
          status: InspectionComplianceStatus.NON_COMPLIANT,
          issues: {
            completeness: { coverageByAngle: [{ start: 90, end: 150, isCovered: false }] },
          },
        },
      });
      const { result } = renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(props.startTasks).not.toHaveBeenCalled();
      expect(props.onNavigateToPhotoCapture).toHaveBeenCalled();
      expect(result.current.missingSightsPhotoCaptureConfig).toEqual(
        expect.objectContaining({
          inspectionId: props.inspectionId,
          apiConfig: props.apiConfig,
          lang: props.lang,
          additionalTasks: props.additionalTasks,
          startTasksOnComplete: props.startTasksOnComplete,
          sights: [expect.objectContaining({ id: 'test-sight-3' })],
          onComplete: props.onMissingSightsPhotoCaptureComplete,
        }),
      );
    });

    it('should not route the same compliance result again when the result screen is re-activated after recovery completes', () => {
      const complianceResult = {
        status: InspectionComplianceStatus.NON_COMPLIANT,
        issues: {
          completeness: { coverageByAngle: [{ start: 90, end: 150, isCovered: false }] },
        },
      };
      const props = createProps({ enableHybridVideo: false, complianceResult });
      const { rerender } = renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(props.onNavigateToPhotoCapture).toHaveBeenCalledTimes(1);

      // The recovery PhotoCapture screen completes and returns to the (still non-compliant) result screen.
      rerender({ ...props, isComplianceResultScreenActive: false });
      rerender({ ...props, isComplianceResultScreenActive: true });

      expect(props.onNavigateToPhotoCapture).toHaveBeenCalledTimes(1);
      expect(props.startTasks).not.toHaveBeenCalled();
    });

    it('should route a new compliance result even if a previous one was already handled', () => {
      const props = createProps({
        enableHybridVideo: false,
        complianceResult: {
          status: InspectionComplianceStatus.NON_COMPLIANT,
          issues: {
            completeness: { coverageByAngle: [{ start: 90, end: 150, isCovered: false }] },
          },
        },
      });
      const { rerender } = renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(props.onNavigateToPhotoCapture).toHaveBeenCalledTimes(1);

      rerender({
        ...props,
        complianceResult: { status: InspectionComplianceStatus.COMPLIANT },
      });

      expect(props.startTasks).toHaveBeenCalledTimes(1);
    });

    it('should not navigate or start tasks while the compliance result screen is not active yet', () => {
      const props = createProps({
        enableHybridVideo: false,
        isComplianceResultScreenActive: false,
        complianceResult: {
          status: InspectionComplianceStatus.NON_COMPLIANT,
          issues: {
            completeness: { coverageByAngle: [{ start: 90, end: 150, isCovered: false }] },
          },
        },
      });
      const { result, rerender } = renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(props.startTasks).not.toHaveBeenCalled();
      expect(props.onNavigateToPhotoCapture).not.toHaveBeenCalled();
      expect(result.current.missingSightsPhotoCaptureConfig).toBeNull();

      rerender({ ...props, isComplianceResultScreenActive: true });

      expect(props.onNavigateToPhotoCapture).toHaveBeenCalled();
    });
  });

  describe('hybrid mode', () => {
    it('should not navigate or start tasks, only expose the missing sights', () => {
      const props = createProps({
        enableHybridVideo: true,
        photoCaptureConfig: {
          inspectionId: 'test-inspection-id',
          apiConfig: {},
          sights: [],
        } as any,
        complianceResult: {
          status: InspectionComplianceStatus.NON_COMPLIANT,
          issues: {
            completeness: { coverageByAngle: [{ start: 90, end: 150, isCovered: false }] },
          },
        },
      });
      const { result } = renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(props.startTasks).not.toHaveBeenCalled();
      expect(props.onNavigateToPhotoCapture).not.toHaveBeenCalled();
      expect(result.current.missingSightsPhotoCaptureConfig).toBeNull();
      expect(result.current.missingSights).toEqual([
        expect.objectContaining({ id: 'test-sight-3' }),
      ]);
    });

    it('should not resolve any missing sight when the video is compliant', () => {
      const props = createProps({
        enableHybridVideo: true,
        photoCaptureConfig: {
          inspectionId: 'test-inspection-id',
          apiConfig: {},
          sights: [],
        } as any,
        complianceResult: { status: InspectionComplianceStatus.COMPLIANT },
      });
      const { result } = renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(result.current.missingSights).toEqual([]);
    });

    it('should not duplicate a missing sight already present in the PhotoCapture sight list', () => {
      const existingSight = { id: 'test-sight-3', label: 'Test Sight 3' };
      const props = createProps({
        enableHybridVideo: true,
        photoCaptureConfig: {
          inspectionId: 'test-inspection-id',
          apiConfig: {},
          sights: [existingSight],
        } as any,
        complianceResult: {
          status: InspectionComplianceStatus.NON_COMPLIANT,
          issues: {
            completeness: { coverageByAngle: [{ start: 90, end: 150, isCovered: false }] },
          },
        },
      });
      const { result } = renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(result.current.missingSights).toEqual([]);
    });

    it('should accumulate missing sights resolved from several compliance results', () => {
      const props = createProps({
        enableHybridVideo: true,
        photoCaptureConfig: {
          inspectionId: 'test-inspection-id',
          apiConfig: {},
          sights: [],
        } as any,
        missingAngleSights: {
          [VehicleType.SEDAN]: { rearLeft: 'test-sight-3', front: 'test-sight-1' },
        },
        complianceResult: {
          status: InspectionComplianceStatus.NON_COMPLIANT,
          issues: {
            completeness: { coverageByAngle: [{ start: 90, end: 150, isCovered: false }] },
          },
        },
      });
      const { result, rerender } = renderHook(useMissingAngleRecovery, { initialProps: props });

      expect(result.current.missingSights).toEqual([
        expect.objectContaining({ id: 'test-sight-3' }),
      ]);

      rerender({
        ...props,
        complianceResult: {
          status: InspectionComplianceStatus.NON_COMPLIANT,
          issues: {
            completeness: { coverageByAngle: [{ start: -30, end: 30, isCovered: false }] },
          },
        },
      });

      expect(result.current.missingSights).toEqual([
        expect.objectContaining({ id: 'test-sight-3' }),
        expect.objectContaining({ id: 'test-sight-1' }),
      ]);
    });
  });
});
