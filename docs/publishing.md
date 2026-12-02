# Open VSX 게시

게시 대상은 `uoohyo.ccstudio-loc-ko`입니다. `ccstudio-loc-template`은 개발용 저장소로, 생성 검증만 수행하며 확장으로 게시하지 않습니다.

## CI 산출물

`validate.yml`은 push·PR·수동 실행에서 카탈로그, 테스트, VSIX 내용을 검증합니다. `language-pack-vsix` artifact에 VSIX와 `SHA256SUMS`를 30일간 보관합니다. 템플릿 저장소의 `generated-language-pack-vsix`는 영어 원문을 담은 생성 시험용이며 실제 프랑스어 번역 배포본이 아닙니다.

게시 전 해당 main 커밋의 CI가 성공해야 합니다. 지원하는 Windows·macOS·Linux CCS 기준 설치본에서 설치·업그레이드·적용·재시작·해제·제거와 주요 화면을 확인합니다. 자동 GUI 검사는 격리된 시험 프로필과 작업공간을 사용하며, 기존 사용자 설정과 작업공간을 보존합니다. Actions에서 내려받은 최종 VSIX의 실행 코드·번역·매니페스트를 GUI 검증본과 파일별로 대조합니다. CI가 실제 CCS 화면 또는 하드웨어 시험을 대신하지는 않습니다.

## 첫 게시 인증

1. Open VSX에 GitHub 계정으로 로그인하고 Eclipse 계정을 연결한 뒤 Publisher Agreement에 동의합니다.
2. `uoohyo` namespace의 Contributor 또는 Owner 권한을 확보합니다. 생성자는 Contributor로 게시할 수 있으며, 소유권 승인 전에는 미인증으로 표시됩니다.
3. 한국어 팩 GitHub 저장소의 `Settings → Environments → open-vsx`에서 `OVSX_PAT` Secret을 등록합니다. 토큰은 채팅·소스·로그에 남기지 않습니다.

## 버전 배포

1. `package.json`과 `package-lock.json` 버전을 맞추고 `CHANGELOG.md`에 `## 0.1.0 - YYYY-MM-DD` 형식으로 배포 내용을 기록합니다.
2. main에 커밋·push하고 그 커밋의 `Validate language pack` 성공과 다운로드한 VSIX를 확인합니다.
3. 같은 커밋에 버전 태그를 생성해 push합니다.

```sh
git tag v0.1.0 <검증한-커밋-SHA>
git push origin v0.1.0
```

`publish.yml`은 태그·버전·main 이력을 확인한 뒤 해당 커밋의 성공한 main CI에서 VSIX를 내려받습니다. 새로 패키징하지 않습니다. SHA-256과 소스 내용 검사를 통과한 파일을 GitHub Release 초안에 보관하고 Open VSX에 게시한 후 Release를 공개합니다. 두 배포처에 같은 VSIX를 사용합니다.

Open VSX의 업로드 성공 후 실제 파일을 다시 내려받아 SHA-256을 확인합니다. 메타데이터가 아직 조회되지 않으면 5초 간격으로 최대 약 12분 동안 재조회합니다. 같은 버전이 이미 있다면 바이트가 일치할 때만 게시를 생략하며, 다르면 실패합니다. 같은 버전을 다른 내용으로 덮어쓰지 말고 버전을 올립니다.

## 실패 후 재실행

Actions의 `Publish language pack → Run workflow`에서 기존 태그를 입력하거나 실패한 작업을 재실행합니다. Release 초안이 있으면 그 파일을 재사용하므로 CI artifact 보관 기간이 지나도 게시 단계를 이어갈 수 있습니다. Release 생성·첨부 도중 실패했다면 초안에 VSIX와 `SHA256SUMS`가 모두 있는지 먼저 확인합니다. 검증 CI가 아직 끝나지 않은 경우에는 완료 후 재실행합니다.

## Trusted Publishing 전환

Namespace Owner 승인, Publisher Agreement, 최초 활성 게시 버전이 준비되면 Open VSX의 `Settings → Trusted Publishers`에 다음 정보를 등록합니다.

| 항목 | 값 |
| --- | --- |
| Namespace | `uoohyo` |
| Extension | `ccstudio-loc-ko` |
| Provider | GitHub Actions |
| Organization or User | `uoohyo` |
| Repository | `ccstudio-loc-ko` |
| Workflow filename | `publish.yml` |
| Environment | `open-vsx` |

등록을 확인한 다음 GitHub 환경의 `OVSX_PAT` Secret을 제거하면 workflow가 `--trusted-publishing`으로 전환됩니다. 이전 Open VSX 토큰도 폐기합니다. GitHub 환경의 배포 허용 ref는 `v*` 태그로 제한합니다. 수동 복구 실행 시에도 해당 태그를 실행 ref로 선택합니다.

## 게시 확인

- Open VSX의 확장 이름, 버전, 아이콘, README, 라이선스 표시를 확인합니다.
- GitHub Release에서 VSIX와 `SHA256SUMS`를 다운로드할 수 있는지 확인합니다.
- CCS 확장 검색에서 발견·설치되는지 실제로 확인합니다. API 게시 성공과 CCS 검색 반영은 구분합니다.

공식 문서: [게시](https://github.com/eclipse-openvsx/openvsx/wiki/Publishing-Extensions), [Namespace 권한](https://github.com/eclipse-openvsx/openvsx/wiki/Namespace-Access), [Trusted Publishing](https://github.com/eclipse-openvsx/openvsx/wiki/Trusted-Publishing).

## 패키지 표시 정보

`package.json`의 검색 키워드에는 CCStudio, CCS, Code Composer Studio, language pack, localization, Theia, ko, Korean, 한국어, 언어팩이 포함됩니다. 홈페이지는 [GitHub 저장소](https://github.com/uoohyo/ccstudio-loc-ko), 오류 신고는 [Issues](https://github.com/uoohyo/ccstudio-loc-ko/issues)로 연결합니다. 변경 이력은 루트의 [CHANGELOG.md](../CHANGELOG.md)에 기록하며 VSIX에도 포함합니다. 게시 전 `Unreleased` 항목에 실제 배포 버전과 날짜를 반영합니다.

확장 아이콘은 `imgs/icon.png`(256×256px PNG)이며 `package.json`의 `icon`에서 참조합니다. README 배너는 `imgs/ccstudio-loc-ko_banner.png`(1280×640px)를 너비 800px로 표시합니다. 두 이미지 모두 VSIX에 포함됩니다. 아이콘 교체 시 최소 128×128px를 유지합니다. SVG는 `vsce` 게시용 아이콘으로 사용할 수 없습니다.

규격: [Extension Manifest](https://code.visualstudio.com/api/references/extension-manifest), [Publishing Extensions](https://code.visualstudio.com/api/working-with-extensions/publishing-extension).
