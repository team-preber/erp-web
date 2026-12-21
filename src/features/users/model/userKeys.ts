import type { UserListRequest } from '@/features/users/model/user.types'

export const userKeys = {
  all: ['users'] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  list: (request: UserListRequest) => [...userKeys.lists(), request] as const,
  details: () => [...userKeys.all, 'detail'] as const,
  detail: (userId: number) => [...userKeys.details(), userId] as const,
  loginHistories: (userId: number) => [...userKeys.all, 'loginHistories', userId] as const,
}
