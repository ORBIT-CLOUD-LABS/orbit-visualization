<div align="center">

# orbit-visualization

ORBIT의 캠페인 대시보드입니다.<br>
관리자가 펌웨어와 캠페인을 등록하고, 차량과 CDN Edge의 상태를 확인하는 웹 화면입니다.<br>
차량 현황은 새로고침 없이 지도와 목록에 실시간으로 반영됩니다.

[구조](#구조) | [화면](#화면) | [주요 기능](#주요-기능) | [로컬 실행](#로컬-실행) | [설정](#설정) | [테스트](#테스트) | [배포](#배포) | [문서](#문서)

<img src="docs/images/dashboard.webp" alt="대시보드 화면. 위에 전체 차량과 최근 업데이트 결과 수가 있고, 지도에 차량이 배정된 Edge의 색으로 묶여 표시된다" width="720">

부하 시험 중 차량 2,500대의 위치와 배정된 Edge를 표시한 화면입니다. 지도의 색은 차량이 배정된 Edge(서울, 대전, 부산)를 나타냅니다.<br>
과부하 시험이라 이 시점에는 Edge 세 곳이 모두 장애 상태입니다.

</div>

## 구조

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/overview-dark.svg">
  <img src="docs/images/overview-light.svg" alt="REST로 받은 차량 현황과 SSE로 받은 변경분을 조회 캐시에서 합쳐 화면에 표시하고, 지도는 OpenStreetMap 타일 위에 그리는 구조" width="880">
</picture>

코드는 기능별 폴더로 나눕니다. 기능끼리는 서로 참조하지 않고, 함께 사용하는 코드는 `shared`에 둡니다.

```text
src
├── app                라우터, 전역 스타일
├── features
│   ├── auth           관리자 토큰 입력과 변경
│   ├── dashboard      차량 실시간 현황, 지도, 목록
│   ├── vehicle        차량 상세, 업데이트 이력
│   ├── campaign       캠페인 등록, 진행 현황, 비활성화
│   ├── artifact       펌웨어 파일 등록과 조회
│   └── edge           CDN Edge 현황
├── shared             API 클라이언트, 인증, 지도, 공통 UI
├── mocks              테스트용 API 응답
└── config.ts          환경 변수 검증
```

기술: React 19, TypeScript 7, Vite 8, Tailwind CSS 4, TanStack Query, React Router, Zod, Leaflet, Vitest

## 화면

| 경로 | 화면 | 내용 |
| --- | --- | --- |
| `/login` | 토큰 입력 | 관리자 토큰을 서버에 확인한 뒤 대시보드로 이동합니다. |
| `/` | 대시보드 | 차량 수, 최근 결과, 지도, 차량 목록을 실시간으로 표시합니다. |
| `/vehicles/{vehicleId}` | 차량 상세 | 현재 버전, 위치, 마지막 업데이트 결과와 이력을 표시합니다. |
| `/campaigns` | 캠페인 | 목록, 등록, 상세 화면으로 구성됩니다. 상세에서 성공률, 실패 사유, Edge별 다운로드를 확인합니다. |
| `/artifacts` | 파일 | 펌웨어와 서명을 등록하고, 파일별 캠페인을 조회합니다. |
| `/edges` | CDN Edge 현황 | Edge 상태, 배정 차량 수, 장애와 복구 기록을 표시합니다. |

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/screen-campaigns.webp" alt="캠페인 목록 화면"><br>
      <b>캠페인 목록</b><br>
      상태와 차종으로 캠페인을 필터링합니다.
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/screen-artifacts.webp" alt="파일 목록 화면"><br>
      <b>파일 목록</b><br>
      등록된 펌웨어의 버전, SHA-256, 서명 키를 확인합니다.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/screen-campaign-new.webp" alt="캠페인 등록 화면"><br>
      <b>캠페인 등록</b><br>
      카나리 단계별 비율, 자동 승격 조건, 자동 중단 기준을 설정합니다.
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/screen-campaign-detail.webp" alt="캠페인 상세 화면"><br>
      <b>캠페인 상세</b><br>
      성공률과 실패 사유, Edge별 다운로드 수를 확인합니다.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/screen-vehicle.webp" alt="차량 상세 화면"><br>
      <b>차량 상세</b><br>
      현재 버전, 위치, 배정된 Edge, 업데이트 이력을 확인합니다.
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/screen-edges.webp" alt="CDN Edge 현황 화면"><br>
      <b>CDN Edge 현황</b><br>
      Edge 상태와 배정 차량 수, 캠페인별 다운로드 수를 확인합니다.
    </td>
  </tr>
</table>

위 화면은 로컬 환경에서 예시 데이터와 예시 배경 지도로 촬영했습니다.

## 주요 기능

| 기능 | 동작 |
| --- | --- |
| 실시간 갱신 | SSE를 먼저 연결한 뒤 전체 현황을 조회하고, 이후 변경분만 합칩니다. 연결과 조회 사이의 변경도 누락되지 않습니다. |
| 연결 복구 | 연결이 끊기면 대기 시간을 늘리며 3회까지 재연결하고, 마지막으로 받은 이벤트 다음부터 이어서 수신합니다. 실패 시 화면에서 다시 연결할 수 있습니다. |
| 차량 지도 | 가까운 차량을 하나로 묶어 대수를 표시하고, 배정된 Edge의 비율을 테두리 색으로 나타냅니다. |
| 카나리 설정 | 캠페인 등록 시 단계별 비율, 우선 지역이나 공장, 자동 승격 조건, 자동 중단 기준을 지정합니다. |
| 응답 검증 | 서버 응답과 SSE 이벤트를 Zod로 검증한 뒤 사용합니다. |
| 화면별 로딩 | 화면을 처음 열 때 필요한 코드만 다운로드해 첫 화면의 크기를 줄입니다. |

관리자 토큰은 브라우저 탭의 `sessionStorage`에만 저장하며, 탭을 닫으면 삭제됩니다.

## 로컬 실행

Node.js 24 이상, pnpm 10, 실행 중인 OTA Server가 필요합니다. 서버 실행 방법은 [orbit-server](https://github.com/ORBIT-CLOUD-LABS/orbit-server)에 있습니다.

1. 패키지를 설치하고 환경 변수 파일을 생성합니다.

   ```bash
   corepack enable
   pnpm install
   cp .env.example .env.local
   ```

2. `.env.local`에 다음 두 값을 입력합니다.

   ```properties
   VITE_API_BASE_URL=/api/v1
   VITE_MAP_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
   ```

3. 개발 서버를 실행합니다.

   ```bash
   pnpm dev
   ```

`http://localhost:5173`에 접속해 관리자 토큰을 입력합니다. orbit-server를 `local` 프로필로 실행한 경우 토큰은 `local-admin-token`입니다.

## 설정

| 환경 변수 | 내용 |
| --- | --- |
| `VITE_API_BASE_URL` | API 기준 주소. 운영에서는 서버와 같은 주소를 사용하므로 경로만 지정합니다. |
| `VITE_MAP_TILE_URL` | 지도 타일 주소. `{z}`, `{x}`, `{y}`를 포함해야 합니다. |
| `DEV_PROXY_TARGET` | 개발 서버가 `/api` 요청을 전달할 서버. 기본값은 `http://localhost:8080`입니다. |

`VITE_`로 시작하는 값은 빌드 결과에 그대로 포함되므로 비밀값을 넣지 않습니다.

## 테스트

```bash
pnpm verify
```

린트, 형식, 타입, 테스트, 빌드를 순서대로 검사합니다. PR에서도 같은 명령이 GitHub Actions에서 실행됩니다.
테스트는 MSW가 API 응답을 대신하므로 서버 없이 실행됩니다.

## 배포

1. 작업 브랜치를 `develop`에 머지합니다.
2. `develop`에서 `main`으로 머지하면 GitHub Actions가 이미지를 GHCR에 push하고, 버전을 하나 올려 태그를 지정합니다.
3. [orbit-gitops](https://github.com/ORBIT-CLOUD-LABS/orbit-gitops)에 배포 PR이 생성되고, 검사를 통과하면 자동으로 머지됩니다.
4. Argo CD가 OTA Main과 Sub 클러스터에 반영합니다.

운영 환경에서는 nginx가 화면을 제공하고, 같은 주소의 `/api` 요청은 orbit-server로 전달됩니다. 자세한 내용은 [docs/deploy.md](docs/deploy.md)에 있습니다.

## 문서

| 문서 | 내용 |
| --- | --- |
| [docs/data-fetching.md](docs/data-fetching.md) | REST, TanStack Query, SSE 사용 규칙 |
| [docs/styling.md](docs/styling.md) | 색상과 글꼴 토큰, Tailwind 사용 규칙 |
| [docs/react/](docs/react) | 컴포넌트, 접근성, 화면 테스트, 브라우저 보안 |
| [docs/typescript/](docs/typescript) | 타입, 폴더 구조, 린트와 CI |
| [docs/decisions/](docs/decisions) | 관리자 토큰 저장 방식의 결정 기록 |
| [docs/deploy.md](docs/deploy.md) | 접속 방법과 배포 흐름 |

전체 시스템은 [ORBIT 소개](https://github.com/ORBIT-CLOUD-LABS)에서 확인할 수 있습니다.
