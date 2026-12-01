# -*- coding: utf-8 -*-
"""Single source of truth for "Futoor Al Dhillain" (فطور الظلّين).
16:9 · 1920x1080 · 24 fps · 00:00-01:42 = 102 s = 2448 frames.
Every other production file (shot list, dialogue sheet, SRT, EDL, prompts,
preview animatic) is generated from this module by build.py.
"""

FPS = 24
DURATION = 102  # seconds

# ------------------------------------------------------------------ references
REFS = {
    "IMG_1708": ("IMG_1708_Fatfoot.png", "فَتْفوت — همستر ذهبي، بطن كريمي، قبعة شيف، منديل أحمر + مريول قمحي قصير برباط جانبي"),
    "IMG_1709": ("IMG_1709_Dana.png", "دانة — حجاب وردي غباري، فستان أخضر هادئ، مريول بيج بأثر دقيق"),
    "IMG_1710": ("IMG_1710_Um_Lin.png", "أمّ لين — عباية سوداء مطرزة، شال داكن بزهور بيج، سلة خضار (بدون الطفل)"),
    "IMG_1711": ("IMG_1711_Uncle_Hashem.png", "عمّ هاشم — ثوب أبيض، لحية رمادية، شماغ أحمر، عقال أسود، دلة وفناجين"),
    "IMG_1705": ("IMG_1705_Home_Flour_Packs.png", "العبوات المنزلية الثلاث: بُر · فاخر · المعجنات (من يسار المشاهد)"),
    "IMG_1704": ("IMG_1704_Company_Range.png", "تشكيلة الشركة — مرجع ثانوي فقط؛ لا أعلاف ولا أكياس تجارية في الموقع"),
}

CHARACTERS = [
    {"name": "فَتْفوت", "en": "Fatfoot", "ref": "IMG_1708", "role": "شيف همستر، فنان معتز بهيبته",
     "voice": "ممثل رجل بطبقة أعلى قليلًا وطبيعية — ممنوع رفع الطبقة آليًا",
     "lock": "قبعة شيف بيضاء · منديل أحمر معقود · مريول قمحي قصير جدًا برباط جانبي · عيون بنية كبيرة · شوارب تهتز مع الحركة"},
    {"name": "دانة", "en": "Dana", "ref": "IMG_1709", "role": "خبّازة سعودية، صاحبة حرفة وتحب اللعب",
     "voice": "امرأة شابة، لهجة حجازية خفيفة، ضحكة طبيعية",
     "lock": "حجاب وردي غباري · فستان أخضر هادئ (كمّ أخضر مميِّز في لقطات الظل) · مريول بيج بأثر دقيق · اليمنى تعمل واليسرى تثبّت الوعاء"},
    {"name": "عمّ هاشم", "en": "Uncle Hashem", "ref": "IMG_1711", "role": "صاحب المقهى، يتذوّق قبل الكلام",
     "voice": "رجل خمسيني، صوت دافئ أجش قليلًا",
     "lock": "ثوب أبيض بقلم في الجيب · لحية رمادية · شماغ أحمر · عقال أسود · دلة نحاسية وفناجين بقاعدة هندسية"},
    {"name": "أمّ لين", "en": "Um Lin", "ref": "IMG_1710", "role": "أول زبونة، من أهل الحارة",
     "voice": "امرأة أربعينية، نبرة واثقة ومحبّبة",
     "lock": "عباية سوداء مطرزة · شال داكن بزهور بيج · سلة خضار"},
    {"name": "الراوي", "en": "Narrator", "ref": "—", "role": "جملة المنتج فقط",
     "voice": "صوت رجل هادئ واثق، بلا مبالغة إعلانية", "lock": "—"},
]

FLOURS = {"بر": "دقيق بُر", "معجنات": "دقيق المعجنات", "فاخر": "دقيق فاخر", "الثلاثة": "الثلاثة", "—": "—"}

# ------------------------------------------------------------------ shots
# cam = (cx, cy, width) in panel pixels (panels are 834x469, 16:9); start -> end
S = []
def shot(**k): S.append(k)

shot(id="1.1", scene=1, title="الشقلبة", start=0, end=5, place="مخبز دانة — قبل فتح المقهى",
     chars=["دانة", "ظل فتفوت"], flour="—", refs=["IMG_1709", "IMG_1708"],
     lens="متوسطة 50mm — مستوى كتف دانة", light="فجر أزرق من الشباك + مصباح الرف خارج الكادر",
     action="كفّا الشيف العملاق في الظل تمرّان فوق خط البلاط، وذراعا دانة تجاريانهما، ثم تصير الحركة مبالغًا فيها فجأة. مصدر الظل خارج الكادر.",
     sfx="خشب يدور على خشب", panel="A2_S1_Rolling_Pin_Fall", cam=((640, 120, 380), (560, 170, 560)),
     prompt="Medium shot at Dana's shoulder height in a warm Jeddah bakery before dawn. On a matte ivory tiled wall, a giant shadow of a chef rolls dough with a rolling pin; Dana (dusty-pink hijab, calm green dress, flour-dusted beige apron) mirrors the shadow's arm moves with her own full-size rolling pin. The shadow's motion becomes suddenly exaggerated — it starts a somersault over the pin. The light source stays off-frame. Blue dawn light from the window, soft warm interior fill on faces.")
shot(id="1.2", scene=1, title="الشقلبة", start=5, end=10, place="مخبز دانة — رف فتفوت",
     chars=["فتفوت", "دانة"], flour="—", refs=["IMG_1708", "IMG_1709"],
     lens="قطع مطابق من دوران النشّابة إلى محورها الصغير — زاوية من مستوى الرف", light="مصباح مكتب معدني قديم بعاكس",
     action="نكشف فتفوت على رفّه أمام المصباح، عالقًا من مريوله بنشّابة مصغّرة ورجلاه في الهواء. يسوّي قبعته وهو ما يزال معلّقًا. تضع دانة نشّابتها وتضحك.",
     sfx="خبطة صغيرة جدًا مقارنة بحجم الظل، ثم ضحكة دانة", panel="A2_S1_Rolling_Pin_Fall", cam=((660, 260, 360), (417, 234, 834)),
     prompt="Match cut from the spinning shadow rolling pin to its tiny real axis: shelf-level reveal of Fatfoot, a golden hamster chef (white chef hat, red knotted neckerchief, very short wheat-coloured apron with side tie) hanging by his apron tie from a miniature rolling pin in front of an old metal desk lamp, feet in the air. Still dangling, he straightens his hat with dignity, whiskers trembling. Behind him Dana sets her rolling pin down and laughs, hand over mouth. Tiny thud sound.")
shot(id="2.1", scene=2, title="خانة واحدة", start=10, end=16, place="شباك يصل المخبز بالمقهى",
     chars=["عمّ هاشم", "دانة"], flour="—", refs=["IMG_1711", "IMG_1709"],
     lens="لقطة ثنائية عبر الشباك 35mm", light="ضوء الفجر يمر على خشب الروشان خلف المقهى",
     action="يفتح عمّ هاشم شباك التقديم، يضع فنجانه ذا القاعدة المنقوشة على الحافة، ويقلب لوحة الطباشير نحو دانة: تحت «فطور اليوم» خانة واحدة فارغة.",
     sfx="صرير الشباك · طقّة الفنجان على الخشب (يمين الكادر)", panel="A1_S2_Window_Hashem", cam=((300, 200, 600), (417, 234, 834)),
     prompt="Two-shot through a wooden serving hatch between a bakery and a Jeddah café. Uncle Hashem (white thobe, grey beard, red shemagh, black agal) opens the hatch, sets a small coffee cup with a raised geometric base on the sill (screen right) and turns a small chalkboard toward Dana. Board shows a title and one empty slot. Dawn light grazes carved roshan woodwork behind the café. Brass dallah on the counter.")
shot(id="2.2", scene=2, title="خانة واحدة", start=16, end=22, place="طاولة دانة",
     chars=["دانة", "عمّ هاشم"], flour="الثلاثة", refs=["IMG_1709", "IMG_1705"],
     lens="متوسطة — تتبع نظرة دانة", light="فجر يتحول إلى ضوء عسلي خفيف",
     action="عين دانة تمر على دقيق بُر ثم دقيق المعجنات ثم دقيق فاخر (واجهات IMG_1705). تسحب صحن تذوّق طويلًا فارغًا على الخشب إلى الشباك. يتركه هاشم منتظرًا.",
     sfx="انزلاق الصحن على الخشب · وقع الطبشور في حامله", panel="A1_S2_Window_Hashem", cam=((500, 200, 420), (380, 300, 500)),
     prompt="Dana's eyeline leads across three Modern Mills home flour packs standing on her wooden table — brown-panel 'Brown', blue-panel 'Superior', terracotta-panel 'Pastry' (exact front design from the reference, no invented lettering). She slides a long, empty speckled serving plate across the wood toward the hatch. Hashem leaves it waiting on the sill.")
shot(id="3.1", scene=3, title="قرص البُر", start=22, end=27, place="طاولة العجن أسفل رف فتفوت",
     chars=["دانة", "ظل فتفوت"], flour="بر", refs=["IMG_1709", "IMG_1705", "IMG_1708"],
     lens="من قبالة الكيس 50mm", light="ضوء صباح عسلي + مصباح الرف",
     action="ظل فتفوت يشير إلى البلاط فوق العبوة. دانة تمسك العبوة من الجنب فيبقى «دقيق بُر» مقروءًا ~ثانيتين، ثم تسكب في وعاء الميزان. قطع مطابق إلى العجين بعد الخلط.",
     sfx="خشخشة الكيس · انسكاب الدقيق", panel="A4_S3_Brown_Bread_Joy", cam=((150, 300, 300), (220, 280, 420)),
     prompt="Facing the pack: the hamster's shadow on the tiles points down at the 'Brown flour' pack. Dana grips the pack by its side so the front label stays fully readable for two seconds, paper creases away from the name, the bag's weight visible in her wrist, then pours into a bowl on a kitchen scale. Match cut to the same bowl with mixed brown dough.")
shot(id="3.2", scene=3, title="قرص البُر", start=27, end=35, place="بين المصباح والبلاط ثم الفرن",
     chars=["فتفوت", "دانة"], flour="بر", refs=["IMG_1708", "IMG_1709"],
     lens="جانبية من جهة المصباح — تثبيت علاقة المصباح/الرف/الجدار", light="مصباح الرف: الاقتراب يكبّر الظل والابتعاد يصغّره",
     action="فتفوت يباعد كفّيه ليريها حجم القرص؛ دانة تقلّد على مقاس الظل العملاق. تتسع عيناه فيبتعد عن المصباح نحو البلاط حتى يصغر الظل. تشكّل أقراصًا فردية. صينية نيئة تدخل الفرن ← أخرى تخرج. تفتح قرص العرض تحت إبهاميها: قشرة ولبّ بُر أسمر.",
     sfx="دفّتان خفيفتان بالكف · قشرة تنفتح", panel="A4_S3_Brown_Bread_Joy", cam=((500, 150, 600), (300, 360, 340)),
     prompt="Side angle from the lamp: Fatfoot spreads his paws to show the loaf size; Dana copies the giant shadow's span, making a huge loaf; his eyes widen and he steps back from the lamp toward the wall so his shadow shrinks to the true size. She shapes individual round brown loaves with two light pats. Time cut: raw tray into the oven, baked tray out. Close-up: she breaks one round loaf open with her thumbs — crust crackles, dense brown crumb.")
shot(id="4.1", scene=4, title="الهلال الشبعان", start=35, end=41, place="من الرف إلى الطاولة",
     chars=["ظل فتفوت", "دانة", "فتفوت"], flour="معجنات", refs=["IMG_1708", "IMG_1705", "IMG_1709"],
     lens="لقطة واحدة متصلة من الظل إلى الواجهة", light="عسلي",
     action="تبدأ على كفّي الظل تنطبقان كالهلال وتنتهي على «دقيق المعجنات» مقروءة. دانة ترفع الكيس قبل الإشارة؛ إصبع فتفوت يصل إلى مكانه الفارغ، ينظر إلى يده ويبتسم. نرى القياس.",
     sfx="خشخشة ورق · ضحكة مكتومة من فتفوت", panel="A3_S4_Cheese_Crescent", cam=((560, 170, 420), (505, 180, 300)),
     prompt="One continuous shot: starts on the shadow paws closing into a crescent, ends on the readable 'Pastry flour' pack. Dana lifts the pack before Fatfoot points; his tiny finger lands on the empty spot, he looks at his empty paw and smiles proudly. She measures flour into the bowl.")
shot(id="4.2", scene=4, title="الهلال الشبعان", start=41, end=50, place="طاولة العجن",
     chars=["دانة", "فتفوت"], flour="معجنات", refs=["IMG_1709", "IMG_1708"],
     lens="مقرّبة على اليدين والعجين", light="عسلي دافئ",
     action="مطابقة من دائرة الوعاء إلى دوائر العجين بعد الراحة والفرد. جبن في الدائرة، الطيّة الأولى تفشل والحشوة منتفخة؛ فتفوت ينفخ خدّيه رغمًا عنه. تخفف الحشوة وتقرص الهلال ثلاث مرات. قطع مطابق إلى هلال ذهبي بنفس الشقوق.",
     sfx="فرد العجين · ثلاث قرصات على الحافة · فراغ موسيقي قبل «أنا؟»", panel="A3_S4_Cheese_Crescent", cam=((417, 234, 834), (330, 380, 380)),
     prompt="Match cut from the round bowl to rested, rolled dough circles. Dana spoons white cheese in; first fold fails, the crescent gapes overstuffed. On the shelf Fatfoot involuntarily puffs his cheeks. She laughs, removes some filling, seals the crescent with exactly three pinches on the edge. Match cut to the same crescent baked golden with the same three pinch marks. Dough deforms softly under fingertips.")
shot(id="5.1", scene=5, title="انطفأ الشيف", start=50, end=55, place="بين الفرن والمصباح",
     chars=["دانة", "فتفوت"], flour="—", refs=["IMG_1709", "IMG_1708"],
     lens="جانبية: خط المصباح ← فتفوت ← البلاط", light="إضاءة المطبخ ثابتة؛ الصينية تحجب ضوء المصباح وحده",
     action="ترفع دانة صينية الفطائر الساخنة وتضعها على حامل التبريد العالي على مسار الضوء. حافة الصينية تمسح الظل تدريجيًا: القبعة ثم الكفّين.",
     sfx="الموسيقى تنسحب · ينقطع إيقاع الطي", panel="B2_S5_Oven_Tray", cam=((330, 190, 420), (417, 234, 834)),
     prompt="Side angle showing the lamp, Fatfoot and the tiled wall in one line. Dana, in a quilted oven mitt, places a hot tray of golden cheese crescents on a tall metal cooling rack that sits in the lamp's beam. The tray's edge gradually wipes away the shadow — first the chef-hat silhouette, then the paws. Room lighting stays unchanged; only the lamp is blocked.")
shot(id="5.2", scene=5, title="انطفأ الشيف", start=55, end=61, place="الحامل ← الشباك",
     chars=["دانة", "فتفوت (صوت)"], flour="—", refs=["IMG_1709"],
     lens="قريبة على القفاز ثم تحويل بؤري إلى الفنجان", light="ثابت",
     action="القفاز قرب الصينية؛ رنّة فنجان هاشم من جهة الشباك (يمين) تسحب البؤرة إلى الفنجان. بعد سؤال فتفوت تنزل يدها عن الحامل وتبحث بعينيها عن عبوة أخرى.",
     sfx="رنّة فنجان حقيقية — يمين الصورة، نفس جهة 2.1", panel="B2_S5_Oven_Tray", cam=((640, 290, 360), (180, 300, 400)),
     prompt="Close on the oven mitt reaching to move the tray; a real porcelain cup chimes from the hatch side (screen right, same side as before) and focus racks to Hashem's coffee cup on the sill. After Fatfoot's question from behind the tray, Dana lowers her hand from the rack and her eyes search for another flour pack.")
shot(id="6.1", scene=6, title="خَتْم دانة", start=61, end=67, place="طاولة دانة — بلا إشارة",
     chars=["دانة"], flour="فاخر", refs=["IMG_1709", "IMG_1705"],
     lens="متوسطة؛ الواجهة الأمامية مقروءة ثانيتين", light="عسلي",
     action="دانة تقرر قبل أن تنظر إلى الرف: تسحب «دقيق فاخر» بقرار واضح. تتبّع الدقيق إلى وعاء الزبدة والهيل؛ لفّة ملعقة تختصر الخلط.",
     sfx="خشخشة · ملعقة في وعاء", panel="B1_S6_Cup_Stamp", cam=((140, 200, 360), (300, 250, 560)),
     prompt="Dana decides before looking at the shelf: a deliberate pull of the 'Superior flour' pack, front label readable for two seconds. Follow the flour into a bowl of butter and green cardamom; one spoon turn compresses the mixing.")
shot(id="6.2", scene=6, title="خَتْم دانة", start=67, end=73, place="طاولة دانة",
     chars=["دانة"], flour="فاخر", refs=["IMG_1709"],
     lens="ماكرو على قاع الفنجان", light="عسلي جانبي يبرز النقش",
     action="قاع فنجان نظيف من طقم المقهى عليه وردة هندسية بارزة؛ تضغطه في مربع العجين وترفعه. الختم يتكرر على ثلاث قطع، كل ضغطة من يدها.",
     sfx="غمس طري مكتوم ×3 — نفس الصوت", panel="B1_S6_Cup_Stamp", cam=((470, 300, 380), (430, 330, 300)),
     prompt="Macro: the base of a clean café coffee cup with a raised geometric rosette. Dana presses it into a square of cardamom shortbread dough and lifts it, leaving a crisp flower imprint. Repeat on three consecutive squares, each press by her own hand, same soft muffled sound.")
shot(id="6.3", scene=6, title="خَتْم دانة", start=73, end=78, place="الحامل والرف",
     chars=["دانة", "فتفوت"], flour="فاخر", refs=["IMG_1709", "IMG_1708"],
     lens="قطع مطابق نيّئ ← مخبوز", light="يعود ضوء المصباح",
     action="قطع مطابق من نقش نيّئ إلى نقش ذهبي. تزيح دانة صينية الفطائر الباردة عن الحامل فيعود الظل. تضع بسكوتة في صحن فتفوت الصغير على رفه وتحتفظ بالصحن الكبير للمقهى.",
     sfx="عودة نغمة العود", panel="B1_S6_Cup_Stamp", cam=((360, 370, 320), (417, 234, 834)),
     prompt="Match cut raw imprint to the same imprint baked golden. Dana lifts the cooled crescent tray off the rack — the lamp beam returns and Fatfoot's shadow reappears, seeing her hold the first cookie. She places one cookie on Fatfoot's tiny plate on his shelf and keeps the long plate for the café.")
shot(id="7.1", scene=7, title="الفطور اللي فاز", start=78, end=85, place="شباك التقديم",
     chars=["عمّ هاشم", "أمّ لين", "فتفوت"], flour="الثلاثة", refs=["IMG_1711", "IMG_1710", "IMG_1708"],
     lens="مستوى الصحن — مقرّبات طعام", light="صباح عسلي كامل",
     action="هاشم يتذوق قرص البُر وحده؛ يقسم فطيرة الجبن مع أمّ لين فيظهر الجبن؛ يكسر بسكوتة الهيل قرب الفنجان فيسقط فتات في صحنه. في العمق فتفوت يلتقط فتات بسكوتته من منديله.",
     sfx="الموسيقى صامتة — قشرة · انفصال الفطيرة · كسرة بسكوت", panel="B4_S7_Hashem_Serves", cam=((400, 300, 360), (420, 260, 560)),
     prompt="Plate-level food close-ups at the hatch: Hashem tastes the brown loaf alone, chewing before speaking; he splits a cheese crescent with Um Lin (black embroidered abaya, dark floral shawl, vegetable basket) revealing stretchy white cheese; he snaps a cardamom cookie by his coffee cup, crumbs fall into the saucer. Deep background: Fatfoot on his shelf nibbling crumbs from his own cookie off his neckerchief. Food fills the frame.")
shot(id="7.2", scene=7, title="الفطور اللي فاز", start=85, end=90, place="الشباك + البلاط في الخلفية",
     chars=["دانة", "عمّ هاشم"], flour="الثلاثة", refs=["IMG_1709", "IMG_1711", "IMG_1708"],
     lens="قريبة على وجه دانة ← يد هاشم", light="المصباح في الخلفية",
     action="سؤال على وجه دانة، ثم يد هاشم تجمع القرص والهلال والبسكوتة في صحن واحد. على البلاط خلف دانة يلتقي ظل كفّها بكف فتفوت. تنسحب نظرة هاشم من الصحن إلى الظلّين.",
     sfx="—", panel="B4_S7_Hashem_Serves", cam=((420, 280, 420), (520, 140, 340)),
     prompt="Close on Dana's questioning face, then Hashem's hand gathering one brown loaf, one cheese crescent and one stamped cookie onto a single plate. On the tiles behind Dana her hand's shadow (green sleeve) meets Fatfoot's tiny furry paw's shadow — a high five. Hashem's gaze drifts from the plate to the two shadows.")
shot(id="7.3", scene=7, title="الفطور اللي فاز", start=90, end=94, place="لوح الطباشير + أمّ لين",
     chars=["عمّ هاشم", "أمّ لين"], flour="—", refs=["IMG_1711", "IMG_1710"],
     lens="مقرّبة على الطبشور ثم متوسطة لأمّ لين", light="صباح",
     action="طرف الطبشور يمر على آخر حرف فتنكشف الخانة: «فطور الظلّين». ترفع أمّ لين إصبعين وتطلب صحنين ووجهها مرئي.",
     sfx="جرّة الطبشور الأخيرة", panel="B4_S7_Hashem_Serves", cam=((700, 90, 260), (620, 260, 600)),
     prompt="Chalk tip finishes the last letter; the slot under the board title now reads the dish name (Arabic overlay added in compositing, not generated). Um Lin raises two fingers, face clearly visible, ordering two plates.")
shot(id="8.1", scene=8, title="لكلّ وصفة دقيقها", start=94, end=98, place="طاولة المخبز — لقطة المنتج",
     chars=["دانة", "فتفوت"], flour="الثلاثة", refs=["IMG_1705", "IMG_1708"],
     lens="أمامية مستوية 50mm", light="صباح جانبي، ورق العبوات مطفأ",
     action="من يسار المشاهد: دقيق بُر + قرص، دقيق فاخر + بسكوت، دقيق المعجنات + هلال. دانة تضع صحن التذوق الطويل لتكتمل الأزواج. فتفوت ينحني بقبعته في مساحة علوية بعيدة عن الشعار.",
     sfx="دقّتا الكف تعودان فوق نغمة عود", panel="B3_S8_Product_Pairs", cam=((417, 260, 700), (417, 234, 834)),
     prompt="Frontal product shot: three Modern Mills home packs left to right Brown, Superior, Pastry, each with its matching bake in front on a long plate — brown loaf, stamped cardamom cookie, cheese crescent. Matte paper, side morning light, plate rim below the labels. Fatfoot bows with his hat on his shelf in upper negative space; hat shadow never crosses a pack.")
shot(id="8.2", scene=8, title="لكلّ وصفة دقيقها", start=98, end=102, place="القفلة",
     chars=["الراوي"], flour="الثلاثة", refs=["IMG_1705"],
     lens="ثابت 4 ثوانٍ", light="ثابت",
     action="استقرار كامل لأربع ثوانٍ، أسماء المنتجات مقروءة، والعبارة «لكلّ وصفة دقيقها.» في مساحة سالبة.",
     sfx="نهاية جملة العود + وقت لقراءة الأسماء", panel="B3_S8_Product_Pairs", cam=((417, 234, 834), (417, 234, 834)),
     prompt="Locked-off 4-second hold of the product line-up. Tagline added in compositing only.")

# ------------------------------------------------------------------ dialogue
# (shot, start_s, end_s, speaker, line)
DIALOGUE = [
    ("1.1", 3.0, 4.8, "دانة", "حتى هذي أسوّيها؟"),
    ("1.2", 6.4, 7.8, "فَتْفوت", "هذي شقلبة!"),
    ("2.1", 11.0, 15.6, "عمّ هاشم", "باقي خانة وحدة في لوحة الفطور. إيش نكتب يا دانة؟"),
    ("2.2", 18.4, 21.2, "دانة", "ذوق الثلاثة… وبعدين اختار."),
    ("3.2", 28.4, 30.0, "فَتْفوت", "على قدّ كفّي."),
    ("3.2", 30.8, 32.6, "دانة", "أيّ كفّ فيهم؟"),
    ("4.2", 44.4, 46.0, "دانة", "أظنّك شبعت."),
    ("4.2", 47.0, 47.9, "فَتْفوت", "أنا؟"),
    ("5.2", 56.0, 56.9, "دانة", "فَتْفوت؟"),
    ("5.2", 57.4, 60.2, "فَتْفوت", "مع قهوتك إنتِ… إيش تحبّين؟"),
    ("6.1", 62.0, 66.4, "دانة", "بسكوت هيل. بس أبغى كل حبّة عليها خَتْم المقهى."),
    ("6.3", 73.6, 75.2, "فَتْفوت", "هذي ما علّمتك إيّاها."),
    ("6.3", 75.8, 77.6, "دانة", "ذوقها وبعدين احكم."),
    ("7.2", 85.3, 87.0, "دانة", "ها… أيّ واحد نكتب؟"),
    ("7.2", 87.5, 89.6, "عمّ هاشم", "مين قال لازم أفرّقهم؟"),
    ("7.3", 91.8, 93.6, "أمّ لين", "أجل لي صحنين."),
    ("8.2", 98.3, 101.3, "الراوي", "المطاحن الحديثة. لكلّ وصفة دقيقها."),
]

# ------------------------------------------------------------------ temp sound map (seconds)
SFX = [
    (5.4, "wood_roll"), (7.0, "tiny_thud"), (8.0, "laugh_marker"),
    (12.2, "cup_tap"), (21.0, "chalk_tap"),
    (23.0, "paper"), (29.0, "pat"), (29.35, "pat"), (34.0, "crust"),
    (36.5, "paper"), (42.5, "roll"), (48.2, "pinch"), (48.6, "pinch"), (49.0, "pinch"),
    (57.0, "cup_ding"),
    (61.8, "paper"), (68.0, "stamp"), (69.7, "stamp"), (71.4, "stamp"),
    (79.6, "crust"), (81.4, "tear"), (83.4, "snap"),
    (90.2, "chalk_scratch"),
    (94.8, "pat"), (95.15, "pat"),
]
MUSIC_OFF = [(50.0, 61.0), (78.0, 85.0)]  # music pulled out: shadow blocked + tasting
