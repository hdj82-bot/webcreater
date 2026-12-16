# classauto.live 패럴랙스 — GPT Image Sunburst 프롬프트

## 공통 설정

- **크기 (비율은 프롬프트가 아니라 생성 설정에서 고른다)**
  - 데스크톱: **16:9**. 직접 입력할 수 있으면 `3840x2160`.
  - 모바일: **9:16**. 직접 입력할 수 있으면 `2160x3840`.
- **배경:** `opaque` (불투명)
- **품질:** `high`
- **저장 형식:** PNG

## 역할 분담

- **Sunburst:** 장면별 **배경(z-scene)** 만 만든다. 그래서 프롬프트에서 중간 사물·렌즈 앞 테두리 자리를 **비워 둔다**.
- **Gemini API:** 그 위에 얹을 **투명 레이어(z-mid, z-near)** 를 만든다. Sunburst 배경을 `--ref`로 넘겨 빛·색을 맞춘다.
- **화면 속 글자는 사진에 넣지 않는다.** Sunburst는 글자를 잘 그리지만, 자막·대시보드·질문 카드는 HTML로 얹어야 반응형·수정·검색이 된다. 모니터와 스크린은 "blank softly glowing screen"으로 둔다.

## 일관성 유지 (참고 이미지 첨부)

- **0번(표지)을 먼저 확정한다.** 이후 장면은 0번 이미지를 **참고 이미지로 첨부**한 뒤, 프롬프트 첫 문장 앞에 아래 문장을 붙인다.

  ```
  Match the photographic style, color grading, and light quality of the attached reference image.
  ```

- **3번 강의실:** 0번과 같은 강의실이어야 하므로 아래 문장을 쓴다.

  ```
  Use the attached reference image as the exact same lecture hall.
  ```

- **5번 교수자:** 3번 이미지도 함께 첨부하고 아래 문장을 쓴다.

  ```
  The professor is the same person as in the second reference image.
  ```

## 공통 스타일 문단 (모든 프롬프트 끝에 들어 있음)

```
Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; all screens are blank and softly glowing.
```

---

## 0. 표지 — 강연대에서 강의하는 교수자 (넓은 화면)

**준비:**
- **16:9:** 2차 결과(`work/s0_scene_try2.png`)의 강의실·교수자·구도는 확정이다. 이 이미지를 첨부하고 **16:9 학생 구성 수정** 프롬프트로 학생만 바꾼다. 처음부터 다시 만들 때는 첨부 없이 **16:9** 프롬프트를 쓴다. 1차 결과(`work/s0_scene_try1.png`)는 첨부하지 않는다. 첨부하면 전자칠판 속 슬라이드 글자가 따라 나올 수 있다.
- **9:16:** 확정한 16:9 이미지(`work/s0_scene_raw.png`)를 첨부한다.

**2차 결과에서 고칠 점:**
- 학생이 거의 모두 동아시아인이다. 4번 장면은 같은 강의실, 같은 수업의 "다양한 유학생"이므로 0번도 유학생이 섞여 보여야 한다. → 한국 학생이 다수이고 유학생이 약 3분의 1이 되도록 적었다.
- 긴 생머리에 베이지 니트를 입은 학생이 여러 명 반복된다. → 학생마다 머리 모양과 옷을 다르게 적었다.

**1차 결과에서 고친 점:**
- 전자칠판에 슬라이드와 글자가 들어갔다. → 화면이 "켜져 있지만 아무것도 없는 흰 면"이라고 구체적으로 적었다.
- 왼쪽 뒷줄 창가에 깨진 흰 물체가 생겼다. → 먼 뒷줄은 학생을 적게 앉히고, 사람·노트북·의자가 온전한 모양이어야 한다고 적었다.
- 아래쪽에 앞줄 학생과 의자가 이미 있어서 앞줄 레이어(z-near)와 겹친다. → 아래 20%에는 빈 책상만 두도록 했다.

**나중에 얹을 것:**
- Gemini 레이어: 맨 앞줄 좌석 등받이와 학생들의 뒷모습
- HTML: 큰 CLASSAUTO 제목

### 16:9
```
Full-frame edge-to-edge 16:9 photograph of a bright, modern American-style university lecture auditorium with about 300 seats, taken from the upper back rows looking down toward the stage during a lecture.

The room has curved, stepped tiers of light ash-wood desk counters with navy upholstered seats, light-wood vertical acoustic slat walls, long linear LED light strips set into a white ceiling, and a floor-to-ceiling glass window wall on the left with soft daylight and trees outside.

On the stage, a Korean professor in his mid-40s wearing a navy blazer stands at a light-wood lectern with a slim gooseneck microphone, speaking into it and gesturing naturally toward a huge wall-mounted interactive display on the right side of the stage. The display is switched on but completely empty: one plain, evenly glowing white surface with no slide, chart, diagram, or writing of any kind.

University students seen from behind and slightly to the side fill the middle tiers, seated with open laptops whose screens are blank and softly glowing, attentive, in natural varied postures. This is an international class at a Korean university: most students are Korean, but about one third are international students from many backgrounds, with a natural range of skin tones and hair colors and textures visible even from behind, mixed naturally through the room. Every student has a distinct hairstyle and outfit. The far back-left rows near the windows are only lightly occupied, and every student, laptop, and seat is clearly and completely formed.

Composition: keep the ceiling in the upper 35% of the frame calm, bright, and open, because a giant title will be placed there. Keep the bottom 20% of the frame simple and free of people: show only the empty light-wood desk counter of the nearest tier, with no students, laptops, or seat backs, because a foreground row of seat backs and students will be added there later.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the interactive display and all laptop screens are blank and softly glowing.
```

### 16:9 학생 구성 수정 (2차 결과 편집)
```
Edit the attached image. Keep everything except the students exactly as it is: the same camera angle and framing, the lecture hall, ceiling, windows, the professor and lectern, the blank white display, the empty desk counter along the bottom edge, the lighting, and the colors.

Change only the students. This is an international class at a Korean university: most students are still Korean, but about one third are international students from many backgrounds, so a natural range of skin tones and hair colors and textures is visible even from behind. Include a few students with blond, red, or light-brown hair, several students with deep brown skin and curly or braided hair, and one student wearing a hijab, mixed naturally through the room rather than grouped together.

Give every student a distinct look so that no two neighboring students look alike: varied hair lengths and styles such as short cuts, ponytails, buns, curls, and straight hair, and varied tops in navy, gray, white, olive, denim, and muted colors.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the interactive display and all laptop screens stay blank and softly glowing.
```

### 9:16
```
Use the attached image as the exact same lecture auditorium during the same lecture, with the same professor, now photographed as a vertical 9:16 frame from the top of the center aisle stairs, looking down toward the stage.

The professor stands at the lectern on the stage in the middle of the frame, speaking into the slim gooseneck microphone and gesturing toward the huge interactive display beside him. The display is switched on but completely empty: one plain, evenly glowing white surface with no slide, chart, diagram, or writing of any kind. Students seen from behind, the same mix of Korean and international students as in the attached image, fill the curved light-wood desk tiers on both sides of the aisle with open laptops.

Composition: keep the white ceiling with its linear LED strips in the upper 35% of the frame calm, bright, and open, because a large title will be placed there. Keep the bottom 15% simple and free of people, showing only empty aisle stairs and the ends of the nearest desk counters, because a foreground element will be added there later.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the interactive display and all laptop screens are blank and softly glowing.
```

---

## 1. PRE — 밤의 연구실: 강의 만들기

**준비:**
- **16:9:** 0번 확정 이미지(`work/s0_scene_raw.png`)를 첨부한다. 밤 장면이라 빛까지 맞추면 어색하므로, 사진 질감과 색감만 따르고 강의실·낮 햇빛은 따라 하지 않게 했다.
- **9:16:** 1번 16:9 결과(`work/s1_scene_raw.png`)를 첨부한다.

**0번에서 배운 점을 반영한 것:**
- 노트북 화면을 "켜져 있지만 아무것도 없는 면"으로 구체적으로 적었다.
- 책등에 가짜 글자가 생기지 않도록 제목 없는 책등으로 적었다.
- 나중에 노트북 화면에 HTML로 슬라이드를 얹을 수 있도록, 화면이 카메라 쪽을 향하게 했다.
- 나중에 얹을 물건(슬라이드 묶음·머그컵·책장)이 배경에 미리 생기지 않도록 그 자리를 비우게 했다.

**나중에 얹을 것:**
- Gemini 레이어: 인쇄한 슬라이드 묶음과 머그컵, 책장 옆면
- HTML: 노트북 화면 속 슬라이드, PPT → AI 스크립트 → 음성 → 아바타 영상 흐름

### 16:9
```
Use the attached reference image only for its photographic style, film grain, and color palette. Do not copy its room, people, or daylight.

Full-frame edge-to-edge 16:9 photograph of a cozy university professor's office at night. An open laptop sits on a light ash-wood desk on the right side of the frame, lit by a warm desk lamp, angled toward the camera so its screen is clearly visible. The laptop is switched on but its screen is completely empty: one plain, evenly glowing pale surface with no slide, window, icon, or writing of any kind. Bookshelves with plain book spines fade into soft shadow behind the desk, and a dark window shows the faint lights of the campus at night.

Composition: keep the left half of the frame a calm, dark, uncluttered wall, because text will be placed there. Keep the bottom-right corner and the right edge simple and empty, with no papers, mugs, or shelves there, because a stack of printed slides, a mug, and a bookshelf edge will be added there later. No people.

Style: Contemporary 35mm documentary photograph with soft warm lamplight, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; book spines have no titles, and the laptop screen is blank and softly glowing.
```

### 9:16
```
Use the attached image as the exact same professor's office at the same moment, now in a vertical 9:16 frame.

The open laptop on the light ash-wood desk, lit by the warm desk lamp, sits in the lower half of the frame, angled toward the camera so its screen is clearly visible. The laptop is switched on but its screen is completely empty: one plain, evenly glowing pale surface with no slide, window, icon, or writing of any kind. Bookshelves with plain book spines stand in soft shadow.

Composition: keep the upper 40% of the frame a calm, dark, uncluttered wall, because text will be placed there. Keep the bottom 15% simple and empty, because a stack of printed slides and a mug will be added there later. No people.

Style: Contemporary 35mm documentary photograph with soft warm lamplight, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; book spines have no titles, and the laptop screen is blank and softly glowing.
```

---

## 2. PRE — 기숙사 창가: 예습

**준비:**
- **16:9:** 0번 확정 이미지(`work/s0_scene_raw.png`)를 첨부한다. 저녁 장면이라 사진 질감과 색감만 따르게 했다.
- **9:16:** 2번 16:9 결과(`work/s2_scene_raw.png`)를 첨부한다.

**0·1번에서 배운 점을 반영한 것:**
- 태블릿 화면을 "켜져 있지만 아무것도 없는 면"으로 구체적으로 적었다.
- 나중에 태블릿 화면에 강의 영상을 HTML로 얹을 수 있도록, 학생 어깨 너머로 화면이 보이게 했다.
- 기숙사 벽에 글자가 든 포스터가 생기기 쉬워서, 글자 자리 벽에는 포스터·선반·장식을 두지 않게 했다.
- 노트와 이어폰 레이어를 얹을 자리가 있도록, 책상이 화면 아래쪽을 가로지르고 왼쪽 아래는 비어 있게 했다.

**나중에 얹을 것:**
- Gemini 레이어: 노트와 이어폰, 창틀과 커튼
- HTML: 태블릿 화면 속 강의 영상, 진도율, 집중도 확인, 형성평가 퀴즈, AI 답변

### 16:9
```
Use the attached reference image only for its photographic style, film grain, and color palette. Do not copy its room, people, or daylight.

Full-frame edge-to-edge 16:9 photograph of a cozy university dormitory room in the evening. A Korean university student sits at a light ash-wood desk by a window in the right third of the frame, seen in a three-quarter view from behind and slightly to the side, with a relaxed, focused profile. A tablet stands on a small stand on the desk, its screen facing the student and clearly visible to the camera over the student's shoulder. The tablet is switched on, but its screen is completely empty: one plain, evenly glowing pale surface with no video, window, icon, or writing of any kind. Warm string lights glow softly in the room, and the sky outside the window is deep blue dusk.

Composition: keep the left half of the frame a calm, softly lit plain wall with no posters, shelves, or decorations, because text will be placed there. The desk surface runs along the bottom of the frame; keep its lower-left part empty, because a notebook and earphones will be added there later. Keep the very right edge simple, with no curtain or window frame there, because a window frame and curtain will be added there later.

Style: Contemporary 35mm documentary photograph with soft warm evening light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the tablet screen is blank and softly glowing.
```

### 9:16
```
Use the attached image as the exact same dormitory room, with the same student at the same moment, now in a vertical 9:16 frame.

The student sits at the light ash-wood desk by the window in the lower half of the frame, seen in a three-quarter view from behind and slightly to the side, with the tablet on its small stand clearly visible over the student's shoulder. The tablet is switched on, but its screen is completely empty: one plain, evenly glowing pale surface with no video, window, icon, or writing of any kind. Warm string lights glow softly, and the sky outside is deep blue dusk.

Composition: keep the upper 40% of the frame a calm, softly lit plain wall with no posters, shelves, or decorations, because text will be placed there. Keep the bottom 15% an empty desk surface, because a notebook and earphones will be added there later.

Style: Contemporary 35mm documentary photograph with soft warm evening light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the tablet screen is blank and softly glowing.
```

---

## 3. IN — 학생 자리에서 본 강의: 실시간 번역

**0번과의 관계:** 0번은 강의실 전체를 넓게 보여주고, 3번은 학생 자리에서 교수자와 전자칠판에 더 가까이 다가간 장면이다.

**준비:**
- **16:9:** 0번 확정 이미지(`work/s0_scene_raw.png`)를 첨부한다. 같은 강의실, 같은 수업, 같은 교수자로 맞춘다.
- **9:16:** 0번 확정 이미지(`work/s0_scene_raw.png`)를 첨부한다. 3번 16:9를 첨부하면 교수자(왼쪽 끝)·칠판(오른쪽) 배치를 그대로 따라 해서, 휴대폰에서 교수자 얼굴이 잘렸다(1·2차, `work/s3_scene_mobile_try1.png`, `try2.png`). 0번을 첨부한 3차도 배치는 비슷했지만, 천장이 줄고 칠판이 위로 올라가 구도가 가장 나아서 확정했다. 휴대폰 화면 맞춤은 CSS `object-position`으로 한다(PROGRESS.md 참고).

**0~2번에서 배운 점을 반영한 것:**
- 전자칠판을 "켜져 있지만 아무것도 없는 흰 면"으로 구체적으로 적었다.
- 전자칠판에 슬라이드와 자막을 HTML로 얹어야 하므로, 칠판이 카메라를 거의 정면으로 향하고 머리나 교수자에 가리지 않게 했다. 정면에 가까울수록 HTML을 원근 변형 없이 얹기 쉽다.
- 교수자는 나이·옷차림을 다시 적지 않고 "참고 이미지와 같은 교수자"로 적었다. 따로 적으면 다른 사람이 나올 수 있다.
- 앞줄 레이어(학생 어깨)와 겹치지 않도록, 아래 20%에는 카메라 앞 빈 책상만 두게 했다.
- 장면 제목을 넣을 자리로 왼쪽 위(천장과 목재 벽)를 비워 두게 했다.

**나중에 얹을 것:**
- Gemini 레이어: 앞줄 학생들의 어깨와 노트북 (뒤에서 본 모습)
- HTML: 전자칠판 화면 속 강의 슬라이드, 실시간 번역 자막 (中文 / 日本語 / English), 장면 제목

### 16:9
```
Use the attached reference image as the exact same modern lecture auditorium during the same class, with the same professor and the same mix of Korean and international students. Photograph it closer to the stage, from a student's seat in the lower-middle tiers, so the professor and the display appear much larger than in the reference.

The professor stands at the lectern on the stage, speaking into the slim gooseneck microphone and gesturing toward the huge wall-mounted interactive display beside him. The display faces the camera almost straight on and fills a large part of the upper-middle frame. It is switched on but completely empty: one plain, evenly glowing white surface with no slide, chart, diagram, or writing of any kind. A few rows of students are seen from behind in the middle of the frame, with open laptops whose screens are blank and softly glowing.

Composition: keep the whole display clearly visible and unobstructed by heads or by the professor, because lecture slides and live subtitles will be overlaid on it. Keep the upper-left corner of the frame, the ceiling and light-wood slat wall, calm and uncluttered for a short heading. Keep the bottom 20% of the frame simple and free of people, showing only the empty light-wood desk counter in front of the camera, because a row of student shoulders will be added there later.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the interactive display and all laptop screens are blank and softly glowing.
```

### 9:16
```
Use the attached reference image as the exact same modern lecture auditorium during the same class, with the same professor and the same mix of Korean and international students. Photograph it as a vertical 9:16 frame from a student's seat in the lower-middle tiers, close to the stage.

Center the composition on the huge wall-mounted interactive display, which faces the camera straight on, spans about 60% of the frame width, and is centered horizontally, slightly above the middle of the frame. The professor stands at the lectern directly beside the left edge of the display, close to it but not in front of it, speaking into the slim gooseneck microphone and gesturing toward it. Leave a margin of light-wood slat wall at least 12% of the frame width on both the left and right sides, so the professor stands well inside the frame. The display is switched on but completely empty: one plain, evenly glowing white surface with no slide, chart, diagram, or writing of any kind. Students seen from behind sit with open laptops in the lower part of the frame.

Composition: keep the whole display clearly visible and unobstructed, because lecture slides and live subtitles will be overlaid on it. The ceiling takes up only the upper 20% of the frame; keep it calm and uncluttered for a short heading. Keep the bottom 15% simple and free of people, showing only the empty light-wood desk counter in front of the camera, because a row of student shoulders will be added there later.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the interactive display and all laptop screens are blank and softly glowing.
```

---

## 4. IN — 유학생의 손: 다국어 질문

**준비:**
- **16:9:** 0번 확정 이미지(`work/s0_scene_raw.png`)를 첨부한다. 같은 강의실, 같은 수업, 같은 학생으로 맞춘다.
- **9:16:** 4번 16:9 결과(`work/s4_scene_raw.png`)를 첨부한다. 주인공을 아래로 내리고 위쪽을 비우는 변환은 1·2번에서 16:9를 첨부해도 잘 됐다. 3번이 실패한 건 좌우 배치를 바꿔야 해서였다.

**장면 간 차별화:** 0번(넓게, 강의실 전체) → 3번(중간, 교수자와 칠판) → 4번(가까이, 학생의 손과 휴대폰). 1차 결과(`work/s4_scene_try1.png`)는 "같은 강의실·같은 학생"이라고만 쓴 탓에 0번의 구도를 그대로 따라 해서 3번과 거의 같았다. 그래서 참고 이미지에서는 재질·빛·학생 외모만 가져오고, 카메라 각도와 무대·칠판·교수자는 따라 하지 않게 했다.

**0~3번에서 배운 점을 반영한 것:**
- 처음 프롬프트에 빠져 있던 같은 강의실 참고 문장을 넣었다.
- 질문하는 학생을 0번의 "땋은 머리에 금색 링 귀걸이를 한 학생"으로 정해, 0·3번과 같은 수업으로 이어지게 했다. 다른 학생으로 바꿔도 된다.
- 휴대폰 화면을 "켜져 있지만 아무것도 없는 면"으로 구체적으로 적었다.
- 질문 카드를 띄울 오른쪽(모바일은 위쪽)에는 사람도 물건도 두지 않게 했다.

**나중에 얹을 것:**
- Gemini 레이어: 클로즈업 장면이라 "휴대폰을 든 손" 레이어는 장면과 겹친다. 흐릿한 노트북 모서리나 앞사람 어깨처럼 단순한 앞쪽 물체로 바꾸는 방안을 레이어 단계에서 정한다.
- HTML: 中文·日本語·English 질문 카드와 한국어 번역

### 16:9
```
Use the attached reference image only for the look of the lecture hall (light-wood desk counters, navy seats, light-wood slat walls, soft daylight) and for the appearance of the student with long braids and gold hoop earrings. Do not reproduce its camera angle or composition, and do not show the stage, the display, or the professor.

A tight, intimate close-up photograph taken at desk level from the side, during class. In the left half of the frame, the student with long braids and gold hoop earrings sits at a light-wood desk counter, seen in profile and slightly from behind, typing a question on a smartphone held low over an open notebook, with a calm, focused expression. The phone and the student's hands are clearly visible and in sharp focus. The phone is switched on, but its screen is completely empty: one plain, evenly glowing pale surface with no app, keyboard, icon, or writing of any kind. Very shallow depth of field: the background is a soft, out-of-focus blur of light-wood slat wall and daylight, with only a faint hint of other students far behind.

Composition: keep the right half of the frame a soft, out-of-focus open area of light-wood slat wall and daylight, with no people or objects, because floating question cards will be placed there. Keep the bottom-right corner a simple, empty desk surface, because a foreground element will be added there later.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the phone and all laptop screens are blank and softly glowing.
```

### 9:16
```
Use the attached image as the exact same moment, with the same student, phone, notebook, and soft daylight, now as a vertical 9:16 close-up photograph.

The student with long braids and gold hoop earrings sits at the light-wood desk counter in the lower half of the frame, seen in profile and slightly from behind, typing a question on the smartphone held low over the open notebook. The phone and the student's hands are clearly visible and in sharp focus. The phone is switched on, but its screen is completely empty: one plain, evenly glowing pale surface with no app, keyboard, icon, or writing of any kind. Very shallow depth of field: the background is a soft, out-of-focus blur of light-wood slat wall and daylight.

Composition: keep the upper half of the frame a soft, out-of-focus open area of light-wood slat wall and daylight, with no people or objects, because floating question cards will be placed there. Keep the bottom 15% a simple, empty desk surface, because a foreground element will be added there later.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the phone and all laptop screens are blank and softly glowing.
```

---

## 5. POST · 마무리 — 해 질 녘 연구실: 학습 데이터

**준비:**
- **16:9:** 이미지 2장을 이 순서로 첨부한다. ① 1번 확정 이미지(`work/s1_scene_raw.png`): 같은 연구실 ② 3번 확정 이미지(`work/s3_scene_raw.png`): 같은 교수자
- **9:16:** 5번 16:9 결과(`work/s5_scene_raw.png`)를 첨부한다.

**바꾼 점:**
- 1번과 **같은 연구실**로 했다. 1번은 밤에 빈 연구실에서 강의를 준비하고, 5번은 해 질 녘 같은 자리에서 교수자가 결과를 확인한다. 처음과 끝이 같은 장소로 이어진다. 모델이 첨부 이미지의 구도를 따라 하는 경향이 강하므로, 1번 구도(왼쪽 빈 벽, 가운데 의자, 오른쪽 책상과 창문)가 그대로 나올 가능성이 크다.
- 교수자는 나이·옷차림을 다시 적지 않고 두 번째 첨부 이미지와 같은 사람으로만 적었다.
- 모니터를 "켜져 있지만 아무것도 없는 면"으로 적고, 교수자 어깨 너머로 화면이 보이게 했다.
- 1번의 창문이 오른쪽에 있으므로 블라인드 레이어는 오른쪽 끝으로 옮겼다. 블라인드 줄무늬 빛이 글자를 넣을 왼쪽 벽에 지지 않게 했다.
- 마지막 장면이라 글자와 베타 신청 버튼이 들어갈 자리로 왼쪽 3분의 1을 비웠다.

**나중에 얹을 것:**
- Gemini 레이어: 책상 위 태블릿(오른쪽 아래), 블라인드(오른쪽 끝)
- HTML: 대시보드(수강생·질문 수·진도율·제출률·질문 유형·학생별 현황)와 베타 신청 버튼

### 16:9
```
The first attached image shows the professor's office: use it as the exact same office, with the same desk, desk lamp, bookshelf, chair, plant, and window. The professor is the same person as in the second attached image.

Full-frame edge-to-edge 16:9 photograph of this office at golden-hour dusk, at the end of the day. The professor sits in the desk chair, seen from behind and slightly to the side, relaxed, looking at a large monitor that now stands on the light ash-wood desk next to the laptop. The monitor faces the professor and is clearly visible to the camera over the professor's shoulder. It is switched on but completely empty: one plain, evenly glowing pale surface with no chart, window, icon, or writing of any kind. Warm, low sunset light comes through window blinds and falls in soft stripes across the desk and the professor.

Composition: keep the left third of the frame the same calm, plain wall, evenly lit in warm light with no stripes, shelves, or decorations, because text and a button will be placed there. Keep the bottom-right corner of the desk empty and the very right edge simple, because a tablet and window blinds will be added there later.

Style: Contemporary 35mm documentary photograph with soft golden natural light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; book spines have no titles, and the monitor and laptop screens are blank and softly glowing.
```

### 9:16
```
Use the attached image as the exact same office, professor, and moment at golden-hour dusk, now in a vertical 9:16 frame.

The professor sits at the light ash-wood desk in the lower half of the frame, seen from behind and slightly to the side, looking at the large monitor, which is clearly visible over the professor's shoulder. The monitor is switched on but completely empty: one plain, evenly glowing pale surface with no chart, window, icon, or writing of any kind. Warm, low sunset light falls in soft stripes across the desk and the professor.

Composition: keep the upper 40% of the frame a calm, plain wall, evenly lit in warm light with no stripes, shelves, or decorations, because text and a button will be placed there. Keep the bottom 15% a simple, empty desk surface, because a tablet will be added there later.

Style: Contemporary 35mm documentary photograph with soft golden natural light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; book spines have no titles, and the monitor and laptop screens are blank and softly glowing.
```

---

## 저장 규칙 (Gemini 작업으로 넘기기)

PNG로 받아 프로젝트의 `work/` 폴더에 아래 이름으로 넣는다.

| 장면 | 데스크톱 (16:9) | 모바일 (9:16) |
|---|---|---|
| 0 | `work/s0_scene_raw.png` | `work/s0_scene_mobile_raw.png` |
| 1 | `work/s1_scene_raw.png` | `work/s1_scene_mobile_raw.png` |
| 2 | `work/s2_scene_raw.png` | `work/s2_scene_mobile_raw.png` |
| 3 | `work/s3_scene_raw.png` | `work/s3_scene_mobile_raw.png` |
| 4 | `work/s4_scene_raw.png` | `work/s4_scene_mobile_raw.png` |
| 5 | `work/s5_scene_raw.png` | `work/s5_scene_mobile_raw.png` |

---

# 2차 장면 구성 (2026-12-17)

1차 구성(위 1~5번)은 쓰지 않는다. 표지(0번)만 그대로 두고, 흐름을 **수업 중 → 수업 후 → 수업 전(다음 주) → 순환**으로 바꿨다. 시간대도 낮 → 해 질 녘 → 밤 → 다음 수업 날 아침으로 흘러 순환이 사진에서도 느껴지게 했다.

화면(전자칠판, 모니터, 노트북)에서 HTML 애니메이션이 핵심이므로 세 가지를 공통으로 요구한다.
- 화면이 카메라를 거의 정면으로 보고 크게 잡힌다.
- 화면 테두리 네 모서리가 모두 사진 안에 들어온다.
- 사람이나 물건이 화면을 가리지 않는다.

첨부 이미지는 1차 사진에서 장소와 사람을 가져오되, "카메라를 훨씬 가까이"로 구도를 바꾸게 했다.

| 장면 | 파일 (16:9 / 9:16) | 16:9에 첨부 | 페이지 애니메이션 |
|---|---|---|---|
| 수업 중 | `work/in_scene_raw.png` / `in_scene_mobile_raw.png` | `work/s3_scene_raw.png` | 칠판 슬라이드, 하단 영어 자막 흐름, 오른쪽에 모국어 질문이 아래에서 위로 |
| 수업 후 | `work/post_scene_raw.png` / `post_scene_mobile_raw.png` | `work/s5_scene_raw.png` | 그 수업 데이터 대시보드, 수치·그래프가 차오름 |
| 수업 전 | `work/pre_scene_raw.png` / `pre_scene_mobile_raw.png` | `work/s1_scene_raw.png` | 다음 주 PPT 업로드 → 스크립트 → 중간 퀴즈 생성 |
| 순환 | `work/cycle_scene_raw.png` / `cycle_scene_mobile_raw.png` | `work/s0_scene_raw.png` | 세 과정이 원형으로 도는 순환 + 베타 신청 |

9:16은 각 장면의 16:9 결과를 첨부해 만든다.

## 수업 중 — 교수자와 전자칠판 클로즈업 (낮)

### 16:9
```
Use the attached reference image as the exact same lecture auditorium during the same class, with the same professor and the same huge wall-mounted interactive display. Move the camera much closer: a close-up, eye-level photograph from the first row, so that only the professor and the display fill the frame.

The professor stands in the left third of the frame, seen from the waist up, turned slightly toward the display while speaking, one hand raised naturally toward it. The display fills the right two thirds of the frame and faces the camera straight on. Its whole rectangular outline, including all four corners and the thin dark bezel, is visible and does not touch the edges of the frame. The display is switched on but completely empty: one plain, evenly glowing white surface with no slide, chart, diagram, or writing of any kind. Behind them is the light-wood slat wall. No students, heads, or laptops in the foreground.

Composition: keep the professor beside the display, not in front of it. Keep the area above the professor's head, in the upper-left corner, a calm light-wood slat wall for a short heading.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the display is blank and softly glowing.
```

### 9:16
```
Use the attached image as the exact same moment, with the same professor and the same display, now as a vertical 9:16 close-up photograph.

The huge display sits in the upper-middle part of the frame, almost the full frame width, facing the camera straight on, with its whole outline and bezel visible and not touching the frame edges. It is switched on but completely empty: one plain, evenly glowing white surface with no slide, chart, diagram, or writing of any kind. The professor stands below and to the left of the display, seen from the chest up, speaking and gesturing toward it without covering any part of it.

Composition: keep a calm band of light-wood slat wall above the display for a short heading.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the display is blank and softly glowing.
```

## 수업 후 — 어깨 너머로 본 모니터 (해 질 녘)

### 16:9
```
Use the attached reference image as the exact same professor's office at golden-hour dusk, with the same professor, desk, and large monitor. Move the camera much closer: a close-up, over-the-shoulder photograph.

The large monitor fills the center-right of the frame, about half of the frame width, and faces the camera almost straight on. Its whole screen outline, including all four corners and the bezel, is visible and does not touch the frame edges. It is switched on but completely empty: one plain, evenly glowing white surface with no chart, window, icon, or writing of any kind. In the lower-left corner, the back of the professor's head and one shoulder appear close to the lens, slightly out of focus, looking at the screen. Warm, low sunset light falls in soft stripes across the desk.

Composition: keep the professor's head and shoulder clear of the monitor screen. Keep the left third of the frame above the professor's shoulder a calm, warm, plain wall with no stripes or decorations, for text.

Style: Contemporary 35mm documentary photograph with soft golden natural light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the monitor screen is blank and softly glowing.
```

### 9:16
```
Use the attached image as the exact same office, professor, and moment at golden-hour dusk, now as a vertical 9:16 close-up photograph.

The large monitor fills the middle of the frame, almost the full frame width, facing the camera almost straight on, with its whole screen outline visible and not touching the frame edges. It is switched on but completely empty: one plain, evenly glowing white surface with no chart, window, icon, or writing of any kind. The back of the professor's head and one shoulder appear in the lower-left corner, close to the lens and slightly out of focus, without covering the screen.

Composition: keep the upper 25% of the frame a calm, warm, plain wall for text.

Style: Contemporary 35mm documentary photograph with soft golden natural light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the monitor screen is blank and softly glowing.
```

## 수업 전 — 다음 주 강의를 준비하는 노트북 (밤)

### 16:9
```
Use the attached reference image as the exact same professor's office later that night, with the same desk, desk lamp, bookshelf, and window. Move the camera much closer: a close-up photograph of the open laptop on the desk.

The laptop screen fills the center-right of the frame, about half of the frame width, and faces the camera almost straight on, with its whole screen outline and thin bezel visible and not touching the frame edges. The screen is switched on but completely empty: one plain, evenly glowing white surface with no slide, window, icon, or writing of any kind. The professor's hands, in navy blazer sleeves, rest on the keyboard below the screen, in sharp focus, without covering the screen. The warm desk lamp lights the desk, and the dark window and bookshelf fade into soft shadow.

Composition: keep the left third of the frame a calm, dark, plain wall for text.

Style: Contemporary 35mm documentary photograph with soft warm lamplight, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; book spines have no titles, and the laptop screen is blank and softly glowing.
```

### 9:16
```
Use the attached image as the exact same office and moment at night, now as a vertical 9:16 close-up photograph.

The open laptop sits in the middle of the frame, its screen almost the full frame width, facing the camera almost straight on, with its whole screen outline visible and not touching the frame edges. The screen is switched on but completely empty: one plain, evenly glowing white surface with no slide, window, icon, or writing of any kind. The professor's hands in navy sleeves rest on the keyboard below the screen without covering it.

Composition: keep the upper 25% of the frame a calm, dark, plain wall for text.

Style: Contemporary 35mm documentary photograph with soft warm lamplight, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; book spines have no titles, and the laptop screen is blank and softly glowing.
```

## 순환 — 다음 수업을 기다리는 아침 강의실

### 16:9
```
Use the attached reference image as the exact same modern lecture auditorium, now empty and still in soft early-morning light before the next week's class begins. Photograph it from the top of the center aisle, looking straight down the aisle toward the stage, in a symmetrical, calm composition.

All seats are empty and the desks are clear. The curved light-wood desk tiers sweep around both sides of the frame. The huge display on the stage is switched off and shows only a plain dark gray surface. Pale morning daylight comes through the glass window wall and falls softly across the empty seats.

Composition: keep a large calm area in the center and upper half of the frame, the white ceiling and the upper wall, with only a few thin light lines and no other details, because a large circular diagram will be placed there. Keep the bottom 15% a simple, empty desk counter in front of the camera.

Style: Contemporary 35mm documentary photograph with soft early-morning light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image.
```

### 9:16
```
Use the attached image as the exact same empty auditorium in the same early-morning light, now as a vertical 9:16 photograph from the top of the center aisle, looking straight down toward the stage, symmetrical and calm.

Composition: keep the upper half of the frame, the white ceiling and the upper wall, calm and nearly empty, because a large circular diagram will be placed there. Keep the bottom 15% simple: an empty desk counter or the aisle stairs.

Style: Contemporary 35mm documentary photograph with soft early-morning light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image.
```
