# چک‌لیست ساخت بازی پت مجازی

پت یک گربهٔ کرم‌رنگ است و صاحبش از روی کاراکتر اختصاصی بازیکن طراحی می‌شود. در نسخهٔ اول، بازیکن به گربه غذا می‌دهد، با او توپ‌بازی می‌کند و موقع خواب مراقبش است. ساخت را از یک قاب عمودی دوبعدی و یک تعامل کامل شروع می‌کنیم. بعد هر اتاق را با اشیا و انیمیشن‌های خودش می‌سازیم.

## ۱. مرجع کاراکترها و قطعات متحرک

- [x] [تصویر نشستهٔ گربه با پس‌زمینهٔ شفاف](assets/characters/kitten/kitten-idle.png).
- [x] [شیت شش حالت چهرهٔ گربه](assets/characters/kitten/kitten-expressions.png).
- [x] [شیت شش حالت چهرهٔ صاحب پت](assets/characters/owner/owner-expressions.png).
- [ ] شیت تمام‌قد هر دو با نمای روبه‌رو، سه‌رخ و نیم‌رخ، همراه نمونهٔ رنگ لباس و مو. زاویهٔ سه‌رخ ثابت، نمای اصلی بازی است.
- [x] [قطعات گربه به‌صورت لایه‌های جدا](assets/characters/kitten/kitten-rig.webp). تنه، سر، دو گوش، دم، سه حالت چشم و دو حالت دهان. پنجه‌های جلو هنوز جزو تنه‌اند.
- [ ] قطعات صاحب پت به‌صورت لایه‌های جدا. [تنه، موی جلوی شانه، پلک بسته، خنده، بازو، ساعد و دست نوازش](assets/characters/owner/owner-rig.webp) آماده‌اند. سر جدا و دست‌های باز و نگه‌داشتن شیء مانده‌اند.
- [x] نمونهٔ اتصال قطعات با محور ثابت برای سر، گوش، دم، شانه، آرنج و مچ. نقطهٔ اتکای گربه روی زمین در همهٔ حالت‌های نشسته یکسان باشد.

ترتیب هر دو شیت از چپ به راست است. ردیف بالا عادی، خوشحال و ناراحت. ردیف پایین عصبانی، جاخورده و خواب‌آلود. این شیت‌ها مرجع طراحی‌اند. قطعات متحرک و حرکت‌ها خروجی مرحلهٔ بعدند.

## ۲. قاب اصلی و اولین حرکت‌ها

- [ ] تصویر پس‌زمینهٔ نشیمن در قاب عمودی با فضای کافی برای ظاهر شدن هر دو کاراکتر.
- [ ] مبل، فرش، ظرف آب و جای نشستن گربه به‌صورت فایل جدا. لبهٔ جلوی مبل و سایهٔ زیر پنجه‌ها هم به‌صورت لایهٔ جدا.
- [ ] حرکت‌های پایهٔ گربه. نفس‌کشیدن، پلک‌زدن، چرخیدن گوش، تکان دم، نگاه‌کردن به انگشت و واکنش کوتاه به لمس.
- [ ] حرکت‌های پایهٔ صاحب پت. پلک‌زدن، نگاه‌کردن به گربه، لبخند و خم‌شدن برای نوازش.
- [ ] واکنش‌های مشترک. نزدیک‌شدن، نوازش و خرخر، دست‌دادن، بغل و عکس دونفره.

## ۳. صحنه‌ها، اشیا و حرکت‌های هر صحنه

- [x] **نمونهٔ قابل‌بازی غذا دادن.** [پس‌زمینهٔ آشپزخونه](assets/environment/kitchen/kitchen-background.webp)، [ژست صاحب پت با دست باز](assets/characters/owner/owner-feeding.webp) و [سه خوراکی](assets/objects/food/food-atlas.webp). انتخاب خوراکی، نزدیک‌شدن و بو کردن گربه، خوردن یا رد غذا و ذخیرهٔ سیری و صمیمیت روی مرورگر کار می‌کنند. غذای محبوب ماهی است.
- [x] **حرکت نزدیک شدن به غذا.** [فریم‌های قدم زدن](assets/characters/kitten/kitten-walk-source.png) و [خم شدن، بو کشیدن و گاز زدن](assets/characters/kitten/kitten-lower-source.png) روی نقطهٔ اتکای پنجه‌ها تنظیم شدند. خوراکی هنگام خوردن روی کف دست می‌ماند. برای نعنا گربه سرش را عقب می‌کشد.
- [x] **ظرف‌ها و ژست غذا دادن.** [دو ظرف سرامیکی آب و غذا](assets/objects/bowls/ceramic-bowls.png) و [ژست دست پایین](assets/characters/owner/owner-feeding-low.png) در آشپزخانه استفاده شدند.
- [x] **لایهٔ مستقل دست در صحنهٔ غذا دادن.** دست از تصویر ژست جدا می‌شود و حول مچ حرکت می‌کند. محل لقمه از موقعیت کف دست به دست می‌آید تا با حرکت مچ جابه‌جا شود.
- [x] **نوازش در آشپزخانه.** دست روی سر گربه می‌نشیند و با آن حرکت می‌کند. گربه گوش‌ها را می‌خواباند، چشم‌ها را می‌بندد و خرخر می‌کند.
- [x] **حذف هالهٔ سفید دور خوراکی‌ها.** شفافیت [تصویر خوراکی‌ها](assets/objects/food/food-atlas.webp) با `tools/clean_food_atlas.py` دوباره ساخته شد.
- [ ] **جزئیات غذا دادن.** حالت نیمه‌خوردهٔ اختصاصی هر خوراکی، لیسیدن و واکنش چهرهٔ صاحب پت.
- [x] **توپ‌بازی در آشپزخانه.** [کاموا](assets/objects/toys/yarn-ball.webp) و [ژست‌های کمین، پرش، فرود و ضربه](assets/characters/kitten/kitten-play.webp). صاحب پت خم می‌شود، توپ را قل می‌دهد و ذوق می‌کند.
- [ ] **فضای بازی جدا، سبد و سکه.**
- [x] **خواب.** [اتاق خواب در روز و شب](assets/environment/bedroom/)، [تخت، دارچین خوابیده و پتو](assets/objects/bedroom/bedroom-props.webp)، خمیازه، کشیدن پتو با دست صاحب پت، نفس کشیدن در خواب، حرف z و کش و قوس هنگام بیدار شدن.
- [ ] **خواب روی پای صاحب پت.** به یک ژست نشستهٔ صاحب پت نیاز دارد.
- [x] **حمام.** [حموم](assets/environment/bathroom/bathroom.webp)، [لگن، کف، اسفنج و ژست‌های خیس، تکاندن و حوله](assets/objects/bath/bath-props.webp)، قطره و حباب. صاحب پت با اسفنج می‌شوید و با حوله خشک می‌کند. دارچین کثیف لکهٔ خاک دارد.
- [x] **سلامتی.** [دماسنج و دارو](assets/objects/health/health-props.webp)، چهرهٔ مریض و قیافهٔ داروی تلخ برای پت، چهرهٔ نگران صاحب پت، نوار سلامتی که موقع مریضی قرمز می‌شود و برق بهتر شدن.
- [x] **پوشیدنی.** [قلاده، پاپیون و کلاه](assets/shop/) به‌صورت لایهٔ جدا روی دارچینِ نشسته، با عکس کوچک فروشگاه.
- [x] **پوشیدنی روی ژست‌های متحرک.** کلاه، قلاده و پاپیون روی راه رفتن، نیم‌نشسته، غذا خوردن، کمین، پرش، فرود و ضربه، در [شیت‌های wear](assets/characters/kitten/wear/).
- [ ] **رشد:** یک اندازهٔ بعدی برای گربه.

## ۴. رابط، صدا و تکمیل امکانات بازی

- [ ] **رابط.** نوار سیری، انرژی و تمیزی، صمیمیت و دکمهٔ اتاق‌ها ساخته شده‌اند. نوار سلامتی و صفحهٔ خوش‌آمد و نام‌گذاری پت هم ساخته شده‌اند. نوار شادی و صفحهٔ سکه و رشد مانده‌اند.
- [x] **فروشگاه.** کارت کالا با عکس، قیمت و دکمهٔ خرید و پوشیدن، سکه در صفحه، جایزهٔ روزانه، کاموای آبی، چوب پَر، گلدان و فرشینه.
- [x] **نشان‌ها.** [۱۲ نشان](assets/badges/badges.webp) با صفحهٔ پیشرفت، پیام نشان تازه و ۱۰ سکه جایزه.
- [x] **دیالوگ و اذیت کردن.** زیرنویس جمله‌های پت بسته به نوارها، چهرهٔ عصبانی و دکمهٔ اذیت کردن.
- [x] **مینی‌گیم گل یا پوچ.** [۶ ژست دست‌ها](assets/characters/kitten/kitten-guess.webp) هم‌تراز با گربهٔ نشسته.
- [ ] **مینی‌گیم ۲.** کاربر پیشنهاد می‌دهد.
- [ ] **عکس دونفره.** قاب و افکت شاتر.
- [ ] **دیدن پت دوست‌ها و تکرار صدا.** صفحهٔ دوست‌ها با تصویر پت، وضعیت بارگذاری و صفحهٔ دیدار. برای تکرار صدا، نمایش وضعیت ضبط و پخش و حرکت کوتاه دهان گربه.
- [ ] **صدا و افکت.** خرخر، میو، جویدن، قل‌خوردن توپ، آب، خمیازه، سکه و لمس دکمه‌ها. حباب، قطره، قلب، ذرهٔ سکه و علامت خواب.
- [ ] **خروجی.** PNG شفاف برای قطعات، WebP برای پس‌زمینه‌ها و شیت فریم برای حرکت‌هایی مثل دویدن که به طراحی فریم‌های اختصاصی نیاز دارند. مدل پیشنهادی برای نسخهٔ اول یک کاراکتر دوبعدی لایه‌ای است.
- [ ] **آزمون روی آیفون.** خوانایی در اندازهٔ واقعی، انطباق دست و پنجه با ظرف و اسباب‌بازی، تناسب مقیاس دو کاراکتر کنار هم، تداخل اجزای لمس، تداوم حرکت و حفظ پیشرفت بعد از بستن بازی.

## پرامپت‌های مرجع طراحی

تصاویر این مرحله با ابزار داخلی ImageGen ساخته شدند.

### طرح اولیهٔ گربه

Use case: stylized-concept. Create one original, production-ready base sprite for a cute virtual-pet game. A tiny cream-colored kitten with a round, compact sitting silhouette, clearly recognizable cat ears and a thick little tail curled around its right paw, one cinnamon-colored ear and a cinnamon tail tip, large dark olive eyes, a tiny pink nose, and a curious calm expression. Soft, clean 2D game illustration with subtle plush-like volume, strong readable shapes and light shading, suitable for a vertical mobile game and still legible as a 64-pixel thumbnail. Nearly front-facing, slight three-quarter angle, both eyes and front paws clearly visible, centered and fully in frame, with comfortable space around ears and tail. Gentle top-left lighting. Transparent background with genuine alpha. One single kitten in an idle pose, no other characters, props, accessories, lettering, scenery, ground plane, or cast shadow. Visually distinctive original character design.

### نسخهٔ طبیعی‌تر گربه

Use case: stylized-concept. Design a revised single transparent idle base sprite of the same original cream kitten in the reference, now for an animation-friendly 2D virtual pet game. Preserve the recognizable one cinnamon ear, cinnamon tail tip, three subtle forehead marks, olive eyes and pink nose. Main requested changes: make the anatomy and eyes materially closer to a real young house cat. Use naturally proportioned almond oval eyes with realistic eyelid angles, a less oversized head, recognizable feline muzzle and shoulders, and naturally proportioned paws. Render as clean semi-realistic 2D animation artwork: smooth mostly solid color blocks with only one broad soft shading layer, no individual strands or rich fur texture, a simple readable contour, a smooth one-piece curled tail, clearly legible two ears and front paws near each other, discreet mouth, no stray whiskers outside the silhouette. Use a fixed near-front three-quarter angle and a relaxed sitting idle pose, with the entire body and tail visible. Full cutout centered, modest safe margins. Genuine transparent alpha background, no cast shadow, no ground, no text, no accessories, one kitten only. Aim for the warmth of a natural kitten drawn by a clean mobile animation team.

### شیت حالت‌های گربه

Use case: stylized-concept. Create a production expression reference sheet for the exact cream, cinnamon-marked kitten in the reference image. Keep the same more-natural eye size, off-center three-quarter facing right, head contours, almond olive eyes, exact cinnamon ear and three tan forehead marks, pink nose, cream chest, and restrained 2D shading. One locked head template, reused with geometric alignment; change only lids, pupil direction, ear angle within a small range, and jaw/lips. Six isolated head-and-upper-chest busts in exactly 3 equal columns by 2 equal rows, identical camera, scale, baseline, lighting, and size with generous clear margins inside every cell. Visual left to right: top row 1 calm neutral (reference), 2 happy (soft squint and relaxed ears), 3 sad (low gaze, ears angled slightly out); bottom row 4 annoyed/angry (lowered lids, ears angle slightly back, mouth closed, no aggression), 5 surprised (wider lids but same eye proportions, perked ears, tiny open mouth), 6 sleepy (heavy lids, relaxed ears). Maintain recognizable feline anatomy and restrained readable emotion, very simple shapes that can be layered and swapped in 2D animation. Clean genuine transparent alpha around each independent portrait, no panel backgrounds, no outer glow, no cast shadows, no panels, no letters, no text, no props, no ground or scenery.

### شیت حالت‌های صاحب پت

Use case: stylized-concept. Produce a six-expression head-and-shoulders character model sheet for the adult woman owner in a gentle 2D pet game. The screenshot is a face and styling reference only, with two views of the same person. The separate cartoon sprite is the existing game character reference. Use the same recognizable facial proportions, center-parted very dark long wavy hair, and soft mint button-front collared blouse. Use clean semi-realistic 2D animation art with restrained shading, clear eyelid, brow and mouth shapes, very simplified large hair locks and a crisp clean silhouette, easy to draw as interchangeable expression components. Exact layout three equal columns by two equal rows on a genuinely transparent wide canvas, six isolated evenly spaced versions of the same head and shoulders, same near-frontal camera, scale, head tilt, shoulder pose, position and lighting in every cell. Each bust has a generous transparent gutter, no overlaps, no clipping. Order left to right, visually, not Arabic reading direction: top row 1 neutral closed-mouth calm, 2 genuine happy smile, 3 clearly sad with brows drawn up and downturned mouth; bottom row 4 mildly angry with furrowed brows and pressed lips, 5 surprised with raised brows and small round mouth, 6 sleepy with half-lidded eyes and relaxed mouth. Make emotions visibly distinct at thumbnail scale, preserve identity and usual features. No labels, lettering, panels, chat UI, badges, phone, logos, decorations, shadows outside the cutout, or props.
## پرامپت‌های صحنهٔ غذا دادن

### پس‌زمینهٔ آشپزخونه

Use case: illustration-story. A single portrait game background plate for a quiet semi-realistic painted 2D virtual-pet game. A charming real home kitchen in very soft late-afternoon light, with muted sage shaker cabinets across the background, cream backsplash, a little warm oak counter, and a softly lit curtained window toward the upper left. Fixed camera at the eye level of someone sitting on the floor, near frontal view, gentle perspective. Restrained illustrated shading and clean shapes. Use a premium cohesive palette of pale sage, butter cream, honey oak and deep forest green as small accents. Broad unoccupied warm wooden floor, starting roughly halfway down the image, enough unobstructed space for a small cat on the left and a kneeling human on the right, with a credible shared floor line. Cabinet heights natural, blank central floor. Where the cat and woman will be placed, keep floor light and calm and leave out objects and rugs. 3:4 or 4:5 portrait composition suitable for a mobile playfield. Draw only the full-bleed room scenery. No people, no pets, no bowls, no lettering, no icons, no UI, no logo. The art should feel like a natural domestic space with a touch of warmth, not a toy room.

### ژست غذا دادن صاحب پت

Use case: stylized-concept. A single full-body transparent game sprite for a 2D pet game, based on the exact adult woman character in the supplied reference. Match her dark long wavy hair, face, mint button-front blouse, dark trousers and neutral shoes. New pose: facing screen-left in three-quarter profile, kneeling low on the floor with bent knees and feet behind to the right, a gentle slight smile and her gaze aimed down-left at a kitten that is offscreen. Her near forearm extends diagonally downward toward screen-left, and ends clearly in front of her shins in an open, upward, empty palm suitable to hold a small pet treat. Draw the other hand resting naturally on her knee. Natural anatomy, restrained semi-realistic 2D animation artwork, simplified outlines and smooth low-detail shading. All parts including the empty palm, knees, and shoes in frame, facing left, full-body centered cutout with a small margin. Genuine alpha transparency, no background, floor or cast shadow. The sprite contains only the woman. No cat, food, lettering, decorative marks, or props.

### تصویر سه خوراکی

Use case: stylized-concept. Create a single original inventory sprite atlas for a cozy mobile kitten feeding game. Exactly three separate, centered, large small-item illustrations in one horizontal row, equal cells, broad clean transparent gaps between: at left a small warm orange salmon-colored cubed cat treat with fine off-white striations; at center two overlapping golden tan chicken morsels in a simple organic chunky shape; at right one dark sage-green catnip biscuit, small neat round pill shape with one stamped leaf. Soft clean semi-realistic 2D painted game inventory art with subtle volume and readable silhouettes, same size and lighting angle, transparent genuine alpha. Each item must be visibly distinct by color and shape at 24px. No text, labels, dish, table, animals, people, packaging, marks, shadows outside the cutout, or decoration. No overlaps between the three cells. Wide landscape canvas.

## پرامپت‌های اصلاح حرکت غذا دادن

فریم‌های مرجع و ظرف‌ها با ابزار داخلی ImageGen ساخته شدند.

### فریم‌های راه رفتن

Stylized concept, animation-production sprite strip. The only visible kitten in the reference is the exact character seed. Make exactly FOUR finished full-body walking frames in one horizontal row, four equally sized slots across a wide LANDSCAPE transparent image, broad gutters, identical camera, character scale and ground baseline. Draw the same real-shaped cream kitten, olive eyes, three tan forehead marks, cinnamon-colored far ear and very distinctive cinnamon tail-tip. Near profile, three-quarter angle from the front showing both eyes where anatomically visible. It WALKS TO SCREEN RIGHT, nose points clearly right in each panel and tail is clearly BEHIND IT extending screen LEFT. The face is at the rightmost end of each silhouette. Grounded quadruped action, not a series of seated poses. Frames visually left-to-right: 1 right forepaw reaches forward, 2 weight moves onto that paw with other forepaw starting to lift, 3 left forepaw reaches forward, 4 weight moves onto that paw with other forepaw starting to lift. Four anatomically convincing small steps, same ground height, same scale, no issues with overlapped cells. Keep the kitten approximately the same head/body proportions and soft clean semi-realistic painted 2D game rendering as reference, no outline or color drift. Transparent alpha all around each cutout. No floor, items, text, scenery, background, boxes, white halos or contact shadows. Center each complete silhouette with body and tail entirely inside its fourth of the canvas.

### فریم‌های خم‌شدن و گاز زدن

Stylized concept, animation-production sprite strip. Use the exact cream kitten from the reference as the character design seed. Generate exactly FOUR full-body frames in one horizontal row of four equal slots on a landscape truly transparent canvas, broad transparent gaps. This is a textbook right-facing cat head-bend and nibble sequence, fixed ground anchor, same camera, scale and proportions. Show the cat on all four paws with tail extending behind it to the left, its nose at the RIGHT end of every silhouette. The feet stay planted throughout; the face, neck and head do the motion. Four beats visually left to right: 1 standing alert, all paws bearing weight, head up, looks right; 2 standing with neck stretching diagonally forward and down and bent front legs, nose half way to the ground; 3 distinctly lowered head, cat sniffs toward an imaginary hand held around one cat-paw's height off the ground in front of it, mouth closed, neck low, shoulders leaning, and hindquarters still up; 4 EXACT same low head pose, eye position, body pose, paws and nose location as frame 3, but mouth opens a few millimeters in a clear tiny nibble. Preserve cream coat, one cinnamon ear, three tan forehead marks, olive eyes and cinnamon tail tip in every frame. Clean semi-realistic painted 2D mobile-game art, same light, no landmarks, ground plane, shadows, props, bowls, food, lettering, panel borders, white halos or background. Make the chin lowering unmistakable while keeping the kitten real and cute. The cutouts are isolated within the four slots at full length, including tail and toes.

### ظرف‌های آب و غذا

Stylized concept. Create a pair of separately framed reusable food and water bowl prop sprites for a semi-realistic painted 2D game set in a cozy warm sage and wood home kitchen. One horizontal strip, exactly two equally sized cells, each prop centered in its own cell with generous transparent padding and no overlaps. On the LEFT one empty shallow matte ceramic pet FOOD bowl in warm ivory cream with a restrained terracotta rim and a visible interior. On the RIGHT one shallow sage glazed ceramic pet WATER bowl with a small amount of still, subtly reflective water inside. Low front 3/4 camera angle matching a viewpoint above a cat at floor level, not overhead; subtle natural shading, clean shapes, realistic ceramic materials, same scale and light coming from upper left. Both full cutouts connected only by the transparent canvas. Genuine clean transparent alpha, no surface, no shadows outside the bowl silhouettes, no labels, no logos, no letters, no white halo and no other objects.

### ژست پایین آوردن دست

Stylized concept, practical game sprite edit. Repose the exact adult illustrated woman from the reference, with the same long dark hair, face, mint blouse, charcoal trousers, sneakers, and quiet three-quarter angle facing screen LEFT. Single full-body kneeling pose; she has just leaned forward to offer a tiny kitten a bite almost at floor height. Most important geometry: the shoe soles, the bent knee and the open palm all share an almost identical horizontal baseline, with the palm only approximately two finger widths above the implied floor. Her extended hand is the leftmost part and near the bottom of the silhouette, held EMPTY, palm UP, slightly cupped, wrist in a mint cuff. It is not high in front of her waist. Her arm slopes from her shoulder down toward the floor and her torso gently leans forward, other hand supports her on her own knee. Keep exactly the same restrained semi-realistic painted 2D asset style and natural proportions. Fill a 1:1 composition with the entire woman and all limbs, no cropping. True transparent background with no outer shadows or glow, no objects, no cat, no food, no floor, no text.

## لایه‌های متحرک

تصاویر این مرحله با Google Flow (Nano Banana) ساخته شدند. مرجع روی زمینهٔ آبی خالص گذاشته شد و در هر پرامپت فقط یک بخش تغییر کرد تا خروجی با مرجع هم‌تراز بماند. الگوی پرامپت:

Edit the reference image. Keep this exact kitten pixel-aligned with the reference: same head position, ears, body, paws, tail, size, outline, colors and shading. Change only [the part]. Flat solid pure blue #0000FF background edge to edge, no shadow, no floor, no text.

فایل‌های اصلی در `layers-source` کنار هر کاراکتر هستند. اسکریپت‌های پوشهٔ `tools` زمینه را حذف و لایه‌ها را بسته‌بندی می‌کنند.
