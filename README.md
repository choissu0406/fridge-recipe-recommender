# 냉장고 파먹기 (fridge-recipe-recommender)

Data Literacy Foundations final project : 보유 재료 기반 레시피 추천 웹사이트

가진 재료를 고르면 식약처 레시피 1,148개와 비교해서 재료가 많이 겹치는 요리를 일치율 순으로 보여줍니다.

## 어떻게 동작하나요?
1. `scripts/make_recipes.py` : 식약처 원본 데이터에서 재료 이름을 뽑고 정리해서 `lib/recipes.json` 을 만듭니다.
2. `lib/recommend.ts` : 내 재료와 레시피 재료를 비교해서 일치율을 계산합니다.
   - 일치율 = 내가 가진 재료 점수 / 레시피 전체 재료 점수 × 100
   - 기본 양념(소금, 설탕, 간장 등)은 0.5점, 나머지 재료는 1점
3. `app/page.tsx` : 재료를 입력하고 결과를 보여주는 화면입니다.

## 데이터
식품의약품안전처 조리식품의 레시피 DB (COOKRCP01)
- https://www.foodsafetykorea.go.kr/api/openApiInfo.do?svc_no=COOKRCP01
- 원본 1,156개 → 완전 중복 / 재료 정보가 거의 없는 레시피 제외 → 1,148개

원본 데이터는 올리지 않았습니다. 식품안전나라에서 인증키를 받은 후 아래 주소로 받아서 `data/` 폴더에 저장하면 됩니다.

```
https://openapi.foodsafetykorea.go.kr/api/{인증키}/COOKRCP01/json/1/1000      -> data/recipes_1_1000.json
https://openapi.foodsafetykorea.go.kr/api/{인증키}/COOKRCP01/json/1001/2000   -> data/recipes_1001_2000.json
```

사이트용 데이터 다시 만들기:
```
python scripts/make_recipes.py
```

## 사이트 실행
```
npm install
npm run dev
```
http://localhost:3000 에서 확인

## 데이터 탐색 (Task 1)
```
pip install pandas numpy matplotlib jupyter
jupyter notebook data_exploration.ipynb
```
