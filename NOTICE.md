# 오픈소스 고지 / Open-source notices

이 앱은 아래 소프트웨어를 포함하거나 그 위에서 동작합니다. 각 라이선스 전문은 설치 폴더에 함께 들어 있습니다.

## Wet Edge — 수채화 시뮬레이션
MIT License, Copyright (c) 2026 lambentLogic. https://github.com/lambentLogic/wet-edge
포함 파일: `resources/app.asar` 안의 `vendor/wet-edge/src` (버전은 `vendor/wet-edge/VERSION`). 두 곳을 고쳐 씁니다: 그리드 크기를 호스트가 정하도록 한 것과 자동 저장 끄기.

```
MIT License

Copyright (c) 2026 lambentLogic

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Wet Edge의 안료 스펙트럼 데이터(`spectra-data.js`)는 공개 측정 자료를 바탕으로 합니다. 재배포 조건은 출시 전에 확인해야 하며(기획서 14.1절, R5), 확인되지 않으면 자체 근사 데이터로 바꿉니다.

## Electron
MIT License, Copyright (c) Electron contributors / OpenJS Foundation. https://github.com/electron/electron
설치 폴더의 `LICENSE`.

## Chromium 및 포함 구성 요소
Chromium은 BSD 계열 라이선스이며, V8, ICU, FFmpeg(LGPL), ANGLE, Dawn(WebGPU), SwiftShader, Skia 등 수백 개 구성 요소의 고지는 설치 폴더의 `LICENSES.chromium.html`에 있습니다.

## Node.js
MIT License. Electron에 포함되어 있습니다. https://github.com/nodejs/node

## steamworks.js (Steam 빌드에만 포함)
MIT License, Copyright (c) Ceifa. https://github.com/ceifa/steamworks.js
Steamworks SDK는 Valve의 Steamworks SDK 이용 약관에 따릅니다.

## 글꼴 (SIL Open Font License 1.1, `game/fonts/`)
- Gaegu — Copyright 2017 The Gaegu Project Authors (JIKJI, YoonDesign). https://github.com/JIKJI/gaegu — 전문 `OFL-Gaegu.txt`
- Nanum Pen Script — Copyright 2010 NAVER Corporation. https://github.com/naver/nanumfont — 전문 `OFL-NanumPenScript.txt`
- Klee One — Copyright 2020 The Klee Project Authors (Fontworks Inc.). https://github.com/fontworks-fonts/Klee — 전문 `OFL-KleeOne.txt`
- LXGW WenKai (霞鹜文楷) — Copyright 2021-2026 LXGW, Reserved Font Name '霞鹜', 'LXGW'. https://github.com/lxgw/LxgwWenKai — 전문 `OFL-LXGWWenKai.txt` (중국어 UI)
- Caveat — Copyright 2014 The Caveat Project Authors (Impallari Type). https://github.com/googlefonts/caveat — 전문 `OFL-Caveat.txt` (키릴·라틴 UI)

## 화면 소품 (UI 그래픽)
책상 나무결, 팔레트 통, 혼합 접시, 마스킹 테이프, 종이 꼬리표, 종이 더미, 메모지(`game/ui/`)는 AI 이미지 생성(Scenario, GPT Image 2.5 Flare, 2026-10-31)으로 만든 뒤 잘라내고 줄인 것입니다. Steam의 AI 콘텐츠 공개 설문에 선화와 함께 "사전 생성 AI 콘텐츠"로 기재합니다.

## 효과음
`game/sfx/`의 소리 10개(물감 방울·물방울·큰 방울, 팔레트 통 두드림, 물병, 종이, 테이프, 헤어드라이어 루프·끄기, 젖은 붓)는 AI 음향 생성(Scenario의 ElevenLabs Sound Effects 2, 2026-10-31)으로 만들었습니다. 스며드는 꼬리·채우기·접시·되돌리기 소리는 코드에서 Web Audio 노이즈로 합성합니다. Steam의 AI 콘텐츠 공개 설문에 "사전 생성 AI 콘텐츠"로 함께 기재합니다.

## 선화
기본 제공 선화 30장(2026-10-31에 20장, 11-05에 10장)은 모두 AI 이미지 생성(Scenario, GPT Image 2.5 Flare)으로 만든 뒤 앱의 파이프라인으로 정리한 것입니다(각 장의 출처는 game/lineart/manifest.json의 source). Steam의 AI 콘텐츠 공개 설문에 "사전 생성 AI 콘텐츠"로 기재합니다. 사용자가 가져온 그림의 권리는 사용자에게 있습니다.

- three.js 0.185.0 (MIT, Copyright 2010-2026 three.js authors): game/vendor/three.module.min.js, three.core.min.js; licence in game/vendor/three-LICENSE.txt. Used by the museum.
- Paintings in game/masters/maps: public-domain (or CC0) works from Wikimedia Commons, turned into region maps. Sources: the mobile project's drop-puzzle art-source/masters/SOURCES.txt for the ported ones, and art-source/masters/SOURCES.txt here for the six added on the PC (Seurat, Toulouse-Lautrec, Gauguin, Rousseau, van Gogh, Shin Yun-bok).
