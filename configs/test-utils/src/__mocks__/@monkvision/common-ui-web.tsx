const { iconNames, isForgivenNonCompliant } = jest.requireActual('@monkvision/common-ui-web');

export = {
  /* Actual exports */
  iconNames,
  isForgivenNonCompliant,

  /* Mocks */
  AuthGuard: jest.fn(() => <></>),
  BackdropDialog: jest.fn(() => <></>),
  Button: jest.fn(() => <></>),
  Checkbox: jest.fn(() => <></>),
  CreateInspection: jest.fn(() => <></>),
  DynamicSVG: jest.fn(() => <></>),
  Icon: jest.fn(() => <></>),
  ImageDetailedView: jest.fn(() => <></>),
  InspectionGallery: jest.fn(() => <></>),
  LiveConfigAppProvider: jest.fn(() => <></>),
  Login: jest.fn(() => <></>),
  RecordVideoButton: jest.fn(() => <></>),
  SightOverlay: jest.fn(() => <></>),
  Slider: jest.fn(() => <></>),
  Spinner: jest.fn(() => <></>),
  SVGElement: jest.fn(() => <></>),
  SwitchButton: jest.fn(() => <></>),
  TakePictureButton: jest.fn(() => <></>),
  TextField: jest.fn(() => <></>),
  VehicleDynamicWireframe: jest.fn(() => <></>),
  VehiclePartSelection: jest.fn(() => <></>),
  VehicleTypeAsset: jest.fn(() => <></>),
  VehicleTypeSelection: jest.fn(() => <></>),
  VehicleWalkaroundIndicator: jest.fn(() => <></>),
  VideoTutorial: jest.fn(() => <></>),
  useVehicleWalkaroundIndicatorState: jest.fn(() => ({
    coveredSegments: [],
  })),
};
