import type { AnyHandler } from 'msw'
import { authHandlers } from '@/mocks/handlers/auth'
import { itemHandlers } from '@/mocks/handlers/items'

export const handlers: AnyHandler[] = [...authHandlers, ...itemHandlers]
