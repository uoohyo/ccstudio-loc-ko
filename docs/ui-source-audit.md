# UI 원문 조사 범위

소스 검사는 화면을 열기 전에 번역 누락 후보를 찾는다. 카탈로그 등록은 화면 적용이나 기능 보존의 증명이 아니다.

## 실행

```sh
python3 tools/audit_sources.py --ccs /path/to/ccs --output .local/source-audit.json
```

`--ccs`는 `theia`, `eclipse`, `ccs_base`를 포함하는 디렉터리다. 설치 파일은 읽기만 한다. 결과에는 설치 원문이 포함되므로 Git·VSIX에서 제외되는 `.local`에 저장한다.

`archive.baselineMatches`와 메타데이터별 `baselineMatches`를 먼저 확인한다. `false`는 고정 기준과 불일치, `null`은 새로 발견했지만 기준 해시가 없는 파일이다. 도구는 불일치를 보고하며 그 자체로 실행을 실패시키지는 않는다.

## 자동 발견 대상

- `app.asar`의 `@ccs/*/lib/browser`, `electron-browser` JavaScript와 GUI Composer TSX
- 설치된 `com.ti.ccs.tooldefs.*`의 `resources/toolDefinitions`, `templates/toolDefinitions` XML
- `ccs_base/DebugServer/propertyDB/*.xml`
- 번들 확장의 `package.json` 및 `package.nls.json`

컴파일러 종류를 C2000에 한정하지 않는다. 새 메타데이터를 발견해도 `sources.lock.json`의 기준 해시는 자동 변경하지 않는다. 번들 확장 선언의 `%key%`는 영어 NLS 원문으로 해석하며 명령 ID·설정 기본값을 번역 문구로 취급하지 않는다.

## 기준 설치본

CCS `21.1.0.12__1.12.1`, Theia `1.70.2`, VS Code API `1.110.1` 전체 기능 설치본에서 1,004개 파일을 조사했다. 아카이브 해시와 고정된 XML 465개의 해시가 일치했다. 조사 파일은 XML 465개, 아카이브 내부 소스 495개, 번들 확장 선언·영어 NLS 44개다.

| 판정 | 출현 횟수 | 판정별 고유 문구 |
| --- | ---: | ---: |
| `catalogued` | 25,380 | 2,843 |
| `review-required` | 2,786 | 824 |
| `dynamic-review-required` | 115 | 104 |
| `value-bound-review-required` | 1,768 | 195 |
| `technical-identifier` | 2,712 | 170 |
| `upstream-interface-test` | 7 | 7 |

같은 문구가 여러 파일·판정에 나타날 수 있으므로 이 수치의 합을 UI 전체 문구 수나 번역률로 사용하지 않는다. `catalogued`는 동일 원문이 다른 화면에 등록된 경우도 포함한다. 위치별 선택자와 렌더링을 따로 확인해야 한다. 기술 식별자·인터페이스 시험 필드의 검토 결과는 `catalogs/source-review.json`에 기록한다.

## 표시 문구와 저장값

디버거의 `ChoiceList`, `RadioButton` 값과 확장 설정의 `enum`은 `value-bound-review-required`로 분류한다. 같은 원문이 카탈로그에 있어도 이 판정이 우선한다.

컴파일러 선택 항목처럼 표시와 `value`가 분리된 요소는 표시를 번역할 수 있다. `value`가 없는 HTML `option`은 표시 문자열이 저장값이 되므로 건너뛴다. 라디오 버튼은 입력값을 보존하고 연결된 라벨만 번역한다. 여러 줄 경고는 CCS가 줄별 텍스트 노드로 렌더링할 수 있어 전체 문자열 등록만으로 적용된다고 판단하지 않는다.

`tests/metadata-ui.mjs`는 실제 CCS 브라우저의 격리된 DOM 표본에서 메타데이터 라벨 2,008개, 입력값·선택값 보존, 원문 복원을 확인한다. 장치별 설정 화면을 모두 열거나 Flash 작업을 실행했다는 의미는 아니다.

## 실행 검사와 한계

메뉴·명령은 등록 ID와 실제 표시를 대조하고 실행 핸들러를 보존한다. 툴바·왼쪽 보기 아이콘은 실제 호버를 검사한다. 대상 구성의 Shadow DOM은 선언된 경계 안에서만 검사한다. 설치·언어 전환·재시작은 설치된 VSIX로 별도 검증한다.

추출기는 JavaScript 전체 구문 트리 분석기가 아니다. 간접 대입, JSX 자식 텍스트, 동적 조합, 백엔드 응답은 별도 검토가 필요하다. 번들 확장의 런타임 JavaScript와 외부 웹뷰는 선언 파일 검사에 포함되지 않는다. 다른 XML 디렉터리, OS 파일 선택 창, 장치 연결 후에만 나오는 화면도 자동 조사만으로 포괄하지 못한다. 빌드 콘솔 출력은 번역 대상에서 제외한다.

CI는 추출기 회귀 테스트와 번역 키·플레이스홀더를 검사한다. 라이선스가 필요한 CCS 원본 대조와 실제 Windows 실행은 로컬 검사다. 카탈로그 검증 통과만으로 릴리스나 전체 UI 번역 완료를 선언하지 않는다.
