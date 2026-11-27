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
- `VITE_API_BASE_URL`: API 주소. 기본값은 `/api`입니다. Apache가 같은 서버의 `http://127.0.0.1:4040/api`로 전달합니다. 기존에 설정한 외부 API 주소가 있다면 삭제하거나 `/api`로 바꾸고 빌드하세요.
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

배포 전에 실제 계좌와 연락처, 배포 도메인의 지도 허용 설정을 확인하세요.

## Apache 배포

접속 흐름은 `브라우저 → Apache → /api 요청만 127.0.0.1:4040 백엔드`입니다. 브라우저는 `http://211.195.202.221`로 접속하며, 4040 포트를 외부에 공개할 필요가 없습니다. Apache와 Node.js는 같은 서버에서 실행하는 구성을 전제로 합니다.

1. `backend/.env`에 `HOST=127.0.0.1`, `PORT=4040`과 해당 서버의 MySQL 접속 정보를 설정합니다. `backend` 폴더에서 `npm install` 후 `npm start`로 실행합니다. DB 초기화가 성공해야 API가 시작됩니다. 운영 환경에서는 사용하는 프로세스 관리자나 서비스로 Node.js를 계속 실행하세요.
2. `frontend` 폴더에서 `npm install` 후 `npm run build`를 실행하고, `dist` 내용을 Apache의 웹 루트에 배포합니다. 소스와 `backend/.env`는 웹 루트 밖에 둡니다.
3. 저장소의 `deploy/apache.conf.example`을 참고하여 Apache VirtualHost를 설정합니다. `DocumentRoot`와 `<Directory>`는 실제 배포 경로로 변경하고 `mod_proxy`, `mod_proxy_http`를 활성화합니다. 기존 VirtualHost를 사용한다면 그 설정에 `ProxyPass`, `ProxyPassReverse`, `ProxyRequests Off`, `ProxyPreserveHost On`을 추가합니다. HTTPS VirtualHost를 사용한다면 해당 설정에도 동일한 프록시 지시문을 적용합니다.
4. Apache 설정 검사를 통과한 후 다시 로드합니다. Debian/Ubuntu에서는 `sudo a2enmod proxy proxy_http`, `sudo apache2ctl configtest`, `sudo systemctl reload apache2`를 사용합니다. 다른 운영체제에서는 해당 Apache 설치의 모듈 로드와 설정 검사·재시작 명령을 사용하세요.
5. 서버 안에서 `curl http://127.0.0.1:4040/api/guestbook`, 외부에서 `curl http://211.195.202.221/api/guestbook`을 확인합니다. 두 요청 모두 JSON 배열이 반환되어야 합니다. 이후 브라우저에서 방명록 등록과 새로고침 후 유지 여부를 확인하세요.

같은 출처의 Apache 프록시 요청에는 별도 CORS 설정이 필요 없습니다. 다른 출처에서 API를 직접 호출할 때만 `backend/.env`의 `CORS_ORIGINS`에 허용할 출처를 쉼표로 구분하여 설정합니다. 이 작업은 로컬 소스와 설정 예시 작성이며 실제 서버의 Apache 설정 변경이나 재배포는 포함하지 않습니다.
