import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useMemo, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useWholesalePriceSheetAnimation } from "@/entities/product/model/useWholesalePriceSheetAnimation";
import type { ReceivedVoteItem } from "@/entities/user-vote-rating/api/fetchMyReceivedVotes";
import { useMyReceivedVotesInfiniteQuery } from "@/entities/user-vote-rating/model/useMyReceivedVotesInfiniteQuery";
import { pickUserProfilePhotoUrl } from "@/entities/user/lib/pickUserProfilePhotoUrl";
import { DEFAULT_USER_AVATAR_URL } from "@/entities/user/model/constants";
import { USER_RATING_VOTES_SHEET_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";
import { formatIntegerGroupRu } from "@/shared/lib/rubPriceInput";
import { useRegisterBlockingOverlay } from "@/shared/lib/useBlockingOverlayOccupancy";
import { useUserRatingVotesSheetStyles } from "@/shared/theme/userRatingVotesSheetStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";

type UserRatingVotesSheetProps = {
  visible: boolean;
  onClose: () => void;
};

const TABLET_BREAKPOINT = 641;
const SHEET_MAX_WIDTH_TABLET = 416; // 26rem

export const UserRatingVotesSheet = ({
  visible,
  onClose,
}: UserRatingVotesSheetProps) => {
  const router = useRouter();
  const styles = useUserRatingVotesSheetStyles();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const sheetMaxWidth =
    windowWidth >= TABLET_BREAKPOINT ? SHEET_MAX_WIDTH_TABLET : windowWidth;
  const sheetSlideDistance = useMemo(() => Dimensions.get("window").height, []);
  const { modalVisible, backdropAnimatedStyle, sheetAnimatedStyle } =
    useWholesalePriceSheetAnimation(visible, sheetSlideDistance);
  useRegisterBlockingOverlay(modalVisible);

  const votesQuery = useMyReceivedVotesInfiniteQuery({ enabled: modalVisible });
  const votes = useMemo(
    () => votesQuery.data?.pages.flatMap((page) => page.votes) ?? [],
    [votesQuery.data],
  );
  const summary = votesQuery.data?.pages[0]?.summary ?? {
    countVotes: 0,
    averageRating: 0,
  };

  const openVoter = (vote: ReceivedVoteItem) => {
    const userId = String(vote.voter?._id ?? "").trim();
    if (!userId) {
      return;
    }
    onClose();
    router.push(`/user/${userId}`);
  };

  if (!modalVisible) {
    return null;
  }

  let body: ReactNode;
  if (votesQuery.isPending) {
    body = (
      <View style={styles.state}>
        <ActivityIndicator />
        <Text style={styles.stateText}>{USER_RATING_VOTES_SHEET_UI.LOADING}</Text>
      </View>
    );
  } else if (votesQuery.isError) {
    body = (
      <View style={styles.state}>
        <Text style={styles.stateText}>
          {formatApiErrorMessage(votesQuery.error, USER_RATING_VOTES_SHEET_UI.EMPTY)}
        </Text>
        <AppButton
          label={USER_RATING_VOTES_SHEET_UI.RETRY}
          variant="secondary"
          onPress={() => votesQuery.refetch()}
        />
      </View>
    );
  } else if (votes.length === 0) {
    body = (
      <View style={styles.state}>
        <Text style={styles.stateText}>{USER_RATING_VOTES_SHEET_UI.EMPTY}</Text>
      </View>
    );
  } else {
    body = (
      <FlatList
        data={votes}
        keyExtractor={(item) => item.voteId}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
        renderItem={({ item, index }) => {
          const name =
            String(item.voter?.userName ?? "").trim() ||
            USER_RATING_VOTES_SHEET_UI.DELETED_USER;
          const canOpen = Boolean(String(item.voter?._id ?? "").trim());
          return (
            <Pressable
              style={[styles.row, index === 0 ? styles.rowFirst : null]}
              onPress={canOpen ? () => openVoter(item) : undefined}
              disabled={!canOpen}
              accessibilityRole={canOpen ? "button" : undefined}
              accessibilityLabel={
                canOpen ? USER_RATING_VOTES_SHEET_UI.OPEN_PROFILE_ARIA(name) : undefined
              }
            >
              <VoterAvatar url={item.voter?.userAvatarUrl ?? ""} />
              <Text
                style={[styles.name, !canOpen ? styles.nameDisabled : null]}
                numberOfLines={1}
              >
                {name}
              </Text>
              <Text
                style={styles.score}
                accessibilityLabel={USER_RATING_VOTES_SHEET_UI.SCORE_ARIA(item.score)}
              >
                {item.score}
              </Text>
            </Pressable>
          );
        }}
        ListFooterComponent={
          votesQuery.hasNextPage ? (
            <View style={styles.footer}>
              <AppButton
                label={USER_RATING_VOTES_SHEET_UI.LOAD_MORE}
                variant="secondary"
                onPress={() => votesQuery.fetchNextPage()}
                disabled={votesQuery.isFetchingNextPage}
              />
            </View>
          ) : null
        }
      />
    );
  }

  return (
    <Modal
      visible={modalVisible}
      animationType="none"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[StyleSheet.absoluteFillObject, backdropAnimatedStyle]}
          pointerEvents="none"
        >
          <ModalSheetGradientBackdrop />
        </Animated.View>
        <Pressable
          style={styles.dismiss}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={USER_RATING_VOTES_SHEET_UI.CLOSE}
        />
        <Animated.View
          style={[
            styles.sheet,
            sheetAnimatedStyle,
            { maxWidth: sheetMaxWidth },
          ]}
          accessibilityViewIsModal
        >
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text style={styles.title} accessibilityRole="header">
                {USER_RATING_VOTES_SHEET_UI.TITLE}
              </Text>
              <View style={styles.totalBadge}>
                <Text style={styles.totalText}>
                  {formatIntegerGroupRu(Number(summary.countVotes) || 0)}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" hitSlop={8}>
              <Text style={styles.close}>{USER_RATING_VOTES_SHEET_UI.CLOSE}</Text>
            </Pressable>
          </View>
          <Text style={styles.hint}>
            {USER_RATING_VOTES_SHEET_UI.SUMMARY(
              Number(summary.averageRating) || 0,
              Number(summary.countVotes) || 0,
            )}
          </Text>
          <View style={styles.body}>{body}</View>
        </Animated.View>
      </View>
    </Modal>
  );
};

function VoterAvatar({ url }: { url: string }) {
  const styles = useUserRatingVotesSheetStyles();
  const [failed, setFailed] = useState(false);
  const picked = pickUserProfilePhotoUrl({ userAvatarUrl: url });
  const src = !failed && picked ? picked : DEFAULT_USER_AVATAR_URL;
  return (
    <Image
      source={{ uri: src }}
      style={styles.avatar}
      contentFit="cover"
      onError={() => setFailed(true)}
    />
  );
}
