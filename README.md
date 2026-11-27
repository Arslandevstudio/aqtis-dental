# AQ TIS — сайт стоматологической клиники

Одностраничный сайт премиальной стоматологии в Алматы. Главный герой — стеклянный 3D-зуб на лугу: он вращается и двигается при скролле, а секции выезжают поверх сцены на матовом стекле. Языки: русский (по умолчанию) и казахский.

**Стек:** Vite · React 19 · TypeScript · three.js / React Three Fiber / drei · @react-three/postprocessing · GSAP + ScrollTrigger · Lenis · Tailwind CSS v4 · шрифты Inter Tight + Inter (fontsource, локально).

---

## Запуск

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # продакшен-сборка в dist/
npm run preview    # посмотреть сборку локально
```

Нужен Node.js 20+.

### Полезные параметры URL (для разработки)

| Параметр | Что делает |
| --- | --- |
| `?lang=kk` / `?lang=ru` | открыть сразу на нужном языке |
| `?studio` | зуб крупным планом, камера вращается мышью |
| `?studio=clay&yaw=1.57` | «глиняный» режим без стекла, чтобы оценить форму; `yaw` — угол поворота |
| `?tier=0/1/2` | принудительно выбрать уровень качества 3D (0 — телефоны, 2 — мощные GPU) |
| `?backside=1` | включить дополнительный проход стекла (задние грани) на любом уровне |
| `?eager` | запустить 3D сразу, без ожидания взаимодействия |
| `?capture=hero.png` | только в `npm run dev`: сохранить кадр сцены в `scratch/` (так сделаны заглушки) |

---

## Где что менять

Компоненты **не содержат текста** — всё лежит в конфиге и словарях.

| Что | Файл |
| --- | --- |
| Название клиники, телефон, WhatsApp, email, ссылка на карту, Instagram, язык по умолчанию | `src/config/site.ts` |
| Цены услуг и тарифов, цифры (98% / 12+ / 5000+), имена врачей, пути к картинкам | `src/config/content.ts` |
| Все тексты на русском | `src/i18n/ru.ts` |
| Все тексты на казахском | `src/i18n/kk.ts` |
| Отправка заявки (Telegram / CRM) | `src/booking/submitBooking.ts` |
| Title / description / Open Graph по умолчанию (до загрузки JS) | `index.html` |

- **Тексты.** Заголовки в словарях — массивы строк: каждая строка появляется отдельной анимацией. Если поменяли длину строк, проверьте вёрстку на 375 px. Казахский словарь типизирован по русскому: если забыть ключ, TypeScript подсветит ошибку.
- **Цены.** Числа хранятся в `content.ts` (например, `price: 180000`) и форматируются автоматически: `180 000 ₸`. Подпись «от» включается флагом `from: true`.
- **Название.** Поменяйте `site.name`, и оно обновится везде: логотип, title, футер, текст для WhatsApp. Favicon и OG-картинки (`public/og-ru.jpg`, `public/og-kk.jpg`) — это файлы, их нужно перегенерировать отдельно.

### Картинки

Фото лежат в `public/images/` в формате WebP:

```
team.webp              1600×1200 — команда (на десктопе фото «залипает» справа при скролле)
clinic-interior.webp    900×1600 — вертикальный интерьер в блоке контактов
service-*.webp          840×630  — 6 карточек услуг
```

Чтобы заменить фото, положите исходники (jpg/png, имена как выше) в любую папку и запустите:

```bash
npm run images -- путь/к/папке
```

Скрипт сам обрежет, сожмёт и сохранит фото в `public/images/` (`scripts/optimize-images.mjs`; размеры задаются в `presets`).

### Модель зуба

`public/models/tooth.glb` — процедурный моляр (три корня, бугорки, фиссуры). Его генерирует скрипт `scripts/build-tooth.mjs`: форма описана функцией расстояния (SDF), сетка строится методом surface nets, вершины проецируются на точную поверхность, а нормали берутся из градиента. Поэтому стекло получается гладким, без «граней».

- **Подправить форму:** правьте массивы `CUSPS` и `ROOTS` и профиль коронки `crownRadii`, затем выполните `npm run tooth` (параметр `--res 160` даёт сетку плотнее).
- **Своя модель:** просто положите свой `tooth.glb` в `public/models/`. Загрузчик возьмёт первый меш, отцентрирует его и подгонит по высоте, а материал стекла назначит сам. Для красивого стекла нужна гладкая сетка (20–80 тыс. треугольников) со сглаженными нормалями.

### Окружение (небо и луг)

- `public/hdri/meadow_1k.hdr` — освещение и отражения в стекле.
- `public/hdri/meadow_2k.webp` и `meadow_4k.webp` — фотопанорама, спроецированная на землю (GroundedSkybox). Её дальний план слегка размыт: это эффект глубины резкости, как на фото.
- Вблизи зуба поверх панорамы растёт настоящая 3D-трава: инстансированные травинки с шейдером ветра, жёлтые и белые цветы.
- Поворот панорамы задаётся `SKY_ROTATION` в `src/scene/Sky.tsx`; подобрать удобно через `?rot=1.2`.

---

## Как устроена 3D-сцена и производительность

- **Одна хореография скролла** (`src/scroll/choreography.ts`): прогресс hero → середина → футер превращается в целевые значения (поворот, подъём, масштаб, камера, размытие). Сцена плавно догоняет их каждый кадр без перерисовки React.
- **Размытие фона** — отдельный фиксированный слой с `backdrop-filter`. Анимируется только его прозрачность, а не сила blur, так дешевле. Когда фон полностью скрыт, рендер сцены ставится на паузу (`FrameGate`).
- **Уровни качества** (`src/scene/quality.ts`). Уровень выбирается по типу GPU и экрану; `PerformanceMonitor` понижает его на лету. Понижение меняет только dpr, разрешение буфера стекла и количество травы, шейдеры при этом не перекомпилируются, поэтому фризов нет. На мобильных: меньше травы, dpr ≤ 1.25, без постобработки.
- **Мгновенный первый экран.** Сначала показывается заранее отрендеренный кадр (`public/fallback/hero*.webp`), визуально идентичный сцене. 3D-ассеты в это время скачиваются, и именно их загрузку показывает прелоадер. WebGL запускается при первом движении мыши, касании, колесе или клавише, а без взаимодействия — через 5 секунд. Живая сцена плавно проявляется поверх кадра. Этот же кадр служит заглушкой, если WebGL недоступен.
- **Шейдеры** компилируются асинхронно (`KHR_parallel_shader_compile`) до первого кадра, во всех нужных вариантах.
- **Буфер преломления стекла** отрисовывается собственным проходом. Встроенный в drei проход прячет стекло шейдером с безусловным `discard`, а он на Windows/ANGLE компилируется около 2 секунд.
- Проход задних граней стекла (богаче, но заметно дороже) включён только на мощных GPU.
- **`prefers-reduced-motion`:** нет плавного скролла, вращения, параллакса и пина. Остаются простые fade, лента услуг становится обычным слайдером.

Замеры Lighthouse (десктоп, продакшен-сборка, ноутбук с Intel UHD): **Performance 89 · Accessibility 100 · Best Practices 100 · SEO 100** (LCP 0.7 с, TBT 0.2 с, CLS 0.001).

---

## Деплой на Vercel

1. Залейте проект в GitHub (папка `dist/` и `node_modules/` в `.gitignore`).
2. На vercel.com: **Add New → Project →** выберите репозиторий. Vercel сам определит Vite:
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Нажмите **Deploy**. Заголовки кэширования для ассетов уже лежат в `vercel.json`.
4. Подключите домен (Settings → Domains) и поменяйте `site.url` в `src/config/site.ts` и адреса в `index.html` (canonical, og:image), `public/robots.txt`, `public/sitemap.xml`.

Альтернатива без GitHub: `npm i -g vercel && vercel` в папке проекта.

### Подключение формы записи

`src/booking/submitBooking.ts` сейчас только имитирует отправку. Чтобы заявки приходили в Telegram:

1. Создайте бота у @BotFather и узнайте `chat_id` нужного чата.
2. Создайте `api/booking.ts` (Vercel Function), который берёт `TELEGRAM_TOKEN` и `TELEGRAM_CHAT_ID` из переменных окружения и вызывает `sendMessage`.
3. В `submitBooking` замените заглушку на `fetch('/api/booking', { method: 'POST', body: JSON.stringify(payload) })`. Пример есть в комментарии в файле.

Токен бота никогда не кладите в код фронтенда.

---

## Источники и лицензии

**3D-модель зуба** — сгенерирована процедурно этим проектом (`scripts/build-tooth.mjs`), сторонних лицензий нет.

**Панорама и освещение** — [Spaichingen Hill](https://polyhaven.com/a/spaichingen_hill), Poly Haven, лицензия CC0.

**Фотографии** — Unsplash (Unsplash License). Перед публикацией откройте страницу каждого фото и убедитесь, что лицензия не сменилась.

| Файл | Автор | Источник |
| --- | --- | --- |
| service-implant.webp | Katarzyna Zygnerska | https://unsplash.com/photos/gloved-hand-holding-a-dental-implant-and-crown-eHwRLpfHSKY |
| service-whitening.webp | Kamal Hoseinianzade | https://unsplash.com/photos/a-close-up-of-a-womans-mouth-with-white-teeth-RCQnbyQsnUg |
| service-veneers.webp | Tony Litvyak | https://unsplash.com/photos/a-close-up-of-a-womans-mouth-with-white-teeth-glPVwPr1FKo |
| service-rootcanal.webp | Elen Sher | https://unsplash.com/photos/a-microscope-sitting-on-top-of-a-white-table-BTqzVTGELtE |
| service-hygiene.webp | Harold Hisona | https://unsplash.com/photos/bamboo-toothbrushes-in-a-glass-jar-with-eucalyptus-leaves-VCC5Vc0X2F8 |
| service-aligners.webp | Candid | https://unsplash.com/photos/hands-holding-dental-aligners-and-whitener-WFsNCIn8OF4 |
| team.webp | Harold Hisona | https://unsplash.com/photos/dentist-talking-to-patient-in-a-modern-dental-office-Bg81yWKZlMg |
| clinic-interior.webp | Amy Vosters (кадрировано, табличка на стене обрезана) | https://unsplash.com/photos/modern-waiting-room-with-chairs-and-inspirational-sign-pxOQ-P97sA8 |

Бесплатного группового фото «команда стоматологов в белых халатах» в нужной гамме на Unsplash не нашлось, поэтому стоит заглушка «врач и пациентка». Лучше всего заменить её настоящим фото вашей команды или сгенерировать по промпту ниже.

**Шрифты** — Inter и Inter Tight (SIL Open Font License), через fontsource.

---

## Промпты для генерации своих картинок

Общий стиль: стеклянные 3D-объекты на природе, мягкий дневной свет, холодная светлая гамма, много воздуха. Подходит для Midjourney, DALL·E, Flux, Ideogram. Добавляйте в конце `--ar 4:3 --style raw` (для Midjourney) или указывайте соотношение сторон в интерфейсе.

1. **service-implant (4:3).** *A crystal-clear glass dental implant with a titanium screw root and a glass crown standing on a smooth white stone, fresh green meadow softly blurred in the background, soft overcast daylight, subtle rainbow dispersion on glass edges, minimal luxury product photography, airy, cool tones, 85mm, shallow depth of field.*
2. **service-whitening (4:3).** *A glowing translucent glass molar tooth floating above a still water surface reflecting a pale blue sky with soft white clouds, delicate light caustics, pristine and fresh, minimal premium aesthetic, cool white and sky-blue palette, soft daylight, high detail.*
3. **service-veneers (4:3).** *A row of ultra-thin glass dental veneers arranged like delicate petals on white linen next to a sprig of chamomile flowers, soft window daylight, refractions and gentle iridescence, editorial still life, calm luxury, light neutral palette.*
4. **service-rootcanal (4:3).** *A transparent glass tooth with visible slender roots standing on moss and small white stones, morning mist in a green forest clearing behind, precise and calm mood, soft natural light, macro product photography, cool tones, shallow depth of field.*
5. **service-hygiene (4:3).** *Bamboo toothbrushes in a clear glass jar with eucalyptus leaves on a white stone surface outdoors, green meadow and blue sky blurred in the background, soft sunlight, fresh, minimal, eco-luxury still life.*
6. **service-aligners (4:3).** *Clear dental aligners made of glass-like transparent material resting on a smooth pebble beside green grass blades with dew drops, soft daylight, gentle refractions, minimal premium product shot, cool airy palette.*
7. **team (4:3).** *Portrait of a friendly team of four dentists in crisp white coats standing in a bright minimalist clinic with large windows and plants, natural soft daylight, confident warm smiles, Central Asian and European appearance, editorial healthcare photography, clean white and light green palette, 35mm.*
8. **clinic-interior (3:4, вертикально).** *Bright minimalist dental clinic reception with white walls, soft daylight from a large window, a single olive tree branch in a tall clear glass vase on a white stone counter, calm luxury interior, airy and clean, architectural photography, cool neutral tones.*
9. **OG / заглушка hero (16:9).** *A giant crystal-clear glass molar tooth with three roots standing in a lush green meadow with small yellow wildflowers, bright blue sky with large fluffy white cumulus clouds and soft green hills on the horizon, rainbow dispersion on glass edges, reflections of the sky, photorealistic 3D render, cinematic daylight.*

Готовые картинки прогоните через `npm run images -- папка`, чтобы получить WebP нужных размеров.

---

## Структура

```
src/
  config/        site.ts (контакты, бренд), content.ts (цены, цифры, люди, картинки)
  i18n/          ru.ts, kk.ts, I18nProvider.tsx (localStorage, <html lang>, title, meta)
  scene/         Experience (Canvas), Tooth, Grass, Flowers, Sky, Rig (камера), Effects,
                 quality (уровни), assets (предзагрузка), sceneState (общее состояние)
  scroll/        SmoothScroll (Lenis + ScrollTrigger), choreography (сценарий скролла)
  components/    Nav (+ мобильная шторка), Preloader, SceneLayer, motion (появления, счётчики),
                 Cursor, Icons
  sections/      Hero, Services, Team, Pricing, Contact, Footer
  booking/       BookingForm, phone (маска +7), submitBooking (TODO), whatsapp, prefill
scripts/         build-tooth.mjs, optimize-images.mjs
public/          models/, hdri/, images/, fallback/, favicon, og-*.jpg, robots.txt, sitemap.xml
```
