/* 페이지: 플러스원 전국 식당 지도(pages/juntaebang882/index.html)   만든 사람: 방준태(juntaebang882) */

// 행정안전부_식품_일반음식점 조회서비스 (전국, 약 200만 건 → 서버 검색 + 페이지 단위 로딩)
const API_URL = "https://apis.data.go.kr/1741000/general_restaurants/info";
const PAGE_SIZE = 100; // API 최대값
const OPEN_STATUS_CODE = "01"; // 영업/정상

// 인허가 데이터 좌표계: Bessel 중부원점TM (EPSG:5174) → WGS84 변환용
const TM5174 =
  "+proj=tmerc +lat_0=38 +lon_0=127.0028902777778 +k=1 +x_0=200000 +y_0=500000 " +
  "+ellps=bessel +units=m +no_defs +towgs84=-115.80,474.99,674.11,1.16,-2.31,-1.63,6.43";

let mapInstance = null;
let markerLayer = null;
let allFoods = [];
let visibleFoods = [];
let markerByIdx = new Map();
let currentQuery = null;
let currentPage = 0;
let totalCount = 0;
let requestSeq = 0;
let searchTimer = null;
const geocodeCache = new Map();

const $ = (id) => document.getElementById(id);

function safeEscape(str) {
  if (typeof escapeHTML === "function") return escapeHTML(str);
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setStatus(msg) {
  $("foodList").innerHTML = '<li class="food-status">' + safeEscape(msg) + "</li>";
}

/* ---------- API ---------- */

function buildApiUrl(key, params) {
  const query = Object.entries(params)
    .map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(String(v)))
    .join("&");
  // 인증키는 포털에서 받은 값을 그대로 붙입니다.
  return API_URL + "?serviceKey=" + key + "&" + query;
}

function isOkCode(code) {
  return ["00", "0", "000", "INFO-000"].includes(String(code).trim());
}

function unwrapItems(raw) {
  if (!raw) return [];
  if (raw.item !== undefined) raw = raw.item;
  if (!Array.isArray(raw)) raw = [raw];
  return raw.filter(Boolean).map((x) => (x && x.item ? x.item : x));
}

function parseJson(text) {
  const data = JSON.parse(text);
  const header = data?.response?.header || data?.header;
  if (header && header.resultCode !== undefined && !isOkCode(header.resultCode)) {
    throw new Error(header.resultMsg || "API 오류 " + header.resultCode);
  }
  const body = data?.response?.body || data?.body || {};
  const items = unwrapItems(body.items);
  return { items, total: Number(body.totalCount) || items.length };
}

function parseXml(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, "text/xml");
  const code = doc.querySelector("resultCode");
  if (code && !isOkCode(code.textContent)) {
    const msg = doc.querySelector("resultMsg") || doc.querySelector("returnAuthMsg");
    throw new Error(msg ? msg.textContent.trim() : "API 오류 " + code.textContent);
  }
  const items = Array.from(doc.querySelectorAll("item")).map((node) => {
    const obj = {};
    for (const child of Array.from(node.children)) {
      obj[child.tagName] = child.textContent ? child.textContent.trim() : "";
    }
    return obj;
  });
  const total = doc.querySelector("totalCount");
  return { items, total: total ? Number(total.textContent) : items.length };
}

async function fetchPage(key, query, pageNo) {
  const params = { pageNo, numOfRows: PAGE_SIZE, returnType: "json" };
  if (query.name) params["cond[BPLC_NM::LIKE]"] = query.name;
  if (query.region) params["cond[ROAD_NM_ADDR::LIKE]"] = query.region;
  if (query.openOnly) params["cond[SALS_STTS_CD::EQ]"] = OPEN_STATUS_CODE;

  const res = await fetch(buildApiUrl(key, params));
  const text = (await res.text()).trim();
  if (!res.ok) {
    throw new Error("HTTP " + res.status + (text ? " - " + text.slice(0, 120) : ""));
  }
  if (text.startsWith("{") || text.startsWith("[")) return parseJson(text);
  return parseXml(text);
}

/* ---------- 데이터 변환 ---------- */

// 정확한 필드명 → 없으면 정규식으로 필드명 탐색
function getField(raw, names, pattern) {
  const keys = Object.keys(raw);
  for (const n of names) {
    const k = keys.find((x) => x.toLowerCase() === n.toLowerCase());
    if (k && raw[k] !== "" && raw[k] != null) return String(raw[k]);
  }
  if (pattern) {
    const k = keys.find((x) => pattern.test(x) && raw[x] !== "" && raw[x] != null);
    if (k) return String(raw[k]);
  }
  return "";
}

function tmToLatLng(x, y) {
  const nx = Number(x);
  const ny = Number(y);
  if (!nx || !ny || !isFinite(nx) || !isFinite(ny)) return null;
  // 이미 위경도로 들어온 경우
  if (ny > 30 && ny < 40 && nx > 120 && nx < 135) return { lat: ny, lng: nx };
  if (typeof proj4 === "undefined") return null;
  try {
    const [lng, lat] = proj4(TM5174, "EPSG:4326", [nx, ny]);
    if (lat > 32 && lat < 39.5 && lng > 124 && lng < 132) return { lat, lng };
  } catch (_) {
    /* 변환 실패 */
  }
  return null;
}

function toPlace(raw) {
  const x = getField(raw, ["CRD_INFO_X"], /crd.*x|^x$|lng|lon/i);
  const y = getField(raw, ["CRD_INFO_Y"], /crd.*y|^y$|lat/i);
  const road = getField(raw, ["ROAD_NM_ADDR"], /road.*addr|도로명주소/i);
  const lot = getField(raw, ["LOTNO_ADDR"], /lotno.*addr|지번|소재지/i);
  return {
    place_name: getField(raw, ["BPLC_NM"], /bplc.*nm|사업장명|업소명/i) || "이름 없음",
    addr: road || lot || "주소 정보 없음",
    lotAddr: lot,
    tel: getField(raw, ["SITE_TELNO", "TELNO"], /tel|전화/i),
    kind: getField(raw, ["SNTN_BZSTAT_NM", "BZSTAT_SE_NM"], /bzstat|uptae|업태/i),
    status: getField(raw, ["SALS_STTS_NM"], /stts.*nm|영업상태/i),
    coords: tmToLatLng(x, y)
  };
}

/* ---------- 지도 ---------- */

function initMap() {
  const mapEl = $("foodMap");
  if (typeof L === "undefined") {
    mapEl.textContent = "Leaflet 라이브러리가 로드되지 않았습니다.";
    return;
  }
  if (mapInstance) {
    mapInstance.invalidateSize();
    return;
  }
  mapInstance = L.map(mapEl).setView([36.3504, 127.3845], 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(mapInstance);
  markerLayer = L.layerGroup().addTo(mapInstance);
  setTimeout(() => mapInstance && mapInstance.invalidateSize(), 150);
}

function popupHtml(place) {
  return (
    "<strong>" + safeEscape(place.place_name) + "</strong><br>" + safeEscape(place.addr) +
    (place.tel ? "<br>" + safeEscape(place.tel) : "")
  );
}

// 좌표가 없는 식당만 클릭했을 때 주소로 검색합니다(1건씩이라 속도 제한 문제 없음).
async function geocodeAddress(place) {
  const text = (place.addr !== "주소 정보 없음" ? place.addr : place.lotAddr || place.place_name).trim();
  if (!text) return null;
  if (geocodeCache.has(text)) return geocodeCache.get(text);
  let result = null;
  try {
    const res = await fetch(
      "https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(text),
      { headers: { Accept: "application/json" } }
    );
    if (res.ok) {
      const list = await res.json();
      if (Array.isArray(list) && list.length > 0) {
        result = { lat: Number(list[0].lat), lng: Number(list[0].lon) };
      }
    }
  } catch (_) {
    /* 실패 시 null */
  }
  geocodeCache.set(text, result);
  return result;
}

async function showMap(idx) {
  const place = visibleFoods[idx];
  if (!place || !mapInstance) return;
  let coords = place.coords || (await geocodeAddress(place));
  if (!coords) {
    alert("이 식당은 위치를 찾을 수 없습니다.");
    return;
  }
  place.coords = coords;
  mapInstance.setView([coords.lat, coords.lng], 16);

  let marker = markerByIdx.get(idx);
  if (!marker) {
    marker = L.marker([coords.lat, coords.lng]).bindPopup(popupHtml(place)).addTo(markerLayer);
    markerByIdx.set(idx, marker);
  }
  marker.openPopup();
}

function drawMarkers(fitMap) {
  if (!markerLayer) return;
  markerLayer.clearLayers();
  markerByIdx = new Map();
  const bounds = [];
  visibleFoods.forEach((place, idx) => {
    if (!place.coords) return;
    const m = L.marker([place.coords.lat, place.coords.lng]).bindPopup(popupHtml(place)).addTo(markerLayer);
    markerByIdx.set(idx, m);
    bounds.push([place.coords.lat, place.coords.lng]);
  });
  if (!fitMap || bounds.length === 0) return;
  if (bounds.length === 1) mapInstance.setView(bounds[0], 15);
  else mapInstance.fitBounds(bounds, { padding: [24, 24], maxZoom: 15 });
}

/* ---------- 렌더링 / 검색 ---------- */

function renderList() {
  visibleFoods = allFoods;
  $("foodCount").textContent = allFoods.length + " / " + totalCount + "곳";
  $("foodMore").hidden = allFoods.length >= totalCount;

  if (allFoods.length === 0) {
    setStatus("조건에 맞는 식당이 없습니다. ('영업 중만' 체크를 해제하거나 검색어를 줄여 보세요)");
    return;
  }
  $("foodList").innerHTML = allFoods
    .map(
      (item, idx) =>
        '<li class="food-card" data-idx="' + idx + '">' +
        "<h2>" + safeEscape(item.place_name) + "</h2>" +
        "<p>" + safeEscape(item.addr) + "</p>" +
        (item.kind ? "<p>업태: " + safeEscape(item.kind) + "</p>" : "") +
        (item.tel ? "<p>연락처: " + safeEscape(item.tel) + "</p>" : "") +
        (item.status ? "<p>영업상태: " + safeEscape(item.status) + "</p>" : "") +
        (item.coords ? "" : '<p class="food-nocoord">좌표 없음 (클릭하면 주소로 위치 검색)</p>') +
        "</li>"
    )
    .join("");
}

function getKeyValue() {
  return typeof getKey === "function" ? getKey("FOOD_KEY") : (window.KEYS && window.KEYS.FOOD_KEY) || "";
}

async function loadPage(isFirst) {
  const key = getKeyValue();
  if (!key) {
    setStatus("pages/juntaebang882/keys.js에 FOOD_KEY가 없습니다.");
    return;
  }

  const seq = ++requestSeq;
  $("foodMore").disabled = true;
  if (isFirst) setStatus("식당 정보를 불러오는 중입니다...");

  try {
    const result = await fetchPage(key, currentQuery, currentPage + 1);
    if (seq !== requestSeq) return; // 더 최신 검색이 있음

    if (isFirst) {
      console.log("총 건수:", result.total);
      console.log("첫 번째 원본 데이터:", result.items[0]);
      console.log("필드명:", result.items[0] ? Object.keys(result.items[0]) : "(없음)");
    }
    currentPage += 1;
    totalCount = result.total;
    allFoods = allFoods.concat(result.items.map(toPlace));
    if (isFirst) console.log("변환 결과 예시:", allFoods[0]);

    renderList();
    drawMarkers(true);
  } catch (err) {
    if (seq !== requestSeq) return;
    console.error(err);
    if (isFirst) {
      allFoods = [];
      totalCount = 0;
      $("foodCount").textContent = "0곳";
      $("foodMore").hidden = true;
      setStatus("API 호출 오류: " + err.message);
    } else {
      alert("더 불러오기 실패: " + err.message);
    }
  } finally {
    $("foodMore").disabled = false;
  }
}

function runSearch() {
  currentQuery = {
    name: $("foodQuery").value.trim(),
    region: $("foodRegion").value.trim(),
    openOnly: $("foodOpenOnly").checked
  };
  currentPage = 0;
  totalCount = 0;
  allFoods = [];
  if (markerLayer) markerLayer.clearLayers();
  loadPage(true);
}

function bindEvents() {
  const debounced = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(runSearch, 500);
  };
  $("foodSearchBtn").addEventListener("click", runSearch);
  $("foodOpenOnly").addEventListener("change", runSearch);
  for (const id of ["foodQuery", "foodRegion"]) {
    $(id).addEventListener("input", debounced);
    $(id).addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        clearTimeout(searchTimer);
        runSearch();
      }
    });
  }
  $("foodMore").addEventListener("click", () => loadPage(false));
  $("foodList").addEventListener("click", (e) => {
    const card = e.target.closest(".food-card");
    if (card) showMap(Number(card.dataset.idx));
  });
}

function start() {
  bindEvents();
  initMap();
  runSearch();
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", start);
} else {
  start();
}