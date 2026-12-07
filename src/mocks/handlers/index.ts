import type { AnyHandler } from 'msw'
import { authHandlers } from '@/mocks/handlers/auth'

export const handlers: AnyHandler[] = [
  ...authHandlers,
  // ...itemHandlers (도메인 작업 시 추가)
]
