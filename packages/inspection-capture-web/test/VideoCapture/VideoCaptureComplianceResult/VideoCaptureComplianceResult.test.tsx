jest.mock('../../../src/VideoCapture/VideoCapturePageLayout', () => ({
  VideoCapturePageLayout: jest.fn(({ children }) => <>{children}</>),
}));
jest.mock('../../../src/VideoCapture/hooks', () => ({
  getCoverageSectorLabelKey: jest.fn(),
}));

import { useTranslation } from 'react-i18next';
import { Icon, Spinner } from '@monkvision/common-ui-web';
import { expectPropsOnChildMock } from '@monkvision/test-utils';
import { render } from '@testing-library/react';
import { LoadingState } from '@monkvision/common';
import { InspectionComplianceStatus } from '@monkvision/types';
import {
  VideoCaptureComplianceResult,
  VideoCaptureComplianceResultProps,
} from '../../../src/VideoCapture/VideoCaptureComplianceResult';
import { VideoCapturePageLayout } from '../../../src/VideoCapture/VideoCapturePageLayout';
import { getCoverageSectorLabelKey } from '../../../src/VideoCapture/hooks';

function createProps(): VideoCaptureComplianceResultProps {
  return {
    inspectionId: 'test-inspection-id',
    isChecking: false,
    result: { status: InspectionComplianceStatus.COMPLIANT },
    startTasksLoading: { isLoading: false, error: null } as LoadingState,
    onContinue: jest.fn(),
  };
}

describe('VideoCaptureComplianceResult component', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should display a spinner and the checking label while isChecking is true', () => {
    const props = { ...createProps(), isChecking: true };
    const { unmount } = render(<VideoCaptureComplianceResult {...props} />);

    expectPropsOnChildMock(Spinner, { size: 60 });
    expectPropsOnChildMock(VideoCapturePageLayout, { showConfirmButton: false });
    expect(Icon).not.toHaveBeenCalled();

    unmount();
  });

  it('should display a spinner and the checking label when no result is available yet', () => {
    const props = { ...createProps(), isChecking: false, result: undefined };
    const { unmount } = render(<VideoCaptureComplianceResult {...props} />);

    expectPropsOnChildMock(Spinner, { size: 60 });
    expect(Icon).not.toHaveBeenCalled();

    unmount();
  });

  it('should display a success icon and the compliant message when the result is compliant', () => {
    const props = {
      ...createProps(),
      result: { status: InspectionComplianceStatus.COMPLIANT },
    };
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const { unmount } = render(<VideoCaptureComplianceResult {...props} />);

    expectPropsOnChildMock(Icon, { icon: 'check-circle', primaryColor: 'success' });
    expect(tMock).toHaveBeenCalledWith('video.compliance.result.compliant');

    unmount();
  });

  it('should display an unknown status icon and message when the result status is unknown', () => {
    const props = {
      ...createProps(),
      result: { status: InspectionComplianceStatus.UNKNOWN },
    };
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const { unmount } = render(<VideoCaptureComplianceResult {...props} />);

    expectPropsOnChildMock(Icon, { icon: 'warning-outline', primaryColor: 'caution' });
    expect(tMock).toHaveBeenCalledWith('video.compliance.result.unknown');

    unmount();
  });

  it('should display an alert icon and the list of missing sectors when the result is non-compliant', () => {
    (getCoverageSectorLabelKey as jest.Mock).mockImplementation(
      (sector) => `video.compliance.sectors.${sector.start}`,
    );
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
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const { unmount } = render(<VideoCaptureComplianceResult {...props} />);

    expectPropsOnChildMock(Icon, { icon: 'error-outline', primaryColor: 'alert' });
    expect(tMock).toHaveBeenCalledWith('video.compliance.result.nonCompliant', {
      sectors: 'video.compliance.sectors.60, video.compliance.sectors.120',
    });

    unmount();
  });

  it('should skip sectors that could not be mapped to a known direction when listing missing sectors', () => {
    (getCoverageSectorLabelKey as jest.Mock).mockReturnValue(undefined);
    const props = {
      ...createProps(),
      result: {
        status: InspectionComplianceStatus.NON_COMPLIANT,
        issues: {
          completeness: {
            coverageByAngle: [{ start: 0, end: 45, isCovered: false }],
          },
        },
      },
    };
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const { unmount } = render(<VideoCaptureComplianceResult {...props} />);

    expect(tMock).toHaveBeenCalledWith('video.compliance.result.nonCompliant', { sectors: '' });

    unmount();
  });

  it('should pass the continue callback to the confirm button', () => {
    const props = createProps();
    const { unmount } = render(<VideoCaptureComplianceResult {...props} />);

    expectPropsOnChildMock(VideoCapturePageLayout, {
      showConfirmButton: true,
      confirmButtonProps: expect.objectContaining({ onClick: props.onContinue }),
    });

    unmount();
  });

  it('should disable the confirm button while the inspection tasks are starting', () => {
    const props = {
      ...createProps(),
      startTasksLoading: { isLoading: true, error: null } as LoadingState,
    };
    const { unmount } = render(<VideoCaptureComplianceResult {...props} />);

    expectPropsOnChildMock(VideoCapturePageLayout, {
      confirmButtonProps: expect.objectContaining({ loading: true, disabled: true }),
    });

    unmount();
  });

  it('should display an error message instead of the result and disable the confirm button when the inspection tasks failed to start', () => {
    const props = {
      ...createProps(),
      startTasksLoading: { isLoading: false, error: 'error' } as LoadingState,
    };
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const { unmount } = render(<VideoCaptureComplianceResult {...props} />);

    expectPropsOnChildMock(Icon, { icon: 'error-outline', primaryColor: 'alert' });
    expect(tMock).toHaveBeenCalledWith('video.processing.error');
    expectPropsOnChildMock(VideoCapturePageLayout, {
      confirmButtonProps: expect.objectContaining({ disabled: true }),
    });

    unmount();
  });
});
