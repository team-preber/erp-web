## 12. 코딩 · 협업 컨벤션

※ 파일 · 폴더 이름 규칙과 의존 규칙은 11. 디렉토리 구조, CSS 작성 규칙은 7-2. CSS Modules를 따른다. Git 규칙 중 ⑨ 브랜치 전략은 확정, ⑩ · ⑪은 백엔드를 포함한 팀 전체 합의 후 확정한다.

### ① 코드 포맷

- Prettier로 포맷을 통일한다. IDE에서 저장 시 자동 포맷되도록 설정한다
- 세미콜론은 쓰지 않는다
- 들여쓰기는 별도 규칙을 두지 않고 IDE 자동 정렬을 따른다
- IDE가 달라도 같은 결과가 나오도록 .editorconfig를 함께 둔다

```json
// .prettierrc
{
  "printWidth": 100,
  "semi": false,
  "singleQuote": true,
  "jsxSingleQuote": false,
  "trailingComma": "all",
  "arrowParens": "always",
  "endOfLine": "lf"
}
```

```ini
# .editorconfig
root = true

[*]
charset = utf-8
end_of_line = lf
trim_trailing_whitespace = true
```

### ② 네이밍

| 대상 | 규칙 | 예 |
| --- | --- | --- |
| 변수 · 함수 | camelCase | itemList, formatCurrency |
| 컴포넌트 · 타입 | PascalCase | ItemTable, SalesOrder |
| 상수 | UPPER_SNAKE_CASE | PAGE_SIZE, SO_STATUS_LABEL |
| boolean | is · has · can · should 접두어 | isPending, hasNext, canApprove |
| 이벤트 props | on + 동사 | onSearch, onRowClick |
| 이벤트 핸들러 (컴포넌트 내부) | handle + 동사 | handleSubmit, handleClose |
| ViewModel 동작 | 동사로 시작 | approve, search, openCreate, closeForm |
| 커스텀 훅 | use 접두어 | useListParams, useItemListViewModel |
| Props 타입 | {컴포넌트}Props | ItemTableProps |
| 서버 응답 · 요청 타입 | {이름}Dto · {이름}Request | ItemDto, CreateItemRequest |
| 화면용 도메인 모델 | 접미어 없이 | Item, SalesOrder |
| 폼 값 타입 | {폼}FormValues | ItemFormValues |
| query key 팩토리 | {도메인}Keys | itemKeys.list(params) |
| 환경변수 | VITE_ + UPPER_SNAKE_CASE | VITE_API_BASE_URL |

- 타입 이름에 I · T 접두어를 붙이지 않는다 (IItem ✕)
- 약어는 단어처럼 쓴다 (soNo, poNo, apiError / SONo ✕)
- 축약하지 않는다 (btn ✕ → button, idx ✕ → index). 단, 화면 ID · 도메인 약어(po · so · sku)는 허용

### ③ TypeScript

- strict 모드를 유지한다
- any 대신 unknown을 쓰고 타입을 좁혀서 사용한다
- 객체 타입 선언 방식(type · interface) 기준은 추후 결정한다
- enum을 쓰지 않는다. as const 객체 + 유니온 타입을 쓴다
- 타입 단언(as)과 non-null 단언(!)은 최소화한다. 사용 시 이유를 주석으로 남긴다 (main.tsx의 root 요소는 예외)
- 타입만 가져올 때는 import type을 쓴다
- export하는 Repository · API · 공통 함수는 반환 타입을 명시한다. 컴포넌트 · ViewModel은 추론에 맡긴다
- 서버의 null은 Repository에서 정리해, 화면 코드에 null · undefined 혼용이 퍼지지 않게 한다

```ts
// enum 대신
export const SO_STATUS = {
  REQUESTED: 'REQUESTED',
  APPROVED: 'APPROVED',
  SHIPPED: 'SHIPPED',
  RECEIVED: 'RECEIVED',
  REJECTED: 'REJECTED',
  CANCELED: 'CANCELED',
} as const
export type SoStatus = (typeof SO_STATUS)[keyof typeof SO_STATUS]
```

### ④ React 컴포넌트

- 함수 선언식 + named export를 쓴다 (export function ItemTable). default export는 쓰지 않는다 (Storybook meta 등 도구가 요구하는 경우만 예외)
- 한 파일에 공개 컴포넌트 하나. 그 파일에서만 쓰는 작은 하위 컴포넌트는 같은 파일에 둘 수 있다
- props는 함수 인자에서 구조 분해한다
- 컴포넌트 내부 순서: 훅 → 계산값 → 핸들러 → 조기 반환(로딩 · 에러 · 빈 상태) → JSX
- 조건부 렌더링: 하나면 &&(boolean만, 숫자 0 주의), 둘 중 하나면 삼항, 로딩 · 에러는 조기 반환
- 리스트 key는 비즈니스 ID를 쓴다 (sku, soNo). 배열 index는 쓰지 않는다
- useEffect는 최소화한다. 데이터 조회는 TanStack Query, 파생값은 렌더링 중 계산, 사용자 동작 처리는 이벤트 핸들러에서 한다
- useMemo · useCallback은 성능 문제를 확인한 경우에만 쓴다
- button에는 type을 반드시 적는다 (type="button" · type="submit")

```tsx
type ItemTableProps = {
  items: Item[]
  isLoading: boolean
  onRowClick: (sku: string) => void
}

export function ItemTable({ items, isLoading, onRowClick }: ItemTableProps) {
  // 1. 훅
  const [hoveredSku, setHoveredSku] = useState<string | null>(null)

  // 2. 계산값
  const isEmpty = !isLoading && items.length === 0

  // 3. 핸들러
  const handleRowClick = (sku: string) => onRowClick(sku)

  // 4. 조기 반환
  if (isLoading) return <Spinner />
  if (isEmpty) return <EmptyState message="조건에 맞는 부품이 없습니다" />

  // 5. JSX
  return (
    <Table>
      {items.map((item) => (
        <tr key={item.sku} onClick={() => handleRowClick(item.sku)} onMouseEnter={() => setHoveredSku(item.sku)}>
          ...
        </tr>
      ))}
    </Table>
  )
}
```

### ⑤ MVVM 작성 규칙

| 층 | 규칙 |
| --- | --- |
| Model (Repository) | 객체 리터럴로 함수를 묶는다 (export const itemRepository = { getList, getOne, create }). React 훅 · JSX를 쓰지 않는다 |
| Model (Query 훅) | use{동사}{대상} 이름 (useItems, useItem, useCreateItem, useApproveSalesOrder). mutation 성공 시 invalidate까지 여기서 처리한다 |
| ViewModel | 페이지 · 모달당 1개. JSX를 반환하지 않는다. 상태(명사 · is/can)와 동작(동사)을 담은 객체 하나를 반환한다 |
| View | const vm = use{화면}ViewModel() 한 줄로 시작한다. 렌더링 외 로직(조회 · 권한 판단 · 포맷 결정)을 넣지 않는다 |
| 하위 컴포넌트 | ViewModel을 직접 호출하지 않고 props로 받는다 (재사용 · Storybook 대상) |

### ⑥ import

- 모든 import는 @/ alias를 쓴다. 상위 경로(../)는 쓰지 않는다 (ESLint로 강제). 같은 폴더(./)는 허용한다
- @base-ui/react는 shared/ui 안에서만 import한다. 화면 코드는 @/shared/ui 래퍼를 쓴다 (ESLint로 강제)
- 의존 방향(features · shared에서 @/app import 금지, 도메인 간 index.ts 공개 API 사용 등)은 11. 디렉토리 구조의 의존 규칙을 따른다
- import 순서는 따로 정하지 않는다 (IDE 정렬 사용 가능)

### ⑦ 주석 · 로그

**주석**

- 주석은 "무엇"이 아니라 "왜"를 쓴다 (코드로 드러나지 않는 이유 · 정책 · 백엔드 합의 사항)
- TODO는 TODO(이름): 내용 형식으로 쓰고, 머지 전에 이슈로 옮기거나 처리한다
- shared의 함수 · 훅은 JSDoc 한 줄 설명을 단다

**로그**

| 용도 | 사용 | 커밋 |
| --- | --- | --- |
| 작업 중 임시 확인 | console.log | 작업 브랜치 커밋은 허용. develop 머지 전에 삭제한다 (PR 리뷰 [필수]) |
| 예상한 경고 · 오류 기록 | console.warn · console.error | 허용 |

- 로그 앞에 [화면 ID 또는 범위]를 붙인다 (console.log('[PO-02] lines', lines)). 개발자 도구 콘솔 필터로 찾기 쉽다
- 객체는 문자열로 이어 붙이지 않고 그대로 넘긴다 ('[PO-02]', lines ○ / '[PO-02] ' + JSON.stringify(lines) ✕). 배열은 console.table을 써도 된다
- access token · 비밀번호 등 인증 정보는 어떤 로그에도 출력하지 않는다
- 서버 데이터는 콘솔보다 TanStack Query Devtools, 컴포넌트 상태는 React DevTools로 먼저 확인한다
- ESLint no-console을 warn으로 두어(warn · error는 허용) 편집기에 표시되게 한다. 경고만 하고 커밋은 막지 않는다

```js
// eslint.config.js — src 규칙 객체의 rules에 추가
'no-console': ['warn', { allow: ['warn', 'error'] }],
```

### ⑧ 화면 문구

- 화면 문구는 한국어, 버튼은 짧은 동사형으로 쓴다 (저장 · 승인 · 거절 · 출고 처리)
- 확인 문구는 "~하시겠습니까?" 대신 결과를 설명한다 (예: "이 부품을 비활성화하면 새 발주에서 선택할 수 없습니다")
- 오류 메시지는 백엔드 message를 우선 표시하고, 없으면 공통 문구를 쓴다
- 날짜 · 숫자 · 금액은 공통 포맷 함수만 쓴다 (8. 보조 라이브러리)

### ⑨ Git 브랜치

| 브랜치 | 용도 | 병합 |
| --- | --- | --- |
| main | 마일스톤 게이트 · 발표 · 배포 기준. 항상 시연 가능한 상태 | develop에서만 병합 (게이트 · 발표 전) |
| develop | 통합 브랜치. 기능 브랜치가 모이는 곳 | 작업 브랜치 PR → Squash and merge |
| feat/ · fix/ · refactor/ · chore/ · docs/ | 작업 브랜치. develop에서 분기 | PR 후 삭제 |

- main · develop에는 직접 push하지 않는다. 모든 변경은 PR로 병합한다
- 브랜치 이름: {type}/ERP-{지라 작업번호}-{화면 ID 또는 범위}-{설명} (kebab-case)
  - feat/ERP-162-US-02-user-create, feat/ERP-120-SO-02-approve, fix/ERP-135-PO-03-receive-qty, chore/ERP-101-prettier-setup, refactor/ERP-140-shared-table
- 지라 작업번호는 브랜치 맨 앞(type/ 바로 뒤)에 둔다. 커밋 hook이 여기서 번호를 읽는다
- 프론트와 백엔드가 같은 저장소면 범위 앞에 fe- · be-를 붙인다 (feat/ERP-162-fe-US-02-user-create)

**지라 커밋 hook**

- 커밋하면 브랜치의 지라 번호를 메시지 앞에 자동으로 붙인다 (feat: US-02 사용자 등록 폼 추가 → [ERP-162] feat: US-02 사용자 등록 폼 추가)
- 브랜치에 ERP-숫자가 없으면(develop · main 등) 아무것도 붙이지 않는다. 메시지에 이미 ERP-숫자가 있으면 다시 붙이지 않는다
- 화면 ID(US-02 등)를 지라 번호로 잘못 읽지 않도록 ERP- 접두어만 인식한다
- hook은 git에 올라가지 않으므로 저장소를 받은 뒤 루트에서 한 번 설치한다

```bash
sh tools/git/install-jira-hook.sh
```

### ⑩ 커밋 메시지 (팀 합의 필요)

- 형식: {type}: {제목} — 괄호 scope는 쓰지 않는다. 앞의 [ERP-번호]는 hook이 붙이므로 직접 쓰지 않는다
- 제목은 한국어 50자 이내, 마침표 없이, "~ 추가 · 수정 · 삭제"처럼 끝낸다
- 본문은 필요할 때만, 무엇을 왜 바꿨는지 쓴다

| type | 용도 |
| --- | --- |
| feat | 기능 추가 |
| fix | 버그 수정 |
| refactor | 동작 변경 없는 구조 개선 |
| style | 코드 포맷 · 세미콜론 등 (CSS 변경은 feat · fix로) |
| docs | 문서 |
| test | 테스트 |
| chore | 설정 · 패키지 · 빌드 |

```text
feat: IM-01 부품 목록 검색 필터 추가
fix: SO-02 승인 후 대시보드 갱신 안 되는 문제 수정
refactor: Table 정렬 헤더 공통화
chore: Prettier 설정 추가
```

### ⑪ PR · 코드 리뷰 (팀 합의 필요)

- PR 단위는 화면 1개 또는 공통 기능 1개. 변경 400줄 이하를 권장한다
- PR 제목은 커밋 메시지 형식을 따른다
- 리뷰어는 다른 프론트 담당 1명. 승인 1개 후 머지한다
- 리뷰는 당일 처리를 원칙으로 한다
- 리뷰 코멘트에는 접두어를 붙인다: [필수] 머지 전 수정 / [제안] 반영 여부 자유 / [질문] 설명 요청
- 머지 전 확인: lint · 타입 검사 · 빌드 통과, MSW 또는 실제 API로 화면 동작 확인, 권한별(최소 본사 1 · 지점 1) 화면 확인

```markdown
<!-- .github/pull_request_template.md -->
## 작업 내용
- 

## 화면 ID
- 

## 스크린샷

## 확인 사항
- [ ] lint · 타입 검사 · 빌드 통과
- [ ] 권한별 화면 확인 (본사 · 지점)
- [ ] MSW / 실제 API 동작 확인
- [ ] 임시 console.log 삭제

## 관련 이슈
- 
```

### ⑫ 도구 정리

| 도구 | 역할 | 적용 시점 |
| --- | --- | --- |
| Prettier | 코드 포맷 | 저장 시 (IDE 설정) |
| ESLint | 코드 품질 · import 경로 제한 · console.log 경고 | 저장 시 (IDE 설정) · PR 전 npm run lint |
| TypeScript | 타입 검사 | PR 전 npm run build |
| .editorconfig | IDE 간 인코딩 · 줄바꿈 문자 · 줄 끝 공백 통일 | 항상 |
