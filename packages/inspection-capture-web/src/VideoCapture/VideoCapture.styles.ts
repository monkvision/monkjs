import { Styles } from '@monkvision/types';
import { useMonkTheme } from '@monkvision/common';

export const styles: Styles = {
  container: {
    height: '100%',
    width: '100%',
  },
  complianceCheckOverlay: {
    position: 'fixed',
    inset: '0 0 0 0',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    zIndex: 10,
  },
};

export function useVideoCaptureStyles() {
  const { palette } = useMonkTheme();

  return {
    complianceCheckOverlayStyle: {
      ...styles['complianceCheckOverlay'],
      backgroundColor: palette.background.dark,
    },
    complianceCheckLabelStyle: {
      color: palette.text.white,
    },
  };
}
