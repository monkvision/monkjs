import { renderHook, act } from '@testing-library/react';
import { useInspectionPoll } from '@monkvision/network';
import { InspectionComplianceStatus, MonkState, ProgressStatus, TaskName } from '@monkvision/types';
import {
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
