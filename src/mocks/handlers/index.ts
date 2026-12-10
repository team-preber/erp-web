import type { AnyHandler } from 'msw'
import { authHandlers } from '@/mocks/handlers/auth'
import { itemHandlers } from '@/mocks/handlers/items'
import { userHandlers } from '@/mocks/handlers/users'

export const handlers: AnyHandler[] = [...authHandlers, ...itemHandlers, ...userHandlers]
