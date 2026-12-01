# -*- coding: utf-8 -*-
"""Single source of truth for "Futoor Al Dhillain" (فطور الظلّين) — v2 (approved concept).
Theme: «أوّل كان زمان… الحين حديث» — shadow-theatre comedy, the product drives every choice.
16:9 · 1920x1080 · 24 fps · 00:00-01:48 = 108 s = 2592 frames.
Every other production file is generated from this module by build.py / runway_make.py.
"""

FPS = 24
DURATION = 108

REFS = {
    "IMG_1708": ("IMG_1708_Fatfoot.png", "فَتْفوت — همستر ذهبي، بطن كريمي، قبعة شيف، منديل أحمر + مريول قمحي قصير برباط جانبي"),
    "IMG_1709": ("IMG_1709_Dana.png", "دانة — حجاب وردي غباري، فستان أخضر هادئ، مريول بيج بأثر دقيق"),
    "IMG_1710": ("IMG_1710_Um_Lin.png", "أمّ لين — عباية سوداء مطرزة، شال داكن بزهور بيج، سلة خضار (بدون الطفل)"),
    "IMG_1711": ("IMG_1711_Uncle_Hashem.png", "عمّ هاشم — ثوب أبيض، لحية رمادية، شماغ أحمر، عقال أسود، دلة وفناجين"),
    "IMG_1705": ("IMG_1705_Home_Flour_Packs.png", "العبوات المنزلية الثلاث: بُر · فاخر · المعجنات (من يسار المشاهد)"),
    "IMG_1704": ("IMG_1704_Company_Range.png", "تشكيلة الشركة — مرجع ثانوي فقط؛ لا أعلاف ولا أكياس تجارية في الموقع"),
    "SET_A2": ("../01_Storyboard/panels/A2_S1_Rolling_Pin_Fall.png", "مرجع ديكور المخبز: الرف، المصباح، البلاط، الفرن"),
    "SET_A1": ("../01_Storyboard/panels/A1_S2_Window_Hashem.png", "مرجع ديكور شباك التقديم والمقهى"),
}

CHARACTERS = [
    {"name": "فَتْفوت", "en": "Fatfoot", "ref": "IMG_1708", "role": "شيف همستر «حديث»، فنان معتز بهيبته، يمثّل بظله",
     "voice": "ممثل رجل بطبقة أعلى قليلًا وطبيعية — ممنوع رفع الطبقة آليًا",
     "lock": "قبعة شيف بيضاء · منديل أحمر معقود · مريول قمحي قصير جدًا برباط جانبي · عيون بنية كبيرة · شوارب تهتز مع الحركة"},
    {"name": "دانة", "en": "Dana", "ref": "IMG_1709", "role": "خبّازة سعودية تبدأ بأدوات جدّتها وتنتهي صاحبة قرار «حديث»",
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

# ---------------------------------------------------------------- shared look (English, for generators)
LOOK = ("Stylized 3D animated family feature, soft rounded forms, groomed fur, painted fabrics, warm cinematic light. "
        "A small Jeddah bakery joined to a cafe by a carved wooden serving hatch: wooden worktable dusted with flour, "
        "matte ivory square-tiled wall, stone bread oven on the right, carved wooden roshan window on the left. High on the "
        "wall a narrow wooden shelf holds an old metal desk lamp at its right end; the lamp throws one crisp shadow on the tiles.")
DANA = "Dana, a young Saudi baker in a dusty-pink hijab, light sage-green long dress and beige flour-dusted apron"
FAT = ("Fatfoot, a tiny chubby golden hamster chef with cream belly, white chef hat, red knotted neckerchief and a very "
       "short wheat-coloured apron")
HASH = "Uncle Hashem, a warm cafe owner in his fifties with grey beard, white thobe, red-white shemagh and black agal"
UML = "Um Lin, a neighbourhood woman in her forties in a black embroidered abaya and dark shawl with beige flowers"
PACKS = ("the three Modern Mills home flour packs exactly as in the reference: white paper bags with gold wheat logo, "
         "left to right Brown (brown panel), Superior (blue panel), Pastry (terracotta panel)")

S = []
def shot(**k): S.append(k)

# ============================================================ SCENE 1 — الشقلبة
shot(id="1.1", scene=1, title="الشقلبة", start=0, end=5, place="مخبز دانة — فجر",
     chars=["دانة", "ظل فتفوت"], flour="—", refs=["IMG_1709", "IMG_1708", "SET_A2"],
     lens="متوسطة 50mm — مستوى كتف دانة", light="فجر أزرق + شعاع المصباح خارج الكادر",
     action="ظل شيف ضخم بقبعة طويلة يفرد العجين على البلاط، ودانة تقلّده حركة بحركة. فجأة الظل يتشقلب فوق النشّابة؛ دانة تتوقف وتقاطع ذراعيها.",
     sfx="خشب يدور على خشب", panel="A2_S1_Rolling_Pin_Fall", cam=((640, 120, 380), (560, 170, 560)),
     key=f"{LOOK} Pale blue dawn. Medium shot at shoulder height: {DANA} stands at the worktable on the left rolling dough, facing the tiled wall where a huge shadow of a chef in a tall chef hat rolls dough with a long rolling pin. The lamp is out of frame. No text.",
     prompt="The giant chef shadow on the tiles rolls dough; Dana copies each stroke with her rolling pin. Suddenly the dark silhouette on the wall rotates head-over-heels in one full flip over its shadow rolling pin, then lands upright; it stays a flat shadow the whole time. Dana stops mid-move, crosses her arms and raises an eyebrow. Locked-off camera. Dana says in light Saudi Hijazi Arabic, amused: \"حتى هذي أسوّيها؟\" Sound: wood rolling on wood, soft playful oud.")
shot(id="1.2", scene=1, title="الشقلبة", start=5, end=10, place="رف فتفوت",
     chars=["فتفوت", "دانة"], flour="—", refs=["IMG_1708", "SET_A2"],
     lens="مستوى الرف — دفع بطيء", light="مصباح الرف الدافئ",
     action="نكشف فتفوت الصغير معلّقًا من رباط مريوله بنشّابة مصغّرة أمام المصباح، رجلاه في الهواء. يعدّل قبعته بكبرياء وهو معلّق.",
     sfx="خبطة صغيرة جدًا · ضحكة دانة", panel="A2_S1_Rolling_Pin_Fall", cam=((660, 260, 360), (417, 234, 834)),
     key=f"{LOOK} Shelf-level medium close-up: {FAT} hangs in mid-air below the shelf edge, gripping nothing: the back tie of his tiny apron is caught on the handle of a miniature rolling pin lying on the shelf, so he dangles with his feet kicking, right in front of the glowing old desk lamp; his big shadow on the tiles behind. The shelf holds only the lamp, the miniature rolling pin and a small plant. No text.",
     prompt="Slow push-in. The tiny hamster chef dangles from his apron tie, little feet kicking; with great dignity he straightens his chef hat while still hanging, then unhooks himself and lands on the shelf with a tiny bump. He says proudly in Arabic, a slightly high natural male voice: \"هذي شقلبة… حديثة!\" Off-screen a young woman laughs. Sound: tiny bump, playful oud pluck.")

# ============================================================ SCENE 2 — العلبة الفاضية
shot(id="2.1", scene=2, title="العلبة الفاضية", start=10, end=16, place="شباك المقهى",
     chars=["عمّ هاشم", "دانة"], flour="—", refs=["IMG_1711", "IMG_1709", "SET_A1"],
     lens="ثنائية عبر الشباك 35mm", light="فجر على خشب الروشان",
     action="هاشم يفتح الشباك، يضع فنجانه ذا القاعدة الهندسية على الحافة (يمين)، ويقلب لوح الطباشير: عنوان وخانة فارغة.",
     sfx="صرير الشباك · طقّة الفنجان يمينًا", panel="A1_S2_Window_Hashem", cam=((300, 200, 600), (417, 234, 834)),
     key=f"{LOOK} Two-shot through the carved wooden serving hatch: {HASH} alone, seen from inside the bakery through the open carved wooden serving hatch, standing on the cafe side behind the sill, holding up a small chalkboard with one empty chalk-drawn box and no writing; a small white coffee cup with a raised geometric base on the sill at right; brass dallah. Dawn light on roshan woodwork and palms behind him. Only Hashem is in frame. No text.",
     prompt="Uncle Hashem sets his coffee cup on the sill, turns the small chalkboard toward Dana and smiles. Slow push-in. He says warmly in Saudi Hijazi Arabic: \"باقي خانة وحدة في لوحة الفطور… إيش نكتب يا دانة؟\" Sound: wooden shutter creak, cup tapped on wood, quiet morning cafe.")
shot(id="2.2", scene=2, title="العلبة الفاضية", start=16, end=22, place="رف دانة العلوي",
     chars=["دانة", "ظل فتفوت"], flour="—", refs=["IMG_1709", "IMG_1708", "SET_A2"],
     lens="متوسطة — الظل في الخلفية", light="مصباح الرف",
     action="دانة تنزل علبة جدّتها الصفيح القديمة (بلا اسم) وتهزّها: «تِنّ» فاضية. ظل فتفوت يتحول لجدّة محنية على عصا تمشي ببطء؛ دانة تضحك. الظل يرجع شيفًا ويهز إصبعه.",
     sfx="رنّة صفيح فاضي · ضحكة · خطوات عصا مضحكة", panel="A4_S3_Brown_Bread_Joy", cam=((500, 150, 600), (300, 360, 340)),
     key=f"{LOOK} Medium shot: {DANA} holds up an old dented tin flour canister with no label, shaking it, puzzled. On the tiles behind her the lamp casts a shadow of a little hunched grandmother leaning on a cane. No text, no logos on the tin.",
     prompt="Dana shakes the old tin: it is empty, a hollow clank. The shadow on the wall behind her hobbles like a hunched grandmother with a cane; Dana bursts out laughing. Then the shadow straightens back into a chef and wags one huge finger. Locked-off camera. A small proud male voice says in Saudi Arabic: \"أوّل… كان زمان.\" Sound: hollow tin clank, comic cane taps, laughter.")
shot(id="2.3", scene=2, title="العلبة الفاضية", start=22, end=28, place="الطاولة والعبوات",
     chars=["فتفوت", "دانة"], flour="الثلاثة", refs=["IMG_1708", "IMG_1705", "IMG_1709"],
     lens="من الرف نحو الطاولة", light="المصباح يلف فيضيء العبوات",
     action="فتفوت يلفّ رأس المصباح بكلتا يديه؛ بقعة الضوء تنزلق على الطاولة وتستقر على العبوات الثلاث، وظل إصبعه العملاق يرسم سهمًا فوقها.",
     sfx="صرير مفصل المصباح · نغمة عود صاعدة", panel="A1_S2_Window_Hashem", cam=((500, 200, 420), (380, 300, 500)),
     key=f"{LOOK} On the worktable stand {PACKS}, lit by a warm spotlight from the desk lamp above; on the tiles behind them the giant shadow of a hamster chef's finger points down at them. {DANA} looks at them in wonder. Pack fronts fully visible and unobstructed.",
     prompt="On the shelf the tiny hamster chef swivels the desk lamp with both paws; the warm spotlight glides across the table and lands on the three flour packs, while his giant shadow finger points at them like an arrow. Dana's eyes widen. Camera slowly tilts down to the packs. The small male voice says in Saudi Arabic: \"الحين؟ حديث!\" Sound: squeaky lamp hinge, rising oud phrase.")

# ============================================================ SCENE 3 — قرص البُر
shot(id="3.1", scene=3, title="قرص البُر", start=28, end=33, place="طاولة العجن",
     chars=["دانة", "ظل فتفوت"], flour="بر", refs=["IMG_1709", "IMG_1705", "IMG_1708"],
     lens="من قبالة الكيس 50mm", light="ضوء صباح عسلي",
     action="دانة تمد يدها للمنخل القديم؛ إصبع الظل العملاق يهتز «لا». تسحب «دقيق بُر» من الجنب (الاسم مقروء ~ثانيتين) وتسكب في وعاء الميزان.",
     sfx="هزّة «لا» صوتية مضحكة · خشخشة الكيس · انسكاب", panel="A4_S3_Brown_Bread_Joy", cam=((150, 300, 300), (220, 280, 420)),
     key=f"{LOOK} Early honey light. Medium shot: {DANA} at the worktable reaches toward an old wooden sieve; on the wall behind, a giant shadow finger wags 'no'. Beside her stands the Modern Mills Brown flour pack (white bag, gold wheat logo, brown front panel), front fully visible.",
     prompt="Dana reaches for the old sieve; the giant shadow finger wags no-no on the wall. She pulls her hand back, picks up the Modern Mills Brown flour pack by its side keeping the front label facing camera for two seconds, and pours flour into a bowl on a kitchen scale. Locked-off. Sound: comic 'tsk' pluck, paper rustle, flour pour.")
shot(id="3.2", scene=3, title="قرص البُر", start=33, end=41, place="المصباح ← البلاط ← الفرن",
     chars=["فتفوت", "دانة"], flour="بر", refs=["IMG_1708", "IMG_1709"],
     lens="جانبية من جهة المصباح", light="القرب من المصباح يكبّر الظل",
     action="فتفوت يباعد كفّيه ليريها حجم القرص؛ دانة تقلّد مقاس الظل العملاق فيطلع قرص ضخم. تتسع عيناه فيبتعد عن المصباح حتى يصغر الظل. قطع زمني: صينية أقراص بُر سمراء تخرج من الفرن، وتفتح دانة قرصًا تحت إبهاميها.",
     sfx="دفّتان بالكف · قشرة تنفتح", panel="A4_S3_Brown_Bread_Joy", cam=((500, 150, 600), (300, 360, 340)),
     key=f"{LOOK} Side view: {FAT} on the shelf near the lamp spreads his paws wide; his shadow paws on the tiles are enormous. Below, {DANA} shapes a ridiculously huge round of brown dough to match the shadow. No text.",
     prompt="The hamster chef shows the loaf size with his paws; Dana copies the giant shadow and makes a huge loaf. His eyes widen; he steps back from the lamp toward the wall and the shadow shrinks to a small loaf size. Dana laughs and shapes small round brown loaves with two light pats. Fatfoot says: \"على قدّ كفّي.\" Dana, eyes on the shadow: \"أيّ كفّ فيهم؟\" Locked-off. Sound: two soft pats.")

# ============================================================ SCENE 4 — الهلال
shot(id="4.1", scene=4, title="الهلال", start=41, end=47, place="الطاولة والرف",
     chars=["دانة", "فتفوت"], flour="معجنات", refs=["IMG_1709", "IMG_1708", "IMG_1705"],
     lens="متوسطة", light="عسلي",
     action="دانة تمد يدها للملعقة الخشب المتشققة، ثم توقف وتهز إصبعها هي «لا» للملعقة. ظل فتفوت يتجمد في منتصف الهزّة ثم يصفّق مبهورًا. تسحب «دقيق المعجنات».",
     sfx="تصفيق ظل صغير · خشخشة", panel="A3_S4_Cheese_Crescent", cam=((560, 170, 420), (505, 180, 300)),
     key=f"{LOOK} Honey morning. {DANA} wags her own finger 'no' at an old cracked wooden spoon in her hand, smirking; on the tiles behind her the hamster chef's shadow is frozen mid finger-wag. The Modern Mills Pastry flour pack (terracotta front panel) stands beside her, front fully visible.",
     prompt="Dana puts down the cracked wooden spoon and wags her own finger 'no' before the shadow can. The shadow freezes mid-wag, then claps its paws, impressed. On the shelf the tiny hamster chef claps too. Dana lifts the Pastry flour pack, front facing camera, and measures it into a bowl. Locked-off. Sound: tiny applause, paper rustle, a cheeky oud pluck.")
shot(id="4.2", scene=4, title="الهلال", start=47, end=56, place="طاولة العجن",
     chars=["دانة", "فتفوت"], flour="معجنات", refs=["IMG_1709", "IMG_1708"],
     lens="مقرّبة على اليدين", light="عسلي دافئ",
     action="دوائر عجين، جبن أبيض، طيّة أولى منتفخة لا تنغلق؛ فتفوت ينفخ خدّيه رغمًا عنه. دانة تضحك، تخفف الحشوة وتقرص الحافة ثلاث قرصات. قطع مطابق إلى هلال ذهبي بالقرصات نفسها.",
     sfx="فرد العجين · ثلاث قرصات · فراغ موسيقي قبل «أنا؟»", panel="A3_S4_Cheese_Crescent", cam=((417, 234, 834), (330, 380, 380)),
     key=f"{LOOK} Close shot: {DANA}'s hands try to fold an overstuffed dough crescent with white cheese bulging out; behind on the shelf {FAT} has his cheeks comically puffed out. No text.",
     prompt="The overstuffed crescent gapes open; the hamster chef puffs his cheeks without meaning to. Dana says, laughing: \"أظنّك شبعت.\" A beat of silence, then he says with puffed cheeks: \"أنا؟\" She removes some cheese and seals the crescent edge with exactly three pinches. Slow push-in on the hands. Sound: soft dough, three pinches.")

# ============================================================ SCENE 5 — انطفأ الشيف
shot(id="5.1", scene=5, title="انطفأ الشيف", start=56, end=61, place="الحامل بين المصباح والبلاط",
     chars=["دانة", "فتفوت"], flour="—", refs=["IMG_1709", "IMG_1708"],
     lens="جانبية: مصباح ← فتفوت ← بلاط", light="الصينية تحجب المصباح وحده",
     action="دانة بقفاز الفرن تضع صينية الهلالات الذهبية على حامل تبريد عالٍ في مسار الضوء؛ حافة الصينية تمسح الظل تدريجيًا: القبعة ثم الكفّين.",
     sfx="الموسيقى تنسحب", panel="B2_S5_Oven_Tray", cam=((330, 190, 420), (417, 234, 834)),
     key=f"{LOOK} Side view: {DANA} in a quilted oven mitt lifts a tray of golden cheese crescents onto a tall metal cooling rack placed between the shelf lamp and the tiled wall; the hamster chef's shadow is half covered by the tray's dark rectangle. No text.",
     prompt="Dana slides the hot tray onto the tall rack; the tray's edge slowly wipes the chef shadow off the wall, hat first, then paws, until the wall is plain. The room light stays the same. Locked-off. The music fades to silence; only a soft oven hum.")
shot(id="5.2", scene=5, title="انطفأ الشيف", start=61, end=67, place="الحامل ← الشباك",
     chars=["دانة", "فتفوت (صوت)"], flour="—", refs=["IMG_1709", "SET_A1"],
     lens="قريبة على القفاز ثم تحويل بؤري", light="ثابت",
     action="رنّة فنجان هاشم يمين الصورة؛ البؤرة تنتقل إلى الفنجان. بعد سؤال فتفوت تنزل يدها وتبحث بعينيها عن عبوة.",
     sfx="رنّة فنجان حقيقية — يمين", panel="B2_S5_Oven_Tray", cam=((640, 290, 360), (180, 300, 400)),
     key=f"{LOOK} Close shot of {DANA} in an oven mitt near the cooling tray, turning her head toward the serving hatch at screen right where a small white coffee cup sits on the sill. No text.",
     prompt="A porcelain cup chimes from the hatch at screen right; focus racks to the coffee cup. Dana calls: \"فتفوت؟\" From behind the tray the small male voice asks gently: \"مع قهوتك إنتِ… إيش تحبّين؟\" Dana lowers her hand and her eyes search the table. Sound: real cup chime from the right, silence otherwise.")

# ============================================================ SCENE 6 — ختم دانة
shot(id="6.1", scene=6, title="ختم دانة", start=67, end=73, place="طاولة دانة — بلا إشارة",
     chars=["دانة"], flour="فاخر", refs=["IMG_1709", "IMG_1705"],
     lens="متوسطة؛ الواجهة مقروءة ثانيتين", light="عسلي",
     action="دانة تسحب «دقيق فاخر» بقرار واضح دون أن تنظر للرف، والدقيق يدخل وعاء الزبدة والهيل.",
     sfx="خشخشة · ملعقة في وعاء", panel="B1_S6_Cup_Stamp", cam=((140, 200, 360), (300, 250, 560)),
     key=f"{LOOK} {DANA} confidently pulls the Modern Mills Superior flour pack (white bag, gold wheat logo, blue front panel) toward a bowl of butter and green cardamom pods, front label fully visible. No other text.",
     prompt="Dana decides on her own, without looking at the shelf: she pulls the Superior flour pack forward, label facing camera for two seconds, and pours it into the bowl of butter and cardamom; one spoon turn. She says with a smile: \"بسكوت هيل… عليه ختم المقهى.\" Locked-off. Sound: paper rustle, spoon in bowl.")
shot(id="6.2", scene=6, title="ختم دانة", start=73, end=79, place="طاولة دانة",
     chars=["دانة"], flour="فاخر", refs=["IMG_1709"],
     lens="ماكرو", light="عسلي جانبي",
     action="قاع فنجان نظيف بوردة هندسية بارزة يُضغط في مربع العجين ويُرفع — ثلاث مرات على ثلاث قطع.",
     sfx="غمس طري مكتوم ×3", panel="B1_S6_Cup_Stamp", cam=((470, 300, 380), (430, 330, 300)),
     key=f"{LOOK} Macro: a hand presses the base of a clean white coffee cup with a raised geometric rosette into a square of pale cardamom shortbread dough; two stamped squares beside it show the flower imprint. No text.",
     prompt="Macro. Dana presses the cup base into the dough square and lifts it, revealing a crisp rosette imprint; she repeats on the next square, and the next: three presses, same soft muffled sound. Slow slide along the row.")
shot(id="6.3", scene=6, title="ختم دانة", start=79, end=84, place="الحامل والرف",
     chars=["دانة", "فتفوت"], flour="فاخر", refs=["IMG_1709", "IMG_1708"],
     lens="قطع مطابق نيّئ ← مخبوز", light="يعود ضوء المصباح",
     action="البسكوت ذهبي بعد الخَبز. دانة تزيح الصينية الباردة فيعود الظل ويرى البسكوت. فتفوت مذهول؛ دانة تميّل رأسها مثل حركة الشيف.",
     sfx="عودة نغمة العود", panel="B1_S6_Cup_Stamp", cam=((360, 370, 320), (417, 234, 834)),
     key=f"{LOOK} {DANA} holds up a golden baked square cookie stamped with a flower; behind her the hamster chef's shadow has returned on the tiles, leaning in amazed; on the shelf {FAT} stares. No text.",
     prompt="Dana lifts the cooled tray away; the lamp beam returns and the chef shadow reappears, staring at her stamped cookie. He says, impressed: \"هذي ما علّمتك إيّاها.\" Dana tilts her head exactly like the chef does and answers: \"هذي… حديثة.\" She places one cookie on his tiny plate on the shelf. Locked-off. Sound: oud returns.")

# ============================================================ SCENE 7 — الفطور
shot(id="7.1", scene=7, title="الفطور", start=84, end=91, place="شباك التقديم",
     chars=["عمّ هاشم", "أمّ لين", "فتفوت"], flour="الثلاثة", refs=["IMG_1711", "IMG_1710", "SET_A1"],
     lens="مستوى الصحن", light="صباح عسلي كامل",
     action="هاشم يتذوّق قرص البُر بصمت، يقسم الهلال مع أمّ لين فيظهر الجبن، يكسر بسكوتة الهيل قرب الفنجان.",
     sfx="الموسيقى صامتة — قشرة · انفصال الفطيرة · كسرة", panel="B4_S7_Hashem_Serves", cam=((400, 300, 360), (420, 260, 560)),
     key=f"{LOOK} Full honey morning at the serving hatch: {HASH} holds a long plate with a round brown loaf, a golden cheese crescent and a flower-stamped cardamom cookie; beside him {UML} leans in. Brass dallah and cups on the sill. No text.",
     prompt="Plate-level food close-ups, no music: Hashem breaks the brown loaf and chews silently; he splits the cheese crescent with Um Lin, white cheese stretching; he snaps the cardamom cookie by his cup, crumbs fall into the saucer. They chew, eyes closing. Slow push-in. Sound: crust crackle, pastry tearing, cookie snap.")
shot(id="7.2", scene=7, title="الفطور", start=91, end=96, place="الشباك + البلاط",
     chars=["عمّ هاشم", "دانة"], flour="الثلاثة", refs=["IMG_1711", "IMG_1709", "IMG_1705"],
     lens="قريبة ← متوسطة", light="المصباح في الخلفية",
     action="هاشم يسأل؛ دانة تلفّ العبوات الثلاث نحوه بلا كلام. على البلاط خلفها يضرب ظل كفّها كفّ فتفوت.",
     sfx="—", panel="B4_S7_Hashem_Serves", cam=((420, 280, 420), (520, 140, 340)),
     key=f"{LOOK} {DANA} at the hatch turns {PACKS} to face {HASH}, smiling without a word; on the tiles behind her, her hand's shadow high-fives the tiny hamster chef's paw shadow. Pack fronts fully visible.",
     prompt="Hashem asks, amazed: \"من وين هالطعم؟\" Dana says nothing: she turns the three flour packs to face him and smiles. Behind her on the tiles, her shadow hand and the little hamster's shadow paw meet in a high five. Locked-off. Sound: a soft clap, a warm oud chord.")
shot(id="7.3", scene=7, title="الفطور", start=96, end=100, place="لوح الطباشير + أمّ لين",
     chars=["عمّ هاشم", "أمّ لين"], flour="—", refs=["IMG_1711", "IMG_1710"],
     lens="مقرّبة ← متوسطة", light="صباح",
     action="الطبشور يكمل آخر حرف (الاسم يُركّب عربيًا لاحقًا). أمّ لين ترفع إصبعين ووجهها مرئي.",
     sfx="جرّة الطبشور الأخيرة", panel="B4_S7_Hashem_Serves", cam=((700, 90, 260), (620, 260, 600)),
     key=f"{LOOK} {UML} at the cafe hatch raises two fingers with a knowing smile; behind her {HASH} finishes writing on a small chalkboard seen edge-on. No readable text.",
     prompt="Hashem finishes a chalk stroke on the board; Um Lin raises two fingers, face clearly visible, and says confidently in Saudi Arabic: \"أجل لي صحنين.\" Locked-off. Sound: last chalk scratch, cafe murmur.")

# ============================================================ SCENE 8 — القفلة
shot(id="8.1", scene=8, title="لكلّ وصفة دقيقها", start=100, end=104, place="طاولة المخبز",
     chars=["فتفوت"], flour="الثلاثة", refs=["IMG_1705", "IMG_1708"],
     lens="أمامية مستوية", light="صباح جانبي",
     action="الأطباق الثلاثة أمام أكياسها؛ علبة الجدّة على الرف صارت حاملة ملاعق. فتفوت ينحني بقبعته في مساحة علوية.",
     sfx="دقّتا الكف تعودان فوق نغمة عود", panel="B3_S8_Product_Pairs", cam=((417, 260, 700), (417, 234, 834)),
     key=f"{LOOK} Frontal product shot on the worktable: {PACKS}, each with its bake in front on one long plate: round brown loaf before Brown, flower-stamped cookie before Superior, cheese crescent before Pastry. High on the shelf above, {FAT} bows with his hat and the grandmother's old tin now holds wooden spoons. Pack fronts sharp and unobstructed.",
     prompt="Very slow push-in. On the shelf the hamster chef bows, sweeping his hat; his shadow tips its hat high on the tiles, away from the packs. A narrator's calm voice says in Arabic: \"المطاحن الحديثة. لكلّ وصفة دقيقها.\" Sound: two soft pats, short oud phrase.")
shot(id="8.2", scene=8, title="لكلّ وصفة دقيقها", start=104, end=108, place="القفلة",
     chars=["الراوي"], flour="الثلاثة", refs=["IMG_1705"],
     lens="ثابت 4 ثوانٍ", light="ثابت",
     action="ثبات كامل أربع ثوانٍ على صورة العبوات الأصلية، والعبارة «لكلّ وصفة دقيقها.» في مساحة سالبة.",
     sfx="نهاية العود", panel="B3_S8_Product_Pairs", cam=((417, 234, 834), (417, 234, 834)),
     key="(composited in edit from the real pack artwork — not generated)", prompt="(composited end card)")

DIALOGUE = [
    ("1.1", 2.8, 4.6, "دانة", "حتى هذي أسوّيها؟"),
    ("1.2", 6.6, 8.6, "فَتْفوت", "هذي شقلبة… حديثة!"),
    ("2.1", 11.5, 15.6, "عمّ هاشم", "باقي خانة وحدة في لوحة الفطور… إيش نكتب يا دانة؟"),
    ("2.2", 19.8, 21.6, "فَتْفوت", "أوّل… كان زمان."),
    ("2.3", 24.6, 26.4, "فَتْفوت", "الحين؟ حديث!"),
    ("3.2", 35.0, 36.4, "فَتْفوت", "على قدّ كفّي."),
    ("3.2", 37.0, 38.6, "دانة", "أيّ كفّ فيهم؟"),
    ("4.2", 50.0, 51.4, "دانة", "أظنّك شبعت."),
    ("4.2", 52.4, 53.2, "فَتْفوت", "أنا؟"),
    ("5.2", 62.0, 62.8, "دانة", "فَتْفوت؟"),
    ("5.2", 63.3, 66.0, "فَتْفوت", "مع قهوتك إنتِ… إيش تحبّين؟"),
    ("6.1", 69.6, 72.4, "دانة", "بسكوت هيل… عليه ختم المقهى."),
    ("6.3", 80.0, 81.6, "فَتْفوت", "هذي ما علّمتك إيّاها."),
    ("6.3", 82.0, 83.6, "دانة", "هذي… حديثة."),
    ("7.2", 91.4, 92.8, "عمّ هاشم", "من وين هالطعم؟"),
    ("7.3", 97.6, 99.4, "أمّ لين", "أجل لي صحنين."),
    ("8.1", 100.6, 103.6, "الراوي", "المطاحن الحديثة. لكلّ وصفة دقيقها."),
]

SFX = [
    (5.4, "wood_roll"), (8.4, "tiny_thud"),
    (11.0, "cup_tap"), (17.0, "paper"), (17.5, "tin"), (22.4, "chalk_tap"),
    (30.0, "paper"), (34.0, "pat"), (34.35, "pat"), (40.0, "crust"),
    (43.0, "paper"), (48.0, "roll"), (54.2, "pinch"), (54.6, "pinch"), (55.0, "pinch"),
    (61.6, "cup_ding"),
    (67.6, "paper"), (74.0, "stamp"), (75.7, "stamp"), (77.4, "stamp"),
    (85.4, "crust"), (87.4, "tear"), (89.4, "snap"),
    (96.2, "chalk_scratch"),
    (100.4, "pat"), (100.75, "pat"),
]
MUSIC_OFF = [(56.0, 67.0), (84.0, 91.0)]
