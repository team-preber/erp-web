---
name: code-review
description: PartsEver 프론트(erp-web) 변경사항을 팀 컨벤션 · MVVM 설계 기준으로 리뷰한다. PR 올리기 전, "리뷰해줘", "코드 리뷰", "/code-review" 요청 시 사용.
---

# PartsEver 프론트 코드 리뷰

기준 문서는 저장소의 `CLAUDE.md`(설계 결정 · 의존 규칙)와 `docs/conventions.md`(코딩 컨벤션)다. 리뷰 전에 두 문서를 읽는다.

## 원칙

- 도구가 잡는 것은 지적하지 않는다: 포맷 · 세미콜론 · 들여쓰기 · import 순서 · 타입 에러 · `../` import · `@base-ui/react` 직접 import. 이것들은 Prettier · ESLint · tsc의 몫이다
- 미정 항목은 지적하지 않는다: type vs interface
- 바뀐 코드만 본다. 바뀌지 않은 기존 코드의 문제는 지적하지 않는다 (명백한 버그라면 [질문]으로 한 번만)
- 문제가 없으면 없다고 말한다. 코멘트 수를 채우려고 지적을 만들지 않는다
- 모든 코멘트에 근거(컨벤션 섹션 번호 또는 CLAUDE.md 설계 결정)를 붙인다

## 절차

1. **범위 확인**
   - 기준 브랜치: `develop`이 있으면 `git diff develop...HEAD`, 없으면 `main`
   - 커밋하지 않은 변경도 `git diff`, `git diff --staged`로 함께 본다
   - 사용자가 파일이나 범위를 지정하면 그것만 본다
2. **층 판별**: 바뀐 파일마다 경로로 층을 정한다

   | 경로 | 층 |
   | --- | --- |
   | `features/*/model/**` | Model (Repository · Query 훅 · 타입 · 스키마) |
   | `features/*/viewmodel/**` | ViewModel |
   | `features/*/view/*Page/**`, 모달 | View |
   | `features/*/view/components/**` | 하위 컴포넌트 |
   | `shared/**` | 공통 |
   | `app/**` | 앱 뼈대 (라우터 · 가드 · 레이아웃 · Provider) |
   | `mocks/**` | MSW (명세와 다른 응답 형태만 확인) |
   | `*.module.css` | 스타일 |

3. **체크리스트 적용**: 아래 항목을 층에 맞게 적용한다
4. **결과 출력**: 아래 출력 형식으로 정리한다

## 체크리스트

### [필수] 머지 전 수정 — 설계 결정을 깨는 것

**MVVM 층**
- View에서 `useQuery` · `useMutation` · Repository · axios · `client`를 직접 사용한다 → ViewModel로
- View에서 권한 판단(`can()`, `usePermission`, role 비교), 조회, 표시 포맷 결정을 한다 → ViewModel에서 `canXxx` · 포맷된 값으로 전달
- 하위 컴포넌트(view/components)가 ViewModel 훅을 호출한다 → props로
- Repository에서 React 훅 · JSX를 쓴다
- ViewModel이 JSX를 반환한다

**상태 위치**
- 서버 데이터를 Zustand 스토어에 저장한다 → TanStack Query 캐시 사용
- 목록의 검색 · 필터 · 정렬 · 페이지를 useState에 둔다 → URL searchParams (q · category · status · warehouse · sort · page)

**서버 데이터 · 에러**
- mutation 성공 후 관련 query invalidate가 없다, 또는 Query 훅 밖(ViewModel · View)에서 invalidate한다
- 조회 실패를 무시하거나 Toast로만 처리한다 → 영역 내 오류 + 다시 시도
- 변경 실패 Toast를 화면마다 따로 띄워 MutationCache 공통 Toast와 중복된다
- 400 응답의 fieldErrors를 폼 필드 오류로 연결하지 않는다
- 409 응답 후 재조회가 없다
- axios 인터셉터에서 화면 이동(navigate · location 변경)을 한다

**의존 규칙**
- 다른 도메인의 내부 파일을 직접 import한다 (index.ts 공개 API를 거치지 않음)
- 도메인 단계를 거스르거나(1단계 → 2단계), 같은 단계 도메인끼리 import한다
- shared가 features · app을 import한다
- 도메인 지식(SO 상태 라벨 등)을 shared에 둔다

**권한 · 보안**
- 역할별로 달라야 하는 동작(본사 · 지점 데이터 범위, 버튼 노출)이 처리되지 않았다
- access token · 비밀번호 등 인증 정보를 로그에 출력한다
- access token을 localStorage · sessionStorage에 저장한다

**스타일**
- `.module.css`에서 `#hex` 색상이나 임의 px 값을 쓴다 → tokens.css 변수

**로그**
- 임시 `console.log`가 남아 있다 (develop 머지 전 삭제)

### [제안] 반영 여부 자유 — 품질 개선

**React**
- useEffect로 파생값 계산 · 데이터 조회 · 사용자 동작 처리를 한다
- 리스트 key에 배열 index를 쓴다
- button에 type이 없다
- `&&` 앞에 숫자가 올 수 있다 (0이 화면에 찍힘)
- 성능 근거 없는 useMemo · useCallback (React Compiler가 켜져 있음)
- 컴포넌트 내부 순서(훅 → 계산값 → 핸들러 → 조기 반환 → JSX)가 뒤섞였다

**TypeScript**
- any를 쓴다 → unknown + 좁히기
- 이유 주석 없는 `as` · `!` (main.tsx root 요소는 예외)
- enum을 쓴다 → as const + 유니온
- 서버 null이 Repository를 넘어 화면 코드까지 퍼진다
- export하는 Repository · 공통 함수에 반환 타입이 없다

**네이밍**
- boolean에 is · has · can · should 접두어가 없다
- 서버 타입(Dto · Request) · 화면 모델 · FormValues 구분이 섞였다
- ViewModel 동작이 동사로 시작하지 않는다, 이벤트 props(on~) · 핸들러(handle~) 규칙이 다르다
- 축약어(btn · idx 등)를 쓴다 (po · so · sku는 허용)
- default export를 쓴다 (도구가 요구하는 경우 제외)

**화면 문구 · 주석**
- 확인 문구가 "~하시겠습니까?" 형태다 → 결과를 설명
- 날짜 · 숫자 · 금액을 직접 포맷한다 (toLocaleString 등) → shared/lib/format 사용
- 주석이 "무엇"만 설명한다, TODO가 `TODO(이름): 내용` 형식이 아니다
- shared의 함수 · 훅에 JSDoc 한 줄이 없다

### [질문] 설명 요청

- 의도를 코드만으로 판단할 수 없는 정책 (예: 왜 이 역할에서만 버튼을 숨기는지)
- CLAUDE.md의 설계 결정과 다르지만 의도적일 수 있는 선택

## 출력 형식

```markdown
## 리뷰 요약
- 범위: develop...HEAD (변경 파일 N개)
- [필수] n · [제안] n · [질문] n

## 코멘트

[필수] src/features/items/view/ItemListPage/ItemListPage.tsx:24
View에서 useItems()를 직접 호출합니다. useItemListViewModel로 옮기고 View는 vm.items만 사용하세요.
근거: 컨벤션 ⑤ / CLAUDE.md 아키텍처

[제안] src/features/items/view/components/ItemTable/ItemTable.tsx:41
리스트 key에 index를 쓰고 있습니다. item.sku로 바꾸면 정렬 · 삭제 시 렌더링이 안정적입니다.
근거: 컨벤션 ④

## PR 전 확인
- [ ] npm run lint · npm run build 통과
- [ ] 권한별 화면 확인 (본사 · 지점)
- [ ] MSW / 실제 API 동작 확인
- [ ] 임시 console.log 삭제
```

- 코멘트는 [필수] → [제안] → [질문] 순서로, 각 묶음 안에서는 파일 경로 순으로 정렬한다
- 같은 문제가 여러 곳에 있으면 한 코멘트에 위치를 모아 적는다
- 고치는 방법은 한두 문장으로 쓴다. 사용자가 요청하지 않으면 코드를 직접 수정하지 않는다
