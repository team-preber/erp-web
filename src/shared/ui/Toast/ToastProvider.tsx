import { Toast } from '@base-ui/react'
import { toastManager } from '@/shared/ui/Toast/toast.ts'
import styles from './Toast.module.css'
import clsx from 'clsx'
import { CircleAlert, CircleCheck, X } from 'lucide-react'

type ToastProviderProps = {
  children: React.ReactNode
}

//앱 전체 감싸서 우측 상단에 토스트를 쌓아 보여준다
export const ToastProvider = ({ children }: ToastProviderProps) => {
  return (
    <Toast.Provider toastManager={toastManager} limit={3}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className={styles.viewport}>
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  )
}

function ToastList() {
  const { toasts } = Toast.useToastManager()

  return toasts.map((item) => {
    const isError = item.type === 'error'

    return (
      <Toast.Root
        toast={item}
        key={item.id}
        className={clsx(styles.toast, isError && styles.error)}
      >
        {isError ? (
          <CircleAlert className={styles.icon} aria-hidden />
        ) : (
          <CircleCheck className={styles.icon} aria-hidden />
        )}
        {/* children을 비우면 add()에 넘긴 title을 그대로 보여 준다 */}
        <Toast.Title className={styles.title} />
        <Toast.Close className={styles.cloas} aria-label={'닫기'}>
          <X aria-hidden />
        </Toast.Close>
      </Toast.Root>
    )
  })
}
