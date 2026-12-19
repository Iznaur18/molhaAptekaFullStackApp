import { useCallback, useEffect, useMemo, useState } from "react";
import { ShoppingBag, Users } from "lucide-react";

import { buildFeaturedRaffleProgress } from "../../../entities/raffle/lib/buildFeaturedRaffleProgressLabel.js";
import { canSellerEditRaffle } from "../../../entities/raffle/lib/canSellerEditRaffle.js";
import { useRaffleMutations } from "../../../entities/raffle/model/useRaffleMutations.js";
import { useRaffleByIdQuery } from "../../../entities/raffle/model/useRaffleByIdQuery.js";
import { useRaffleProductsQuery } from "../../../entities/raffle/model/useRaffleProductsQuery.js";
import { useFeaturedRafflesQuery } from "../../../entities/raffle/model/useFeaturedRafflesQuery.js";
import { FeaturedRaffleWinnerCard } from "../../../entities/raffle/ui/FeaturedRaffleWinnerCard.jsx";
import { RaffleManageActions } from "../../../entities/raffle/ui/RaffleManageActions.jsx";
import { RaffleOrganizerChips } from "../../../entities/raffle/ui/RaffleOrganizerChips.jsx";
import { RaffleParticipantsSheet } from "../../../entities/raffle/ui/RaffleParticipantsSheet.jsx";
import { RafflePrizeMedia } from "../../../entities/raffle/ui/RafflePrizeMedia.jsx";
import { HomeCatalogGrid } from "../../../widgets/catalog-product-grid/ui/HomeCatalogGrid.jsx";
import {
  API_CLIENT_UI,
  RAFFLE_FEATURED_BANNER_UI,
  RAFFLE_MANAGE_UI,
  RAFFLE_PRODUCTS_PAGE_UI,
} from "../../../shared/config/appUiCopy.js";

import { RaffleProductsPageSkeleton } from "./RaffleProductsPageSkeleton.jsx";

import "./RaffleProductsPage.css";

/**
 * @param {{
 *   raffleId: string;
 *   isAuthorized: boolean;
 *   canModerateProducts: boolean;
 *   currentUserId?: string | null;
 *   onRequestLoginAddToCart: () => void;
 *   onSellerNameClick: (userId: string) => void;
 *   onOpenProductDetails: (product: import('../../../entities/product/model/types.js').ProductFromApi) => void;
 *   setRaffleModal: (next: any) => void;
 *   refreshRaffleSurfaces: () => void | Promise<void>;
 * }} props
 */
export function RaffleProductsPage({
  raffleId,
  isAuthorized,
  canModerateProducts,
  currentUserId = null,
  onRequestLoginAddToCart,
  onSellerNameClick,
  onOpenProductDetails,
  setRaffleModal,
  refreshRaffleSurfaces,
}) {
  const [activeRaffleId, setActiveRaffleId] = useState(raffleId);
  useEffect(() => {
    setActiveRaffleId(raffleId);
  }, [raffleId]);

  const featuredRafflesQuery = useFeaturedRafflesQuery({ enabled: true });
  const featuredRaffles = featuredRafflesQuery.data ?? [];

  const raffleQuery = useRaffleByIdQuery({ raffleId: activeRaffleId });
  const productsQuery = useRaffleProductsQuery({ raffleId: activeRaffleId });

  const raffle = raffleQuery.data ?? null;
  const products = productsQuery.data?.products ?? [];
  const isLoading = raffleQuery.isPending || productsQuery.isPending;
  const queryError = raffleQuery.error ?? productsQuery.error;
  const error =
    queryError instanceof Error
      ? queryError.message
      : API_CLIENT_UI.FETCH_RAFFLE_PRODUCTS_FALLBACK;
  const phase = isLoading ? "loading" : queryError ? "error" : "success";
  const progressUi = useMemo(
    () => (raffle ? buildFeaturedRaffleProgress(raffle) : null),
    [raffle],
  );

  const { deleteMyMutation, deleteStaffMutation, pauseMyMutation } =
    useRaffleMutations();
  const actionsBusy =
    deleteMyMutation.isPending ||
    deleteStaffMutation.isPending ||
    pauseMyMutation.isPending;

  const isOwner =
    currentUserId != null && raffle?.sellerId != null
      ? String(raffle.sellerId) === String(currentUserId)
      : false;

  const canManage = Boolean(raffle) && (isOwner || canModerateProducts);
  const showEdit = isOwner ? canSellerEditRaffle(raffle) : canModerateProducts;
  const showDelete = canManage;
  const showPause = isOwner && raffle?.status === "active";

  const handleEditRaffle = () => {
    if (!raffle) {
      return;
    }
    setRaffleModal({
      mode: "edit",
      raffle,
      useStaffApi: canModerateProducts && !isOwner,
    });
  };

  const handleDeleteRaffle = async () => {
    if (!raffle?._id) {
      return;
    }
    const confirmMessage = isOwner
      ? RAFFLE_MANAGE_UI.DELETE_CONFIRM_OWNER
      : RAFFLE_MANAGE_UI.DELETE_CONFIRM_STAFF;
    if (!window.confirm(confirmMessage)) {
      return;
    }
    try {
      if (isOwner) {
        await deleteMyMutation.mutateAsync(String(raffle._id));
      } else {
        await deleteStaffMutation.mutateAsync(String(raffle._id));
      }
      await refreshRaffleSurfaces();
    } catch (e) {
      // eslint-disable-next-line no-alert
      window.alert(
        e instanceof Error ? e.message : API_CLIENT_UI.DELETE_RAFFLE_FALLBACK,
      );
    }
  };

  const handlePauseRaffle = async () => {
    if (!raffle?._id) {
      return;
    }
    try {
      await pauseMyMutation.mutateAsync(String(raffle._id));
      await refreshRaffleSurfaces();
    } catch (e) {
      // eslint-disable-next-line no-alert
      window.alert(
        e instanceof Error ? e.message : API_CLIENT_UI.PAUSE_RAFFLE_FALLBACK,
      );
    }
  };

  const summaryHeaderContent = (
    <div className="raffle-products-page__copy">
      <p className="raffle-products-page__eyebrow">{RAFFLE_PRODUCTS_PAGE_UI.EYEBROW}</p>
      <h2 className="raffle-products-page__title">
        {raffle?.title ?? RAFFLE_PRODUCTS_PAGE_UI.TITLE}
      </h2>
      {raffle?.description?.trim() ? (
        <p className="raffle-products-page__header-description">
          {raffle.description.trim()}
        </p>
      ) : null}
      {canManage && raffle ? (
        <div className="raffle-products-page__manage">
          <RaffleManageActions
            showEdit={showEdit}
            showDelete={showDelete}
            showPause={showPause}
            onEdit={handleEditRaffle}
            onDelete={handleDeleteRaffle}
            onPause={handlePauseRaffle}
            busy={actionsBusy}
          />
        </div>
      ) : null}
    </div>
  );

  const organizerRaffles = useMemo(() => {
    if (!featuredRaffles?.length) {
      return [];
    }
    return featuredRaffles;
  }, [featuredRaffles]);

  const [contentDirection, setContentDirection] = useState("forward");
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
  const closeParticipants = useCallback(() => setIsParticipantsOpen(false), []);

  const handleSelectOrganizerRaffle = useCallback(
    (nextId) => {
      const prevIndex = organizerRaffles.findIndex(
        (r) => String(r._id) === String(activeRaffleId),
      );
      const nextIndex = organizerRaffles.findIndex(
        (r) => String(r._id) === String(nextId),
      );
      setContentDirection(nextIndex < prevIndex ? "backward" : "forward");
      setActiveRaffleId(nextId);
    },
    [activeRaffleId, organizerRaffles],
  );

  if (phase === "loading") {
    return <RaffleProductsPageSkeleton />;
  }

  if (phase === "error") {
    return (
      <p
        className="raffle-products-page__state raffle-products-page__state_error"
        role="alert"
      >
        {error}
      </p>
    );
  }

  return (
    <div className="raffle-products-page">
      <div className="raffle-products-page__summary-layout">
        {organizerRaffles.length > 0 ? (
          <div className="raffle-products-page__organizer-chips">
            <RaffleOrganizerChips
              raffles={organizerRaffles}
              activeRaffleId={activeRaffleId}
              onSelectRaffleId={handleSelectOrganizerRaffle}
            />
          </div>
        ) : null}

        <div className="raffle-products-page__hero">
          <div className="raffle-products-page__media">
            {raffle ? (
              <RafflePrizeMedia
                raffle={raffle}
                className="raffle-products-page__media-el"
                autoplayVideo={true}
                showSoundToggle={true}
                blurVideoBackground={true}
              />
            ) : null}
          </div>

          <header className="raffle-products-page__header raffle-products-page__header_mobile">
            {summaryHeaderContent}
          </header>
        </div>

        {progressUi ? (
          <div
            key={`progress-${activeRaffleId}`}
            className={[
              "raffle-products-page__content-anim",
              "raffle-products-page__summary-side",
              contentDirection === "backward"
                ? "raffle-products-page__content-anim_backward"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <header className="raffle-products-page__header raffle-products-page__header_desktop">
              {summaryHeaderContent}
            </header>

            <section
              className="raffle-products-page__progress"
              aria-label={progressUi.label}
            >
              <div
                className={[
                  "raffle-products-page__progress-bar",
                  progressUi.isCompleted
                    ? "raffle-products-page__progress-bar_completed"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={progressUi.target}
                aria-valuenow={progressUi.progress}
              >
                <div
                  className={[
                    "raffle-products-page__progress-fill",
                    progressUi.isCompleted
                      ? "raffle-products-page__progress-fill_completed"
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={{ width: `${progressUi.percent}%` }}
                />
              </div>

              {progressUi.isCompleted &&
              (raffle?.winner?._id || raffle?.winners?.length) ? (
                <FeaturedRaffleWinnerCard
                  winner={raffle.winner}
                  winners={raffle.winners}
                />
              ) : null}

              <div className="raffle-products-page__stats">
                <div className="raffle-products-page__stat raffle-products-page__stat_accent">
                  <span
                    className="raffle-products-page__stat-icon"
                    aria-hidden="true"
                  >
                    <ShoppingBag size={18} strokeWidth={2.25} />
                  </span>
                  <span className="raffle-products-page__stat-body">
                    <span className="raffle-products-page__stat-label">
                      {RAFFLE_FEATURED_BANNER_UI.STAT_SOLD}
                    </span>
                    <strong className="raffle-products-page__stat-value">
                      {RAFFLE_FEATURED_BANNER_UI.STAT_SOLD_VALUE(
                        progressUi.progress,
                        progressUi.target,
                      )}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  className="raffle-products-page__stat raffle-products-page__stat_button"
                  aria-haspopup="dialog"
                  aria-label={RAFFLE_PRODUCTS_PAGE_UI.PARTICIPANTS_OPEN_ARIA(
                    progressUi.participantsCount,
                  )}
                  onClick={() => setIsParticipantsOpen(true)}
                >
                  <span
                    className="raffle-products-page__stat-icon"
                    aria-hidden="true"
                  >
                    <Users size={18} strokeWidth={2.25} />
                  </span>
                  <span className="raffle-products-page__stat-body">
                    <span className="raffle-products-page__stat-label">
                      {RAFFLE_FEATURED_BANNER_UI.STAT_PARTICIPANTS}
                    </span>
                    <strong className="raffle-products-page__stat-value">
                      {progressUi.participantsCount}
                    </strong>
                  </span>
                </button>
              </div>
            </section>

            {raffle?.description?.trim() ? (
              <p className="raffle-products-page__summary-description-desktop">
                {raffle.description.trim()}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {raffle?.description?.trim() ? (
        <p className="raffle-products-page__description raffle-products-page__description_desktop-hidden">
          {raffle.description.trim()}
        </p>
      ) : null}

      <div
        key={`products-${activeRaffleId}`}
        className={[
          "raffle-products-page__content-anim",
          "raffle-products-page__products-block",
          contentDirection === "backward"
            ? "raffle-products-page__content-anim_backward"
            : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {canManage && raffle ? (
          <div className="raffle-products-page__manage-desktop">
            <RaffleManageActions
              showEdit={showEdit}
              showDelete={showDelete}
              showPause={showPause}
              onEdit={handleEditRaffle}
              onDelete={handleDeleteRaffle}
              onPause={handlePauseRaffle}
              busy={actionsBusy}
            />
          </div>
        ) : null}

        <HomeCatalogGrid
          products={products}
          selectedProductCategory={null}
          hasQuery={false}
          isMineMode={false}
          deletingProductId={null}
          onSellerNameClick={onSellerNameClick}
          myProductsCatalogError=""
          onOpenProductDetails={onOpenProductDetails}
          togglingAvailabilityProductId={null}
          isAuthorized={isAuthorized}
          currentUserId={currentUserId}
          onRequestLoginAddToCart={onRequestLoginAddToCart}
          catalogSentinelRef={{ current: null }}
          catalogHasMore={false}
          isCatalogLoadingMore={false}
          catalogLoadMoreError={null}
          onRetryCatalogLoadMore={() => {}}
          highlightRaffleProducts
        />
      </div>

      <RaffleParticipantsSheet
        isOpen={isParticipantsOpen}
        raffleId={activeRaffleId}
        participantsCount={progressUi?.participantsCount ?? 0}
        onClose={closeParticipants}
      />
    </div>
  );
}
