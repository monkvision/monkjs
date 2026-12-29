jest.mock('../../../../src/VideoCapture/utils', () => ({
  getCoverageSectorLabelKey: jest.fn(),
}));

import { useTranslation } from 'react-i18next';
import { renderHook } from '@testing-library/react';
import { LoadingState } from '@monkvision/common';
import { InspectionComplianceStatus } from '@monkvision/types';
import { useVideoCaptureComplianceResultView } from '../../../../src/VideoCapture/VideoCaptureComplianceResult/hooks';
import { getCoverageSectorLabelKey } from '../../../../src/VideoCapture/utils';

function createProps() {
  return {
    result: { status: InspectionComplianceStatus.COMPLIANT },
    startTasksLoading: { isLoading: false, error: null } as LoadingState,
  };
}

describe('useVideoCaptureComplianceResultView hook', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return a success icon and the compliant message when the result is compliant', () => {
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const { result } = renderHook(useVideoCaptureComplianceResultView, {
      initialProps: createProps(),
    });

    expect(result.current.icon).toEqual('check-circle');
    expect(result.current.color).toEqual('success');
    expect(tMock).toHaveBeenCalledWith('video.compliance.result.compliant');
  });

  it('should return a caution icon and the unknown message when the result status is unknown', () => {
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const props = { ...createProps(), result: { status: InspectionComplianceStatus.UNKNOWN } };
    const { result } = renderHook(useVideoCaptureComplianceResultView, { initialProps: props });

    expect(result.current.icon).toEqual('warning-outline');
    expect(result.current.color).toEqual('caution');
    expect(tMock).toHaveBeenCalledWith('video.compliance.result.unknown');
  });

  it('should return an alert icon and the list of missing sectors when the result is non-compliant', () => {
    (getCoverageSectorLabelKey as jest.Mock).mockImplementation(
      (sector) => `video.compliance.sectors.${sector.start}`,
    );
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const props = {
      ...createProps(),
      result: {
        status: InspectionComplianceStatus.NON_COMPLIANT,
        issues: {
          completeness: {
            coverageByAngle: [
              { start: 0, end: 60, isCovered: true },
              { start: 60, end: 120, isCovered: false },
              { start: 120, end: 180, isCovered: false },
            ],
          },
        },
      },
    };
    const { result } = renderHook(useVideoCaptureComplianceResultView, { initialProps: props });

    expect(result.current.icon).toEqual('error-outline');
    expect(result.current.color).toEqual('alert');
    expect(tMock).toHaveBeenCalledWith('video.compliance.result.nonCompliant', {
      sectors: 'video.compliance.sectors.60, video.compliance.sectors.120',
    });
  });

  it('should skip sectors that could not be mapped to a known direction when listing missing sectors', () => {
    (getCoverageSectorLabelKey as jest.Mock).mockReturnValue(undefined);
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const props = {
      ...createProps(),
      result: {
        status: InspectionComplianceStatus.NON_COMPLIANT,
        issues: {
          completeness: { coverageByAngle: [{ start: 0, end: 45, isCovered: false }] },
        },
      },
    };
    renderHook(useVideoCaptureComplianceResultView, { initialProps: props });

    expect(tMock).toHaveBeenCalledWith('video.compliance.result.nonCompliant', { sectors: '' });
  });

  it('should return hasTaskError true when startTasksLoading has an error', () => {
    const props = {
      ...createProps(),
      startTasksLoading: { isLoading: false, error: 'error' } as LoadingState,
    };
    const { result } = renderHook(useVideoCaptureComplianceResultView, { initialProps: props });

    expect(result.current.hasTaskError).toBe(true);
  });

  it('should return hasTaskError false when startTasksLoading has no error', () => {
    const { result } = renderHook(useVideoCaptureComplianceResultView, {
      initialProps: createProps(),
    });

    expect(result.current.hasTaskError).toBe(false);
  });
});
