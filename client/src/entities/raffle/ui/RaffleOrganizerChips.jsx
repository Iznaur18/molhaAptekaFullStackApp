import { resolveRaffleOrganizerDisplayName } from "@izibuy/shared-lib";

import { RAFFLE_PRODUCTS_PAGE_UI } from "../../../shared/config/appUiCopy.js";

import "./RaffleOrganizerChips.css";

/**
 * @param {{
 *   raffles: Array<{ _id?: string; seller?: { userName?: string | null } | null }>;
 *   activeRaffleId: string;
 *   onSelectRaffleId: (raffleId: string) => void;
 * }} props
 */
export function RaffleOrganizerChips({ raffles, activeRaffleId, onSelectRaffleId }) {
  if (!Array.isArray(raffles) || raffles.length === 0) {
    return null;
  }

  return (
    <div
      className="raffle-organizer-chips"
      role="tablist"
      aria-label={RAFFLE_PRODUCTS_PAGE_UI.ORGANIZERS_ARIA}
    >
      {raffles.map((raffle) => {
        const raffleId = raffle?._id != null ? String(raffle._id) : "";
        if (!raffleId) {
          return null;
        }
        const label =
          resolveRaffleOrganizerDisplayName(raffle) ??
          RAFFLE_PRODUCTS_PAGE_UI.ORGANIZER_FALLBACK;
        const isActive = raffleId === String(activeRaffleId);
        return (
          <button
            key={raffleId}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={RAFFLE_PRODUCTS_PAGE_UI.OPEN_ORGANIZER_RAFFLE_ARIA(label)}
            className={[
              "raffle-organizer-chips__chip",
              isActive ? "raffle-organizer-chips__chip_active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => {
              if (isActive) {
                return;
              }
              onSelectRaffleId(raffleId);
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
