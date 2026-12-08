jest.mock('../../../src/components/DynamicSVG/hooks', () => ({
  useXMLParser: jest.fn(() => ({ children: [{ tagName: 'svg' }] })),
}));

jest.mock('../../../src/components/DynamicSVG/SVGElement.tsx', () => ({
  SVGElement: jest.fn(() => <></>),
}));

import { expectPropsOnChildMock } from '@monkvision/test-utils';
import { render } from '@testing-library/react';
import { useXMLParser } from '../../../src/components/DynamicSVG/hooks';
import { DynamicSVG, SVGElement } from '../../../src';

describe('DynamicSVG component', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const svg = 'test-svg';

  it('should call the useXMLParser hook with the proper props', () => {
    const { unmount } = render(<DynamicSVG svg={svg} />);

    expect(useXMLParser).toHaveBeenCalledWith(svg);
    unmount();
  });

  it('should throw if the first children of the XML doc is not an SVG component', () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const defaultImpl = () => ({ children: [{ tagName: 'svg' }] });
    (useXMLParser as jest.Mock).mockImplementation(
      () => ({ children: [{ tagName: 'path' }] } as unknown as Document),
    );

    let didThrow = false;
    try {
      render(<DynamicSVG svg={svg} />);
    } catch {
      didThrow = true;
    }
    expect(SVGElement).not.toHaveBeenCalled();
    const logged = consoleErrorSpy.mock.calls.flat().join(' ');
    expect(didThrow || logged.includes('Error')).toBe(true);
    consoleErrorSpy.mockRestore();
    (useXMLParser as jest.Mock).mockImplementation(defaultImpl as any);
  });

  it('should create an SVGElement component', () => {
    const { unmount } = render(<DynamicSVG svg={svg} />);

    expect(SVGElement).toHaveBeenCalled();
    unmount();
  });

  it('should pass the element to the SVGElement component', () => {
    const { unmount } = render(<DynamicSVG svg={svg} />);

    expectPropsOnChildMock(SVGElement, { element: (useXMLParser as jest.Mock)().children[0] });
    unmount();
  });

  it('should re-mount the SVGElement component when the SVG string changes', () => {
    const firstDoc = { children: [{ tagName: 'svg' }] };
    const secondDoc = { children: [{ tagName: 'svg' }] };
    (useXMLParser as jest.Mock).mockImplementation((value: string) =>
      value === svg ? firstDoc : secondDoc,
    );
    const mountSpy = jest.fn();
    (SVGElement as jest.Mock).mockImplementation(() => {
      const { useEffect } = jest.requireActual('react');
      useEffect(() => mountSpy(), []);
      return <></>;
    });

    const { rerender, unmount } = render(<DynamicSVG svg={svg} />);
    expect(mountSpy).toHaveBeenCalledTimes(1);
    rerender(<DynamicSVG svg={svg} width={10} />);
    expect(mountSpy).toHaveBeenCalledTimes(1);
    rerender(<DynamicSVG svg='other-svg' />);
    expect(mountSpy).toHaveBeenCalledTimes(2);

    (useXMLParser as jest.Mock).mockImplementation(() => ({ children: [{ tagName: 'svg' }] }));
    (SVGElement as jest.Mock).mockImplementation(() => <></>);
    unmount();
  });

  it('should pass down props to the SVGElement component', () => {
    const extraProps = { width: 300, height: 123345 };
    const { unmount } = render(<DynamicSVG svg={svg} {...extraProps} />);

    expectPropsOnChildMock(SVGElement, extraProps);
    unmount();
  });
});
