/* =================================
   ChromaCel - COLOR PALETTE
================================= */

/* 플러스원 전용 사이트 이름 */

const siteName = document.querySelector("#site-header .site-name");

if (siteName) {
  siteName.textContent = "ChromaCel";
}

/* HTML 요소 가져오기 */

const colorList = document.getElementById("colorList");
const customColor = document.getElementById("customColor");
const selectedColorText = document.getElementById("selectedColorText");
const selectedColorPreview = document.getElementById("selectedColorPreview");

const searchBtn = document.getElementById("searchBtn");
const movieResults = document.getElementById("movieResults");
const likedResults = document.getElementById("likedResults");

const resultTitle = document.getElementById("resultTitle");
const resultCount = document.getElementById("resultCount");
const loadingMessage = document.getElementById("loadingMessage");
const moreBtn = document.getElementById("moreBtn");

const movieDialog = document.getElementById("movieDialog");
const dialogContent = document.getElementById("dialogContent");
const closeDialog = document.getElementById("closeDialog");

/* 기본 설정 */

const IMAGE_URL = "https://image.tmdb.org/t/p/w342";
const POSTER_COUNT = 6;
const PAGES_PER_BATCH = 3;

const colorThief = new ColorThief();

let selectedColor = "#EFA8C5";
let currentMovies = [];
let nextPage = 1;
let totalPages = 1;
let isLoading = false;
let hasSearched = false;

/* 색상 팔레트 저장 공간 */

const paletteCache = new Map();

/* 찜 목록 불러오기 */

let likedMovies = [];

try {
  likedMovies = JSON.parse(
    localStorage.getItem("plusone-liked") || "[]"
  );

  if (!Array.isArray(likedMovies)) {
    likedMovies = [];
  }
} catch (error) {
  likedMovies = [];
}

/* 공통 함수 */

/* HTML 특수문자 처리 */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[char];
  });
}

/* RGB 배열을 HEX 색상으로 변환 */

function rgbToHex(rgb) {
  return "#" + rgb
    .map(value => Math.round(value).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/* HEX 색상을 RGB 배열로 변환 */

function hexToRgb(hex) {
  const value = hex.replace("#", "");

  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16)
  ];
}

/* 두 색상의 거리 계산 */

function colorDistance(color1, color2) {
  const r = color1[0] - color2[0];
  const g = color1[1] - color2[1];
  const b = color1[2] - color2[2];

  return Math.sqrt(r * r + g * g + b * b);
}

/* 포스터 이미지 주소 */

function getPosterUrl(path) {
  return path ? IMAGE_URL + path : "";
}

/* 포스터에서 색상 팔레트 추출 */

function getPosterPalette(movie) {
  if (paletteCache.has(movie.id)) {
    return paletteCache.get(movie.id);
  }

  const promise = new Promise(resolve => {
    if (!movie.poster_path) {
      resolve([]);
      return;
    }

    const image = new Image();

    // 다른 도메인의 이미지를 canvas로 분석하기 위한 설정
    image.crossOrigin = "Anonymous";

    image.onload = () => {
      try {
        const palette = colorThief.getPalette(
          image,
          POSTER_COUNT,
          10
        );

        resolve(palette || []);
      } catch (error) {
        console.warn("포스터 색상 분석 실패:", movie.title, error);
        resolve([]);
      }
    };

    image.onerror = () => {
      console.warn("포스터 이미지를 불러오지 못했습니다:", movie.title);
      resolve([]);
    };

    image.src = getPosterUrl(movie.poster_path);
  });

  paletteCache.set(movie.id, promise);

  return promise;
}

/* 영화 한 묶음의 포스터 색상 분석 */

async function analyzeMovies(movies) {
  let index = 0;

  async function worker() {
    while (index < movies.length) {
      const currentIndex = index;
      index++;

      const movie = movies[currentIndex];

      movie.palette = await getPosterPalette(movie);
    }
  }

  const workers = Array.from(
    { length: Math.min(4, movies.length) },
    () => worker()
  );

  await Promise.all(workers);
}

/* 선택한 색상과 영화 팔레트의 유사도 계산 */

function getMatchScore(movie) {
  if (!movie.palette || movie.palette.length === 0) {
    return Infinity;
  }

  const targetColor = hexToRgb(selectedColor);

  const distances = movie.palette.map(paletteColor => {
    return colorDistance(targetColor, paletteColor);
  });

  // 팔레트 중 선택한 색상과 가장 가까운 색상
  return Math.min(...distances);
}

/* 유사한 색상 순서로 정렬 */

function sortMoviesByColor() {
  currentMovies.sort((a, b) => {
    return getMatchScore(a) - getMatchScore(b);
  });
}

/* TMDB 영화 페이지 가져오기 */

async function fetchMoviePage(page) {
  const url = tmdbUrl("discover/movie", {
    with_genres: "16",
    language: "ko-KR",
    sort_by: "popularity.desc",
    include_adult: "false",
    include_video: "false",
    page: String(page)
  });

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("TMDB API 요청에 실패했습니다.");
  }

  return await response.json();
}

/* 다음 영화 묶음 불러오기 */


async function loadMoreMovies() {
  if (isLoading || nextPage > totalPages) {
    return;
  }

  isLoading = true;
  moreBtn.hidden = true;
  loadingMessage.textContent =
    "영화 포스터의 색상을 분석하고 있어요...";

  try {
    const startPage = nextPage;

    // 첫 페이지를 먼저 가져와 전체 페이지 수 확인
    const firstData = await fetchMoviePage(startPage);

    totalPages = Math.min(firstData.total_pages || 1, 500);

    const endPage = Math.min(
      startPage + PAGES_PER_BATCH - 1,
      totalPages
    );

    const pageNumbers = [];

    for (let page = startPage + 1; page <= endPage; page++) {
      pageNumbers.push(page);
    }

    // 나머지 페이지 요청
    const otherPages = await Promise.all(
      pageNumbers.map(page => fetchMoviePage(page))
    );

    const pageData = [firstData, ...otherPages];

    const newMovies = pageData.flatMap(data => {
      return data.results || [];
    });

    const filteredMovies = newMovies.filter(movie => {
      return movie.poster_path && movie.title;
    });

    nextPage = endPage + 1;

    const existingIds = new Set(
      currentMovies.map(movie => movie.id)
    );

    const uniqueMovies = filteredMovies.filter(movie => {
      return !existingIds.has(movie.id);
    });

    await analyzeMovies(uniqueMovies);

    currentMovies.push(...uniqueMovies);

    sortMoviesByColor();
    renderMovies(currentMovies, movieResults);

    resultCount.textContent =
      `현재 ${currentMovies.length}편의 포스터를 분석했어요.`;

    loadingMessage.textContent = "";

    if (currentMovies.length === 0) {
      loadingMessage.textContent =
        "조건에 맞는 영화를 찾지 못했어요.";
    }

    moreBtn.hidden = nextPage > totalPages;

  } catch (error) {
    console.error("영화 불러오기 오류:", error);

    loadingMessage.textContent =
      "영화를 불러오지 못했어요. API 키와 인터넷 연결을 확인해 주세요.";

    moreBtn.hidden = false;

  } finally {
    isLoading = false;
  }
}


/* 영화 검색 시작 */

async function searchMovies() {
  if (isLoading) {
    return;
  }

  if (typeof getKey !== "function" || !getKey("TMDB_KEY")) {
    loadingMessage.textContent =
      "TMDB API 키를 keys.js에서 확인해 주세요.";
    return;
  }

  resultTitle.textContent =
    `${selectedColor} 색상과 어울리는 애니메이션`;

  selectedColorPreview.style.backgroundColor = selectedColor;

  // 이미 불러온 영화가 있다면 다시 API를 요청하지 않고 정렬
  if (hasSearched && currentMovies.length > 0) {
    sortMoviesByColor();
    renderMovies(currentMovies, movieResults);

    resultCount.textContent =
      `현재 ${currentMovies.length}편의 포스터를 분석했어요.`;

    return;
  }

  currentMovies = [];
  nextPage = 1;
  totalPages = 1;
  hasSearched = true;

  movieResults.innerHTML = "";
  resultCount.textContent = "영화를 찾고 있어요.";

  await loadMoreMovies();
}

/* 영화 카드 출력 */

function renderMovies(movies, target) {
  target.innerHTML = "";

  if (!movies || movies.length === 0) {
    target.innerHTML =
      '<p class="empty-message">표시할 영화가 없습니다.</p>';
    return;
  }

  movies.forEach(movie => {
    const liked = likedMovies.some(item => item.id === movie.id);

    const paletteHTML = (movie.palette || [])
      .map(color => {
        return `
          <span
            class="palette-color"
            style="background-color:${rgbToHex(color)}"
            title="${rgbToHex(color)}">
          </span>
        `;
      })
      .join("");

    const score = getMatchScore(movie);

    const scoreText = Number.isFinite(score)
      ? `색상 유사도 ${Math.round(
          (1 - score / 441.7) * 100
        )}%`
      : "색상 분석 정보 없음";

    const card = document.createElement("article");

    card.className = "movie-card";
    card.dataset.id = movie.id;
    card.tabIndex = 0;

    card.innerHTML = `
      <div class="poster-wrap">
        <img
          src="${getPosterUrl(movie.poster_path)}"
          alt="${escapeHTML(movie.title)} 포스터"
          loading="lazy">

        <button
          type="button"
          class="like-btn ${liked ? "liked" : ""}"
          data-like-id="${movie.id}"
          aria-label="찜하기">
          ${liked ? "♥" : "♡"}
        </button>
      </div>

      <div class="movie-info">
        <h3>${escapeHTML(movie.title)}</h3>

        <p>
          ${movie.release_date
            ? movie.release_date.slice(0, 4)
            : "개봉일 정보 없음"}
          · ★ ${Number(movie.vote_average || 0).toFixed(1)}
        </p>

        <div class="palette-label">POSTER COLOR PALETTE</div>
        <div class="palette-colors">${paletteHTML}</div>

        <div class="match-score">${scoreText}</div>
      </div>
    `;

    target.appendChild(card);
  });
}

/* 찜 목록 저장 */

function saveLikedMovies() {
  localStorage.setItem(
    "plusone-liked",
    JSON.stringify(likedMovies)
  );
}

/* 찜하기 */

function toggleLike(movieId) {
  const movie = currentMovies.find(item => {
    return item.id === movieId;
  }) || likedMovies.find(item => {
    return item.id === movieId;
  });

  if (!movie) {
    return;
  }

  const index = likedMovies.findIndex(item => {
    return item.id === movieId;
  });

  if (index >= 0) {
    likedMovies.splice(index, 1);
  } else {
    likedMovies.push(movie);
  }

  saveLikedMovies();

  renderMovies(currentMovies, movieResults);
  renderMovies(likedMovies, likedResults);
}

/* 영화 상세 정보 */

function openMovieDialog(movieId) {
  const movie = currentMovies.find(item => {
    return item.id === movieId;
  }) || likedMovies.find(item => {
    return item.id === movieId;
  });

  if (!movie) {
    return;
  }

  const paletteHTML = (movie.palette || [])
    .map(color => {
      return `
        <span style="background-color:${rgbToHex(color)}"
          title="${rgbToHex(color)}"></span>
      `;
    })
    .join("");

  dialogContent.innerHTML = `
    <div class="dialog-layout">
      <img
        class="dialog-poster"
        src="${getPosterUrl(movie.poster_path)}"
        alt="${escapeHTML(movie.title)} 포스터">

      <div class="dialog-text">
        <h2>${escapeHTML(movie.title)}</h2>

        <p>
          개봉일: ${movie.release_date || "정보 없음"}
        </p>

        <p>
          평점: ★ ${Number(movie.vote_average || 0).toFixed(1)}
        </p>

        <p>
          ${escapeHTML(movie.overview || "등록된 줄거리가 없습니다.")}
        </p>

        <h3>POSTER COLOR PALETTE</h3>
        <div class="dialog-palette">${paletteHTML}</div>
      </div>
    </div>
  `;

  movieDialog.showModal();
}

/* 색상 선택 처리 */

function selectColor(color) {
  selectedColor = color.toUpperCase();

  customColor.value = selectedColor;
  selectedColorText.textContent = selectedColor;
  selectedColorPreview.style.backgroundColor = selectedColor;

  document.querySelectorAll(".color-chip").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.color.toUpperCase() === selectedColor
    );
  });
}

/* 색상 버튼 클릭 */

colorList.addEventListener("click", event => {
  const button = event.target.closest(".color-chip");

  if (!button) {
    return;
  }

  selectColor(button.dataset.color);
});

/* 직접 색상 선택 */

customColor.addEventListener("input", () => {
  selectColor(customColor.value);
});

/* 검색 버튼 */

searchBtn.addEventListener("click", searchMovies);

/* 더 보기 버튼 */

moreBtn.addEventListener("click", loadMoreMovies);

/* 영화 카드 클릭 */

function handleMovieClick(event) {
  const likeButton = event.target.closest(".like-btn");

  if (likeButton) {
    event.stopPropagation();

    toggleLike(Number(likeButton.dataset.likeId));
    return;
  }

  const card = event.target.closest(".movie-card");

  if (card) {
    openMovieDialog(Number(card.dataset.id));
  }
}

movieResults.addEventListener("click", handleMovieClick);
likedResults.addEventListener("click", handleMovieClick);

/* 키보드로 영화 카드 열기 */

function handleMovieKeydown(event) {
  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }

  const card = event.target.closest(".movie-card");

  if (card && event.target === card) {
    event.preventDefault();
    openMovieDialog(Number(card.dataset.id));
  }
}

movieResults.addEventListener("keydown", handleMovieKeydown);
likedResults.addEventListener("keydown", handleMovieKeydown);

/* 상세 창 닫기 */

closeDialog.addEventListener("click", () => {
  movieDialog.close();
});

/* 처음 화면 설정 */

selectColor(selectedColor);
renderMovies(likedMovies, likedResults);
