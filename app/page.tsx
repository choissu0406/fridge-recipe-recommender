"use client";
// 위 한 줄: 이 화면은 버튼 클릭 같은 사용자 동작에 반응한다는 표시 (Next.js 규칙)

import { useState } from "react";
import recipeData from "@/lib/recipes.json"; // 파이썬: recipes = json.load(f)
import {
  BASIC_SEASONINGS,
  bestNextIngredients,
  popularIngredients,
  recommend,
  unifyName,
  type Recipe,
  type Result,
} from "@/lib/recommend";

const recipes = recipeData as Recipe[];
const CATEGORIES = ["전체", "반찬", "일품", "밥", "국&찌개", "후식", "기타"];
const POPULAR = popularIngredients(recipes, 16); // 자주 쓰이는 재료 16개 (처음 한 번만 계산)

export default function Home() {
  // ---------------------------------------------------------------
  // useState: 화면에서 바뀌는 값을 저장하는 변수
  // [값, 값을 바꾸는 함수] = useState(처음 값)
  // 값을 바꾸는 함수를 부르면 화면이 자동으로 다시 그려져요.
  // ---------------------------------------------------------------
  const [myIngredients, setMyIngredients] = useState<string[]>([]); // 내가 고른 재료
  const [inputText, setInputText] = useState(""); // 입력칸에 쓴 글자
  const [hasBasic, setHasBasic] = useState(true); // 기본 양념이 있는지
  const [category, setCategory] = useState("전체"); // 고른 요리 종류
  const [showCount, setShowCount] = useState(12); // 몇 개까지 보여줄지
  const [selected, setSelected] = useState<Result | null>(null); // 자세히 볼 레시피

  // 재료 추가 / 삭제 ------------------------------------------------
  function addIngredient(name: string) {
    const unified = unifyName(name);
    if (unified === "" || myIngredients.includes(unified)) {
      return;
    }
    setMyIngredients([...myIngredients, unified]); // 파이썬: my_ingredients + [unified]
  }

  function removeIngredient(name: string) {
    setMyIngredients(myIngredients.filter((x) => x !== name)); // name만 빼고 남김
  }

  // 계산 ----------------------------------------------------------
  // 기본 양념이 있다고 체크했으면 양념도 내 재료에 포함
  let allMine = myIngredients;
  if (hasBasic) {
    allMine = [...myIngredients, ...BASIC_SEASONINGS];
  }

  const results = recommend(recipes, allMine, category);
  const tips = bestNextIngredients(results);

  // 요약 숫자
  let readyCount = 0; // 부족 재료 0개
  let almostCount = 0; // 부족 재료 1개 이하
  for (const r of results) {
    if (r.missing.length === 0) readyCount++;
    if (r.missing.length <= 1) almostCount++;
  }

  // 화면 ----------------------------------------------------------
  // 아래는 HTML과 거의 같아요. className에 Tailwind CSS 스타일을 씁니다.
  // { } 안에는 자바스크립트 값을 넣을 수 있어요.
  return (
    <main className="mx-auto max-w-5xl p-5">
      <h1 className="text-3xl font-bold">냉장고 파먹기</h1>
      <p className="mt-1 text-gray-600">
        가진 재료를 고르면 식약처 레시피 {recipes.length}개 중에서 재료가 많이 겹치는 요리를 찾아줘요.
      </p>

      {/* 1. 재료 입력 */}
      <section className="mt-6 rounded-xl border border-gray-300 bg-white p-5">
        <h2 className="text-lg font-bold">내 재료</h2>

        <div className="mt-3 flex gap-2">
          <input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                addIngredient(inputText);
                setInputText("");
              }
            }}
            placeholder="재료 이름 입력 (예: 두부, 계란)"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2"
          />
          <button
            onClick={() => {
              addIngredient(inputText);
              setInputText("");
            }}
            className="rounded-lg bg-orange-500 px-4 py-2 font-bold text-white"
          >
            추가
          </button>
        </div>

        {/* 고른 재료 (누르면 삭제) */}
        <div className="mt-3 flex flex-wrap gap-2">
          {myIngredients.map((name) => (
            <button key={name} onClick={() => removeIngredient(name)} className="rounded-full bg-green-700 px-3 py-1 text-sm text-white">
              {name} ✕
            </button>
          ))}
          {myIngredients.length > 0 && (
            <button onClick={() => setMyIngredients([])} className="text-sm text-gray-500 underline">
              모두 지우기
            </button>
          )}
        </div>

        {/* 자주 쓰이는 재료 버튼 */}
        <p className="mt-4 text-sm text-gray-500">자주 쓰이는 재료</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {POPULAR.map((name) => (
            <button key={name} onClick={() => addIngredient(name)} className="rounded-full border border-gray-300 px-3 py-1 text-sm hover:bg-orange-50">
              + {name}
            </button>
          ))}
        </div>

        {/* 기본 양념 체크 */}
        <label className="mt-4 flex items-center gap-2">
          <input type="checkbox" checked={hasBasic} onChange={(e) => setHasBasic(e.target.checked)} />
          <span>기본 양념은 집에 있어요 ({BASIC_SEASONINGS.join(", ")})</span>
        </label>
      </section>

      {/* 2. 하나만 더 산다면? */}
      {myIngredients.length > 0 && tips.length > 0 && (
        <section className="mt-4 rounded-xl bg-orange-50 p-5">
          <h2 className="font-bold">하나만 더 산다면?</h2>
          <p className="text-sm text-gray-600">이 재료를 사면 ‘부족한 재료 1개 이하’ 레시피가 늘어나요.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {tips.map((tip) => (
              <button key={tip.name} onClick={() => addIngredient(tip.name)} className="rounded-full bg-white px-3 py-1 text-sm shadow">
                {tip.name} (+{tip.count}개)
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. 요리 종류 고르기 */}
      <div className="mt-6 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={c === category ? "rounded-full bg-black px-4 py-1.5 text-white" : "rounded-full border border-gray-300 bg-white px-4 py-1.5"}
          >
            {c}
          </button>
        ))}
      </div>

      {/* 4. 추천 결과 */}
      {myIngredients.length === 0 ? (
        <p className="mt-6 rounded-xl border border-gray-300 border-dashed p-8 text-center text-gray-500">위에서 가진 재료를 골라보세요.</p>
      ) : (
        <section className="mt-4">
          <p className="text-gray-700">
            바로 만들 수 있는 레시피 <b>{readyCount}개</b> · 재료 1개만 더 있으면 되는 레시피 <b>{almostCount}개</b>
          </p>

          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.slice(0, showCount).map((r) => (
              <button key={r.recipe.id} onClick={() => setSelected(r)} className="overflow-hidden rounded-xl border border-gray-300 bg-white text-left shadow-sm hover:shadow-md">
                {/* 사진이 있을 때만 보여줌 */}
                {r.recipe.image !== "" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.recipe.image} alt={r.recipe.name} className="h-40 w-full bg-gray-100 object-cover" />
                )}
                <div className="p-4">
                  <p className="text-xs text-gray-500">
                    {r.recipe.category} · {r.recipe.method}
                  </p>
                  <h3 className="text-lg font-bold">{r.recipe.name}</h3>
                  <p className="font-bold text-orange-600">일치율 {r.score}%</p>
                  <p className="mt-1 text-sm text-gray-600">
                    {r.missing.length === 0 ? "재료가 모두 있어요!" : "부족: " + r.missing.slice(0, 5).join(", ")}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {showCount < results.length && (
            <button onClick={() => setShowCount(showCount + 12)} className="mx-auto mt-5 block rounded-full border border-gray-300 bg-white px-6 py-2">
              더 보기
            </button>
          )}
        </section>
      )}

      {/* 5. 레시피 자세히 보기 (선택했을 때만 보임) */}
      {selected !== null && (
        <div onClick={() => setSelected(null)} className="fixed inset-0 flex items-center justify-center bg-black/50 p-4">
          <div onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6">
            <div className="flex justify-between">
              <h2 className="text-2xl font-bold">{selected.recipe.name}</h2>
              <button onClick={() => setSelected(null)} className="text-2xl text-gray-400">
                ✕
              </button>
            </div>

            <h3 className="mt-4 font-bold">재료 비교 (일치율 {selected.score}%)</h3>
            <p className="text-green-700">있는 재료: {selected.have.join(", ") || "없음"}</p>
            <p className="text-orange-700">필요한 재료: {selected.missing.join(", ") || "없음"}</p>

            <h3 className="mt-4 font-bold">영양 정보 (1인분)</h3>
            {selected.recipe.nutritionOk ? (
              <p>
                열량 {selected.recipe.kcal}kcal · 탄수화물 {selected.recipe.carb}g · 단백질 {selected.recipe.protein}g · 지방{" "}
                {selected.recipe.fat}g · 나트륨 {selected.recipe.sodium}mg
              </p>
            ) : (
              <p className="text-gray-500">원본 데이터의 영양성분 값이 서로 맞지 않아 표시하지 않아요.</p>
            )}

            <h3 className="mt-4 font-bold">재료 (원문)</h3>
            <p className="whitespace-pre-line text-sm text-gray-700">{selected.recipe.partsText}</p>

            <h3 className="mt-4 font-bold">만드는 법</h3>
            <ol className="list-decimal space-y-2 pl-6">
              {selected.recipe.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
      )}

      <p className="mt-10 text-sm text-gray-400">데이터: 식품의약품안전처 조리식품의 레시피 DB (식품안전나라 Open API)</p>
    </main>
  );
}
