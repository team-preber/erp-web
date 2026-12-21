import { Toast } from '@base-ui/react'

type ToastType = 'success' | 'error'

export const toastManager = Toast.createToastManager()

const TOAST_TIMEOUT_MS = 3000

function show(type: ToastType, message: string) {
  toastManager.add({
    type: type,
    title: message,
    timeout: TOAST_TIMEOUT_MS,
    priority: type === 'error' ? 'high' : 'low',
  })
}

export const toast = {
  success: (message: string) => {
    show('success', message)
  },
  error: (message: string) => {
    show('error', message)
  },
}
