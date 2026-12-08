// 1. HTML 요소 가져오기
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const tagList = document.getElementById("tagList");
const countText = document.getElementById("countText");
const clearLikesBtn = document.getElementById("clearLikesBtn");
const cardGrid = document.getElementById("cardGrid");


// 2. 상태 관리 (현재 화면의 이미지 목록 & 찜한 이미지 ID 저장)
let currentImages = [];
let likedIds = JSON.parse(localStorage.getItem("plusone_likes")) || [];


// 3. Pixabay API로 이미지 불러오기
async function fetchImages(keyword) {
   const query = keyword.trim();
   if (!query) return;

   cardGrid.innerHTML = "<p>이미지를 불러오는 중...</p>";

   const url = `https://pixabay.com/api/?key=${PIXABAY_KEY}&q=${encodeURIComponent(query)}&image_type=photo&lang=ko&per_page=18`;

   try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("API 요청 실패");

      const data = await response.json();
      currentImages = data.hits || [];
      renderCards(currentImages, query);
   } catch (error) {
      console.error("에러 발생:", error);
      cardGrid.innerHTML = "<p>이미지를 불러오지 못했습니다. API 키나 네트워크를 확인해 주세요.</p>";
   }
}

// 4. 불러온 이미지를 카드로 화면에 그리기
function renderCards(images, keyword) {
   cardGrid.innerHTML = "";

   if (images.length === 0) {
      cardGrid.innerHTML = `<p>"${keyword}"에 대한 검색 결과가 없습니다.</p>`;
      updateCount();
      return;
   }

   images.forEach((item) => {
      const isLiked = likedIds.includes(item.id);
      const firstTag = item.tags ? item.tags.split(",")[0].trim() : keyword;

      const card = document.createElement("article");
      card.className = isLiked ? "card liked" : "card";

      card.innerHTML = `
      <div class="card-thumb">
        <img src="${item.webformatURL}" alt="${firstTag} 이미지" />
        <a href="${item.pageURL}" class="origin-badge" target="_blank">원본보기</a>
      </div>
      <div class="card-body">
        <h2 class="card-keyword">${firstTag}</h2>
        <p class="card-date">by ${item.user}</p>
        <button type="button" class="like-btn" data-id="${item.id}">♥</button>
      </div>
    `;

      // 하트 버튼 클릭 시 찜 상태 토글
      const likeBtn = card.querySelector(".like-btn");
      likeBtn.addEventListener("click", () => {
         toggleLike(item.id, card);
      });

      cardGrid.appendChild(card);
   });

   updateCount();
}

// 5. 찜하기 / 찜 해제 (localStorage에 저장)
function toggleLike(id, cardElement) {
   if (likedIds.includes(id)) {
      likedIds = likedIds.filter((likedId) => likedId !== id);
      cardElement.classList.remove("liked");
   } else {
      likedIds.push(id);
      cardElement.classList.add("liked");
   }

   localStorage.setItem("plusone_likes", JSON.stringify(likedIds));
   updateCount();
}

// 6. 상단 개수 텍스트 업데이트 (이미지 N장, 찜 M장)
function updateCount() {
   const currentLikedCount = currentImages.filter((item) =>
      likedIds.includes(item.id)
   ).length;
   countText.textContent = `이미지 ${currentImages.length}장, 찜 ${currentLikedCount}장`;
}

// 7. 검색 폼 제출 이벤트
searchForm.addEventListener("submit", (e) => {
   e.preventDefault(); // 페이지 새로고침 방지
   fetchImages(searchInput.value);
});

// 8. 추천 태그(#밤하늘, #우주, #네온) 클릭 이벤트
tagList.addEventListener("click", (e) => {
   if (!e.target.classList.contains("tag-btn")) return;

   const keyword = e.target.textContent.replace("#", "").trim();
   searchInput.value = keyword;
   fetchImages(keyword);
});

// 9. 찜 모두 지우기 버튼 이벤트
clearLikesBtn.addEventListener("click", () => {
   likedIds = [];
   localStorage.removeItem("plusone_likes");

   document.querySelectorAll(".card.liked").forEach((card) => {
      card.classList.remove("liked");
   });
   updateCount();
});

// 10. 페이지 처음 열릴 때 기본 키워드로 실행
fetchImages("밤하늘");