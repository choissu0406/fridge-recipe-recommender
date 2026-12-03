// 레시피 추천 계산을 하는 파일
// 파이썬으로 치면 함수(def)들을 모아둔 파일이에요.
// 화면(page.tsx)에서 이 함수들을 불러서 씁니다.

// ------------------------------------------------------------------
// 레시피 한 개의 모양 (파이썬 딕셔너리의 key들을 미리 적어둔 것)
// ------------------------------------------------------------------
export type Recipe = {
  id: string;
  name: string;
  category: string;
  method: string;
  ingredients: string[]; // 재료 이름 리스트
  partsText: string; // 원본 재료 텍스트
  kcal: number | null; // 숫자 또는 없음(None)
  carb: number | null;
  protein: number | null;
  fat: number | null;
  sodium: number | null;
  nutritionOk: boolean; // 영양 정보를 믿을 수 있는지
  image: string;
  steps: string[];
};

// 추천 결과 한 개
export type Result = {
  recipe: Recipe;
  score: number; // 일치율 (0 ~ 100)
  have: string[]; // 가지고 있는 재료
  missing: string[]; // 부족한 재료
};

// ------------------------------------------------------------------
// 기본 양념 (대부분 집에 있다고 보는 것들)
// ------------------------------------------------------------------
export const BASIC_SEASONINGS = ["소금", "설탕", "간장", "식용유", "참기름", "후춧가루", "물", "마늘", "깨", "고춧가루"];

// 같은 재료를 하나의 이름으로 통일 (파이썬 딕셔너리와 같음)
const SAME_NAME: { [key: string]: string } = {
  다진마늘: "마늘", 간마늘: "마늘", 깐마늘: "마늘",
  후추: "후춧가루", 올리브오일: "올리브유",
  계란: "달걀", 달걀노른자: "달걀", 달걀흰자: "달걀",
  진간장: "간장", 국간장: "간장", 양조간장: "간장", 저염간장: "간장",
  파: "대파", 다진파: "대파", 쪽파: "실파",
  청양고추: "고추", 홍고추: "고추", 청고추: "고추",
  카놀라유: "식용유", 포도씨유: "식용유", 물엿: "올리고당", 참깨: "깨", 통깨: "깨",
};

// 사용자가 입력한 재료 이름을 데이터와 같은 이름으로 바꿈
// 예) "다진 마늘" -> "마늘",  "계란" -> "달걀"
export function unifyName(name: string): string {
  const noSpace = name.split(" ").join(""); // 띄어쓰기 제거
  if (noSpace in SAME_NAME) {
    return SAME_NAME[noSpace];
  }
  return noSpace;
}

// ------------------------------------------------------------------
// 레시피 하나와 내 재료를 비교해서 일치율을 계산
// ------------------------------------------------------------------
// 양념은 덜 중요하니까 0.5점, 나머지 재료는 1점으로 계산해요.
// 일치율 = (내가 가진 재료 점수 합) / (레시피 전체 재료 점수 합) × 100
export function checkRecipe(recipe: Recipe, myIngredients: string[]): Result {
  const have: string[] = [];
  const missing: string[] = [];
  let totalPoint = 0;
  let myPoint = 0;

  for (const item of recipe.ingredients) {
    // 파이썬: for item in recipe["ingredients"]:
    let point = 1;
    if (BASIC_SEASONINGS.includes(item)) {
      // 파이썬: if item in BASIC_SEASONINGS:
      point = 0.5;
    }
    totalPoint = totalPoint + point;

    if (myIngredients.includes(item)) {
      myPoint = myPoint + point;
      have.push(item); // 파이썬: have.append(item)
    } else {
      missing.push(item);
    }
  }

  const score = Math.round((myPoint / totalPoint) * 100);
  return { recipe: recipe, score: score, have: have, missing: missing };
}

// ------------------------------------------------------------------
// 모든 레시피를 비교해서 일치율 높은 순으로 정렬
// ------------------------------------------------------------------
export function recommend(recipes: Recipe[], myIngredients: string[], category: string): Result[] {
  const results: Result[] = [];

  for (const recipe of recipes) {
    // "전체"가 아니면 고른 요리 종류만 남김
    if (category !== "전체" && recipe.category !== category) {
      continue;
    }
    results.push(checkRecipe(recipe, myIngredients));
  }

  // 정렬: 일치율이 높은 순서, 같으면 부족한 재료가 적은 순서
  // (b - a 이면 큰 값이 앞으로 옴)
  results.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.missing.length - b.missing.length;
  });

  return results;
}

// ------------------------------------------------------------------
// "하나만 더 산다면?"
// 부족한 재료가 딱 2개인 레시피에서, 그 재료를 사면 부족한 게 1개로 줄어요.
// 그런 레시피에 가장 많이 나오는 재료를 찾아요. (파이썬 딕셔너리로 개수 세기와 같음)
// ------------------------------------------------------------------
export function bestNextIngredients(results: Result[]): { name: string; count: number }[] {
  const counts: { [name: string]: number } = {};

  for (const r of results) {
    if (r.missing.length !== 2) {
      continue;
    }
    for (const item of r.missing) {
      if (item in counts) {
        counts[item] = counts[item] + 1;
      } else {
        counts[item] = 1;
      }
    }
  }

  // 딕셔너리 -> 리스트로 바꾸고, 개수가 많은 순으로 정렬해서 3개만
  const list: { name: string; count: number }[] = [];
  for (const name in counts) {
    list.push({ name: name, count: counts[name] });
  }
  list.sort((a, b) => b.count - a.count);
  return list.slice(0, 3);
}

// ------------------------------------------------------------------
// 자주 쓰이는 재료 (양념 제외) 상위 n개
// ------------------------------------------------------------------
export function popularIngredients(recipes: Recipe[], n: number): string[] {
  const counts: { [name: string]: number } = {};
  for (const recipe of recipes) {
    for (const item of recipe.ingredients) {
      if (BASIC_SEASONINGS.includes(item)) {
        continue;
      }
      counts[item] = (counts[item] || 0) + 1;
    }
  }
  const names = Object.keys(counts); // 파이썬: list(counts.keys())
  names.sort((a, b) => counts[b] - counts[a]);
  return names.slice(0, n);
}
