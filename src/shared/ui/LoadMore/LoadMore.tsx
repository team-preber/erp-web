import { LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/shared/ui/Button/Button'
import styles from './LoadMore.module.css'

type LoadMoreProps = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isError: boolean
  hasItems: boolean
  onLoadMore: () => void
}

// 무한 스크롤 (상세 페이지, 모달)
export function LoadMore({
  hasNextPage,
  isFetchingNextPage,
  isError,
  hasItems,
  onLoadMore,
}: LoadMoreProps) {
  // 1. 훅
  const [sentinel, setSentinel] = useState<HTMLDivElement | null>(null)
  const canLoad = hasNextPage && !isFetchingNextPage && !isError

  // 끝이 화면에 들어오면 다음 묶음을 부른다
  // 불러온 뒤에도 끝이 보이면 한 번 더 부른다
  useEffect(() => {
    if (!sentinel || !canLoad) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onLoadMore()
      },
      { rootMargin: '0px 0px 80px 0px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [sentinel, canLoad, onLoadMore])

  // 5. JSX
  return (
    <div ref={setSentinel} className={styles.loadMore}>
      {isFetchingNextPage && (
        <p className={styles.message}>
          <LoaderCircle className={styles.spinner} aria-hidden />
          불러오는 중…
        </p>
      )}
      {isError && (
        <div className={styles.message} role="alert">
          더 불러오지 못했습니다
          <Button type="button" variant="secondary" onClick={onLoadMore}>
            다시 시도
          </Button>
        </div>
      )}
      {!hasNextPage && !isFetchingNextPage && !isError && hasItems && (
        <p className={styles.last}>마지막 항목입니다</p>
      )}
    </div>
  )
}
