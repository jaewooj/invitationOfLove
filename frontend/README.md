# Invitation of Love

템플릿을 선택하고 내용을 편집하여 고유 URL로 생성하는 모바일 청첩장 서비스입니다. 기존 정지훈 · 서예진의 예식 정보와 사진은 템플릿 미리보기 예시로 유지합니다.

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

프런트엔드는 `http://localhost:5177`, 기본 백엔드는 `http://localhost:4040`입니다. 프런트엔드 개발 서버는 `/api` 요청을 백엔드로 전달합니다. 백엔드 코드와 Vite 설정을 변경한 뒤에는 각각 서버를 재시작하세요. 백엔드의 `.env`에서 `DB_NAME=invitation`, `PORT=4040`과 MySQL 접속 정보를 설정합니다. 데이터베이스와 필요한 테이블은 백엔드 시작 시 자동 생성됩니다.

## 소비자 사용 흐름

1. `/`에서 잉크 드로잉, 블러시 스케치, 스카이 블루를 선택합니다.
2. `/templates/ink`, `/templates/blush`, `/templates/sky`에서 전체 청첩장을 구경합니다. 예시 방명록은 실제로 저장하지 않습니다.
3. 아이디와 비밀번호만 입력해 `/register`에서 가입하면 자동 로그인됩니다. 방문자에게는 회원가입 안내를 표시하며, 로그인한 회원에게만 내 청첩장과 만들기 메뉴를 표시합니다. `/create`, `/edit`, `/my`와 생성·수정 API도 로그인이 필요합니다.
4. 만들기를 누르면 `/create` 편집 화면으로 이동합니다. 이름, 한국 시간 기준 예식 일시, 초대글, 사진, 대표 사진, 장소, 연락처, 계좌와 표시할 섹션을 수정할 수 있습니다. 작성 중인 내용은 계정별로 구분하여 해당 브라우저의 IndexedDB에 자동 저장됩니다. 미완성 초안은 다른 기기에 자동 동기화되지 않습니다.
5. URL 이름에 영문 소문자·숫자·하이픈으로 3~40자를 입력합니다. 주소 중복을 확인한 뒤 생성하면 `/i/선택한이름`으로 이동합니다.
6. 생성한 내용은 MySQL의 `invitations` 테이블에 저장되어 다른 방문자도 동일한 URL로 볼 수 있습니다. 방명록은 `invitation_guestbook`에 청첩장별로 분리합니다. 기존 `/api/guestbook`과 데이터는 유지합니다.
7. `/my`에서 로그인한 계정이 만든 청첩장을 열거나 수정할 수 있습니다. 다른 기기에서도 같은 계정으로 로그인하면 수정할 수 있습니다. URL 이름은 생성 후 고정됩니다. 회원 기능 도입 전에 이 브라우저에서 만든 청첩장은 기존 편집 키가 보관되어 있으면 내 청첩장 화면에서 계정에 연결할 수 있습니다.
8. 생성한 모바일 청첩장에는 기본으로 워터마크를 표시합니다. 관리자만 `/admin`에서 가입 회원과 회원별 청첩장을 확인하고 청첩장별 워터마크를 해제하거나 다시 표시할 수 있습니다. 일반 회원의 내용 수정으로 워터마크 설정을 바꿀 수 없습니다.

사진은 최대 10장이고 JPG·PNG·WebP를 지원합니다. 브라우저에서 긴 변을 1,600px 이내로 줄여 업로드하며, 실제 파일은 `backend/uploads`에 저장합니다. 운영 배포에서는 이 폴더와 MySQL을 모두 보존해야 합니다. `UPLOAD_DIR`로 영구 저장 경로를 변경할 수 있습니다.

계정은 `users`, 로그인 세션은 `user_sessions`에 저장됩니다. 비밀번호는 scrypt 해시, 세션 토큰은 SHA-256 해시로 저장하며 쿠키는 HttpOnly·SameSite=Lax로 설정합니다. HTTPS 접속에서는 Secure 속성도 적용합니다. 관리자의 최초 생성에는 백엔드 `.env`의 `ADMIN_BOOTSTRAP_USERNAME`과 `ADMIN_BOOTSTRAP_PASSWORD_HASH`를 사용합니다. 비밀번호 원문을 환경 파일이나 소스에 넣지 않습니다. 해시는 `backend/auth.js`의 `hashPassword`로 생성하며, 기존 계정은 재시작해도 초기화되지 않습니다. 현재 로컬 DB에는 요청한 `admin` 관리자 계정이 생성되어 있습니다. 운영 배포 시에도 해당 DB를 이관하거나 별도로 관리자 해시를 설정해야 합니다.

## 예식 정보

소비자가 만드는 청첩장은 브라우저 편집 화면에서 관리합니다. 코드의 미리보기 기본 예식 정보는 `src/config/wedding.js`, 기본 초대글과 기능 설정은 `src/context/WeddingContext.jsx`, 세 가지 디자인 정보는 `src/config/templates.js`에서 관리합니다. 연락처는 실제 번호가 입력된 경우에만 표시됩니다. 예시 계좌와 송금 주소는 표시하지 않습니다. 계좌의 데이터 형태는 다음과 같습니다.

```js
{ name: '예금주', bank: '은행명', account: '실제 계좌번호' }
```

편집한 `date`에 따라 날짜 안내, 달력, 카운트다운, 일정 파일은 한국 시간 기준으로 함께 변경됩니다. Apache의 `/i/` 프록시를 적용하면 생성한 청첩장마다 별도 공유 제목·설명·대표 이미지도 제공됩니다.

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

백엔드 통합 테스트는 `backend`에서 `npm test`로 실행합니다. 설정된 MySQL에 무작위 `qa-` 주소의 테스트 청첩장을 생성하고 삭제하며 기존 데이터는 변경하지 않습니다. 사진 테스트는 임시 디렉터리를 사용합니다. 프런트엔드 빌드가 먼저 생성되어 있어야 공유 메타 정보 검증까지 통과합니다.

## Apache 배포

접속 흐름은 `브라우저 → Apache → /api 요청만 127.0.0.1:4040 백엔드`입니다. 브라우저는 `http://211.195.202.221`로 접속하며, 4040 포트를 외부에 공개할 필요가 없습니다. Apache와 Node.js는 같은 서버에서 실행하는 구성을 전제로 합니다.

1. `backend/.env`에 `HOST=127.0.0.1`, `PORT=4040`과 해당 서버의 MySQL 접속 정보를 설정합니다. `backend` 폴더에서 `npm install` 후 `npm start`로 실행합니다. DB 초기화가 성공해야 API가 시작됩니다. 운영 환경에서는 사용하는 프로세스 관리자나 서비스로 Node.js를 계속 실행하세요.
2. `frontend` 폴더에서 `npm install` 후 `npm run build`를 실행하고, `dist` 내용을 Apache의 웹 루트에 배포합니다. 소스와 `backend/.env`는 웹 루트 밖에 둡니다.
3. 저장소의 `deploy/apache.conf.example`을 참고하여 Apache VirtualHost를 설정합니다. `DocumentRoot`와 `<Directory>`는 실제 배포 경로로 변경하고 `mod_proxy`, `mod_proxy_http`를 활성화합니다. `/api/`와 `/i/`를 Node 서버로 전달하고 `<Directory>`의 `FallbackResource /index.html`을 적용해야 생성 URL과 편집 URL을 직접 열거나 새로고침할 수 있습니다. `FRONTEND_DIST`는 백엔드가 공유 메타 정보를 넣을 빌드 디렉터리의 경로이며, 기본값은 같은 체크아웃의 `frontend/dist`입니다. `PUBLIC_SITE_URL`에는 운영 사이트의 실제 주소(예: `https://your-domain.example`)를 지정할 수 있습니다. HTTPS VirtualHost를 사용한다면 해당 설정에도 동일한 프록시 지시문을 적용합니다.
4. Apache 설정 검사를 통과한 후 다시 로드합니다. Debian/Ubuntu에서는 `sudo a2enmod proxy proxy_http`, `sudo apache2ctl configtest`, `sudo systemctl reload apache2`를 사용합니다. 다른 운영체제에서는 해당 Apache 설치의 모듈 로드와 설정 검사·재시작 명령을 사용하세요.
5. 서버 안에서 `curl http://127.0.0.1:4040/api/guestbook`, 외부에서 `curl http://211.195.202.221/api/guestbook`을 확인합니다. 두 요청 모두 JSON 배열이 반환되어야 합니다. 이후 브라우저에서 방명록 등록과 새로고침 후 유지 여부를 확인하세요.

같은 출처의 Apache 프록시 요청에는 별도 CORS 설정이 필요 없습니다. 다른 출처에서 API를 직접 호출할 때만 `backend/.env`의 `CORS_ORIGINS`에 허용할 출처를 쉼표로 구분하여 설정합니다. 이 작업은 로컬 소스와 설정 예시 작성이며 실제 서버의 Apache 설정 변경이나 재배포는 포함하지 않습니다.
