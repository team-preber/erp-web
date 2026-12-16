# HYUNDAI PartsEver — 프론트엔드 (erp-web)

현대 자동차 부품관리 시스템의 본사 · 지점 웹. React SPA이며 백엔드는 MSA(Spring)다. 프론트는 2명이 화면을 나눠 개발한다.

- 사용자에게는 항상 한국어로 답한다
- 요청한 범위만 수정한다
- 코드는 `docs/conventions.md`(코딩 · 협업 컨벤션)를 따른다

## 명령어

```bash
npm run dev      # 개발 서버 (.env.development: VITE_USE_MOCK=true → MSW 사용)
npm run build    # tsc -b + vite build (타입 검사 포함)
npm run lint     # ESLint
```

## 기술 스택

| 영역 | 선택 |
| --- | --- |
| 기반 | React 19 · TypeScript 6 (strict) · Vite 8 · React Compiler 켜짐 |
| 라우팅 | React Router v8 Data mode. 라우트 handle에 screenId · title · roles |
| 상태 | 서버 데이터 = TanStack Query, 인증 · 전역 UI = Zustand |
| HTTP | axios (shared/api/client.ts 인스턴스 하나) |
| 폼 | React Hook Form + Zod |
| UI | Base UI(헤드리스)를 shared/ui에서 감싸 사용 |
| 스타일 | CSS Modules + CSS 변수(tokens.css) + clsx. Tailwind 미사용 |
| 보조 | dayjs · Intl.NumberFormat · lucide-react · Pretendard(자체 서빙) |
| 목킹 | MSW v3 |

**버전 주의**
- MSW v3: `worker.start({ onUnhandledFrame: 'bypass' })` (v2의 onUnhandledRequest 아님). 핸들러의 `http` · `HttpResponse`는 `'msw/http'`에서 import, 핸들러 배열 타입은 `AnyHandler[]`
- React Compiler가 켜져 있으므로 useMemo · useCallback은 성능 문제를 확인한 경우에만 쓴다

## 아키텍처: 도메인별 분리 + 도메인 내부 MVVM

```text
src/
├── main.tsx            # 스타일 import(reset → tokens → global) · MSW 시작 · 렌더링
├── app/                # router · providers · guards · layouts · pages(403 · 404 · Error)
├── features/{domain}/
│   ├── model/          # {d}.types.ts · {d}Repository.ts · {d}Keys.ts · {d}Queries.ts · {name}Form.schema.ts · {d}.constants.ts
│   ├── viewmodel/      # use{Screen}ViewModel.ts (페이지 · 모달당 1개)
│   ├── view/           # {Screen}Page/ · components/{Component}/ (.tsx + .module.css)
│   └── index.ts        # 공개 API
├── shared/             # api · auth · ui · hooks · lib/format · constants · styles
└── mocks/              # browser.ts · handlers/ · data/
```

| 층 | 해당 | 규칙 |
| --- | --- | --- |
| Model | 타입, Repository(API 호출 + DTO → 도메인 모델 변환), query key, Query 훅, Zod 스키마, 상수 | Repository에 React 훅 · JSX 금지. mutation 성공 시 invalidate는 Query 훅에서 |
| ViewModel | use{Screen}ViewModel | Model 훅 + URL 파라미터 + 폼 + 권한을 조합해 상태 · 동작 객체 하나를 반환. JSX 금지 |
| View | 페이지 · 모달 · 컴포넌트 | `const vm = use{Screen}ViewModel()`로 시작. axios · useQuery · Repository 직접 사용 금지. 권한 판단 · 포맷 결정 금지 |

- 데이터 흐름: View → ViewModel → Query 훅 → Repository → shared/api/client → 서버(또는 MSW)
- 하위 컴포넌트(view/components)는 ViewModel을 부르지 않고 props로 받는다

**의존 규칙**
- 층 방향: view → viewmodel → model → shared. 역방향 금지
- 다른 도메인은 그 도메인의 index.ts 공개 API로만 import
- 도메인 단계: 3(조합) → 2(업무 흐름) → 1(기준 정보) → shared. 같은 단계끼리 import 금지
- shared는 features · app을 import하지 않는다. 도메인 지식(SO 상태 등)은 해당 도메인에 둔다
- import는 모두 `@/` alias. `../` 금지, `@base-ui/react`는 shared/ui 안에서만 (ESLint 강제)
- 예외: users(1)는 warehouses(1)의 공개 API `useBranchWarehouses`만 import한다 (지점 = 지점 창고, warehouses는 users를 쓰지 않아 순환 없음)

**도메인**

| features | 화면 | 단계 |
| --- | --- | --- |
| auth | AU-01 · AU-02 · MY-01 | 1 |
| users | US-01~03 | 1 |
| items | IM-01 · IM-02, PartPicker(공개) | 1 |
| warehouses | WH-01 | 1 |
| vendors | PO-04 · PO-05 | 1 |
| inventory | IV-01~03 | 2 |
| purchase-orders | PO-01~03 | 2 |
| sales-orders | SO-01~07 (SO-02 상세는 본사 · 지점 공용, SO-07 현장 출고 등록) | 2 |
| notifications | NT-01, 헤더 알림 드롭다운(공개) | 2 |
| dashboard | DA-01 · DA-02 | 3 |
| sales-report | RP-01 | 3 |

**이름 규칙**: 도메인 폴더는 복수형 kebab-case, 파일 접두어는 단수형 camelCase(긴 이름은 po · so), 컴포넌트 · 페이지는 PascalCase 폴더

## 핵심 설계 결정

| 항목 | 결정 |
| --- | --- |
| 상태 구분 | 서버 데이터 = TanStack Query, 인증 · 전역 UI = Zustand, 목록 검색 · 필터 · 정렬 · 페이지 = URL searchParams, 모달 · 폼 = useState / RHF. 서버 데이터를 Zustand에 복사하지 않는다 |
| 역할 | ADMIN · HQ_MANAGER · HQ_STAFF(본사) · BRANCH_MANAGER · BRANCH_STAFF(지점) |
| 인증 | access token은 메모리(authStore), refresh token은 HttpOnly 쿠키. 상태 checking / authenticated / guest. 새로고침 시 refresh API로 복구 |
| HTTP | 401 → refresh 1회 → 재시도, 동시 401은 refresh Promise 공유. refresh 호출은 기본 axios로. 인터셉터에서 화면 이동 금지(에러를 던지고 화면이 처리). paramsSerializer: { indexes: null } |
| 권한 | shared/auth/permissions.ts 한 곳. role만 보는 권한은 PERMISSIONS + can(), 데이터까지 보는 권한은 함수(예: canCancelBranchSo). 권한은 저장하지 않고 role로 계산. View는 ViewModel이 준 canXxx만 사용 |
| 라우팅 | 권한 없음 → URL 유지 + 본문 ER-403. 소속 외 데이터(API 404) → 본문 404. 비로그인 → /login?redirect=. loader · action 미사용 |
| 목록 URL 파라미터 | q · category · status · warehouse · sort(필드,방향) · page(1부터). 검색 조건은 검색 버튼 시 반영, 정렬은 즉시, 조건 변경 시 page=1 |
| 에러 표시 | 조회 실패 = 영역 내 오류 + 다시 시도, 변경 실패 = Toast(MutationCache 공통), 400 = 폼 필드 오류, 409 = Toast + 재조회 |
| 폼 | 스키마는 폼 옆에(xxxForm.schema.ts), 타입은 z.infer, 첫 검증 onSubmit · 이후 onChange, 숫자는 z.coerce, 폼 스키마와 API 요청 타입 분리 |
| UI | 모달 sm · md · lg. 파괴적 동작은 ConfirmDialog. Toast도 Base UI. Table · Pagination · Badge · 버튼 · 입력은 직접 구현, 날짜는 input type="date" |
| 스타일 | tokens.css 변수만 사용(#hex · 임의 px 금지). 전역은 reset · tokens · global 3파일. 클래스 camelCase. Base UI 상태는 data 속성 선택자 |
| MSW | 합의된 API 명세대로만 핸들러 작성. VITE_USE_MOCK로 on/off. API가 준비되면 해당 핸들러 삭제로 전환 |

## 컨벤션 요약 (상세: docs/conventions.md)

- 세미콜론 없음, 작은따옴표, Prettier 포맷
- 함수 선언식 + named export (default export 금지, 설정 파일 등 도구 요구 시 예외)
- boolean은 is · has · can · should, 이벤트 props는 on~, 내부 핸들러는 handle~
- 서버 타입은 {이름}Dto · {이름}Request, 화면용 모델은 접미어 없이, 폼 값은 {폼}FormValues
- enum 금지(as const + 유니온), any 대신 unknown, 서버 null은 Repository에서 정리
- 리스트 key는 비즈니스 ID, button에는 type 필수, useEffect 최소화
- 확인 문구는 "~하시겠습니까?" 대신 결과 설명. 날짜 · 숫자 · 금액은 공통 포맷 함수
- 임시 console.log는 develop 머지 전 삭제. 인증 정보는 로그에 출력하지 않는다
- 커밋: {type}: {제목} (괄호 scope 없음) — 예: feat: IM-01 부품 목록 검색 필터 추가
- 브랜치: main · develop · {type}/ERP-{지라 번호}-{화면 ID}-{설명} (예: feat/ERP-162-US-02-user-create). main · develop 직접 push 금지
- 지라 hook(`sh tools/git/install-jira-hook.sh`로 설치)이 커밋 메시지 앞에 [ERP-번호]를 자동으로 붙인다

## 코드 리뷰

PR 전 리뷰는 `.claude/skills/code-review` 스킬을 쓴다 (`/code-review`).
