# ChromaCel
- 한 줄 소개 : 포스터의 색상과 분위기를 바탕으로 애니메이션 영화를 찾고 싶은 사람들에게, 취향에 맞는 작품을 추천해 주는 영화 추천 사이트
- 만든 사람 : sso1126

## 쓰는 API
| API 이름 | 제공기관 | 대표 요청 주소(키 자리는 KEY) | 키 이름 | 발급처와 승인 시간 |
|---|---|---|---|---|
| 영화 검색 | The Movie Database (TMDB) | `https://api.themoviedb.org/3/search/movie?api_key=KEY` | `https://api.themoviedb.org/3/search/movie?api_key=KEY` |  `https://api.themoviedb.org/3/discover/movie?api_key=KEY` | `TMDB_KEY` | TMDB 계정 설정의 API 메뉴 |

## 가져가는 법(받는 사람이 할 일)
1. 이 PR의 Files changed를 확인하고 리뷰 코멘트를 남긴 뒤 Merge합니다.
2. 내 config.js의 PAGES에 한 줄을 더합니다:<br>{ id: "sso1126", name: "ChromaCel" },
3. 배포 전 만드는 사람이 이 폴더의 keys.js에 TMDB API Key (v3 auth)를 넣습니다. 기존 영화 사이트에 쓰는 TMDB v3 키가 있으면 그 키를 사용할 수 있습니다.

## 출처
- 영화 정보와 포스터: [The Movie Database (TMDB) API](https://developer.themoviedb.org/).
- 이용 조건: [TMDB API 안내](https://developer.themoviedb.org/docs/faq).
- 사용법: 원하는 색상 선택 → 포스터 색상 분석을 통한 애니메이션 영화 추천 → 관심 있는 영화의 상세 정보 확인