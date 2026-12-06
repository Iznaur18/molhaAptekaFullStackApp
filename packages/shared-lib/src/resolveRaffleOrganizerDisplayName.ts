/** Имя организатора розыгрыша из public payload (`seller.userName`). */
export function resolveRaffleOrganizerDisplayName(
  raffle:
    | {
        seller?: { userName?: string | null } | null;
      }
    | null
    | undefined,
): string | null {
  const raw = raffle?.seller?.userName;
  if (typeof raw !== "string") {
    return null;
  }
  const name = raw.trim();
  return name.length > 0 ? name : null;
}
