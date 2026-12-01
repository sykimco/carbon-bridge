import { useQuery } from '@tanstack/react-query';
import { getChatMessages, getChatRoom } from './chatApi';

export const chatKeys = {
  room: (id: number) => ['chat', 'room', id] as const,
  messages: (id: number) => ['chat', 'messages', id] as const,
};

export function useChatRoom(id: number) {
  return useQuery({
    queryKey: chatKeys.room(id),
    queryFn: () => getChatRoom(id),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
}

export function useChatMessages(id: number, enabled: boolean) {
  return useQuery({
    queryKey: chatKeys.messages(id),
    queryFn: () => getChatMessages(id),
    enabled,
  });
}