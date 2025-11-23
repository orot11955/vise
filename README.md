Vise App

⚠️ 앱 스크린샷 자리 — 여기 스크린샷 넣기

Vise App은 프로젝트를 자동으로 컨테이너 기반 개발환경으로 변환하고,
빌드 / 실행 / 로그 관리 / Docker 환경 자동 설정 / 아티팩트 생성까지 지원하는 올인원 개발 워크벤치다.

SSD 또는 외장 저장장치에 그대로 담아 어떤 macOS 시스템에서도 즉시 실행 가능하도록 설계되었다.

⸻

✨ 주요 기능

1. 프로젝트 가져오기 (Import)
	•	로컬 프로젝트 폴더를 선택하면 자동으로 분석
	•	Node / React / Spring Boot / Go 프로젝트 자동 감지
	•	기본 포트 배정 및 Docker Compose 파일 자동 생성

⸻

2. 컨테이너 기반 실행 (Run)
	•	Dev / Prod 실행 모드 제공
	•	Docker/Colima 환경 자동 감지 및 설치 안내
	•	시작/중지 상태를 UI에서 즉시 확인 가능

⸻

3. 빌드 시스템 (Artifact Build)
	•	프로젝트 타입에 따라 자동 빌드:
	•	Node: npm/yarn install + build → dist/build/.next
	•	Spring Boot: Maven or Gradle bootJar
	•	Go: go build
	•	빌드 결과는 각각 고유 타임스탬프 폴더로 저장
	•	빌드 로그 실시간 표시

아티팩트 관리 기능
	•	빌드 로그 표시
	•	빌드 결과 폴더 열기 (Finder 자동 실행)
	•	ZIP 다운로드 버튼으로 결과물 압축 내보내기

⸻

4. Docker 환경 자동 감지 / 자동 설치
	•	brew / docker / colima 존재 여부 자동 체크
	•	부족한 구성요소가 있으면 맞춤 설치 절차로 안내
	•	Unix Socket 연결 상태 확인 (colima.sock, docker.sock)

⸻

5. 프로젝트 상태 관리
	•	각 프로젝트별로:
	•	마지막 실행 모드 저장
	•	마지막 실행/빌드 로그 저장
	•	빌드 아티팩트 경로 저장

데이터는 vise-workbench 디렉터리에 저장되어 장치 간 이동해도 그대로 유지.

⸻

📁 프로젝트 구조

vise-app/
├── electron/
│   ├── core/
│   ├── docker/
│   ├── ipc/
│   ├── projects/
│   └── env.mjs
├── src/
│   ├── pages/
│   ├── components/
│   └── hooks/
├── public/
├── dist/
└── package.json


⸻

🖥 화면 구성 (스크린샷 예정)

🧭 상단 메뉴 (MenuBar)
	•	Dashboard
	•	Projects
	•	Records
	•	Settings

📦 프로젝트 리스트

⚠️ 스크린샷 자리

프로젝트별 기능:
	•	Dev/Prod 실행 토글
	•	Build 버튼
	•	Logs 표시
	•	결과물 다운로드

🛠 Docker Setup 화면

⚠️ 스크린샷 자리

자동 환경 점검 및 설치 로그 표시

⸻

🚀 실행 방법

1. 의존성 설치

npm install

2. 개발 모드 실행

npm run dev

(Electron + Vite Renderer 동시 실행)

3. 패키징

npm run build
npm run electron:build


⸻

⚙ 주요 기술 스택
	•	Electron 28
	•	React + Vite
	•	TypeScript
	•	Docker / Colima
	•	Styled-Components

⸻

📦 아티팩트 저장 구조

~/vise-workbench/
  projectName/
    artifacts/
      2025-01-01_12-00-00/
        dist/
        build/
        app


⸻

🔌 IPC 통신 구조
	•	build-project-artifact
	•	start-project
	•	stop-project
	•	export-artifact
	•	get-project-logs
	•	get-projects

Electron Main ↔ Renderer 간 통신으로 프로젝트 상태 실시간 반영

⸻

📄 라이선스

MIT

⸻

📬 문의 / 개선 제안

해당 프로젝트는 로컬 장치 휴대용 개발 워크벤치를 목표로 지속 발전 중입니다.
필요 기능이나 개선점이 있으면 언제든 제안해 주세요.
