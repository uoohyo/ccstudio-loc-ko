# 파일 기반 UI 원문 조사

CCS `21.1.0.12__1.12.1` 전체 기능 설치본을 파일로 조사한다. CCS 프로세스나 설치 모듈을 실행하지 않는다. 조사 대상은 `/mnt/c/ti/ccs2110/ccs`이며, 설정·작업공간·프로필·설치 파일을 변경하지 않는다.

## 재현

```sh
python3 tools/audit_sources.py --ccs /mnt/c/ti/ccs2110/ccs --ast --extension-runtime --output .local/source-audit.json
CCS_TYPESCRIPT=/mnt/c/ti/ccs2110/ccs/theia/resources/app/plugins/vscode.html-language-features/extension/server/node_modules/typescript/lib/typescript.js node tests/source-ast.test.cjs
python3 -m unittest discover -s tests -p test_audit_sources.py
```

`--ccs`는 `theia`, `eclipse`, `ccs_base`를 포함하는 디렉터리다. `--ast`는 설치된 TypeScript 5.6.3 파서를 읽어 구문 트리를 분석한다. CCS 구현 모듈을 `require`하거나 호출하지 않는다. `--extension-runtime`은 번들 확장의 JavaScript·HTML을 추가하며 `--ast`와 함께 사용한다. 두 옵션을 생략하면 정규식·XML·확장 선언 검사만 수행한다.

원문을 포함한 JSON 결과는 Git과 VSIX에서 제외되는 `.local`에 저장한다. 결과의 `file`, `line`, `kind`, `text`, `status`, `area`로 원문과 판정을 추적한다. 구문 파서 테스트는 `CCS_TYPESCRIPT`가 없으면 생략된다. 일반 CI 성공을 설치본 구문 분석 성공으로 해석하지 않는다.

## 조사 범위와 결과

2026-12-01 파일 조사에서 총 2,497개 파일을 읽었다.

| 영역 | 파일 수 |
| --- | ---: |
| compiler toolDefinitions·DebugServer propertyDB XML | 465 |
| app.asar의 TI browser/electron-browser JavaScript·GUI Composer TSX | 495 |
| 번들 확장 package.json·영어 NLS | 44 |
| 번들 확장 JavaScript·MJS 구현 및 데이터 | 1,488 |
| 번들 확장 HTML | 5 |

아카이브와 XML 465개의 고정 해시가 일치했다. 아카이브 SHA-256은 `2b610ae58836b8cc04db73a163afa41ef84823d6b1c2a6317dd831a57270825e`다. 조사 도구는 해시 불일치를 보고하며 기준을 자동 갱신하지 않는다.

구문 오류는 0개였다. ID 대입 505곳, 설정 ID 참조 24곳, Shadow DOM 구성요소 선언 124개, `.html` 대입 12곳을 기록했다. ID 대입에는 서비스 ID도 있고 `.html` 대입에는 HTML 언어 서버의 모드 등록도 있다. 이를 화면·웹뷰 개수로 세지 않는다. C2000 MCP 도구 설명의 긴 문자열 2곳은 분석 깊이 제한에 도달했으며 `syntax.limits`에 남는다.

| 판정 | 출현 횟수 | 판정별 고유 문자열 |
| --- | ---: | ---: |
| catalogued | 28,090 | 3,667 |
| catalogued-trimmed | 27 | 26 |
| catalogued-template | 54 | 47 |
| review-required | 282,326 | 32,480 |
| dynamic-review-required | 400 | 349 |
| value-bound-review-required | 1,771 | 198 |

**이 숫자는 미번역 UI 수나 번역률이 아니다.** 레지스터 데이터의 검토 후보가 260,972회, HTML 매니페스트·릴리스 문서 후보가 15,307회, 언어 서버 후보가 4,516회 포함된다. 같은 원문이 다른 화면의 카탈로그에 있으면 `catalogued`가 될 수 있다. 앞뒤 공백 제거 후 일치는 별도 판정으로 남기며 위치별 적용을 보장하지 않는다.

TI 프런트엔드의 정적 검토 후보는 58회·고유 50개, GUI Composer는 29회·고유 27개다. 서비스 이름·제품명·진행 표시도 섞여 있다. 동적 후보와 값 결합 후보는 이 수치에 포함하지 않는다. 전체 목록은 조사 JSON의 `candidates`, 영역별 집계는 `areaCounts`에 있다.

## 누락 원인과 보완

경로는 고정 설치본의 `app.asar` 내부 경로다. `@ccs/`와 `@theia/`, `@guicomposer/` 앞에는 `node_modules/`가 붙는다.

| 원인 | 파일 근거 | 처리 |
| --- | --- | --- |
| 조건식·지역 상수·문자열 결합을 단일 리터럴 추출기가 놓침 | `@ccs/ccstudio-debug/lib/browser/graph-view/graph-view-display-properties-dialog.js:72`, `memory-allocation-view/memory-allocation-view.js:32`, `stack-usage-view/stack-usage-view.js:193` | 조건 분기·상수·결합 문자열을 구문 분석하고 그래프 제목·빈 보기 안내를 등록 |
| 보기 ID에 인스턴스 번호가 붙음 | `@ccs/ccstudio-debug/lib/browser/register-view/register-view.js:63`, `graph-view/graph-view.js:83` | 등록된 기본 ID와 숫자 접미사를 대조하고 제목의 인스턴스 번호 보존 |
| 그래프 제목에 별도 접두사가 붙음 | `@ccs/ccstudio-debug/lib/browser/graph-view/graph-view.js:84` | 실제 `Graph - …` 형식을 기준으로 네 종류 등록 |
| 구성요소의 실제 Shadow DOM 경로가 다름 | `@guicomposer/library/src/gc-widget-xds-register-view/gc-widget-xds-register-view.tsx:695`, `:758` | `gc-widget-xds-register-view` 안의 heading 속성 4개에 전용 범위 지정 |
| 설정 제목이 설정 ID에서 생성됨 | `@theia/preferences/lib/browser/util/preference-tree-label-provider.js:31`, `views/components/preference-node-renderer.js:245` | 24개 ID 참조에서 유도한 19종 제목을 실제 설정 행 선택자로 등록; ID·설정값 보존 |
| JSX 자식·Markdown·HTML 문구가 선언 파일 밖에 존재 | GUI Composer TSX, 번들 확장의 `out`, `dist`, HTML | JSX·Markdown 호출·HTML 텍스트/속성 수집; 확장 호스트·웹뷰는 별도 영역으로 보고 |
| 화면 헤더를 input.defaultValue로 구현 | `@ccs/ccstudio-debug/lib/browser/source-lookup/source-lookup-dialog.js:80` | 3개 헤더를 값 결합 후보로 분리; 일반 입력값 치환 금지 |

카탈로그에는 보기 제목 14개, 고정 문구 54개, 표시 속성 8개, 변수 보존 형식 2개를 추가했다. 번호가 있는 보기 제목은 회귀 테스트로 번역·번호 보존·원문 복원을 확인했다. 카탈로그와 선택자는 한국어 팩과 템플릿에 동일하게 반영했다. 추가된 문구의 실제 CCS 화면 적용은 이 파일 조사에서 실행 검증하지 않았다.

## 별도 적용 경로가 필요한 누락

| 위치 | 확인된 내용 | 현재 판정 |
| --- | --- | --- |
| 소스 경로 매핑 | Module / Compilation Directory / Local Source Directory가 비활성 input의 값으로 표시됨 | 표시 전용 입력이라는 조건을 검증하는 별도 처리 필요; 일반 값 번역 제외 |
| C2000 IDEA 레지스터 호버 | `plugins/c2000-idea/extension/out/src/register.js:1020`의 Markdown 링크·접근 설명 | 표준 package NLS 키가 없으며 확장 호스트가 생성; 현재 UI 범위로 덮이지 않음 |
| 레지스터 데이터 설명 | 같은 파일 `:413`, `:424`, `:934`가 데이터 설명을 생성 코드 주석·보고서에 사용 | 데이터 파일 일괄 치환 금지; 표시와 코드 생성 경로 분리 필요 |
| C2000 마이그레이션 웹뷰 | `plugins/c2000-idea/extension/out/src/migration.js:264`에서 HTML 생성 | iframe 내부 전용 적용 경로 필요 |
| CCStudio AI·Project 웹뷰 | 각각 `plugins/ccstudio-ai/extension/dist/extension.js:2`, `plugins/ccstudio-project/extension/dist/extension.js:1`의 HTML 생성 | 상위 문서 선택자가 내부 웹뷰까지 도달한다고 판단하지 않음 |
| GUI Composer의 상태·인증·도움말 | Register Map, Written, 인증 안내, 구성요소 도움말 등 | 선언 여부와 실제 호스트·중첩 경계를 추가 대조해야 함 |
| 파일 선택·대상 연결·업데이트 오류 | 실행 조건·백엔드 응답·OS 대화상자에서 생성되는 문구 | 정적 원문만으로 적용·기능 보존 판정 불가 |

## 검증 경계

분석은 설치된 파일의 제한된 정적 해석이다. 다른 모듈에서 가져오는 상수, 임의 함수 반환값, 런타임 데이터 흐름, 서버 응답, 원격 웹 콘텐츠는 완전히 해석하지 않는다. 문자열 조합은 최대 32개, 참조 깊이는 제한하며 한계 도달 위치를 기록한다. 번들 확장의 `node_modules`, 소스 맵, HTML 안의 script/style/pre/code 본문은 제외한다. CCS의 모든 백엔드·기기 데이터·외부 웹 자산을 전수 검사한 결과가 아니다.

입력값·코드·콘솔·레지스터 이름·주소·프로젝트명은 보존한다. 디버거 ChoiceList/RadioButton, 확장 enum, input.defaultValue는 카탈로그 등록과 무관하게 값 결합 후보로 유지한다. 명시적 value가 없는 option은 표시 텍스트가 데이터이므로 번역하지 않는다.

이번 결과는 파일 조사, 카탈로그 검증, 단위 테스트의 근거다. 실제 화면·하드웨어·설치 업그레이드·모든 재시작 조합이 검증됐다는 의미가 아니다. 실행 검증 범위는 [검증 보고서](validation-report.md)에서 구분한다.

## 실제 화면 적용 경로

늦게 생성되는 대화상자 본문은 제목 선택자의 `:has()` 일치 시점을 바꾼다. 메모리 속성 제목은 본문 내부가 아니라 대화상자 루트 아래에 있다. 컨테이너 제목은 표시 객체뿐 아니라 각 보기의 `originalContainerTitle`에도 저장된다. 프로젝트 명령 중 일부는 `label_default`·`label_override` getter를 사용하고, 선택 프로젝트 명령에는 프로젝트명이 붙는다. 카탈로그에 원문이 있어도 이 경로를 검사해야 실제 제목과 호버 적용을 확인할 수 있다.

이 경로의 번역·복원·실행 함수 보존은 `tests/overlay.test.mjs`와 `tests/static-ui.browser.mjs`가 검사한다. 실제 화면 검사 범위는 [검증 보고서](validation-report.md)를 따른다.
