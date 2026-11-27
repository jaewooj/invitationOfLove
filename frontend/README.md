# Invitation of Love

정지훈 · 서예진의 모바일 청첩장입니다. 예식일은 2027년 1월 16일 낮 12시 10분입니다.

## 로컬 실행

백엔드와 프런트엔드를 각각 실행합니다.

```powershell
cd backend
npm install
npm start
```

```powershell
cd frontend
npm install
npm run dev
```

기본 백엔드는 `http://localhost:4040`입니다. 프런트엔드 개발 서버는 `/api` 요청을 백엔드로 전달합니다. Vite 설정을 변경한 뒤에는 개발 서버를 재시작하세요. 백엔드의 `.env`에서 `DB_NAME=invitation`, `PORT=4040`과 MySQL 접속 정보를 설정합니다. 데이터베이스와 방명록 테이블은 백엔드 시작 시 자동 생성됩니다.

## 예식 정보

`src/config/wedding.js`에서 이름, 날짜, 장소, 사진, 연락처와 계좌를 관리합니다. 연락처는 실제 번호가 입력된 경우에만 표시됩니다. 계좌는 다음 형태로 `accounts.groom` 또는 `accounts.bride`에 추가합니다. 예시 계좌와 송금 주소는 표시하지 않습니다.

```js
{ name: '예금주', bank: '은행명', account: '실제 계좌번호' }
```

날짜를 수정하는 경우 `date`와 `dateLabel`, 검색 및 공유 미리보기용 `index.html` 메타 정보도 함께 수정하세요. 달력과 카운트다운, 일정 파일은 한국 시간 기준 `date`를 사용합니다.

## 환경 설정

필요하면 `.env.example`을 `.env.local`로 복사하고 값을 변경합니다. 변경 후 Vite를 재시작합니다.

- `BACKEND_PROXY_TARGET`: 로컬 백엔드 주소. 기본값은 `http://localhost:4040`.
- `VITE_API_BASE_URL`: 배포용 API 주소. `/api`까지 포함합니다. 미설정 시 기존 Railway API를 사용합니다.
- `VITE_KAKAO_JAVASCRIPT_KEY`: 카카오지도 JavaScript 키. 미설정 시 기존 프로젝트의 최신 키를 사용합니다. 해당 앱의 카카오맵 서비스 활성화 및 접속 도메인 등록이 필요합니다.

## 기능 및 확인

- 모바일 및 데스크톱 레이아웃, 메뉴로 섹션 이동
- 사용자 선택으로 배경음악 재생
- 한국 시간 기준 예식 달력, 카운트다운, `.ics` 일정 저장
- 사진 확대, 키보드 이동, 모바일 스와이프, Escape로 닫기
- 카카오지도, 오류 시 재시도와 웹 지도 길찾기
- 주소 및 계좌 복사와 결과 안내
- 실제 API에 저장하는 방명록, 입력 검증 및 재시도
- 모바일 기본 공유 또는 링크 복사

```powershell
npm run build
```

배포 전에 실제 계좌와 연락처, 배포 도메인의 지도 허용 설정, `VITE_API_BASE_URL`을 확인하세요. 이 작업은 로컬 소스 수정이며 자동으로 운영 사이트를 배포하지 않습니다.
