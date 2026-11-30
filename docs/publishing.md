# Open VSX 게시

패키지의 `publisher`는 `uoohyo`, 확장 이름은 `ccstudio-loc-ko`입니다. GitHub 저장소 생성만으로 Open VSX 게시 권한이 생기지는 않습니다.

1. Open VSX에 GitHub 계정으로 로그인하고 Eclipse 계정을 연결합니다.
2. 게시자가 Publisher Agreement를 읽고 동의합니다.
3. 게시용 토큰을 발급하고 `uoohyo` namespace의 게시 권한을 확보합니다.
4. 검증 보고서와 TI·Theia·Microsoft 라이선스 고지를 확인한 뒤, 검증한 VSIX를 게시합니다.

```sh
npx ovsx create-namespace uoohyo -p <TOKEN>
npx ovsx publish ccstudio-loc-ko-0.1.0.vsix -p <TOKEN>
```

Namespace 생성은 필요한 경우에만 실행합니다. 실제 토큰은 저장소·보고서·공유 로그에 남기지 않습니다. 게시 성공 후에는 CCS의 확장 검색과 설치를 별도로 확인합니다. 이 저장소의 검증 workflow는 게시를 수행하지 않습니다.

계정 약관 동의, namespace 권한 확인, 레지스트리의 게시 심사와 실제 업로드는 로컬 VSIX 제작과 별개입니다. 본 패키지는 TI 공식 확장이 아니며, 보조 기능은 Windows의 지정 CCS 버전에서만 검증합니다.

공식 절차: [Open VSX Publishing Extensions](https://github.com/eclipse-openvsx/openvsx/wiki/Publishing-Extensions).
