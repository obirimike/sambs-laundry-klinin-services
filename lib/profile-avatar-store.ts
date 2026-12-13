export type ProfileAvatarData = {
  avatarUrl: string | null;
  avatarEmoji: string | null;
  avatarBg: string | null;
};

const avatarUpdates = new Map<string, ProfileAvatarData>();
const listeners = new Map<string, Set<() => void>>();

export function subscribeToProfileAvatar(
  userId: string,
  listener: () => void
): () => void {
  let userListeners = listeners.get(userId);
  if (!userListeners) {
    userListeners = new Set();
    listeners.set(userId, userListeners);
  }
  userListeners.add(listener);

  return () => {
    userListeners?.delete(listener);
    if (userListeners?.size === 0) {
      listeners.delete(userId);
    }
  };
}

export function getProfileAvatarUpdate(
  userId: string
): ProfileAvatarData | null {
  return avatarUpdates.get(userId) ?? null;
}

export function publishProfileAvatarUpdate(
  userId: string,
  avatar: ProfileAvatarData
): void {
  const previous = avatarUpdates.get(userId);
  if (
    previous?.avatarUrl === avatar.avatarUrl &&
    previous.avatarEmoji === avatar.avatarEmoji &&
    previous.avatarBg === avatar.avatarBg
  ) {
    return;
  }

  avatarUpdates.set(userId, avatar);
  listeners.get(userId)?.forEach((listener) => listener());
}
