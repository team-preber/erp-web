import type { AnyHandler } from 'msw'
import { authHandlers } from '@/mocks/handlers/auth'
import { itemHandlers } from '@/mocks/handlers/items'
import { stockMovementHandlers } from '@/mocks/handlers/stockMovements'
import { stockHandlers } from '@/mocks/handlers/stocks'
import { userHandlers } from '@/mocks/handlers/users'
import { warehouseHandlers } from '@/mocks/handlers/warehouses'

export const handlers: AnyHandler[] = [
  ...authHandlers,
  ...itemHandlers,
  ...warehouseHandlers,
  ...stockHandlers,
  ...stockMovementHandlers,
  ...userHandlers,
]
