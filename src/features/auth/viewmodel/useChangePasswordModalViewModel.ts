import { useState } from 'react'
import { useChangePasswordForm } from '@/features/auth/viewmodel/useChangePasswordForm'
import { toast } from '@/shared/ui'

type UseChangePasswordModalViewModelOptions = {
  onClose: () => void
}

export function useChangePasswordModalViewModel({
  onClose,
}: UseChangePasswordModalViewModelOptions) {
  // 1. 훅
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false)
  const form = useChangePasswordForm({
    onSuccess: () => {
      toast.success('비밀번호가 변경되었습니다')
      onClose()
    },
  })

  // 3. 동작
  // X · ESC · 바깥 클릭 · 취소 버튼이 모두 여기로 온다. 입력한 내용이 있으면 먼저 확인한다
  const requestClose = () => {
    if (form.isDirty) {
      setIsDiscardConfirmOpen(true)
      return
    }
    onClose()
  }

  return {
    ...form,
    isDiscardConfirmOpen,
    requestClose,
    keepEditing: () => setIsDiscardConfirmOpen(false),
    discard: onClose,
  }
}
