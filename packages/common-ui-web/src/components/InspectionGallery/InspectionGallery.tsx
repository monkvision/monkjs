import { i18nWrap, useI18nSync } from '@monkvision/common';
import { useMemo, useState } from 'react';
import { InspectionGalleryItem, InspectionGalleryProps } from './types';
import {
  useInspectionGalleryActions,
  useInspectionGalleryEmptyLabel,
  useInspectionGalleryItems,
  useInspectionGalleryStyles,
  useItemListFillers,
} from './hooks';
import { i18nInspectionGallery } from './i18n';
import {
  FILTERS_EXTRACT_BEAUTY_SHOTS,
  InspectionGalleryFilter,
  InspectionGalleryTopBar,
} from './InspectionGalleryTopBar';
import { InspectionGalleryItemCard } from './InspectionGalleryItemCard';
import { ImageDetailedView } from '../ImageDetailedView';

function getItemKey(item: InspectionGalleryItem): string {
  if (item.isAddDamage) {
    return 'item-add-damage';
  }
  if (!item.isTaken) {
    return item.sightId;
  }
  if (item.beautyShotCandidates) {
    return item.beautyShotCandidates.view;
  }
  return item.image.id;
}

/**
 * This component is used to display a gallery of pictures taken during an inspection. If this component is used
 * mid-capture, set the `captureMode` prop to `true` so that you'll enable features such as compliance errors, retakes
 * etc.
 */
export const InspectionGallery = i18nWrap(function InspectionGallery(
  props: InspectionGalleryProps,
) {
  useI18nSync(props.lang);
  const items = useInspectionGalleryItems(props);
  const [currentFilter, setCurrentFilter] = useState<InspectionGalleryFilter | null>(() =>
    props.enableBeautyShotExtraction ? FILTERS_EXTRACT_BEAUTY_SHOTS[1] : null,
  );
  const filteredItems = useMemo(
    () => (currentFilter ? items.filter(currentFilter.callback) : items),
    [items, currentFilter],
  );
  const { containerStyle, itemListStyle, itemStyle, fillerItemStyle, emptyStyle } =
    useInspectionGalleryStyles();
  const fillerCount = useItemListFillers(filteredItems.length);
  const emptyLabel = useInspectionGalleryEmptyLabel({
    captureMode: props.captureMode,
    isFilterActive: currentFilter !== null,
  });
  const blockingOptions =
    props.captureMode && typeof props.enableCompliance === 'object' ? props.enableCompliance : {};
  const {
    selectedImage,
    selectedBeautyShotCandidates,
    handleItemClick,
    handleCloseImageDetailedView,
    handleValidateNewBeautyShot,
    imageDetailedViewCaptureProps,
  } = useInspectionGalleryActions({
    inspectionId: props.inspectionId,
    apiConfig: props.apiConfig,
    captureMode: props.captureMode,
    onNavigateToCapture: props.captureMode ? props.onNavigateToCapture : undefined,
    mandatorySights: blockingOptions.mandatorySights,
    maxRetakes: blockingOptions.maxRetakes,
  });

  if (selectedImage) {
    return (
      <ImageDetailedView
        lang={props.lang}
        image={selectedImage}
        view={selectedBeautyShotCandidates?.view}
        alternativeImages={selectedBeautyShotCandidates?.candidates}
        showGalleryButton={true}
        onClose={handleCloseImageDetailedView}
        onNavigateToGallery={handleCloseImageDetailedView}
        onValidateAlternative={handleValidateNewBeautyShot}
        {...imageDetailedViewCaptureProps}
      />
    );
  }

  return (
    <div style={containerStyle}>
      <InspectionGalleryTopBar
        items={items}
        currentFilter={currentFilter}
        onUpdateFilter={(filter) => setCurrentFilter((c) => (c === filter ? null : filter))}
        showBackButton={props.showBackButton}
        onBack={props.onBack}
        captureMode={props.captureMode}
        onValidate={props.onValidate}
        onRerunTasks={props.onRerunTasks}
        allowSkipRetake={props.captureMode && !!props.allowSkipRetake}
        validateButtonLabel={props.validateButtonLabel}
        isInspectionCompleted={props.isInspectionCompleted}
        enableBeautyShotExtraction={props.enableBeautyShotExtraction}
        failedUploadsCount={props.failedUploadsCount}
        onResendFailedImages={props.onResendFailedImages}
        isResendingFailedImages={props.isResendingFailedImages}
      />
      <div style={itemListStyle}>
        {filteredItems.length === 0 && <div style={emptyStyle}>{emptyLabel}</div>}
        {filteredItems.map((item) => (
          <div style={itemStyle} key={getItemKey(item)}>
            <InspectionGalleryItemCard
              item={item}
              captureMode={props.captureMode}
              onClick={() => handleItemClick(item)}
            />
          </div>
        ))}
        {filteredItems.length > 0 &&
          Array.from(Array(fillerCount).keys()).map((key) => (
            <div style={fillerItemStyle} key={key} />
          ))}
      </div>
    </div>
  );
},
i18nInspectionGallery);
