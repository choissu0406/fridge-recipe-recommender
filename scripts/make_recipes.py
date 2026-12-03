# 식약처 레시피 원본(data 폴더)을 읽어서
# 웹사이트에서 쓸 recipes.json 파일을 만드는 프로그램
#
# 실행 방법: python scripts/make_recipes.py

import json

# ----------------------------------------------------------
# 1. 원본 파일 2개 읽기 (json 모듈, Week 4)
# ----------------------------------------------------------
rows = []
for file_name in ["data/recipes_1_1000.json", "data/recipes_1001_2000.json"]:
    f = open(file_name, "r", encoding="utf-8")
    data = json.load(f)
    f.close()
    rows = rows + data["COOKRCP01"]["row"]

print("원본 레시피 수:", len(rows))


# ----------------------------------------------------------
# 2. 재료 텍스트에서 재료 이름만 뽑는 함수들
#    예) "연두부 75g(3/4모), 달걀 30g(1/2개)"  ->  ["연두부", "달걀"]
# ----------------------------------------------------------

# 재료 앞에 붙는 소제목 (이런 단어는 재료가 아님)
LABELS = ["재료", "주재료", "부재료", "양념", "양념장", "소스", "고명", "육수", "드레싱", "반죽",
          "소", "기타", "양념재료", "장식", "토핑", "곁들임", "절임물", "조림장", "필링", "시럽"]

# 수량 뒤에 붙는 단위
UNITS = ["g", "kg", "ml", "mL", "L", "l", "cc", "개", "큰술", "작은술", "컵", "장", "쪽", "줌", "모",
         "마리", "대", "봉지", "톨", "알", "뿌리", "줄기", "송이", "cm", "Ts", "ts", "T", "t", "인분"]

# 같은 재료인데 이름이 다른 것들을 하나로 통일 (key -> value)
SAME_NAME = {"다진마늘": "마늘", "간마늘": "마늘", "깐마늘": "마늘", "편마늘": "마늘", "통마늘": "마늘", "마늘다진것": "마늘",
             "후추": "후춧가루", "흰후추": "후춧가루", "올리브오일": "올리브유",
             "계란": "달걀", "달걀노른자": "달걀", "달걀흰자": "달걀",
             "저염간장": "간장", "진간장": "간장", "국간장": "간장", "양조간장": "간장", "저염된장": "된장",
             "다진파": "대파", "파": "대파", "쪽파": "실파", "홍고추": "고추", "청고추": "고추", "청양고추": "고추",
             "포도씨유": "식용유", "카놀라유": "식용유", "물엿": "올리고당", "참깨": "깨", "통깨": "깨",
             "소금적당량": "소금", "천일염": "소금", "꽃소금": "소금"}


def split_by_comma(text):
    # 쉼표나 줄바꿈으로 자른다. 단, 괄호 안의 쉼표는 자르지 않는다.
    # 예) "다시마(5x5cm, 1장), 물" -> ["다시마(5x5cm, 1장)", " 물"]
    pieces = []
    current = ""
    depth = 0                     # 지금 괄호 안에 몇 겹 들어와 있는지
    for ch in text:
        if ch == "(" or ch == "[":
            depth = depth + 1
        if ch == ")" or ch == "]":
            if depth > 0:
                depth = depth - 1
        if (ch == "," or ch == "\n") and depth == 0:
            pieces.append(current)
            current = ""
        else:
            current = current + ch
    pieces.append(current)
    return pieces


def remove_brackets(text):
    # 괄호 ( ) [ ] 와 그 안의 내용을 지운다.  "두부 40g(1/8모)" -> "두부 40g"
    result = ""
    depth = 0
    for ch in text:
        if ch == "(" or ch == "[":
            depth = depth + 1
        elif ch == ")" or ch == "]":
            if depth > 0:
                depth = depth - 1
        elif depth == 0:
            result = result + ch
    return result


def is_amount(word):
    # "75g", "1/2개", "0.5" 처럼 숫자로 시작하는 단어면 True (수량)
    return word[0] in "0123456789½⅓⅔¼¾⅛"


def cut_at_number(word):
    # 단어 중간에 숫자가 나오면 그 앞까지만 남긴다.  "양파40g" -> "양파"
    result = ""
    for ch in word:
        if ch in "0123456789½⅓⅔¼¾⅛":
            break
        result = result + ch
    return result


def clean_piece(piece, recipe_name):
    # 조각 하나에서 재료 이름만 남긴다. 재료가 아니면 None
    text = remove_brackets(piece).strip()
    text = text.lstrip("●•·-* ")

    # "주재료 : 딸기 100g" 처럼 콜론 앞에 소제목이 있으면 뒤쪽만 사용
    if ":" in text:
        before, after = text.split(":", 1)
        if len(before.strip()) <= 6:
            text = after

    # "+" 뒤는 설명이라서 버림   "소금+후추" -> "소금"
    text = text.split("+")[0]

    # 띄어쓰기로 단어를 나눠서, 수량/단위/소제목 단어는 빼고 나머지만 남김
    # "약간", "적당량" 같은 말은 지움
    for word in ["적당량", "약간", "조금", "적량", "소량"]:
        text = text.replace(word, " ")

    words = []
    for word in text.split():
        if is_amount(word):                   # "75g" 같은 수량 단어
            continue
        if word in UNITS:                     # "큰술" 같은 단위 단어
            continue
        word = cut_at_number(word)            # "양파40g" -> "양파"
        if word != "":
            words.append(word)

    # 첫 단어가 소제목이면 뺌   "양념 간장" -> "간장"
    if len(words) >= 2 and words[0] in LABELS:
        words = words[1:]
    text = " ".join(words)

    # 한글/영어/띄어쓰기만 남김 (숫자, 기호 제거)
    only_letters = ""
    for ch in text:
        if ch.isalpha() or ch == " ":
            only_letters = only_letters + ch
    text = " ".join(only_letters.split())

    if text == "" or text in LABELS or len(text) > 15:
        return None
    if text.replace(" ", "") == recipe_name.replace(" ", ""):   # 첫 줄의 메뉴 이름
        return None
    return text


def get_ingredients(parts_text, recipe_name):
    # 재료 텍스트 전체 -> 통일된 재료 이름 리스트 (중복 없이)
    result = []
    if parts_text is None or parts_text == "":
        return result
    for piece in split_by_comma(parts_text):
        name = clean_piece(piece, recipe_name)
        if name is None:
            continue
        name = name.replace(" ", "")              # "다진 마늘" -> "다진마늘"
        if name in SAME_NAME:                     # "다진마늘" -> "마늘"
            name = SAME_NAME[name]
        if name not in result:
            result.append(name)
    return result


def to_number(value):
    # 문자열 숫자를 float로 바꾼다. 비어 있으면 None
    if value is None or value == "":
        return None
    return float(value)


def https(url):
    # 이미지 주소를 https로 바꿈 (배포 사이트가 https라서)
    if url is None or url == "":
        return ""
    return url.strip().replace("http://", "https://")


# ----------------------------------------------------------
# 3. 레시피를 하나씩 정리해서 리스트에 담기
# ----------------------------------------------------------
recipes = []
seen = []           # 이미 넣은 (메뉴명 + 재료텍스트) -> 완전 중복 확인용
skipped = 0

for row in rows:
    name = row["RCP_NM"]
    parts = row["RCP_PARTS_DTLS"]

    # 메뉴명과 재료가 완전히 같은 레시피는 한 번만 넣기
    key = name + "|" + parts
    if key in seen:
        skipped = skipped + 1
        continue
    seen.append(key)

    ingredients = get_ingredients(parts, name)
    if len(ingredients) < 2:          # 재료를 거의 못 뽑은 레시피는 제외
        skipped = skipped + 1
        continue

    kcal = to_number(row["INFO_ENG"])
    carb = to_number(row["INFO_CAR"])
    protein = to_number(row["INFO_PRO"])
    fat = to_number(row["INFO_FAT"])
    sodium = to_number(row["INFO_NA"])

    # 영양성분 확인: 열량 ≈ 4*탄수화물 + 4*단백질 + 9*지방 이어야 정상
    nutrition_ok = False
    if kcal is not None and kcal > 0:
        ratio = (4 * carb + 4 * protein + 9 * fat) / kcal
        if 0.5 <= ratio <= 1.5:
            nutrition_ok = True

    # 조리 순서 (MANUAL01 ~ MANUAL20)
    steps = []
    for i in range(1, 21):
        step = row.get("MANUAL" + str(i).zfill(2), "")
        if step is None or step.strip() == "":
            continue
        step = step.strip()
        if step[-1] in "abcdefghij":          # 끝에 붙은 a, b, c 표시 제거
            step = step[:-1]
        if ". " in step[:4]:                  # 앞의 "1. " 번호 제거 (화면에서 다시 붙임)
            step = step.split(". ", 1)[1]
        steps.append(step.strip())

    recipes.append({
        "id": row["RCP_SEQ"],
        "name": name,
        "category": row["RCP_PAT2"],
        "method": row["RCP_WAY2"],
        "ingredients": ingredients,
        "partsText": parts,
        "kcal": kcal,
        "carb": carb,
        "protein": protein,
        "fat": fat,
        "sodium": sodium,
        "nutritionOk": nutrition_ok,
        "image": https(row["ATT_FILE_NO_MAIN"]),
        "steps": steps,
    })

print("사이트에 쓰는 레시피 수:", len(recipes), "/ 제외:", skipped)

# ----------------------------------------------------------
# 4. 결과를 json 파일로 저장
# ----------------------------------------------------------
f = open("lib/recipes.json", "w", encoding="utf-8")
json.dump(recipes, f, ensure_ascii=False)
f.close()
print("저장 완료: lib/recipes.json")
