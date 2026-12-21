export const authKeys = {
  all: ['auth'] as const,
  me: () => [...authKeys.all, 'me'] as const,
  myLoginHistories: () => [...authKeys.all, 'myLoginHistories'] as const,
}
