import type { AnyHandler } from 'msw'
import { authHandlers } from '@/mocks/handlers/auth'
import { dashboardHandlers } from '@/mocks/handlers/dashboard'
import { itemHandlers } from '@/mocks/handlers/items'
import { purchaseOrderHandlers } from '@/mocks/handlers/purchaseOrders'
import { salesOrderHandlers } from '@/mocks/handlers/salesOrders'
import { stockMovementHandlers } from '@/mocks/handlers/stockMovements'
import { stockHandlers } from '@/mocks/handlers/stocks'
import { userHandlers } from '@/mocks/handlers/users'
import { vendorHandlers } from '@/mocks/handlers/vendors'
import { warehouseHandlers } from '@/mocks/handlers/warehouses'

export const handlers: AnyHandler[] = [
  ...authHandlers,
  ...itemHandlers,
  ...warehouseHandlers,
  ...stockHandlers,
  ...stockMovementHandlers,
  ...userHandlers,
  ...vendorHandlers,
  ...purchaseOrderHandlers,
  ...salesOrderHandlers,
  ...dashboardHandlers,
]
