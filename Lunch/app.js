// Constants & Configurations
const NEIS_API_KEY = "b337fff3f7a344579f45e8a21409f58f";
const BASE_URL = "https://open.neis.go.kr/hub";

// Official 19 Food Allergies Mapping defined by Ministry of Education
const ALLERGY_LIST = [
  { id: 1, name: "난류(계란)", emoji: "🥚" },
  { id: 2, name: "우유", emoji: "🥛" },
  { id: 3, name: "메밀", emoji: "🌾" },
  { id: 4, name: "땅콩", emoji: "🥜" },
  { id: 5, name: "대두(콩)", emoji: "🫘" },
  { id: 6, name: "밀", emoji: "🍞" },
  { id: 7, name: "고등어", emoji: "🐟" },
  { id: 8, name: "게", emoji: "🦀" },
  { id: 9, name: "새우", emoji: "🦐" },
  { id: 10, name: "돼지고기", emoji: "🐷" },
  { id: 11, name: "복숭아", emoji: "🍑" },
  { id: 12, name: "토마토", emoji: "🍅" },
  { id: 13, name: "아황산류", emoji: "🧪" },
  { id: 14, name: "호두", emoji: "🌰" },
  { id: 15, name: "닭고기", emoji: "🐔" },
  { id: 16, name: "쇠고기", emoji: "🐮" },
  { id: 17, name: "오징어", emoji: "🦑" },
  { id: 18, name: "조개류(굴/전복/홍합)", emoji: "🐚" },
  { id: 19, name: "잣", emoji: "🌲" }
];

const ALLERGY_MAP = ALLERGY_LIST.reduce((acc, curr) => {
  acc[curr.id] = curr;
  return acc;
}, {});

// Application State
const state = {
  currentSchool: null, // { schoolCode, officeCode, schoolName, officeName }
  selectedDate: "",    // YYYY-MM-DD
  userAllergies: new Set(), // Set of allergy IDs (Numbers)
  viewMode: "day"      // "day" or "week"
};

// DOM Elements
const elements = {
  tabButtonMeal: document.getElementById("tabButtonMeal"),
  tabButtonAllergy: document.getElementById("tabButtonAllergy"),
  tabContentMeal: document.getElementById("tabContentMeal"),
  tabContentAllergy: document.getElementById("tabContentAllergy"),
  
  viewModeToggle: document.getElementById("viewModeToggle"),
  btnViewDay: document.getElementById("btnViewDay"),
  btnViewWeek: document.getElementById("btnViewWeek"),
  
  schoolSearchInput: document.getElementById("schoolSearchInput"),
  schoolSearchBtn: document.getElementById("schoolSearchBtn"),
  searchResults: document.getElementById("searchResults"),
  searchResultsList: document.getElementById("searchResultsList"),
  
  headerSchoolBadge: document.getElementById("headerSchoolBadge"),
  headerSchoolName: document.getElementById("headerSchoolName"),
  
  dateNavigator: document.getElementById("dateNavigator"),
  mealDatePicker: document.getElementById("mealDatePicker"),
  displayDateText: document.getElementById("displayDateText"),
  prevDateBtn: document.getElementById("prevDateBtn"),
  nextDateBtn: document.getElementById("nextDateBtn"),
  btnQuickToday: document.getElementById("btnQuickToday"),
  btnQuickTomorrow: document.getElementById("btnQuickTomorrow"),
  
  mealsContainer: document.getElementById("mealsContainer"),
  emptyStateView: document.getElementById("emptyStateView"),
  mealsSkeleton: document.getElementById("mealsSkeleton"),
  mealsGrid: document.getElementById("mealsGrid"),
  errorOrNoMealView: document.getElementById("errorOrNoMealView"),
  errorIcon: document.getElementById("errorIcon"),
  errorTitle: document.getElementById("errorTitle"),
  errorMessage: document.getElementById("errorMessage"),
  
  allergyGridContainer: document.getElementById("allergyGridContainer"),
  btnAllergySelectAll: document.getElementById("btnAllergySelectAll"),
  btnAllergyClearAll: document.getElementById("btnAllergyClearAll"),
  btnSaveAllergies: document.getElementById("btnSaveAllergies"),
  appToast: document.getElementById("appToast"),
  toastMessage: document.getElementById("toastMessage")
};

// Initializer
document.addEventListener("DOMContentLoaded", () => {
  initDate();
  loadStateFromStorage();
  renderAllergyChips();
  bindEvents();
  
  // If a school was previously saved, trigger meal fetching immediately
  if (state.currentSchool) {
    updateSchoolUI();
    fetchMeals();
  }
});

// Setup Initial Date to Today
function initDate() {
  const today = new Date();
  state.selectedDate = formatDate(today);
  elements.mealDatePicker.value = state.selectedDate;
  updateDateDisplay();
}

// State Management: Storage
function loadStateFromStorage() {
  try {
    const savedSchool = localStorage.getItem("lunch_app_school");
    if (savedSchool) {
      state.currentSchool = JSON.parse(savedSchool);
    }
    
    const savedAllergies = localStorage.getItem("lunch_app_allergies");
    if (savedAllergies) {
      const parsed = JSON.parse(savedAllergies);
      state.userAllergies = new Set(parsed.map(Number));
    }
  } catch (e) {
    console.error("로컬 스토리지 로드 오류:", e);
  }
}

function saveStateToStorage() {
  try {
    if (state.currentSchool) {
      localStorage.setItem("lunch_app_school", JSON.stringify(state.currentSchool));
    } else {
      localStorage.removeItem("lunch_app_school");
    }
    
    localStorage.setItem("lunch_app_allergies", JSON.stringify(Array.from(state.userAllergies)));
  } catch (e) {
    console.error("로컬 스토리지 저장 오류:", e);
  }
}

// Render Allergy Manager Tab
function renderAllergyChips() {
  elements.allergyGridContainer.innerHTML = "";
  
  ALLERGY_LIST.forEach(allergy => {
    const isSelected = state.userAllergies.has(allergy.id);
    
    const chip = document.createElement("div");
    chip.className = `allergy-chip ${isSelected ? "selected" : ""}`;
    chip.dataset.id = allergy.id;
    chip.id = `allergy-chip-${allergy.id}`;
    
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "allergy-chip-checkbox";
    checkbox.checked = isSelected;
    checkbox.id = `checkbox-allergy-${allergy.id}`;
    checkbox.ariaLabel = `${allergy.name} 알러지 선택`;
    
    const label = document.createElement("span");
    label.className = "allergy-chip-label";
    label.innerText = `${allergy.emoji} ${allergy.name}`;
    
    chip.appendChild(checkbox);
    chip.appendChild(label);
    
    // Toggle on chip click
    chip.addEventListener("click", (e) => {
      // Avoid double triggering when clicking directly on checkbox
      if (e.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
      }
      
      if (checkbox.checked) {
        chip.classList.add("selected");
      } else {
        chip.classList.remove("selected");
      }
    });
    
    elements.allergyGridContainer.appendChild(chip);
  });
}

// Bind DOM Events
function bindEvents() {
  // Tab Navigation
  elements.tabButtonMeal.addEventListener("click", () => switchTab("meal"));
  elements.tabButtonAllergy.addEventListener("click", () => switchTab("allergy"));
  
  // View Mode Navigation
  elements.btnViewDay.addEventListener("click", () => setViewMode("day"));
  elements.btnViewWeek.addEventListener("click", () => setViewMode("week"));
  
  // School Search Input
  let debounceTimeout;
  elements.schoolSearchInput.addEventListener("input", () => {
    clearTimeout(debounceTimeout);
    const keyword = elements.schoolSearchInput.value.trim();
    if (keyword.length < 2) {
      elements.searchResults.style.display = "none";
      return;
    }
    debounceTimeout = setTimeout(() => searchSchool(keyword), 300);
  });
  
  elements.schoolSearchBtn.addEventListener("click", () => {
    const keyword = elements.schoolSearchInput.value.trim();
    if (keyword.length >= 2) {
      searchSchool(keyword);
    } else {
      showToast("학교명을 2자 이상 입력해주세요.", true);
    }
  });
  
  // Close search results when clicking outside
  document.addEventListener("click", (e) => {
    if (!elements.schoolSearchInput.contains(e.target) && !elements.searchResults.contains(e.target)) {
      elements.searchResults.style.display = "none";
    }
  });
  
  // Date Navigation
  elements.mealDatePicker.addEventListener("change", (e) => {
    state.selectedDate = e.target.value;
    updateDateDisplay();
    fetchMeals();
  });
  
  elements.prevDateBtn.addEventListener("click", () => shiftDate(-1));
  elements.nextDateBtn.addEventListener("click", () => shiftDate(1));
  
  elements.btnQuickToday.addEventListener("click", () => {
    const today = new Date();
    state.selectedDate = formatDate(today);
    elements.mealDatePicker.value = state.selectedDate;
    updateDateDisplay();
    fetchMeals();
  });
  
  elements.btnQuickTomorrow.addEventListener("click", () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    state.selectedDate = formatDate(tomorrow);
    elements.mealDatePicker.value = state.selectedDate;
    updateDateDisplay();
    fetchMeals();
  });
  
  // Allergy Actions
  elements.btnAllergySelectAll.addEventListener("click", () => {
    const chips = elements.allergyGridContainer.querySelectorAll(".allergy-chip");
    chips.forEach(chip => {
      chip.classList.add("selected");
      chip.querySelector("input").checked = true;
    });
  });
  
  elements.btnAllergyClearAll.addEventListener("click", () => {
    const chips = elements.allergyGridContainer.querySelectorAll(".allergy-chip");
    chips.forEach(chip => {
      chip.classList.remove("selected");
      chip.querySelector("input").checked = false;
    });
  });
  
  elements.btnSaveAllergies.addEventListener("click", () => {
    const chips = elements.allergyGridContainer.querySelectorAll(".allergy-chip");
    state.userAllergies.clear();
    
    chips.forEach(chip => {
      const checkbox = chip.querySelector("input");
      if (checkbox.checked) {
        state.userAllergies.add(Number(chip.dataset.id));
      }
    });
    
    saveStateToStorage();
    showToast("알러지 정보가 안전하게 저장되었습니다!");
    
    // Refresh meals check if school is selected
    if (state.currentSchool) {
      fetchMeals();
    }
  });
}

// Set View Mode (Daily / Weekly)
function setViewMode(mode) {
  if (state.viewMode === mode) return;
  
  state.viewMode = mode;
  
  if (mode === "day") {
    elements.btnViewDay.classList.add("active");
    elements.btnViewDay.setAttribute("aria-selected", "true");
    elements.btnViewWeek.classList.remove("active");
    elements.btnViewWeek.setAttribute("aria-selected", "false");
  } else {
    elements.btnViewWeek.classList.add("active");
    elements.btnViewWeek.setAttribute("aria-selected", "true");
    elements.btnViewDay.classList.remove("active");
    elements.btnViewDay.setAttribute("aria-selected", "false");
  }
  
  updateDateDisplay();
  fetchMeals();
}

// Navigation Tab Switcher
function switchTab(tab) {
  if (tab === "meal") {
    elements.tabButtonMeal.classList.add("active");
    elements.tabButtonMeal.setAttribute("aria-selected", "true");
    elements.tabButtonAllergy.classList.remove("active");
    elements.tabButtonAllergy.setAttribute("aria-selected", "false");
    
    elements.tabContentMeal.classList.add("active");
    elements.tabContentAllergy.classList.remove("active");
  } else {
    elements.tabButtonAllergy.classList.add("active");
    elements.tabButtonAllergy.setAttribute("aria-selected", "true");
    elements.tabButtonMeal.classList.remove("active");
    elements.tabButtonMeal.setAttribute("aria-selected", "false");
    
    elements.tabContentAllergy.classList.add("active");
    elements.tabContentMeal.classList.remove("active");
    
    // Synced UI
    renderAllergyChips();
  }
}

// Fetch: Search Schools using NEIS Open API
async function searchSchool(keyword) {
  try {
    const url = `${BASE_URL}/schoolInfo?KEY=${NEIS_API_KEY}&Type=json&pIndex=1&pSize=10&SCHUL_NM=${encodeURIComponent(keyword)}`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.schoolInfo) {
      const rows = data.schoolInfo[1].row;
      renderSearchResults(rows);
    } else {
      elements.searchResultsList.innerHTML = `<li class="search-results-item" style="cursor: default; justify-content: center; color: var(--text-muted);">검색 결과가 없습니다.</li>`;
      elements.searchResults.style.display = "block";
    }
  } catch (error) {
    console.error("학교 검색 API 호출 오류:", error);
    showToast("학교 정보를 가져오지 못했습니다.", true);
  }
}

// Render Search Results Dropdown
function renderSearchResults(schools) {
  elements.searchResultsList.innerHTML = "";
  
  schools.forEach(school => {
    const item = document.createElement("li");
    item.className = "search-results-item";
    item.id = `school-item-${school.SD_SCHUL_CODE}`;
    
    const nameSpan = document.createElement("span");
    nameSpan.className = "school-name";
    nameSpan.innerText = school.SCHUL_NM;
    
    const regionSpan = document.createElement("span");
    regionSpan.className = "school-region";
    regionSpan.innerText = school.LCTN_SC_NM; // 지역명 (예: 서울, 경기)
    
    item.appendChild(nameSpan);
    item.appendChild(regionSpan);
    
    item.addEventListener("click", () => {
      state.currentSchool = {
        schoolCode: school.SD_SCHUL_CODE,
        officeCode: school.ATPT_OFCDC_SC_CODE,
        schoolName: school.SCHUL_NM,
        officeName: school.ATPT_OFCDC_SC_NM
      };
      
      saveStateToStorage();
      updateSchoolUI();
      elements.searchResults.style.display = "none";
      elements.schoolSearchInput.value = "";
      
      showToast(`${school.SCHUL_NM}이(가) 선택되었습니다.`);
      fetchMeals();
    });
    
    elements.searchResultsList.appendChild(item);
  });
  
  elements.searchResults.style.display = "block";
}

// Update school banner on header and search card status
function updateSchoolUI() {
  if (state.currentSchool) {
    elements.headerSchoolName.innerText = state.currentSchool.schoolName;
    elements.headerSchoolBadge.style.display = "flex";
    elements.dateNavigator.style.display = "block";
    elements.viewModeToggle.style.display = "grid";
  } else {
    elements.headerSchoolBadge.style.display = "none";
    elements.dateNavigator.style.display = "none";
    elements.viewModeToggle.style.display = "none";
  }
}

// Fetch: Get Meals using NEIS Open API
async function fetchMeals() {
  if (!state.currentSchool) return;
  
  // Show Skeleton Loader
  showStatusView("loading");
  
  const { schoolCode, officeCode } = state.currentSchool;
  
  try {
    if (state.viewMode === "day") {
      const formattedDateStr = state.selectedDate.replace(/-/g, "");
      const url = `${BASE_URL}/mealServiceDietInfo?KEY=${NEIS_API_KEY}&Type=json&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&MLSV_YMD=${formattedDateStr}`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.mealServiceDietInfo) {
        const rows = data.mealServiceDietInfo[1].row;
        renderMeals(rows);
      } else {
        showStatusView("no-meal");
      }
    } else {
      // Weekly mode
      const range = getWeekRange(state.selectedDate);
      const fromYmd = formatDate(range.monday).replace(/-/g, "");
      const toYmd = formatDate(range.friday).replace(/-/g, "");
      
      const url = `${BASE_URL}/mealServiceDietInfo?KEY=${NEIS_API_KEY}&Type=json&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&MLSV_FROM_YMD=${fromYmd}&MLSV_TO_YMD=${toYmd}`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.mealServiceDietInfo) {
        const rows = data.mealServiceDietInfo[1].row;
        renderWeeklyMeals(rows);
      } else {
        showStatusView("no-meal");
      }
    }
  } catch (error) {
    console.error("급식 정보 API 호출 오류:", error);
    showStatusView("error");
  }
}

// Parse NEIS dish string and highlights allergies
function parseDishMenu(dishString) {
  // Typical Format: "돈가스 (1.2.5.6.10.12.13)<br/>배추김치 (9.13)"
  const dishes = dishString.split(/<br\s*\/?>/i);
  
  return dishes.map(dish => {
    // Regular expression to match allergy numbers in parentheses e.g. " (1.2.5.6.10.12.13)"
    const allergyRegex = /\s*\((\d+(?:\.\d+)*)\)/;
    const match = dish.match(allergyRegex);
    
    let dishName = dish.trim();
    let hasMatchingAllergy = false;
    let matchingAllergies = [];
    let allAllergies = [];
    
    if (match) {
      // Remove allergy part from standard view name
      dishName = dish.replace(allergyRegex, "").trim();
      const allergyCodes = match[1].split(".").map(Number);
      
      allergyCodes.forEach(code => {
        if (ALLERGY_MAP[code]) {
          allAllergies.push(ALLERGY_MAP[code]);
          if (state.userAllergies.has(code)) {
            hasMatchingAllergy = true;
            matchingAllergies.push(ALLERGY_MAP[code]);
          }
        }
      });
    }
    
    return {
      raw: dish,
      name: dishName,
      hasAllergy: hasMatchingAllergy,
      matchedAllergies: matchingAllergies,
      allAllergies: allAllergies
    };
  });
}

// Render Meal Cards (조식, 중식, 석식)
function renderMeals(meals) {
  elements.mealsGrid.innerHTML = "";
  
  // Sort meals by MMEAL_SC_CODE (Breakfast, Lunch, Dinner sequence)
  meals.sort((a, b) => Number(a.MMEAL_SC_CODE) - Number(b.MMEAL_SC_CODE));
  
  meals.forEach(meal => {
    const mealCard = document.createElement("div");
    
    // Class name mappings
    let mealClass = "lunch";
    let mealIcon = "☀️";
    if (meal.MMEAL_SC_NM.includes("조식") || meal.MMEAL_SC_CODE === "1") {
      mealClass = "breakfast";
      mealIcon = "🌅";
    } else if (meal.MMEAL_SC_NM.includes("석식") || meal.MMEAL_SC_CODE === "3") {
      mealClass = "dinner";
      mealIcon = "🌙";
    }
    
    mealCard.className = `meal-card ${mealClass}`;
    
    // Header
    const header = document.createElement("div");
    header.className = "meal-card-header";
    
    const typeSpan = document.createElement("span");
    typeSpan.className = "meal-type";
    typeSpan.innerHTML = `<span>${mealIcon}</span> ${meal.MMEAL_SC_NM}`;
    
    const calorieSpan = document.createElement("span");
    calorieSpan.className = "meal-calorie";
    calorieSpan.innerText = meal.CAL_INFO;
    
    header.appendChild(typeSpan);
    header.appendChild(calorieSpan);
    mealCard.appendChild(header);
    
    // Menu List
    const menuList = document.createElement("ul");
    menuList.className = "meal-menu-list";
    
    const parsedDishes = parseDishMenu(meal.DDISH_NM);
    
    parsedDishes.forEach(dish => {
      const listItem = document.createElement("li");
      listItem.className = `meal-menu-item ${dish.hasAllergy ? "has-allergy" : ""}`;
      
      const nameSpan = document.createElement("span");
      if (dish.hasAllergy) {
        nameSpan.className = "allergy-alert";
        nameSpan.innerText = dish.name;
      } else {
        nameSpan.innerText = dish.name;
      }
      
      listItem.appendChild(nameSpan);
      
      // If allergy matched, render beautiful danger badges next to the dish
      if (dish.hasAllergy && dish.matchedAllergies.length > 0) {
        const badgeContainer = document.createElement("div");
        badgeContainer.className = "allergy-badge-container";
        
        dish.matchedAllergies.forEach(allergy => {
          const badge = document.createElement("span");
          badge.className = "allergy-badge";
          badge.innerText = allergy.name.split("(")[0]; // Use short form like '계란' or '대두'
          badgeContainer.appendChild(badge);
        });
        
        listItem.appendChild(badgeContainer);
      }
      
      menuList.appendChild(listItem);
    });
    
    mealCard.appendChild(menuList);
    
    // Footer Details (Nutrition and Origin)
    const footer = document.createElement("div");
    footer.className = "meal-card-footer";
    
    if (meal.ORPLC_INFO) {
      const originSpan = document.createElement("span");
      originSpan.innerHTML = `<strong>원산지:</strong> ${meal.ORPLC_INFO.replace(/<br\s*\/?>/ig, ", ")}`;
      originSpan.title = meal.ORPLC_INFO.replace(/<br\s*\/?>/ig, ", ");
      footer.appendChild(originSpan);
    }
    
    if (meal.NTR_INFO) {
      const nutritionSpan = document.createElement("span");
      nutritionSpan.innerHTML = `<strong>영양정보:</strong> ${meal.NTR_INFO.replace(/<br\s*\/?>/ig, ", ")}`;
      nutritionSpan.title = meal.NTR_INFO.replace(/<br\s*\/?>/ig, ", ");
      footer.appendChild(nutritionSpan);
    }
    
    mealCard.appendChild(footer);
    elements.mealsGrid.appendChild(mealCard);
  });
  
  showStatusView("content");
}

// Show/Hide views based on state
function showStatusView(type) {
  elements.emptyStateView.style.display = "none";
  elements.mealsSkeleton.style.display = "none";
  elements.mealsGrid.style.display = "none";
  elements.errorOrNoMealView.style.display = "none";
  
  switch (type) {
    case "empty":
      elements.emptyStateView.style.display = "flex";
      break;
    case "loading":
      elements.mealsSkeleton.style.display = "flex";
      break;
    case "content":
      elements.mealsGrid.style.display = "flex";
      break;
    case "no-meal":
      elements.errorIcon.innerText = "🍽️";
      elements.errorTitle.innerText = "급식 정보가 없습니다";
      elements.errorMessage.innerText = "해당 날짜에는 등록된 급식 일정이 없습니다. 주말이나 방학 또는 재량휴업일인지 확인해 주세요.";
      elements.errorOrNoMealView.style.display = "flex";
      break;
    case "error":
      elements.errorIcon.innerText = "⚠️";
      elements.errorTitle.innerText = "오류가 발생했습니다";
      elements.errorMessage.innerText = "나이스 API 서버 통신 중 오류가 발생했거나 네트워크 연결이 끊어졌습니다. 다시 조회를 눌러주세요.";
      elements.errorOrNoMealView.style.display = "flex";
      break;
  }
}

// Date helpers
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function updateDateDisplay() {
  if (state.viewMode === "day") {
    const dateObj = new Date(state.selectedDate);
    const weekDays = ["일", "월", "화", "수", "목", "금", "토"];
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    const weekDay = weekDays[dateObj.getDay()];
    
    elements.displayDateText.innerText = `${year}년 ${month}월 ${day}일 (${weekDay})`;
  } else {
    // Weekly Mode Range
    const { monday, friday } = getWeekRange(state.selectedDate);
    const mYear = monday.getFullYear();
    const mMonth = String(monday.getMonth() + 1).padStart(2, "0");
    const mDay = String(monday.getDate()).padStart(2, "0");
    
    const fYear = friday.getFullYear();
    const fMonth = String(friday.getMonth() + 1).padStart(2, "0");
    const fDay = String(friday.getDate()).padStart(2, "0");
    
    elements.displayDateText.innerText = `${mYear}.${mMonth}.${mDay} ~ ${fMonth}.${fDay}`;
  }
}

function shiftDate(days) {
  const currentDate = new Date(state.selectedDate);
  const offset = state.viewMode === "day" ? days : days * 7;
  currentDate.setDate(currentDate.getDate() + offset);
  state.selectedDate = formatDate(currentDate);
  elements.mealDatePicker.value = state.selectedDate;
  updateDateDisplay();
  fetchMeals();
}

// Get Monday and Friday Dates of the selected week
function getWeekRange(dateStr) {
  const dateObj = new Date(dateStr);
  const day = dateObj.getDay(); // 0: Sun, 1: Mon, ... 6: Sat
  
  // Calculate difference to Monday
  const diffToMonday = dateObj.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(dateObj.setDate(diffToMonday));
  
  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4); // Mon + 4 = Fri
  
  return { monday, friday };
}

// Render Weekly Accordion Meals (Mon-Fri)
function renderWeeklyMeals(meals) {
  elements.mealsGrid.innerHTML = "";
  
  const { monday } = getWeekRange(state.selectedDate);
  const weekdays = ["월", "화", "수", "목", "금"];
  const weekDates = [];
  
  for (let i = 0; i < 5; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    weekDates.push({
      dateStr: formatDate(d),
      dateLabel: `${String(d.getMonth() + 1).padStart(2, "0")}월 ${String(d.getDate()).padStart(2, "0")}일 (${weekdays[i]})`
    });
  }
  
  // Group meals by date
  const mealsByDate = meals.reduce((acc, curr) => {
    if (!acc[curr.MLSV_YMD]) {
      acc[curr.MLSV_YMD] = [];
    }
    acc[curr.MLSV_YMD].push(curr);
    return acc;
  }, {});
  
  let hasAnyMeals = false;
  
  weekDates.forEach(weekDate => {
    const apiDateKey = weekDate.dateStr.replace(/-/g, "");
    const dailyMeals = mealsByDate[apiDateKey] || [];
    
    if (dailyMeals.length > 0) {
      hasAnyMeals = true;
    }
    
    // Create Accordion Container
    const accordionCard = document.createElement("div");
    accordionCard.className = "weekday-card";
    
    // Accordion Header
    const header = document.createElement("div");
    header.className = "weekday-header";
    
    const titleArea = document.createElement("div");
    titleArea.className = "weekday-title-area";
    
    const title = document.createElement("span");
    title.className = "weekday-title";
    title.innerText = weekDate.dateLabel;
    titleArea.appendChild(title);
    
    // Status Badges
    const badgesContainer = document.createElement("div");
    badgesContainer.className = "weekday-status-badges";
    
    let hasAllergyWarning = false;
    dailyMeals.forEach(meal => {
      const parsed = parseDishMenu(meal.DDISH_NM);
      if (parsed.some(dish => dish.hasAllergy)) {
        hasAllergyWarning = true;
      }
    });
    
    if (dailyMeals.length === 0) {
      const noMealBadge = document.createElement("span");
      noMealBadge.className = "weekday-badge-item";
      noMealBadge.innerText = "급식 없음";
      badgesContainer.appendChild(noMealBadge);
    } else {
      dailyMeals.sort((a, b) => Number(a.MMEAL_SC_CODE) - Number(b.MMEAL_SC_CODE));
      dailyMeals.forEach(meal => {
        const mealBadge = document.createElement("span");
        mealBadge.className = "weekday-badge-item";
        mealBadge.innerText = meal.MMEAL_SC_NM;
        badgesContainer.appendChild(mealBadge);
      });
      
      if (hasAllergyWarning) {
        const allergyBadge = document.createElement("span");
        allergyBadge.className = "weekday-badge-item has-danger";
        allergyBadge.innerText = "⚠️ 알러지 주의";
        badgesContainer.appendChild(allergyBadge);
      }
    }
    
    titleArea.appendChild(badgesContainer);
    header.appendChild(titleArea);
    
    // Accordion Chevron Arrow
    const chevron = document.createElement("div");
    chevron.className = "weekday-chevron";
    chevron.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
    header.appendChild(chevron);
    
    accordionCard.appendChild(header);
    
    // Accordion Content (Daily Meals Grid)
    const content = document.createElement("div");
    content.className = "weekday-content";
    
    if (dailyMeals.length === 0) {
      const emptyView = document.createElement("div");
      emptyView.style.padding = "1rem";
      emptyView.style.textAlign = "center";
      emptyView.style.color = "var(--text-muted)";
      emptyView.style.fontSize = "0.9rem";
      emptyView.innerText = "등록된 급식이 없습니다.";
      content.appendChild(emptyView);
    } else {
      dailyMeals.forEach(meal => {
        const mealCard = document.createElement("div");
        let mealClass = "lunch";
        let mealIcon = "☀️";
        if (meal.MMEAL_SC_NM.includes("조식") || meal.MMEAL_SC_CODE === "1") {
          mealClass = "breakfast";
          mealIcon = "🌅";
        } else if (meal.MMEAL_SC_NM.includes("석식") || meal.MMEAL_SC_CODE === "3") {
          mealClass = "dinner";
          mealIcon = "🌙";
        }
        
        mealCard.className = `meal-card ${mealClass}`;
        
        const cardHeader = document.createElement("div");
        cardHeader.className = "meal-card-header";
        
        const typeSpan = document.createElement("span");
        typeSpan.className = "meal-type";
        typeSpan.innerHTML = `<span>${mealIcon}</span> ${meal.MMEAL_SC_NM}`;
        
        const calorieSpan = document.createElement("span");
        calorieSpan.className = "meal-calorie";
        calorieSpan.innerText = meal.CAL_INFO;
        
        cardHeader.appendChild(typeSpan);
        cardHeader.appendChild(calorieSpan);
        mealCard.appendChild(cardHeader);
        
        const menuList = document.createElement("ul");
        menuList.className = "meal-menu-list";
        
        const parsedDishes = parseDishMenu(meal.DDISH_NM);
        
        parsedDishes.forEach(dish => {
          const listItem = document.createElement("li");
          listItem.className = `meal-menu-item ${dish.hasAllergy ? "has-allergy" : ""}`;
          
          const nameSpan = document.createElement("span");
          if (dish.hasAllergy) {
            nameSpan.className = "allergy-alert";
            nameSpan.innerText = dish.name;
          } else {
            nameSpan.innerText = dish.name;
          }
          
          listItem.appendChild(nameSpan);
          
          if (dish.hasAllergy && dish.matchedAllergies.length > 0) {
            const badgeContainer = document.createElement("div");
            badgeContainer.className = "allergy-badge-container";
            
            dish.matchedAllergies.forEach(allergy => {
              const badge = document.createElement("span");
              badge.className = "allergy-badge";
              badge.innerText = allergy.name.split("(")[0];
              badgeContainer.appendChild(badge);
            });
            
            listItem.appendChild(badgeContainer);
          }
          
          menuList.appendChild(listItem);
        });
        
        mealCard.appendChild(menuList);
        content.appendChild(mealCard);
      });
    }
    
    accordionCard.appendChild(content);
    
    // Toggle Collapse
    header.addEventListener("click", () => {
      accordionCard.classList.toggle("collapsed");
    });
    
    elements.mealsGrid.appendChild(accordionCard);
  });
  
  if (hasAnyMeals) {
    showStatusView("content");
  } else {
    showStatusView("no-meal");
  }
}

// Toast Alert Manager
function showToast(message, isError = false) {
  elements.toastMessage.innerText = message;
  
  if (isError) {
    elements.appToast.classList.add("error");
  } else {
    elements.appToast.classList.remove("error");
  }
  
  elements.appToast.classList.add("show");
  
  setTimeout(() => {
    elements.appToast.classList.remove("show");
  }, 3000);
}
