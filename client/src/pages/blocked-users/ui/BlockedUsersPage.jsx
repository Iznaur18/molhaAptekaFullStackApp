import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchMyBlockedUsers } from "../../../entities/user-block/api/fetchMyBlockedUsers.js";
import { unblockUser } from "../../../entities/user-block/api/unblockUser.js";
import { BLOCKED_USERS_PAGE_UI } from "../../../shared/config/appUiCopy.js";

import "./BlockedUsersPage.css";

/**
 * @param {{
 *   isAuthorized: boolean;
 *   onRequestLogin: () => void;
 *   onUserClick?: (userId: string) => void;
 * }} props
 */
export function BlockedUsersPage({ isAuthorized, onRequestLogin, onUserClick }) {
  const queryClient = useQueryClient();
  const listQuery = useQuery({
    queryKey: ["blocked-users", "me"],
    enabled: isAuthorized,
    queryFn: fetchMyBlockedUsers,
  });
  const unblockMutation = useMutation({
    mutationFn: (userId) => unblockUser(userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["blocked-users", "me"] });
    },
  });

  if (!isAuthorized) {
    return (
      <div className="blocked-users-page">
        <p className="blocked-users-page__state">{BLOCKED_USERS_PAGE_UI.LOGIN}</p>
        <button
          type="button"
          className="app-btn app-btn--primary"
          onClick={onRequestLogin}
        >
          {BLOCKED_USERS_PAGE_UI.LOGIN_ACTION}
        </button>
      </div>
    );
  }

  if (listQuery.isPending) {
    return <p className="blocked-users-page__state">{BLOCKED_USERS_PAGE_UI.LOADING}</p>;
  }

  if (listQuery.error) {
    return (
      <p
        className="blocked-users-page__state blocked-users-page__state_error"
        role="alert"
      >
        {listQuery.error instanceof Error
          ? listQuery.error.message
          : BLOCKED_USERS_PAGE_UI.LOAD_ERROR}
      </p>
    );
  }

  const users = listQuery.data?.users ?? [];

  return (
    <div className="blocked-users-page">
      <h2 className="blocked-users-page__title">{BLOCKED_USERS_PAGE_UI.TITLE}</h2>
      {users.length === 0 ? (
        <p className="blocked-users-page__state">{BLOCKED_USERS_PAGE_UI.EMPTY}</p>
      ) : (
        <ul className="blocked-users-page__list">
          {users.map((user) => (
            <li key={String(user._id)} className="blocked-users-page__row">
              <button
                type="button"
                className="blocked-users-page__name"
                onClick={() => onUserClick?.(String(user._id))}
              >
                {user.userName || BLOCKED_USERS_PAGE_UI.UNKNOWN_USER}
              </button>
              <button
                type="button"
                className="app-btn app-btn--outline"
                disabled={unblockMutation.isPending}
                onClick={() => unblockMutation.mutate(String(user._id))}
              >
                {BLOCKED_USERS_PAGE_UI.UNBLOCK}
              </button>
            </li>
          ))}
        </ul>
      )}
      {unblockMutation.error ? (
        <p
          className="blocked-users-page__state blocked-users-page__state_error"
          role="alert"
        >
          {unblockMutation.error instanceof Error
            ? unblockMutation.error.message
            : BLOCKED_USERS_PAGE_UI.UNBLOCK_ERROR}
        </p>
      ) : null}
    </div>
  );
}
