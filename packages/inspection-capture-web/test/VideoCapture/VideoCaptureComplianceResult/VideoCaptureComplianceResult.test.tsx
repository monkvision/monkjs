jest.mock('../../../src/VideoCapture/VideoCapturePageLayout', () => ({
  VideoCapturePageLayout: jest.fn(({ children }) => <>{children}</>),
}));
jest.mock('../../../src/VideoCapture/VideoCaptureComplianceResult/hooks', () => ({
  useVideoCaptureComplianceResultView: jest.fn(() => ({
    icon: 'check-circle',
    color: 'success',
    message: 'test-message',
    hasTaskError: false,
  })),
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
import { useVideoCaptureComplianceResultView } from '../../../src/VideoCapture/VideoCaptureComplianceResult/hooks';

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

  it('should pass the result and startTasksLoading to useVideoCaptureComplianceResultView', () => {
    const props = createProps();
    render(<VideoCaptureComplianceResult {...props} />);

    expect(useVideoCaptureComplianceResultView).toHaveBeenCalledWith({
      result: props.result,
      startTasksLoading: props.startTasksLoading,
    });
  });

  it('should display the icon and message given by useVideoCaptureComplianceResultView', () => {
    (useVideoCaptureComplianceResultView as jest.Mock).mockReturnValue({
      icon: 'check-circle',
      color: 'success',
      message: 'test-compliant-message',
      hasTaskError: false,
    });
    const tMock = jest.fn((key: string) => key);
    (useTranslation as jest.Mock).mockImplementationOnce(() => ({ t: tMock }));
    const { unmount, getByText } = render(<VideoCaptureComplianceResult {...createProps()} />);

    expectPropsOnChildMock(Icon, { icon: 'check-circle', primaryColor: 'success' });
    expect(getByText('test-compliant-message')).toBeDefined();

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
    (useVideoCaptureComplianceResultView as jest.Mock).mockReturnValue({
      icon: 'check-circle',
      color: 'success',
      message: 'test-message',
      hasTaskError: true,
    });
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
