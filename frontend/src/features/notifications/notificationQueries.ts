import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getUnreadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  markRoomMessagesRead,
} from './notificationApi';

export const notificationKeys = {
  unread: ['notifications', 'unread'] as const,
};

export function useUnreadNotifications(enabled: boolean) {
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: getUnreadNotifications,
    enabled,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: notificationKeys.unread,
      }),
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: notificationKeys.unread,
      }),
  });
}

export function useMarkRoomMessagesRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      roomId,
      messageIds,
    }: {
      roomId: number;
      messageIds: number[];
    }) => markRoomMessagesRead(roomId, messageIds),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: notificationKeys.unread,
      }),
  });
}