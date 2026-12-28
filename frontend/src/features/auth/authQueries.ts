import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  checkBusiness,
  getCurrentUser,
  login,
  logout,
  signup,
  type AuthUser,
  type LoginRequest,
} from './authApi';

export const currentUserKey = ['auth', 'me'] as const;

export function useCurrentUser() {
  return useQuery({
    queryKey: currentUserKey,
    queryFn: getCurrentUser,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: LoginRequest) => login(request),
    onSuccess: (user: AuthUser) => {
      queryClient.setQueryData(currentUserKey, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear();
    },
  });
}

export function useSignup() {
  return useMutation({ mutationFn: signup });
}

export function useCheckBusiness() {
  return useMutation({ mutationFn: checkBusiness });
}
