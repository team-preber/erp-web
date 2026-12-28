# HYUNDAI PartsEver 웹 (erp-web)

자동차 부품의 구매, 입고, 지점 발주, 출고, 재고 이력을 한 시스템에서 처리하는 부품 ERP의 본사 · 지점 웹입니다.

- **시연 영상**: https://drive.google.com/drive/folders/1VZmFBgpFU_j5t_ekIr-v5x3PJW7MJihM?usp=sharing
- 운영: https://hyundaiparts.org
- BE : https://github.com/team-preber/erp-gateway
- 기간: 25영업일 (2026.12), Preber(4조) 4명
- 발표 자료(PDF): 링크 추가 예정

| 이름 | 역할 |
| --- | --- |
| 유지석 | 프론트엔드: 인증 · 권한, 사용자 관리, 지점 발주, 지점 대시보드, 현장 출고, 첫 화면 성능 개선 |
| 김윤서 | 프론트엔드: 부품 · 창고 · 재고, 구매 주문 · 공급사, 본사 발주 승인, 본사 대시보드, E2E 테스트 |
| 박현제 | 백엔드: 부품, 재고, 구매, 메시징 |
| 마찬영 | 백엔드: 인증, 지점 발주(Sales), 인프라 · 배포 |

**목차**: [KPI](#kpi) · [협업 방식](#협업-방식) · [기술 스택과 선택 이유](#기술-스택과-선택-이유) · [아키텍처](#아키텍처) · [QA](#qa) · [트러블슈팅](#트러블슈팅) · [성능 진단 및 개선](#성능-진단-및-개선) · [실행 방법](#실행-방법)

## KPI

발주처의 업무 목표 3개를 시스템에서 측정할 수 있는 기준으로 바꿔 검증했습니다.

| 업무 목표 | 현행 | 목표 | 화면에서 지원하는 방식 |
| --- | --- | --- | --- |
| 발주 처리 시간 | 1~2일 | 4시간 이내 | 지점 요청 → 본사 승인 · 출고 → 도착 확인을 한 흐름으로 처리, 처리 대기 발주를 본사 대시보드에 표시 |
| 시스템 · 실재고 일치율 | 약 80% | 95% 이상 | 바코드 스캔으로 현장 출고 등록, 동시 수정 충돌 시 최신 재고 안내 |
| 6개월 재고 이동 이력 | - | 즉시 조회 | 모든 입고 · 출고 · 조정을 재고 이력 화면에서 기간, 창고별로 조회 |

### 시스템 측정 결과

운영 환경에서 동시 사용자 640명으로 30분간 부하를 준 결과입니다. 처음 목표는 250명이었습니다.

| 조회 · 처리 | 목표 (P95) | 실측 |
| --- | ---: | ---: |
| 전사 재고 조회 | 0.5초 이하 | 0.071초 |
| 대시보드 | 2초 이하 | 0.240초 |
| 구매 주문 목록 | 0.5초 이하 | 0.097초 |
| 지점 발주 목록 | 0.5초 이하 | 0.038초 |
| 부품 목록 | 0.3초 이하 | 0.026초 |
| 구매 입고 접수 | 1초 이하 | 0.071초 |
| 6개월 재고 이력 조회 | 0.5초 이하 | 0.031초 |
| 오류율 | 0.1% 미만 | 0.0005% |

| 정합성 | 목표 | 결과 |
| --- | --- | --- |
| 부하 후 주문 · 재고 불일치 | 0건 | 0건 |
| 같은 재고에 동시 요청 1,000건 (개발 환경) | 유실, 음수 재고 0건 | 0건 |

프론트엔드 지표는 [성능 진단 및 개선](#성능-진단-및-개선)에 있습니다.

## 협업 방식

명세를 먼저 맞춘 뒤 프론트엔드와 백엔드가 동시에 개발하고, 반복되는 규칙은 도구가 지키게 했습니다.

| 항목 | 방식 |
| --- | --- |
| 명세 우선 | Notion 기능 명세와 Swagger로 API 계약을 공유하고, API가 나오기 전에는 MSW 목 서버로 화면을 개발 |
| 업무 분담 | 도메인 단위로 두 명이 나눠 맡아 같은 파일을 동시에 고치는 일을 줄임 |
| 이슈 연결 | 커밋 hook이 브랜치의 Jira 번호를 커밋 메시지에 붙이고, GitHub Actions가 PR 제목에 빠진 번호를 채움 |
| 코드 리뷰 | PR마다 CodeRabbit이 1차 리뷰, 설계 · 컨벤션은 팀 리뷰 스킬로 점검 |
| CI/CD | Jenkins가 설치 → lint → 타입 검사 · 빌드를 실행. `dev`는 개발 서버, `main`은 운영(EKS)에 자동 배포 |
| AI 활용 | 설계 결정과 컨벤션을 [CLAUDE.md](CLAUDE.md)와 [리뷰 스킬](.claude/skills/code-review/SKILL.md)로 관리해 같은 기준으로 개발 |
| 소통 | 데일리 스크럼, Jira, Slack |

```mermaid
flowchart LR
    A["작업 브랜치<br/>feat/ERP-번호-화면ID"] -->|"PR · CI · 리뷰<br/>squash merge"| B[dev]
    B -->|"릴리스 PR<br/>merge commit"| C[main]
    B -.-> D["개발 서버<br/>EC2"]
    C -.-> E["운영<br/>EKS"]
```

이름 규칙, 커밋 형식, PR 기준은 [docs/conventions.md](docs/conventions.md)에 있습니다.

## 기술 스택과 선택 이유

| 영역 | 기술 | 선택 이유 |
| --- | --- | --- |
| 기반 | React 19, TypeScript 6, Vite 8 | 타입으로 API 계약을 지키고, 화면별 코드 분할이 쉬움 |
| 라우팅 | React Router 8 | 화면마다 필요한 역할을 라우트에 적어 두고 가드 한 곳에서 검사 |
| 서버 상태 | TanStack Query 5 | MSA라 서비스 하나가 멈춰도 나머지 영역은 보여야 함. 요청마다 로딩, 오류, 재시도를 따로 관리 |
| 전역 상태 | Zustand 5 | 전역으로 필요한 값이 로그인 정보와 일부 UI뿐이라 작은 도구로 충분 |
| 폼 | React Hook Form 7, Zod 4 | 반복되는 폼 상태를 줄이고, 검증 규칙과 타입을 스키마 하나로 관리 |
| UI | Base UI, CSS Modules | 자체 디자인을 그대로 입히면서 모달, 드롭다운의 키보드 · 포커스 동작은 라이브러리에 맡김 |
| HTTP | Axios | 토큰 첨부, 401 재발급, 오류 변환을 인터셉터 한 곳에서 처리 |
| 목 서버 | MSW 3 | 실제 네트워크 요청을 가로채므로, API가 준비되면 화면 코드를 고치지 않고 전환 |
| 테스트 | Playwright | 여러 화면과 역할, 여러 탭을 오가는 흐름을 실제 브라우저로 확인 |
| 코드 품질 | ESLint 10, Prettier 3 | 훅 오류와 import 규칙 위반을 자동으로 검사하고 코드 형식을 통일 |

그 밖에 차트는 Recharts, 바코드 판독은 barcode-detector, 아이콘은 Lucide를 씁니다.

## 아키텍처

### 시스템 구성

```mermaid
flowchart LR
    U["본사 · 지점 사용자"] -->|HTTPS| ALB
    ALB -->|"/"| WEB["erp-web<br/>React, nginx"]
    ALB -->|"/api"| GW["erp-gateway<br/>토큰 1차 검증"]
    GW --> USER[erp-user]
    GW --> ITEM[erp-item]
    GW --> INV[erp-inventory]
    GW --> PO[erp-procurement]
    GW --> SO[erp-sales]
    ITEM & PO & SO <-.->|Kafka| INV
```

서비스마다 자기 데이터베이스만 사용합니다. 저장소: [user](https://github.com/team-preber/erp-user) · [item](https://github.com/team-preber/erp-item) · [inventory](https://github.com/team-preber/erp-inventory) · [procurement](https://github.com/team-preber/erp-procurement) · [sales](https://github.com/team-preber/erp-sales) · [gateway](https://github.com/team-preber/erp-gateway) · [common](https://github.com/team-preber/erp-common) · [infra](https://github.com/team-preber/erp-infra)

### 도메인별 폴더 + MVVM

목록, 상세, 모달 패턴이 9개 도메인에서 반복되고 역할이 5개라, 화면 표시와 로직을 나누는 기준이 필요했습니다. 도메인마다 폴더를 나누고 그 안을 세 층으로 구분합니다.

```mermaid
flowchart LR
    V["View<br/>화면 표시, 입력"] --> VM["ViewModel<br/>조회 · URL · 폼 · 권한 조합"]
    VM --> Q["Model: Query 훅<br/>캐시, 변경 후 재조회"]
    Q --> R["Model: Repository<br/>API 호출, 응답 변환"]
    R --> API["서버 또는 MSW"]
```

```text
src/
├── app/                 # 라우터, 가드, 레이아웃, Provider
├── features/{도메인}/    # auth, users, items, warehouses, stocks,
│   │                    # purchaseOrders, vendors, salesOrders, dashboard
│   ├── model/           # 타입, Repository, Query 훅, 폼 스키마
│   ├── viewmodel/       # use{Screen}ViewModel (페이지, 모달마다 1개)
│   ├── view/            # 페이지, 컴포넌트
│   └── index.ts         # 다른 도메인에 공개하는 API
├── shared/              # HTTP 클라이언트, 인증, 공통 UI, 포맷, 디자인 토큰
└── mocks/               # MSW 핸들러, 목 데이터
e2e/                     # Playwright 테스트
```

- View는 API를 직접 부르지 않습니다. 응답 형식이 바뀌면 Repository에서 흡수합니다.
- 권한 판단은 ViewModel이 하고, View는 `canApprove` 같은 결과만 받습니다.
- `../` import와 `shared/ui` 밖의 Base UI 사용은 ESLint가 막습니다.

### 상태 관리

| 상태 | 위치 | 이유 |
| --- | --- | --- |
| 서버 데이터 | TanStack Query | 캐시와 재조회, 영역별 다시 시도 |
| 로그인 정보 | Zustand | 모든 화면에서 사용 |
| 검색, 필터, 정렬, 페이지 | URL | 새로고침해도 유지되고 링크로 공유 가능 |
| 입력 중인 값 | React Hook Form | 해당 폼에서만 사용 |

### 인증과 접근 제어

- access token은 메모리에, refresh token은 HttpOnly 쿠키에 둡니다. 새로고침하면 refresh로 로그인을 복구합니다.
- 서버는 이미 쓴 refresh token이 다시 오면 탈취로 보고 로그인을 끊습니다. 그래서 같은 탭의 동시 401은 재발급 요청 하나를 함께 기다리고, 여러 탭은 Web Locks로 차례를 지킵니다.
- 역할 5개의 권한은 [`permissions.ts`](src/shared/auth/permissions.ts) 한 곳에 정의하고 메뉴, 라우트, 버튼에 함께 적용합니다.
- 권한이 없는 화면은 주소를 유지한 채 403을, 다른 지점의 데이터는 404를 보여 줍니다. 최종 검증은 서버가 합니다.

### 오류 처리

| 상황 | 화면 처리 |
| --- | --- |
| 조회 실패 | 실패한 영역에만 오류와 다시 시도 버튼 표시, 나머지 영역은 정상 표시 |
| 변경 실패 | 공통 알림(Toast)으로 실패 사유 안내 |
| 입력 오류 (400) | 해당 입력칸에 표시 |
| 충돌 (409) | 최신 값을 다시 조회하고 입력은 유지 |

## QA

역할별 계정 5개로 6개 영역의 시나리오 32개를 수동으로 확인했고, 찾은 결함 3건을 모두 수정했습니다. 그중 재고 수량이 바뀌고 여러 서비스가 이어지는 핵심 흐름 3개는 Playwright로 자동화했습니다.

| E2E 테스트 | 확인하는 것 | 개수 |
| --- | --- | ---: |
| [구매 주문](e2e/purchaseOrders/create-receive.spec.ts) | 등록 → 확정 → 입고 → 재고 이력 | 1 |
| [지점 발주](e2e/salesOrders/approve-receive.spec.ts) | 요청 → 본사 승인 → 도착 확인 → 재고 이력 | 1 |
| [재고 조정](e2e/stocks/adjust.spec.ts) | 증가, 감소, 직접 입력 → 재고 이력 | 1 |
| [재고 동시 수정](e2e/stocks/adjust-conflict.spec.ts) | 충돌 안내와 최신 재고 반영 | 2 |
| [여러 탭 로그인](e2e/auth/multitab.spec.ts) | 로그아웃, 계정 전환을 다른 탭에 반영 | 2 |
| [역할별 화면](e2e/smoke/routes.spec.ts) | 역할별 메뉴 화면 27개, 권한 없는 화면 3개 | 30 |

- PR 전에는 목 서버로, `dev` 머지 후에는 개발 서버로 실행합니다. 데이터를 바꾸는 테스트라 운영 서버에서는 실행하지 않습니다.
- 지금은 수동으로 실행합니다. CI에서 자동으로 실행하는 것이 다음 목표입니다.

## 트러블슈팅

### 1. 다른 탭의 이전 사용자 요청이 새 계정으로 전송됨 ([PR 78](https://github.com/team-preber/erp-web/pull/78))

- **문제**: 한 탭에서 로그아웃해도 다른 탭은 최대 5분간 계속 쓸 수 있었습니다. 그사이 다른 계정으로 로그인하면, 이전 사용자가 입력한 요청이 새 계정의 이름으로 기록될 수 있었습니다.
- **원인**: access token은 탭마다 메모리에 따로 있지만 refresh 쿠키는 모든 탭이 공유합니다. 토큰이 만료된 탭이 새 계정의 토큰을 받아 이전 요청을 재시도했습니다.
- **해결**: `BroadcastChannel`로 로그인, 로그아웃을 다른 탭에 알립니다. 알림에는 종류만 담고 토큰은 보내지 않습니다. 알림이 늦게 오는 경우에 대비해 재발급 응답의 사번이 다르면 기다리던 요청을 취소합니다.

| 토큰 만료 후 재시도 | 처음 보낸 계정 | 재시도한 계정 |
| --- | --- | --- |
| 수정 전 | 본사 계정 | **지점 계정** |
| 수정 후 | 본사 계정 | 보내지 않음 (취소) |

### 2. 재고를 동시에 수정하면 실패 이유를 알 수 없음 ([PR 72](https://github.com/team-preber/erp-web/pull/72))

- **문제**: 늦게 저장한 사람에게 실패만 보이고, 무엇이 바뀌었는지는 알 수 없었습니다. 목록에도 이전 수량이 남았습니다.
- **원인**: 서버는 재고 버전을 비교해 409로 거절하지만, 화면이 최신 재고를 다시 받지 않았습니다.
- **해결**: 409를 받으면 최신 재고를 조회해 바뀐 수량(예: 500 → 510)을 안내합니다. 입력값은 유지하고, 다시 받는 동안 저장을 막아 이전 버전으로 재전송하지 않게 했습니다.

### 3. 부품을 저장한 뒤 상세에서 메모가 사라짐 ([PR 73](https://github.com/team-preber/erp-web/pull/73))

- **문제**: 부품을 등록하거나 수정한 직후 상세를 열면 메모가 비어 있었습니다. QA에서 찾은 결함입니다.
- **원인**: 저장 응답에는 메모가 없는데, 이 응답을 상세 캐시에 그대로 넣었습니다. 캐시를 최신으로 보는 30초 동안 메모 없는 데이터가 보였습니다.
- **해결**: 저장 응답을 캐시에 넣지 않고 상세를 다시 조회합니다.

### 4. 주문 처리가 비동기로 바뀌며 완료 시점을 알 수 없음 ([PR 80](https://github.com/team-preber/erp-web/pull/80))

- **문제**: 백엔드가 승인과 입고를 Kafka로 처리하면서, 응답을 받은 시점에는 아직 재고가 반영되지 않았습니다.
- **해결**: '처리 중' 상태를 추가하고, 처리 중인 주문이 있을 때만 2초마다 다시 조회합니다. 끝나면 조회를 멈추고 목록, KPI, 재고를 갱신한 뒤 성공 또는 실패를 알립니다. 처리 중에는 승인, 취소 같은 버튼을 숨깁니다.

## 성능 진단 및 개선

### 진단

로그인 화면이 느린 회선에서 14.2초 동안 비어 있었습니다. 첫 화면에서 받는 파일이 4,148 kB였고, 받은 JavaScript의 78%는 로그인 화면에서 쓰지 않는 코드였습니다.

- 모든 화면의 코드가 파일 하나에 들어 있음 (로그인에 필요한 인증 코드는 약 1%)
- 본사 대시보드에서만 쓰는 차트 라이브러리도 함께 받음
- 한글 전체가 담긴 폰트 2,058 kB를 한 번에 받음
- 서버가 파일을 압축하지 않고 보냄

### 개선 과정

한 번에 하나씩 고치고, 배포할 때마다 같은 조건으로 다시 측정했습니다.

| 단계 | 한 일 | 첫 화면 합계 | 화면이 처음 보임 | Lighthouse |
| --- | --- | ---: | ---: | ---: |
| 고치기 전 | - | 4,148 kB | 14.2초 | 88 |
| [서버 압축](https://github.com/team-preber/erp-web/pull/64) | nginx gzip 적용 | 2,664 kB | 5.5초 | 98 |
| [대시보드 분리](https://github.com/team-preber/erp-web/pull/65) | 본사 대시보드를 `lazy`로 분리 | 2,539 kB | 4.8초 | 99 |
| [차트만 분리](https://github.com/team-preber/erp-web/pull/66) | 페이지 대신 차트만 `lazy`로 분리 | 2,545 kB | 재지 않음 | 재지 않음 |
| [폰트 나누기](https://github.com/team-preber/erp-web/pull/67) | `unicode-range`로 92조각, 화면에 나온 글자만 받음 | 659 kB | 4.8초 | 100 |
| [화면별 분리](https://github.com/team-preber/erp-web/pull/68) | 라우트마다 `import()`, 5초 뒤 나머지 화면을 하나씩 미리 받음 | **409 kB** | **3.4초** | **100** |

**예상과 달랐던 점**: 대시보드 페이지 전체를 분리하자 로그인은 빨라졌지만, 본사 대시보드의 카드와 표는 5.6초에서 6.9초로 늦어졌습니다. 페이지가 차트 파일을 다 받을 때까지 기다렸기 때문입니다. 차트만 분리하도록 바꿔 4.8초로 줄였습니다.

### 결과

| 로그인 화면 | 고치기 전 | 최종 | 개선 |
| --- | ---: | ---: | ---: |
| 첫 화면 합계 | 4,148 kB | 409 kB | 90% 감소 |
| JavaScript | 1,875 kB | 234 kB | 88% 감소 |
| CSS | 215 kB | 19 kB | 91% 감소 |
| 폰트 | 2,058 kB | 157 kB | 92% 감소 |
| 화면이 처음 보임 | 14.2초 | 3.4초 | 76% 단축 |
| LCP | 1.92초 | 0.59초 | 69% 단축 |
| Lighthouse 점수 | 88 | 100 | +12점 |

**남은 한계**: 나머지 화면을 미리 받기 전에 메뉴를 누르면, 느린 회선에서 목록이 보이기까지 0.9초 걸리던 것이 2.6초로 늘어납니다.

<details>
<summary>측정 조건</summary>

- 2026-12-22, 개발 서버
- 크기: 서버가 실제로 보낸 크기. JavaScript, CSS, 폰트의 합계이며 로고는 제외
- 화면이 처음 보임: Chrome Performance 패널, Slow 4G, CPU 4배 느리게, 캐시 끔, 각 1회
- LCP, 점수: Lighthouse 데스크톱, 3회 중간값

</details>

## 실행 방법

Node.js 24 LTS, npm 11이 필요합니다.

```bash
nvm use
npm ci
sh tools/git/install-jira-hook.sh   # 커밋 메시지에 Jira 번호를 붙이는 hook (한 번만)
npm run dev                         # http://localhost:5173
```

기본값은 목 서버라 백엔드 없이 실행됩니다. 목 계정은 [`src/mocks/data/users.ts`](src/mocks/data/users.ts)에 있습니다. 실제 백엔드(`localhost:8080`)에 연결하려면 `.env.development.local`에 `VITE_USE_MOCK=false`를 적습니다.

| 명령어 | 내용 |
| --- | --- |
| `npm run lint` | ESLint 검사 |
| `npm run build` | 타입 검사, 빌드 |
| `npm run e2e` | E2E 테스트 (목 서버) |
| `npm run e2e:report` | E2E 결과 보고서 |

E2E를 처음 실행할 때는 `npx playwright install chromium`으로 브라우저를 받습니다. 개발 서버를 대상으로 실행하려면 [`e2e/.env.example`](e2e/.env.example)을 `e2e/.env`로 복사해 채웁니다.
