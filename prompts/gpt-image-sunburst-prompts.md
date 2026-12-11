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

**나중에 얹을 것:**
- Gemini 레이어: 인쇄한 슬라이드 묶음과 머그컵, 책장 옆면
- HTML: PPT → AI 스크립트 → 음성 → 아바타 영상 흐름

### 16:9
```
A photograph of a cozy university professor's office at night. An open laptop with a blank, softly glowing screen sits on a light wood desk on the right side of the frame, lit by a warm desk lamp. Bookshelves fade into soft shadow behind it, and a dark window shows faint distant city lights.

Composition: keep the left half of the frame a calm, dark, uncluttered wall for text. Keep the bottom-right corner and the right edge simple, because a stack of printed slides and a bookshelf edge will be added there later. No people.

Style: Contemporary 35mm documentary photograph with soft warm lamplight, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the laptop screen is blank and softly glowing.
```

### 9:16
```
A vertical photograph of a cozy university professor's office at night. An open laptop with a blank, softly glowing screen sits on a light wood desk in the lower half of the frame, lit by a warm desk lamp, with bookshelves in soft shadow.

Composition: keep the upper 40% of the frame a calm, dark, uncluttered wall for text. No people.

Style: Contemporary 35mm documentary photograph with soft warm lamplight, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the laptop screen is blank and softly glowing.
```

---

## 2. PRE — 기숙사 창가: 예습

**나중에 얹을 것:**
- Gemini 레이어: 노트와 이어폰, 창틀과 커튼
- HTML: 진도율, 집중도 확인, 형성평가 퀴즈, AI 답변

### 16:9
```
A photograph of a Korean university student in a cozy dormitory room in the evening. The student sits at a small desk by a window in the right third of the frame, watching a lecture on a tablet with a blank, softly glowing screen, with a relaxed, focused expression. Warm string lights glow in the room and the sky outside is deep blue dusk.

Composition: keep the left half of the frame a calm, softly lit wall for text. Keep the lower-left corner plain, and keep the right edge simple because a window frame and curtain will be added there later.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the tablet screen is blank and softly glowing.
```

### 9:16
```
A vertical photograph of a Korean university student in a cozy dormitory room in the evening, seated at a small desk by a window in the lower half of the frame, watching a lecture on a tablet with a blank, softly glowing screen. Warm string lights, deep blue dusk outside.

Composition: keep the upper 40% of the frame a calm, softly lit wall for text.

Style: Contemporary 35mm documentary photograph with soft natural light, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the tablet screen is blank and softly glowing.
```

---

## 3. IN — 학생 자리에서 본 강의: 실시간 번역

**0번과의 관계:** 0번은 강의실 전체를 넓게 보여주고, 3번은 학생 자리에서 교수자와 전자칠판에 더 가까이 다가간 장면이다.

**준비:** 0번 이미지를 참고 이미지로 첨부한다.

**나중에 얹을 것:**
- Gemini 레이어: 앞줄 학생들의 어깨와 노트북 (뒤에서 본 모습)
- HTML: 전자칠판 화면 속 강의 슬라이드, 실시간 번역 자막 (中文 / 日本語 / English)

### 16:9
```
Use the attached reference image as the exact same modern lecture auditorium, during the same class, photographed closer to the stage from a student's seat in the lower tiers, so the professor and the display appear larger than in the reference. A Korean professor in his 40s wearing a navy blazer stands at the lectern on the stage, speaking into the slim gooseneck microphone and gesturing toward the huge interactive digital display behind him, which is blank and softly glowing. Students, the same mix of Korean and international students as in the reference, are seen from behind with open laptops on the desk counters.

Composition: keep the display clearly visible and unobstructed, and keep the lower part of the display and the space just below it clear, because lecture slides and live subtitles will be overlaid there. Keep the bottom 20% of the frame plain, because a row of student shoulders will be added there later.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the interactive display and laptop screens are blank and softly glowing.
```

### 9:16
```
Use the attached reference image as the exact same modern lecture auditorium, now full of students during a daytime class, in a vertical frame. A Korean professor in his 40s wearing a navy blazer stands at the lectern, speaking into the slim gooseneck microphone, in front of the huge blank, softly glowing interactive digital display in the upper half. Students, the same mix of Korean and international students as in the reference, are seen from behind with laptops in the lower third.

Composition: keep a calm, clear band across the middle of the frame for subtitles.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; all screens are blank and softly glowing.
```

---

## 4. IN — 유학생의 손: 다국어 질문

**나중에 얹을 것:**
- Gemini 레이어: 책상 위 노트, 휴대폰을 든 손 (근접 촬영)
- HTML: 中文·日本語·English 질문 카드와 한국어 번역

### 16:9
```
A candid photograph inside the same bright, modern American lecture auditorium during class, with light-wood desk counters, navy seats, and light-wood acoustic slat walls. A diverse group of international university students sits in the left half of the frame, attentive, with laptops and notebooks, and one student is typing a question on a smartphone. Shallow depth of field.

Composition: keep the right half of the frame a soft, out-of-focus open area of light-wood slat wall and daylight, because floating question cards will be placed there. Keep the bottom-right corner plain, because a close-up hand holding a phone will be added there later.

Style: Contemporary 35mm documentary photograph with soft natural light, light ash wood, white and warm-gray surfaces, deep navy accents, clean neutral daylight, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the phone screen is blank and softly glowing.
```

### 9:16
```
A vertical candid photograph inside the same bright, modern American lecture auditorium during class. A diverse group of international university students sits at light-wood desk counters in the lower half of the frame, and one student is typing a question on a smartphone. Shallow depth of field.

Composition: keep the upper half a soft, out-of-focus light-wood slat wall and daylight for floating question cards.

Style: Contemporary 35mm documentary photograph with soft natural light, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the phone screen is blank and softly glowing.
```

---

## 5. POST · 마무리 — 해 질 녘 연구실: 학습 데이터

**준비:** 0번과 3번 이미지를 참고 이미지로 함께 첨부한다.

**나중에 얹을 것:**
- Gemini 레이어: 책상 위 태블릿, 블라인드
- HTML: 대시보드(수강생·질문 수·진도율·제출률·질문 유형·학생별 현황)와 베타 신청 버튼

### 16:9
```
Match the photographic style of the first reference image. The professor is the same person as in the second reference image.
A photograph of a university professor's office at golden-hour dusk. A large monitor with a blank, softly glowing screen sits on a light wood desk in the right half of the frame. The professor, a Korean man in his 40s in a navy blazer, is seen from behind and slightly to the side, relaxed, reviewing the screen. Warm sunset light comes through window blinds and casts soft stripes.

Composition: keep the upper-left area a calm, warm wall for text. Keep the bottom-left corner plain, and keep the left edge simple because window blinds will be added there later.

Style: Contemporary 35mm documentary photograph with soft golden natural light, light ash wood, white and warm-gray surfaces, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the monitor screen is blank and softly glowing.
```

### 9:16
```
Match the photographic style of the first reference image. The professor is the same person as in the second reference image.
A vertical photograph of a university professor's office at golden-hour dusk. A large monitor with a blank, softly glowing screen sits on a light wood desk in the lower half of the frame, and the professor, a Korean man in his 40s in a navy blazer, is seen from behind. Warm sunset light comes through window blinds.

Composition: keep the upper 40% of the frame a calm, warm wall for text.

Style: Contemporary 35mm documentary photograph with soft golden natural light, deep navy accents, and subtle film grain. Natural skin texture, candid unposed moment, no glossy stock-photo look.
Do not include any text, letters, numbers, logos, signage, watermarks, or user-interface elements anywhere in the image; the monitor screen is blank and softly glowing.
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
