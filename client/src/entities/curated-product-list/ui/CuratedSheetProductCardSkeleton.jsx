import "../../../shared/ui/Skeleton/skeleton.css";
import "./CuratedSheetProductCardSkeleton.css";

/**
 * @param {{ count?: number }} [props]
 */
export function CuratedSheetProductCardSkeletonGrid({ count = 9 }) {
  return (
    <ul
      className="curated-list-view-all-sheet__grid"
      role="list"
      aria-busy="true"
      aria-label="Загрузка товаров"
    >
      {Array.from({ length: count }, (_, index) => (
        <li
          key={`sheet-skel-${index}`}
          className="curated-list-view-all-sheet__grid-item"
        >
          <div className="curated-sheet-product-card-skeleton">
            <span className="iz-skeleton curated-sheet-product-card-skeleton__media" />
            <span className="iz-skeleton iz-skeleton_line curated-sheet-product-card-skeleton__price" />
            <span className="iz-skeleton iz-skeleton_line curated-sheet-product-card-skeleton__name" />
            <span className="iz-skeleton iz-skeleton_line curated-sheet-product-card-skeleton__name" />
            <span className="iz-skeleton iz-skeleton_line curated-sheet-product-card-skeleton__name curated-sheet-product-card-skeleton__name--short" />
          </div>
        </li>
      ))}
    </ul>
  );
}
