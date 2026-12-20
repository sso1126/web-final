# 사이트 이름
<!-- TODO README: 맨 위 제목(사이트 이름), 아래 목록과 표를 내 사이트에 맞게 채우기 -->
- 한 줄 소개 : 포스터의 색상과 분위기를 바탕으로 애니메이션 영화를 찾고 싶은 사람들에게, 취향에 맞는 작품을 추천해 주는 영화 추천 사이트입니다.
- 만든 사람 : 전소영(sso1126)
- 사이트 주소 : https://sso1126.github.io/web-final/
- 저장소 주소 : https://github.com/sso1126/web-final
- Velog 글 : https://velog.io/@sso1126/
- 키 관리 : 키는 keys.js에 적어 저장소에 함께 올립니다(공개). 브라우저가 부르는 키는 어떻게 해도 배포 사이트에서 보이므로 무료 교육용 키만 씁니다.

## 페이지
| 페이지 | 파일 | 보여 주는 것 |
|---|---|---|
| 보드 | index.html, board.js, board.css | 현재 상영 중인 영화 목록을 보여 주고, 영화 검색과 정렬, 찜하기 기능을 제공합니다. |
| 박스오피스 | boxoffice.html, boxoffice.js, boxoffice.css | 전날의 국내 박스오피스 순위와 관객 수, 순위 변동을 보여 주며 영화 포스터를 함께 제공합니다. |
| 상세 | detail.html, detail.js, detail.css | 선택한 영화의 포스터, 개봉일, 평점, 줄거리, 장르, 상영시간 등 상세 정보를 보여 줍니다. |
| 플러스원 | pages/sso1126/index.html, app.js, style.css, keys.js | 원하는 색상에 어울리는 애니메이션 영화를 추천하고, 영화 찜하기와 상세 정보 확인 기능을 제공합니다. |

## 사용 API
| API | 제공기관 | 대표 요청 주소(키 자리는 KEY) | 키 이름 | 쓰는 페이지 |
|---|---|---|---|---|
| TMDB | The Movie Database | https://api.themoviedb.org/3/movie/now_playing?api_key=KEY / https://api.themoviedb.org/3/search/movie?api_key=KEY / https://api.themoviedb.org/3/discover/movie?api_key=KEY | TMDB_KEY | 보드, 상세, 박스오피스(포스터), 플러스원 |
| KOBIS | 영화진흥위원회 | https://www.kobis.or.kr/kobisopenapi/webservice/rest/boxoffice/searchDailyBoxOfficeList.json?key=KEY | KOBIS_KEY | 박스오피스 |

## 기능 확인표
| 기능 | 상태(완성, 일부, 없음) | 시연 방법 |
|---|---|---|
| 1 TMDB 실시간 목록 | 완성 | 보드 페이지에 접속하여 현재 상영 중인 영화 목록 확인 |
| 2 요청을 바꾸는 검색 | 완성 | 보드 검색창에 영화 제목을 입력하고 Enter |
| 3 정렬 2가지 | 완성 | 보드 페이지의 정렬 선택 메뉴에서 제목순과 평점순 변경 |
| 4 상세 두 번째 호출(목록에 없던 정보 2개) | 완성 | 영화 카드를 클릭하여 상세 페이지에서 장르와 상영시간 확인 |
| 5 찜과 찜 모두 지우기 | 완성 | 보드 페이지에서 하트 버튼으로 찜하고 전체 삭제 버튼 클릭 |
| 6 KOBIS 박스오피스 + TMDB 영화 포스터 매칭 | 완성 | 박스오피스 페이지에서 순위와 영화 포스터 확인 |
| 플러스원 페이지(키가 필요한 API) | 완성 | 플러스원 페이지에서 원하는 색상을 입력하거나 버튼을 눌러 영화 추천 확인 |
| 도전 과제(했다면 이름) | 없음 | 해당 없음 |

## 주고받은 페이지
보낸 PR(아웃바운드: 내 플러스원을 받아 간 사람)

| 받아 간 사람 아이디 | PR 링크 |
|---|---|
| nan041768-ui | https://nan041768-ui.github.io/web-final/pages/nan041768-ui/ |
| 030-4aud | https://030-4aud.github.io/web-final/pages/030-4aud/ |
| imzero281 | https://imzero281.github.io/web-final/pages/imzero281/ |
| iyun31013-crypto | https://iyun31013-crypto.github.io/web-final/pages/iyun31013-crypto/index.html |

받은 PR(인바운드: 내 사이트 메뉴에 단 동료 페이지)

| 보낸 사람 아이디 | 페이지 이름 | PR 링크 |
|---|---|---|
| ahneunsue-prog | Movie & Music : 영화 OST 검색 | https://ahneunsue-prog.github.io/web-final/pages/ahneunsue-prog/ |
| nan041768-ui | 과몰입보드 | https://nan041768-ui.github.io/web-final/pages/nan041768-ui/ |
| 030-4aud | SNS 인증 | https://030-4aud.github.io/web-final/pages/030-4aud/ |
| imzero281 | 옷씨 | https://imzero281.github.io/web-final/pages/imzero281/ |
| iyun31013-crypto | BOX:Best | https://iyun31013-crypto.github.io/web-final/pages/ |


## 첫 사용자 의견과 고친 것
- 받은 의견 3줄 :
- 고친 것 1개 :

## 생성형 AI 사용 내역 (없으면 "없음")
- 날짜, 질문 요지, 답변 요약, 채택 여부, 관련 파일 :
날짜: 2026년 12월 2일 
질문 요지: 포스터에서 추출한 색상을 기준으로 비슷한 색감의 애니메이션 영화를 추천하려면 어떤 프로그래밍 문법과 방법을 사용해야 하는지 질문함.
답변 요약: TMDB API를 통해 영화 정보와 포스터를 가져오고, Color Thief 라이브러리로 포스터의 색상 팔레트를 추출한 뒤 선택한 색상과 비교하여 영화를 정렬하는 방법을 안내받음.
채택 여부: 채택함
관련 파일: app.js, index.html, style.css, keys.js
키워드 버튼을 누르면 어떤 과정을 통해 영화가 검색되는지
=> 키워드 버튼을 클릭하면 이벤트 리스너가 클릭을 감지하고, 선택한 키워드를 searchMovies 함수에 전달합니다. 이 함수에서 키워드를 TMDB 장르 ID로 변환한 후, common.js의 tmdbUrl 함수로 API 요청 주소를 생성합니다. 이후 fetchJSON 함수로 TMDB에 요청하여 영화 데이터를 가져오고, renderMovies 함수로 화면에 출력합니다.

날짜: 2026 12월 2일
질문요지: JavaScript의 Map()이 무엇인지 설명, ChromaCel 프로젝트에서 Map을 활용한 캐싱 방식과 사용 이유 이해하기
답변 요약: JavaScript의 Map을 활용해 영화의 고유 ID(movie.id)를 키로 사용하고, 포스터 색상 분석 결과인 Promise를 값으로 저장했다. has()로 데이터의 존재 여부를 확인하고, get()으로 기존 결과를 가져오며, set()으로 새로운 분석 작업을 저장했다. 이를 통해 동일한 영화의 포스터를 반복해서 분석하는 작업을 줄이고 기존 분석 결과를 재사용할 수 있도록 구현했다.
관련 파일: app.js: Map을 생성하고 영화별 색상 분석 Promise를 저장 및 조회하는 캐싱 로직이 포함되어 있다. index.html: Color Thief 라이브러리와 app.js를 연결하여 포스터 색상 분석 기능이 실행될 수 있도록 구성했다.
