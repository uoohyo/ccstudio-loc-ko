<!-- markdownlint-disable MD033 MD041 -->
<p align="center">
  <img src="./imgs/ccstudio-loc-ko_banner.png" alt="Korean Language Pack for CCStudio IDE" width="800" />
</p>

<p align="center">
  <a href="https://github.com/uoohyo/ccstudio-loc-ko/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/uoohyo/ccstudio-loc-ko/validate.yml?branch=main&amp;label=validate&amp;logo=github-actions&amp;style=flat-square" alt="Validate language pack" /></a>
  <a href="https://github.com/uoohyo/ccstudio-loc-ko/blob/main/sources.lock.json"><img src="https://img.shields.io/badge/CCS-21.1-red?style=flat-square" alt="CCStudio IDE 21.1 baseline" /></a>
  <a href="https://github.com/uoohyo/ccstudio-loc-ko/blob/main/package.json"><img src="https://img.shields.io/badge/VS_Code_API-1.110.1-blue?style=flat-square" alt="VS Code API 1.110.1 baseline" /></a>
  <a href="https://github.com/uoohyo/ccstudio-loc-ko/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-see_notices-yellow?style=flat-square" alt="License notices" /></a>
</p>
<!-- markdownlint-enable MD033 MD041 -->

## 개요

CCStudio IDE **21.1.0.12__1.12.1**용 커뮤니티 한국어 언어팩입니다. VS Code API **1.110.1**, Theia **1.70.2**를 기준으로 제작했습니다. TI 공식 확장이 아닙니다.

## 적용 방식

일반 언어팩은 공통 메뉴·편집기·Theia 문구를 번역합니다. TI가 영어로 직접 작성한 메뉴·명령 제목은 함께 제공하는 Windows 보조 기능으로 번역합니다. 보조 기능은 CCS의 전용 검사 파이프를 사용하며, TCP 디버깅 포트나 CCS 설치 파일 수정을 요구하지 않습니다.

1. CCS의 Extensions 화면에서 `uoohyo.ccstudio-loc-ko`를 검색해 설치하거나 `Install from VSIX...`로 패키지를 설치합니다.
2. 확장 설치 후 안내의 **적용하고 다시 시작**을 누릅니다. 이 버튼이 보조 실행기를 설정하고 같은 작업 공간으로 CCS를 다시 엽니다. 일반 재시작만으로 최초 설정을 대신하지 않습니다. 저장하지 않은 파일에 대한 CCS의 확인 절차는 유지됩니다.
3. 이후에는 자동 번역 모드로 실행됩니다. 만들어진 **CCStudio IDE (Localized)** 바탕 화면 바로가기를 사용하면 일반 모드에서 다시 시작하는 단계를 줄일 수 있습니다.

보조 기능을 사용하지 않을 때는 자동 적용을 해제한 뒤 `Configure Display Language`에서 `한국어`를 선택하고 화면을 다시 불러옵니다.

일반 실행 경로로 CCS를 시작하면 확장이 준비된 후 번역 모드로 다시 시작할 수 있습니다. 지원되는 Windows CCS에서 최초 안내를 수락하면 자동 적용을 설정합니다. 자동 적용을 해제했거나 이전 버전에서 적용을 미뤘다면 명령 팔레트에서 `CCStudio Language Pack: TI 전용 번역 자동 적용 설정`을 실행합니다.

보조 기능은 CCS에 포함된 Node.js를 사용합니다. Node.js나 Python을 별도로 설치할 필요가 없습니다. 이 도구들은 확장 개발·검증 시에만 필요합니다.

## 번역 범위

- VS Code 기반 문구 14,703개 / 원본 고유 키 17,354개
- VSIX로 표현 가능한 Theia 문구 1,438개
- TI 명령 제목 306개, 별도 메뉴 문구 150개, 상위 메뉴 2개
- 시작 화면의 고정 문구 17개

등록 수치는 CCS 전체 화면의 번역 완료율이 아닙니다. 실제로 표시되지 않는 VS Code 항목도 포함되어 있습니다. 프로젝트 설정의 모든 대화상자, 외부 웹뷰, 컴파일러·링커 출력은 완전 번역 대상에 포함되지 않습니다. 프로젝트명, 소스 코드, 파일 경로, 주소, 레지스터 값, 빌드 로그는 변경하지 않습니다.

## 자동 적용 해제

명령 팔레트에서 `CCStudio Language Pack: TI 전용 번역 자동 적용 해제`를 실행합니다. 전용 바로가기가 제거되고 이후 실행에서 자동 전환하지 않습니다. 일반 언어팩은 유지됩니다. 표시 언어는 `Configure Display Language`에서 변경할 수 있습니다.

확장을 제거하거나 비활성화하기 전 자동 적용 해제를 먼저 실행하고 CCS를 종료합니다. 전용 바로가기의 연결 대상 확장이 사라진 경우에는 원래 CCS를 실행하도록 구성되어 있습니다.

## 호환성과 복원

보조 기능은 검증된 `app.asar` SHA-256과 일치하는 설치본에서만 동작합니다. CCS 업데이트 후 해시가 달라지면 보조 기능을 적용하지 않습니다. 설치 파일을 되돌릴 필요 없이 일반 CCS 실행과 표준 언어팩을 사용할 수 있습니다.

번역 모드의 `Relaunch CCS` 명령은 보조 실행기를 통해 다시 시작합니다. 여러 CCS 창을 동시에 자동 전환하는 사용 방식은 검증 범위에 포함되지 않습니다.

자동 적용의 한글 경로 지원은 검증을 통과하지 못했습니다. 현재 검증된 설치·프로필 경로는 영문 경로이며 공백은 허용됩니다.

검사 파이프의 수명은 CCS 세션과 연결됩니다. 보조 프로세스를 강제로 종료하지 마세요. 번역 처리 오류가 발생하면 번역 변경을 복원하고 CCS가 정상 종료될 때까지 연결을 유지하도록 설계했습니다.

## 배포 파일

검증 workflow의 `language-pack-vsix` artifact에서 VSIX와 `SHA256SUMS`를 다운로드할 수 있습니다. 공개 배포본은 [GitHub Releases](https://github.com/uoohyo/ccstudio-loc-ko/releases)에 보관합니다. 버전 배포 절차는 [게시 안내](docs/publishing.md)를 참조하세요.

## 개발 및 검증

```sh
python3 tools/catalog.py validate
python3 -m unittest discover -s tests
npm ci
npm test
npm run package
```

Windows에서는 `python3` 대신 `py -3`를 사용할 수 있습니다. `sources.lock.json`과 `translation-status.json`에 기준 소스와 번역 재사용·제외 항목을 기록했습니다.

Microsoft 번역은 고정한 vscode-loc 커밋에서 가져왔으며, 동일한 영어 원문에 대응하는 번역이 하나뿐인 경우에 한해 누락 키에도 재사용했습니다. 자리표시자가 맞지 않는 번역 7개는 채택하지 않았습니다.

검증 환경·실측 결과·제한 사항은 [검증 보고서](docs/validation-report.md)를 참조하세요.

## 문서 및 관련 프로젝트

- [변경 이력](CHANGELOG.md)
- [검증 보고서](docs/validation-report.md)
- [패키징 및 Open VSX 게시](docs/publishing.md)
- [Language Pack for CCStudio IDE](https://github.com/uoohyo/ccstudio-loc-template): 다른 언어의 번역과 확장 제작을 위한 템플릿

## 라이선스

원본 도구와 문서는 [MIT License](LICENSE)를 따릅니다. Microsoft·Theia·TI에서 가져온 자료에는 [개별 라이선스 고지](licenses/)가 적용됩니다. TI 파생 문구에는 TI 기기 사용 제한이 있으며, CCS 설치 아카이브·컴파일러·TI 구현 소스는 패키지에 포함하지 않습니다.
