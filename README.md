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

**완전 적용을 검증한 환경은 Windows입니다.** 표준 언어팩은 OS에 종속되지 않는 형식이지만 macOS·Linux CCS의 설치·표시는 검증하지 않았습니다. TI 전용 번역 보조 기능은 Windows에서만 실행됩니다.

## 설치 및 언어 선택

1. CCS의 Extensions 화면에서 `uoohyo.ccstudio-loc-ko`를 설치하거나 **Install from VSIX...**로 패키지를 설치합니다.
2. 확장 안내의 **적용하고 다시 시작**을 누릅니다. 같은 작업 공간으로 CCS를 다시 열고 표시 언어를 한국어로 설정하며 TI 전용 번역을 적용합니다. **나중에**를 누르면 설정을 변경하지 않습니다.
3. 이후 생성된 전용 바로가기로 실행하면 보조 실행기가 CCS와 함께 시작됩니다. 원래 CCS 실행 파일이나 바로가기로 실행하면 확장이 준비된 뒤 번역 모드로 한 차례 다시 시작할 수 있습니다.

표준 언어팩은 공통 메뉴·편집기·Theia 문구를, 함께 제공하는 보조 기능은 TI 메뉴·대화상자·보기 제목·툴팁을 번역합니다. 보조 기능은 CCS에 포함된 Node.js와 전용 검사 파이프를 사용합니다. 별도의 Node.js·Python 설치, TCP 디버깅 포트, CCS 설치 파일 수정은 필요하지 않습니다.

### Display Language에서 선택

| 사용자 동작 | 적용 결과 |
| --- | --- |
| 다른 표시 언어에서 `Configure Display Language` → `한국어` 선택 후 IDE의 재시작 안내 수락 | 확장이 언어 변경을 확인해 보조 기능을 준비하고 CCS를 다시 실행합니다. 확장의 추가 확인 창은 표시하지 않습니다. |
| 표시 언어가 이미 한국어인데 TI 번역이 꺼져 있음 | 명령 팔레트의 **CCStudio Language Pack (Korean): TI 전용 번역 자동 적용 설정**을 실행하고 **적용하고 다시 시작**을 누릅니다. 이미 선택된 `ko`를 다시 선택하는 것만으로는 언어 변경을 감지할 수 없습니다. |
| 공통 Display Language에서 영어 또는 다른 언어 선택 | 한국어 보조 번역을 해제하고 선택한 표시 언어를 유지합니다. |
| 확장 명령으로 자동 적용 해제 | 현재 한국어를 사용 중이면 표시 언어를 영어로 변경합니다. 다른 언어를 사용 중이면 그 언어를 유지합니다. |

CCS의 Display Language 재시작은 화면 다시 불러오기로 처리될 수 있습니다. 전용 파이프를 연결하려면 보조 실행기가 CCS 프로세스를 시작해야 하므로, 이때 창이 닫혔다 다시 열릴 수 있습니다. 저장하지 않은 문서에 대한 CCS의 확인 절차를 유지하며, 취소하면 현재 세션을 유지합니다.

## 자동 적용 해제와 제거

명령 팔레트에서 **CCStudio Language Pack (Korean): TI 전용 번역 자동 적용 해제**를 실행합니다. 해당 언어팩·프로필의 바로가기를 제거하고 자동 전환을 해제합니다. 비관리 세션에서 표시 언어도 바꿔야 하면 **적용하고 다시 시작** 확인을 요청합니다.

확장을 비활성화하거나 제거하려면 위 해제 명령을 실행한 뒤 Extensions에서 처리하세요. 확장이 실행되지 않으면 보조 기능은 활성 신호 만료 후 TI 번역을 복원합니다. 확장을 제거한 뒤에는 원래 CCS 바로가기로 실행할 수 있습니다. 보조 프로세스만 강제로 종료하면 연결된 CCS에 영향을 줄 수 있으므로 CCS 창을 정상 종료하세요.

전용 바로가기는 언어 ID, 확장 ID, 프로필 식별자를 포함합니다. 서로 다른 언어팩이나 프로필의 바로가기를 덮어쓰지 않습니다.

## 여러 언어팩 함께 사용

서로 다른 언어팩은 **서로 다른 `publisher.name`과 `languageId`**를 사용해야 합니다. 명령 ID, 저장 폴더, 바로가기를 확장·프로필별로 분리하며 같은 CCS 프로필의 보조 실행기는 한 번에 하나만 제어권을 갖습니다. 표시 언어를 바꾸면 선택된 언어팩으로 제어권을 넘깁니다. 사용하지 않는 한국어 팩의 해제 명령은 현재 다른 언어의 설정을 바꾸지 않습니다.

같은 언어와 같은 번역 영역을 제공하는 팩이 여러 개 있으면 보조 기능을 시작하지 않고 충돌하는 확장 ID를 안내합니다. 표준 언어팩의 번역 병합은 IDE가 처리하므로, 같은 언어팩은 하나만 활성화하거나 별도 CCS 프로필에서 사용하세요.

보조 실행기가 관리하는 CCS 프로세스에 여러 창이 열려 있으면 전체 재시작과 보조 표시 언어 변경을 보류합니다. 최초 적용 전과 언어 변경 전에는 추가 CCS 창을 정상 종료하세요. 비관리 세션의 여러 창 조합은 실행 검증 범위에 포함되지 않습니다.

## 번역 범위

| 영역 | 등록된 번역 |
| --- | ---: |
| VS Code 기반 문구 | 17,354 |
| VSIX로 표현 가능한 Theia 문구 | 1,438 |
| 명령 제목 | 454 |
| 명시적 메뉴 라벨 | 193 |
| 상위·하위 메뉴 | 34 |
| 보기 제목·아이콘 설명 | 14 |
| 별도 툴바 설명 | 14 |
| 프로젝트 진행 상태 | 2 |
| 고정 UI 문구 | 2,613 |
| 도구 설명·입력 안내 등 속성 문구 | 163 |
| 프로젝트명을 보존하는 제목 형식 | 1 |

프로젝트·고급 빌드·변수·실행 파일 작업·그래프·메모리·코어 그룹·직렬 포트·지원 화면의 고정 문구를 포함합니다. 상단 메뉴 제목의 괄호 접근 키 표기는 통일해 제거하며, 메뉴 항목의 실행 단축키는 변경하지 않습니다.

등록 수치는 CCS 전체 화면의 번역 완료율이 아닙니다. 실행 조건에 따라 나타나는 화면과 장치 연결이 필요한 화면은 소스 대조 범위와 실제 화면 검증 범위가 다릅니다. 외부 웹뷰, Shadow DOM 내부, 동적으로 합쳐지는 진단·장치 문구는 영어가 남을 수 있습니다. 프로젝트명·소스 코드·입력값·파일 경로·주소·레지스터 값·빌드 출력은 변경하지 않습니다.

## 호환성과 복원

보조 기능은 `sources.lock.json`의 `app.asar` SHA-256과 일치하는 설치본에서만 동작합니다. CCS가 업데이트되어 해시가 달라지면 보조 기능을 실행하지 않습니다. 설치 파일을 복원할 필요 없이 일반 CCS와 표준 언어팩을 사용할 수 있습니다.

VSIX 형식에는 CCS만 설치 대상으로 지정하는 조건이 없습니다. 다른 VS Code 호환 IDE에 설치될 수 있지만, 이 확장의 보조 기능은 Windows의 `CCStudio IDE` 또는 `Code Composer Studio`에서만 활성화됩니다. 다른 IDE에서는 안내·명령 등록·시작 파일 생성을 하지 않습니다. 표준 번역 contribution 자체를 다른 IDE가 읽는 것까지 차단하지는 못합니다.

검증된 경로는 영문 및 공백을 포함하는 Windows 경로입니다. 한글 경로의 자동 적용은 검증을 통과하지 못했습니다. 비정상 종료가 잠금 파일 생성 중 발생해 `.acquire` 파일이 남으면 자동 시작이 차단될 수 있습니다. 모든 관련 CCS·보조 프로세스가 종료됐는지 확인한 뒤 오류에 표시된 해당 잠금 파일만 제거하고 다시 시작하세요.

## 배포 및 개발

검증 workflow의 `language-pack-vsix` artifact에는 VSIX와 `SHA256SUMS`가 포함됩니다. 공개 배포본은 [GitHub Releases](https://github.com/uoohyo/ccstudio-loc-ko/releases)와 [Open VSX](https://open-vsx.org/extension/uoohyo/ccstudio-loc-ko)에서 받을 수 있습니다. 버전 태그를 기준으로 CI/CD가 게시합니다. 로컬 CCS 실측 검증은 CI의 정적 검증과 별도로 수행합니다.

```sh
python3 tools/catalog.py validate
python3 -m unittest discover -s tests
npm ci
npm test
npm run package
```

Windows에서는 `python3` 대신 `py -3`를 사용할 수 있습니다. 번역 출처와 영어 유지 항목은 `sources.lock.json`, `translation-status.json`에 기록합니다. 설치 원본·빌드 도구·개인 프로필은 패키지에 포함하지 않습니다.

화면을 열기 전 누락 후보를 찾으려면 `python3 tools/audit_sources.py --ccs /path/to/ccs --output .local/source-audit.json`을 실행하세요. 소스·메타데이터와 카탈로그를 대조하며, 판정과 실행 검증의 차이는 [UI 원문 조사 범위](docs/ui-source-audit.md)에 설명합니다.

## 문서 및 관련 프로젝트

- [변경 이력](CHANGELOG.md)
- [검증 보고서](docs/validation-report.md)
- [번역 검토](docs/translation-review.md)
- [UI 원문 조사 범위](docs/ui-source-audit.md)
- [패키징 및 Open VSX 게시](docs/publishing.md)
- [다른 언어팩 개발 템플릿](https://github.com/uoohyo/ccstudio-loc-template)

## 라이선스

원본 도구와 문서는 [MIT License](LICENSE)를 따릅니다. Microsoft·Theia·TI와 포함된 확장 유래 자료에는 [개별 라이선스 고지](licenses/)가 적용됩니다. TI 파생 문구에는 TI 기기 사용 제한이 있으며, CCS 설치 아카이브·컴파일러·TI 구현 소스는 패키지에 포함하지 않습니다.
