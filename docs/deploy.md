# 배포

캠페인 대시보드는 `https://campaign.orbit-labs.space`에서 연다. OTA Main·Sub 클러스터에 nginx 파드로 올라가고, orbit-server와 같은 이름을 쓴다.

| 경로 | 받는 곳 |
| --- | --- |
| `/` | 이 저장소 이미지 (`ghcr.io/orbit-cloud-labs/orbit-visualization`) |
| `/api` | orbit-server |

같은 origin이라 CORS가 필요 없다. 빌드할 때 `VITE_API_BASE_URL`은 `/api/v1`, `VITE_MAP_TILE_URL`은 OpenStreetMap 공개 타일(`https://tile.openstreetmap.org/{z}/{x}/{y}.png`)로 넣는다(`Dockerfile`의 `ARG`).

## 접속

- 내부 주소라 Tailscale을 켠 팀원과 io에서만 열린다.
- 리버스 프록시(rp-core)가 GitHub 로그인을 먼저 받는다. ORBIT-CLOUD-LABS의 `orbit` 팀만 통과한다.
- 로그인 뒤 첫 화면에 관리자 토큰을 넣는다. 토큰은 서버가 쓰는 것과 같은 값 하나이고, Vault에서 복사한다.

```sh
export VAULT_ADDR=https://vault.orbit-labs.space:8200 VAULT_CACERT=~/.orbit/vault-ca.crt
vault login -method=github -no-print
vault kv get -mount=secret -field=ADMIN_TOKEN orbit/k3s/orbit-server
```

## 배포 흐름

사람 승인은 `develop` → `main` PR 머지 한 번이다.

1. `main`에 머지하면 `Release` 워크플로(`.github/workflows/release.yml`)가 이미지를 빌드해 `sha-<커밋 7자리>` 태그로 GHCR에 올린다.
2. 직전 버전 태그(`v*`)의 patch를 하나 올린 버전을 정한다. 첫 버전은 `1.0.0`이다. 같은 이미지에 버전 태그(`1.0.1`)를, 그 커밋에 Git 태그(`v1.0.1`)를 붙인다.
3. orbit-gitops에 `release/orbit-visualization-<버전>` 배포 PR을 연다. `ota/base/kustomization.yaml`의 이 이미지 `newTag`·`digest`만 바꾼다.
4. orbit-gitops Manifest Checks가 통과하면 그 저장소의 Deploy PR merge 워크플로가 봇으로 머지한다.
5. Argo CD가 OTA Main·Sub에 같은 digest로 배포한다.

- `main` 브랜치는 첫 릴리스 때 `develop`에서 만든다. 만드는 push도 `main` push라 첫 릴리스(`1.0.0`)가 돈다.
- 버전 라벨을 쓰지 않는다. `main` 머지마다 patch가 하나씩 오른다. orbit-gitops 검사가 `sha-` 태그를 받지 않아 버전 태그를 붙인다.
- 릴리스는 한 번에 하나씩 돈다. 더 높은 버전의 배포 PR이 이미 열려 있으면 새 PR을 열지 않고, 새 PR을 열면 더 낮은 버전의 배포 PR은 닫는다.
- orbit-gitops에 이 이미지 항목이 없으면(첫 배포 전) 이미지와 태그만 만들고 경고를 남긴다. 첫 배포는 그 버전과 digest를 사람이 orbit-gitops에 넣는다.
- 되돌릴 때는 orbit-gitops 배포 커밋을 revert한다.

## 필요한 설정

| 위치 | 값 |
| --- | --- |
| 이 저장소 Actions variables | `GITOPS_APP_CLIENT_ID` (orbit-server와 같은 `orbit-cloud-gitops-bot` App) |
| 이 저장소 Actions secrets | `GITOPS_APP_PRIVATE_KEY` |
| `orbit-cloud-gitops-bot` App 설치 | orbit-gitops (이미 있음). 토큰은 orbit-gitops만 대상으로 만든다 |
| GHCR 패키지 `orbit-visualization` | 클러스터가 받을 수 있게 공개 |

## 로컬에서 이미지 확인

```sh
docker build -t orbit-visualization .
docker run --rm -p 8080:8080 orbit-visualization
```

`http://localhost:8080`에서 화면은 뜨지만 `/api`가 없어 데이터는 오지 않는다. 데이터까지 보려면 `pnpm dev`를 쓴다(`DEV_PROXY_TARGET`).
