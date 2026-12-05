"use strict";

const canvas = document.querySelector("#world");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;
const sage = document.querySelector("#sage");
const flute = document.querySelector("#chenqing");
const guqin = document.querySelector("#guqin");
const introTrack = document.getElementById("intro-track");
const roofTrack = document.getElementById("roof-track");
const sceneTracks = [
  { player: introTrack, input: "intro-file", name: "Intro", volume: .12, url: null },
  { player: roofTrack, input: "roof-file", name: "Çatı müziği", volume: .33, url: null }
];
const fluteExcerptSeconds = 10;
const ui = Object.fromEntries(
  ["stage", "cover", "start", "ending", "replay", "defeat", "defeat-reason", "retry", "hud", "health-bar", "qi-count", "ammo-hud", "ammo-count", "zone", "notice", "touch", "villagers", "dialogue", "dialogue-speaker", "dialogue-line", "skills", "boss-hud", "boss-health"]
    .concat(["continue", "assist", "room-action", "room-music", "room-task", "guqin-puzzle", "guqin-status", "guqin-repeat", "mist-clock", "memory-ending",
      "equipment", "reward", "reward-title", "reward-text", "reward-preview", "reward-equip", "reward-close",
      "journal-button", "journal", "journal-pages", "journal-close", "birthday", "academy-lesson", "lesson-text", "lesson-options", "classic-room-wipe", "journey-choice", "journey-answer-one", "journey-answer-two", "sage-health", "chapter-card", "chapter-name", "journal-image", "journal-caption", "journal-place", "journal-description", "journal-memory", "journal-prev", "journal-next", "journal-page",
      "play-tutorial", "tutorial-controls", "tutorial-thorns", "tutorial-toggle", "tutorial-dismiss", "settings-button", "game-settings"])
    .map(id => [id, document.getElementById(id)])
);
const lessonButtons = [...document.querySelectorAll("[data-answer]")];
const guqinKeys = [...document.querySelectorAll("[data-string]")];
const touchButtons = [...ui.touch.querySelectorAll("button")];
const talkButton = touchButtons.find(button => button.dataset.action === "talk");
const meleeButton = touchButtons.find(button => button.dataset.action === "melee");
const healthSegments = [...ui["health-bar"].querySelectorAll("i")];
let villagerButtons = [];
const skillButtons = [...ui.skills.querySelectorAll("button")];
const height = 252;
const ground = 209;
const physicsFrameMs = 1000 / 60;
// Browsers can round a 16.667 ms display interval slightly in either direction.
const frameTimestampSlack = .15;
const hashCacheOrigin = -8192;
const hashCache = new Float64Array(16384);
const requiredQi = 8;
const cleansingQi = 20;
const baseHealth = 3;
const sageHugFrames = 291;
const sageRiseFrames = 114;
const sageSceneFrames = sageHugFrames + sageRiseFrames;
const sageWalkSpeed = 3.45;
const sageJumpSpeed = 4.25;
const meleeRecovery = 30;
const meleeHitFrame = 7;
const rangedWindup = 12;
const enemyFallFrames = 36;
const talkRadius = 72;
const petFrames = 54;
const saveKey = "ruhani-yolculuk.checkpoint.v1";
const assistKey = "ruhani-yolculuk.assist.v1";
const perfectWardFrames = 12;
const lakeDialogue = [
  { text: diyaloglar.fenerliGol.weiWuxianLanZhaniSoruyor[0], frames: 150 },
  { text: diyaloglar.fenerliGol.weiWuxianLanZhaniSoruyor[1], frames: 267 },
  { text: diyaloglar.fenerliGol.weiWuxianLanZhaniSoruyor[2], frames: 165 }
];
const reportDialogue = [
    { hero: true, text: diyaloglar.fenerliGol.nurHaberleDonuyor[0] },
    { story: 3, text: diyaloglar.fenerliGol.nurHaberleDonuyor[1] }
];
const hiddenRooms = {
  gusu: { theme: "spring", x: 824, y: 110, name: "Gusu · Soğuk Pınar Mağarası", hint: "Lan Yi · Liu Shui (Akan Su)" },
  cloud: { theme: "roof", classic: true, x: 1025, y: 103, name: "Gusu · Ay Işığında Çatı", hint: "Wei Wuxian ve Lan Zhan, çatıdaki pirinç şarabını paylaşıyor." },
  academy: { theme: "yiling", x: 626, y: ground, name: "Yiling · Mezar Tepeleri", hint: "Wen Ning ve Wen halkı ileride. Tılsıma ulaşmak için Xuanwu’yu yen." },
  nightless: { theme: "escape", x: 931, y: ground, name: "Nightless City · Wen Geçidi", hint: "Çanı geçince lav yükselecek. İşaretli taşlardan yukarı çık." }
};
const guqinPatternKey = "ruhani-yolculuk.guqin-last-pattern";
const defaultGuqin = [0, 2, 1, 0, 2];
const guqinLength = 5;
const memoryNames = { guqin: "Lan Yi’nin ezgisi", yiling: "Wen Ning’in tılsımı", letter: "Sis içindeki mektup",
  "lan-gift": "Lan Qiren’in teşekkür mektubu", escape: "Wen Geçidi", duet: "Gusu’daki düet",
  lakeNote: "Barış mektubu ve Gümüş Yakut Tacı", bossDefeated: "Kızıl Gölge diz çöktü", bossCalmed: "Batu’nun kurtuluşu", rescued: "Batu’nun dönüşü",
  courtWest: "Dış avlunun batı mührü", courtEast: "Dış avlunun doğu mührü",
  academyInvite: "Lan Qiren’in daveti", academyLesson: "Gusu kuralları dersi", duelPeace: "Xiao Xingchen ile Xue Yang’ın barışması" };
Object.assign(memoryNames, {
  heartBamboo: "Bambuların altında verilen söz", heartGusu: "Şelalede paylaşılan sır", heartCloud: "Köprüde tutulan el",
  studentLetter: "Yunmengli öğrencinin mektubu", studentReply: "İskeleden gelen cevap",
  twinSeal: "Gusu’nun ikili mührü", bridgeSeal: "Rüzgâr mührü", meditation: "Batu’yla sessiz bir an",
  roofToast: "Çatıdaki ikram", meditationHealth: "Ay Sığınağı’nın şifası", windChimes: "Rüzgâr Çanları’nın ezgisi",
  windTravelerFreed: "Sis mühründen kurtulan Cansu", reunitedWithCansu: "Nur ve Cansu’nun kavuşması",
  xuanwuDefeated: "Xuanwu of Slaughter yenildi", suibianFound: "Suibian", suibianReturned: "Wei Wuxian’ın kılıcına kavuşması"
});
const returnTalks = {
  bamboo: { x: 96, key: "heartBamboo", ...diyaloglar.batuDonusYolu.bambuOrmani },
  gusu: { x: 842, key: "heartGusu", ...diyaloglar.batuDonusYolu.gusuSelalesi },
  cloud: { x: 768, key: "heartCloud", ...diyaloglar.batuDonusYolu.bulutKoprusu }
};
const journeySeals = {
  gusu: { hold: 1066, finish: 1001, key: "twinSeal" },
  cloud: { hold: 1583, finish: 1142, key: "bridgeSeal" }
};
const meditationEntrance = { x: journeySeals.gusu.finish, y: ground, theme: "meditation", name: "Gusu · Ay Sığınağı",
  hint: "İki minderin yanına git ve Batu’yla otur [Q].", length: 680 };
const windEntrance = { x: journeySeals.cloud.finish, y: ground, theme: "wind", name: "Bulut Köprüsü · Rüzgâr Çanları",
  hint: "Sisli patikada üç çan var. Yanlarına gidip [Q] ile çal.", length: 710 };
const windChimes = [164, 348, 553];
const windTraveler = { x: 642, name: "Cansu" };
const sisterHugFrames = 180;
const sisterApproachFrames = 18;
const letterFriends = { x: 300, name: "İskeledeki dostlar", style: "letter-friends" };
const duelCrown = { x: 557, name: "Xiao Xingchen ve Xue Yang", style: "duel-crown" };
const birthdayMessage = diyaloglar.final.dogumGunuMesaji;
const journalEntries = [
  { place: "lotus", caption: "Lotus Pier’in iskelesi", description: "Yunmeng kıyısındaki iskele yolculuğun başlangıcı. Jiang Fengmian ve diğerleri burada seni karşılar. Avludaki saman kukla, asanı denemek için güvenli bir hedef.",
    notes: { rescued: "Batu’yla birlikte Lotus Pier’e döndün. Dostların son fener için terasta seni bekliyor.", studentReply: "Öğrencinin mektubunu iskeledeki dostlarına verdin ve cevap aldın." } },
  { place: "lake", caption: "Fenerlerin göle vurduğu gece", description: "Wei Wuxian göl yolunda sana eşlik eder ve Lan Zhan’dan haber ister." },
  { place: "bamboo", caption: "Ay ışığında bambular", description: "İlk Wen devriyeleri bu ormanda ortaya çıkıyor. Uzak kayalıkta Xiao Xingchen ile Xue Yang’ın düellosunu görebilirsin. Dikenli bambuların üzerinden sıçrayıp ahşap basamaklara çıkarsan yere yakın rotada göremeyeceğin Qi parçalarını bulabilirsin." },
  { place: "gusu", caption: "Bulut Konakları’na çıkan dağ yolu", description: "Sisli yamaçlar ve şelaleler arasında dar iniş taşları var. Lan Mührü vadideki sis rotasını açar. Soğuk Pınar’ın girişi şelalenin arkasında.",
    notes: { "lan-gift": "Lan Qiren’in mektubunu ve Gece Mührü Kıyafeti’ni buldun." } },
  { place: "academy", caption: "Lan Akademisi’nin avlusu", description: "Avluda Lan Zhan’la konuşabilir, tavşanları sevebilirsin. Lan Qiren’le konuştuktan sonra Büyük Akademi’deki derse katılabilirsin.",
    notes: { academyLesson: "Gusu kuralları dersini dinledin ve Lan Qiren’in sorusunu yanıtladın." } },
  { place: "cloud", caption: "Rüzgâra karşı bulut köprüsü", description: "Geçiş taşları rüzgârla kayıyor. Sıçramadan önce dönüşlerini izle. Seyir Köşkü’nde lotus kökü çorbası içerek canını yenileyebilirsin." },
  { place: "nightless", caption: "Nightless City’nin kızıl ufku", description: "Wen kalesine giden dış avluda iki mühür var. Batı mührü zeminde, Doğu mührü yukarıdaki galeride. Taş Avlu’ya geçmek için ikisini etkinleştir ve sekiz Qi topla.",
    notes: { courtEast: "Galerideki Doğu mührünü etkinleştirdin.", duelPeace: "Xiao Xingchen ile Xue Yang kılıçlarını bırakıp barıştı.",
      lakeNote: "Xiao Xingchen ile Xue Yang’ın barış mektubundan Gümüş Yakut Tacı çıktı." } },
  { place: "chamber", caption: "Kalenin içindeki Taş Avlu", description: "Kızıl Gölge’nin ateşi yere düşmeden önce tehlikeli alanlar işaretlenir. Onu yendikten sonra laneti kaldırmak için toplam 20 Qi gerekir.",
    notes: { bossDefeated: "Kızıl Gölge’yi yendin.", bossCalmed: "Batu’nun lanetini kaldırdın." } },
  { place: "spring", title: "Soğuk Pınar Mağarası", caption: "Lan Yi’nin taş masası", description: "Şelalenin ardındaki mağarada Lan Yi guqin çalıyor. Beş notayı sırayla tekrar ederek saklı hatırayı açabilirsin.",
    notes: { guqin: "Lan Yi’nin ezgisini öğrendin ve Kırağı Tacı Asası’nı buldun." } },
  { place: "roof", title: "Ay Işığında Çatı", caption: "Ay altında iki dost", description: "Kiremitlerin üzerinde Wei Wuxian ile Lan Zhan günün sessizliğini paylaşıyor. Bulut Köprüsü’ndeki keşif kapısı bu çatıya açılır." },
  { place: "duet", title: "Gusu’da Gece", caption: "Akademinin gizli müzik bahçesi", description: "Lan Yi’nin ezgisini öğrendikten sonra Kül Tavşanı’yla akademinin avlusuna dön. Gizli bahçede ezgiye guqin ve flütle karşılık verilir.",
    notes: { duet: "Lan Zhan ve Wei Wuxian’ın düetini dinledin." } },
  { place: "classroom", title: "Büyük Akademi", caption: "Lan Qiren’in ders salonu", description: "Lan Qiren gece sessizliğinden koridorlarda yürümeye kadar Gusu kurallarını anlatır. Dersin sonunda dinlediğin kurallardan birini sorar." },
  { place: "restaurant", title: "Seyir Köşkü Restoranı", caption: "Köşkte lotus kökü çorbası", description: "Bulut Köprüsü’nün ortasındaki pencereli salonda boş bir masaya otur. Lotus kökü çorbası canını doldurur ve ilerlemeni kaydeder." },
  { place: "yiling", title: "Mezar Tepeleri", caption: "Wen halkının beklediği vadi", description: "Wen Ning, Wen Qing ve aileleri seni vadinin girişinde bekliyor. Tılsımın önünde Xuanwu of Slaughter var.",
    notes: { yiling: "Tılsımı mühürledin. Can kapasiten bir kalp arttı.", suibianFound: "Suibian’ı Xuanwu’nun kabuğundan aldın.", suibianReturned: "Suibian’ı Lotus Pier’de Wei Wuxian’a teslim ettin." } },
  { place: "escape", title: "Wen Geçidi", caption: "Lavın üzerindeki tırmanış", description: "Kızıl kapıdan geçtiğinde lav yükselmeye başlar. Zirveye varmak için işaretli basamakları takip et.",
    notes: { escape: "Zirvede Kül Tavşanı’nı buldun." } },
  { place: "meditation", title: "Ay Sığınağı", caption: "Ay altında iki minder", description: "Gusu’ya Batu’yla dön ve iki mührü birlikte uyandır. Açılan sığınakta birlikte meditasyon yapabilirsiniz.", notes: { meditationHealth: "Batu’yla meditasyon yaptın. Canın doldu ve kapasiten bir kalp arttı." } },
  { place: "wind", title: "Rüzgâr Çanları", caption: "Bulutların üstündeki çanlar", description: "Bulut Köprüsü’ndeki iki mührü Batu’yla uyandırınca sisli patika açılır. Üç çanın sesi patikanın sonundaki mühre ulaşır.", notes: { windChimes: "Gizli patikadaki üç çanın ezgisini deftere yazdın.", windTravelerFreed: "Üç çanı çalıp Cansu’yu sis mühründen kurtardın." } },
  { place: "terrace", title: "Son Fener Terası", caption: "Lotus Pier’de fener gecesi", description: "Batu’yla döndüğünde dostların iskelede toplanır. Terasta son feneri birlikte göğe bırakabilirsiniz." }
];
const secretSpots = {
  academy: { x: 334, name: "Gizli Gusu avlusu", style: "secret", memory: "duet" },
  lotus: { x: 807, name: "Son Fener Terası", style: "terrace" }
};
const duetEntrance = { theme: "duet", name: "Gusu · Ay Bahçesi",
  hint: "Wei Wuxian ve Lan Zhan seni bekliyor. Masanın yanına git ve Lan Yi’nin ezgisini çal." };
const rewards = {
  guqin: { title: "Kırağı Tacı Asası", text: "Lan Yi’nin hatırasından çıkan bu asa, yakın vuruşlarına ve saldırı büyülerine +1 hasar ekler." },
  "lan-gift": { title: "Gece Mührü Kıyafeti", text: diyaloglar.mektuplar.lanQiren },
  escape: { title: "Kül Tavşanı", text: "Wen Geçidi’nin zirvesinde bulduğun tavşan, çağırdığında yolculuğun boyunca seni takip eder." },
  lakeNote: { title: "Gümüş Yakut Tacı", text: diyaloglar.mektuplar.baris }
};
const restingSage = { x: 477, name: "Batu’yu davet et", style: "sage-invite" };
const cursedSage = { x: restingSage.x, name: "Laneti arındır", style: "sage-cleanse" };
const pavilionGround = [1249, 135];
const cloudPavilion = { x: Math.round(pavilionGround[0] + pavilionGround[1] / 2), name: "Seyir Köşkü Restoranı" };
const kissEndFrame = 231;
const lanternReleaseFrame = kissEndFrame + 41;
const lanternFlightFrames = 280;
const festivalMemoryStart = 146;
const festivalMemoryFrames = 90;
const festivalMemories = [
  ["meditation", "Ay Sığınağı", "#a9cbee"],
  ["studentReply", "Yunmeng’e bir cevap", "#ffd19c"],
  ["duelPeace", "İki dostun barışması", "#f0a8b2"],
  ["academyLesson", "Akademide bir hayalet", "#a9daff"],
  ["roofToast", "Ay Işığında Çatı", "#c7baec"],
  ["heartGusu", "Şelalede paylaşılan söz", "#adecff"],
  ["heartCloud", "Köprüde tutulan el", "#d5c0ef"],
  ["heartBamboo", "Bambuların altında", "#c3dcb1"],
  ["guqin", "Lan Yi’nin ezgisi", "#acdfff"]
];
const portalLegTicks = 120;
const classicWipeHalf = 23;
const chapterFade = 25;
const chapterHold = 120;
const academyDoor = { x: 913, name: "Büyük Akademi’ye gir", style: "academy-door" };
const soupTables = [145, 293, 441, 589];
const classroomDesk = 390;
const pupils = [
  { x: 206, name: "Gusu öğrencisi" },
  { x: 293, name: "Yunmengli öğrenci" },
  { x: 504, name: "Misafir öğrenci" }
];
let lastLessonRule = -1;
function classroomDialogue() {
  return memories.has("rescued") ? diyaloglar.donusKarsilamalari.buyukAkademi : diyaloglar.buyukAkademi;
}
function roofDialogue() {
  return memories.has("rescued") ? diyaloglar.donusKarsilamalari.cati : diyaloglar.cati.konusma;
}
const outerSeals = [
  { x: 1204, y: ground, name: "Batı mührü", style: "court-seal", memory: "courtWest" },
  { x: 1511, y: 157, name: "Doğu mührü", style: "court-seal", memory: "courtEast" }
];
const outerGateX = 1800;
const terraceCenter = 340;
const terraceFriends = ["leader", "yanli", "cheng", "wuxian", "ning", "qing", "wangji", "xichen",
  "qiren", "lan-yi", "huaisang", "wen-elder", "wen-healer"];
const mistSteps = [[517,49,142], [589,54,110], [670,65,88]];
const escapeSteps = [[139,77,181], [250,68,154], [359,63,123], [466,66,96], [577,70,69]];
const guardianMaxHealth = 10;
const guardianName = "Xuanwu of Slaughter";
const suibianX = 542;
const bossMaxHealth = 20;
const bossPatterns = [
  { kind: "rain", name: "Kor yağmuru", warning: 44, interval: 32, volleys: 3 },
  { kind: "wave", name: "Alev dalgası", warning: 28, interval: 48, volleys: 2 },
  { kind: "pillars", name: "Kızıl mühürler", warning: 43, volleys: 1 }
];
const skillDurations = [420, 540, 240];
const approachFrames = 248;
const disembarkFrames = 34;
const boatStartX = -252;
const enemyStyles = {
  chao: { height: 53, radius: 19, hp: 1, pace: .82, chase: 1.43, color: "#c66b78" },
  mao: { height: 58, radius: 22, hp: 2, pace: .66, chase: 1.28, color: "#9c9fb9" },
  ruohan: { height: 63, radius: 23, hp: 3, pace: .73, chase: 1.40, color: "#ba657c" }
};
const yunmeng = [
  { x: 110, name: "Jiang Fengmian", style: "leader", lines: [
    { hero: true, text: diyaloglar.lotusPier.jiangFengmian[0] },
    { text: diyaloglar.lotusPier.jiangFengmian[1] }
  ] },
  { x: 221, name: "Jiang Yanli", style: "yanli", lines: [
    { text: diyaloglar.lotusPier.jiangYanli[0] },
    { text: diyaloglar.lotusPier.jiangYanli[1] }
  ] },
  { x: 443, name: "Wei Wuxian", style: "wuxian", lines: [
    { text: diyaloglar.lotusPier.weiWuxian[0] },
    { text: diyaloglar.lotusPier.weiWuxian[1] }
  ] },
  { x: 507, name: "Wen Ning", style: "ning", lines: [
    { text: diyaloglar.lotusPier.wenNing[0] },
    { text: diyaloglar.lotusPier.wenNing[1] }
  ] },
  { x: 624, name: "Jiang Cheng", style: "cheng", lines: [
    { text: diyaloglar.lotusPier.jiangCheng[0] },
    { text: diyaloglar.lotusPier.jiangCheng[1] }
  ] }
];
const academy = [
  { x: 104, name: "Lan Zhan · Lan Wangji", style: "wangji", lines: [
    { text: diyaloglar.akademiAvlusu.lanZhan[0] },
    { text: diyaloglar.akademiAvlusu.lanZhan[1] }
  ] },
  { x: 238, name: "Lan Qiren", style: "qiren", lines: [
    { text: diyaloglar.akademiAvlusu.lanQiren[0] },
    { text: diyaloglar.akademiAvlusu.lanQiren[1] }
  ] },
  { x: 395, name: "Lan Xichen", style: "xichen", lines: [
    { text: diyaloglar.akademiAvlusu.lanXichen[0] },
    { text: diyaloglar.akademiAvlusu.lanXichen[1] }
  ] },
  { x: 477, name: "Wen Qing", style: "qing", lines: [
    { text: diyaloglar.akademiAvlusu.wenQing[0] },
    { quest: true, text: diyaloglar.akademiAvlusu.wenQing[1] },
    { text: diyaloglar.akademiAvlusu.wenQing[2] }
  ] },
  { x: 548, name: "Nie Huaisang", style: "huaisang", lines: [
    { text: diyaloglar.akademiAvlusu.nieHuaisang[0] },
    { text: diyaloglar.akademiAvlusu.nieHuaisang[1] }
  ] },
  { x: 705, name: "Akademi tavşanları", style: "rabbit", lines: [
    { text: diyaloglar.akademiAvlusu.tavsanlar[0] }
  ] }
];
const levels = [
  {
    name: "Yunmeng · Lotus Pier", theme: "lotus", length: 850, villagers: yunmeng, dummyX: 356,
    ground: [[0, 850]], rocks: [],
    platforms: [[184, 64, 179], [246, 56, 146], [423, 67, 183], [486, 64, 153], [552, 63, 126], [742, 69, 174]],
    qi: [[271, 119], [771, 149]], enemies: [],
    sky: ["#454068", "#b680a0", "#ffcfb4"], ridges: ["#a27b9d", "#806286", "#514063"]
  },
  {
    name: "Yunmeng · Fenerli Göl", theme: "lake", length: 775,
    ground: [[0, 775]], rocks: [], platforms: [[668, 74, 173]], qi: [[706, 147]], enemies: [],
    sky: ["#10182b", "#263b55", "#526e85"], ridges: ["#35465e", "#283b51", "#1e3447"]
  },
  {
    name: "Bambu Ormanı", theme: "bamboo", length: 1240,
    ground: [[0, 1240]], rocks: [[164, 23, 15], [363, 31, 21], [574, 29, 24], [802, 36, 19], [1004, 27, 23], [1142, 28, 17]],
    platforms: [[116, 44, 178], [198, 63, 152], [289, 57, 189], [501, 65, 176], [607, 64, 144], [681, 58, 128], [920, 66, 173], [1098, 64, 153]],
    qi: [[105, 184], [227, 124], [376, 155], [722, 182], [1017, 155]],
    enemies: [[226, 342, "chao"], [431, 550, "mao"], [631, 775, "chao"], [855, 978, "chao"]],
    sky: ["#271b48", "#926590", "#f5b7be"], ridges: ["#7f638f", "#5a4b7b", "#393355"]
  },
  {
    name: "Gusu · Bulut Konakları", theme: "gusu", length: 1175,
    ground: [[0, 334], [391, 337], [790, 385]],
    rocks: [], spiritSeals: [154, 542, 892],
    platforms: [[185, 66, 179], [254, 60, 150], [347, 34, 180], [438, 61, 176],
      [577, 67, 177], [633, 53, 148], [746, 28, 181], [915, 71, 165], [807, 35, 110], [1042, 66, 169]],
    assistPlatforms: [[335, 57, 186], [729, 59, 191]],
    qi: [[109, 184], [279, 124], [365, 153], [660, 121], [946, 139], [824, 86], [1076, 141]],
    enemies: [[198, 305, "mao"], [425, 486, "chao"], [575, 704, "ruohan"], [814, 858, "chao"], [919, 990, "mao"]],
    sky: ["#aebacc", "#d9e3e7", "#f2f7f5"], ridges: []
  },
  {
    name: "Gusu · Lan Akademisi", theme: "academy", length: 1010, villagers: academy,
    ground: [[0, 1010]], rocks: [], platforms: [[290, 67, 181], [465, 61, 176]], qi: [], enemies: [],
    sky: ["#071023", "#12213c", "#334968"], ridges: []
  },
  {
    name: "Bulut Köprüsü", theme: "cloud", length: 2055,
    ground: [[0, 175], [240, 185], [496, 169], [737, 182], [996, 180], pavilionGround, [1517, 120], [1772, 283]],
    rocks: [[331, 25, 21], [820, 27, 22], [1080, 24, 21]],
    platforms: [[194, 29, 184], [810, 61, 160], [998, 58, 103], [1906, 65, 170]],
    movingPlatforms: [[447, 37, 176, 21], [685, 39, 183, 16], [943, 38, 173, 20],
      [1200, 36, 180, 20], [1428, 45, 183, 31], [1678, 47, 177, 32]],
    assistPlatforms: [[177, 60, 192], [427, 66, 192], [667, 66, 192], [921, 73, 192], [1178, 70, 192],
      [1394, 112, 192], [1647, 114, 192]],
    qi: [[87, 160], [460, 151], [833, 137], [1212, 155], [1025, 79], [1564, 177], [1700, 155], [1935, 146]],
    enemies: [[268, 305, "chao"], [551, 624, "mao"], [1027, 1054, "mao"], [1122, 1150, "chao"]],
    sky: ["#25244e", "#637fb1", "#d4c4e9"], ridges: ["#8997c1", "#657ba9", "#495c90"]
  },
  {
    name: "Qishan Wen · Nightless City", theme: "nightless", length: 1880,
    ground: [[0, 1880]], rocks: [[143, 26, 17], [321, 32, 23], [509, 34, 21], [694, 33, 25], [866, 29, 22]],
    platforms: [[187, 59, 178], [249, 59, 147], [377, 62, 170], [546, 67, 151], [625, 56, 126], [789, 57, 175],
      [1276, 91, 167], [1439, 54, 183], [1483, 85, 157], [1555, 53, 133], [1683, 64, 175]],
    qi: [[102, 186], [156, 161], [236, 179], [337, 155], [438, 177], [526, 155], [710, 151], [926, 182],
      [1320, 138], [1582, 106]],
    enemies: [[191, 294, "ruohan"], [373, 480, "mao"], [565, 662, "chao"], [749, 839, "ruohan"],
      [1076, 1160, "mao"], [1249, 1398, "ruohan"], [1552, 1649, "chao"]],
    sky: ["#171923", "#633137", "#ee6938"], ridges: []
  },
  {
    name: "Nightless City · Taş Avlu", theme: "chamber", length: 620,
    ground: [[0, 620]], rocks: [], platforms: [], qi: [], enemies: [],
    sky: ["#252735", "#6e5064", "#d79ba9"], ridges: [],
    bossX: 477
  }
];

const returnPatrols = {
  lake: [[441,536,"chao"]],
  bamboo: [[77,134,"chao"],[1037,1091,"mao"]],
  gusu: [[50,117,"mao"],[1083,1140,"ruohan"]],
  academy: [[770,838,"chao"]],
  cloud: [[1005,1062,"chao"],[1810,1880,"ruohan"]],
  nightless: [[1179,1234,"mao"],[1720,1819,"ruohan"]]
};

let mode = "title";
let levelIndex = 0;
let current = levels[0];
let stageVillagers = [];
let platforms = [];
let movingPlatforms = [];
let sideRouteHint = false;
let sideRoom = null;
let memories = new Set();
let equipped = new Set();
let selectedReward = null;
let companion = null;
let sageEscort = null;
let sageHealth = baseHealth;
let sageGreeting = null;
let returnTalk = null;
let heldJourneySeal = null;
let bossRemark = 0;
let duelWatch = 0;
let duelTruce = 0;
let portalTravel = null;
let chapterAge = Infinity;
let tutorialTime = 0;
let journalIndex = 0;
let journalSwipe = null;
let pageTurn = null;
let learnedNotes = null;
let lastGuqinPattern = null;
let guardianDefeated = false;
let guardianRitual = false;
let yilingOpen = false;
let mistTimer = 0;
let story = 0;
let entrySave;
let savedRun;
let assist = false;
let collected = new Set();
let defeated = new Set();
let checkpoint = 42;
let time = 0;
let noticeTime = 0;
let cueAnchor = null;
let boss = null;
let player;
let enemies = [];
let trainingPost;
let spells = [];
let particles = [];
let impacts = [];
let health = baseHealth;
let ammo = 1;
let invulnerable = 0;
let castCooldown = 0;
let castRequested = false;
let meleeCooldown = 0;
let meleeRequested = false;
let swingDirection = 1;
let hitPause = 0;
let hitShake = 0;
let practicePrompted = false;
let conversation = null;
let lakeEscort = null;
let petting = null;
let greetingTime = 0;
let dropRequested = false;
let stageWidth = 0;
let arrivalFrame = 0;
let boatX = boatStartX;
let skillTimers = [0, 0, 0];
let wardActive = false;
let wardAge = 0;
let fightAudio;
let dashFrames = 0;
let lightning = [];
let castPoseFrames = 0;
let pendingShot = null;
let rangedRelease = null;
let wardFlash = null;
let nurHurtAt = -Infinity;
let nurSkillAt = -Infinity;
let nurAttack = { at: -Infinity, face: 1 };
let nurDefeatFrames = 0;
const nurHurtDuration = 17;
const nurSkillDuration = 32;
const nurDefeatDuration = 34;
let castDirection = 1;
let dashTrail = [];
const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const keys = new Set();
const pointers = new Map();
const keyActions = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "jump", ArrowUp: "jump", KeyW: "jump", KeyF: "cast", KeyE: "melee", KeyS: "drop", KeyQ: "talk" };
let jumpBuffer = 0;

function rect(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function shape(c, color, points) {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(Math.round(x), Math.round(y)) : c.moveTo(Math.round(x), Math.round(y)));
  c.closePath();
  c.fill();
}
function ellipse(c, color, x, y, rx, ry) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}
function hash(i) {
  const index = i - hashCacheOrigin;
  if (Number.isInteger(i) && index >= 0 && index < hashCache.length) {
    const cached = hashCache[index];
    if (cached !== 0) return cached;
    const n = Math.sin(i * 91.713 + 19.19) * 43758.5453;
    return hashCache[index] = n - Math.floor(n);
  }
  const n = Math.sin(i * 91.713 + 19.19) * 43758.5453;
  return n - Math.floor(n);
}
function eyePair(c, y, shade = "#312332", light = "#f8ddd0") {
  for (const x of [-4, 3]) {
    rect(c, light, x - 1, y, 4, 2);
    rect(c, shade, x, y - 1, 3, 1);
    rect(c, shade, x + 1, y, 2, 2);
  }
}
function actor(c, x, y, pose = {}) {
  if (pose.wise) {
    const clip = pose.spectral ? (pose.meditating ? "batu_spirit_sit" : pose.gait ? "batu_spirit_walk" : "batu_spirit")
      : pose.boat ? "batu_boat" : pose.kissPose ? "batu_kiss" : pose.embrace > .6 ? "batu_embrace"
      : pose.meditating ? (pose.armored ? "batu_sit" : "sage_meditate")
      : pose.ascension ? "sage_transform" : pose.embrace || pose.bow ? "batu_approach"
      : pose.armored ? "batu_idle" : pose.showStaff === false ? "sage_talk" : "sage";
    const step = pose.ascension ? Math.floor(pose.ascension * 4)
      : pose.embrace ? Math.floor(pose.embrace * 3) : clip === "batu_idle" ? 0 : undefined;
    const spritePose = { face: pose.face, scale: pose.scale, ticks: time, step };
    if (!overhaulSprites.draw(c, clip, x, y, spritePose) && clip === "sage_meditate") {
      overhaulSprites.draw(c, "sage", x, y, { ...spritePose, step: 0 });
    }
    return;
  }
  const gear = {
    gothic: pose.gothic ?? equipped.has("lan-gift"),
    frost: pose.frost ?? equipped.has("guqin"),
    crowned: pose.crowned ?? equipped.has("lakeNote"),
    showStaff: pose.showStaff ?? true
  };
  if (pose.meditating && !pose.embrace && !pose.kissPose && !gear.gothic && !gear.crowned
    && overhaulSprites.draw(c, "nur_meditate", x, y, { face: pose.face, scale: pose.scale, ticks: time })) return;
  const appearance = playerSprites.gearForAppearance(gear.gothic, gear.frost, gear.crowned);
  if (playerSprites.drawScene(c, x, y, appearance, pose)) return;
  const clip = pose.view === "rear" ? "back" : pose.airborne ? "jump" : pose.gait ? "walk" : "idle";
  playerSprites.draw(c, x, y, appearance, clip, time / 60, pose.face, pose.airborne ? 2 : undefined, pose.scale);
}

function pairedNurClip(name) {
  return name + (equipped.has("lan-gift") ? "_gothic" : "") + (equipped.has("lakeNote") ? "_crown" : "");
}

function drawEnemy(enemy, camera) {
  const age = enemy.alive ? 0 : enemyFallFrames - enemy.fall;
  const recoil = enemy.alive ? (enemy.flinch || 0) / 12 : Math.max(0, 1 - age / 15);
  const collapse = Math.min(1, Math.max(0, (age - 7) / 20));
  const drift = enemy.alive ? 0 : (Math.min(age, 17) * .55 + collapse * 4) * enemy.fallDirection;
  const x = enemy.x - camera + drift;
  const y = ground;
  if (!enemy.alive && age > 14) {
    const tint = enemy.style.color;
    for (let i = 0; i < 16; i++) {
      const seed = hash(i + enemy.phase * 7 + 90);
      if (age < 14 + (i % 4) * 2) continue;
      ctx.save();
      ctx.globalAlpha = enemy.fall / (enemyFallFrames - 14);
      rect(ctx, i % 4 === 0 ? tint : "#242033", x + (seed - .5) * (35 + age * .9) + drift,
        y - 6 - hash(i + 44) * (9 + age * .52), i % 4 === 0 ? 3 : 2, 2);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.translate(Math.round(x), y);
  ctx.scale(enemy.face, 1);
  const stride = Math.round(Math.sin(time * .15 + enemy.phase) * 3);
  if (!enemy.alive) {
    ctx.rotate(collapse * 1.34 * enemy.fallDirection * enemy.face);
    ctx.scale(1 + recoil * .18, 1 - recoil * .14 - collapse * .18);
    ctx.globalAlpha = age < 21 ? 1 : enemy.fall / (enemyFallFrames - 21);
  }
  drawEnemySprite(enemy, recoil, stride);
  ctx.restore();
  if (enemy.alive && enemy.hp < enemy.style.hp) {
    for (let i = 0; i < enemy.style.hp; i++) {
      rect(ctx, i < enemy.hp ? "#ffbac0" : "#423040", x - enemy.style.hp * 3 + i * 6, y - enemy.style.height - 6, 5, 2);
    }
  }
}

function paintLine(color, points, thickness = 1, target = ctx) {
  target.strokeStyle = color;
  target.lineWidth = thickness;
  target.beginPath();
  points.forEach(([x, y], i) => {
    if (i === 0) target.moveTo(Math.round(x), Math.round(y));
    else target.lineTo(Math.round(x), Math.round(y));
  });
  target.stroke();
}

function drawEnemySprite(enemy, recoil, stride) {
  const art = villagerArt[enemy.kind];
  const wind = reduceMotion ? 0 : Math.round(Math.sin(time * .14 + enemy.phase) * 2);
  ellipse(ctx, "#1d172579", 1, 1, enemy.style.radius * .83, 2.5);
  ctx.save();
  ctx.scale(enemy.kind === "chao" ? 1 : 1.13, enemy.style.height / 53);
  drawClanSprite(art, { stride, recoil, breeze: wind });
  if (enemy.ready) {
    paintLine("#f9aa89", [[-10,-27],[-7,-30],[-4,-31]], 1);
    paintLine("#f9aa89", [[5,-31],[8,-30],[11,-27]], 1);
  }
  ctx.save();
  ctx.translate(13, -17);
  ctx.rotate((enemy.kind === "mao" ? .95 : .57) + (enemy.ready ? .26 : 0));
  drawClanBlade(art.blade);
  ctx.restore();
  rect(ctx, art.skin ?? "#f0bb9f", 11, -17, 5, 3);
  ctx.restore();
}

function ridge(width, camera, horizon, spread, seed, color, parallax) {
  const drift = camera * parallax;
  const points = [[-2,height]];
  for (let i = Math.floor(drift / spread) - 1; i * spread - drift < width + spread; i++) {
    const x = i * spread - drift;
    const peak = horizon - 18 - hash(i + seed) * 59;
    points.push([x, horizon + hash(i + seed + 30) * 10], [x + spread*.20, peak + 19],
      [x + spread*.33, peak + 19], [x + spread*.50, peak], [x + spread*.62, peak + 3],
      [x + spread*.81, horizon - 8]);
  }
  points.push([width + spread,height]);
  shape(ctx, color, points);
}

function cloud(x, y, width, color, accent) {
  const points = [[0,10],[9,10],[9,7],[20,7],[20,3],[34,3],[34,0],[56,0],[56,3],[68,3],[68,6],[82,6],[82,9],[100,9],[100,12],[0,12]];
  shape(ctx, color, points.map(([px, py]) => [x + px * width / 100, y + py]));
  rect(ctx, accent, x + width*.2, y + 11, Math.floor(width*.65), 1);
}

function lantern(x, y) {
  rect(ctx, "#272033", x, y - 22, 2, 22);
  rect(ctx, "#72515c", x + 2, y - 23, 9, 2);
  rect(ctx, "#855557", x + 7, y - 21, 1, 4);
  ellipse(ctx, "#f4a16822", x + 8, y - 14, 10, 9);
  rect(ctx, "#ffe0a3", x + 6, y - 18, 5, 7);
  rect(ctx, "#dc8868", x + 6, y - 18, 1, 7);
  rect(ctx, "#8d574d", x + 6, y - 11, 5, 1);
}

function lotus(x, y, scale = 1, petals = "#e5aacf") {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  shape(ctx, "#587875", [[-12,2],[-7,-1],[7,-1],[13,2],[8,5],[-8,5]]);
  shape(ctx, petals, [[-10,-5],[-4,-4],[0,-10],[4,-4],[10,-5],[8,1],[0,4],[-7,1]]);
  shape(ctx, "#ffe3d9", [[-5,-3],[0,-8],[4,-3],[0,2]]);
  ctx.restore();
}

function clanBanner(x, y, color = "#745082") {
  rect(ctx, "#49324d", x - 1, y, 3, ground - y);
  rect(ctx, "#a68184", x - 12, y + 2, 25, 2);
  shape(ctx, color, [[x-10,y+4],[x+10,y+4],[x+10,y+34],[x,y+41],[x-10,y+34]]);
  rect(ctx, "#d2a2af", x - 8, y + 6, 16, 1);
  lotus(x, y + 22, .66, "#efd6e7");
}

function drawLotusPier(camera, width) {
  drawLotusReference(camera, width);
  if (memories.has("rescued")) {
    for (let i = 0; i < 19; i++) {
      const x = ((i * 47 + time * .22) % 880) - camera * .78 - 30;
      const y = 171 + hash(i + 41) * 67;
      drawFestivalLantern(x, y, .65 + hash(i + 78) * .32, true);
    }
    for (const x of [155, 265, 375, 485, 595, 705]) {
      rect(ctx, "#55364d", x-camera, 114, 1, 18);
      drawFestivalLantern(x-camera, 133, 1, false);
    }
  }
}
function drawFestivalLantern(x, y, scale, floating) {
  ellipse(ctx, "#ffd58a31", x, y - 4 * scale, 13 * scale, 12 * scale);
  rect(ctx, "#a84e57", x - 5 * scale, y - 10 * scale, 10 * scale, 9 * scale);
  rect(ctx, "#f39c6a", x - 4 * scale, y - 9 * scale, 8 * scale, 7 * scale);
  rect(ctx, "#ffe7a0", x - 2 * scale, y - 8 * scale, 4 * scale, 6 * scale);
  rect(ctx, "#754356", x - 6 * scale, y - scale, 12 * scale, 2 * scale);
  if (floating) {
    rect(ctx, "#ffc57872", x - 6 * scale, y + 3, 13 * scale, 1);
    rect(ctx, "#ffc57845", x - 4 * scale, y + 6, 7 * scale, 1);
  }
}

function drawDock(camera, width) {
  const start = Math.max(0, -camera);
  if (start >= width) return;
  rect(ctx, "#79536d", start, ground, width - start, 9);
  rect(ctx, "#db9a9a", start, ground, width - start, 2);
  rect(ctx, "#4b344d", start, ground + 8, width - start, 4);
  for (let x = start + (-camera - start) % 14; x < width; x += 14) rect(ctx, "#54394e", x, ground + 1, 1, 7);
  for (let x = start + (-camera - start) % 47; x < width; x += 47) {
    if (x + 6 >= start) rect(ctx, "#4a354c", x + 6, ground + 10, 6, 15);
  }
  if (camera <= 0) {
    rect(ctx, "#5f4357", start + 3, ground - 7, 5, 22);
    rect(ctx, "#b88b82", start + 3, ground - 7, 5, 2);
  }
}

function drawBoat(x) {
  const y = ground + 10 + Math.sin(time * .065) * 1.5;
  ellipse(ctx, "#b58d9f50", x - 7, y + 11, 49, 4);
  shape(ctx, "#33243c", [[x-49,y-5],[x-33,y+1],[x+26,y+1],[x+48,y-7],
    [x+39,y+3],[x+21,y+12],[x-28,y+12],[x-42,y+6]]);
  shape(ctx, "#8c585e", [[x-42,y-2],[x-30,y+2],[x+26,y+2],[x+43,y-4],[x+34,y+5],[x+20,y+9],[x-27,y+9]]);
  rect(ctx, "#e3ab80", x - 30, y, 57, 2);
  rect(ctx, "#472d47", x - 23, y - 14, 2, 16);
  rect(ctx, "#ffe0a7", x - 26, y - 13, 8, 7);
  ellipse(ctx, "#ffd8a848", x - 22, y - 10, 15, 10);
  rect(ctx, "#975b65", x - 26, y - 6, 8, 1);
  for (let i = 0; i < 4; i++) rect(ctx, "#d9b0c27a", x - 51 - i * 10, y + 5 + i * 2, 9 - i, 1);
}

const hallPalettes = {
  lake: { wall: "#263047", frame: "#151d2c", trim: "#52607a", roof: "#1a2436", tile: "#34445b", ridge: "#62768a", paper: "#ffdb94" },
  academy: { wall: "#243d5b", frame: "#111d31", trim: "#46749a", roof: "#183555", tile: "#2c567d", ridge: "#4f84aa", paper: "#c0b7c7" },
  gusu: { wall: "#79919a", frame: "#4e6b78", trim: "#b1c3c5", roof: "#405b6a", tile: "#698491", ridge: "#9db4ba", paper: "#baccc9" }
};

function backgroundHall(x, y, scale, palette, bays = 5, lit = true) {
  const wall = bays * 10;
  const reach = (wall + 18) * scale + 2;
  if (x + reach < 0 || x - reach > canvas.width) return;
  const roof = wall + 12;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  rect(ctx, palette.wall, -wall, -36, wall * 2, 34);
  for (let i = 0; i < bays; i++) {
    const bx = -wall + i * 20;
    rect(ctx, palette.frame, bx, -35, 20, 31);
    rect(ctx, lit && (i % 3 !== 0 || bays <= 3) ? palette.paper : palette.trim, bx + 3, -31, 14, 18);
    rect(ctx, palette.wall, bx + 9, -31, 2, 18);
    rect(ctx, palette.wall, bx + 3, -23, 14, 1);
    rect(ctx, palette.trim, bx + 3, -12, 14, 2);
    rect(ctx, palette.wall, bx + 1, -9, 18, 5);
  }
  rect(ctx, palette.frame, -wall - 4, -4, wall * 2 + 8, 5);
  rect(ctx, palette.trim, -wall - 4, -4, wall * 2 + 8, 1);
  shape(ctx, palette.frame, [[-roof-4,-40],[-roof+3,-37],[-wall+6,-53],[-wall+21,-66],
    [wall-21,-66],[wall-6,-53],[roof-3,-37],[roof+4,-40],[roof-1,-32],[-roof+1,-32]]);
  shape(ctx, palette.roof, [[-roof+4,-38],[-wall+13,-54],[-wall+21,-65],
    [wall-21,-65],[wall-13,-54],[roof-4,-38]]);
  for (let i = 0; i <= bays * 5; i++) {
    const t = i / (bays * 5) * 2 - 1;
    paintLine(palette.tile, [[t * (wall - 19),-63],[t * (wall - 8),-50],[t * (roof - 6),-39]], 1);
  }
  paintLine(palette.ridge, [[-wall+18,-67],[-wall+24,-65],[wall-24,-65],[wall-18,-67]]);
  rect(ctx, palette.ridge, -roof + 5, -38, (roof - 5) * 2, 1);
  ctx.restore();
}

function drawLakeBank(camera, width) {
  rect(ctx, "#293344", 0, ground, width, height - ground);
  rect(ctx, "#8a8d99", 0, ground, width, 2);
  for (let x = -camera % 28; x < width; x += 28) {
    rect(ctx, "#4b5365", x, ground + 2, 27, 8);
    rect(ctx, "#555c6f", x + 2, ground + 2, 23, 1);
    rect(ctx, "#3a4556", x + 10, ground + 17, 16, 2);
  }
}

function mountainFalls(x, y, reach, spread) {
  shape(ctx, "#dcebec75", [[x-3,y],[x+spread,y],[x+spread+2,y+reach*.61],[x+spread+7,y+reach],[x-5,y+reach]]);
  for (let i = 0; i < 9; i++) {
    const fy = (time * (.6 + hash(i)*.6) + i * 9) % reach;
    const fx = x + hash(i + 73) * spread + fy / reach * 3;
    rect(ctx, i % 3 ? "#effaf6b5" : "#8cb3c37f", fx, y + fy, i % 4 ? 1 : 2, 5 + hash(i + 608) * 13);
  }
  ellipse(ctx, "#eff8f394", x + spread*.5, y + reach, spread * 1.7, 3.5);
}

function woodland(x, y, size, shade, light, seed) {
  rect(ctx, shade, x - size*.06, y - size*.74, size*.12, size*.74);
  for (let i = 0; i < 9; i++) {
    const ax = x + (hash(seed + i) - .5) * size * 1.02;
    const ay = y - size * (.44 + hash(seed + 62 + i) * .57);
    const r = size * (.12 + hash(seed + 25 + i) * .14);
    ellipse(ctx, shade, ax, ay, r * 1.24, r*.72);
    rect(ctx, light, ax - r*.64, ay - r*.55, r * 1.12, Math.max(1, r*.16));
  }
}

function valleyMist(width, y, span, alpha) {
  const fog = ctx.createLinearGradient(0, y, 0, y + span);
  fog.addColorStop(0, "#edf5f000");
  fog.addColorStop(.54, "rgba(233,246,245," + alpha + ")");
  fog.addColorStop(1, "#edf5f000");
  ctx.fillStyle = fog;
  ctx.fillRect(0, y, width, span);
}

function drawExplorationLedge(camera, width, ravine) {
  const x = (ravine ? 824 : 1025) - camera;
  const y = ravine ? 110 : 103;
  if (x < -120 || x > width + 120) return;
  if (ravine) {
    shape(ctx, "#304e58", [[x-73,y+112],[x-58,y-13],[x-29,y-48],[x+2,y-52],
      [x+26,y-37],[x+42,y+54],[x+34,y+108]]);
    shape(ctx, "#456766", [[x-57,y+105],[x-55,y-10],[x-39,y-30],[x-19,y-34],[x-7,y-27],
      [x-24,y-1],[x-36,y+61],[x-30,y+111]]);
    shape(ctx, "#1e3644", [[x-18,y+5],[x-16,y-15],[x-8,y-25],[x+9,y-25],[x+19,y-14],[x+23,y+5]]);
    mountainFalls(x + 32, y - 43, 109, 13);
    mountainFalls(x + 53, y - 31, 93, 5);
    ellipse(ctx, "#ceebeb6c", x + 38, y + 70, 40, 8);
  } else {
    backgroundHall(x + 4, y - 6, .54, hallPalettes.gusu, 3, false);
    for (const offset of [-25, -13, 13, 25]) rect(ctx, "#b7d0d4", x + offset, y - 10, 2, 10);
    rect(ctx, "#86a6b8", x - 25, y - 7, 52, 2);
    cloud(x - 54, y + 5, 105, "#d6dcec99", "#edf2f7");
    const post = x - 26;
    const light = y - 15 + Math.round(Math.sin(time * .07) * 2);
    rect(ctx, "#293945", post - 1, light, 2, y - light);
    rect(ctx, "#a6d9eb", post - 4, light - 7, 8, 7);
    rect(ctx, "#4d7290", post - 3, light - 6, 6, 4);
    rect(ctx, "#d5eff6", post - 2, light - 5, 4, 1);
  }
  for (let i = 0; i < 4; i++) {
    const px = x - 69 + i * 8 + Math.sin(time * .045 + i) * 4;
    rect(ctx, "#bce9f4ce", px, y + 10 + i * 4, 4, 1);
  }
}

const springMusician = { x: 340, style: "lan-yi", face: 1, seated: "guqin" };
const roofGuests = [
  { x: 287, style: "wuxian", face: 1, seated: "cup" },
  { x: 373, style: "wangji", face: -1, seated: "cup" }
];

function stoneLantern(x, y) {
  ellipse(ctx, "#8dbbda33", x, y - 15, 16, 20);
  rect(ctx, "#46617d", x - 2, y - 18, 5, 16);
  rect(ctx, "#6e8ba2", x - 8, y - 17, 16, 3);
  rect(ctx, "#809fba", x - 5, y - 26, 10, 9);
  rect(ctx, "#ccdfeb", x - 2, y - 25, 4, 6);
  pixelShape("#5c7997", [[x-10,y-25],[x-4,y-29],[x,y-33],[x+4,y-29],[x+11,y-25]]);
  rect(ctx, "#80a2bd", x - 8, y - 2, 16, 2);
}

function drawColdSpring(camera, width) {
  drawSpringReference(camera, width);
  const altar = Math.round(353 - camera);
  drawVillager(springMusician, camera, ground - 15);
  pixelShape("#354e67", [[altar-44,190],[altar+49,190],[altar+43,204],[altar-34,204]]);
  for (let i = 0; i < 28; i++) {
    const x = altar - 38 + i * 3;
    paintLine(i % 3 ? "#4d6883" : "#203a55", [[x,190],[x-1,195],[x+1,197 + hash(i+33) * 6]], 1);
  }
  pixelShape("#6487a4", [[altar-45,186],[altar-34,182],[altar+37,182],[altar+48,187],[altar+43,193],[altar-42,193]]);
  rect(ctx, "#9fb9ce", altar - 42, 188, 84, 1);
  drawClanGuqin(altar-37, 178, 75);
  const lit = sideRoom.puzzle?.note ?? -1;
  const pick = lit >= 0 ? lit : guqin.paused ? 0 : Math.floor(time / 8) % 3;
  rect(ctx, "#fae1ca", altar - 13 + pick * 3, 179 + pick % 2, 4, 3);
  rect(ctx, "#e6f5ffe5", altar + 3 - pick * 4, 182 + pick % 2, 7, 1);
  if (lit >= 0) {
    ellipse(ctx, "#acdfff5a", altar + 3, 182 + lit, 30, 9);
    rect(ctx, "#e5faff", altar - 29, 181 + lit*2, 61, 1);
  }
}

function drawWineJar(x, y) {
  pixelShape("#171b2d", [[x-4,y-23],[x+4,y-23],[x+5,y-16],[x+10,y-12],[x+10,y-3],[x+6,y],[x-7,y],[x-10,y-5],[x-9,y-13],[x-4,y-17]]);
  pixelShape("#99b8ce", [[x-3,y-18],[x+3,y-18],[x+3,y-14],[x+8,y-10],[x+7,y-4],[x+5,y-2],
    [x-6,y-2],[x-8,y-5],[x-7,y-11],[x-3,y-15]]);
  rect(ctx, "#d5e6e7", x - 3, y - 21, 6, 3);
  rect(ctx, "#7f5367", x - 5, y - 16, 10, 2);
  rect(ctx, "#e6d2b6", x - 3, y - 11, 6, 7);
  paintLine("#7d4b60", [[x-2,y-8],[x,y-10],[x+2,y-8],[x,y-5],[x-2,y-8]]);
  rect(ctx, "#eef5ed", x - 7, y - 9, 1, 4);
  rect(ctx, "#57738c", x + 5, y - 10, 2, 6);
}

function drawMoonRoof(camera, width) {
  drawRoofReference(camera, width);
  const crest = 341 - camera;
  for (const guest of roofGuests) drawVillager(guest, camera, ground - 4);
  drawWineJar(crest - 12, ground - 4);
  if (sideRoom.roofSeat) {
    const x = player.x - camera;
    actor(ctx, x, ground, { face: -1, meditating: true, showStaff: false });
    const sip = sideRoom.roofSip ? Math.sin(Math.PI * (1 - sideRoom.roofSip / 100)) : 0;
    rect(ctx, "#bdd0d8", x - 12, ground - 9 - Math.round(sip * 15), 5, 3);
    rect(ctx, "#e5c38a", x - 11, ground - 10 - Math.round(sip * 15), 3, 1);
  }
}

function drawBurialMounds(camera, width) {
  drawBurialReference(camera, width);
  const x = 473 - camera;
  const sealed = guardianRitual;
  rock(x - 16, ground, 39, 14);
  const y = 186 + Math.round(Math.sin(time * .08) * 2);
  ellipse(ctx, sealed ? "#83d6b653" : "#f2ad6855", x, y, 16, 12);
  rect(ctx, sealed ? "#9cdbc4" : "#ebbb79", x - 3, y - 6, 7, 12);
  rect(ctx, "#673b35", x, y - 4, 1, 8);
  rect(ctx, "#673b35", x - 1, y - 1, 4, 1);
  if (sideRoom.seal) {
    for (let i = 0; i < 12; i++) {
      const angle = time * .04 + i * Math.PI / 6;
      rect(ctx, "#ffe19c", x + Math.cos(angle) * 26, y + Math.sin(angle) * 13, 2, 2);
    }
  }
  for (let i = 0; i < 38; i++) {
    const dx = (hash(i + 114) * (width + 45) + time * .24) % (width + 45) - 12;
    const dy = 131 + (hash(i + 22) * 112 - time * .12 + 50000) % 112;
    rect(ctx, sealed ? "#c5d5b88e" : i % 3 ? "#bc78408c" : "#ffd78bbd", dx, dy, i % 4 === 0 ? 2 : 1, 1);
  }
  sideRoom.people.forEach((npc, index) => {
    const joy = sideRoom.celebration > 0;
    const hop = joy ? Math.round(Math.max(0, Math.sin((time + index * 7) * .16)) * 7) : 0;
    drawVillager(npc, camera, ground - hop);
    if (joy) {
      const x = npc.x - camera + 9;
      const y = ground - 59 - (time + index * 11) % 20 * .45;
      rect(ctx, "#f3cc95", x - 2, y, 5, 1);
      rect(ctx, "#ffe3a2", x, y - 2, 1, 5);
    }
  });
  drawGuardian(sideRoom.guardian, camera);
  drawSuibianDrop(camera);
}

function drawGuardian(guardian, camera) {
  guardian.attacks.forEach(attack => drawBossAttack(attack, camera));
  const x = guardian.x - camera;
  if (!guardian.alive && !guardian.fall) return;
  const fall = guardian.alive ? 0 : 1 - guardian.fall / enemyFallFrames;
  const flash = guardian.flinch > 7;
  const breath = reduceMotion ? 0 : Math.round(Math.sin(time * .07) * 2);
  const strike = guardian.attacks.some(attack => attack.delay > 0 && attack.delay < 15);
  ctx.save();
  ctx.globalAlpha *= 1 - fall;
  ellipse(ctx, "#170e1eb8", x - guardian.face * 9, ground, 55, 6);
  ctx.translate(Math.round(x), ground + Math.round(fall * 19));
  ctx.scale(guardian.face, 1);

  pixelShape("#201a2a", [[-55,-13],[-43,-20],[-28,-18],[-17,-9],[-24,0],[-41,0],[-46,-5],[-57,-4]]);
  pixelShape("#201a2a", [[-1,-16],[15,-17],[24,-9],[22,0],[5,0],[-1,-4]]);
  pixelShape("#4a465b", [[-46,-11],[-38,-17],[-27,-14],[-24,-6],[-39,-5]]);
  pixelShape("#514458", [[3,-13],[16,-12],[20,-5],[8,-5]]);
  for (const toe of [-39,-33,8,14]) rect(ctx, "#b2a2a0", toe, -4, 3, 3);

  pixelShape("#201a2a", [[-61,-19],[-58,-35],[-47,-47],[-31,-54],[-13,-55],[4,-48],[16,-34],
    [18,-17],[3,-10],[-29,-8],[-52,-12]]);
  pixelShape("#3a4154", [[-56,-22],[-54,-36],[-44,-46],[-29,-51],[-14,-50],[0,-44],[11,-32],
    [13,-21],[-1,-15],[-30,-13],[-49,-16]]);
  pixelShape("#756766", [[-49,-36],[-37,-45],[-23,-47],[-14,-45],[-24,-36],[-40,-32]]);
  pixelShape("#615764", [[-22,-35],[-14,-46],[-2,-41],[6,-30],[-1,-24],[-17,-24]]);
  pixelShape("#77727b", [[-51,-29],[-41,-32],[-31,-25],[-37,-17],[-51,-21]]);
  for (const [x,y] of [[-48,-32],[-36,-38],[-28,-30],[-25,-45],[-13,-36],[-8,-23],[0,-32]]) {
    rect(ctx, "#3d3747", x, y, 5, 2);
    rect(ctx, "#8a7b75", x+1, y-1, 3, 1);
  }
  paintLine("#86808e", [[-48,-36],[-40,-32],[-30,-25],[-17,-24],[-9,-16]]);
  paintLine("#888590", [[-30,-25],[-23,-35],[-13,-47]]);
  for (const [sx, sy] of [[-42,-39],[-31,-44],[-19,-35],[-38,-26],[-13,-22],[-4,-30]]) {
    pixelShape("#383947", [[sx-4,sy],[sx,sy-4],[sx+4,sy-1],[sx,sy+4]]);
    paintLine(flash ? "#f0d2b5" : "#81a4a7", [[sx-2,sy],[sx,sy-2],[sx+2,sy]]);
    rect(ctx, "#bbd8c4", sx, sy, 1, 1);
  }
  paintLine("#aaa3a7", [[-57,-21],[-48,-17],[-37,-16],[-28,-13],[-5,-15],[12,-21]], 2);
  paintLine("#393442", [[-46,-14],[-36,-12],[-18,-10],[4,-14]]);
  pixelShape("#211b29", [[-57,-19],[-67,-21],[-77,-17],[-83,-10],[-76,-9],[-66,-13],[-58,-13]]);
  paintLine("#625264", [[-79,-12],[-71,-16],[-65,-18],[-58,-16]], 2);

  ctx.translate(strike ? 5 : 0, (flash ? 3 : 0) + breath);
  pixelShape("#201a2a", [[-2,-11],[3,-24],[17,-29],[21,-36],[16,-46],[16,-56],
    [24,-64],[34,-63],[38,-57],[37,-48],[31,-44],[32,-34],[28,-24],[18,-16],[13,-10]]);
  pixelShape(flash ? "#cdbcb7" : "#505368", [[1,-13],[8,-24],[21,-31],[24,-38],[19,-46],[19,-55],
    [26,-60],[32,-58],[33,-51],[27,-44],[29,-36],[26,-26],[17,-19],[11,-12]]);
  paintLine("#8e8794", [[23,-53],[22,-46],[27,-38],[25,-31],[19,-26],[9,-20]], 2);
  for (const [sx,sy] of [[22,-45],[25,-40],[23,-33],[19,-28],[14,-24],[9,-20]]) rect(ctx, "#aea1a3", sx, sy, 4, 1);
  pixelShape("#282335", [[19,-61],[17,-69],[23,-66],[26,-71],[32,-68],[36,-68],[44,-64],[48,-59],[46,-53],[38,-51],
    [32,-49],[24,-52],[20,-56]]);
  pixelShape(flash ? "#f0d4ca" : "#63677b", [[22,-60],[28,-65],[36,-65],[43,-62],[45,-58],[43,-55],[36,-55],[31,-53],[24,-55]]);
  pixelShape("#110e1a", [[30,-56],[39,-56],[46,-57],[43,-53],[36,-52],[31,-53]]);
  rect(ctx, "#292033", 29, -64, 9, 6);
  rect(ctx, "#ec6b61", 31, -63, 6, 4);
  rect(ctx, "#411d31", 34, -63, 2, 4);
  rect(ctx, "#ffd39a", 32, -63, 1, 1);
  rect(ctx, "#7a778a", 26, -64, 3, 2);
  rect(ctx, "#9690a1", 38, -64, 3, 2);
  rect(ctx, "#a6a4b1", 41, -59, 2, 1);
  rect(ctx, "#7f3443", 42, -54, 4, 1);
  if (strike) {
    paintLine("#ffc070", [[32,-62],[40,-59],[47,-60]], 2);
    rect(ctx, "#ffeac0", 34, -63, 2, 2);
  }
  for (const toe of [36,41]) rect(ctx, "#eadbc4", toe, -55, 1, 2);
  ctx.restore();
}

function drawClanGuqin(x, y, width) {
  pixelShape("#231b2c", [[x,y+2],[x+4,y],[x+width-7,y],[x+width,y+3],
    [x+width,y+11],[x+width-8,y+12],[x+5,y+11],[x,y+8]]);
  rect(ctx, "#603f46", x+3, y+2, width-7, 8);
  rect(ctx, "#be9a7e", x+5, y+2, width-12, 1);
  for (let string = 0; string < 7; string++) {
    rect(ctx, string % 2 ? "#b69177" : "#e1ccad", x+6, y+3+string, width-12, 1);
  }
  rect(ctx, "#343044", x+4, y+3, 2, 7);
  rect(ctx, "#343044", x+width-6, y+3, 2, 7);
  for (let marker = 0; marker < 8; marker++) {
    rect(ctx, "#e4c6a8", x+8+Math.round((width-18)*marker/7), y+1, 1, 1);
  }
}

function drawSuibianDrop(camera) {
  if (!memories.has("xuanwuDefeated") || memories.has("suibianFound")) return;
  const progress = 1 - sideRoom.guardian.fall / enemyFallFrames;
  const x = Math.round(sideRoom.guardian.x + (suibianX - sideRoom.guardian.x) * progress - camera);
  const y = ground - 22 - Math.sin(Math.PI * progress) * 34 + Math.sin(time * .12) * 2;
  ellipse(ctx, "#edc28648", x, y, 19, 18);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(.7);
  rect(ctx, "#2c2032", -3, -17, 6, 35);
  rect(ctx, "#c4c8d6", -1, -17, 2, 26);
  rect(ctx, "#fff1d2", 0, -16, 1, 22);
  rect(ctx, "#c9a36f", -4, 7, 8, 2);
  rect(ctx, "#864955", -1, 9, 3, 8);
  ctx.restore();
}

function drawWenEscape(camera, width) {
  drawEscapeReference(camera, width);
  const summit = escapeSummitPortal.x - camera;
  stoneLantern(582 - camera, escapeSteps.at(-1)[2]);
  for (const [worldX, w, y] of [[0,139,ground], ...escapeSteps]) {
    const x = worldX - camera;
    pixelShape("#2b2028", [[x,y],[x+w,y],[x+w-10,y+11],[x+w-20,y+19],[x+28,y+16],[x+11,y+23]]);
    rect(ctx, "#b98169", x + 2, y, w - 4, 2);
    rect(ctx, "#533735", x + 6, y + 3, w - 12, 3);
    paintLine("#b05a40", [[x+w*.31,y+2],[x+w*.34,y+7],[x+w*.25,y+12],[x+w*.28,y+17]], 1);
    for (let chip = 0; chip < 8; chip++) {
      rect(ctx, "#7d5344", x + 6 + hash(worldX + chip) * (w - 12), y + 3 + hash(chip) * 9, 3, 1);
    }
  }
  const bell = 91 - camera;
  paintLine("#6b4654", [[bell-11,ground],[bell-11,ground-28],[bell+11,ground-28],[bell+11,ground]], 3);
  rect(ctx, "#a06b59", bell - 15, ground - 29, 31, 2);
  pixelShape("#c2804e", [[bell-2,ground-26],[bell+3,ground-26],[bell+6,ground-17],[bell+7,ground-14],
    [bell-7,ground-14],[bell-5,ground-19]]);
  rect(ctx, "#e7b176", bell - 6, ground - 14, 13, 1);
  const lava = Math.min(height - 6, sideRoom.run ? escapeLava() : height - 5);
  const heat = ctx.createLinearGradient(0, lava - 17, 0, lava + 19);
  heat.addColorStop(0, "#f43f2400");
  heat.addColorStop(.52, "#ee4e2a91");
  heat.addColorStop(1, "#550f23");
  rect(ctx, heat, 0, lava - 17, width, 36);
  rect(ctx, "#8d242e", 0, lava + 4, width, height - lava);
  rect(ctx, "#c65034", 0, lava, width, 4);
  for (let i = -1; i < 24; i++) {
    const x = i * 30 - (time * .33 % 30);
    rect(ctx, i % 2 ? "#ffbb64" : "#fa7d48", x, lava + i % 3, 8 + hash(i + 28) * 14, 1);
    const emberY = lava - (time * (.23 + hash(i) * .2) + hash(i + 241) * 125) % 133;
    rect(ctx, "#ffc478a8", x + hash(i) * 24, emberY, i % 3 ? 1 : 2, 1);
  }
}

function drawMistRoute(camera) {
  if (!mistTimer) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, .55 + mistTimer / 160);
  for (const [worldX, w, y] of mistSteps) {
    const x = worldX - camera;
    ellipse(ctx, "#eef8f2a6", x + w / 2, y + 1, w * .66, 9);
    pixelShape("#718e98", [[x,y],[x+w,y],[x+w-4,y+5],[x+w-13,y+7],[x+9,y+8],[x+4,y+4]]);
    rect(ctx, "#edf8f5", x + 2, y, w - 3, 2);
    for (let i = 0; i < 7; i++) {
      const px = x - 8 + (i * 12 + time * .44) % (w + 16);
      rect(ctx, "#f2ffff92", px, y - 3 - i % 4 * 2, 5, 1);
    }
  }
  if (mistLetterAvailable()) {
    const x = 704 - camera;
    const y = 73 + Math.round(Math.sin(time * .08) * 2);
    ellipse(ctx, "#e6fcf575", x, y, 14, 12);
    rect(ctx, "#edf2db", x - 6, y - 4, 13, 8);
    paintLine("#8d8d83", [[x-6,y-4],[x,y],[x+6,y-4]], 1);
    rect(ctx, "#726486", x - 1, y, 3, 2);
  }
  ctx.restore();
}

function drawRouteMarker(worldX, camera, tint) {
  const x = Math.round(worldX - camera);
  rect(ctx, "#262136", x - 2, ground - 20, 4, 20);
  pixelShape("#251e2b", [[x-12,ground-20],[x-9,ground-24],[x+6,ground-24],
    [x+13,ground-19],[x+6,ground-14],[x-10,ground-14]]);
  rect(ctx, tint, x - 8, ground - 20, 13, 2);
  rect(ctx, tint, x + 3, ground - 22, 3, 6);
}

function drawDuetGarden(camera, width) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#101731");
  sky.addColorStop(1, "#62748d");
  rect(ctx, sky, 0, 0, width, height);
  const moon = 368 - camera * .29;
  ellipse(ctx, "#a3bfe340", moon, 60, 35, 35);
  ellipse(ctx, "#dce9ee", moon, 60, 23, 23);
  drawAcademy(camera, width);
  rect(ctx, "#252b46", 0, ground, width, height - ground);
  rect(ctx, "#7e8b9b", 0, ground, width, 2);
  const x = 340 - camera;
  const playing = sideRoom.puzzle?.phase === "duet";
  drawVillager({ x: 313, style: "wangji", face: 1, seated: "guqin" }, camera, ground - 1);
  drawVillager({ x: 372, style: "wuxian", face: -1, playing }, camera);
  rect(ctx, "#283346", x - 45, ground - 13, 49, 13);
  rect(ctx, "#81a1b5", x - 47, ground - 17, 53, 4);
  drawClanGuqin(x-43, ground-26, 45);
  if (playing) {
    for (let i = 0; i < 8; i++) {
      const age = sideRoom.puzzle.tick - i * 22;
      if (age < 0 || age > 102) continue;
      const drift = Math.sin(i + age * .039) * 10 + (i % 2 ? 1 : -1) * age * .15;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (105 - age) / 45);
      drawMusicNote(x + drift + (i % 2 ? 28 : -23), ground - 43 - age * .62,
        i % 2 ? "#ffbdc8" : "#c7ebff", i % 3 === 0);
      ctx.restore();
    }
  }
}

function drawMusicNote(x, y, color, paired) {
  ellipse(ctx, "#cab3f62b", x + 2, y - 4, 12, 11);
  rect(ctx, color, x, y - 2, 5, 3);
  rect(ctx, color, x + 4, y - 11, 1, 10);
  if (paired) {
    rect(ctx, color, x + 5, y - 11, 7, 2);
    rect(ctx, color, x + 11, y - 11, 1, 8);
    rect(ctx, color, x + 8, y - 4, 4, 3);
  } else {
    shape(ctx, color, [[x+4,y-11],[x+9,y-9],[x+10,y-5],[x+8,y-6],[x+7,y-8],[x+4,y-9]]);
  }
}

function drawFestivalSkiff(x, y, w, color) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(w / 60, 1);
  const hull = [[-35,-6],[-29,-7],[-23,-3],[24,-3],[33,-7],[36,-7],
    [32,1],[26,6],[18,8],[-20,8],[-29,5]];
  ellipse(ctx, "#18182c80", 1, 9, 36, 3);
  rect(ctx, "#b8917b55", -21, 10, 48, 1);
  pixelShape("#211920", hull);
  pixelShape(color, [[-32,-5],[-22,-1],[22,-1],[33,-5],[27,3],[18,6],[-19,6],[-27,3]]);
  pixelShape("#332321", [[-27,-3],[-20,-2],[24,-2],[28,-3],[22,1],[-22,1]]);
  paintLine("#d19e76", [[-32,-5],[-24,-1],[23,-1],[32,-5]]);
  rect(ctx, "#9c7459", -20, 2, 42, 1);
  rect(ctx, "#b7916e", -13, -3, 5, 2);
  rect(ctx, "#bd9771", 9, -3, 5, 2);
  ctx.restore();
}

function drawFestivalHearts(x, y) {
  for (let i = 0; i < 3; i++) {
    const lift = (sideRoom.release - 63) * .25 + i * 10;
    const top = Math.round(y - lift);
    const outline = [[x-4,top-1],[x-3,top-3],[x-1,top-3],[x,top-2],[x+1,top-3],[x+3,top-3],
      [x+4,top-1],[x+4,top+1],[x,top+5],[x-4,top+1]];
    pixelShape("#a7233c", outline);
    rect(ctx, "#ef4960", x - 3, top - 1, 6, 2);
    rect(ctx, "#ff9b92", x - 2, top - 2, 2, 1);
  }
}

function festivalRise(release) {
  const progress = Math.max(0, Math.min(1, (release - 16) / 175));
  return 184 * progress * progress * (3 - 2 * progress);
}

function festivalLift(age, delay, speed) {
  const launch = Math.max(0, age - delay);
  return launch * speed + launch * launch * .0017;
}

function drawRisingFestivalLantern(x, y, scale, release) {
  const fade = Math.max(0, Math.min(1, (lanternFlightFrames - release) / 46));
  if (fade === 0) return;
  ctx.save();
  ctx.globalAlpha *= fade;
  drawFestivalLantern(x, y, scale * (1 - Math.min(.57, release * .0024)), false);
  ctx.restore();
}

function festivalElapsed(room) {
  const age = Math.max(0, (room.release || 0) - lanternReleaseFrame);
  const duration = (room.festivalMemories?.length ?? 0) * festivalMemoryFrames;
  return age - Math.min(duration, Math.max(0, age - festivalMemoryStart));
}

function festivalEndFrame(room) {
  return lanternReleaseFrame + (room.festivalMemories?.length ?? 0) * festivalMemoryFrames + lanternFlightFrames;
}

function drawTerraceShore(camera, width, rise) {
  const sky = ctx.createLinearGradient(0, -rise, 0, 143);
  sky.addColorStop(0, "#101327");
  sky.addColorStop(.58, "#24233c");
  sky.addColorStop(1, "#574157");
  rect(ctx, sky, 0, -rise, width, height + rise);
  for (let i = 0; i < 87; i++) {
    const x = hash(i + 481) * 785 - camera * .09 - 18;
    const y = -184 + hash(i + 817) * 285;
    rect(ctx, i % 6 === 0 ? "#f7dabc99" : "#abb8db59", x, y, 1, 1);
  }

  const centerCamera = Math.max(0, terraceCenter - width / 2);
  const moon = width * .82 - (camera - centerCamera) * .13;
  const moonY = 42;
  const halo = ctx.createRadialGradient(moon, moonY, 9, moon, moonY, 53);
  halo.addColorStop(0, "#ffd19e77");
  halo.addColorStop(1, "#ffd19e00");
  rect(ctx, halo, moon - 53, moonY - 53, 106, 106);
  ellipse(ctx, "#ffe2ac", moon, moonY, 25, 25);
  ellipse(ctx, "#f5cd92", moon + 1, moonY + 1, 23, 23);
  for (let i = 0; i < 33; i++) {
    const angle = i * 2.399;
    const distance = Math.sqrt(hash(i + 13)) * 21;
    const x = moon + Math.cos(angle) * distance;
    const y = moonY + Math.sin(angle) * distance;
    rect(ctx, i % 3 ? "#cc9b714f" : "#fff1bd9e", x, y, 2 + hash(i) * 3, 1 + i % 2);
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 111 - camera * .16 - 52, y = 49 + hash(i + 89) * 34;
    pixelShape("#59506947", [[x,y+5],[x+23,y+4],[x+31,y],[x+52,y+1],
      [x+66,y+6],[x+94,y+8],[x+57,y+11],[x+12,y+9]]);
  }

  const shore = 140;
  const water = ctx.createLinearGradient(0, shore, 0, height);
  water.addColorStop(0, "#615067");
  water.addColorStop(.48, "#3d3855");
  water.addColorStop(1, "#252940");
  rect(ctx, water, 0, shore, width, height - shore);
  const distant = { ...hallPalettes.lake, wall: "#433849", frame: "#332b40",
    trim: "#51465b", roof: "#31293c", tile: "#41354b", ridge: "#59475d", paper: "#776072" };
  const lit = { ...hallPalettes.lake, wall: "#594236", frame: "#2c2227",
    trim: "#896249", roof: "#1b2839", tile: "#35475a", ridge: "#607385", paper: "#ffda8b" };
  for (let i = 0; i < 12; i++) {
    backgroundHall(62 * i - camera * .31 - 26, shore - 14, .46 + hash(i + 51) * .24, distant, 4, false);
  }
  const houses = [[-10,.68,4],[78,.86,5],[145,.68,4],[329,1.1,7],[472,.65,4],[573,.9,6],[689,.83,5],[783,.77,5]];
  const shoreCamera = Math.round(camera * .61);
  for (const [worldX, scale, bays] of houses) {
    const x = worldX - shoreCamera;
    if (worldX === -10 || worldX === 145 || worldX === 472) {
      backgroundHall(x, shore - 24, scale * .84, lit, bays - 1);
    }
    backgroundHall(x, shore - 4, scale, lit, bays);
    for (let i = 0; i < bays; i++) {
      const windowX = x + (i - (bays - 1) / 2) * 20 * scale;
      for (let j = 0; j < 5; j++) {
        rect(ctx, j % 2 ? "#d6a57c42" : "#f3c78d68",
          windowX - 4 + (hash(worldX + i * 9 + j) - .5) * 7, shore + 9 + j * 2, 5 + hash(j + i) * 6, 1);
      }
    }
    for (const side of [-1, 1]) drawFestivalLantern(x + side * (bays * 10 - 5) * scale, shore - 20 * scale, .48, false);
  }
  rect(ctx, "#33272d", 0, shore - 4, width, 5);
  rect(ctx, "#94745c", 0, shore - 5, width, 1);
  for (let x = -(shoreCamera % 16); x < width; x += 16) {
    rect(ctx, "#3a2c30", x, shore - 13, 2, 19);
    rect(ctx, "#a58769", x, shore - 13, 2, 1);
  }
  rect(ctx, "#785a47", 0, shore - 10, width, 1);
  rect(ctx, "#6b4b3f", 0, shore - 7, width, 1);

  for (let i = 0; i < 124; i++) {
    const x = hash(i + 50) * 810 - camera * .77 + Math.sin(time * .021 + i) * 4;
    const y = shore + 5 + hash(i + 208) * (ground + 22 - shore);
    rect(ctx, i % 4 ? "#bfa6bf43" : "#edc69074", x, y, 3 + hash(i + 97) * 20, 1);
  }
  for (let i = 0; i < 24; i++) {
    const x = 24 + i * 33 - camera * .84;
    const y = shore + 7 + hash(i + 261) * (ground - shore - 8) + Math.sin(time * .038 + i) * .7;
    if (i % 3 === 1) drawFestivalLantern(x, y, .58 + hash(i + 4) * .3, true);
    else lotus(portalDecorationX(x, camera, y, 7, 7), y, .36 + hash(i + 38) * .22, "#f2aed0");
  }
}

function drawTerraceDock(camera, width, y) {
  rect(ctx, "#3d2c2d", 0, y, width, height - y);
  rect(ctx, "#b28969", 0, y, width, 1);
  const worldCamera = Math.round(camera);
  const first = Math.floor(worldCamera / 10) - 2;
  for (let i = first; i * 10 < worldCamera + width + 32; i++) {
    const x = i * 10 - worldCamera;
    const skew = Math.round((x - width / 2) * .12);
    pixelShape(i % 3 ? "#6f5041" : "#87614d",
      [[x,y+1],[x+9,y+1],[x+skew+10,height],[x+skew,height]]);
    paintLine("#b68a6a", [[x+1,y+2],[x+skew+2,height]]);
    const grain = y + 5 + hash(i + 790) * 13;
    rect(ctx, "#47332c", x + 5, grain, 2, 4);
  }
  for (let i = Math.floor(worldCamera / 27) - 1; i * 27 < width + worldCamera; i++) {
    const wx = i * 27;
    if (Math.abs(wx - terraceCenter) < 42) continue;
    const x = wx - worldCamera;
    if (Math.abs(wx + 27 - terraceCenter) >= 42) {
      rect(ctx, "#372a2c", x, y - 14, 28, 4);
      rect(ctx, "#926c51", x, y - 14, 28, 1);
      rect(ctx, "#524034", x, y - 7, 28, 3);
    }
    rect(ctx, "#31252a", x - 2, y - 20, 7, 25);
    rect(ctx, "#936d51", x - 1, y - 19, 4, 22);
    rect(ctx, "#c0956f", x, y - 19, 3, 1);
  }
}

function drawLanternTerrace(camera, width) {
  const age = sideRoom.release || 0;
  const release = festivalElapsed(sideRoom);
  const rise = Math.round(festivalRise(release));
  ctx.save();
  ctx.translate(0, rise);
  drawTerraceShore(camera, width, rise);
  const spacing = Math.min(56, (width - 31) / 7);
  const center = terraceCenter - camera;
  terraceFriends.forEach((style, i) => {
    const back = i < 7;
    const slot = back ? i - 3 : [-3.22,-2.24,-1.26,1.26,2.24,3.22][i - 7];
    const x = center + slot * spacing;
    const y = (back ? 156 : 185) + Math.sin(time * .052 + i * 1.47) * 1.8;
    const delay = (i % 7) * 5 + (back ? 8 : 3);
    const lift = Math.max(0, release - delay);
    drawFestivalSkiff(x, y, spacing * (back ? .7 : .82), back ? "#8c6954" : "#a57a5c");
    drawVillager({ x: camera + x, style, face: x <= center ? 1 : -1,
      seated: "boat", figureScale: back ? .65 : .77, festivalLift: lift }, camera, y);
    const drift = (x < center ? -1 : 1) * lift * .13;
    const lanternY = y - 22 - festivalLift(release, delay, .65 + (i % 4) * .065);
    drawRisingFestivalLantern(x + (x < center ? 8 : -8) + drift, lanternY, back ? .65 : .8, release);
  });
  if (memories.has("studentReply")) drawGuestSkiff(center - spacing * 1.6, 137, spacing, release, false);
  if (memories.has("duelPeace")) drawGuestSkiff(center + spacing * 1.65, 135, spacing, release, true);
  const cansuAboard = cansuAtFestival();
  const departure = age;
  const board = Math.min(1, departure / 44);
  const boatY = ground - 6 - Math.min(1, departure / 70) * 14 + Math.sin(time * .046) * 1.8;
  const dockExtent = Math.max(0, 1 - departure / 78);
  const dockY = ground + (1 - dockExtent) * 32;
drawTerraceDock(camera, width, dockY);
  drawFestivalSkiff(center, boatY, Math.max(53, Math.min(96, width * .21)), "#b58c68");
  if (age) {
    const kiss = Math.max(0, Math.min(1, (age - 51) / 19, (kissEndFrame - age) / 17));
    const gap = 17 - kiss * 5.5;
    const heroX = (sideRoom.boardHero - camera) * (1 - board) + (center - gap) * board;
    const sageX = (sideRoom.boardSage - camera) * (1 - board) + (center + gap) * board;
    const y = ground * (1 - board) + boatY * board;
    if (kiss > .1) ellipse(ctx, "#f5afbc25", center, y - 26, 31, 24);
    let paired = false;
    if (kiss > .22) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(heroX - 28, y - 75, sageX - heroX + 56, 70);
      ctx.clip();
      paired = overhaulSprites.draw(ctx, pairedNurClip("pair_batu_kiss"), center, y + 14,
        { step: Number(kiss > .63), scale: .86 });
      ctx.restore();
    }
    if (!paired) {
      actor(ctx, heroX, y, { face: 1, meditating: board >= .8, showStaff: false, scale: .93, embrace: kiss, kissPose: kiss > .6 });
      actor(ctx, sageX, y, { wise: true, face: -1, meditating: board >= .8, boat: board >= .8 && kiss < .23,
        showStaff: false, armored: true, scale: .96,
        embrace: kiss, kissPose: kiss > .6 });
    }
    if (equipped.has("escape") && !cansuAboard) drawRabbit(heroX - 19, y, false, 1, false, ctx, true);
    if (kiss > .6) drawFestivalHearts(center, y - 46);
    if (!ui.dialogue.hidden) positionDialogue(sageX, width, y - 59);
  }
  if (cansuAboard) {
    const x = Math.min(width - 29, center + spacing * 2.12);
    const y = 202 + Math.min(1, age / 75) * 17 + Math.sin(time * .054 + 2) * 1.5;
    drawFestivalSkiff(x, y, Math.min(69, Math.max(47, spacing * 1.24)), "#ba8d69");
    drawCansuSprite(x - 9, y, { scale: .79, seated: true });
    drawRabbit(x + 12, y, false, 1, false, ctx, true);
    drawRisingFestivalLantern(x + 10 + release * .14, y - 24 - festivalLift(release, 13, .72), .86, release);
  }
  const lanternX = center;
  const lanternY = boatY - (age >= 50 && age <= kissEndFrame ? 7 : 16) - festivalLift(release, 0, .78);
  drawRisingFestivalLantern(lanternX + release * .23, lanternY, 1.55, release);
  ctx.globalAlpha = Math.max(0, 1 - release / 155);
  const colors = [["guqin","#acdfff"], ["lan-gift","#e16783"], ["duet","#bca8f7"], ["yiling","#e6bd8e"], ["lakeNote","#ffe1a0"]];
  colors.filter(([key]) => memories.has(key)).forEach(([,color], i) => {
    const x = lanternX - 32 + i * 15 + Math.sin(time * .04 + i) * 3;
    const y = lanternY + 5 - (time + i * 11) % 29;
    rect(ctx, color, x, y, 2, 2);
    rect(ctx, color, x - 2, y + 1, 6, 1);
  });
  ctx.restore();
  const memoryAge = age - lanternReleaseFrame - festivalMemoryStart;
  const card = sideRoom.festivalMemories?.[Math.floor(memoryAge / festivalMemoryFrames)];
  if (card) drawFestivalMemory(width, card, memoryAge % festivalMemoryFrames);
}

function drawGuestSkiff(x, y, spacing, release, reunion) {
  const bob = Math.sin(time * .054) * 2;
  const foot = y + bob;
  drawFestivalSkiff(x, foot, Math.min(67, spacing * 1.22), reunion ? "#906950" : "#a78062");
  if (reunion) {
    ctx.save();
    ctx.translate(x, foot);
    ctx.scale(.59, .59);
    drawDuelFighter(-11, 0, 1, true, 0, 0, 0, 0, .85);
    drawDuelFighter(11, 0, -1, false, 0, 0, 0, 0, .85);
    ctx.restore();
  } else {
    ["traveler-umber", "traveler-jade", "traveler-slate"].forEach((style, i) => {
      drawVillager({ x: x + (i - 1) * Math.min(14, spacing * .37), style, face: i === 2 ? -1 : 1,
        seated: "boat", figureScale: .56, festivalLift: release }, 0, foot);
    });
  }
  const rise = festivalLift(release, reunion ? 26 : 32, .79);
  drawRisingFestivalLantern(x + release * .11, foot - 23 - rise, .83, release);
}

function cansuAtFestival() {
  return memories.has("windTravelerFreed") || memories.has("reunitedWithCansu");
}

function drawFestivalMemory(width, [key, title, tint], age) {
  const half = Math.min(96, width * .43);
  const x = width / 2;
  const y = 107;
  ctx.save();
  ctx.globalAlpha = Math.min(1, age / 15, (festivalMemoryFrames - age) / 18);
  rect(ctx, "#101325be", 0, 15, width, height - 30);
  rect(ctx, tint, x - half - 1, y - 45, half * 2 + 2, 96);
  const sky = ctx.createLinearGradient(0, y - 44, 0, y + 50);
  sky.addColorStop(0, "#202443");
  sky.addColorStop(1, "#66506b");
  rect(ctx, sky, x - half, y - 44, half * 2, 94);
  ellipse(ctx, tint + "79", x + half * .52, y - 20, 13, 13);
  const base = y + 32;
  rect(ctx, "#282737", x - half, base + 2, half * 2, 16);
  if (key === "duelPeace") {
    drawDuelFighter(x - 11, base, 1, true, 0, 0, 0, 0, .93);
    drawDuelFighter(x + 11, base, -1, false, 0, 0, 0, 0, .93);
  } else if (key === "roofToast") {
    drawVillager({ x: x-29, face:1, style:"wuxian", seated:"cup",figureScale:.8 }, 0, base);
    drawVillager({ x: x+28, face:-1, style:"wangji", seated:"cup",figureScale:.8 }, 0, base);
    drawWineJar(x, base);
  } else if (key === "studentReply") {
    drawVillager({ x: x-28, face:1, style:"traveler-jade", figureScale:.74 }, 0, base);
    drawVillager({ x: x+26, face:-1, style:"traveler-umber", figureScale:.74 }, 0, base);
    rect(ctx, "#fff5d2", x-8, base-26, 16, 10);
    paintLine("#a46a73", [[x-8,base-26],[x,base-21],[x+7,base-26]], 1);
  } else if (key === "guqin") {
    drawVillager({ x: x, face:1, style:"lan-yi", seated:"guqin", figureScale:.9 }, 0, base);
    rect(ctx, "#9e827b", x-35, base-13, 70, 3);
    for (let i=0;i<4;i++) drawMusicNote(x+22+i*8, base-25-i*6, tint, i%2===0);
  } else {
    const ghost = key === "academyLesson";
    const sit = ghost || key === "meditation";
    actor(ctx, x-14, base, { face:1, meditating:sit, showStaff:false, scale:.94 });
    ctx.save();
    if (ghost) ctx.globalAlpha *= .63;
    actor(ctx, x+14, base, { wise:true, spectral:ghost, face:-1, meditating:sit, showStaff:false, scale:.94,
      armored:!ghost, embrace:ghost ? .5 : 0 });
    ctx.restore();
  }
  ctx.fillStyle = "#fff0e2";
  ctx.font = "bold 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, x, y + 69);
  ctx.restore();
}

function drawInterior(camera, width, classroom) {
  const backdrop = ctx.createLinearGradient(0, 0, 0, ground);
  backdrop.addColorStop(0, "#10172a");
  backdrop.addColorStop(.5, classroom ? "#344965" : "#293c57");
  backdrop.addColorStop(1, "#111827");
  rect(ctx, backdrop, 0, 0, width, height);
  for (let i = 0; i < 9; i++) {
    const x = i * 108 + 16 - camera;
    rect(ctx, "#131927", x - 4, 38, 98, 112);
    const paper = ctx.createLinearGradient(0, 45, 0, 147);
    paper.addColorStop(0, "#809bb9");
    paper.addColorStop(.61, "#c2d7e7");
    paper.addColorStop(1, "#7195b6");
    rect(ctx, paper, x, 46, 89, 98);
    for (let slat = 0; slat < 90; slat += 8) rect(ctx, "#25374a", x + slat, 46, 2, 98);
    for (const cross of [68, 107, 132]) rect(ctx, "#3d5269", x, cross, 89, 2);
    rect(ctx, "#251e2b", x - 13, 20, 9, 160);
    rect(ctx, "#665762", x - 12, 40, 2, 112);
  }
  rect(ctx, "#141827", 0, 27, width, 13);
  rect(ctx, "#5d5265", 0, 27, width, 2);
  rect(ctx, classroom ? "#252734" : "#6e4e47", 0, 150, width, height - 150);
  for (let row = 0; row < 10; row++) {
    const y = 152 + row * 10;
    rect(ctx, classroom ? "#47566c" : "#bd8a64", 0, y, width, 1);
    for (let plank = -1; plank < 25; plank++) {
      const x = plank * 49 + row % 2 * 21 - camera;
      rect(ctx, classroom ? "#151d2b" : "#4c3438", x, y, 1, 10);
      rect(ctx, classroom ? "#64829a49" : "#e2b38161", x + 9, y + 3, 20, 1);
    }
  }
  rect(ctx, "#1c1b28", 0, ground + 1, width, 4);
}

function drawSoupBowl(x, y, steam = true) {
  rect(ctx, "#e4e0d3", x - 7, y, 15, 2);
  pixelShape("#98aab1", [[x-7,y+2],[x+8,y+2],[x+5,y+6],[x-4,y+6]]);
  rect(ctx, "#8d513d", x - 5, y + 1, 10, 1);
  rect(ctx, "#f3d59a", x - 2, y, 4, 2);
  rect(ctx, "#627992", x - 3, y + 4, 8, 1);
  rect(ctx, "#e6c7ad", x + 3, y + 1, 2, 1);
  if (!steam) return;
  for (let i = 0; i < 3; i++) {
    const lift = (time * .27 + i * 7) % 18;
    rect(ctx, "#e9f4fa7b", x + Math.sin(time * .085 + i) * 3, y - 3 - lift, 2, 2);
  }
}

function drawRestaurant(camera, width) {
  drawInterior(camera, width, false);
  const diners = [["traveler-jade", "traveler-umber"], ["yanli", "ning"], ["xichen", "huaisang"], ["cheng", "qing"]];
  soupTables.forEach((table, index) => {
    const x = table - camera;
    if (x < -80 || x > width + 80) return;
    const lamp = x + 8;
    rect(ctx, "#1f1a28", lamp - 1, 25, 2, 41);
    ellipse(ctx, "#ffbf6f29", lamp, 71, 32, 27);
    rect(ctx, "#3b2831", lamp - 11, 63, 22, 21);
    for (let bar = -8; bar <= 8; bar += 4) rect(ctx, "#f2c47b", lamp + bar, 67, 2, 14);
    rect(ctx, "#c59861", lamp - 12, 63, 24, 2);
    const pair = diners[index];
    drawVillager({ x: table - 29, style: pair[0], face: 1, seated: "cup" }, camera, ground);
    drawVillager({ x: table + 9, style: pair[1], face: -1, seated: "cup", figureScale: .9 }, camera, ground - 23);
    rect(ctx, "#392937", x - 20, ground - 16, 40, 15);
    rect(ctx, "#815947", x - 22, ground - 19, 44, 5);
    rect(ctx, "#d9a37a", x - 21, ground - 19, 42, 1);
    for (const leg of [-15, 12]) rect(ctx, "#6c473c", x + leg, ground - 13, 4, 13);
    drawSoupBowl(x - 10, ground - 25);
    if (sideRoom.seat !== table || !sideRoom.sipping) drawSoupBowl(x + 11, ground - 25, sideRoom.seat !== table || !sideRoom.served);
    if (sideRoom.seat !== table) rect(ctx, "#7e554a", x + 22, ground - 2, 19, 3);
  });
  if (sideRoom.seat) {
    const x = player.x - camera;
    actor(ctx, x, ground, { face: -1, meditating: true, showStaff: false, scale: .85 });
    if (sideRoom.sipping) {
      const sip = Math.sin((74 - sideRoom.sipping) / 74 * Math.PI);
      drawSoupBowl(x - 8, ground - 12 - sip * 14);
    }
  }
}

function drawClassroom(camera, width) {
  drawInterior(camera, width, true);
  const head = 390 - camera;
  rect(ctx, "#a4bfd3", head - 52, 53, 104, 61);
  rect(ctx, "#546d89", head - 52, 53, 104, 3);
  paintLine("#658cab", [[head-35,91],[head-23,80],[head-8,82],[head,69],[head+13,82],[head+24,79],[head+37,91]], 2);
  rect(ctx, "#323247", head - 51, 154, 102, 17);
  rect(ctx, "#8091a6", head - 53, 153, 106, 2);
  drawVillager({ x: 390, face: -1, style: "qiren", seated: "study" }, camera, 154);
  rect(ctx, "#342c3b", head - 28, 141, 56, 13);
  rect(ctx, "#ad8c77", head - 30, 138, 60, 3);
  rect(ctx, "#f0e3ce", head - 12, 135, 25, 3);
  for (const [i, x] of [111, 198, 285, 496, 582, 669].entries()) {
    for (const row of [0, 1]) {
      const y = row ? 199 : 171;
      const offset = x + (row ? 8 : 0);
      drawVillager({ x: offset, style: i === 2 ? "traveler-jade" : i % 3 ? "wangji" : "xichen", face: x < classroomDesk ? 1 : -1,
        seated: "study", figureScale: row ? .86 : .67 }, camera, y);
      drawStudyDesk(offset - camera, y, i * 19 + row * 13, true);
    }
  }
  const desk = classroomDesk - camera;
  rect(ctx, "#5d4d6b", desk - 17, ground - 3, 34, 4);
  rect(ctx, "#a290a3", desk - 15, ground - 4, 30, 1);
  if (sideRoom.lessonSeat) {
    const closeness = Math.max(0, Math.min(1, (sideRoom.vision - 40) / 18, (109 - sideRoom.vision) / 18)) || 0;
    actor(ctx, desk - Math.round(5 * closeness), ground, { face: 1, meditating: true, showStaff: false,
      embrace: closeness || undefined, kissPose: closeness > .65 });
  }
  drawStudyDesk(desk, ground, 0, sideRoom.lessonSeat && !sideRoom.vision);
  if (sideRoom.vision) drawLessonVision(desk);
}

function drawStudyDesk(x, y, offset, writing) {
  rect(ctx, "#392e39", x - 20, y - 10, 41, 10);
  rect(ctx, "#937a6d", x - 22, y - 13, 45, 3);
  rect(ctx, "#eee5d4", x - 9, y - 16, 18, 4);
  rect(ctx, "#9a8690", x, y - 16, 1, 4);
  rect(ctx, "#7d6974", x - 7, y - 15, 5, 1);
  if (!writing) return;
  const line = Math.floor((time + offset) / 27) % 5;
  const pen = Math.floor((time + offset) / 4) % 7;
  rect(ctx, "#826677", x + 2, y - 15, Math.min(6, 1 + line + Math.floor(pen / 2)), 1);
  const penX = x + pen - 2;
  const penY = y - 15 - (pen % 3 === 0 ? 1 : 0);
  paintLine("#826c85", [[x+10,y-21],[penX+4,penY-6]], 3);
  rect(ctx, "#e0ac94", penX + 3, penY - 6, 3, 2);
  paintLine("#493342", [[penX,penY],[penX+5,penY-8]], 1);
  rect(ctx, "#b88562", penX + 4, penY - 7, 1, 3);
}

function drawLessonVision(desk) {
  const age = sideRoom.vision;
  const contact = Math.max(0, Math.min(1, (age - 40) / 18, (109 - age) / 18));
  const x = desk + 28 - contact * 10;
  const y = ground - 138 * (1 - Math.min(1, age / 58)) - Math.max(0, age - 97) * 2.15;
  const opacity = Math.min(.7, age / 27, (162 - age) / 54);
  ctx.save();
  ctx.globalAlpha = opacity;
  ellipse(ctx, "#8bd7ff45", x, y - 19, 19, 29);
  actor(ctx, x, y, { wise: true, spectral: true, face: -1, meditating: contact > .5,
    gait: contact > 0, showStaff: false, embrace: contact * .58, kissPose: contact > .65 });
  for (let i = 0; i < 8; i++) {
    rect(ctx, "#b4ebff", x + Math.sin(i * 1.8 + age * .05) * (13 + i), y - 41 + (age + i * 9) % 48, 2, 1);
  }
  ctx.restore();
}

function drawSideRoom() {
  const width = canvas.width;
  const focus = sideRoom.theme === "terrace" ? .5 : .38;
  const viewX = sideRoom.release ? terraceCenter : player.x;
  const camera = Math.min(Math.max(0, viewX - width * focus), sideRoom.length - width);
  if (sideRoom.theme === "spring") drawColdSpring(camera, width);
  else if (sideRoom.theme === "yiling") drawBurialMounds(camera, width);
  else if (sideRoom.theme === "escape") drawWenEscape(camera, width);
  else if (sideRoom.theme === "duet") drawDuetGarden(camera, width);
  else if (sideRoom.theme === "terrace") drawLanternTerrace(camera, width);
  else if (sideRoom.theme === "restaurant") drawRestaurant(camera, width);
  else if (sideRoom.theme === "classroom") drawClassroom(camera, width);
  else if (sideRoom.theme === "meditation") drawMoonSanctuary(camera, width);
  else if (sideRoom.theme === "wind") drawWindTrail(camera, width);
  else drawMoonRoof(camera, width);
  if (!sideRoom.release) {
    if (hasWoodenRoomExit()) drawWoodenRoomExit(camera);
    else drawPortal(roomEntryPortal, current.theme, camera);
    if (sideRoom.theme === "escape" && sideRoom.finished) drawPortal(escapeSummitPortal, current.theme, camera);
  }
  if (!sideRoom.release && !(sideRoom.theme === "terrace" && cansuAtFestival())) drawCompanion(camera);
  if (!sideRoom.release && !sideRoom.meditatingTogether) drawSageEscort(camera);
  if (sideRoom.sisterHug) {
    const { frame, face } = sideRoom.sisterHug;
    const embrace = Math.min(1, frame / sisterApproachFrames, (sisterApproachFrames + sisterHugFrames - frame) / 13);
    actor(ctx, player.x - camera, ground, { face, showStaff: false, embrace });
    drawWindTraveler(windTraveler.x - camera);
    drawCinemaBars(width, Math.min(12, frame, sisterApproachFrames + sisterHugFrames - frame));
  } else if (!sideRoom.seat && !sideRoom.release && !sideRoom.lessonSeat && !sideRoom.roofSeat && !sideRoom.meditatingTogether) drawPlayer(camera, width);
  if (sideRoom.theme === "yiling") drawShadowHands(camera);
  if (sideRoom.roomSpeech && !ui.dialogue.hidden) {
    const { x, y } = sideRoom.roomSpeech;
    positionDialogue(x - camera, width, y);
  }
  if (!ui["guqin-puzzle"].hidden) positionRoomPanel(ui["guqin-puzzle"], 340, camera, width, 119);
  if (!ui["academy-lesson"].hidden) positionRoomPanel(ui["academy-lesson"], 390, camera, width, 108);
  if (sideRoom.release) drawCinemaBars(width, Math.min(15, sideRoom.release));
  positionSceneCue(camera, width);
}

function drawWindTrail(camera, width) {
  drawChimesReference(camera, width);
  for (let i = 0; i < windChimes.length; i++) {
    const x = windChimes[i] - camera;
    if (x < -45 || x > width + 45) continue;
    const lit = sideRoom.rungChimes.has(i);
    const sway = reduceMotion ? 0 : Math.round(Math.sin(time * (lit ? .16 : .07) + i) * (lit ? 6 : 3));
    rect(ctx, "#535b73", x - 19, ground - 83, 5, 82);
    rect(ctx, "#8c8890", x - 18, ground - 80, 1, 75);
    pixelShape("#252c46", [[x-25,ground-79],[x-14,ground-88],[x+15,ground-89],
      [x+24,ground-83],[x+26,ground-77],[x-24,ground-76]]);
    rect(ctx, "#c0a397", x - 19, ground - 79, 39, 2);
    paintLine("#e4cfb5", [[x,ground-76],[x+sway,ground-59]], 1);
    pixelShape(lit ? "#f5ca92" : "#96b4bc", [[x+sway-6,ground-60],[x+sway+5,ground-60],
      [x+sway+6,ground-53],[x+sway+9,ground-49],[x+sway-9,ground-49]]);
    rect(ctx, "#454157", x + sway - 7, ground - 50, 14, 2);
    paintLine("#d8bb9b", [[x+sway,ground-49],[x+sway*2,ground-38]], 1);
    rect(ctx, "#bc7489", x + sway * 2 - 2, ground - 39, 5, 8);
    if (sideRoom.chimeRing?.index === i) {
      const age = sideRoom.chimeRing.age;
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - age / 86);
      drawMusicNote(x + 11 + age * .24, ground - 58 - age * .36, "#ffe6a9", i === 1);
      drawMusicNote(x - 12 - age * .14, ground - 63 - age * .2, "#c0eff7", false);
      ctx.restore();
    }
    stoneLantern(x + 34, ground);
  }
  if (!sideRoom.sisterHug) drawWindTraveler(windTraveler.x - camera);
}

function drawWindTraveler(x) {
  if (!memories.has("windTravelerFreed")) return;
  const age = sideRoom.windRelease ?? 90;
  if (!reduceMotion && age < 90) drawWindArrivalLight(x, age);
  if (!reduceMotion && age < 12) return;
  const hug = sideRoom.sisterHug;
  const direction = hug ? -hug.face : player.x < windTraveler.x ? -1 : 1;
  const appearance = reduceMotion ? 1 : Math.max(0, Math.min(1, (age - 12) / 30));
  const contact = hug && hug.frame >= sisterApproachFrames;
  const hands = contact && hug.frame > sisterApproachFrames + sisterHugFrames - 13;
  const clip = contact ? (hands ? "cansu_join_hands" : "cansu_embrace")
    : age < 41 ? "cansu_materialize" : hug && hug.frame < sisterApproachFrames * .55 ? "cansu_walk" : hug ? "cansu_greet"
    : sideRoom.roomSpeech ? "cansu_talk" : Math.abs(player.x - windTraveler.x) < 46 ? "cansu_idle" : "cansu_side";
  const step = contact && !hands ? Number(hug.frame >= sisterApproachFrames + 3) : undefined;
  overhaulSprites.draw(ctx, clip, x, ground, {
    face: direction, step, ticks: age < 41 ? age - 12 : hug?.frame ?? time, opacity: appearance, scale: .99
  });
}

function drawCansuSprite(x, y, { face = 1, scale = 1, embrace = 0, seated = false } = {}) {
  overhaulSprites.draw(ctx, seated ? "cansu_boat" : embrace ? "cansu_greet" : "cansu_idle",
    x, y, { face, scale, ticks: time, step: embrace ? Number(embrace > .45) : undefined });
}

function drawWindArrivalLight(x, age) {
  const pool = Math.min(1, (age + 2) / 10) * Math.min(1, (90 - age) / 26);
  overhaulSprites.draw(ctx, "golden_seal", x, ground - 3, { scale: .81, opacity: pool });
  overhaulSprites.draw(ctx, "golden_ascension", x, ground, { scale: 1.2, opacity: pool * .74 });
  ctx.save();
  ctx.globalAlpha *= pool;
  ellipse(ctx, "#ffc86e40", x, ground - 1, 30, 7);
  ellipse(ctx, "#ffdf91", x, ground - 1, 14, 3);
  if (age >= 7 && age < 56) {
    const beam = Math.min(1, (age - 6) / 9, (56 - age) / 17);
    ctx.save();
    ctx.globalAlpha *= beam;
    const gold = ctx.createLinearGradient(0, 0, 0, ground);
    gold.addColorStop(0, "#fff8cf");
    gold.addColorStop(.58, "#ffdc82bb");
    gold.addColorStop(1, "#ffc97108");
    for (const [left, width] of [[19, 38], [11, 22], [6, 12]]) rect(ctx, gold, x - left, 0, width, ground);
    ctx.restore();
  }
  if (age >= 14) {
    for (let i = 0; i < 33; i++) {
      const drift = (age * (1 + i % 4 * .3) + i * 13) % 92;
      const dx = (hash(i + 414) - .5) * (40 + age * .32);
      const y = ground - 5 - drift * (i % 3 ? 1.2 : 1.9);
      const size = i % 6 === 0 ? 2 : 1;
      rect(ctx, i % 2 ? "#fff1bd" : "#eab067", x + dx, y, size, size);
      if (size === 2 && (i + Math.floor(age / 5)) % 2) rect(ctx, "#ffd784", x + dx - 1, y + 1, 4, 1);
    }
  }
  ctx.restore();
}

function drawMoonSanctuary(camera, width) {
  drawMeditationReference(camera, width);
  const center = 340 - camera;
  for (const dx of [-77, 77]) stoneLantern(center + dx, ground);
  rect(ctx, "#746e89", center - 64, ground - 5, 128, 5);
  for (const dx of [-16, 16]) {
    rect(ctx, "#493857", center + dx - 13, ground - 5, 26, 4);
    rect(ctx, "#bc8eae", center + dx - 11, ground - 6, 22, 2);
  }
  if (!sideRoom.meditatingTogether) return;
  const foot = ground - 5;
  actor(ctx, center - 16, foot, { face: 1, meditating: true, showStaff: false });
  const baseOutfit = !equipped.has("lan-gift") && !equipped.has("lakeNote");
  actor(ctx, center + 16, foot, { wise: true, face: -1, armored: true, meditating: true,
    showStaff: false, scale: baseOutfit ? .94 : 1.06 });
  const pulse = (Math.sin(time * .052) + 1) * .5;
  ellipse(ctx, "#efb2df25", center, foot - 17, 35 + pulse * 12, 24 + pulse * 5);
  for (let i = 0; i < 14; i++) {
    const age = (time + i * 13) % 102;
    rect(ctx, i % 3 ? "#d6ddf6" : "#ffd6bd", center + Math.sin(i + age * .036) * (14 + i), foot - 7 - age * .51, 1, 2);
  }
}

function drawAcademy(camera, width) {
  const court = 328 - camera * .67;
  const tiles = hallPalettes.academy;
  const skyline = [[-1,162],[62,112],[123,127],[202,92],[273,115],[362,102],[455,116],[555,91],[666,136],[width+100,204]];
  shape(ctx, "#101b30", [...skyline.map(([x,y]) => [x - camera*.13, y]), [width+1, ground], [-1, ground]]);
  shape(ctx, "#2b4562", [[court-174,140],[court+166,140],[court+275,ground],[court-299,ground]]);
  shape(ctx, "#486582", [[court-81,145],[court+78,145],[court+168,ground],[court-191,ground]]);
  for (let i = 0; i < 9; i++) {
    const y = 149 + i * 6;
    rect(ctx, "#7586a14b", court - 93 - i * 12, y, 178 + i * 22, 1);
  }
  for (const [offset, y, scale] of [[-205,170,.82],[207,165,.76],[375,166,.82],[-320,156,.65]]) {
    backgroundHall(court + offset, y, scale, tiles, 5);
  }
  backgroundHall(court, 139, 1.41, tiles, 7);
  backgroundHall(court, 87, 1.02, tiles, 5);
  backgroundHall(court, 149, .86, tiles, 3);
  for (const [x, y, s] of [[-119,169,31],[118,163,32],[244,190,39],[-243,193,33],[362,186,44]]) {
    ellipse(ctx, "#243c51", court + x, y, s*.84, 6);
    woodland(court + x, y, s, "#203546", "#39596b", x);
  }
  const bridgeY = 180;
  shape(ctx, "#20344d", [[court-241,bridgeY],[court+261,bridgeY],[court+276,bridgeY+13],[court-253,bridgeY+13]]);
  rect(ctx, "#6c8198", court - 241, bridgeY, 502, 2);
  for (let i = -23; i <= 25; i++) {
    const x = court + i * 10;
    rect(ctx, "#49637f", x, bridgeY + 2, 1, 9);
  }
  for (const x of [-225, -179, -134, -92, 79, 125, 171, 219, 257]) {
    rect(ctx, "#16283e", court + x, bridgeY - 12, 3, 15);
    rect(ctx, "#6b819c", court + x - 1, bridgeY - 12, 5, 1);
  }
  for (const [x, wallWidth] of [[-226,135],[79,179]]) {
    rect(ctx, "#253b56", court + x, bridgeY - 7, wallWidth, 2);
    rect(ctx, "#435e79", court + x, bridgeY - 4, wallWidth, 1);
  }
  for (let i = 0; i < 5; i++) {
    const x = court - 23 - i * 2;
    const y = 147 + i * 2;
    rect(ctx, "#7491a8", x, y, 46 + i * 4, 1);
    rect(ctx, "#314961", x, y + 1, 46 + i * 4, 1);
  }
  for (const x of [-185, -70, 69, 197, 302]) {
    const px = court + x;
    ellipse(ctx, "#9babd060", px, 154, 8, 8);
    rect(ctx, "#8ea1b9", px - 1, 157, 2, 15);
    rect(ctx, "#273a56", px - 4, 149, 8, 9);
    rect(ctx, "#b9c8d6", px - 2, 151, 4, 5);
    rect(ctx, "#7793ad", px - 5, 148, 10, 2);
  }
  drawAcademyRabbits(camera);
}

function drawAcademyRabbits(camera) {
  drawRabbit(154 - camera, ground, false, 2);
  drawRabbit(645 - camera, ground, true, 3);
  drawRabbit(795 - camera, ground, false, 0);
}

function drawAcademyFloor(camera, width) {
  rect(ctx, "#506477", 0, ground, width, height - ground);
  rect(ctx, "#d9ded3", 0, ground, width, 2);
  rect(ctx, "#91a9ad", 0, ground + 2, width, 8);
  rect(ctx, "#718b96", 0, ground + 10, width, 2);
  for (let x = -camera % 31; x < width; x += 31) rect(ctx, "#647e8b", x, ground + 3, 1, 7);
  for (let x = (-camera - 8) % 40; x < width; x += 40) rect(ctx, "#61798a", x, ground + 15, 1, 8);
}

function drawPlatform(x, w, y, theme) {
  const stone = theme !== "lotus";
  const surface = stone ? "#b8a2cb" : "#e9a7a2";
  const side = stone ? "#514664" : "#684257";
  shape(ctx, side, [[x,y],[x+w,y],[x+w-4,y+7],[x+5,y+7]]);
  rect(ctx, surface, x, y, w, 2);
  rect(ctx, "#d7b8c2", x + 7, y + 3, w - 14, 1);
  for (let i = 10; i < w - 4; i += 12) rect(ctx, stone ? "#88728b" : "#4d3149", x+i, y+2, 1, 5);
  if (stone) {
    shape(ctx, "#74638b", [[x+8,y+7],[x+w-8,y+7],[x+w-14,y+12],[x+15,y+12]]);
    rect(ctx, "#cbb5cb", x + w / 2 - 3, y + 8, 6, 1);
  } else {
    rect(ctx, "#56394e", x + 8, y + 7, 3, 12);
    rect(ctx, "#56394e", x + w - 11, y + 7, 3, 12);
  }
}

const villagerArt = {
  "lan-yi": { robe: "#d8e8ed", lining: "#fff9ee", belt: "#91b6ca", shadow: "#758fac",
    stature: 1.1, ribbon: true, long: true, part: "center", stream: "#e6eef3", crown: "#c1d7e5", cut: "wide", motif: "cloud" },
  leader: { robe: "#534172", lining: "#b697be", belt: "#ae8d88", shadow: "#322846",
    stature: 1.13, crown: "#a991a2", beard: "short", part: "center", cut: "wide", motif: "lotus" },
  yanli: { robe: "#d5afbb", lining: "#f9e8e4", belt: "#c591a4", shadow: "#937692",
    stature: 1.03, long: true, part: "center", flower: "#f1c9cf", inset: "#e9cdd5", cut: "wide", motif: "lotus" },
  "traveler-slate": { robe: "#566075", lining: "#c0c9d2", belt: "#ab896b", shadow: "#34374e", stature: 1.03,
    part: "swept", headwrap: true, cut: "split" },
  "traveler-jade": { robe: "#56867a", lining: "#e3d3aa", belt: "#a77a58", shadow: "#354f51", stature: 1.04,
    long: true, part: "center", cut: "wide", inset: "#67988a" },
  "traveler-umber": { robe: "#985e4d", lining: "#dfb48a", belt: "#6d464e", shadow: "#533640", stature: .97,
    part: "center", headwrap: true, cut: "split" },
  wuxian: { robe: "#29292e", lining: "#a32438", belt: "#55454b", shadow: "#181923",
    stature: 1.08, long: true, part: "swept", stream: "#b62739", crown: "#9b2231", cut: "split", inset: "#982539", eye: "#563146", ponytail: true },
  cheng: { robe: "#624584", lining: "#ad8ac5", belt: "#aa8ec0", shadow: "#382944",
    stature: 1.09, long: true, part: "swept", crown: "#ab9bb9", cut: "split", inset: "#8569a5", motif: "lotus" },
  wangji: { robe: "#e1eaf3", lining: "#fcfbf3", belt: "#9fbdcf", shadow: "#819bb8",
    stature: 1.11, ribbon: true, long: true, stream: "#dce9f2", crown: "#c6dce7", eye: "#424d64", cut: "wide", motif: "cloud" },
  qiren: { robe: "#b3c5d9", lining: "#eff0ee", belt: "#a5b2c7", shadow: "#637b96",
    stature: 1.12, ribbon: true, long: true, crown: "#b0c8d5", beard: "long", skin: "#dcb093", hairLight: "#706a79", cut: "wide", motif: "cloud" },
  xichen: { robe: "#a7c5de", lining: "#f2f6f4", belt: "#86a7bf", shadow: "#5d7d9d",
    stature: 1.12, ribbon: true, long: true, stream: "#a1c6de", crown: "#d3e5e9", cut: "wide", motif: "cloud", inset: "#d1e2ec" },
  huaisang: { robe: "#89927b", lining: "#d9d9b7", belt: "#a99e7b", shadow: "#4d5a53",
    stature: 1.03, long: true, part: "center", crown: "#6b7b68", cut: "wide", inset: "#adb29a" },
  ning: { robe: "#42404a", lining: "#d6d8da", belt: "#8c8d99", shadow: "#292a36",
    stature: 1.02, skin: "#e5e6e6", skinShade: "#aeb2bf", hair: "#161725", hairLight: "#484650",
    long: true, part: "center", chains: true, eye: "#17182c", cut: "split", inset: "#737580" },
  "wen-elder": { robe: "#81706c", lining: "#d2b69d", belt: "#9c755e", shadow: "#504550",
    stature: .88, hair: "#625d69", hairLight: "#a29a9e", skin: "#d7ae96", part: "center", headwrap: true, cut: "wide" },
  "wen-healer": { robe: "#7e5964", lining: "#dab09d", belt: "#ad927c", shadow: "#4d3849", stature: .97,
    part: "swept", headwrap: true, cut: "split", inset: "#a37c79" },
  qing: { robe: "#a03448", lining: "#f2a7ae", belt: "#dbb193", shadow: "#622e45",
    stature: 1.05, long: true, part: "center", flower: "#b7465c", cut: "wide", inset: "#cc5968", motif: "sun" },
  xingchen: { robe: "#e3e3e7", lining: "#fff7ed", belt: "#a2aabd", shadow: "#858ca6",
    long: true, blind: true, stream: "#dadbe1", crown: "#bfc9d2", cut: "wide", inset: "#f7f4ee" },
  xue: { robe: "#332e3d", lining: "#8a6a7b", belt: "#735865", shadow: "#221e2e",
    long: true, part: "swept", crown: "#756375", cut: "split", inset: "#4e4258", gloves: true, ponytail: true },
  chao: { robe: "#992e39", lining: "#dc6670", belt: "#e0af73", shadow: "#4d252c",
    long: true, part: "swept", crown: "#e0a261", cut: "armor", motif: "sun", blade: "wen-chao" },
  mao: { robe: "#3e3745", lining: "#ab6368", belt: "#b5907c", shadow: "#272130",
    long: true, skin: "#c9aba1", crown: "#c3a38a", cut: "armor", beard: "short", motif: "sun", blade: "wen-mao" },
  ruohan: { robe: "#39252e", lining: "#c94c4d", belt: "#c39268", shadow: "#241923",
    long: true, part: "center", crown: "#d1ac7b", beard: "short", cut: "armor", motif: "sun", blade: "wen-ruohan" }
};

function drawRabbit(x, y, dark = false, phase = 0, beingPet = false, c = ctx, tame = false) {
  const hop = beingPet ? 3 : Math.round(Math.max(0, Math.sin(time * .08 + phase) - .65) * 11);
  const fur = tame ? "#271925" : dark ? "#444858" : "#f2eddf";
  const shadow = tame ? "#100b14" : dark ? "#303647" : "#c5c0c2";
  const ear = tame ? "#bd3147" : dark ? "#9f899b" : "#ddabb4";
  ellipse(c, "#3b536654", x, y - 1, 10, 2);
  y -= hop;
  rect(c, shadow, x - 11, y - 9, 20, 8);
  rect(c, shadow, x - 8, y - 11, 11, 11);
  rect(c, fur, x - 9, y - 8, 13, 6);
  rect(c, fur, x - 6, y - 10, 10, 4);
  rect(c, shadow, x + 2, y - 14, 9, 10);
  rect(c, fur, x + 4, y - 13, 5, 8);
  rect(c, fur, x + 9, y - 10, 3, 5);
  const fold = beingPet ? 2 : 0;
  const tilt = beingPet ? -3 : hop > 1 ? -2 : 0;
  shape(c, shadow, [[x+3,y-12],[x+2+tilt,y-19+fold],[x+4+tilt,y-21+fold],[x+7,y-13]]);
  shape(c, shadow, [[x+6,y-12],[x+6+tilt,y-20+fold],[x+8+tilt,y-23+fold],[x+10+tilt,y-22+fold],[x+10,y-13]]);
  paintLine(fur, [[x+3+tilt,y-19+fold],[x+5,y-14]], 1, c);
  paintLine(ear, [[x+8+tilt,y-21+fold],[x+8,y-14]], 1, c);
  rect(c, tame ? "#624050" : dark ? "#727a8a" : "#fffaf0", x - 7, y - 9, 6, 2);
  rect(c, tame ? "#5b3448" : dark ? "#555e70" : "#e4d7d2", x + 1, y - 6, 6, 3);
  rect(c, dark ? "#ead5d0" : "#623d52", x + 8, y - 10, beingPet ? 2 : 1, 1);
  rect(c, ear, x + 10, y - 8, 2, 1);
  rect(c, tame ? "#772239" : dark ? "#697184" : "#fef9ea", x - 13, y - 7, 4, 4);
  if (tame) {
    rect(c, "#8e203a", x - 9, y - 7, 10, 3);
    rect(c, "#d44356", x + 3, y - 6, 5, 2);
    rect(c, "#edb286", x + 5, y - 5, 2, 2);
    rect(c, "#ffd4b7", x + 8, y - 10, 1, 1);
    const tuck = hop > 1 ? 1 : 0;
    rect(c, "#140d18", x - 8, y - 3, 6, 4 - tuck);
    rect(c, "#140d18", x + 4, y - 3, 5, 4 - tuck);
    rect(c, "#bf3348", x - 6, y - 1 - tuck, 4, 2);
    rect(c, "#d64354", x + 6, y - 1 - tuck, 3, 2);
  }
  if (beingPet) {
    const sy = y - 25 - (petFrames - petting.left) % 18 * .24;
    shape(c, "#ffe0aa", [[x+5,sy-2],[x+7,sy],[x+5,sy+2],[x+3,sy]]);
  }
}

function stepCompanion() {
  if (!equipped.has("escape")) return;
  const spot = !sideRoom && secretSpots[current.theme];
  const sniff = spot && stageVillagers.includes(spot) && Math.abs(player.x - spot.x) < 68 && visibleVillager(spot);
  const length = sideRoom?.length ?? current.length;
  const x = Math.max(12, Math.min(length - 12, sniff ? spot.x - 7 : player.x - player.face * 25));
  if (!companion || Math.abs(companion.x - x) > 120) companion = { x, y: player.y, face: player.face };
  companion.sniff = sniff;
  const distance = x - companion.x;
  if (Math.abs(distance) > 2) companion.face = Math.sign(distance);
  companion.x += Math.min(4, Math.abs(distance) * .18) * Math.sign(distance);
  companion.y += ((sniff ? ground : player.y) - companion.y) * .24;
}
function drawCompanion(camera) {
  if (portalTravel && !portalTravel.classic) return;
  if (!companion || !equipped.has("escape")) return;
  ctx.save();
  ctx.translate(Math.round(companion.x - camera), Math.round(companion.y));
  ctx.scale(companion.face, 1);
  drawRabbit(0, 0, false, 1, false, ctx, true);
  if (companion.sniff && Math.abs(Math.sin(time * .19)) > .55) {
    rect(ctx, "#db5166", 9, -2, 4, 2);
    rect(ctx, "#ffdb9a", 14, -2, 2, 1);
    rect(ctx, "#ffd08c", 15, -5, 1, 2);
  }
  ctx.restore();
}
function placeFollowers() {
  companion = null;
  sageEscort = null;
  stepCompanion();
  stepSageEscort();
}
function drawSageEscort(camera) {
  if (portalTravel && !portalTravel.classic) return;
  if (!sageEscort) return;
  const { x, y, face, moving, swing, invulnerable: protection } = sageEscort;
  const ascension = sageGreeting ? Math.min(1, Math.max(0, (sageGreeting.frame - sageHugFrames) / 30)) : 0;
  const embracing = !ascension && sageGreeting?.embrace > .26;
  const armored = memories.has("rescued") || ascension > 0;
  if (ascension) drawSageAscension(x - camera, y, ascension);
  ctx.save();
  if (protection > 0 && Math.floor(protection / 4) % 2) ctx.globalAlpha *= .5;
  const air = !sageEscort.grounded;
  const landingPose = !air && time - sageEscort.landedAt < 5;
  const elapsed = 24 - swing;
  const hitAt = 24 - (sageEscort.hitAt || 18);
  const swordStep = elapsed < hitAt ? Number(elapsed > 1)
    : Math.min(4, 2 + Math.floor((elapsed - hitAt) / 5));
  const airborneStep = sageEscort.vy < -5 ? 0 : sageEscort.vy < -1 ? 1 : sageEscort.vy < 1 ? 2 : 3;
  const clip = ascension ? "sage_transform" : embracing ? "sage_reunion"
    : sageGreeting ? "sage_reunion_walk" : protection > 42 ? "batu_hit"
    : swing ? "batu_slash" : air ? "batu_jump" : heldJourneySeal && sageOnSeal() ? "sage_seal"
    : landingPose ? "batu_jump"
    : moving ? "batu_walk" : armored ? "batu_sword" : "sage";
  const step = ascension ? Math.floor(ascension * 4) : embracing ? Number(sageGreeting.embrace > .76)
    : sageGreeting ? Math.floor((sageGreeting.frame <= 42 ? sageGreeting.frame / 42 : sageGreeting.embrace) * 5)
    : protection > 42 ? Math.floor((66 - protection) / 7)
    : swing ? swordStep : air ? airborneStep : clip === "batu_jump" ? 4 : undefined;
  const pose = { face, ticks: time, step };
  const contactGap = embracing ? Math.max(0, 16 - Math.abs(x - player.x)) * -face : 0;
  const drawX = x - camera + contactGap;
  const grip = armored ? overhaulSprites.anchor(clip, "grip", pose) : null;
  if (clip === "batu_walk" && grip) {
    // Keep the hilt between the body and fist in both facing directions.
    overhaulSprites.draw(ctx, clip, drawX, y, pose);
    const handX = Math.round(drawX) + grip[0];
    const handY = Math.round(y) + grip[1];
    overhaulSprites.draw(ctx, "batu_blade", handX, handY, { face, angle: face * .72 });
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(handX, handY, 2.6, 2.2, 0, 0, Math.PI * 2);
    ctx.clip();
    overhaulSprites.draw(ctx, clip, drawX, y, pose);
    ctx.restore();
  } else {
    if (grip) {
      overhaulSprites.draw(ctx, "batu_blade", drawX + grip[0], y + grip[1],
        { face, angle: air ? face * .11 : 0 });
    }
    if (!overhaulSprites.draw(ctx, clip, drawX, y, pose)) {
      if (clip === "batu_slash") overhaulSprites.draw(ctx, "batu_sword", drawX, y, { face, step: 0 });
      if (sageGreeting) {
        const fallback = { face, step: 0 };
        if (!overhaulSprites.draw(ctx, "sage_talk", drawX, y, fallback)) {
          overhaulSprites.draw(ctx, "sage", drawX, y, fallback);
        }
      }
    }
  }
  ctx.restore();
}

function drawSageAscension(x, y, lift) {
  overhaulSprites.draw(ctx, "golden_ascension", x, y + 32, { scale: 1.65, opacity: lift });
  ctx.save();
  ctx.globalAlpha *= lift;
  ellipse(ctx, "#ffd58942", x, y - 9, 44, 60);
  const light = ctx.createLinearGradient(0, 25, 0, ground);
  light.addColorStop(0, "#ffeea958");
  light.addColorStop(1, "#ffd57902");
  for (const [lean, width] of [[-29,8],[-13,6],[7,9],[27,5]]) {
    shape(ctx, light, [[x+lean-width,0],[x+lean+width,0],[x+lean+3,ground],[x+lean-4,ground]]);
  }
  for (let i = 0; i < 13; i++) {
    const dx = (hash(i + 712) - .5) * 85;
    const height = (time * (1.1 + i % 4 * .17) + i * 13) % 123;
    rect(ctx, i % 3 ? "#ffdb91" : "#fff1c0", x + dx, ground - height, i % 3 ? 1 : 2, 2);
  }
  ctx.restore();
}

function stepSageGreeting() {
  const greeting = sageGreeting;
  const frame = ++greeting.frame;
  const progress = Math.min(1, frame / 42);
  const ease = progress * progress * (3 - 2 * progress);
  const embrace = Math.max(0, Math.min(1, (frame - 38) / 12, (278 - frame) / 25));
  greeting.embrace = embrace;
  sageEscort.x = greeting.fromX * (1 - ease) + (player.x + greeting.side * (21 - embrace * 10)) * ease;
  sageEscort.y = ground - 24 * (1 - Math.min(1, frame / 20));
  sageEscort.moving = frame >= 15 && frame < 43;
  if (frame === 53) showCinematicSpeech("Batu", diyaloglar.tasAvlu.batuSarilma);
  if (frame === 166) showCinematicSpeech("Batu", diyaloglar.tasAvlu.batuSarilmaDevam);
  if (frame === 256) ui.dialogue.hidden = true;
  const rise = Math.max(0, frame - sageHugFrames);
  if (rise > 0) {
    const lift = Math.sin(Math.PI * Math.min(1, rise / sageRiseFrames));
    sageEscort.y = ground - 12 - lift * 62;
    sageEscort.x = player.x + greeting.side * (22 + lift * 19);
    if (rise === 22) playFightCue(314, 166);
  }
  if (frame < sageSceneFrames) return;
  sageEscort = spawnSage(sageEscort.x);
  sageGreeting = null;
  boss.phase = "freed";
  sageHealth = sageHealthCapacity();
  recordMemory("rescued");
  refreshSageHealth();
  showNotice(diyaloglar.tasAvlu.batuDonusKarari, 420,
    () => sageEscort ?? player, "Batu");
}
function escortCamera(width) {
  let x = player.x - width * .37;
  if (sageEscort && !sageGreeting && !heldJourneySeal && mode === "play") {
    const space = width - Math.abs(player.x - sageEscort.x);
    const margin = Math.max(9, Math.min(25, space / 2));
    const min = Math.max(player.x, sageEscort.x) - width + margin;
    const max = Math.min(player.x, sageEscort.x) - margin;
    if (min <= max) x = Math.max(min, Math.min(max, x));
  }
  return Math.max(0, Math.min(current.length - width, x));
}

function sageViewport() {
  const width = canvas.width;
  const left = escortCamera(width);
  return { left: Math.max(13, left + 20), right: Math.min(current.length - 13, left + width - 20) };
}

function spawnSage(target) {
  if (sideRoom) return { x: target, y: ground, face: player.face, grounded: true, moving: false };
  const { left, right } = sageViewport();
  let best = null;
  for (const [start, width] of current.ground) {
    const min = Math.max(13, start + 11, left);
    const max = Math.min(current.length - 13, start + width - 11, right);
    if (min > max) continue;
    const center = Math.max(min, Math.min(max, target));
    for (let d = 0; d <= max - min + 8; d += 8) {
      const x = [center - d, center + d].find(x => x >= min && x <= max && !touchesRock(x, ground, 8, 39));
      if (x === undefined) continue;
      const distance = Math.abs(x - target) + Math.abs(x - player.x) * .8;
      if (!best || distance < best.distance) best = { x, y: ground, platform: null, distance };
      break;
    }
  }
  if (!best) {
    const deck = platforms.filter(([x, w]) => x + w / 2 >= left && x + w / 2 <= right)
      .reduce((nearest, platform) => !nearest || Math.abs(platform[0] + platform[1] / 2 - target)
        < Math.abs(nearest[0] + nearest[1] / 2 - target) ? platform : nearest, null);
    if (deck) best = { x: deck[0] + deck[1] / 2, y: deck[2], platform: deck };
  }
  if (!best) return null;
  return { x: best.x, y: best.y, platform: best.platform, face: player.face,
    grounded: true, moving: false, vy: 0, swing: 0, cooldown: 0, invulnerable: 0 };
}

function stepSageEscort() {
  if (!memories.has("rescued")) return;
  if (sideRoom) {
    if (sideRoom.sisterHug) return;
    sageEscort ??= spawnSage(Math.max(14, Math.min(sideRoom.length - 14, player.x - player.face * 34)));
    const view = { left: 14, right: sideRoom.length - 14 };
    const target = Math.max(view.left, Math.min(view.right, sageTravelTarget(sageEscort, 34)));
    advanceSageStride(sageEscort, sageWalkX(sageEscort, target));
    sageEscort.y += (player.y - sageEscort.y) * .19;
    return;
  }
  if (heldJourneySeal && sageEscort) {
    moveSage(sageEscort, heldJourneySeal.hold, { left: 14, right: current.length - 14 }, null);
    if (mode === "play") awakenJourneySeal(heldJourneySeal);
    return;
  }
  const { left, right } = sageViewport();
  const spacing = equipped.has("escape") ? 48 : 32;
  if (!sageEscort) {
    const offset = player.x > current.length / 2 ? -spacing : spacing;
    sageEscort = spawnSage(player.x + offset);
    return;
  }
  const followX = sageTravelTarget(sageEscort, spacing);
  const beyondView = sageEscort.x < left - 17 || sageEscort.x > right + 17;
  if (beyondView) {
    const rallied = spawnSage(followX);
    if (rallied) sageEscort = rallied;
    return;
  }
  stepSageCombat(sageEscort, followX);
}

function sageTravelTarget(sage, spacing) {
  const playerStep = player.x - (sage.lastHeroX ?? player.x);
  sage.lastHeroX = player.x;
  const direction = Math.abs(playerStep) > .9 ? Math.sign(playerStep) : 0;
  sage.travelIntent = (sage.travelIntent ?? 0) * .77 + direction * .23;
  const distance = sage.x - player.x;
  if (!direction && Math.abs(distance) <= spacing + 22) return sage.x;
  const side = Math.abs(sage.travelIntent) > .45 ? Math.sign(sage.travelIntent) : Math.sign(distance) || player.face;
  return player.x + side * spacing;
}

function sageWalkX(sage, target) {
  const gap = target - sage.x;
  const speed = Math.min(sageWalkSpeed, Math.abs(gap) * .31);
  return Math.abs(gap) > .75 ? sage.x + Math.sign(gap) * speed : target;
}

function advanceSageStride(sage, x) {
  const distance = x - sage.x;
  sage.moving = Math.abs(distance) > .55;
  if (sage.moving) {
    sage.face = Math.sign(distance);
    sage.walkCycle = (sage.walkCycle ?? 0) + Math.abs(distance) * .11;
  }
  sage.x = x;
}

function sageLanding(x, from, to, frames = 0, ignored = null) {
  let landing = from <= ground && to >= ground && current.ground.some(([left, width]) => x + 4 > left && x - 4 < left + width)
    ? { y: ground, platform: null } : null;
  const decks = mistTimer > 0 && current.theme === "gusu" ? [...platforms, ...mistSteps] : platforms;
  for (const platform of decks) {
    const [left, width, y] = platform;
    if (platform === ignored || y < from || y > to || (landing && y >= landing.y)) continue;
    const moving = frames && movingPlatforms.find(({ deck }) => deck === platform);
    const futureLeft = moving ? moving.home + Math.sin(cloudWind() + frames * .016) * moving.range : left;
    if (x + 4 > futureLeft && x - 4 < futureLeft + width) landing = { y, platform };
  }
  return landing;
}

function sageWalkIsSafe(sage, x, frames = 0) {
  return !touchesRock(x, sage.y + .31, 8, 39) && !touchesMagmaFlame(x, sage.y + .31, 8, 39, frames)
    && !touchesSpiritWave(x, sage.y + .31, 8, 39, frames)
    && !!sageLanding(x, sage.y, sage.y + .31, frames);
}

function forecastSageLanding(sage, targetX, launch, ignored = null) {
  // Use the same gravity and horizontal speed as the actual jump.
  let { x, y } = sage;
  let vy = launch;
  for (let frame = 0; frame < 59; frame++) {
    const dx = targetX - x;
    x += Math.sign(dx) * Math.min(Math.abs(dx), sageJumpSpeed);
    vy = Math.min(9, vy + .31);
    const nextY = y + vy;
    if (touchesRock(x, nextY, 6, 39) || touchesMagmaFlame(x, nextY, 6, 39, frame)
      || touchesSpiritWave(x, nextY, 6, 39, frame) || nextY > height + 38) return null;
    const landing = vy >= 0 && sageLanding(x, y, nextY, frame, ignored);
    if (landing) return { ...landing, x, frame };
    y = nextY;
  }
  return null;
}

function planSageJump(sage, targetX, view, dodge) {
  const direction = Math.sign(targetX - sage.x);
  if (!direction) return false;
  let best = null;
  const distances = dodge ? [28, 38, 51, 66] : [Math.abs(targetX - sage.x), 32, 48, 66, 88, 110, 135, 158, 174];
  for (const distance of distances) {
    const x = Math.max(view.left, Math.min(view.right, sage.x + direction * distance));
    const landing = forecastSageLanding(sage, x, -6.55);
    if (!landing || direction * (landing.x - sage.x) < (dodge ? 18 : 23)) continue;
    const score = Math.abs(landing.x - targetX) + landing.frame * .3;
    if (!best || score < best.score) best = { x, score };
  }
  if (!best) return false;
  sage.jumpTo = best.x;
  sage.vy = -6.55;
  sage.grounded = false;
  sage.platform = null;
  return true;
}

function moveSage(sage, targetX, view, foe) {
  targetX = Math.max(view.left, Math.min(view.right, targetX));
  const dx = targetX - sage.x;
  let nextX = sage.x;
  if (sage.grounded) {
    const dir = Math.sign(dx);
    const imminent = foe && sage.cooldown > 0 && sage.cooldown < 22
      && Math.abs(foe.x - sage.x) < foe.style.radius + 22 && sage.y > ground - foe.style.height;
    if (imminent) {
      const away = Math.sign(sage.x - foe.x) || -sage.face;
      planSageJump(sage, sage.x + away * 43, view, true);
    }
    if (sage.grounded && foe && sage.platform && sage.y + 51 < ground) {
      const landing = forecastSageLanding(sage, sage.x, 1.75, sage.platform);
      if (landing && landing.y - sage.y > 6) {
        sage.dropPlatform = sage.platform;
        sage.platform = null;
        sage.grounded = false;
        sage.vy = 1.75;
        sage.jumpTo = sage.x;
      }
    }
    if (sage.grounded && Math.abs(dx) > .1) {
      const walkX = sageWalkX(sage, targetX);
      const lookX = sage.x + dir * Math.min(Math.abs(dx), 22);
      const clearAhead = [walkX, sage.x + (lookX - sage.x) * .55, lookX]
        .every((x, i) => sageWalkIsSafe(sage, x, i * 3));
      if (!clearAhead) planSageJump(sage, targetX, view, false);
      if (sage.grounded && sageWalkIsSafe(sage, walkX)) nextX = walkX;
    }
  }
  if (!sage.grounded && sage.jumpTo !== undefined) {
    if (!sage.airEvade && foe && !foe.flinch && sage.vy >= 0 && sage.y > ground - foe.style.height - 38
      && Math.abs(sage.jumpTo - foe.x) < foe.style.radius + 13) {
      const away = Math.sign(sage.x - foe.x) || -sage.face;
      for (const direction of [away, -away]) {
        const x = Math.max(view.left, Math.min(view.right, sage.x + direction * 48));
        const landing = forecastSageLanding(sage, x, sage.vy, sage.dropPlatform);
        if (!landing || Math.abs(landing.x - foe.x) < foe.style.radius + 16) continue;
        sage.jumpTo = x;
        sage.airEvade = true;
        break;
      }
    }
    const airDx = sage.jumpTo - sage.x;
    nextX = sage.x + Math.sign(airDx) * Math.min(Math.abs(airDx), sageJumpSpeed);
  }
  advanceSageStride(sage, nextX);
  sage.vy = Math.min(9, sage.vy + .31);
  const nextY = sage.y + sage.vy;
  if (touchesRock(sage.x, nextY, 6, 39)) {
    sage.y = nextY;
    sageHealth = 0;
    refreshSageHealth();
    endRun(false, current.theme === "bamboo" ? "Batu dikenli bambuya değdi." : current.theme === "nightless" ? "Batu magma kayasına değdi." : "Batu ölümcül bir taşa değdi.");
    return;
  }
  const landing = sage.vy >= 0 && sageLanding(sage.x, sage.y, nextY, 0, sage.dropPlatform);
  if (landing && !sage.grounded) sage.landedAt = time;
  sage.grounded = !!landing;
  if (landing) {
    sage.y = landing.y;
    sage.platform = landing.platform;
    sage.vy = 0;
    sage.jumpTo = undefined;
    sage.airEvade = false;
    sage.dropPlatform = null;
  } else {
    sage.y = nextY;
    sage.platform = null;
  }
}

function stepSageCombat(sage, followX) {
  if (sage.invulnerable > 0) sage.invulnerable--;
  if (sage.cooldown > 0) sage.cooldown--;
  if (sage.swing > 0) sage.swing--;
  const viewport = sageViewport();
  const foe = enemies.reduce((nearest, enemy) => {
    if (!enemy.alive || enemy.x <= viewport.left || enemy.x >= viewport.right || Math.abs(enemy.x - player.x) > 174) return nearest;
    return !nearest || Math.abs(enemy.x - sage.x) < Math.abs(nearest.x - sage.x) ? enemy : nearest;
  }, null);

  const direction = foe ? Math.sign(foe.x - sage.x) || sage.face : Math.sign(followX - sage.x);
  const targetX = foe ? foe.x - direction * (foe.style.radius + 15) : followX;
  moveSage(sage, targetX, viewport, foe);
  if (mode !== "play") return;
  if (foe && direction) sage.face = direction;
  if (sage.y > height + 38) {
    sageEscort = spawnSage(followX);
    return;
  }

  const reach = foe && Math.abs(foe.x - sage.x) <= foe.style.radius + (sage.grounded ? 24 : 28);
  const attackY = sage.y + (sage.grounded ? 0 : 3 * sage.vy + 1.86);
  if (reach && attackY + 25 >= ground - foe.style.height && sage.cooldown === 0 && !foe.flinch) {
    sage.swing = 24;
    sage.cooldown = 28;
    sage.hitAt = sage.grounded ? 18 : 21;
    sage.strikeTarget = foe;
  }
  if (sage.strikeTarget && sage.swing === sage.hitAt) {
    const target = sage.strikeTarget;
    sage.strikeTarget = null;
    if (target?.alive && Math.abs(target.x - sage.x) <= target.style.radius + 29 && sage.y + 29 >= ground - target.style.height) {
      const hitY = Math.min(ground - 11, Math.max(ground - target.style.height + 8, sage.y + 11));
      hitTarget(target, "melee", sage.face, 2);
      impacts.push({ kind: "sage-sword", x: target.x, y: hitY, life: 17, direction: sage.face });
      burst(target.x, hitY, "#f49b62");
      playFightCue(182, 92);
    }
  }

  if (sage.invulnerable === 0 && (touchesMagmaFlame(sage.x, sage.y, 6, 39)
    || touchesSpiritWave(sage.x, sage.y, 6, 39) || enemies.some(enemy => enemy.alive && !enemy.flinch
    && Math.abs(sage.x - enemy.x) < enemy.style.radius + 6
    && sage.y > ground - enemy.style.height && sage.y - 38 < ground))) {
    sageHealth--;
    refreshSageHealth();
    burst(sage.x, sage.y - 22, "#f59fb8");
    if (sageHealth <= 0) endRun(false, "Batu tüm canını kaybetti.");
    else sage.invulnerable = 65;
  }
}

function drawVillager(npc, camera, foot = ground) {
  if (["return-talk", "letter-friends", "duel-crown", "twin-hold", "twin-finish"].includes(npc.style)) {
    if (npc.style === "letter-friends") {
      drawVillager({ x: npc.x - 13, style: "traveler-slate", face: 1 }, camera, foot);
      drawVillager({ x: npc.x + 13, style: "traveler-umber", face: -1 }, camera, foot);
    } else if (npc.style === "twin-hold" || npc.style === "twin-finish") {
      const lit = memories.has(npc.seal.key) || heldJourneySeal === npc.seal && sageOnSeal();
      const x = npc.x - camera;
      ellipse(ctx, lit ? "#ffd89539" : "#9ac3ef2d", x, ground - 9, 14, 14);
      pixelShape("#292c44", [[x-12,ground],[x-9,ground-8],[x+8,ground-8],[x+12,ground]]);
      rect(ctx, lit ? "#ffdd96" : "#a5d0e7", x - 6, ground - 7, 12, 2);
    } else drawRouteMarker(npc.x, camera, npc.style === "duel-crown" ? "#e6a4bd" : "#f4c7aa");
    return;
  }
  if (npc.style === "court-seal") {
    const x = npc.x - camera;
    const lit = memories.has(npc.memory) || memories.has("bossCalmed") || memories.has("rescued");
    if (lit) ellipse(ctx, "#e2954c36", x, npc.y - 24, 16, 20);
    pixelShape("#261e2c", [[x-8,npc.y],[x-8,npc.y-24],[x-4,npc.y-36],[x+4,npc.y-36],[x+8,npc.y-24],[x+8,npc.y]]);
    rect(ctx, "#966755", x - 5, npc.y - 28, 10, 17);
    rect(ctx, lit ? "#ffe1a0" : "#9a4351", x - 4, npc.y - 27, 8, 15);
    paintLine(lit ? "#aa5431" : "#482739", [[x,npc.y-26],[x-2,npc.y-20],[x+2,npc.y-20],[x,npc.y-15]], 1);
    rect(ctx, "#b38772", x - 9, npc.y - 3, 18, 3);
    return;
  }
  if (npc.style === "academy-door") return;
  if (npc.style === "sage-invite") {
    const x = npc.x - camera;
    const y = ground - 24 + Math.round(Math.sin(time * .045) * 3);
    ellipse(ctx, "#f8d7a022", x, y - 21, 32, 32);
    pixelShape("#3c374e", [[x-22,y],[x-15,y-5],[x+15,y-5],[x+22,y],[x+12,y+8],[x-11,y+9]]);
    rect(ctx, "#9a8fa5", x - 16, y - 2, 32, 2);
    actor(ctx, x, y, { wise: true, meditating: true });
    return;
  }
  if (npc.style === "secret") {
    drawRouteMarker(npc.x, camera, "#efd497");
    return;
  }
  if (npc.style === "lan-seal") {
    const x = npc.x - camera;
    rect(ctx, "#465d6c", x - 3, npc.y - 24, 6, 25);
    rect(ctx, mistTimer ? "#e4faff" : "#92aeb7", x - 6, npc.y - 21, 12, 9);
    rect(ctx, "#506a8d", x - 2, npc.y - 18, 4, 3);
    return;
  }
  if (npc.style === "checkpoint") {
    drawMeditationStone(npc.x - camera);
    return;
  }
  if (npc.style === "rabbit") {
    const stroking = petting?.npc === npc && petting.left < petFrames;
    drawRabbit(npc.x - camera - 7, ground, false, 1, stroking && petting.face === 1);
    drawRabbit(npc.x - camera + 12, ground, true, 3, stroking && petting.face === -1);
    return;
  }
  const art = villagerArt[npc.style];
  const red = npc.style === "wuxian";
  const face = npc.face ?? (player.x < npc.x ? -1 : 1);
  const stride = npc.walking ? Math.round(Math.sin(time * .25) * 3) : 0;
  const breeze = reduceMotion ? 0 : Math.round(Math.sin(time * .12) * 2);
  ctx.save();
  ctx.translate(Math.round(npc.x - camera), foot);
  ctx.scale(face, 1);
  if (npc.style !== "ning") ellipse(ctx, "#34234055", 0, 1, 14, 2);
  const scale = art.stature * (npc.figureScale ?? 1);
  ctx.scale(scale, scale * (npc.seated ? .79 : 1));
  if (npc.style === "leader" && greetingTime && conversation?.npc === npc) {
    ctx.rotate(Math.sin(Math.PI * greetingTime / 33) * .22);
  }
  if (stride) ctx.translate(0, -1);
  drawClanSprite(art, { stride, seated: !!npc.seated, breeze });
  if (red && memories.has("suibianReturned")) drawWeiWaistSword();
  if (npc.style === "wangji" && npc.seated && npc.seated !== "study") {
    drawLanSword(-12, npc.seated === "guqin" ? -10 : -18, -.48);
  }
  if (npc.seated === "cup") {
    const sip = Math.floor((time + (red ? 0 : 62)) % 148);
    const reach = sip > 44 && sip < 93 ? Math.min(1, (sip - 44) / 8, (93 - sip) / 9) : 0;
    const handY = -16 - Math.round(reach * 18);
    const handX = 14 - Math.round(reach * 4);
    paintLine(art.shadow, [[7,-22],[15,-20],[handX,handY]], 5);
    paintLine(art.lining, [[14,-20],[handX,handY]], 2);
    rect(ctx, "#dca78b", handX - 1, handY - 1, 4, 3);
    rect(ctx, "#bcd3da", handX + 1, handY - 5, 6, 4);
    rect(ctx, "#e2edf3", handX + 1, handY - 5, 6, 1);
  } else if (npc.festivalLift !== undefined) {
    const rise = Math.min(1, npc.festivalLift / 14, Math.max(0, (64 - npc.festivalLift) / 28));
    const palm = -24 - Math.round(rise * 23);
    paintLine(art.shadow, [[6,-25],[12,-26],[15,palm]], 5);
    paintLine(art.lining, [[11,-26],[15,palm]], 2);
    rect(ctx, "#e6ae92", 13, palm - 1, 4, 3);
  } else if (!npc.seated) drawVillagerProp(npc, art);
  ctx.restore();
}

const clanSpriteCanvas = document.createElement("canvas");
clanSpriteCanvas.width = 56;
clanSpriteCanvas.height = 68;
const clanSpriteContext = clanSpriteCanvas.getContext("2d");

function drawClanSprite(art, pose) {
  const center = 28;
  const foot = 64;
  // Build the sprite on a pixel-aligned surface before applying world scale.
  clanSpriteContext.clearRect(0, 0, clanSpriteCanvas.width, clanSpriteCanvas.height);
  clanSpriteContext.save();
  clanSpriteContext.translate(center, foot);
  paintClanSprite(clanSpriteContext, art, pose);
  clanSpriteContext.restore();
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(clanSpriteCanvas, -center, -foot);
  ctx.restore();
}

function paintClanSprite(ctx, art, { stride = 0, seated = false, recoil = 0, breeze = 0 } = {}) {
  const fillPixels = (color, points) => pixelShape(color, points, ctx);
  const drawLine = (color, points, thickness) => paintLine(color, points, thickness, ctx);
  const ink = "#141321";
  const hair = art.hair ?? "#22222b";
  const hairLight = art.hairLight ?? "#413e49";
  const skin = art.skin ?? "#f2bea0";
  const skinShade = art.skinShade ?? "#d1917f";
  const hem = seated ? 13 : art.cut === "split" ? 8 : art.cut === "wide" ? 12 : 10;
  const cuff = art.cut === "wide" ? 13 : 10;
  const inset = art.inset ?? art.lining;

  if (!seated) {
    for (const [leg, step] of [[-6, -stride], [2, stride]]) {
      fillPixels(ink, [[leg,-11],[leg+4,-11],[leg+4+step,-3],[leg+6+step,-2],
        [leg+6+step,0],[leg+step,0],[leg+step,-3]]);
      rect(ctx, art.shadow, leg + step, -7, 3, 4);
    }
  }

  if (art.long) {
    const tail = art.chains ? -4 : art.ponytail ? -10 : -15;
    const left = (art.ponytail ? -16 : -12) + breeze;
    fillPixels(ink, [[-8,-53],[7,-52],[10,-44],[11,-34],[11+breeze,tail-3],
      [8+breeze,tail],[6,-22],[-6,-18],[left+2,tail],[left,tail-3],[left,-28],[-11,-41]]);
    fillPixels(hair, [[-9,-43],[-7,-48],[-6,-30],[left+4,tail-2],[left+1,tail-4],[left+1,-28]]);
    fillPixels(hair, [[6,-48],[9,-43],[10,-29],[10+breeze,tail-4],[8+breeze,tail-5],[7,-26]]);
    drawLine(hairLight, [[-8,-44],[-9,-34],[left+3,tail-5]], 1);
    drawLine(hairLight, [[8,-42],[9,-31],[9+breeze,tail-8]], 1);
  }
  if (art.stream) {
    const ribbonEnd = art.ponytail ? -27 : -33;
    fillPixels(art.stream, [[-1,-57],[-8,-57],[-11,-54],[-11,-48],[-14+breeze,-43],
      [-15+breeze,ribbonEnd],[-17+breeze,ribbonEnd-2],[-16+breeze,-45],[-13,-51],[-13,-55],[-9,-59],[-3,-59]]);
    rect(ctx, art.lining, -9, -57, 3, 1);
  }

  fillPixels(ink, [[-4,-34],[4,-34],[9,-30],[10,-23],[11,-19],[9,-15],[6,-15],[hem,-4],
    [hem,-1],[3,-1],[0,-3],[-3,-1],[-hem,-1],[-hem,-4],[-6,-15],[-9,-15],[-11,-19],[-9,-29]]);
  fillPixels(art.shadow, [[-4,-32],[4,-32],[8,-29],[9,-21],[9,-17],[6,-17],[4,-21],
    [hem-1,-3],[hem-1,-1],[2,-1],[0,-4],[-3,-1],[-hem+1,-1],[-hem+1,-4],[-4,-21],
    [-6,-17],[-9,-17],[-9,-23],[-7,-29]]);
  fillPixels(art.robe, [[-4,-32],[4,-32],[7,-29],[6,-24],[4,-21],[5,-16],[hem-3,-4],
    [2,-3],[1,-7],[-3,-3],[-hem+3,-3],[-5,-16],[-4,-21],[-6,-26],[-6,-30]]);
  fillPixels(art.lining, [[-5,-32],[-2,-32],[3,-26],[5,-28],[7,-31],[8,-30],[5,-25],[3,-23],[-2,-28]]);
  rect(ctx, art.belt, -5, -21, 10, 2);
  rect(ctx, art.lining, -1, -21, 2, 2);
  rect(ctx, art.lining, -1, -25, 2, 1);
  for (const side of [-1, 1]) {
    drawLine(art.lining, [[side*3,-18],[side*4,-13],[side*(hem-4),-5]], 1);
    rect(ctx, art.belt, side * (hem - 3) - 1, -4, 2, 1);
  }
  fillPixels(inset, [[-4,-19],[-2,-19],[-2,-11],[-4,-3],[-hem+2,-3],[-5,-12]]);
  fillPixels(art.shadow, [[3,-18],[4,-18],[hem-2,-3],[hem-4,-3],[3,-10]]);
  if (art.inset) {
    fillPixels(art.inset, [[4,-18],[6,-18],[6,-12],[10+breeze,-6],[10+breeze,-4],[7+breeze,-4],[4,-11]]);
  }
  rect(ctx, art.robe, -9, -24, 2, 5);
  rect(ctx, art.robe, 7, -23, 2, 4);
  rect(ctx, skinShade, -9, -19, 3, 3);
  rect(ctx, skin, 7, -19, 3, 3);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    fillPixels(ink, [[6,-29],[9,-29],[cuff,-22],[cuff,-17],[9,-15],[7,-18],[5,-24]]);
    fillPixels(art.shadow, [[7,-28],[9,-27],[cuff-1,-21],[cuff-1,-17],[9,-16],[7,-20],[6,-24]]);
    fillPixels(art.robe, [[7,-28],[9,-26],[cuff-1,-21],[cuff-1,-19],[9,-19],[7,-23]]);
    rect(ctx, art.lining, 8, -19, cuff - 7, 1);
    rect(ctx, art.gloves ? ink : skinShade, 8, -17, 3, 2);
    if (art.cut === "wide") {
      drawLine(art.lining, [[3,-18],[5,-10],[hem-3,-4]], 1);
      rect(ctx, art.shadow, hem-4, -3, 3, 1);
    }
    ctx.restore();
  }
  if (art.cut === "armor") {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      fillPixels(ink, [[4,-32],[9,-33],[12,-30],[12,-25],[7,-24],[5,-26]]);
      fillPixels(hair, [[5,-31],[9,-32],[11,-30],[11,-27],[7,-26],[6,-28]]);
      drawLine(art.belt, [[6,-30],[9,-31],[10,-30],[10,-28]], 1);
      rect(ctx, hairLight, 6, -27, 4, 1);
      rect(ctx, art.lining, 8, -29, 2, 1);
      ctx.restore();
    }
    rect(ctx, ink, -5, -16, 10, 5);
    rect(ctx, art.belt, -4, -15, 8, 1);
  }
  if (art.motif === "cloud") {
    drawLine(art.belt, [[-5,-12],[-2,-12],[-2,-14],[0,-15],[2,-14],[2,-13],[5,-13]], 1);
    rect(ctx, art.lining, -2, -16, 4, 1);
  } else if (art.motif === "lotus") {
    drawLine(art.lining, [[-4,-15],[-2,-12],[0,-13],[2,-12],[4,-15]], 1);
    rect(ctx, art.belt, -1, -17, 2, 3);
  } else if (art.motif === "sun") {
    const badgeY = art.cut === "armor" ? -12 : -16;
    rect(ctx, art.belt, -1, badgeY, 3, 3);
    for (const [x, y] of [[0,-1],[-2,1],[2,1],[0,3]]) rect(ctx, art.lining, x, badgeY+y, 1, 1);
  }

  ctx.save();
  ctx.translate(0, Math.round(recoil * 11));
  if (art.crown) {
    fillPixels(ink, [[-6,-51],[-5,-57],[-3,-60],[3,-60],[5,-57],[6,-51]]);
    if (art.ponytail) rect(ctx, art.crown, -4, -56, 6, 3);
    else if (art.ribbon) {
      drawLine(art.crown, [[-5,-54],[-4,-57],[-2,-56],[0,-59],[2,-56],[4,-57],[5,-54]], 1);
      rect(ctx, art.lining, -1, -58, 2, 3);
    } else if (art.cut === "armor") {
      fillPixels(art.crown, [[-5,-55],[-6,-59],[-3,-58],[0,-61],[3,-58],[6,-59],[5,-55]]);
      rect(ctx, art.shadow, -2, -57, 4, 1);
    } else {
      rect(ctx, art.crown, -4, -56, 8, 2);
      rect(ctx, art.crown, -2, -59, 4, 2);
    }
  }

  fillPixels(ink, [[-10,-37],[-10,-47],[-8,-51],[-5,-55],[5,-55],[8,-52],[10,-47],
    [10,-38],[8,-33],[5,-31],[-5,-31],[-8,-34]]);
  fillPixels(hair, [[-9,-38],[-9,-47],[-6,-52],[-3,-53],[4,-53],[7,-50],[9,-45],
    [9,-38],[6,-34],[-6,-34]]);
  fillPixels(hairLight, [[-8,-47],[-5,-51],[-1,-52],[3,-52],[6,-50],[2,-49],[-3,-50],[-6,-47]]);
  fillPixels(skinShade, [[-8,-43],[-5,-47],[5,-47],[8,-44],[8,-36],[5,-33],[-5,-33],[-8,-36]]);
  fillPixels(skin, [[-7,-43],[-4,-47],[5,-47],[7,-44],[7,-37],[4,-34],[-4,-34],[-7,-37]]);
  rect(ctx, skinShade, -9, -41, 2, 4);
  rect(ctx, skin, 7, -41, 2, 4);
  if (art.part === "center") {
    fillPixels(hair, [[-9,-50],[-3,-52],[0,-49],[-3,-46],[-6,-44],[-7,-37],[-9,-38]]);
    fillPixels(hairLight, [[1,-49],[5,-52],[8,-48],[9,-39],[7,-36],[7,-44],[5,-47]]);
  } else if (art.part === "swept") {
    fillPixels(hair, [[-9,-48],[0,-52],[8,-49],[8,-44],[4,-46],[1,-48],[-3,-45],[-6,-45],[-8,-41]]);
    drawLine(hairLight, [[-7,-47],[-3,-50],[1,-50],[6,-48]], 1);
  }
  if (art.headwrap) {
    fillPixels(art.shadow, [[-9,-50],[-6,-54],[3,-54],[8,-51],[8,-48],[-8,-47]]);
    drawLine(art.lining, [[-8,-51],[-4,-52],[4,-51],[8,-50]], 1);
    rect(ctx, art.belt, 7, -49, 3, 2);
  }
  if (art.blind) {
    rect(ctx, "#8d98a9", -9, -43, 18, 5);
    rect(ctx, "#fff9ec", -9, -43, 18, 3);
    fillPixels("#d5d6df", [[-8,-42],[-12,-41],[-14+breeze,-37],[-12+breeze,-36],[-10,-39],[-8,-39]]);
  } else {
    const size = art.chains ? 3 : 2;
    for (const x of [-4, 3]) {
      rect(ctx, art.chains ? "#752453" : skinShade, x, -43, size, 1);
      rect(ctx, art.eye ?? "#343045", x, -42, size, art.chains ? 5 : 4);
      rect(ctx, art.chains ? "#b5deea" : "#f7dfd0", x, art.chains ? -38 : -42, 1, 1);
    }
    if (art.ribbon) {
      rect(ctx, "#eaf6f5", -9, -47, 18, 2);
      rect(ctx, "#a7bfd4", -9, -45, 18, 1);
      rect(ctx, "#d4d7ad", -1, -47, 3, 2);
    }
  }
  rect(ctx, art.chains ? "#747785" : "#a56972", 0, -36, 2, 1);
  if (art.beard) {
    rect(ctx, hair, -4, -37, 8, 2);
    rect(ctx, hairLight, -3, -37, 2, 1);
    if (art.beard === "long") {
      fillPixels(hair, [[-3,-34],[4,-34],[3,-30],[0,-26],[-2,-29]]);
      rect(ctx, hairLight, 0, -31, 1, 3);
    }
  }
  if (art.flower) {
    rect(ctx, art.flower, -10, -49, 6, 2);
    rect(ctx, art.flower, -8, -51, 2, 6);
    rect(ctx, art.belt, -8, -49, 2, 2);
    rect(ctx, art.lining, -9, -46, 1, 2);
  }
  ctx.restore();

  if (art.chains) {
    for (const [side, start] of [[1, -7], [-1, 7]]) {
      for (let link = 0; link < 6; link++) {
        const x = start + side * link * 3;
        const y = -29 + link * 2;
        rect(ctx, "#262837", x - 2, y, 5, 4);
        rect(ctx, "#9c9fad", x - 1, y, 3, 2);
        rect(ctx, "#494b58", x, y + 1, 2, 1);
      }
    }
    rect(ctx, "#262837", -7, -15, 15, 3);
    for (let x = -6; x < 7; x += 3) rect(ctx, "#c3c4c9", x, -14, 2, 1);
    for (const side of [-1, 1]) {
      const x = side * 11;
      rect(ctx, "#232532", x-2, -18, 4, 5);
      rect(ctx, "#a8aab4", x-1, -17, 3, 2);
      rect(ctx, "#555864", x, -14, 2, 2);
    }
  }
}

function drawMeditationStone(x) {
  ellipse(ctx, "#9bc3d442", x, ground - 11, 19, 17);
  pixelShape("#303448", [[x-15,ground],[x-12,ground-8],[x-8,ground-11],[x-6,ground-23],
    [x+3,ground-26],[x+8,ground-20],[x+10,ground-8],[x+16,ground]]);
  pixelShape("#778799", [[x-11,ground-5],[x-6,ground-11],[x-5,ground-21],[x+3,ground-24],[x+7,ground-19],[x+8,ground-9]]);
  for (const [dx, dy, w, h] of [[-4,17,8,1],[-2,20,4,1],[-3,13,6,1],[0,20,1,9]]) {
    rect(ctx, "#d2e5e9", x + dx, ground - dy, w, h);
  }
  rect(ctx, "#d7eef3", x, ground - 32 + Math.round(Math.sin(time * .06) * 2), 2, 2);
}

function drawLanSword(x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  pixelShape("#536178", [[-3,-3],[-3,-30],[0,-39],[3,-31],[3,-3],[1,9],[-1,9]]);
  pixelShape("#f6f2f1", [[-1,-4],[-1,-30],[0,-37],[2,-31],[1,-4]]);
  rect(ctx, "#a7c9e5", 1, -31, 1, 26);
  rect(ctx, "#ffffff", -1, -29, 1, 21);
  pixelShape("#8296b6", [[-7,-4],[-5,-5],[-4,-7],[-1,-6],[0,-8],[3,-6],[5,-7],[7,-4],[5,-2],[2,-2],[0,1],[-2,-2],[-5,-2]]);
  paintLine("#f2e8ee", [[-6,-4],[-4,-5],[-2,-4],[0,-6],[2,-4],[4,-5],[6,-4]], 1);
  rect(ctx, "#ece3eb", -1, -1, 3, 8);
  rect(ctx, "#b2a4bd", -2, 7, 5, 2);
  for (const offset of [1,4]) rect(ctx, "#a6b8c7", -1, offset, 3, 1);
  const ribbon = Math.round(Math.sin(time * .12) * 2);
  paintLine("#f4f4f3", [[0,9],[5,10],[8,14],[7+ribbon,19],[11+ribbon,23]], 2);
  paintLine("#b4d5e9", [[5,11],[4,16],[6+ribbon,20]], 1);
  ctx.restore();
}

function drawWeiWaistSword() {
  ctx.save();
  ctx.translate(-3, -14);
  ctx.rotate(-.76);
  ctx.translate(0, -9);
  ctx.rotate(Math.PI);
  ctx.scale(.78, .78);
  drawClanBlade("suibian", true);
  ctx.restore();
}

const clanBlades = {
  suibian:      { length: 35, width: 2, guard: 5, steel: "#ddd0ca", shade: "#8e8188", trim: "#c6a17d", grip: "#6d4650", sheath: "#523238", tassel: "#9b303c" },
  sandu:        { length: 34, width: 2, guard: 6, steel: "#e4e0ec", shade: "#9183a5", trim: "#bba5c1", grip: "#50375d", sheath: "#60446c", tassel: "#a378b4" },
  shuoyue:      { length: 35, width: 2, guard: 5, steel: "#f0f0e7", shade: "#9aaebb", trim: "#9cb6bb", grip: "#d7dad6", sheath: "#748e9e" },
  "yunmeng":    { length: 32, width: 2, guard: 5, steel: "#e4d9de", shade: "#9d899b", trim: "#bc9482", grip: "#543d60", sheath: "#51405f" },
  "wen-chao":   { length: 32, width: 2, guard: 5, steel: "#ded2d3", shade: "#9a7e85", trim: "#d19b61", grip: "#713344", tassel: "#ad3d49" },
  "wen-mao":    { length: 33, width: 3, guard: 5, steel: "#c2b5b5", shade: "#756a79", trim: "#ae856c", grip: "#554151", hooked: true },
  "wen-ruohan": { length: 38, width: 3, guard: 7, steel: "#dac5c6", shade: "#a25f67", trim: "#cfa06e", grip: "#512c37", tassel: "#bd3b48", hooked: true }
};

function drawClanBlade(name, sheathed = false) {
  const { length, width, guard, steel, shade, trim, grip, sheath, tassel, hooked } = clanBlades[name];
  const edge = width + 1;
  const tip = -length;
  pixelShape("#251e2c", [[-edge,-4],[-edge,tip+7],[0,tip],[edge,tip+7],[edge,-4],
    [guard,-5],[guard+1,0],[2,1],[2,9],[-2,9],[-2,1],[-guard-1,0],[-guard,-5]]);
  if (sheathed) {
    rect(ctx, sheath, -width, tip+6, width*2+1, length-12);
    rect(ctx, shade, -width, tip+8, 1, length-17);
    for (const y of [tip+6, -11, -7]) rect(ctx, trim, -width, y, width*2+1, 1);
  } else {
    pixelShape(steel, [[-width,-5],[-width,tip+8],[0,tip+3],[width,tip+8],[width,-5]]);
    pixelShape(shade, [[0,tip+4],[width,tip+8],[width,-5],[0,-5]]);
    rect(ctx, steel, 0, tip+9, 1, length-15);
    rect(ctx, "#fff3e0", -width, tip+11, 1, length-18);
  }
  pixelShape(trim, hooked
    ? [[-guard,-3],[-guard+1,-7],[-2,-4],[0,-5],[2,-4],[guard-1,-7],[guard,-3],[2,-1],[-2,-1]]
    : [[-guard,-3],[-guard+2,-5],[0,-4],[guard-2,-5],[guard,-3],[3,-1],[-3,-1]]);
  rect(ctx, grip, -1, 0, 3, 8);
  rect(ctx, "#f1cf9f", 0, -4, 1, 2);
  for (const y of [1,4,7]) rect(ctx, trim, -1, y, 2, 1);
  if (tassel) {
    const drift = reduceMotion ? 0 : Math.round(Math.sin(time*.13)*2);
    paintLine(tassel, [[0,8],[3,10],[4+drift,14],[6+drift,17]], 2);
    rect(ctx, trim, 4+drift, 14, 2, 1);
  }
}

function drawVillagerProp(npc, art) {
  if (npc.style === "wangji") {
    drawLanSword(10, -17, .38);
    rect(ctx, "#dda589", 8, -18, 4, 3);
  } else if (npc.style === "cheng") {
    ctx.save();
    ctx.translate(9, -17);
    ctx.rotate(-.72);
    drawClanBlade("sandu");
    ctx.restore();
    rect(ctx, "#dda589", 8, -18, 4, 3);
    rect(ctx, "#8d609f", 9, -18, 2, 2);
    rect(ctx, "#e3c9f1", 9, -18, 1, 1);
  } else if (npc.style === "leader" || npc.style === "yanli" || npc.style === "qing" || npc.style === "wen-healer") {
    ctx.save();
    ctx.translate(art.cut === "wide" ? 11 : 9, -18);
    if (npc.style === "leader") {
      ctx.rotate(-.63);
      ctx.scale(.85, .85);
      drawClanBlade("yunmeng", true);
    } else if (npc.style === "yanli") {
      pixelShape("#68495d", [[-5,0],[7,0],[6,3],[3,5],[-2,5],[-4,3]]);
      rect(ctx, "#ecc6c2", -5, 0, 12, 2);
      rect(ctx, "#fbdaaa", -3, 0, 7, 1);
    } else {
      ctx.rotate(-.4);
      rect(ctx, "#493744", -2, -6, 8, 8);
      rect(ctx, "#d9c3a4", -1, -5, 6, 6);
      rect(ctx, npc.style === "qing" ? "#965067" : "#787455", 0, -5, 3, 5);
      rect(ctx, "#f4e1c3", 1, -4, 4, 1);
    }
    ctx.restore();
  } else if (npc.style === "wuxian" || npc.style === "xichen") {
    const red = npc.style === "wuxian";
    const playing = red && (npc.playing || npc !== lakeEscort && conversation?.npc === npc
      && conversation.page === (npc.report ? reportDialogue.length : 0));
    if (!red) {
      ctx.save();
      ctx.translate(-7, -13);
      ctx.rotate(-.6);
      ctx.scale(.79, .79);
      drawClanBlade("shuoyue", true);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(7, playing ? -37 : -20);
    ctx.rotate(playing ? -.1 : red ? -.12 : -.68);
    rect(ctx, red ? "#100e1b" : "#547c78", -15, -1, 28, 4);
    rect(ctx, red ? "#64545f" : "#d1e5d7", -14, -1, 25, 1);
    for (const hole of [-9,-6,-3,0,3,6]) rect(ctx, red ? "#20161e" : "#477471", hole, 0, 1, 2);
    for (const ring of [-13, 9, 12]) rect(ctx, red ? "#9e4a4f" : "#b2c9ae", ring, -1, 1, 4);
    if (red) {
      const drift = reduceMotion ? 0 : Math.round(Math.sin(time*.1)*3);
      paintLine("#ac2a42", [[10,2],[13,5],[13+drift,11],[15+drift,15]], 2);
      rect(ctx, "#df6470", 13+drift, 13, 3, 3);
    }
    rect(ctx, "#dba385", -2, 0, 5, 2);
    ctx.restore();
  } else if (npc.style === "huaisang") {
    pixelShape("#383240", [[7,-17],[-2,-26],[0,-31],[6,-34],[14,-33],[20,-29],[17,-24],[10,-18]]);
    pixelShape("#e8dabb", [[7,-20],[0,-27],[2,-30],[7,-32],[14,-31],[18,-28],[15,-25],[9,-20]]);
    for (const [x, y] of [[1,-28],[4,-30],[8,-31],[12,-30],[16,-29]]) paintLine("#a49179", [[8,-20],[x,y]], 1);
    paintLine("#7d8978", [[5,-27],[8,-29],[13,-28]], 1);
    rect(ctx, "#dca78b", 7, -20, 4, 3);
  }
}


function drawTrainingPost(post, camera) {
  const x = post.x - camera;
  ctx.save();
  ctx.translate(Math.round(x), ground);
  ctx.rotate(Math.sin(post.flinch * .7) * post.flinch * .012);
  ellipse(ctx, "#34253860", 0, 1, 20, 3);
  rect(ctx, "#63414a", -3, -41, 6, 41);
  rect(ctx, "#9d695d", -2, -38, 2, 37);
  shape(ctx, "#684752", [[-27,-38],[-10,-40],[12,-40],[27,-38],[27,-34],[10,-35],[-9,-35],[-27,-34]]);
  shape(ctx, "#d5a565", [[-23,-39],[-10,-42],[11,-42],[25,-39],[24,-33],[18,-34],[16,-30],
    [10,-33],[7,-19],[1,-22],[-5,-18],[-9,-23],[-11,-33],[-19,-34],[-23,-31],[-26,-34]]);
  shape(ctx, "#a8794e", [[-8,-38],[-2,-34],[9,-38],[8,-24],[0,-19],[-7,-23]]);
  shape(ctx, "#e7ba78", [[-8,-49],[-5,-57],[6,-57],[9,-50],[8,-43],[-6,-43]]);
  shape(ctx, "#7d554d", [[-4,-66],[4,-66],[9,-57],[16,-55],[15,-52],[-16,-52],[-16,-55],[-9,-57]]);
  shape(ctx, "#edc184", [[-4,-65],[2,-65],[8,-56],[13,-55],[-13,-55],[-8,-57]]);
  rect(ctx, "#8f594e", -10, -40, 19, 3);
  rect(ctx, "#684752", -12, -29, 24, 2);
  for (const straw of [-22, -17, -6, -2, 4, 18, 23]) {
    rect(ctx, "#f9d593", straw, Math.abs(straw) > 10 ? -36 : -26, 1, 5);
  }
  rect(ctx, "#5b3b45", -5, -49, 2, 2);
  rect(ctx, "#5b3b45", 3, -49, 2, 2);
  rect(ctx, "#bc775c", -2, -45, 5, 1);
  rect(ctx, "#593a54", -13, -3, 26, 3);
  ctx.restore();
}

const wenHalls = { wall: "#362126", frame: "#1e1921", trim: "#79504c", roof: "#25212a", tile: "#3e3038", ridge: "#70504f", paper: "#ed955d" };

function drawNightlessCity(camera, width) {
  drawNightlessReference(camera, width);
  const gate = 988 - camera;
  backgroundHall(gate, ground, .94, wenHalls, 5);
  rect(ctx, "#251d26", gate - 15, ground - 31, 30, 31);
  rect(ctx, "#936252", gate - 16, ground - 32, 2, 32);
  rect(ctx, "#936252", gate + 15, ground - 32, 2, 32);
  for (const x of [182, 392, 619, 826, 955]) wenTorch(x - camera, ground - 4);
  drawOuterCourt(camera, width);
}

function drawOuterCourt(camera, width) {
  if (camera + width < 1040) return;
  const terrace = Math.round(1040 - camera);
  const gate = Math.round(outerGateX - camera);
  pixelShape("#73505a", [[terrace,ground],[terrace+45,179],[gate+70,175],[gate+100,ground]]);
  for (let row = 0; row < 5; row++) {
    const y = 180 + row * 6;
    rect(ctx, row % 2 ? "#644653" : "#9b6b6b", terrace + Math.max(0, 40 - row * 9), y, current.length - 1040, 1);
    for (let tile = 0; tile < 26; tile++) {
      rect(ctx, "#644753", terrace + 44 + tile * 33 + (row % 2) * 14, y + 1, 1, 4);
    }
  }
  for (const [worldX, scale] of [[1117,.8],[1280,.9],[1455,1.05],[1663,.9]]) {
    const x = worldX - camera;
    const half = Math.round(74 * scale);
    rect(ctx, "#44313f", x - half, ground - 12, half * 2, 12);
    rect(ctx, "#a7786f", x - half - 3, ground - 13, half * 2 + 6, 2);
    backgroundHall(x, ground - 12, scale, wenHalls, 7);
  }
  for (const x of [1101, 1171, 1260, 1397, 1480, 1584, 1652, 1719, 1867]) wenTorch(x - camera, ground - 1);
  backgroundHall(gate, ground - 29, 1.17, wenHalls, 5);
  for (const [i, seal] of outerSeals.entries()) {
    const x = gate - 7 + i * 14;
    const lit = outerGateOpen() || memories.has(seal.memory);
    shape(ctx, lit ? "#ffcb83" : "#6d3c50",
      [[x,ground-73],[x+4,ground-69],[x,ground-65],[x-4,ground-69]]);
  }
}

function drawWindBridge(camera, width) {
  drawCloudReference(camera, width);
  const wind = Math.cos(cloudWind());
  for (const worldX of [139, 415, 627, 895, 1146, 1370, 1548, 1601, 1821]) {
    const x = worldX - camera;
    if (x < -35 || x > width + 35) continue;
    const bend = wind * 22;
    rect(ctx, "#695c7d", x, 148, 2, 22);
    paintLine("#e6bfab", [[x,150],[x+bend*.46,147],[x+bend,150 + Math.sin(time*.12 + worldX)*3]], 3);
    rect(ctx, "#f6dcb8", x - 1, 146, 4, 4);
  }
  const rest = cloudPavilion.x - camera;
  if (rest > -125 && rest < width + 125) {
    backgroundHall(rest, ground - 2, .96, hallPalettes.lake, 5);
    rect(ctx, "#674f62", rest - 48, ground - 4, 96, 4);
    rect(ctx, "#c9a191", rest - 47, ground - 4, 94, 1);
    lantern(rest - 47, ground);
    lantern(rest + 47, ground);
  }
}

function drawWenCourtyard(camera, width) {
  drawStoneCourtReference(camera, width);
}

function drawCourtyardFloor(camera, width) {
  rect(ctx, "#716071", 0, ground, width, height - ground);
  rect(ctx, "#c7a9b1", 0, ground, width, 2);
  for (let row = 0; row < 5; row++) {
    const span = 26 + row * 11;
    const y = ground + row * 8 + 2;
    for (let x = (-camera + row * 12) % span; x < width; x += span) {
      const tint = hash(Math.round((x + camera) / span) + row * 33);
      rect(ctx, tint > .55 ? "#806d7b" : "#655767", x, y, span - 1, 7);
      rect(ctx, "#aa8b97", x + 1, y, span - 4, 1);
      rect(ctx, "#8d737f", x + 3 + tint * (span - 8), y + 4, 3 + tint * 4, 1);
    }
  }
}

function wenTorch(x, y) {
  if (x + 18 < 0 || x - 18 > canvas.width) return;
  ellipse(ctx, "#fd71452a", x, y - 8, 16, 18);
  rect(ctx, "#4b303b", x - 2, y, 4, 13);
  const lean = Math.sin(time * .19 + x) * 3;
  shape(ctx, "#e05242", [[x-6,y],[x-5,y-6],[x+lean,y-17],[x+2,y-8],[x+6,y-5],[x+5,y]]);
  shape(ctx, "#ffc27a", [[x-3,y],[x-2,y-6],[x+lean,y-10],[x+3,y-3],[x+2,y]]);
}

function pixelShape(color, points, target = ctx) {
  const grid = 2;
  let min = Infinity;
  let max = -Infinity;
  for (const [, y] of points) {
    if (y < min) min = y;
    if (y > max) max = y;
  }
  const low = Math.floor(min / grid) * grid;
  const edges = [];
  target.fillStyle = color;
  for (let y = low; y < max; y += grid) {
    const middle = y + grid / 2;
    edges.length = 0;
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 > middle) !== (y2 > middle)) edges.push(x1 + (x2 - x1) * (middle - y1) / (y2 - y1));
    }
    edges.sort((a, b) => a - b);
    for (let i = 0; i < edges.length; i += 2) {
      const left = Math.round(edges[i] / grid) * grid;
      const right = Math.round(edges[i + 1] / grid) * grid;
      if (right > left) target.fillRect(left, y, right - left, grid);
    }
  }
}

function demonTargetFace() {
  return player.x <= boss.x ? -1 : 1;
}

function demonCastPose() {
  if (boss.phase !== "active") return null;
  const shifting = boss.shift > 0;
  const cast = shifting ? null : boss.casts[0];
  if (!shifting && !cast) return null;

  const age = shifting ? 78 - boss.shift : cast.age;
  const warning = shifting ? 30 : cast.warning;
  const landing = age - warning;
  if (landing >= 16) return null;
  const start = cast?.startAge ?? 0;
  const progress = Math.max(0, Math.min(1, (age - start) / (warning - start)));
  const rise = Math.max(0, (progress - .18) / .82);
  const lift = reduceMotion ? 0 : Math.round(Math.sin(Math.PI * rise ** 2) * (cast?.kind === "rain" ? 25 : 31));
  const recoveryBeat = !shifting && boss.casts.length > 1 ? 2 : 3;
  const step = landing >= 0
    ? Math.min(9, 6 + Math.floor(landing / recoveryBeat))
    : progress < .1 ? 0 : progress < .23 ? 1 : Math.min(5, 2 + Math.floor((progress - .23) / .19));
  return { lift, step, landing, face: (shifting ? boss.shiftFace : cast.face) ?? demonTargetFace() };
}

function drawDemon(x) {
  const pose = demonCastPose();
  ellipse(ctx, "#140e19a8", x, ground, 42 - (pose?.lift ?? 0) * .48, 4);
  if (!pose) {
    const idle = reduceMotion ? 0 : Math.round(Math.sin(time * .058) * 2);
    overhaulSprites.draw(ctx, boss.phaseTwo ? "demon_phase_two" : "demon_idle", x, ground + idle,
      { ticks: time, face: -demonTargetFace() });
    return;
  }
  const { face, landing, lift, step } = pose;
  if (landing >= 0) drawDemonLanding(x, landing);
  overhaulSprites.draw(ctx, boss.phaseTwo ? "demon_attack_phase_two" : "demon_attack", x, ground - lift,
    { step, face });
  if ((step === 5 || landing >= 0) && landing < 9) {
    const angle = reduceMotion ? 0 : face * Math.min(.72, -.42 + (step - 5) * .52);
    const opacity = landing < 0 ? .52 : .88 - landing * .06;
    const slashY = ground - 48 + (Math.min(step, 7) - 5) * 11 - lift;
    overhaulSprites.draw(ctx, "boss_slash", x + face * 37, slashY,
      { face, angle, scale: 1.7, opacity });
  }
}

function drawDemonLanding(x, age) {
  overhaulSprites.draw(ctx, "boss_landing", x, ground + 1, { scale: 1.65, opacity: Math.max(0, 1 - age / 16) });
  const span = 16 + age * 4;
  ctx.save();
  ctx.globalAlpha *= 1 - age / 16;
  paintLine("#f55a57", [[x-span,ground-1],[x-span*.61,ground-6],[x,ground-7],
    [x+span*.61,ground-6],[x+span,ground-1],[x+span*.61,ground+4],[x-span*.61,ground+4],[x-span,ground-1]], 2);
  for (let i = 0; i < 14; i++) {
    const lane = i % 2 ? -1 : 1;
    const px = x + lane * (11 + hash(i+733) * 31 + age * (1.8 + hash(i + 732)));
    const py = ground - Math.max(1, age * (2.5 + hash(i + 611) * 2) - age * age * .18);
    const size = 2 + Math.round(hash(i + 847) * 5);
    rect(ctx, i % 4 === 0 ? "#ff846a" : "#b85258", px - size / 2, py - size / 2, size, size - 1);
    rect(ctx, "#603b4a", px - size / 2 + 1, py + size / 2 - 2, size - 1, 2);
  }
  ctx.restore();
}

function drawKneelingDemon(x, progress, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ellipse(ctx, "#140e19a8", x, ground, 42, 4);
  overhaulSprites.draw(ctx, boss.phaseTwo ? "demon_kneel_phase_two" : "demon_kneel", x, ground,
    { step: Math.round(progress * 5), face: demonTargetFace() });
  ctx.restore();
}

function drawAttackBox(left, width, attackHeight) {
  const top = ground - attackHeight;
  rect(ctx, "#4e0919eb", left, top, width, attackHeight);
  rect(ctx, "#b8404a", left, top, width, 2);
  rect(ctx, "#a32b3e", left, ground - 2, width, 2);
  rect(ctx, "#ce4c54", left, top, 2, attackHeight);
  rect(ctx, "#ce4c54", left + width - 2, top, 2, attackHeight);
  for (let x = left + 5; x < left + width - 4; x += 9) {
    rect(ctx, "#e66a61", x, top + 4, 4, 1);
  }
}

function drawBossAttack(attack, camera) {
  const x = Math.round(attack.x - camera);
  const radius = attack.radius;
  const left = x - radius;
  const width = radius * 2;
  const wave = attack.kind === "wave";
  const rain = attack.kind === "rain";
  if (attack.delay) {
    if (wave) {
      const gate = Math.round((attack.endX ?? 218) - camera);
      const start = Math.min(left, gate), end = Math.max(x + radius, gate);
      drawAttackBox(start, end - start, 13);
      for (let arrow = start + 13; arrow < end - 9; arrow += 28) {
        rect(ctx, "#f1897b", arrow - 3, ground - 7, 9, 2);
        rect(ctx, "#f1897b", arrow - 1, ground - 9, 2, 6);
      }
    } else {
      drawAttackBox(left, width, rain ? 13 : 19);
      if (rain) {
        const y = ground - 9 - Math.round(attack.delay * 3.2);
        rect(ctx, "#742035", x - 3, y - 19, 6, 20);
        rect(ctx, "#dd493b", x - 4, y - 9, 8, 11);
        rect(ctx, "#ff8e50", x - 3, y - 6, 6, 8);
        rect(ctx, "#fff1a5", x - 2, y - 2, 4, 4);
      } else {
        for (let y = ground - 25; y > ground - 63; y -= 8) {
          rect(ctx, "#8c2639", left, y, 2, 4);
          rect(ctx, "#8c2639", left + width - 2, y, 2, 4);
        }
      }
    }
    return;
  }

  const attackHeight = wave ? 13 : rain ? 25 : 108;
  const top = ground - attackHeight;
  rect(ctx, "#9c2433", left, top, width, attackHeight);
  rect(ctx, "#f26a40", left + 2, top + 2, width - 4, attackHeight - 2);
  rect(ctx, "#ffb465", left + 5, top + 4, width - 10, attackHeight - 4);
  rect(ctx, "#ffe5a0", x - 2, top + 4, 4, attackHeight - 4);
  for (let y = top + 6; y < ground - 3; y += 9) {
    const offset = (y + attack.life) % Math.max(2, width - 10);
    rect(ctx, "#d84037", left + 4 + offset, y, 2, 3);
  }
  if (!wave) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, width, attackHeight);
    ctx.clip();
    overhaulSprites.draw(ctx, "boss_fire", x, ground + 2, { scale: rain ? .58 : 1.15, opacity: .63, ticks: attack.life });
    ctx.restore();
  }
}

function drawBoss(camera) {
  if (!boss) return;
  const x = boss.x - camera;
  if (boss.phase === "kneeling") {
    const progress = reduceMotion ? 1 : 1 - boss.timer / 30;
    drawKneelingDemon(x, progress * progress * (3 - 2 * progress));
    return;
  }
  if (["freed", "meditating", "greeting"].includes(boss.phase)) return;
  if (boss.phase === "burst") {
    const age = 108 - boss.timer;
    const expansion = Math.max(0, age - 24);
    if (expansion > 1) overhaulSprites.draw(ctx, "purification", x, ground - 45,
      { scale: .6 + expansion / 52, opacity: Math.max(0, 1 - expansion / 84) });
    if (age < 37) drawKneelingDemon(x, 1, Math.min(1, (37 - age) / 10));
    if (age >= 24) {
      const radius = 8 + expansion * 1.8;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - expansion / 84);
      ctx.strokeStyle = expansion < 15 ? "#fff2c5" : "#f36d5e";
      ctx.lineWidth = expansion < 15 ? 4 : 2;
      ctx.beginPath();
      ctx.ellipse(x, ground - 46, radius, radius * .59, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 25; i++) {
        const a = hash(i + 122) * Math.PI * 2;
        const r = expansion * (.4 + hash(i + 17) * 1.5);
        shape(ctx, i % 3 === 0 ? "#ffe2a7" : "#e75052", [
          [x + Math.cos(a) * r, ground - 46 + Math.sin(a) * r * .7],
          [x + Math.cos(a) * r - 3, ground - 44 + Math.sin(a) * r * .7],
          [x + Math.cos(a) * (r - 8), ground - 46 + Math.sin(a) * (r - 8) * .7]
        ]);
      }
      ctx.restore();
    }
    if (age > 72) {
      ellipse(ctx, "#ffd39a32", x, ground - 47, 26, 28);
      actor(ctx, x, ground - 26, { wise: true, meditating: true, scale: Math.min(1, .72 + (age - 72) * .008) });
    }
    return;
  }
  drawDemon(x);
  if (boss.phase !== "active") return;
  const gate = 218 - camera;
  rect(ctx, "#b0474540", gate - 3, 57, 7, ground - 57);
  rect(ctx, "#db645d90", gate, 57, 1, ground - 57);
  if (boss.reserveX) crystal(boss.reserveX - camera, crystalY(boss.reserveX, ground - 16));
  for (const attack of boss.attacks) drawBossAttack(attack, camera);
}

function terrain(x, w, bridge) {
  const width = canvas.width;
  if (x + w < -6 || x > width + 2) return;
  rect(ctx, bridge ? "#403853" : "#241e36", x, ground, w, height - ground);
  rect(ctx, bridge ? "#80647f" : "#746181", x, ground, w, 3);
  rect(ctx, bridge ? "#54435e" : "#3c304d", x, ground+3, w, 5);
  const tile = bridge ? 9 : 8;
  const first = 3 + Math.max(0, Math.ceil((-x - 6 - 3) / tile)) * tile;
  const last = Math.min(w - 5, width - x + 2);
  for (let i = first; i < last; i += tile) {
    if (bridge) {
      rect(ctx, "#29243f", x + i, ground + 1, 1, 8);
      if (i % 27 === 3) rect(ctx, "#67526f", x + i, ground + 8, 3, 12);
    } else if (hash(i + w) > .35) {
      rect(ctx, "#54425e", x + i, ground + 2, 5, 1);
      rect(ctx, "#342943", x + i, ground + 11 + hash(i * 4) * 21, 4, 2);
      if (hash(i * 7) > .7) rect(ctx, "#868080", x + i, ground - 2, 1, 3);
    }
  }
}

function rock(x, y, w, h) {
  shape(ctx, "#282137", [[x,y],[x+2,y-h*.54],[x+w*.32,y-h],[x+w*.66,y-h+2],[x+w-3,y-h*.60],[x+w,y]]);
  shape(ctx, "#6e607a", [[x+2,y-2],[x+4,y-h*.52],[x+w*.32,y-h+1],[x+w*.65,y-h+3],[x+w*.46,y-h*.48],[x+w*.50,y-2]]);
  shape(ctx, "#94809b", [[x+4,y-h*.52],[x+w*.32,y-h+1],[x+w*.61,y-h+3],[x+w*.41,y-h*.61]]);
  rect(ctx, "#dd8eab", x + w*.47, y - h + 3, 2, 4);
  rect(ctx, "#a95d7f", x + w*.42, y - h + 7, 2, 3);
  rect(ctx, "#493c56", x + w*.58, y - 3, Math.floor(w*.3), 1);
}


const bambooStalks = [
  [.06, .27, .56], [.23, .49, .78], [.43, .67, 1], [.64, .86, .72], [.83, .99, .48]
];
const magmaCycle = 210;
const magmaWarning = 52;
const magmaBurst = 27;
const magmaFlameHeight = 55;
const magmaFlameHalfWidth = 9;

function drawThornBamboo(x, w, h) {
  const outline = "#09080c";
  for (const [index, [left, right, rise]] of bambooStalks.entries()) {
    const start = x + w * left;
    const end = x + w * right;
    const tip = ground - h * rise;
    const center = (start + end) / 2;
    const stalk = [[start,ground],[start,tip+5],[center,tip],[end,tip+5],[end,ground]];
    pixelShape("#203939", stalk);
    paintLine(outline, [...stalk, stalk[0]], 2);
    paintLine("#a8c791", [[center,tip+2],[center,ground-1]]);
    for (let y = tip + 6; y < ground - 1; y += 5) {
      rect(ctx, "#699d6e", start + 1, y, Math.max(1, end - start - 2), 1);
      const leftThorn = [[center,y+2],[start-1,y-2],[start+1,y+2]];
      const rightThorn = [[center,y+1],[end+1,y-3],[end-1,y+2]];
      paintLine(outline, [...leftThorn, leftThorn[0]], 2);
      paintLine(outline, [...rightThorn, rightThorn[0]], 2);
      pixelShape("#c7de9f", leftThorn);
      pixelShape("#8eb77a", rightThorn);
    }
    if (index % 2 === 0) {
      paintLine("#711627", [[center,tip+1],[center+1,tip+4],[center-1,tip+6]], 3);
      rect(ctx, "#e64250", center, tip + 1, 2, 2);
      rect(ctx, "#aa2439", center - 1, tip + 5, 2, 2);
      if (rise > .6) rect(ctx, "#a02439", end + 2, tip + 4, 1, 2);
    } else {
      rect(ctx, "#efe5ad", center, tip + 1, 1, 1);
    }
  }
  rect(ctx, outline, x, ground - 1, w, 2);
}

function magmaPhase(x, ahead = 0) {
  return (Math.floor(time + ahead) + Math.floor(x / 4)) % magmaCycle;
}

function drawMagmaRock(x, worldX, w, h) {
  const center = x + w / 2;
  const phase = magmaPhase(worldX);
  const active = phase >= magmaWarning && phase < magmaWarning + magmaBurst;
  const warning = phase < magmaWarning;
  if (warning || active) {
    const alpha = active ? .6 : .12 + phase / magmaWarning * .42;
    ctx.save();
    ctx.globalAlpha = alpha;
    ellipse(ctx, "#ff632b", center, ground - h + 2, w * .75, 12);
    rect(ctx, "#851f1f", center - magmaFlameHalfWidth, ground - h - 1, magmaFlameHalfWidth * 2, 2);
    ctx.restore();
  }
  if (active) {
    const top = ground - magmaFlameHeight;
    pixelShape("#9b2226", [[center-9,ground-2],[center-8,top+10],[center-5,top+13],[center,top],
      [center+5,top+8],[center+8,top+5],[center+9,ground-2]]);
    pixelShape("#f96f30", [[center-7,ground-2],[center-5,top+17],[center-2,top+19],[center+1,top+3],
      [center+6,top+20],[center+7,ground-2]]);
    pixelShape("#ffce62", [[center-4,ground-2],[center-3,top+26],[center,top+11],[center+4,top+24],[center+5,ground-2]]);
    rect(ctx, "#fff1a9", center - 1, top + 28, 2, ground - top - 29);
  }
  pixelShape("#221c28", [[x,ground],[x+2,ground-h*.55],[x+w*.28,ground-h],[x+w*.65,ground-h+1],
    [x+w-3,ground-h*.58],[x+w,ground]]);
  pixelShape("#54333b", [[x+3,ground-2],[x+5,ground-h*.53],[x+w*.31,ground-h+2],
    [x+w*.59,ground-h+3],[x+w*.33,ground-3]]);
  const crack = warning || active ? "#ffc15e" : "#e76b3c";
  paintLine("#a52f2c", [[x+w*.62,ground-h+2],[x+w*.45,ground-h*.58],
    [x+w*.56,ground-h*.42],[x+w*.49,ground-1]], 3);
  paintLine(crack, [[x+w*.62,ground-h+2],[x+w*.45,ground-h*.58],
    [x+w*.56,ground-h*.42],[x+w*.49,ground-1]]);
  paintLine("#f08047", [[x+w*.51,ground-h*.49],[x+w*.72,ground-h*.42],[x+w-3,ground-h*.21]]);
  if (warning) {
    rect(ctx, "#ffca68", center - 1, ground - h - 3 - phase % 14, 1, 2);
    rect(ctx, "#ed793f", center + 5, ground - h - 3 - (phase + 9) % 18, 1, 1);
  }
}


const spiritSealCycle = 216;
const spiritSealWarning = 46;
const spiritSealPulse = 32;
const spiritWaveHalfWidth = 6;
const spiritWaveHeight = 13;
const silencedSpiritSeals = new Set();

function spiritSealPhase(x, ahead = 0) {
  return (Math.floor(time + ahead) + x) % spiritSealCycle;
}

function spiritWaveReach(phase) {
  return 3 + (phase - spiritSealWarning) * 1.8;
}

function drawSpiritSeal(x, worldX) {
  const disabled = silencedSpiritSeals.has(worldX);
  const phase = spiritSealPhase(worldX);
  const warning = !disabled && phase < spiritSealWarning;
  const active = !disabled && phase >= spiritSealWarning && phase < spiritSealWarning + spiritSealPulse;
  const ink = disabled ? "#83908e" : warning ? "#ffe0a6" : "#baf8f4";
  if (!disabled) {
    const glow = warning ? 17 + phase * .19 : 17;
    ellipse(ctx, warning ? "#f6a26862" : "#56d8db45", x, ground - 1, glow, 8);
  }
  pixelShape("#345257", [[x-11,ground],[x-7,ground-5],[x+7,ground-5],[x+11,ground],[x+7,ground+3],[x-7,ground+3]]);
  paintLine(ink, [[x-9,ground],[x-5,ground-4],[x+5,ground-4],[x+9,ground],
    [x+5,ground+2],[x-5,ground+2],[x-9,ground]]);
  paintLine(ink, [[x-3,ground-1],[x,ground-3],[x+3,ground-1],[x,ground+1],[x-3,ground-1]]);
  if (warning) {
    const y = ground - 7 - Math.floor(phase / 8);
    rect(ctx, "#ffd09a", x - 1, y, 3, 1);
    rect(ctx, "#fff5d1", x, y - 2, 1, 5);
  }
  if (active) {
    const reach = spiritWaveReach(phase);
    const top = ground - spiritWaveHeight;
    for (const direction of [-1, 1]) {
      const front = x + direction * reach;
      const rear = front - direction * spiritWaveHalfWidth;
      const edge = front + direction * spiritWaveHalfWidth;
      pixelShape("#438d9b", [[rear,ground],[rear,top+8],[front,top],[edge,top+7],[edge,ground]]);
      paintLine("#bdf9fa", [[rear,ground-2],[front,top],[edge,top+7],[edge,ground-1]], 2);
      rect(ctx, "#eefbdf", front - 1, ground - 3, 3, 2);
    }
  }
}

function drawLevelObstacles(camera, width) {
  for (const x of current.spiritSeals ?? []) {
    if (x >= camera - 70 && x <= camera + width + 70) drawSpiritSeal(x - camera, x);
  }
  for (const [left, w, h] of current.rocks) {
    const x = left - camera;
    if (x + w < -18 || x > width + 18) continue;
    if (current.theme === "bamboo") drawThornBamboo(x, w, h);
    else if (current.theme === "nightless") drawMagmaRock(x, left, w, h);
    else rock(x, ground, w, h);
  }
}

function crystalY(x, y) {
  return y + Math.sin(time * .038 + x * .017) * 1.65;
}

function crystal(x, y) {
  ellipse(ctx, "#c479f23a", x, y, 11, 10);
  ellipse(ctx, "#e8a4ff38", x, y, 7, 8);
  shape(ctx, "#cf85f5", [[x,y-7],[x+5,y],[x,y+7],[x-5,y]]);
  shape(ctx, "#ffe2ff", [[x,y-6],[x+2,y],[x,y+3],[x-2,y]]);
  shape(ctx, "#8e50c8", [[x,y+2],[x+4,y],[x,y+6],[x-4,y]]);
  rect(ctx, "#fff2ff", x - 1, y - 2, 2, 2);
  rect(ctx, "#e7c6ff", x-7, y-5, 1, 3);
  rect(ctx, "#e7c6ff", x-8, y-4, 3, 1);
}

function drawImpact(impact, camera, width) {
  const x = impact.x - camera;
  if (x < -29 || x > width + 29) return;
  const y = impact.y;
  if (impact.kind === "staff-swing") {
    if (overhaulSprites.draw(ctx, "staff_swing", x + impact.direction * 8, y, {
      face: impact.direction, scale: 1.20, opacity: impact.life / 10
    })) return;
    const d = impact.direction;
    ctx.save();
    ctx.globalAlpha = Math.min(1, impact.life / 10);
    ctx.translate(x, y);
    ctx.scale(d, 1);
    ctx.beginPath();
    ctx.moveTo(12, -25);
    ctx.bezierCurveTo(36, -28, 54, -14, 51, -4);
    ctx.quadraticCurveTo(48, 5, 35, 9);
    ctx.quadraticCurveTo(47, 0, 45, -6);
    ctx.quadraticCurveTo(35, -21, 12, -25);
    ctx.fillStyle = "#d19b665c";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(27, -23);
    ctx.quadraticCurveTo(47, -19, 51, -7);
    ctx.strokeStyle = "#eac08aa8";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (impact.kind === "gift") {
    const lift = (84 - impact.life) * .19;
    const top = Math.round(y - lift);
    ellipse(ctx, "#a6daf54f", x, top, 13, 11);
    pixelShape("#afd0e2", [[x,top-8],[x+7,top-2],[x,top+5],[x-7,top-2]]);
    rect(ctx, "#3b738d", x - 2, top - 3, 4, 3);
    rect(ctx, "#d8edf4", x - 3, top + 3, 1, 7);
    rect(ctx, "#94b3cd", x + 2, top + 3, 1, 6);
    return;
  }
  if (impact.kind === "qi") {
    const age = 18 - impact.life;
    const r = 3 + age * .64;
    ctx.save();
    ctx.globalAlpha = Math.min(1, impact.life / 11);
    ellipse(ctx, "#deb1fb48", x, y, r, r * .8);
    for (const [dx, dy] of [[-1,-.45],[1,-.32],[-.52,.75],[.75,.62],[.13,-1]]) {
      rect(ctx, "#f1d9ff", x + dx * r, y + dy * r, 2, age < 7 ? 3 : 1);
    }
    if (age < 9) shape(ctx, "#fff1ff", [[x-4,y],[x,y-5],[x+4,y],[x,y+5]]);
    ctx.restore();
    return;
  }
  if (impact.kind === "sage-sword") {
    overhaulSprites.draw(ctx, "sword_impact", x, y, { scale: .49, opacity: impact.life / 17 });
    if (overhaulSprites.draw(ctx, "sword_slash", x, y, {
      face: impact.direction, scale: .9, opacity: impact.life / 17
    })) return;
    const age = 17 - impact.life;
    const cut = impact.direction * (4 + age);
    ctx.save();
    ctx.globalAlpha = impact.life / 17;
    pixelShape("#d35446", [[x-cut,y+11],[x-6,y+8],[x+6,y-8],[x+cut,y-13],[x+8,y-2],[x-5,y+11]]);
    paintLine("#ffe8aa", [[x-cut*.7,y+9],[x,y],[x+cut*.7,y-10]], 2);
    ctx.restore();
    return;
  }
  if (impact.kind === "magic" || impact.kind === "chain") {
    const atlas = impact.kind === "chain" ? "lightning_impact" : impact.frost ? "frost_impact" : "purple_impact";
    if (overhaulSprites.draw(ctx, atlas, x, y, { scale: .56 + (24 - impact.life) * .018, opacity: impact.life / 24 })) return;
    const chain = impact.kind === "chain";
    const elapsed = 24 - impact.life;
    const ring = 8 + elapsed * 1.25;
    const cut = Math.max(2, 7 - elapsed * .22);
    ctx.save();
    ctx.globalAlpha = impact.life / 24;
    ctx.strokeStyle = chain ? "#f28aaa" : "#ebbbff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, ring, ring * .76, 0, 0, Math.PI * 2);
    ctx.stroke();
    shape(ctx, chain ? "#bd466c" : "#e9afff", [[x-ring*.72,y],[x-cut,y-cut],[x,y-ring*.77],[x+cut,y-cut],
      [x+ring*.72,y],[x+cut,y+cut],[x,y+ring*.77],[x-cut,y+cut]]);
    shape(ctx, "#fff0ff", [[x-5,y],[x,y-6],[x+5,y],[x,y+6]]);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4;
      rect(ctx, chain ? "#ffc1d4" : "#f5d6ff", x + Math.cos(a) * (ring + 3), y + Math.sin(a) * ring, 3, 2);
    }
    ctx.restore();
    return;
  }
  const age = 32 - impact.life;
  const labelX = Math.max(30, Math.min(width - 30, x + (impact.direction || 1) * 8));
  const labelY = Math.round(y - 17 - age * .33);
  ctx.save();
  if (age < 14) {
    overhaulSprites.draw(ctx, "staff_impact", x, y, { scale: .56, opacity: (14 - age) / 14 });
    ctx.globalAlpha = (14 - age) / 14;
    for (let i = 0; i < 5; i++) {
      const angle = (i - 2) * .73 - Math.PI / 2;
      const radius = 7 + age * .9;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      shape(ctx, "#e7bd86", [[x+dx*radius,y+dy*radius],
        [x+dx*(radius+11),y+dy*(radius+11)],[x+dx*radius-dy*2,y+dy*radius+dx*2]]);
    }
    ellipse(ctx, "#ffe2a9", x, y, 4 + age * .14, 2.5);
  }
  ctx.globalAlpha = Math.min(1, impact.life / 10);
  ctx.fillStyle = "#ffe4b1";
  ctx.strokeStyle = "#3a263b";
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.font = "italic 800 10px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeText("BATOON!", labelX, labelY);
  ctx.fillText("BATOON!", labelX, labelY);
  ctx.restore();
}

function drawSkillEffects(camera) {
  for (const arc of lightning) {
    const dx = arc.x2 - arc.x1;
    const dy = arc.y2 - arc.y1;
    overhaulSprites.draw(ctx, "lightning_origin", arc.x1 - camera, arc.y1,
      { scale: .56, opacity: arc.life / 22 });
    overhaulSprites.draw(ctx, "lightning_segment", (arc.x1 + arc.x2) / 2 - camera, (arc.y1 + arc.y2) / 2,
      { ticks: 22 - arc.life, stretch: Math.max(.14, Math.hypot(dx, dy) / 43), angle: Math.atan2(dy, dx), opacity: arc.life / 22 });
    ctx.save();
    ctx.globalAlpha = Math.min(1, arc.life / 10);
    ctx.beginPath();
    ctx.moveTo(arc.x1 - camera, arc.y1);
    for (let i = 1; i < 7; i++) {
      const t = i / 7;
      ctx.lineTo(arc.x1 + (arc.x2 - arc.x1) * t - camera, arc.y1 + (arc.y2 - arc.y1) * t + (hash(i + arc.seed) - .5) * 18);
    }
    ctx.lineTo(arc.x2 - camera, arc.y2);
    ctx.strokeStyle = "#7e2047dd";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = "#d84e80";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#ffe5e9";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (!reduceMotion) {
      for (let i = 1; i <= 3; i++) {
        const t = (i * .23 + (22 - arc.life) * .043) % 1;
        const px = arc.x1 + (arc.x2 - arc.x1) * t - camera;
        const py = arc.y1 + (arc.y2 - arc.y1) * t;
        paintLine("#ffb1d5", [[px-8,py+6],[px-3,py+4],[px-2,py-5],[px+4,py-4],[px+7,py-12]]);
      }
    }
    for (let i = 0; i < 8; i++) {
      const fraction = (i + 1) / 9;
      const x = arc.x1 + (arc.x2 - arc.x1) * fraction - camera;
      const y = arc.y1 + (arc.y2 - arc.y1) * fraction + (hash(arc.seed + i * 7) - .5) * (31 - arc.life * .4);
      const r = i % 3 === 0 ? 3 : 1;
      shape(ctx, i % 2 ? "#ffc0cf" : "#fff1e7", [[x-r,y],[x,y-r],[x+r,y],[x,y+r]]);
    }
    ctx.restore();
  }
  const x = player.x - camera;
  const y = player.y - 21;
  for (const trace of dashTrail) {
    const px = trace.x - camera;
    const py = trace.y;
    ctx.save();
    ctx.globalAlpha = trace.life / 17 * .29;
    if (!reduceMotion) overhaulSprites.draw(ctx, "dash_trail", px - trace.face * 10, py - 19,
      { face: trace.face, ticks: 17 - trace.life, scale: 1.15 });
    if (!reduceMotion) overhaulSprites.draw(ctx, "dash_echo", px - trace.face * 15, py - 20,
      { face: trace.face, opacity: .42, scale: 1.03 });
    if (!reduceMotion && !playerSprites.draw(ctx, px, py, playerSprites.gearFor(equipped), "dash", 0, trace.face, 2)) {
      actor(ctx, px, py, { face: trace.face, airborne: true, casting: .24 });
    }
    ellipse(ctx, "#83b2e04a", px - trace.face * 7, py - 20, 15, 11);
    shape(ctx, "#a4cbdc", [[px-trace.face*29,py-8],[px+trace.face*10,py-18],
      [px+trace.face*23,py-18],[px+trace.face*8,py-13]]);
    shape(ctx, "#90b9ed", [[px-trace.face*20,py-30],[px+trace.face*14,py-29],[px+trace.face*24,py-27],[px+trace.face*9,py-26]]);
    ctx.restore();
  }
  if (dashFrames > 0 && !reduceMotion) {
    shape(ctx, "#a7d3ec69", [[x-player.face*15,y-22],[x+player.face*8,y-27],[x+player.face*21,y-15],
      [x+player.face*14,y+7],[x,y+19],[x+player.face*12,y+4],[x+player.face*16,y-12],[x+player.face*6,y-22]]);
  }
  const flashAge = wardFlash ? time - wardFlash.at : Infinity;
  if (wardActive || flashAge < 23) {
    drawLotusWard(x, y + 21, wardActive ? wardAge : 12, wardActive ? 0 : flashAge + 1, !wardActive && wardFlash.perfect);
  }
}

function drawLotusWard(x, foot, age, breakAge, perfect) {
  const opening = age < 12;
  const atlas = breakAge ? breakAge >= 13 ? "ward_break" : perfect ? "ward_perfect" : "ward_block"
    : opening ? "ward_open" : "ward_active";
  const opacity = breakAge ? Math.max(0, 1 - breakAge / 24) : opening ? .38 + age * .045 : .81;
  const size = opening && !breakAge ? .80 + age * .059 : 1.49 + breakAge * .023;
  if (overhaulSprites.draw(ctx, atlas, x, foot - 23,
    { ticks: reduceMotion ? 0 : breakAge || age, scale: size, opacity })) return;
  const growth = reduceMotion ? 1 : Math.min(1, .28 + age * .072);
  const span = (25 + breakAge * .37) * growth;
  const height = (49 + breakAge * .35) * growth;
  const rim = perfect ? "#ffe6a4" : breakAge ? "#e2aaff" : "#ce9ee2bb";
  const shade = perfect ? "#c88449" : breakAge ? "#8c62d5" : "#8c62d5a8";
  ctx.save();
  ctx.globalAlpha = breakAge ? Math.max(0, 1 - breakAge / 24) : 1;
  ctx.translate(Math.round(x), Math.round(foot));
  ellipse(ctx, perfect ? "#ffce7742" : "#9665e034", 0, -height * .30, span, height * .34);
  for (let i = -2; i <= 2; i++) {
    const root = i * span * .22;
    const tip = i * span * .48;
    const top = -height + Math.abs(i) * height * .18;
    shape(ctx, perfect ? "#f9c56828" : "#724bd348",
      [[root,0],[tip-span*.16,top*.56],[tip,top],[tip+span*.16,top*.56],[root+span*.13,-2]]);
    paintLine(shade, [[root,0],[tip-span*.16,top*.56],[tip,top],[tip+span*.16,top*.56],[root+span*.13,-2]], breakAge ? 2 : 1);
    paintLine(rim, [[tip-span*.16,top*.56],[tip,top],[tip+span*.16,top*.56]]);
  }
  const rotation = reduceMotion ? 0 : age * .042;
  const count = breakAge ? 8 : 4;
  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count + rotation;
    const px = Math.cos(angle) * (span + breakAge * .8);
    const py = -height * .48 + Math.sin(angle) * (height * .36 + breakAge * .45);
    const shard = breakAge ? (i % 3 === 0 ? 4 : 2) + breakAge * .09 : 1.5;
    shape(ctx, rim, [[px-shard,py],[px,py-shard*1.4],[px+shard,py],[px,py+shard*1.4]]);
    if (breakAge) rect(ctx, "#fff5e6", px, py - 1, 1, 2);
  }
  if (perfect && breakAge < 9) {
    paintLine("#fff3ca", [[-span,-height*.42],[0,-height*.81],[span,-height*.42]], 2);
  }
  ctx.restore();
}

const spriteDebugStatus = playerSprites.debugPanel(document.getElementById("sprite-debug"));

function playerSpritePose(gear) {
  const face = player.face;
  const hurt = time - nurHurtAt;
  const skill = time - nurSkillAt;
  const attack = time - nurAttack.at;
  if (mode === "arrival") {
    if (player.grounded) return { name: "idle", age: 0, face };
    const hop = (arrivalFrame - approachFrames) / disembarkFrames;
    return { name: "jump", age: 0, face, frame: hop < .16 ? 0 : hop < .43 ? 1 : hop < .61 ? 2 : 3 };
  }
  if (mode === "lost") return { name: "defeat", age: nurDefeatFrames ? nurDefeatFrames - 1 : Infinity, face };
  if (portalTravel?.classic && !portalTravel.switched) return { name: "back", age: 0, face };
  if (pendingShot || rangedRelease?.at === time) {
    return { name: "cast", age: pendingShot ? rangedWindup - pendingShot.remaining : rangedWindup, face: pendingShot?.face ?? rangedRelease.face };
  }
  if (hurt < playerSprites.duration(gear, "hit")) return { name: "hit", age: hurt, face };
  if (dashFrames) return { name: "dash", age: 14 - dashFrames, face };
  if (nurSkillAt > nurHurtAt && skill < playerSprites.duration(gear, "skill")) {
    return { name: "skill", age: skill, face: castDirection };
  }
  if (nurAttack.at > Math.max(nurHurtAt, nurSkillAt) && attack < playerSprites.duration(gear, "attack")) {
    return { name: "attack", age: attack, face: nurAttack.face };
  }
  if (wardFlash) {
    const name = wardFlash.perfect ? "perfect_block" : "block";
    const age = time - wardFlash.at;
    if (age < playerSprites.duration(gear, name)) return { name, age, face: wardFlash.face };
  }
  if (wardActive && wardAge < playerSprites.duration(gear, "ward")) return { name: "ward", age: wardAge, face };
  if (!player.grounded) {
    const frame = player.vy < -5 ? 0 : player.vy < -1 ? 1 : player.vy <= 1 ? 2 : 3;
    return { name: "jump", age: 0, face, frame };
  }
  const landing = time - (player.landedAt ?? -Infinity);
  const jumpFrameTicks = playerSprites.duration(gear, "jump") / 6;
  if (landing < jumpFrameTicks * 2) return { name: "jump", age: 0, face, frame: landing < jumpFrameTicks ? 4 : 5 };
  const recovering = time - (rangedRelease?.at ?? -Infinity);
  if (!player.moving && recovering > 0 && recovering < 7) {
    return { name: "cast", age: 0, face: rangedRelease.face, frame: recovering < 4 ? 1 : 0 };
  }
  return { name: player.moving ? "walk" : "idle", age: time, face };
}

function drawNurGroundContact(camera) {
  const x = Math.round(player.x - camera);
  const y = Math.round(player.y);
  ellipse(ctx, "#1b13252b", x, y, 11, 2.2);
  ellipse(ctx, "#17101e63", x, y, 6, 1.2);
  if (reduceMotion || player.landedX === undefined) return;
  const age = time - player.landedAt;
  if (age < 0 || age >= 9) return;
  const landing = Math.round(player.landedX - camera);
  if (overhaulSprites.draw(ctx, "landing_dust", landing, y, {
    scale: .58 + age * .04, opacity: (1 - age / 9) * .56
  })) return;
  ctx.save();
  ctx.globalAlpha = (1 - age / 9) * .44;
  const grain = current.theme === "lotus" ? "#9d7893" : "#96899d";
  for (const direction of [-1, 1]) {
    rect(ctx, grain, landing + direction * (5 + age * .65), y - 1 - age * .34, 2, 1);
    rect(ctx, grain, landing + direction * (8 + age * .85), y - 1 - age * .18, 1, 1);
  }
  ctx.restore();
}

function drawPlayer(camera, width) {
  if (portalTravel && !portalTravel.classic) { drawPortalTraveler(camera); return; }
  for (const spell of spells) {
    const blend = Math.max(0, (spell.life - 22) / 6);
    const x = spell.x - camera + (spell.visualOffsetX || 0) * blend;
    const y = spell.y + (spell.visualOffsetY || 0) * blend;
    const face = Math.sign(spell.vx);
    if (overhaulSprites.draw(ctx, spell.frost ? "frost_flight" : "purple_flight", x, y,
      { face, ticks: 28 - spell.life, scale: .56 })) continue;
    const ink = spell.frost ? "#7cdaf4" : "#c78bf7";
    ellipse(ctx, spell.frost ? "#91dfff70" : "#db8bff45", x, y, 12, 7);
    shape(ctx, ink, [[x-face*20,y+2],[x-face*6,y-2],[x,y-5],[x+face*6,y],[x,y+5],[x-face*5,y+2]]);
    shape(ctx, "#fff6ff", [[x-face*5,y],[x,y-3],[x+face*4,y],[x,y+3]]);
    if (spell.frost) paintLine("#bbf4ff", [[x-face*9,y-4],[x-face*5,y-1],[x-face*8,y+4]]);
  }
  drawParticles(camera);
  drawSkillEffects(camera);
  const hurtAge = time - nurHurtAt;
  const hurt = !nurDefeatFrames && hurtAge < nurHurtDuration ? (hurtAge + 1) / nurHurtDuration : 0;
  const skillAge = time - nurSkillAt;
  const skillProgress = skillAge / nurSkillDuration;
  const skill = skillProgress >= 0 && skillProgress < 1 && !hurt && !nurDefeatFrames;
  const skillLift = skill ? Math.max(.08, Math.min(1, skillProgress * 5, (1 - skillProgress) * 6)) : 0;
  const gear = playerSprites.gearFor(equipped);
  if (pendingShot) {
    const tip = playerSprites.castTip(gear, rangedWindup - pendingShot.remaining);
    overhaulSprites.draw(ctx, pendingShot.frost ? "frost_charge" : "purple_charge",
      player.x - camera + pendingShot.face * tip[0], player.y + tip[1],
      { ticks: rangedWindup - pendingShot.remaining, scale: .37, opacity: .8 });
  }
  const sprite = playerSpritePose(gear);
  const showReaction = !["idle", "walk", "jump"].includes(sprite.name);
  const useSprite = gear && (showReaction || !sageGreeting && !greetingTime && !player.pet);
  if (spriteDebugStatus) {
    const status = useSprite ? gear + " / " + sprite.name + (sprite.frame === undefined ? "" : " / kare " + (sprite.frame + 1))
      : "Mevcut çizim";
    if (spriteDebugStatus.textContent !== status) spriteDebugStatus.textContent = status;
  }
  if (hurt || nurDefeatFrames || useSprite && showReaction
    || sageGreeting || sideRoom && sideRoom.theme !== "yiling"
    || invulnerable === 0 || Math.floor(invulnerable / 5) % 2 === 0) {
    if (player.grounded) drawNurGroundContact(camera);
    if (!useSprite || !playerSprites.draw(ctx, player.x - camera, player.y, gear, sprite.name, sprite.age / 60, sprite.face, sprite.frame)) {
      const swing = meleeCooldown > meleeRecovery - 19 ? (meleeRecovery - meleeCooldown + 1) / 19 : 0;
      const pose = nurMotionPose({
        walking: !hurt && !skill && !nurDefeatFrames && player.grounded && player.moving,
        walkCycle: time * .36
      });
      actor(ctx, player.x - camera, player.y, {
        ...pose,
        face: pendingShot?.face ?? (swing && !skill ? swingDirection : skill || castPoseFrames ? castDirection : player.face),
        airborne: !player.grounded,
        hurt,
        defeat: Math.min(1, nurDefeatFrames / nurDefeatDuration),
        skillLift,
        skillProgress: skill ? skillProgress : 0,
        skillShout: skill && skillProgress >= .18 && skillProgress < .78,
        casting: castPoseFrames && !hurt && !nurDefeatFrames ? Math.pow(castPoseFrames / 12, .7) : 0,
        swing: skill || hurt || nurDefeatFrames ? 0 : swing,
        bow: greetingTime ? Math.sin(Math.PI * greetingTime / 33) : 0,
        pet: player.pet, showStaff: !sageGreeting, embrace: sageGreeting?.embrace
      });
    }
  }
  for (const impact of impacts) drawImpact(impact, camera, width);
}

const duelSites = {
  bamboo: { x: 417, y: 164, offset: 13, stone: "#59526b", edge: "#79738c", shade: "#38374f", haze: "#9c83a32c" },
  gusu: { x: 472, y: 143, offset: 61, stone: "#748a92", edge: "#acbcc0", shade: "#536978", haze: "#d8f0ef49" },
  nightless: { x: 508, y: 143, offset: 102, stone: "#543540", edge: "#8a5149", shade: "#392838", haze: "#ae5e6230" }
};

function drawDuelBlade(pale) {
  if (pale) {
    pixelShape("#33404f", [[-8,-2],[0,-3],[3,-6],[7,-4],[7,-3],[27,-2],[34,0],[27,3],[7,4],[3,6],[0,3],[-8,2]]);
    rect(ctx, "#e7e2cc", -7, -1, 8, 3);
    rect(ctx, "#ae864c", -5, -1, 1, 3);
    rect(ctx, "#ae864c", -2, -1, 1, 3);
    pixelShape("#eff3e9", [[2,-5],[5,-4],[6,-2],[27,-1],[33,0],[27,2],[6,3],[5,4],[2,5],[3,1],[1,0],[3,-2]]);
    pixelShape("#a8b7ba", [[7,0],[33,0],[26,2],[7,3]]);
    rect(ctx, "#d4a65d", 3, -2, 3, 4);
    for (let x = 8; x < 23; x += 4) {
      rect(ctx, "#c5a675", x, 0, 2, 1);
      rect(ctx, "#d5ba87", x + 1, 1, 2, 1);
    }
  } else {
    pixelShape("#202032", [[-8,-2],[0,-3],[3,-6],[7,-7],[6,-3],[12,-3],[13,-2],[17,-3],[19,-2],[27,-2],[35,0],[27,2],[19,3],[17,2],[13,3],[12,2],[7,3],[5,7],[1,7],[3,3],[-8,2]]);
    rect(ctx, "#c2c4cf", -7, -1, 9, 3);
    rect(ctx, "#727487", -6, -1, 6, 1);
    pixelShape("#8f98ad", [[2,-3],[5,-6],[6,-5],[4,-2],[12,-2],[13,-1],[17,-2],[19,-1],[28,-1],[34,0],[27,1],[18,2],[14,1],[11,2],[5,2],[4,6],[2,6],[3,2],[1,1]]);
    rect(ctx, "#d6e2ec", 8, 0, 21, 1);
    paintLine("#b54e59", [[-8,1],[-10,4],[-10,7],[-14,11]], 1);
    pixelShape("#613548", [[-12,10],[-14,9],[-17,13],[-15,16]]);
  }
}

function drawDuelFighter(x, y, face, pale, angle, lunge, airborne, swing, embrace = 0) {
  const art = villagerArt[pale ? "xingchen" : "xue"];
  const trailing = Math.round(lunge * 7);
  ellipse(ctx, "#1d1a2e66", x, y + airborne, 13, 2);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(face * .83, .83);
  if (embrace) ctx.rotate(embrace * .12);
  drawClanSprite(art, { stride: Math.round(lunge * 4), breeze: -trailing });
  const grip = 11 + trailing + Math.round(embrace * 12);
  const handY = -17 - Math.round(embrace * 3);
  pixelShape(art.shadow, [[1,-20],[5,-23],[grip,handY-2],[grip+1,handY+3],[7,-13],[3,-15]]);
  rect(ctx, "#e6b496", grip - 1, handY - 2, 4, 4);
  if (embrace === 0) {
    ctx.translate(grip + 2, handY);
    ctx.rotate(angle);
    if (swing) drawDuelTrail(pale, swing);
    drawDuelBlade(pale);
  }
  ctx.restore();
}

function drawDuelTrail(pale, swing) {
  const angle = (pale ? -.85 : .85) * swing;
  ctx.save();
  ctx.globalAlpha *= swing;
  pixelShape(pale ? "#84c3ec" : "#c7597c", [[23,0],[35,1],[44,-1],[44*Math.cos(angle*.55),44*Math.sin(angle*.55)],
    [40*Math.cos(angle),40*Math.sin(angle)],[38*Math.cos(angle*.62),38*Math.sin(angle*.62)],
    [36*Math.cos(angle*.32),36*Math.sin(angle*.32)]]);
  paintLine(pale ? "#d8f6ff" : "#ffd0da", [[22,0],[34,-1],[42*Math.cos(angle*.48),42*Math.sin(angle*.48)]], 1);
  ctx.restore();
}

function drawDuelReunion(center, y) {
  const age = current.theme === "nightless" && duelTruce ? duelTruce : 85;
  const drop = Math.min(1, age / 19);
  const meet = Math.max(0, Math.min(1, (age - 15) / 49));
  const ease = meet * meet * (3 - 2 * meet);
  const gap = 37 - ease * 27;
  const near = Math.max(.01, ease);
  const breath = ease === 1 && !reduceMotion ? Math.sin(time * .085) : 0;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(center + side * (30 + drop * 34), y - 24 + 24 * drop);
    ctx.scale(side * .62, .62);
    ctx.rotate(side * (1 - drop) * .8);
    drawDuelBlade(side === -1);
    ctx.restore();
  }
  drawDuelFighter(center - gap, y - breath, 1, true, 0, 0, 0, 0, near);
  drawDuelFighter(center + gap, y + breath, -1, false, 0, 0, 0, 0, near);
  if (age > 56 && age < 85) ellipse(ctx, "#fac68929", center, y - 21, 27, 23);
}

function stepDuelWatch() {
  if (current.theme !== "nightless" || !memories.has("rescued")) return;
  if (memories.has("duelPeace")) {
    if (duelTruce > 0 && duelTruce < 85) duelTruce++;
    return;
  }
  const width = canvas.width;
  const camera = escortCamera(width);
  const screenDistance = Math.abs(duelSites.nightless.x - camera * .86 - (player.x - camera));
  const watching = screenDistance <= 108 && player.grounded && !player.moving && !meleeCooldown && !castPoseFrames;
  duelWatch = watching ? duelWatch + 1 : 0;
  if (duelWatch === 180) {
    duelTruce = 1;
    recordMemory("duelPeace");
    stageVillagers.push(duelCrown);
    mountVillagers(stageVillagers);
    talkButton.hidden = false;
    showNotice("Xiao Xingchen ve Xue Yang kılıçlarını bıraktı. İkisi de barışmayı seçti.", 230);
  }
}

function drawBackgroundDuel(site, camera, width) {
  const center = Math.round(site.x - camera * .86);
  if (center < -100 || center > width + 100) return;
  const y = site.y;
  const cycle = (time + site.offset) % 108;
  const exchange = Math.floor(cycle / 36);
  const beat = cycle % 36;
  const approach = beat <= 16 ? beat / 16 : Math.max(0, (36 - beat) / 20);
  const dash = approach * approach * (3 - 2 * approach);
  const bladeTurn = Math.max(0, Math.min(1, (beat - 10) / 8));
  const recover = Math.max(0, (beat - 21) / 15);
  const swing = (reduceMotion ? 0 : Math.max(0, 1 - Math.abs(beat - 17) / 8));
  const sparkAge = beat - 16;
  const clash = sparkAge >= 0 ? Math.max(0, 1 - sparkAge / 10) : 0;
  const xiaoLeads = exchange !== 1;
  const leap = exchange === 2 && !reduceMotion ? 18 * Math.sin(Math.PI * approach / 2) : 0;
  ellipse(ctx, site.haze, center, y - 14, 80, 31);
  pixelShape(site.shade, [[center-86,y+4],[center-75,y-4],[center-47,y-6],[center-23,y-4],
    [center-12,y-7],[center+25,y-4],[center+61,y-6],[center+86,y+1],[center+72,y+8],[center+47,y+10],
    [center+33,y+23],[center+18,y+18],[center+1,y+35],[center-17,y+25],[center-45,y+18],[center-56,y+10]]);
  pixelShape(site.stone, [[center-84,y+3],[center-74,y-4],[center-47,y-6],[center-23,y-4],
    [center-12,y-7],[center+25,y-4],[center+61,y-6],[center+84,y+1],[center+70,y+5],[center-65,y+5]]);
  paintLine(site.edge, [[center-72,y-4],[center-47,y-6],[center-23,y-4],[center-12,y-7],[center+25,y-4],[center+60,y-6]], 1);
  if (memories.has("duelPeace")) {
    drawDuelReunion(center, y);
    return;
  }
  if (site === duelSites.nightless && duelWatch) {
    rect(ctx, "#31253a", center - 16, y - 64, 32, 3);
    rect(ctx, "#f8cd9a", center - 16, y - 64, duelWatch * 32 / 180, 2);
  }
  const leadGap = 54 - 21 * dash;
  const guardGap = 49 - 12 * dash;
  const xiaoAngle = (xiaoLeads ? -.94 : -.57) + .92 * bladeTurn - .59 * recover;
  const xueAngle = (xiaoLeads ? .55 : .88) - .95 * bladeTurn + .52 * recover;
  ctx.save();
  ctx.globalAlpha = .9;
  drawDuelFighter(center - (xiaoLeads ? leadGap : guardGap), y - leap,
    1, true, xiaoAngle, dash * (xiaoLeads ? 1 : .65), leap, swing * (xiaoLeads ? 1 : .53));
  drawDuelFighter(center + (xiaoLeads ? guardGap : leadGap), y,
    -1, false, xueAngle, dash * (xiaoLeads ? .65 : 1), 0, swing * (xiaoLeads ? .53 : 1));
  if (clash > 0) {
    const sparkY = y - 19 - leap * .48;
    ctx.globalAlpha = clash * (reduceMotion ? .55 : .96);
    ellipse(ctx, "#ffd2a23c", center, sparkY, 12 + sparkAge * 2, 8 + sparkAge);
    if (sparkAge < 4) {
      rect(ctx, "#fff4d3", center - 5, sparkY - 1, 11, 3);
      rect(ctx, "#fff4d3", center - 1, sparkY - 5, 3, 11);
    }
    for (let i = 0; i < 9; i++) {
      const phase = i * Math.PI * 2 / 9;
      const distance = 7 + sparkAge * (1.25 + i % 3 * .38);
      const x = center + Math.cos(phase) * distance;
      const tipY = sparkY + Math.sin(phase) * distance * .71;
      paintLine(i % 2 ? "#d6f4ff" : "#ffbd83",
        [[x-Math.cos(phase)*4,tipY-Math.sin(phase)*3],[x,tipY]], i % 3 === 0 ? 2 : 1);
    }
  }
  ctx.restore();
}

function draw() {
  refreshRoomControls();
  drawClassicRoomWipe();
  drawChapter();
  if (sideRoom) {
    drawSideRoom();
    return;
  }
  const width = canvas.width;
  const title = mode === "title";
  const arriving = mode === "arrival";
  const landing = Math.max(0, (arrivalFrame - approachFrames) / disembarkFrames);
  const cameraBase = title ? 0 : arriving ? Math.min(0, player.x - width * .37) * (1 - landing)
    : escortCamera(width);
  const camera = cameraBase + (hitShake ? Math.round(Math.sin(hitShake * 1.62) * hitShake * .36) : 0);
  let cinemaView = null;
  if (sageGreeting) {
    const riseZoom = Math.max(0, Math.min(1, (sageGreeting.frame - sageHugFrames + 14) / 28));
    const zoom = 1 + Math.min(1, sageGreeting.frame / 42, (sageSceneFrames - sageGreeting.frame) / 25) * (.58 - riseZoom * .36);
    const focus = Math.max(width / (2 * zoom), Math.min(width - width / (2 * zoom), (player.x + sageEscort.x) / 2 - camera));
    cinemaView = { zoom, focus };
    ctx.save();
    ctx.translate(width / 2, ground - 7);
    ctx.scale(zoom, zoom);
    ctx.translate(-focus, -ground + 7);
  }
  const theme = current.theme;
  if (theme === "lotus") {
    drawLotusPier(camera, width);
  } else if (theme === "lake") {
    drawLakeReference(camera, width);
  } else if (theme === "bamboo") {
    drawBambooReference(camera, width);
  } else if (theme === "gusu") {
    drawGusuReference(camera, width);
  } else if (theme === "academy") {
    drawAcademyReference(camera, width);
    drawAcademyRabbits(camera);
    const hall = academyDoor.x - camera;
    if (hall < width + 120) {
      backgroundHall(hall, ground, 1.5, hallPalettes.academy, 5, memories.has("academyInvite"));
      rect(ctx, "#162538", hall - 13, ground - 37, 26, 37);
      rect(ctx, "#8fabc2", hall - 17, ground - 39, 34, 2);
      if (memories.has("academyInvite")) {
        rect(ctx, "#bdcdd780", hall - 7, ground - 34, 14, 32);
        stoneLantern(hall - 45, ground);
        stoneLantern(hall + 45, ground);
      }
    }
  } else if (theme === "cloud") {
    drawWindBridge(camera, width);
  } else if (theme === "nightless") {
    drawNightlessCity(camera, width);
  } else if (theme === "chamber") {
    drawWenCourtyard(camera, width);
  }

  if (!title && duelSites[theme]) drawBackgroundDuel(duelSites[theme], camera, width);

  if (theme === "lotus") {
    if (!title) drawBoat(boatX - camera);
    drawDock(camera, width);
  }
  else if (theme === "lake") drawLakeBank(camera, width);
  else if (theme === "academy") drawAcademyFloor(camera, width);
  else if (theme === "chamber") drawCourtyardFloor(camera, width);
  else current.ground.forEach(([x, w]) => terrain(x - camera, w, theme === "cloud"));
  if (theme === "gusu" || theme === "cloud") drawExplorationLedge(camera, width, theme === "gusu");
  if (!title) {
    platforms.forEach(([x, w, y]) => {
      if (x + w >= camera && x <= camera + width) drawPlatform(x - camera, w, y, theme);
    });
    for (const { deck: [x, w, y] } of movingPlatforms) {
      if (x + w < camera || x > camera + width) continue;
      const cx = x + w / 2 - camera;
      rect(ctx, "#c6e5ff", cx - 5, y + 3, 10, 1);
      rect(ctx, "#9bc7ee", cx + (Math.cos(cloudWind()) >= 0 ? 4 : -5), y + 2, 1, 3);
    }
    drawLevelObstacles(camera, width);
    if (theme === "gusu") drawMistRoute(camera);
    if (!arriving) drawChapterPortals(camera);
  }
  if (title) {
    const x = Math.floor(width * .75);
    for (const offset of [-38, 32, 55]) crystal(x + offset, crystalY(x + offset, 159 + (offset % 3) * 8));
    lantern(x + 48, ground);
    ellipse(ctx, "#100e2268", x, ground + 1, 23, 4);
    if (!playerSprites.draw(ctx, x, ground, "starter_purple", "idle", 0, 1, 0, 1.65) && !playerSprites.loading) {
      actor(ctx, x, ground, { scale: 1.65 });
    }
  } else {
    stageVillagers.forEach(npc => {
      if (npc.style !== "sage-cleanse" && visibleVillager(npc) && npc.x > camera - 25 && npc.x < camera + width + 25) drawVillager(npc, camera);
    });
    if (lakeEscort && lakeEscort.x > camera - 25 && lakeEscort.x < camera + width + 25) drawVillager(lakeEscort, camera);
    if (boss?.phase === "waiting") drawMeditationStone(236 - camera);
    if (trainingPost) drawTrainingPost(trainingPost, camera);
    current.qi.forEach(([x, y], i) => {
      if (!collected.has(levelIndex + "/" + i) && x - camera >= -12 && x - camera <= width + 12) {
        crystal(x - camera, crystalY(x, y));
      }
    });
    drawBoss(camera);
    for (const enemy of enemies) {
      if ((enemy.alive || enemy.fall > 0) && enemy.x - camera > -65 && enemy.x - camera < width + 65) {
        drawEnemy(enemy, camera);
      }
    }
    drawCompanion(camera);
    if (sageGreeting?.embrace > .26 && sageEscort) {
      actor(ctx, player.x - camera, player.y, {
        face: sageGreeting.side, showStaff: false, embrace: sageGreeting.embrace
      });
      drawSageEscort(camera);
    } else {
      drawSageEscort(camera);
      drawPlayer(camera, width);
    }
  }
  for (let i = 0; i < 24; i++) {
    const x = (hash(i+291) * (width+32) + time*(.13 + hash(i)*.1)) % (width+32) - 16;
    const y = 108 + hash(i+415) * 105 + Math.sin(time*.03 + i) * 4;
    rect(ctx, i % 5 === 0 ? "#ffdfa6" : "#dfb1e97d", x, y, i % 5 === 0 ? 2 : 1, 1);
  }
  if (cinemaView) {
    ctx.restore();
    drawCinemaBars(width, Math.min(15, sageGreeting.frame, sageSceneFrames - sageGreeting.frame));
    const speaker = sageGreeting.frame < 53 ? player : sageEscort;
    const screenX = width / 2 + (speaker.x - camera - cinemaView.focus) * cinemaView.zoom;
    const speechY = ground - 7 + (speaker.y - ground - 55) * cinemaView.zoom;
    positionDialogue(screenX, width, speechY);
  }
  if (lakeEscort?.phase === "talk") {
    const bar = Math.min(13, lakeEscort.age, lakeEscort.page === lakeDialogue.length - 1 ? lakeEscort.remaining : 13);
    drawCinemaBars(width, bar);
  }
  if (returnTalk && !ui.dialogue.hidden) {
    const speaker = returnTalk.hero || !sageEscort ? player : sageEscort;
    positionDialogue(speaker.x - camera, width, speaker.y - 65);
  }
  if (bossRemark && !ui.dialogue.hidden) positionDialogue(player.x - camera, width, player.y - 67);
  updateDialogueView(camera, width);
  positionSceneCue(camera, width);
}

function drawCinemaBars(width, bar) {
  rect(ctx, "#080b14", 0, 0, width, bar);
  rect(ctx, "#080b14", 0, height - bar, width, bar);
}
function announceChapter(name) {
  ui.zone.textContent = name;
  ui["chapter-name"].textContent = name;
  chapterAge = 0;
  drawChapter();
}

function showTutorial(kind, frames) {
  tutorialTime = frames;
  ui["play-tutorial"].dataset.kind = kind;
  ui["tutorial-controls"].hidden = kind !== "controls";
  ui["tutorial-thorns"].hidden = kind !== "thorns";
  ui["play-tutorial"].hidden = false;
  ui["tutorial-toggle"].setAttribute("aria-expanded", String(kind === "controls"));
}

function hideTutorial() {
  ui["play-tutorial"].hidden = true;
  ui["tutorial-toggle"].setAttribute("aria-expanded", "false");
  tutorialTime = 0;
}

let chapterCardOpacity;
function drawChapter() {
  const card = ui["chapter-card"];
  setRenderHidden(card, chapterAge >= chapterHold + chapterFade * 2 || mode === "title" || mode === "end" || mode === "lost" || !!sideRoom?.release);
  if (card.hidden) return;
  const opacity = Math.min(1, chapterAge / chapterFade, (chapterHold + chapterFade * 2 - chapterAge) / chapterFade);
  if (opacity !== chapterCardOpacity) {
    chapterCardOpacity = opacity;
    card.style.setProperty("opacity", opacity);
  }
}

function canTalk(npc) {
  if (portalTravel || !visibleVillager(npc)) return false;
  if (npc.style === "academy-door") {
    return mode === "play" && player.grounded && player.y === ground && Math.abs(player.x - npc.x) <= 22;
  }
  if (npc.style === "return-talk") return mode === "play" && player.grounded && !!sageEscort
    && Math.abs(player.x - npc.x) <= talkRadius && Math.abs(player.x - sageEscort.x) < 113;
  if (npc.style === "twin-hold" || npc.style === "twin-finish") return mode === "play" && player.grounded
    && player.y === ground && Math.abs(player.x - npc.x) <= 27;
  if (npc.style === "lan-seal" || npc.style === "court-seal") return mode === "play" && player.grounded
    && Math.abs(player.x - npc.x) <= 34 && Math.abs(player.y - npc.y) < 8;
  return mode === "play" && Math.abs(player.x - npc.x) <= talkRadius
    && player.y >= ground - (npc.style === "rabbit" ? 4 : 70)
    && (!["rabbit", "sage-invite", "sage-cleanse"].includes(npc.style) || player.grounded);
}
function visibleVillager(npc) {
  if (npc.style === "academy-door") return memories.has("academyInvite");
  if (npc.seal && memories.has(npc.seal.key)) return false;
  if (npc.style === "secret") {
    const completed = memories.has(npc.memory);
    const revealed = npc.memory === "duet" ? completed || equipped.has("escape") : !completed && equipped.has("escape");
    return revealed && Math.abs(player.x - npc.x) < 68;
  }
  return true;
}
function playFlute() {
  flute.volume = .62;
  flute.currentTime = 0;
  flute.play().catch(() => {});
}
function syncSceneMusic() {
  const track = mode === "title" || ["spring", "duet"].includes(sideRoom?.theme) || flute.paused === false
    ? null : sideRoom?.theme === "roof" ? roofTrack : introTrack;
  for (const { player } of sceneTracks) {
    if (player !== track || !player.getAttribute("src")) player.pause();
    else if (player.paused) player.play().catch(() => {});
  }
}
for (const track of sceneTracks) {
  const input = document.getElementById(track.input);
  const status = document.getElementById("music-status");
  track.player.volume = track.volume;
  input.addEventListener("change", () => {
    const file = input.files[0];
    if (!file) return;
    track.player.pause();
    if (track.url) URL.revokeObjectURL(track.url);
    track.url = URL.createObjectURL(file);
    track.player.src = track.url;
    status.textContent = track.name + " bu oturum için seçildi.";
    syncSceneMusic();
  });
  track.player.addEventListener("error", () => {
    status.textContent = track.name + " açılamadı. Bir MP3 veya Ogg dosyası seç.";
  });
}
flute.addEventListener("play", syncSceneMusic);
flute.addEventListener("pause", syncSceneMusic);
function showSpeech(npc, page) {
  conversation = { npc, page };
  const line = npc.lines[page];
  ui.notice.hidden = true;
  ui["dialogue-speaker"].textContent = line.hero ? "Nur" : npc.name;
  const spoken = line.quest && memories.has("yiling")
    ? line.afterQuest ?? diyaloglar.akademiAvlusu.wenQingMuhurSonrasi
    : line.text;
  ui["dialogue-line"].textContent = spoken;
  ui.dialogue.hidden = false;
}
function showCinematicSpeech(name, line) {
  conversation = null;
  ui.notice.hidden = true;
  ui["dialogue-speaker"].textContent = name;
  ui["dialogue-line"].textContent = line;
  ui.dialogue.hidden = false;
}
function speakTo(npc) {
  if (!npc || !canTalk(npc) || returnTalk?.choosing) return;
  if (current.theme === "lotus" && npc.style === "wuxian"
    && memories.has("suibianFound") && !memories.has("suibianReturned")) {
    recordMemory("suibianReturned");
    burst(npc.x, ground - 29, "#f4b184");
    showSpeech({ ...npc, lines: [
      { text: memories.has("rescued") ? diyaloglar.lotusPier.suibianDonusteIade : diyaloglar.lotusPier.suibianIade },
      ...npc.lines
    ] }, 0);
    return;
  }
  if (speakJourney(npc)) return;
  if (npc.style === "academy-door") {
    const entrance = roomPortals[current.theme].find(portal => portal.classic && portal.style === npc.style);
    if (entrance) enterClassicRoom(entrance);
    return;
  }
  if (npc.style === "court-seal") {
    if (!outerGateOpen() && !memories.has(npc.memory)) {
      recordMemory(npc.memory);
      burst(npc.x, npc.y - 23, "#ffd391");
    }
    showNotice(outerGateOpen() ? "İki mühür etkin. Taş Avlu kapısı açık."
      : npc.name + " etkin. Kapı için diğer mührü uyandır.", 240);
    ui.stage.focus({ preventScroll: true });
    return;
  }
  if (npc.style === "sage-cleanse") {
    if (boss?.phase !== "kneeling") return;
    if (collected.size < cleansingQi) {
      showCleansingHint();
      return;
    }
    boss.phase = "burst";
    boss.timer = 108;
    stageVillagers = stageVillagers.filter(person => person !== npc);
    mountVillagers(stageVillagers);
    talkButton.hidden = stageVillagers.length === 0;
    ui.notice.hidden = true;
    ui.stage.focus({ preventScroll: true });
    return;
  }
  if (npc.style === "sage-invite") {
    if (boss?.phase !== "meditating") return;
    boss.phase = "greeting";
    const side = Math.sign(npc.x - player.x) || 1;
    sageGreeting = { frame: 0, fromX: npc.x, side, embrace: 0 };
    sageEscort = { x: npc.x, y: ground - 24, face: -side, moving: false };
    player.face = side;
    player.moving = false;
    clearInput();
    stageVillagers = stageVillagers.filter(person => person !== npc);
    mountVillagers(stageVillagers);
    talkButton.hidden = stageVillagers.length === 0;
    showCinematicSpeech("Nur", diyaloglar.tasAvlu.nurBatuyaDavet);
    ui.stage.focus({ preventScroll: true });
    return;
  }
  if (npc.style === "secret") {
    showNotice("Taştaki üç tel işareti Soğuk Pınar Mağarası’ndaki Lan Yi’yi hatırlatıyor.", 280,
      { x: npc.x, y: ground, lift: 44 });
    return;
  }
  if (npc.style === "lan-seal") {
    mistTimer = 450;
    showNotice(mistLetterAvailable() ? "Lan mührü uyandı. Sis taşlarından geçip Lan Qiren’in mektubunu al." : "Lan mührü uyandı.", 255, { x: npc.x, y: npc.y, lift: 38 });
    ui.stage.focus({ preventScroll: true });
    return;
  }
  if (npc.style === "checkpoint") {
    checkpoint = npc.x;
    captureSave();
    conversation = null;
    ui.dialogue.hidden = true;
    greetingTime = 33;
    burst(npc.x, ground - 19, "#c8dcea");
    showNotice("İlerlemen kaydedildi", 180, { x: npc.x, y: ground, lift: 38 });
    ui.stage.focus({ preventScroll: true });
    return;
  }
  const page = conversation?.npc === npc ? conversation.page + 1 : 0;
  if (page >= npc.lines.length) {
    conversation = null;
    ui.dialogue.hidden = true;
  } else {
    showSpeech(npc, page);
    if (current.theme === "academy" && npc.style === "qiren" && !memories.has("academyInvite")) {
      recordMemory("academyInvite");
      ui["dialogue-line"].textContent += " " + (memories.has("rescued")
        ? diyaloglar.donusKarsilamalari.akademi.qirenDavet : diyaloglar.akademiAvlusu.lanQirenDavet);
    }
    if (npc.lines[page].quest && !yilingOpen) {
      yilingOpen = true;
      captureSave();
    }
    const nextStory = npc.lines[page].story;
    if (nextStory && story < nextStory) {
      rememberStory(nextStory);
      if (story === 2) {
        impacts.push({ kind: "gift", x: (npc.x + player.x) / 2, y: ground - 47, life: 84 });
      }
    }
    if (npc.style === "wuxian" && page === (npc.report ? reportDialogue.length : 0)) playFlute();
    if (npc.style === "rabbit") {
      const face = player.x < npc.x ? 1 : -1;
      petting = { npc, face, x: npc.x + (face === 1 ? -27 : 39), left: petFrames };
    }
    if (npc.style === "leader") {
      greetingTime = 33;
      player.face = Math.sign(npc.x - player.x) || player.face;
    }
  }
  ui.stage.focus({ preventScroll: true });
}
function talkToNearby() {
  if (conversation && canTalk(conversation.npc)) {
    speakTo(conversation.npc);
    return;
  }
  const closest = nearbyVillagers().filter(canTalk)
    .sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0];
  speakTo(closest);
}
function nearbyVillagers() {
  return stageVillagers;
}
function mountVillagers(npcs = []) {
  villagerButtons = npcs.map(npc => {
    const button = document.createElement("button");
    const shortcut = document.createElement("kbd");
    shortcut.textContent = "Q";
    button.type = "button";
    button.dataset.villager = npc.style;
    button.style.top = npc.style === "court-seal" ? (npc.y - 50) / height * 100 + "%"
      : npc.style === "sage-cleanse" ? "37%" : npc.style === "lan-seal" ? "51%"
        : ["rabbit", "checkpoint"].includes(npc.style) ? "73%" : npc.style === "sage-invite" ? "48%" : "55%";
    button.hidden = true;
    button.append(npc.name, " ", shortcut);
    button.addEventListener("click", () => speakTo(npc));
    return button;
  });
  ui.villagers.replaceChildren(...villagerButtons);
}
function setRenderHidden(node, hidden) {
  if (node.hidden !== hidden) node.hidden = hidden;
}

const villagerScreenX = new WeakMap();
function updateDialogueView(camera, width) {
  villagerButtons.forEach((button, i) => {
    const npc = mode === "play" ? stageVillagers[i] : undefined;
    const x = npc ? npc.x - camera : -100;
    setRenderHidden(button, !npc || x < 10 || x > width - 10 || !visibleVillager(npc) || (npc.style === "rabbit" && petting !== null));
    if (button.hidden) return;
    const disabled = !canTalk(npc);
    if (button.disabled !== disabled) button.disabled = disabled;
    const left = Math.max(8, Math.min(92, x / width * 100));
    if (villagerScreenX.get(button) !== left) {
      villagerScreenX.set(button, left);
      button.style.left = left + "%";
    }
  });
  if (!conversation) return;
  const { npc, page } = conversation;
  const hero = npc.lines[page].hero;
  const speechY = hero ? Math.max(69, player.y - 75) : ground - (npc.style === "rabbit" ? 47 : 88);
  positionDialogue((hero ? player.x : npc.x) - camera, width, speechY);
}
function positionDialogue(screenX, width, speechY) {
  const anchor = screenX / width * stageWidth;
  const padding = Math.min(133, stageWidth * .49);
  const x = Math.max(padding, Math.min(stageWidth - padding, anchor));
  ui.dialogue.style.setProperty("--dialogue-x", x + "px");
  ui.dialogue.style.setProperty("--dialogue-tail", (anchor - x) + "px");
  ui.dialogue.style.setProperty("--dialogue-y", (Math.max(59, speechY) / height * 100) + "%");
}
function showNotice(message, frames = 180, anchor = null, speaker = "") {
  cueAnchor = anchor;
  ui.notice.dataset.local = String(!!anchor);
  ui.notice.dataset.speaker = speaker;
  ui.notice.textContent = message;
  ui.notice.hidden = false;
  noticeTime = frames;
}
function positionSceneCue(camera, width) {
  if (ui.notice.hidden || !cueAnchor) return;
  const actor = typeof cueAnchor === "function" ? cueAnchor() : cueAnchor;
  const screenX = (actor.x - camera) / width * stageWidth;
  const inset = Math.min(157, stageWidth * .44);
  const x = Math.max(inset, Math.min(stageWidth - inset, screenX));
  ui.notice.style.setProperty("--cue-x", x + "px");
  ui.notice.style.setProperty("--cue-tail", (screenX - x) + "px");
  ui.notice.style.setProperty("--cue-y", Math.max(72, (actor.y ?? ground) - (actor.lift ?? 69)) / height * 100 + "%");
}
function positionRoomPanel(panel, worldX, camera, width, y) {
  const screenX = (worldX - camera) / width * stageWidth;
  const inset = Math.min((panel.offsetWidth || 0) / 2 + 8, stageWidth / 2);
  const x = Math.max(inset, Math.min(stageWidth - inset, screenX));
  panel.style.setProperty("--panel-x", x + "px");
  panel.style.setProperty("--panel-y", "max(" + y / height * 100 + "%, " + ((panel.offsetHeight || 0) + 8) + "px)");
}
function refreshQi() {
  const goal = current.theme === "chamber" || memories.has("bossDefeated") ? cleansingQi : requiredQi;
  ui["qi-count"].textContent = collected.size + " / " + goal + " Qi";
}
function showCleansingHint() {
  const remaining = cleansingQi - collected.size;
  showNotice(remaining > 0
    ? "Batu diz çöktü. Laneti arındırmak için " + remaining + " Qi daha gerekiyor. Sol çıkıştan önceki bölümlere dönebilirsin."
    : "Batu diz çöktü. Yanına yaklaş ve laneti arındır [Q].", 540, { x: boss.x, y: ground, lift: 96 });
}
function refreshAmmo() {
  ui["ammo-count"].textContent = ammo;
  ui["ammo-count"].setAttribute("aria-label", "Cephane " + ammo);
  ui["ammo-hud"].classList.toggle("is-empty", ammo === 0);
}
function healthCapacity() {
  return sageHealthCapacity() + Number(memories.has("meditationHealth"));
}
function sageHealthCapacity() {
  return baseHealth + Number(guardianRitual);
}
function refreshSageHealth() {
  const meter = ui["sage-health"];
  meter.hidden = !memories.has("rescued");
  meter.textContent = "Batu " + sageHealth + " / " + sageHealthCapacity();
}
function refreshHealth() {
  refreshSageHealth();
  const capacity = healthCapacity();
  ui["health-bar"].setAttribute("aria-valuemax", capacity);
  ui["health-bar"].setAttribute("aria-valuenow", health);
  healthSegments.forEach((segment, i) => {
    segment.hidden = i >= capacity;
    segment.classList.toggle("spent", i >= health);
  });
}
function refreshBossHealth() {
  const guardian = sideRoom?.guardian;
  const target = guardian?.engaged && guardian.alive ? guardian : boss?.phase === "active" ? boss : null;
  ui["boss-hud"].hidden = mode !== "play" || !target;
  ui["boss-health"].max = target === guardian ? guardianMaxHealth : bossMaxHealth;
  ui["boss-health"].value = target?.hp || 0;
  ui["boss-hud"].querySelector("label").textContent = target && target === guardian
    ? guardianName : boss?.phaseTwo ? "Kızıl Gölge · II" : "Kızıl Gölge";
}
function clearInput() {
  keys.clear();
  pointers.clear();
  jumpBuffer = 0;
  castRequested = false;
  meleeRequested = false;
  dropRequested = false;
  touchButtons.forEach(button => button.classList.remove("is-held"));
}
function spawn(x) {
  nurAttack.at = -Infinity;
  player = { x, y: ground, vy: 0, face: 1, grounded: true, moving: false, grace: 6, platform: null, dropPlatform: null, pet: 0 };
}
function storedValue(key) {
  try { return JSON.parse(window.localStorage?.getItem(key) ?? "null"); } catch { return null; }
}
function writeValue(key, value) {
  try { window.localStorage?.setItem(key, JSON.stringify(value)); } catch { /* In-memory saves still work. */ }
}
function validSavedItems(items, field) {
  return Array.isArray(items) && items.every(key => {
    if (typeof key !== "string") return false;
    const match = /^(r\/)?(\d+)\/(\d+)$/.exec(key);
    if (!match) return false;
    const level = levels[Number(match[2])];
    if (!level) return false;
    const item = Number(match[3]);
    return match[1] ? field === "enemies" && !!returnPatrols[level.theme]?.[item] : !!level[field][item];

  });
}
function validSave(value) {
  return Number.isInteger(value?.index) && !!levels[value.index]
    && Number.isInteger(value.ammo) && value.ammo >= 0
    && Number.isInteger(value.story) && value.story >= 0 && value.story <= 3
    && (value.x === undefined || Number.isFinite(value.x) && value.x >= 11 && value.x <= levels[value.index].length - 18)
    && validSavedItems(value.qi, "qi")
    && (value.memories === undefined || Array.isArray(value.memories) && value.memories.every(id => Object.hasOwn(memoryNames, id)))
    && (value.equipped === undefined || Array.isArray(value.equipped) && value.equipped.every(id =>
      Object.hasOwn(rewards, id) && value.memories?.includes(id)))
    && (value.room === undefined || (roomPortals[levels[value.index].theme] ?? []).some(portal =>
      portal.theme === value.room?.theme && Number.isFinite(value.room.x)
      && Math.abs(value.room.x - portal.x) <= (portal.classic ? talkRadius : 25)
      && typeof value.room.finished === "boolean"))
    && (value.guardianDefeated === undefined || typeof value.guardianDefeated === "boolean")
    && (value.guardianRitual === undefined || typeof value.guardianRitual === "boolean")
    && (value.yilingOpen === undefined || typeof value.yilingOpen === "boolean")
    && (value.learnedNotes === undefined || value.learnedNotes === null || validGuqinPattern(value.learnedNotes))
    && (value.defeated === undefined || validSavedItems(value.defeated, "enemies"));
}
function persistEntry() {
  savedRun = entrySave;
  writeValue(saveKey, savedRun);
  ui.continue.hidden = !savedRun;
}
function captureSave() {
  entrySave = { index: levelIndex, x: checkpoint, ammo: ammo + Number(!!pendingShot), story, qi: [...collected], defeated: [...defeated],
    memories: [...memories], equipped: [...equipped], guardianDefeated, guardianRitual, yilingOpen, learnedNotes };
  if (sideRoom) entrySave.room = { theme: sideRoom.theme, x: sideRoom.returnPlayer.x, finished: !!sideRoom.finished };
  persistEntry();
}
function rememberStory(next) {
  story = next;
  entrySave = { ...entrySave, story };
  persistEntry();
}
const smallPortalHeight = 58;
const largePortalHeight = 88;
const roomEntryPortal = { x: 34, y: ground };
const escapeSummitPortal = { x: 626, y: escapeSteps.at(-1)[2], height: 48 };
const chapterEndLayouts = {
  lake: { inset: 23, height: 42 },
  bamboo: { inset: 32, height: 56 },
  academy: { inset: 42, height: 74 }
};
const chapterPortals = levels.map((level, index) => {
  const { inset = 52, height } = chapterEndLayouts[level.theme] ?? {};
  const previous = index > 0 ? { x: 47, y: ground, height: 72, level: index - 1, theme: levels[index - 1].theme } : null;
  const next = index < levels.length - 1 ? {
    x: level.theme === "nightless" ? outerGateX : level.length - inset,
    y: ground, height, level: index + 1, theme: levels[index + 1].theme
  } : null;
  return [previous, next].filter(Boolean);
});
const roomPortals = {
  lotus: [{ ...secretSpots.lotus, x: 704, y: ground, theme: "terrace", hint: "Son feneri bırakmak için iskelenin ortasına ilerle." }],
  gusu: [hiddenRooms.gusu, meditationEntrance],
  academy: [hiddenRooms.academy, { ...duetEntrance, x: secretSpots.academy.x, y: ground },
    { ...academyDoor, y: ground, classic: true, key: "Q", theme: "classroom", name: "Gusu · Büyük Akademi", length: 780,
      hint: "Öğrenciler yerlerini aldı. Salonun ortasında Lan Qiren’in dersine katıl." }],
  cloud: [hiddenRooms.cloud, windEntrance, { ...cloudPavilion, y: ground, classic: true, theme: "restaurant",
    name: "Bulut Köprüsü · Seyir Köşkü Restoranı", hint: "Bir masaya yaklaş ve otur. Lotus kökü çorbası canını yeniler." }],
  nightless: [hiddenRooms.nightless]
};
const portalAtlases = new Map();

function roomPortalVisible(portal) {
  switch (portal.theme) {
    case "terrace": return memories.has("rescued");
    case "yiling": return yilingOpen;
    case "duet": return memories.has("guqin") && visibleVillager(secretSpots.academy);
    case "classroom": return memories.has("academyInvite");
    case "meditation": return portal === journeyEntrance();
    case "wind": return portal === journeyEntrance();
    default: return true;
  }
}

function chapterPortalLock(portal) {
  if (portal.level < levelIndex) {
    return boss && !["waiting", "kneeling", "meditating", "freed"].includes(boss.phase) ? "Önce karşılaşmayı tamamla." : "";
  }
  if (lakeEscort?.phase === "follow") return "Önce Wei Wuxian’la konuş.";
  if (current.theme !== "nightless") return "";
  if (!outerGateOpen()) return "Taş Avlu kapalı · " + outerSeals.filter(seal => memories.has(seal.memory)).length + " / 2 mühür etkin.";
  if (collected.size < requiredQi) return "Taş Avlu kapısı için " + (requiredQi - collected.size) + " qi daha gerekiyor.";
  return "";
}

function hasWoodenRoomExit() {
  return sideRoom?.theme === "classroom" || sideRoom?.theme === "restaurant";
}

function drawWoodenRoomExit(camera) {
  const x = Math.round(roomEntryPortal.x - camera);
  const y = roomEntryPortal.y;
  if (x < -25 || x > canvas.width + 25) return;
  const classroom = sideRoom.theme === "classroom";
  const frame = classroom ? "#303043" : "#382838";
  const trim = classroom ? "#9c8291" : "#ad7960";
  const oak = classroom ? "#66515c" : "#825744";
  const shaded = classroom ? "#453747" : "#583a35";
  const metal = classroom ? "#d3bbc6" : "#e0b77f";
  rect(ctx, frame, x - 22, y - 54, 44, 54);
  rect(ctx, trim, x - 23, y - 55, 46, 3);
  rect(ctx, trim, x - 19, y - 51, 2, 49);
  rect(ctx, shaded, x - 16, y - 50, 32, 50);
  for (let i = 0; i < 5; i++) {
    const left = x - 15 + i * 6;
    rect(ctx, oak, left, y - 49, 5, 46);
    rect(ctx, trim, left, y - 47, 1, 41);
  }
  for (const dy of [-38, -16]) {
    rect(ctx, frame, x - 16, y + dy, 32, 4);
    rect(ctx, trim, x - 15, y + dy, 30, 1);
    rect(ctx, metal, x - 13, y + dy + 2, 2, 1);
  }
  rect(ctx, frame, x + 8, y - 29, 6, 7);
  rect(ctx, metal, x + 9, y - 28, 4, 4);
  rect(ctx, frame, x + 10, y - 27, 2, 2);
  rect(ctx, trim, x - 22, y - 2, 44, 2);
}

function nearPortal(portal) {
  if (portal === hiddenRooms.cloud) return Math.abs(player.x - portal.x) <= 18 && Math.abs(player.y - portal.y) <= 3;
  if (portal.theme === "restaurant") return Math.abs(player.x - portal.x) <= 22 && player.y === portal.y;
  return Math.abs(player.x - portal.x) <= (portal.level === undefined ? 25 : 32)
    && Math.abs(player.y - portal.y) <= 5;
}

function activeEntrance() {
  if (mode !== "play" || portalTravel || !player.grounded || sageGreeting
    || sideRoom?.release || sideRoom?.vision || sideRoom?.sisterHug || returnTalk?.choosing) return null;
  if (sideRoom) {
    if (sideRoom.finished && sideRoom.theme === "escape" && nearPortal(escapeSummitPortal)) return escapeSummitPortal;
    return nearPortal(roomEntryPortal) ? roomEntryPortal : null;
  }
  const side = roomPortals[current.theme]?.find(portal => portal.key !== "Q"
    && nearPortal(portal) && roomPortalVisible(portal));
  return side ?? chapterPortals[levelIndex].find(nearPortal) ?? null;
}

function portalHeight(portal) {
  return Math.min(portal.height ?? (portal.level === undefined ? smallPortalHeight : largePortalHeight), portal.y - 2);
}

function portalDecorationX(x, camera, y, radius, rise) {
  const worldX = x + camera;
  let left = worldX;
  let right = worldX;
  const include = portal => {
    const h = portalHeight(portal);
    if (y < portal.y - h || y - rise > portal.y) return;
    const margin = Math.ceil(h * 96 / 180) + radius + 4;
    if (portal.x + margin <= left || portal.x - margin >= right) return;
    left = Math.min(left, portal.x - margin);
    right = Math.max(right, portal.x + margin);
  };
  if (sideRoom) {
    include(roomEntryPortal);
    if (sideRoom.theme === "escape" && sideRoom.finished) include(escapeSummitPortal);
  } else if (mode === "play") {
    let formerLeft, formerRight;
    do {
      formerLeft = left;
      formerRight = right;
      for (const portal of chapterPortals[levelIndex]) include(portal);
      for (const portal of roomPortals[current.theme] ?? []) {
        if (portal.classic ? portalTravel?.arrival?.portal === portal : roomPortalVisible(portal)) include(portal);
      }
    } while (left !== formerLeft || right !== formerRight);
  }
  return (worldX - left < right - worldX ? left : right) - camera;
}

function drawPortal(portal, theme, camera, locked = false) {
  const y = portal.y;
  const h = portalHeight(portal);
  const w = Math.round(h * 96 / 90);
  const x = Math.round(portal.x - camera - w / 2);
  if (x + w < 0 || x >= canvas.width) return;
  let atlas = portalAtlases.get(theme);
  if (!atlas) {
    atlas = new Image();
    atlas.src = "assets/portals/" + theme + ".webp";
    portalAtlases.set(theme, atlas);
  }
  if (!atlas.complete || !atlas.naturalWidth) return;
  const index = reduceMotion ? 0 : Math.floor(((portalTravel?.frame ?? 0) + time) / 5) % 32;
  if (locked) {
    ctx.save();
    ctx.globalAlpha = .48;
  }
  ctx.drawImage(atlas, (index % 8) * 96, Math.floor(index / 8) * 90, 96, 90, x, y - h, w, h);
  if (locked) {
    ctx.restore();
    const center = x + Math.floor(w / 2);
    ctx.strokeStyle = "#e2a376";
    ctx.strokeRect(center - 3, y - 32, 6, 6);
    rect(ctx, "#2f193d", center - 6, y - 28, 12, 9);
    rect(ctx, "#ebb17e", center - 1, y - 25, 2, 4);
  }
}

function drawChapterPortals(camera) {
  for (const portal of chapterPortals[levelIndex]) {
    const x = portal.x - camera;
    if (x >= -50 && x <= canvas.width + 50) drawPortal(portal, portal.theme, camera, !!chapterPortalLock(portal));
  }
  for (const portal of roomPortals[current.theme] ?? []) {
    if (portal.classic) {
      if (portalTravel?.arrival?.portal === portal) {
        ctx.save();
        ctx.globalAlpha *= Math.min(1, (1 - portalTravel.amount) * 5);
        drawPortal(portal, portal.theme, camera);
        ctx.restore();
      }
    } else if (roomPortalVisible(portal)) drawPortal(portal, portal.theme, camera);
  }
}

function enterClassicRoom(entrance) {
  if (portalTravel || sideRoom || !roomPortalVisible(entrance)) return false;
  startClassicRoomTravel(entrance, () => changeRoom(entrance));
  return true;
}

function startClassicRoomTravel(entrance, arrive) {
  clearInput();
  clearPendingShot();
  clearHeldJourneySeal();
  resetReturnTalk();
  duelWatch = 0;
  conversation = null;
  ui.dialogue.hidden = true;
  portalTravel = { classic: entrance, arrive, frame: 0, switched: false };
  ui.stage.focus({ preventScroll: true });
}

function drawClassicRoomWipe() {
  const cover = ui["classic-room-wipe"];
  const travel = portalTravel?.classic ? portalTravel : null;
  setRenderHidden(cover, !travel);
  if (!travel) return;
  const lead = reduceMotion ? 0 : 10;
  const effect = travel.frame <= classicWipeHalf
    ? Math.max(0, (travel.frame - lead) / (classicWipeHalf - lead))
    : (classicWipeHalf * 2 - travel.frame) / classicWipeHalf;
  cover.style.transform = "scaleX(" + effect + ")";
}

function portalFollowers() {
  const party = [];
  if (sageEscort && memories.has("rescued")) party.push({ type: "batu", pose: { ...sageEscort } });
  if (companion && equipped.has("escape")) party.push({ type: "rabbit", pose: { ...companion } });
  return party;
}

function seatPortalFollowers(destination) {
  player.x = destination.x;
  player.y = destination.y;
  placeFollowers();
  if (!sageEscort && !companion) return;
  const length = sideRoom?.length ?? current.length;
  const span = sideRoom
    ? sideRoom.theme === "escape" && player.y !== ground ? escapeSteps.find(step => step[2] === player.y) : [12, length - 24]
    : player.y === ground ? current.ground.find(([x, w]) => player.x >= x && player.x <= x + w)
      : platforms.find(([x, w, y]) => player.y === y && player.x >= x && player.x <= x + w);
  const min = span ? span[0] + 7 : 13;
  const max = span ? span[0] + span[1] - 7 : length - 13;
  const offsets = [30, -25];
  let batuLandingX = null;
  for (const [index, follower] of [sageEscort, companion].entries()) {
    if (!follower) continue;
    const shift = offsets[index] * player.face;
    const safe = x => x >= min && x <= max && (batuLandingX === null || Math.abs(x - batuLandingX) >= 12)
      && (sideRoom || !touchesRock(x, player.y, index ? 5 : 8, 39));
    const x = [player.x + shift, player.x - shift, player.x + shift / 2, player.x - shift / 2, min, max].find(safe);
    if (x !== undefined) Object.assign(follower, { x, y: player.y, face: player.face });
    if (follower === sageEscort) {
      batuLandingX = follower.x;
      if (player.y !== ground && !sideRoom && span && x !== undefined) follower.platform = span;
    }
  }
}

function drawPortalFollower(follower, gate, full, camera, frame) {
  const { pose, type } = follower;
  const x = gate.x + (pose.x - gate.x) * full;
  const y = gate.y - (gate.level === undefined ? 16 : 23);
  const foot = Math.max(12, y);
  const size = .08 + full * .92;
  ctx.save();
  ctx.translate(Math.round(x - camera), Math.round(foot + (pose.y - foot) * full));
  ctx.scale(size, size);
  ctx.globalAlpha = Math.min(1, full * 2.5);
  if (type === "rabbit") {
    ctx.scale(pose.face, 1);
    drawRabbit(0, 0, false, 1, false, ctx, true);
  } else {
    const animation = { face: pose.face, ticks: frame, step: Math.floor(frame / 8) % 5 };
    overhaulSprites.draw(ctx, "batu_walk", 0, 0, animation);
    const grip = overhaulSprites.anchor("batu_walk", "grip", animation);
    if (grip) overhaulSprites.draw(ctx, "batu_blade", grip[0], grip[1], { face: pose.face, angle: pose.face * .72 });
  }
  ctx.restore();
}

function drawPortalTraveler(camera) {
  const travel = portalTravel;
  const progress = travel.amount;
  const full = travel.arrival ? progress : 1 - progress;
  if (full <= .025) return;
  const size = .08 + full * .92;
  const gate = travel.arrival ? travel.arrival.portal : travel.portal;
  for (const follower of travel.followers) drawPortalFollower(follower, gate, full, camera, travel.frame);
  const gear = playerSprites.gearFor(equipped);
  const clip = travel.arrival ? "walk" : "back";
  ctx.save();
  ctx.translate(Math.round(player.x - camera), Math.round(player.y));
  ctx.scale(size, size);
  ctx.globalAlpha = Math.min(1, full * 2.5);
  if (!gear || !playerSprites.draw(ctx, 0, 0, gear, clip, travel.frame / 60, player.face)) {
    actor(ctx, 0, 0, { face: player.face, showStaff: true, gait: Math.sin(travel.frame * .37) });
  }
  ctx.restore();
}

function startPortalTravel(portal, arrive) {
  clearInput();
  clearPendingShot();
  resetReturnTalk();
  clearHeldJourneySeal();
  duelWatch = 0;
  conversation = null;
  petting = null;
  ui.dialogue.hidden = true;
  ui.notice.hidden = true;
  portalTravel = { frame: 0, amount: 0, from: { x: player.x, y: player.y }, portal, arrive, arrival: false, followers: portalFollowers() };
  player.face = Math.sign(portal.x - player.x) || player.face;
  player.moving = false;
  ui.stage.focus({ preventScroll: true });
}

function stepPortalTravel(delta) {
  const travel = portalTravel;
  if (travel.classic) {
    travel.frame = Math.min(classicWipeHalf * 2, travel.frame + delta);
    if (!travel.switched && travel.frame >= classicWipeHalf) {
      travel.switched = true;
      travel.arrive();
      captureSave();
    }
    if (travel.frame >= classicWipeHalf * 2) portalTravel = null;
    return;
  }
  travel.frame = Math.min(portalLegTicks * 2, travel.frame + delta);
  if (!travel.arrival && travel.frame >= portalLegTicks) {
    travel.arrival = travel.arrive();
    player.face = Math.sign(travel.arrival.x - travel.arrival.portal.x) || player.face;
    seatPortalFollowers(travel.arrival);
    travel.followers = portalFollowers();
  }
  const arrival = travel.arrival;
  const gate = arrival ? arrival.portal : travel.portal;
  const progress = (travel.frame - (arrival ? portalLegTicks : 0)) / portalLegTicks;
  const eased = progress * progress * (3 - 2 * progress);
  const midY = Math.max(12, gate.y - (gate.level === undefined ? 16 : 23));
  const position = arrival || travel.from;
  const full = arrival ? eased : 1 - eased;
  travel.amount = eased;
  player.x = gate.x + (position.x - gate.x) * full;
  player.y = midY + (position.y - midY) * full;
  if (travel.frame >= portalLegTicks * 2) {
    portalTravel = null;
    player.moving = false;
  }
}

function useRoomEntrance() {
  const portal = activeEntrance();
  if (!portal) return false;
  if (hasWoodenRoomExit()) {
    startClassicRoomTravel(sideRoom.returnPortal, () => changeRoom());
    return true;
  }
  if (!sideRoom && portal.classic) return enterClassicRoom(portal);
  if (sideRoom) {
    const returning = sideRoom.returnPortal;
    startPortalTravel(portal, () => {
      changeRoom();
      const onPlatform = player.platform ?? current.ground.find(([left, width]) => player.y === ground
        && player.x >= left && player.x <= left + width);
      const clear = Math.ceil(portalHeight(returning) * 96 / 180) + 12;
      const intended = returning.x + (player.x < returning.x ? -clear : clear);
      const place = x => onPlatform ? Math.max(onPlatform[0] + 6, Math.min(onPlatform[0] + onPlatform[1] - 6, x)) : player.x;
      const x = [place(intended), place(2 * returning.x - intended), player.x]
        .find(candidate => !touchesRock(candidate, player.y, 8, 39)) ?? player.x;
      captureSave();
      return { portal: returning, x, y: player.y };
    });
  } else if (portal.level !== undefined) {
    const lock = chapterPortalLock(portal);
    if (lock) {
      showNotice(lock, 150);
      return false;
    }
    const old = levelIndex;
    const previous = portal.level < old;
    startPortalTravel(portal, () => {
      if (previous && current.theme === "chamber") for (const seal of outerSeals) memories.add(seal.memory);
      enter(portal.level, previous ? levels[portal.level].length - 37 : undefined);
      const receiving = chapterPortals[levelIndex].find(gate => gate.level === old);
      if (previous && (current.theme !== "lotus" || !memories.has("rescued"))) showNotice("Önceki bölüm · " + current.name, 130);
      const clear = Math.ceil(portalHeight(receiving) * 96 / 180) + 10;
      const direction = previous ? -1 : 1;
      const target = receiving.x + direction * clear;
      let x = target;
      while (x > 18 && x < current.length - 18 && touchesRock(x, receiving.y, 8, 39)) x += direction * 8;
      if (x <= 18 || x >= current.length - 18) x = receiving.x;
      return { portal: receiving, x, y: receiving.y };
    });
  } else {
    const returning = { ...player };
    startPortalTravel(portal, () => {
      changeRoom(portal);
      sideRoom.returnPlayer = returning;
      captureSave();
      return { portal: roomEntryPortal, x: 75, y: ground };
    });
  }
  return true;
}

function journeyEntrance() {
  if (!memories.has("rescued")) return null;
  if (current.theme === "gusu" && memories.has("twinSeal")) return meditationEntrance;
  if (current.theme === "cloud" && memories.has("bridgeSeal")) return windEntrance;
  return null;
}
function mistLetterAvailable() {
  return !memories.has("letter") || !memories.has("lan-gift");
}
function canReleaseLantern() {
  return sideRoom?.theme === "terrace" && !sideRoom.release && Math.abs(player.x - terraceCenter) <= 41;
}
function nearestSoupTable() {
  return soupTables.find(x => Math.abs(player.x - x) <= 46);
}
function indoorTask() {
  if (sideRoom?.theme === "wind" && nearWindTraveler()) return "Cansu’la konuş [Q]";
  if (sideRoom?.theme === "wind" && nearestWindChime() !== -1) return "Çanı çal [Q]";
  if (sideRoom?.theme === "meditation" && Math.abs(player.x - 340) <= 53) {
    return sideRoom.meditatingTogether ? "Ayağa kalk [Q]" : "Batu’yla meditasyon yap [Q]";
  }
  if (sideRoom?.theme === "restaurant") {
    if (sideRoom.sipping) return "";
    if (sideRoom.seat) return sideRoom.served ? "Ayağa kalk [Q]" : "Lotus kökü çorbası iç [Q]";
    return nearestSoupTable() === undefined ? "" : "Masaya otur [Q]";
  }
  if (sideRoom?.theme === "roof" && Math.abs(player.x - 330) <= 83) {
    return !sideRoom.roofSeat ? "İkrama katıl [Q]" : sideRoom.roofPage < roofDialogue().length ? "Sohbete devam et [Q]" : "";
  }
  if (sideRoom?.theme === "classroom") {
    if (sideRoom.vision || sideRoom.lesson === 3) return "";
    if (!sideRoom.lessonSeat) {
      if (Math.abs(player.x - classroomDesk) <= 53) return "Ortadaki masaya otur [Q]";
      const pupil = nearPupil();
      return pupil ? pupil.name + " ile konuş [Q]" : "";
    }
    if (sideRoom.lesson === 4) return "Dersi tekrar dinle [Q]";
    return sideRoom.lesson === undefined ? "Dersi dinle [Q]" : "Derse devam et [Q]";
  }
  return "";
}
function refreshRoomControls() {
  setRenderHidden(ui.equipment, mode !== "play" || !!sageGreeting || !!sideRoom?.release || !!sideRoom?.sisterHug);
  if (mode === "play" && !sideRoom && current.theme === "nightless") {
    const zone = player.x >= 1040 ? "Nightless City · Dış Avlu" : current.name;
    if (ui.zone.textContent !== zone) ui.zone.textContent = zone;
  }
  const portal = activeEntrance();
  const label = !portal ? "" : sideRoom ? "Kapıdan çık [E]" : portal.level !== undefined
    ? levels[portal.level].name + " [E]" : portal.name + " [E]";
  const button = ui["room-action"];
  setRenderHidden(button, !label);
  if (button.textContent !== label) button.textContent = label;
  const mobileLabel = portal ? sideRoom ? "Çık" : "Gir" : "Asa";
  if (meleeButton.textContent !== mobileLabel) meleeButton.textContent = mobileLabel;
  setRenderHidden(ui["room-music"], sideRoom?.theme !== "spring");
  const task = sideRoom?.theme === "spring" && Math.abs(player.x - 340) < 84
    ? memories.has("guqin") ? "Ezgiyi tekrar çal [Q]" : "Lan Yi’yi dinle [Q]"
    : sideRoom?.theme === "duet" && sideRoom.puzzle?.phase !== "duet" && Math.abs(player.x - 340) < 84
      ? "Lan Yi’nin ezgisini çal [Q]"
    : canReleaseLantern()
      ? "Feneri bırak [Q]"
    : sideRoom?.theme === "yiling" && nearSuibian()
      ? "Suibian’ı al [Q]"
    : sideRoom?.theme === "yiling" && !sideRoom.guardian.alive && Math.abs(player.x - 473) < 76 && !guardianRitual && !sideRoom.seal
      ? "Tılsımı mühürle [Q]" : indoorTask();
  setRenderHidden(ui["room-task"], !task);
  if (ui["room-task"].textContent !== task) ui["room-task"].textContent = task;
  const clock = ui["mist-clock"];
  setRenderHidden(clock, !!sideRoom || !mistTimer || current.theme !== "gusu" || mode !== "play" || !mistLetterAvailable());
  if (!clock.hidden) {
    const label = "Sis · " + (mistTimer / 60).toFixed(1).replace(".", ",") + " sn";
    if (clock.textContent !== label) clock.textContent = label;
  }
}
function toggleRoomMusic() {
  if (sideRoom?.theme !== "spring" || sideRoom.puzzle?.phase === "demo" || sideRoom.puzzle?.phase === "input") return;
  if (guqin.paused) guqin.play().catch(() => {});
  else guqin.pause();
}
function leaveSideRoom() {
  clearPendingShot();
  guqin.pause();
  clearRoomSpeech();
  sideRoom.hiddenButtons.forEach(([button, hidden]) => { button.hidden = hidden; });
  sideRoom = null;
  ui["guqin-puzzle"].hidden = true;
  ui["academy-lesson"].hidden = true;
  ui["lesson-options"].hidden = true;
  ui.villagers.hidden = false;
  placeFollowers();
  spells = [];
  particles = [];
  impacts = [];
  lightning = [];
  dashTrail = [];
  dashFrames = 0;
  castPoseFrames = 0;
  nurHurtAt = -Infinity;
  nurSkillAt = -Infinity;
  nurAttack.at = -Infinity;
  meleeCooldown = 0;
  hitPause = 0;
  refreshBossHealth();
}
function changeRoom(entrance) {
  if (sideRoom) {
    if (sideRoom.release) return false;
    player = sideRoom.returnPlayer;
    leaveSideRoom();
    ui.skills.hidden = false;
    announceChapter(current.name);
    ui.notice.hidden = true;
    clearInput();
    syncSceneMusic();
    ui.stage.focus({ preventScroll: true });
    return true;
  }
  clearPendingShot();
  const hiddenButtons = touchButtons.filter(button => ["jump", "cast", "drop", "talk"].includes(button.dataset.action))
    .map(button => [button, button.hidden]);
  hiddenButtons.forEach(([button]) => { button.hidden = true; });
  sideRoom = { ...entrance, returnPlayer: player, returnPortal: entrance, hiddenButtons, length: entrance.length ?? (entrance.theme === "escape" ? 700 : 660) };
  if (["duet", "terrace", "restaurant", "classroom", "roof", "meditation", "wind"].includes(sideRoom.theme)) talkButton.hidden = false;
  if (sideRoom.theme === "wind") sideRoom.rungChimes = new Set(memories.has("windTravelerFreed") ? windChimes.keys() : []);
  if (sideRoom.theme === "escape") {
    touchButtons.find(button => button.dataset.action === "jump").hidden = false;
    sideRoom.run = 0;
  }
  if (sideRoom.theme === "yiling") {
    const returnLines = memories.has("rescued") ? diyaloglar.donusKarsilamalari.mezarTepeleri : null;
    sideRoom.people = [
      { x: 130, style: "ning", face: -1, name: "Wen Ning",
        thanks: returnLines?.ning ?? diyaloglar.mezarTepeleri.wenNingTesekkur },
      { x: 156, style: "wen-elder", face: -1, name: "Wen Nine",
        thanks: returnLines?.nine ?? diyaloglar.mezarTepeleri.wenNineTesekkur },
      { x: 182, style: "wen-healer", face: -1, name: "Wen Şifacısı",
        thanks: returnLines?.sifaci ?? diyaloglar.mezarTepeleri.wenSifacisiTesekkur }
    ];
    sideRoom.shadows = [248, 365, 556].map(x => ({ x, timer: 0, phase: "idle" }));
    sideRoom.guardian = { x: 484, hp: guardianMaxHealth, alive: !memories.has("xuanwuDefeated"), engaged: false, face: -1,
      timer: 48, pattern: 0, attacks: [], flinch: 0, fall: 0, style: { height: 64, radius: 26 } };
    for (const button of touchButtons) {
      if (["jump", "cast", "talk"].includes(button.dataset.action)) button.hidden = false;
    }
  }
  clearInput();
  spells = [];
  particles = [];
  impacts = [];
  lightning = [];
  dashTrail = [];
  dashFrames = 0;
  castPoseFrames = 0;
  nurHurtAt = -Infinity;
  nurSkillAt = -Infinity;
  meleeCooldown = 0;
  spawn(52);
  placeFollowers();
  ui.villagers.hidden = true;
  ui.skills.hidden = sideRoom.theme !== "yiling";
  ui.dialogue.hidden = true;
  conversation = null;
  announceChapter(sideRoom.name);
  showNotice(sideRoom.hint, 420);
  if (sideRoom.theme === "spring") {
    guqin.volume = .58;
    guqin.currentTime = 0;
    guqin.play().catch(() => {});
  }
  syncSceneMusic();
  ui.stage.focus({ preventScroll: true });
  return true;
}
function stepSideRoom() {
  if (sideRoom.windRelease !== undefined && sideRoom.windRelease < 90
    && (sideRoom.windRelease > 0 || Math.abs(player.x - windTraveler.x) < 110)) sideRoom.windRelease++;
  if (sideRoom.sisterHug) {
    stepSisterHug();
    return;
  }
  if (sideRoom.vision) {
    if (++sideRoom.vision >= 162) sideRoom.vision = 0;
    return;
  }
  if (sideRoom.roofSip > 0) sideRoom.roofSip--;
  if (sideRoom.chimeRing && ++sideRoom.chimeRing.age >= 86) sideRoom.chimeRing = null;
  if (sideRoom.theme === "wind" && !sideRoom.travelerGreeted && nearWindTraveler()) {
    greetWindTraveler();
    if (sideRoom.sisterHug) return;
  }
  if (sideRoom.roomSpeech && --sideRoom.roomSpeech.left <= 0) clearRoomSpeech();
  if (sideRoom.release) {
    const age = ++sideRoom.release;
    if (age === 47) ui.dialogue.hidden = true;
    if (age === kissEndFrame + 1) showCinematicSpeech("Batu", diyaloglar.fenerGecesi.batuKayikta);
    if (age === lanternReleaseFrame) ui.dialogue.hidden = true;
    if (age === festivalEndFrame(sideRoom) - 18) endRun(true);
    return;
  }
  if (sideRoom.theme === "yiling" && hitPause > 0) {
    hitPause--;
    return;
  }
  const direction = Number(held("right")) - Number(held("left"));
  if (sideRoom.meditatingTogether) {
    sideRoom.meditationAge++;
    if (sideRoom.meditationAge === 135) {
      const gainedHeart = !memories.has("meditationHealth");
      memories.add("meditation");
      if (gainedHeart) recordMemory("meditationHealth");
      health = healthCapacity();
      refreshHealth();
      roomSpeech("Batu", diyaloglar.aySiginagi.meditasyonBitisi, 356, 144);
      showNotice(gainedHeart ? "Canın doldu. Can kapasiten bir kalp arttı." : "Canın doldu.", 160);
    }
    if (!direction) return;
    sideRoom.meditatingTogether = false;
    clearRoomSpeech();
  }
  if (sideRoom.theme === "restaurant" && sideRoom.seat) {
    if (sideRoom.sipping) {
      if (--sideRoom.sipping === 0) {
        sideRoom.served = true;
        health = healthCapacity();
        if (sageEscort) sageHealth = sageHealthCapacity();
        checkpoint = cloudPavilion.x;
        refreshHealth();
        captureSave();
        showNotice("Lotus kökü çorbası · Canın doldu ve ilerlemen kaydedildi.", 245, { x: sideRoom.seat, y: ground, lift: 54 });
      }
      return;
    }
    if (direction) sideRoom.seat = null;
  }
  if (direction && sideRoom.lessonSeat) {
    sideRoom.lessonSeat = false;
    ui["academy-lesson"].hidden = true;
    ui["lesson-options"].hidden = true;
  }
  if (direction && sideRoom.roofSeat) {
    sideRoom.roofSeat = false;
    sideRoom.roofSip = 0;
    clearRoomSpeech();
  }
  if (sideRoom.roomSpeech && Math.abs(player.x - sideRoom.roomSpeech.x) > 92) clearRoomSpeech();
  player.moving = !!direction;
  if (direction && !dashFrames) player.face = direction;
  const speed = sideRoom.shadowGrip ? 0 : sideRoom.theme === "yiling" && dashFrames ? player.face * 6.7 : direction * 2.35;
  if (sideRoom.shadowGrip) player.moving = false;
  player.x = Math.max(12, Math.min(sideRoom.length - 12, player.x + speed));
  if (sideRoom.theme === "escape") stepEscape();
  else if (sideRoom.theme === "yiling") stepYiling();
  else if (sideRoom.puzzle) stepGuqin();
}
function recordMemory(key) {
  memories.add(key);
  captureSave();
}
function openJournal() {
  if (mode !== "play" || portalTravel || ui.reward.open || ui.journal.open || sideRoom?.release || sideRoom?.sisterHug || sageGreeting || returnTalk?.choosing) return;
  clearInput();
  journalIndex = Math.max(0, journalEntries.findIndex(entry => entry.place === (sideRoom ?? current).theme));
  showJournalPage();
  ui.journal.showModal();
}

function showJournalPage() {
  const entry = journalEntries[journalIndex];
  const title = entry.title ?? levels.find(level => level.theme === entry.place).name;
  const image = ui["journal-image"];
  image.src = "assets/journal/" + entry.place + ".png";
  image.alt = title + " bölümünden oyun görüntüsü";
  ui["journal-caption"].textContent = entry.caption;
  ui["journal-place"].textContent = title;
  ui["journal-description"].textContent = entry.description;
  const returnStory = returnTalks[entry.place];
  const extraNotes = returnStory ? { [returnStory.key]: "Batu’yla konuşurken şu anıyı deftere yazdın. " + memoryNames[returnStory.key] + "." } : {};
  if (entry.place === "cloud") extraNotes.bridgeSeal = "Batu’yla iki mührü uyandırdın. Rüzgâr Çanları patikası açıldı.";
  if (entry.place === "classroom") extraNotes.studentLetter = "Yunmengli öğrenci mektubunu sana emanet etti.";
  if (entry.place === "wind") extraNotes.reunitedWithCansu = "Nur, sis mühründen kurtardığı Cansu’nun kayıp kardeşi olduğunu öğrendi.";
  const foundNotes = Object.entries({ ...entry.notes, ...extraNotes }).filter(([key]) => memories.has(key)).map(([, note]) => note);
  ui["journal-memory"].textContent = foundNotes.join(" ");
  ui["journal-memory"].hidden = foundNotes.length === 0;
  ui["journal-page"].textContent = (journalIndex + 1) + " / " + journalEntries.length;
  ui["journal-prev"].disabled = journalIndex === 0;
  ui["journal-next"].disabled = journalIndex === journalEntries.length - 1;
}

function turnJournalPage(direction) {
  const next = journalIndex + direction;
  if (!ui.journal.open || next < 0 || next >= journalEntries.length) return;
  journalIndex = next;
  showJournalPage();
  if (document.activeElement?.disabled) {
    ui[direction > 0 ? "journal-prev" : "journal-next"].focus({ preventScroll: true });
  }
  if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    pageTurn?.cancel();
    pageTurn = ui["journal-pages"].animate?.([
      { opacity: .52, transform: "perspective(1000px) rotateY(" + direction * -9 + "deg)" },
      { opacity: 1, transform: "perspective(1000px) rotateY(0deg)" }
    ], { duration: 220, easing: "ease-out" });
  }
}

function claimReward(key) {
  if (!memories.has(key)) recordMemory(key);
  if (!equipped.has(key)) openReward(key);
}
function openReward(key) {
  if (key && (!memories.has(key) || !Object.hasOwn(rewards, key))) return;
  selectedReward = key;
  clearInput();
  ui["reward-title"].textContent = key ? rewards[key].title : "Ekipman";
  ui["reward-text"].textContent = key ? rewards[key].text : "";
  ui["reward-equip"].hidden = !key;
  ui["reward-equip"].textContent = key === "escape"
    ? equipped.has(key) ? "Uğurla" : "Çağır"
    : equipped.has(key) ? "Çıkar" : "Kuşan";
  for (const button of document.querySelectorAll("[data-reward]")) {
    button.hidden = !memories.has(button.dataset.reward);
    button.setAttribute("aria-pressed", String(button.dataset.reward === key));
  }
  for (const item of document.querySelectorAll("[data-starter-slot]")) {
    item.hidden = equipped.has(item.dataset.starterSlot);
  }
  const rewardIcons = document.querySelectorAll("[data-reward] img");
  const preview = document.getElementById("reward-art");
  const previewIcons = document.getElementById("reward-preview-icons");
  preview.hidden = !key;
  previewIcons.replaceChildren(...Array.from(rewardIcons)
    .filter(icon => icon.parentElement.dataset.reward === key).map(icon => icon.cloneNode()));
  previewIcons.hidden = key === "escape";
  ui["reward-preview"].hidden = key !== "escape";
  const c = ui["reward-preview"].getContext("2d");
  c.clearRect(0, 0, 110, 94);
  if (key === "escape") {
    c.save();
    c.translate(55, 70);
    c.scale(2.5, 2.5);
    drawRabbit(0, 0, false, 0, false, c, true);
    c.restore();
  }
  if (!ui.reward.open) ui.reward.showModal();
}
function equipReward() {
  if (!ui.reward.open || !memories.has(selectedReward)) return;
  const puttingOn = !equipped.has(selectedReward);
  if (!puttingOn) equipped.delete(selectedReward);
  else equipped.add(selectedReward);
  if (selectedReward === "guqin" && !puttingOn) nurSkillAt = -Infinity;
  refreshSkills();
  const crownEquipped = puttingOn && selectedReward === "lakeNote";
  companion = null;
  captureSave();
  ui.reward.close();
  if (crownEquipped) {
    if (sideRoom) clearRoomSpeech();
    conversation = null;
    ui.dialogue.hidden = true;
    showNotice(diyaloglar.batuDonusYolu.taciKusaninca, 250,
      () => sageEscort ?? player, sageEscort ? "Batu" : "Batu’nun yankısı");
  }
}
function setGuqinLight(note) {
  sideRoom.puzzle.note = note;
  guqinKeys.forEach((button, index) => {
    button.dataset.lit = String(index === note);
  });
}
function playGuqinNote(index) {
  if (fightAudio?.state !== "running") return;
  const now = fightAudio.currentTime;
  const hz = [196, 246.94, 293.66][index];
  for (const [multiple, level, tail] of [[1,.15,.55],[2,.047,.25],[3,.02,.18]]) {
    const pluck = fightAudio.createOscillator();
    const gain = fightAudio.createGain();
    pluck.type = "sine";
    pluck.frequency.value = hz * multiple;
    gain.gain.setValueAtTime(.001, now);
    gain.gain.exponentialRampToValueAtTime(level, now + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, now + tail);
    pluck.connect(gain).connect(fightAudio.destination);
    pluck.start(now);
    pluck.stop(now + tail + .02);
  }
}
function playDuetFlute(index) {
  if (fightAudio?.state !== "running") return;
  const start = fightAudio.currentTime + .055;
  const fluteTone = fightAudio.createOscillator();
  const breath = fightAudio.createGain();
  fluteTone.type = "sine";
  fluteTone.frequency.value = [392, 493.88, 587.32][index];
  breath.gain.setValueAtTime(.0001, start);
  breath.gain.exponentialRampToValueAtTime(.075, start + .085);
  breath.gain.exponentialRampToValueAtTime(.0001, start + .45);
  fluteTone.connect(breath).connect(fightAudio.destination);
  fluteTone.start(start);
  fluteTone.stop(start + .46);
}
function validGuqinPattern(pattern) {
  return Array.isArray(pattern) && pattern.length === guqinLength && pattern.every(note => Number.isInteger(note) && note >= 0 && note <= 2);
}
function chooseGuqinPattern() {
  const available = 3 ** guqinLength;
  const last = lastGuqinPattern ?? storedValue(guqinPatternKey);
  const old = validGuqinPattern(last) ? last.reduce((code, note) => code * 3 + note, 0) : -1;
  let code = Math.floor(Math.random() * (available - Number(old >= 0)));
  if (old >= 0 && code >= old) code++;
  const notes = Array.from({ length: guqinLength }, (_, i) => Math.floor(code / 3 ** (guqinLength - i - 1)) % 3);
  lastGuqinPattern = notes;
  writeValue(guqinPatternKey, notes);
  return notes;
}
function startGuqin(repeat = false) {
  if (portalTravel || !["spring", "duet"].includes(sideRoom?.theme) || Math.abs(player.x - 340) >= 84) return;
  enableFightSound();
  guqin.pause();
  ui.notice.hidden = true;
  ui["guqin-puzzle"].hidden = false;
  const lines = memories.has("rescued") ? diyaloglar.donusKarsilamalari.sogukPinarVeAyBahcesi : diyaloglar.sogukPinarVeAyBahcesi;
  ui["guqin-status"].textContent = sideRoom.theme === "duet" ? lines.lanZhan : lines.lanYi;
  const notes = sideRoom.theme === "duet" ? learnedNotes ?? defaultGuqin
    : repeat && sideRoom.puzzle ? sideRoom.puzzle.notes : chooseGuqinPattern();
  sideRoom.puzzle = { phase: "demo", tick: 0, index: 0, notes };
  ui["guqin-repeat"].textContent = "Aynı diziyi yeniden dinle";
  setGuqinLight(-1);
  ui.stage.focus({ preventScroll: true });
}
function stepGuqin() {
  const puzzle = sideRoom.puzzle;
  if (puzzle.phase === "duet") {
    const frame = puzzle.tick++;
    if (frame % 32 === 0) {
      const note = [0, 2, 1, 2, 1, 0][frame / 32];
      if (note === undefined) {
        puzzle.phase = "won";
        recordMemory("duet");
        ui["guqin-puzzle"].hidden = true;
        const lines = memories.has("rescued") ? diyaloglar.donusKarsilamalari.sogukPinarVeAyBahcesi : diyaloglar.sogukPinarVeAyBahcesi;
        roomSpeech("Wei Wuxian", lines.weiWuxian, 372, 143);
      } else {
        playGuqinNote(note);
        playDuetFlute(note);
      }
    }
    return;
  }
  if (puzzle.phase === "demo") {
    const tick = puzzle.tick++;
    const note = puzzle.notes[Math.floor(tick / 42)];
    if (note === undefined) {
      puzzle.phase = "input";
      ui["guqin-status"].textContent = "Şimdi sırayı 1–2–3 tuşlarıyla veya tellere dokunarak tekrarla.";
    } else if (tick % 42 === 0) {
      setGuqinLight(note);
      playGuqinNote(note);
    } else if (tick % 42 === 27) setGuqinLight(-1);
  }
  if (puzzle.flash && --puzzle.flash === 0) setGuqinLight(-1);
}
function pickGuqinNote(note) {
  const puzzle = sideRoom?.puzzle;
  if (puzzle?.phase !== "input") return;
  enableFightSound();
  setGuqinLight(note);
  playGuqinNote(note);
  puzzle.flash = 16;
  if (note !== puzzle.notes[puzzle.index]) {
    puzzle.phase = "retry";
    ui["guqin-status"].textContent = sideRoom.theme === "duet" ? "Sıra bozuldu. Ezgiyi yeniden dinle." : "Sıra bozuldu. Lan Yi yeni bir dizi çalabilir.";
    ui["guqin-repeat"].textContent = sideRoom.theme === "duet" ? "Ezgiyi yeniden dinle" : "Yeni dizi dene";
    return;
  }
  if (++puzzle.index === puzzle.notes.length) {
    if (sideRoom.theme === "duet") {
      puzzle.phase = "duet";
      puzzle.tick = 0;
      setGuqinLight(-1);
      ui["guqin-puzzle"].hidden = true;
      showNotice("Lan Zhan guqin’le cevap veriyor. Wei Wuxian flütünü kaldırıyor.", 185, { x: 341, y: ground });
      return;
    }
    puzzle.phase = "won";
    learnedNotes = [...puzzle.notes];
    if (memories.has("guqin")) captureSave();
    claimReward("guqin");
    ui["guqin-repeat"].textContent = "Yeni dizi dene";
    ui["guqin-status"].textContent = "Taş masanın altından bir hatıra çıktı. Lan Yi’nin ezgisini buldun.";
    guqin.play().catch(() => {});
  } else ui["guqin-status"].textContent = puzzle.index + " / " + puzzle.notes.length + " nota doğru.";
}
function useRoomTask() {
  if (portalTravel || sideRoom?.vision || sideRoom?.sisterHug) return;
  if (sideRoom?.theme === "wind") {
    if (nearWindTraveler()) {
      greetWindTraveler();
      return;
    }
    const index = nearestWindChime();
    if (index === -1) return;
    sideRoom.chimeRing = { index, age: 0 };
    enableFightSound();
    playGuqinNote(index);
    if (sideRoom.rungChimes.has(index)) return;
    sideRoom.rungChimes.add(index);
    const heard = sideRoom.rungChimes.size;
    if (heard === windChimes.length) {
      memories.add("windChimes");
      recordMemory("windTravelerFreed");
      sideRoom.windRelease = reduceMotion ? 90 : 0;
      showNotice("Çanların sesi patikanın sonuna ulaştı.", 210);
    } else {
      showNotice("Çalan çanlar · " + heard + " / " + windChimes.length, 160, { x: windChimes[index], y: ground, lift: 90 });
    }
  } else if (sideRoom?.theme === "meditation" && Math.abs(player.x - 340) <= 53) {
    if (sideRoom.meditatingTogether) {
      sideRoom.meditatingTogether = false;
      clearRoomSpeech();
      placeFollowers();
    } else {
      clearInput();
      player.x = 324;
      player.moving = false;
      sideRoom.meditatingTogether = true;
      sideRoom.meditationAge = 0;
      roomSpeech("Batu", diyaloglar.aySiginagi.meditasyonaBaslama, 356, 144);
    }
  } else if (sideRoom?.theme === "restaurant") {
    if (sideRoom.sipping) return;
    if (sideRoom.seat) {
      if (sideRoom.served) sideRoom.seat = null;
      else sideRoom.sipping = 74;
    } else {
      const table = nearestSoupTable();
      if (table === undefined) return;
      sideRoom.seat = table;
      sideRoom.served = false;
      player.x = table + 23;
      player.face = -1;
      player.moving = false;
    }
  } else if (sideRoom?.theme === "classroom") {
    if (sideRoom.lessonSeat) advanceLesson();
    else if (Math.abs(player.x - classroomDesk) <= 53) {
      clearRoomSpeech();
      clearInput();
      sideRoom.lessonSeat = true;
      player.x = classroomDesk;
      player.moving = false;
      if (sideRoom.lesson === 3) showLessonQuestion();
      else if (sideRoom.lesson === undefined) advanceLesson();
      else {
        const lines = classroomDialogue();
        ui["lesson-text"].textContent = sideRoom.lesson === 4 ? lines.dersiYenidenDinle : lines.derseDevam;
        ui["academy-lesson"].hidden = false;
      }
    } else {
      const pupil = nearPupil();
      if (pupil) {
        const text = pupil === pupils[1] ? studentPupilText() : classroomDialogue().ogrenciler[pupils.indexOf(pupil)];
        roomSpeech(pupil.name, text, pupil.x, 141);
      }
    }
  } else if (sideRoom?.theme === "roof" && Math.abs(player.x - 330) <= 83) {
    if (!sideRoom.roofSeat) {
      clearInput();
      sideRoom.roofSeat = true;
      sideRoom.roofSip = 100;
      sideRoom.roofPage = 0;
      player.x = 335;
      player.moving = false;
    }
    const lines = roofDialogue();
    const index = sideRoom.roofPage++;
    const line = lines[index];
    if (line) {
      roomSpeech(line[0], line[1], roofGuests[index === 1 ? 1 : 0].x, 151);
      if (index === lines.length - 1 && !memories.has("roofToast")) recordMemory("roofToast");
    }
  } else if (["spring", "duet"].includes(sideRoom?.theme)) {
    if (sideRoom.puzzle?.phase === "duet") return;
    startGuqin();
  } else if (canReleaseLantern()) {
    sideRoom.release = 1;
    sideRoom.festivalMemories = festivalMemories.filter(([key]) => memories.has(key)).slice(0, 3);
    ui.hud.hidden = true;
    ui.notice.hidden = true;
    sideRoom.boardHero = player.x;
    sideRoom.boardSage = sageEscort?.x ?? player.x + 25;
    clearInput();
    showCinematicSpeech("Batu", diyaloglar.fenerGecesi.batuTerasta);
  } else if (sideRoom?.theme === "yiling") {
    const room = sideRoom;
    if (nearSuibian()) {
      recordMemory("suibianFound");
      burst(suibianX, ground - 24, "#fff0bd");
      showNotice("Suibian’ı aldın. Wei Wuxian seni Lotus Pier’de bekliyor.", 260, () => player);
      return;
    }
    if (Math.abs(player.x - 473) < 76 && !guardianRitual && !room.seal) {
      if (room.guardian.alive) {
        showNotice("Tılsıma dokunmadan önce Xuanwu’yu yenmelisin.", 150, { x: 473, y: ground, lift: 49 });
        return;
      }
      room.seal = 96;
      showNotice("Tılsım hazır. Mührü kapatıyorsun.", 190, { x: 473, y: ground, lift: 49 });
    } else if (!room.seal) {
      const npc = room.people.find(person => Math.abs(person.x - player.x) < 31);
      if (npc) {
        const greeting = memories.has("rescued")
          ? diyaloglar.donusKarsilamalari.mezarTepeleri.muhurOncesi : diyaloglar.mezarTepeleri.wenNingMuhurOncesi;
        showNotice(guardianRitual ? npc.thanks : greeting, 190, npc, npc.name);
      }
    }
  }
}
function nearSuibian() {
  return memories.has("xuanwuDefeated") && !memories.has("suibianFound")
    && sideRoom.guardian.fall <= 6 && Math.abs(player.x - suibianX) < 31;
}
function studentPupilText() {
  const lines = classroomDialogue();
  if (memories.has("studentReply")) return lines.ogrenciMektupCevabi;
  if (memories.has("studentLetter")) return lines.ogrenciMektupHatirlatma;
  recordMemory("studentLetter");
  return lines.ogrenciler[1] + " " + lines.ogrenciMektupRica;
}

function sageOnSeal() {
  return !!(heldJourneySeal && sageEscort?.grounded && sageEscort.y === ground
    && Math.abs(sageEscort.x - heldJourneySeal.hold) < 9);
}

function clearHeldJourneySeal() {
  heldJourneySeal = null;
}

function awakenJourneySeal(seal) {
  if (heldJourneySeal !== seal || !sageOnSeal()) return false;
  if (!player.grounded || player.y !== ground || Math.abs(player.x - seal.finish) >= 10) return false;
  clearHeldJourneySeal();
  recordMemory(seal.key);
  burst(seal.finish, ground - 12, "#ffd4a1");
  const route = journeyEntrance();
  showNotice(route.name + " açıldı. İşaretli girişin yanında [E] ile gir.", 360, { x: seal.finish, y: ground, lift: 65 });
  return true;
}

function speakJourney(npc) {
  if (npc.style === "return-talk") {
    const data = returnTalks[current.theme];
    if (memories.has(data.key)) {
      showCinematicSpeech("Batu", diyaloglar.batuDonusYolu.aniyiAnma);
      returnTalk = { left: 220 };
      return true;
    }
    clearInput();
    showCinematicSpeech("Batu", data.text);
    returnTalk = { data, choosing: true, left: Infinity };
    ui["journey-answer-one"].textContent = data.replies[0];
    ui["journey-answer-two"].textContent = data.replies[1];
    ui["journey-choice"].hidden = false;
    ui["journey-answer-one"].focus({ preventScroll: true });
    return true;
  }
  if (npc.style === "twin-hold") {
    if (heldJourneySeal === npc.seal) {
      clearHeldJourneySeal();
      showNotice(diyaloglar.batuDonusYolu.muhurdenDonus, 150, () => sageEscort ?? player, "Batu");
      return true;
    }
    heldJourneySeal = npc.seal;
    showNotice(diyaloglar.batuDonusYolu.muhurdeBekleme, 320,
      () => sageEscort ?? npc, "Batu");
    return true;
  }
  if (npc.style === "twin-finish") {
    if (!awakenJourneySeal(npc.seal)) showNotice(heldJourneySeal === npc.seal
      ? "Mührün tam üstünde dur. Batu kendi yerine ulaştığında ikisi de açılacak."
      : "Sağdaki mührün yanında Batu’dan beklemesini iste [Q].", 220);
    return true;
  }
  if (npc.style === "letter-friends") {
    if (!memories.has("studentReply")) recordMemory("studentReply");
    showSpeech({ ...npc, lines: [{ text: diyaloglar.lotusPier.iskeleDostlari }] }, 0);
    return true;
  }
  if (npc.style === "duel-crown") {
    if (!memories.has("duelPeace")) return false;
    showSpeech({ ...npc, lines: [{ text: memories.has("lakeNote") ? diyaloglar.batuDonusYolu.xiaoVeXueTacSonrasi
      : diyaloglar.batuDonusYolu.xiaoVeXueMektup }] }, 0);
    if (!memories.has("lakeNote")) {
      burst(player.x, player.y - 32, "#ffe0a8");
      claimReward("lakeNote");
    }
    return true;
  }
  return false;
}

function answerReturnTalk(index) {
  if (!returnTalk?.choosing) return;
  const { data } = returnTalk;
  ui["journey-choice"].hidden = true;
  recordMemory(data.key);
  showCinematicSpeech("Batu", data.answers[index]);
  returnTalk = { left: 275 };
  ui.stage.focus({ preventScroll: true });
}

function resetReturnTalk() {
  if (!returnTalk) return;
  returnTalk = null;
  ui["journey-choice"].hidden = true;
  ui.dialogue.hidden = true;
}

function nearPupil() {
  return pupils.find(pupil => Math.abs(player.x - pupil.x) <= 33);
}

function nearestWindChime() {
  return windChimes.findIndex(x => Math.abs(x - player.x) <= 34);
}

function nearWindTraveler() {
  return !sideRoom.sisterHug && memories.has("windTravelerFreed") && (sideRoom.windRelease ?? 90) >= 65
    && Math.abs(player.x - windTraveler.x) <= 57;
}

function greetWindTraveler() {
  sideRoom.travelerGreeted = true;
  if (memories.has("reunitedWithCansu")) {
    roomSpeech(windTraveler.name, diyaloglar.ruzgarCanlari.cansuSonrakiKarsilasma, windTraveler.x, ground - 69);
    return;
  }
  clearInput();
  const face = player.x <= windTraveler.x ? 1 : -1;
  player.face = face;
  player.moving = false;
  sideRoom.sisterHug = { frame: 0, from: player.x, face };
  stageSisterHugEscort(face, true);
  roomSpeech("Nur", diyaloglar.ruzgarCanlari.nurKardesiniTaniyor, player.x, ground - 72);
}

function stageSisterHugEscort(face, atStart = false) {
  if (!sageEscort) return;
  advanceSageStride(sageEscort, player.x - face * 38);
  sageEscort.face = face;
  sageEscort.y = ground;
  sageEscort.grounded = true;
  if (atStart) sageEscort.moving = false;
}

function stepSisterHug() {
  const scene = sideRoom.sisterHug;
  const t = Math.min(1, ++scene.frame / sisterApproachFrames);
  const distance = windTraveler.x - scene.face * 17 - scene.from;
  player.x = scene.from + distance * t * t * (3 - 2 * t);
  stageSisterHugEscort(scene.face);
  if (scene.frame < 92) sideRoom.roomSpeech.x = player.x;
  if (scene.frame === 92) {
    roomSpeech(windTraveler.name, diyaloglar.ruzgarCanlari.cansuKavusma, windTraveler.x, ground - 72);
  }
  if (scene.frame >= sisterApproachFrames + sisterHugFrames) {
    sideRoom.sisterHug = null;
    clearInput();
    recordMemory("reunitedWithCansu");
  }
}

function roomSpeech(name, line, x, y) {
  sideRoom.roomSpeech = { x, y, left: 300 };
  showCinematicSpeech(name, line);
}

function clearRoomSpeech() {
  if (!sideRoom.roomSpeech) return;
  sideRoom.roomSpeech = null;
  ui.dialogue.hidden = true;
}

function showLessonQuestion() {
  const rule = classroomDialogue().lanQirenDersleri[sideRoom.question];
  ui["academy-lesson"].hidden = false;
  ui["lesson-options"].hidden = false;
  ui["lesson-text"].textContent = rule.question;
  lessonButtons.forEach((button, i) => { button.textContent = (i + 1) + " · " + rule.options[i]; });
}

function advanceLesson() {
  if (!sideRoom.lessonSeat || sideRoom.lesson === 3) return;
  if (sideRoom.lesson === undefined || sideRoom.lesson === 4) sideRoom.lesson = 0;
  else sideRoom.lesson++;
  ui.notice.hidden = true;
  ui["academy-lesson"].hidden = false;
  ui["lesson-options"].hidden = true;
  const lessonRules = classroomDialogue().lanQirenDersleri;
  if (sideRoom.lesson === 3) {
    const available = lessonRules.map((_, i) => i).filter(i => i !== lastLessonRule);
    sideRoom.question = available[Math.floor(Math.random() * available.length)];
    lastLessonRule = sideRoom.question;
    showLessonQuestion();
  } else ui["lesson-text"].textContent = lessonRules[sideRoom.lesson].lecture;
}
function answerLesson(index) {
  if (sideRoom?.theme !== "classroom" || sideRoom.lesson !== 3 || !sideRoom.lessonSeat) return;
  const lines = classroomDialogue();
  const rule = lines.lanQirenDersleri[sideRoom.question];
  if (index !== rule.correct) {
    ui["lesson-text"].textContent = lines.yanlisYanit + " " + rule.question;
    return;
  }
  recordMemory("academyLesson");
  sideRoom.lesson = 4;
  sideRoom.vision = 1;
  clearInput();
  ui["lesson-options"].hidden = true;
  ui["lesson-text"].textContent = lines.dogruYanit + " " + rule.recap + " " + lines.dersSonu;
  ui.stage.focus({ preventScroll: true });
}

function drawShadowHands(camera) {
  if (!sideRoom.guardian.alive) return;
  for (const trap of sideRoom.shadows) {
    if (trap.phase === "rest") continue;
    const grip = sideRoom.shadowGrip === trap;
    const x = (grip ? player.x : trap.x) - camera;
    const reaching = grip || trap.phase === "reach";
    const warning = trap.phase === "warning";
    const height = reaching ? 14 : warning ? 4 + Math.floor((38 - trap.timer) / 8) : 3;
    ellipse(ctx, warning ? "#63385b" : "#20172c", x, ground - 1, 13, 3);
    if (warning) rect(ctx, "#ce8096", x - 10, ground - 2, 20, 1);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(Math.round(x), ground);
      ctx.scale(side, 1);
      const tip = -height + (side === 1 ? 2 : 0);
      pixelShape("#24162d", [[10,0],[5,0],[7,tip+8],[5,tip+3],[6,tip],[7,tip+3],
        [8,tip-1],[10,tip-2],[10,tip+3],[12,tip],[13,tip+1],[11,tip+8],[10,tip+9]]);
      paintLine(reaching ? "#c19bd1" : "#7c5c88", [[6,tip+1],[8,tip+5],[8,tip+1],[9,tip-1]]);
      if (reaching) rect(ctx, "#9a71af", 11, tip + 2, 1, 3);
      ctx.restore();
    }
  }
}

function releaseShadowGrip(room) {
  const trap = room.shadowGrip;
  if (!trap) return;
  trap.phase = "rest";
  trap.timer = 210;
  room.shadowGrip = null;
}

function stepShadowHands(room) {
  if (!room.guardian.alive) {
    releaseShadowGrip(room);
    return;
  }
  if (room.shadowGrip && --room.shadowGrip.timer === 0) releaseShadowGrip(room);
  for (const trap of room.shadows) {
    if (trap === room.shadowGrip) continue;
    if (trap.phase === "idle") {
      if (Math.abs(player.x - trap.x) < 55) {
        trap.phase = "warning";
        trap.timer = 38;
      }
      continue;
    }
    if (--trap.timer === 0) {
      if (trap.phase === "warning") {
        trap.phase = "reach";
        trap.timer = 25;
      } else if (trap.phase === "reach") {
        trap.phase = "rest";
        trap.timer = 155;
      } else {
        trap.phase = "idle";
      }
    }
    if (trap.phase === "reach" && !room.shadowGrip
      && hazardOverlap(player.x, player.y, 5, 39, trap.x - 10, trap.x + 10, ground - 13)) {
      room.shadowGrip = trap;
      trap.timer = 105;
      dashFrames = 0;
      jumpBuffer = 0;
      showNotice("Gölge eller ayağını tuttu. Asanla vur [E].", 110, () => player);
    }
  }
}

function stepYiling() {
  const room = sideRoom;
  const p = player;
  for (const npc of room.people) npc.face = Math.sign(p.x - npc.x) || npc.face;
  if (!room.greeted && p.x >= 106) {
    room.greeted = true;
    const returnLines = diyaloglar.donusKarsilamalari.mezarTepeleri;
    const greeting = memories.has("rescued")
      ? returnLines.karsilama + (!guardianRitual ? " " + returnLines.bekci : "")
      : diyaloglar.mezarTepeleri.wenNingKarsilama;
    showNotice(greeting, 240, room.people[0], "Wen Ning");
  }
  if (dashFrames > 0) {
    if (dashFrames % 3 === 2) dashTrail.push({ x: p.x, y: p.y, face: p.face, life: 17 });
    dashFrames--;
  }
  if (jumpBuffer) {
    if (p.grounded && !room.shadowGrip) p.vy = -6.55;
    jumpBuffer = 0;
  }
  p.vy = Math.min(p.vy + .31, 9);
  p.y = Math.min(p.y + p.vy, ground);
  p.grounded = p.y === ground;
  if (p.grounded) p.vy = 0;
  tickSkills();
  updateCombat();
  if (mode !== "play") return;
  stepShadowHands(room);
  stepGuardian(room.guardian);
  if (room.seal > 0 && --room.seal === 0) {
    guardianRitual = true;
    if (sageEscort) sageHealth++;
    health = Math.min(health + 1, healthCapacity());
    refreshHealth();
    recordMemory("yiling");
    room.celebration = 480;
    const line = memories.has("rescued") ? diyaloglar.donusKarsilamalari.mezarTepeleri.muhurSonrasi
      : diyaloglar.mezarTepeleri.wenNingMuhurSonrasi;
    showNotice(line, 160, room.people[0], "Wen Ning");
  }
  if (room.celebration > 0) {
    room.celebration--;
    if (room.celebration === 320 || room.celebration === 160) {
      const npc = room.people[room.celebration === 320 ? 1 : 2];
      showNotice(npc.thanks, 160, npc, npc.name);
    }
  }
}
function stepGuardian(guardian) {
  if (!guardian.alive) {
    guardian.fall = Math.max(0, guardian.fall - 1);
    return;
  }
  if (!guardian.engaged && player.x >= 313) {
    guardian.engaged = true;
    refreshBossHealth();
    showNotice(guardianName + " uyandı. Kızıl işaretlerden uzaklaş veya üzerlerinden zıpla.", 240, { x: guardian.x, y: ground });
  }
  if (!guardian.engaged) return;
  guardian.face = Math.sign(player.x - guardian.x) || -1;
  if (!guardian.flinch && --guardian.timer <= 0) {
    const pattern = bossPatterns[guardian.pattern++ % bossPatterns.length];
    const center = Math.max(313, Math.min(620, player.x));
    if (pattern.kind === "wave") {
      const direction = guardian.face;
      guardian.attacks.push({ kind: "wave", x: guardian.x, delay: 34, life: 58, radius: 12,
        velocity: direction * 3.8, endX: direction < 0 ? 263 : 648 });
    } else {
      const rain = pattern.kind === "rain";
      for (const offset of rain ? [-20, 20] : [-52, 0, 52]) {
        const x = center + offset;
        if (x >= 260 && x <= 643) guardian.attacks.push({ kind: pattern.kind, x, delay: 47,
          life: rain ? 13 : 23, radius: rain ? 13 : 19 });
      }
    }
    playFightCue(pattern.kind === "wave" ? 210 : 455, pattern.kind === "wave" ? 93 : 220);
    guardian.timer = 137;
  }
  updateBossAttacks(guardian, 260, 650, "Xuanwu’nun alevlerine yakalandın.");
}
function escapeLava() {
  return ground + 34 - Math.max(0, sideRoom.run - 105) * .51;
}
function stepEscape() {
  const room = sideRoom;
  if (!room.run && !room.finished && player.x >= 91) {
    room.run = 1;
    showNotice("Wen çanı çaldı! Çatlak taşlara zıpla ve zirveye ulaş.", 260);
  }
  if (room.run) room.run++;
  const p = player;
  if (jumpBuffer && p.grounded) {
    p.vy = -6.55;
    jumpBuffer = 0;
  } else if (jumpBuffer) jumpBuffer--;
  p.vy = Math.min(p.vy + .31, 9);
  const next = p.y + p.vy;
  const ledge = escapeSteps.findLast(([x,w,y]) => p.x + 4 > x && p.x - 4 < x + w && p.y <= y && next >= y);
  const base = p.x <= 138 && p.y <= ground && next >= ground;
  p.grounded = !!ledge || base;
  p.y = ledge ? ledge[2] : base ? ground : next;
  if (p.grounded) p.vy = 0;
  if (p.grounded && p.x > 607 && p.y === escapeSteps.at(-1)[2] && !room.finished) {
    room.run = 0;
    room.finished = true;
    claimReward("escape");
    showNotice("Wen Geçidi’ni aştın. Zirvedeki kapıya yaklaş ve E ile Nightless City’ye dön.", 400);
  } else if (p.y > height + 24) {
    fallFromMap();
  } else if (room.run && p.y >= escapeLava()) {
    spawn(52);
    room.run = 0;
    jumpBuffer = 0;
    showNotice("Lav geçidi kapattı. Çana yaklaşınca yeniden başlayacak.", 200);
  }
}
function refreshPlatforms() {
  platforms = [...current.platforms, ...movingPlatforms.map(({ deck }) => deck),
    ...(assist ? current.assistPlatforms ?? [] : [])];
}
function cloudWind() {
  return time * .016;
}
function carryMovingPlatforms(p) {
  for (const { home, range, deck } of movingPlatforms) {
    const x = home + Math.sin(cloudWind()) * range;
    if (p.grounded && p.platform === deck) p.x += x - deck[0];
    if (sageEscort?.grounded && sageEscort.platform === deck) sageEscort.x += x - deck[0];
    deck[0] = x;
  }
}
function outerGateOpen() {
  return (memories.has("courtWest") && memories.has("courtEast")) || memories.has("bossDefeated") || memories.has("bossCalmed") || memories.has("rescued");
}
function enter(index, spawnX) {
  hideTutorial();
  clearPendingShot();
  if (sideRoom) leaveSideRoom();
  resetReturnTalk();
  heldJourneySeal = null;
  companion = null;
  sageEscort = null;
  sageGreeting = null;
  bossRemark = 0;
  duelWatch = 0;
  duelTruce = 0;
  flute.pause();
  levelIndex = index;
  current = levels[index];
  silencedSpiritSeals.clear();
  mistTimer = 0;
  sideRouteHint = false;
  const rescued = memories.has("rescued");
  const bossCalmed = memories.has("bossCalmed") || rescued;
  const bossDefeated = memories.has("bossDefeated") || bossCalmed;
  lakeEscort = current.theme === "lake" && story === 0 && !rescued
    ? { x: -16, face: 1, name: "Wei Wuxian", style: "wuxian", lines: lakeDialogue, phase: "follow", walking: true }
    : null;
  boss = current.bossX ? {
    x: current.bossX, hp: bossDefeated ? 0 : bossMaxHealth, alive: false, style: { height: 88, radius: 23 },
    phase: rescued ? "freed" : bossCalmed ? "meditating" : bossDefeated ? "kneeling" : "waiting",
    phaseTwo: bossDefeated,
    pattern: 0, timer: bossDefeated ? 0 : 90, attacks: [], casts: [], flinch: 0, refill: 0
  } : null;
  movingPlatforms = (current.movingPlatforms ?? []).map(([x, w, y, range]) => ({
    home: x, range, deck: [x + Math.sin(cloudWind()) * range, w, y]
  }));
  refreshPlatforms();
  stageVillagers = rescued && current.theme === "lotus" ? festivalVillagers() : [...(current.villagers || [])];
  if (boss?.phase === "meditating") stageVillagers.push(restingSage);
  if (boss?.phase === "kneeling") stageVillagers.push(cursedSage);
  const spot = secretSpots[current.theme];
  if (spot?.style === "secret" && !memories.has("guqin")) stageVillagers.push(spot);
  if (current.theme === "gusu") stageVillagers.push({ x: 472, y: 176, name: "Lan Mührü", style: "lan-seal" });
  if (current.theme === "nightless") stageVillagers.push(...outerSeals);
  if (!boss) stageVillagers.unshift({ x: current.theme === "cloud" ? 123 : levelIndex ? 117 : 42, name: "Meditasyon Taşı", style: "checkpoint" });
  if (current.theme === "academy") stageVillagers.push(academyDoor);
  if (rescued && current.theme === "academy") {
    const lines = diyaloglar.donusKarsilamalari.akademi;
    stageVillagers = stageVillagers.map(npc => {
      if (!Object.hasOwn(lines, npc.style)) return npc;
      const welcome = [{ text: lines[npc.style] }];
      if (npc.style === "qing") {
        welcome.push({ quest: true, text: lines.qingGorev, afterQuest: lines.qingTamamlandi });
      }
      return { ...npc, lines: welcome };
    });
  } else if (current.theme === "academy" && story === 1) {
    const lan = stageVillagers.findIndex(npc => npc.style === "wangji");
    const original = stageVillagers[lan];
    stageVillagers[lan] = { ...original, lines: [
      { hero: true, text: diyaloglar.fenerliGol.nurLanZhanaSoruyor[0] },
      { story: 2, text: diyaloglar.fenerliGol.nurLanZhanaSoruyor[1] },
      ...original.lines
    ] };
  } else if (current.theme === "lotus" && story === 2 && !rescued) {
    const wei = stageVillagers.findIndex(npc => npc.style === "wuxian");
    const original = stageVillagers[wei];
    stageVillagers[wei] = { ...original, report: true, lines: [...reportDialogue, ...original.lines] };
  }
  if (rescued) {
    if (current.theme === "lake") stageVillagers.push({ x: 218, name: "Wei Wuxian", style: "wuxian",
      lines: [{ text: diyaloglar.donusKarsilamalari.fenerliGolWeiWuxian }] });
    const talk = returnTalks[current.theme];
    if (talk) stageVillagers.push({ x: talk.x, name: "Batu’yla konuş", style: "return-talk" });
    const seal = journeySeals[current.theme];
    if (seal && !memories.has(seal.key)) {
      stageVillagers.push({ x: seal.hold, name: "Batu burada beklesin", style: "twin-hold", seal },
        { x: seal.finish, name: "Mührün üstünde dur", style: "twin-finish", seal });
    }
    if (current.theme === "lotus" && memories.has("studentLetter")) stageVillagers.push(letterFriends);
    if (current.theme === "nightless" && memories.has("duelPeace")) stageVillagers.push(duelCrown);
  }
  mountVillagers(stageVillagers);
  talkButton.hidden = stageVillagers.length === 0;
  checkpoint = spawnX ?? (boss ? 236 : 42);
  practicePrompted = false;
  conversation = null;
  petting = null;
  greetingTime = 0;
  ui.dialogue.hidden = true;
  trainingPost = current.dummyX && !rescued ? { x: current.dummyX, alive: true, flinch: 0, style: { height: 63, radius: 16 } } : null;
  const patrols = current.enemies.map((range, i) => [index + "/" + i, range]);
  if (rescued) {
    const reinforcements = returnPatrols[current.theme] ?? [];
    patrols.push(...reinforcements.map((range, i) => ["r/" + index + "/" + i, range]));
  }
  enemies = patrols.map(([id, [left, right, kind]], i) => ({
    id, x: (left + right) / 2, left, right, face: -1, patrol: -1, phase: i * 12,
    alive: true, ready: false, fall: 0, flinch: 0, hp: enemyStyles[kind].hp, kind, style: enemyStyles[kind]
  })).filter(enemy => !defeated.has(enemy.id));
  spells = [];
  particles = [];
  impacts = [];
  castCooldown = 0;
  castPoseFrames = 0;
  nurHurtAt = -Infinity;
  nurSkillAt = -Infinity;
  meleeCooldown = 0;
  hitPause = 0;
  hitShake = 0;
  dashFrames = 0;
  dashTrail = [];
  lightning = [];
  spawn(checkpoint);
  placeFollowers();
  announceChapter(current.name);
  refreshQi();
  refreshBossHealth();
  if (current.theme === "bamboo") showTutorial("thorns", 600);
  ui.notice.hidden = true;
  if (current.theme === "lotus") {
    showNotice(rescued ? "Lotus Pier · Fener gecesi başladı. İskelede dostların seni bekliyor."
      : "Lotus Pier güvenli. Jiang Fengmian’a yaklaş ve selam ver.", 390);
  }
  if (current.theme === "academy") showNotice("Lan Akademisi güvenli. Lan Zhan’a yaklaş veya avludaki tavşanları ziyaret et.", 390);
  if (current.theme === "cloud") showNotice("Bulut Köprüsü · Rüzgârla kayan taşları takip et. Seyir Köşkü yolun ilerisinde.", 260);
  if (current.theme === "gusu") showNotice("Gusu · Şehir yolunu Qishan Wen devriyeleri tutuyor.");
  if (current.theme === "nightless") showNotice("Taş Avlu için " + requiredQi + " qi topla ve dış avludaki iki mührü etkinleştir.", 290);
  if (boss?.phase === "waiting") {
    health = healthCapacity();
    invulnerable = 0;
    refreshHealth();
    showNotice("Avludaki varlığa yaklaş. İşaretlenen yerlerden uzaklaş.", 245);
  }
  if (boss?.phase === "meditating") showNotice("Batu meditasyon yapıyor. Yanına git ve onu davet et [Q].", 380);
  if (boss?.phase === "kneeling") showCleansingHint();
  captureSave();
  syncSceneMusic();
}
function festivalVillagers() {
  const lines = [
    diyaloglar.fenerGecesi.jiangFengmian,
    diyaloglar.fenerGecesi.jiangYanli,
    memories.has("duet") ? diyaloglar.fenerGecesi.weiWuxianDuet
      : diyaloglar.fenerGecesi.weiWuxian,
    memories.has("yiling") ? diyaloglar.fenerGecesi.wenNingYiling
      : diyaloglar.fenerGecesi.wenNing,
    diyaloglar.fenerGecesi.jiangCheng
  ];
  const positions = [120, 210, 463, 560, 647];
  const people = yunmeng.map((npc, index) => ({ ...npc, x: positions[index], lines: [{ text: lines[index] }] }));
  if (memories.has("duet")) people.push({ x: 378, name: "Lan Zhan", style: "wangji",
    lines: [{ text: diyaloglar.fenerGecesi.lanZhan }] });
  if (memories.has("yiling")) people.push({ x: 728, name: "Wen Qing", style: "qing",
    lines: [{ text: diyaloglar.fenerGecesi.wenQing }] });
  return people;
}
const openingCinematic = document.getElementById("opening-cinematic");
const openingVideo = document.getElementById("opening-video");
const openingSkip = document.getElementById("opening-skip");
const gameMenu = document.querySelector(".game-menu");

function startOpeningCinematic() {
  if (!openingCinematic.hidden) return;
  clearInput();
  hideTutorial();
  introTrack.pause();
  roofTrack.pause();
  gameMenu.inert = true;
  openingCinematic.hidden = false;
  openingSkip.focus({ preventScroll: true });
  openingVideo.currentTime = 0;
  openingVideo.play().catch(finishOpeningCinematic);
}

function finishOpeningCinematic() {
  if (openingCinematic.hidden) return;
  openingCinematic.hidden = true;
  openingVideo.pause();
  gameMenu.inert = false;
  start();
}

openingVideo.addEventListener("ended", finishOpeningCinematic);
openingVideo.addEventListener("error", finishOpeningCinematic);
openingSkip.addEventListener("click", finishOpeningCinematic);
openingCinematic.addEventListener("keydown", event => {
  if (event.code !== "Escape") return;
  event.preventDefault();
  finishOpeningCinematic();
});

function start() {
  clearPendingShot();
  closeDefeat();
  clearInput();
  collected = new Set();
  defeated = new Set();
  memories = new Set();
  learnedNotes = null;
  equipped = new Set();
  guardianDefeated = false;
  guardianRitual = false;
  companion = null;
  sageEscort = null;
  yilingOpen = false;
  story = 0;
  ammo = 1;
  health = healthCapacity();
  sageHealth = sageHealthCapacity();
  invulnerable = 0;
  wardActive = false;
  skillTimers = [0, 0, 0];
  refreshSkills();
  refreshQi();
  refreshAmmo();
  refreshHealth();
  mode = "arrival";
  ui.cover.hidden = true;
  ui.ending.hidden = true;
  ui.defeat.hidden = true;
  ui.zone.hidden = false;
  ui.hud.hidden = false;
  ui["journal-button"].hidden = false;
  ui.touch.hidden = true;
  ui.skills.hidden = true;
  enter(0);
  boatX = boatStartX;
  arrivalFrame = 0;
  player.x = boatX + 5;
  player.y = ground + 10;
  ui.notice.hidden = true;
  ui.stage.focus({ preventScroll: true });
}
function updateArrival(delta) {
  arrivalFrame = Math.min(approachFrames + disembarkFrames, arrivalFrame + delta);
  const approach = Math.min(1, arrivalFrame / approachFrames);
  const eased = approach * approach * (3 - 2 * approach);
  boatX = boatStartX + (-36 - boatStartX) * eased;
  const hop = Math.max(0, (arrivalFrame - approachFrames) / disembarkFrames);
  player.x = boatX + 5 + hop * 73;
  player.y = ground + (1 - hop) * (10 + Math.sin(time * .065) * 1.5) - Math.sin(hop * Math.PI) * 37;
  player.grounded = hop === 0;
  if (hop < 1) return;
  spawn(42);
  player.landedAt = time;
  mode = "play";
  ui.touch.hidden = false;
  ui.skills.hidden = false;
  ui.notice.hidden = false;
  showTutorial("controls", 660);
}
function endRun(won, reason = "") {
  hideTutorial();
  clearPendingShot();
  mode = won ? "end" : "lost";
  refreshBossHealth();
  clearInput();
  ui.ending.hidden = !won;
  const collapse = !won && !reduceMotion && player.y > 0 && player.y < height - 5;
  nurDefeatFrames = collapse ? 1 : 0;
  ui.defeat.classList.toggle("has-nur-collapse", collapse);
  ui.defeat.hidden = won;
  ui["defeat-reason"].textContent = reason;
  if (!won) {
    document.getElementById("game-shell").inert = true;
    const clip = document.getElementById("defeat-video");
    clip.currentTime = 0;
    if (!reduceMotion) clip.play().catch(() => {});
  }
  ui.zone.hidden = true;
  ui.notice.hidden = true;
  conversation = null;
  petting = null;
  ui.dialogue.hidden = true;
  ui.touch.hidden = true;
  ui.skills.hidden = true;
  if (won) {
    drawSagePortrait();
    ui.birthday.textContent = birthdayMessage;
    ui.birthday.hidden = false;
    ui["memory-ending"].hidden = !memories.has("guqin");
    ui["memory-ending"].textContent = memories.has("guqin")
      ? diyaloglar.final.batuEzgiHatirasi : "";
    entrySave = null;
    persistEntry();
  }
  if (!won && !collapse) draw();
  (won ? ui.replay : ui.retry).focus({ preventScroll: true });
}
function restoreRun(save) {
  clearPendingShot();
  closeDefeat();
  clearInput();
  ammo = save.ammo;
  story = save.story;
  collected = new Set(save.qi);
  defeated = new Set(save.defeated);
  memories = new Set(save.memories);
  if (memories.delete("reunionRibbon")) memories.add("lakeNote");
  if (!memories.has("rescued")) memories.delete("duelPeace");
  learnedNotes = save.learnedNotes ?? null;
  equipped = new Set(save.equipped);
  guardianDefeated = save.guardianDefeated === true;
  guardianRitual = save.guardianRitual ?? (guardianDefeated && memories.has("yiling"));
  companion = null;
  yilingOpen = save.yilingOpen === true;
  health = healthCapacity();
  sageHealth = sageHealthCapacity();
  invulnerable = 0;
  wardActive = false;
  wardAge = 0;
  skillTimers = [0, 0, 0];
  refreshQi();
  refreshHealth();
  refreshAmmo();
  refreshSkills();
  mode = "play";
  ui.cover.hidden = true;
  ui.ending.hidden = true;
  ui.hud.hidden = false;
  ui["journal-button"].hidden = false;
  ui.defeat.hidden = true;
  ui.zone.hidden = false;
  ui.touch.hidden = false;
  ui.skills.hidden = false;
  enter(save.index, save.x);
  if (save.room) {
    const entrance = roomPortals[current.theme]?.find(portal => portal.theme === save.room.theme);
    if (entrance) {
      player.x = save.room.x;
      player.y = entrance.y;
      player.platform = platforms.find(([left, width, y]) => y === entrance.y && player.x >= left && player.x <= left + width) ?? null;
      changeRoom(entrance);
      if (sideRoom.theme === "escape") sideRoom.finished = save.room.finished;
      captureSave();
    }
  }
  ui.stage.focus({ preventScroll: true });
}
function retry() {
  if (entrySave) restoreRun(entrySave);
}
function fallFromMap() {
  captureSave();
  endRun(false, "Uçurumdan aşağı düştün.");
}
function closeDefeat() {
  nurDefeatFrames = 0;
  ui.defeat.classList.remove("has-nur-collapse");
  const clip = document.getElementById("defeat-video");
  clip.pause();
  clip.currentTime = 0;
  document.getElementById("game-shell").inert = false;
  ui.defeat.hidden = true;
}
function held(action) {
  for (const code of keys) if (keyActions[code] === action) return true;
  for (const value of pointers.values()) if (value === action) return true;
  return false;
}
function petMovement(p, interrupted) {
  if (!petting) return 0;
  if (interrupted || !p.grounded) {
    petting = null;
    return 0;
  }
  const remaining = petting.x - p.x;
  if (Math.abs(remaining) > 1.5 && petting.left === petFrames) {
    p.face = Math.sign(remaining);
    return p.face * 1.5;
  }
  p.face = petting.face;
  petting.left--;
  if (petting.left <= 0) petting = null;
  return 0;
}

function hazardOverlap(x, foot, radius, bodyHeight, left, right, top) {
  return x + radius >= left && x - radius <= right && foot >= top && foot - bodyHeight < ground;
}

function touchesMagmaFlame(x, foot, radius, bodyHeight, ahead = 0) {
  return current.theme === "nightless" && current.rocks.some(([left, width]) => {
    const phase = magmaPhase(left, ahead);
    const center = left + width / 2;
    return phase >= magmaWarning && phase < magmaWarning + magmaBurst
      && hazardOverlap(x, foot, radius, bodyHeight, center - magmaFlameHalfWidth, center + magmaFlameHalfWidth, ground - magmaFlameHeight);
  });
}

function touchesSpiritWave(x, foot, radius, bodyHeight, ahead = 0) {
  const seals = current.spiritSeals;
  if (!seals) return false;
  return seals.some(center => {
    if (silencedSpiritSeals.has(center)) return false;
    const phase = spiritSealPhase(center, ahead);
    if (phase < spiritSealWarning || phase >= spiritSealWarning + spiritSealPulse) return false;
    const reach = spiritWaveReach(phase);
    return [-reach, reach].some(offset => hazardOverlap(x, foot, radius, bodyHeight,
      center + offset - spiritWaveHalfWidth, center + offset + spiritWaveHalfWidth, ground - spiritWaveHeight));
  });
}

function touchesRock(x, foot, radius, bodyHeight) {
  return current.rocks.some(([left, width, h]) => {
    if (current.theme === "bamboo") {
      return bambooStalks.some(([start, end, rise]) => {
        const top = ground - h * rise;
        const inset = width * (end - start) / 2 * Math.max(0, 1 - (foot - top) / 5);
        return hazardOverlap(x, foot, radius, bodyHeight, left + width * start + inset, left + width * end - inset, top);
      });
    }
    const top = ground - h;
    if (foot < top || foot - bodyHeight >= ground) return false;
    const exposure = Math.min(1, (foot - top) / h);
    const inset = width * .28 * (1 - exposure);
    return x + radius >= left + inset && x - radius <= left + width - inset;
  });
}
function burst(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const speed = 1.25 + (i % 4) * .37;
    const life = 16 + i;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - .3,
      color, life, duration: life, shard: i % 4 === 0 });
  }
}
function drawParticles(camera) {
  ctx.save();
  for (const p of particles) {
    const x = p.x - camera;
    const y = p.y;
    ctx.globalAlpha = Math.min(1, p.life / 11) * .8;
    paintLine(p.color, [[x - p.vx * 3, y - p.vy * 3], [x, y]], 1);
    if (p.shard) shape(ctx, p.color, [[x,y-3],[x+2,y],[x,y+3],[x-2,y]]);
    else rect(ctx, p.color, x, y, 2, 1);
    if (p.life > p.duration * .72) rect(ctx, "#fff0d5", x, y, 1, 1);
  }
  ctx.restore();
}
function hitTarget(target, kind, direction, damage = equipped.has("guqin") ? 2 : 1) {
  if (target === trainingPost) {
    target.flinch = 24;
  } else {
    target.hp = Math.max(0, target.hp - damage);
    if (target === boss) refreshBossHealth();
    if (target === sideRoom?.guardian) refreshBossHealth();
    if (target.hp > 0) {
      target.flinch = 12;
      if (target === boss && !target.phaseTwo && target.hp <= bossMaxHealth / 2) {
        boss.phaseTwo = true;
        boss.attacks = [];
        boss.casts = [];
        boss.shift = 78;
        boss.shiftFace = demonTargetFace();
        boss.comboStep = 0;
        boss.timer = 34;
        refreshBossHealth();
        showNotice("İkinci aşama · Kızıl Gölge kılıcını avluya saplıyor.", 109);
      }
      return;
    }
    if (target === boss) {
      boss.alive = false;
      boss.phase = "kneeling";
      boss.timer = 30;
      boss.shift = 0;
      boss.flinch = 0;
      boss.attacks = [];
      boss.casts = [];
      boss.reserveX = 0;
      boss.refill = 0;
      stageVillagers.push(cursedSage);
      mountVillagers(stageVillagers);
      talkButton.hidden = false;
      recordMemory("bossDefeated");
      refreshBossHealth();
      refreshQi();
      bossRemark = 180;
      showCinematicSpeech("Nur", diyaloglar.tasAvlu.nurBossuYenince);
      showCleansingHint();
      return;
    }
    target.alive = false;
    target.fall = enemyFallFrames;
    target.fallDirection = direction;
    target.hitKind = kind;
    if (target === sideRoom?.guardian) {
      guardianDefeated = true;
      target.attacks = [];
      refreshBossHealth();
      recordMemory("xuanwuDefeated");
      showNotice("Xuanwu yenildi. Kabuğundan Suibian çıktı.", 250, { x: suibianX, y: ground });
      return;
    }
    defeated.add(target.id);
    captureSave();
  }
}
function castSpell(p) {
  if (ammo === 0) {
    showNotice(boss?.phase === "active" ? "Avluda yeni cephane belirir. Yakından asanla da vurabilirsin." : "Cephane bitti. Qi topla veya asanla vur.", 115, () => player);
    return;
  }
  if (castCooldown > 0 || pendingShot) return;
  ammo--;
  refreshAmmo();
  castCooldown = 28;
  castPoseFrames = rangedWindup;
  pendingShot = { remaining: rangedWindup, face: p.face, frost: equipped.has("guqin") };
}
function releaseShot(p) {
  if (!pendingShot || --pendingShot.remaining > 0) return;
  const { face, frost } = pendingShot;
  pendingShot = null;
  rangedRelease = { at: time, face };
  const x = p.x + face * 17;
  const y = p.y - 34;
  const [tipX, tipY] = playerSprites.castTip(playerSprites.gearFor(equipped), rangedWindup);
  spells.push({ x, y, vx: face * 6.8, life: 28, frost, visualOffsetX: face * (tipX - 17), visualOffsetY: tipY + 34 });
  burst(p.x + face * tipX, p.y + tipY, frost ? "#baf3ff" : "#ddb0ff");
}
function clearPendingShot() {
  if (pendingShot) {
    pendingShot = null;
    ammo++;
    refreshAmmo();
  }
  rangedRelease = null;
  wardFlash = null;
}
function swingStaff(p) {
  meleeCooldown = meleeRecovery;
  swingDirection = p.face;
  nurAttack = { at: time, face: p.face };
}
function strikeWithStaff(p, targets) {
  impacts.push({ kind: "staff-swing", x: p.x, y: p.y - 27, direction: swingDirection, life: 10 });
  if (!sideRoom && p.y >= ground - 29) {
    const seal = current.spiritSeals?.find(x => {
      const reach = (x - p.x) * swingDirection;
      return reach >= -4 && reach <= 46 && !silencedSpiritSeals.has(x);
    });
    if (seal !== undefined) {
      silencedSpiritSeals.add(seal);
      burst(seal, ground - 5, "#a4e9e3");
      showNotice("Ruh mührü söndü.", 80, { x: seal, y: ground, lift: 40 });
    }
  }
  if (sideRoom?.shadowGrip) {
    releaseShadowGrip(sideRoom);
    burst(p.x, ground - 9, "#bf8bc9");
    showNotice("Gölge eller dağıldı.", 80, () => player);
  }
  const strikeY = p.y - 46;
  const target = targets.filter(target => {
    const reach = (target.x - p.x) * swingDirection;
    return target.alive && !target.flinch && reach >= -3 && reach <= 58
      && Math.abs(strikeY - (ground - target.style.height + 7)) <= 27;
  }).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  if (!target) return;
  hitTarget(target, "staff", swingDirection);
  hitPause = 5;
  hitShake = reduceMotion ? 0 : 13;
  const y = ground - target.style.height + 5;
  impacts.push({ x: target.x, y, direction: swingDirection, life: 32 });
  burst(target.x, y, "#ffdc86");
}

function magicHit(target, x, y, direction, kind = "magic", damage, frost = false) {
  hitTarget(target, kind, direction, damage);
  hitPause = Math.max(hitPause, 3);
  if (!reduceMotion) hitShake = Math.max(hitShake, 9);
  impacts.push({ kind, x, y, life: 24, frost });
  burst(x, y, kind === "chain" ? "#f397b5" : "#dfabfa");
}

function refreshSkills() {
  skillButtons.forEach((button, i) => {
    const locked = i === 0 && !equipped.has("guqin");
    const remaining = Math.ceil(skillTimers[i] / 60);
    const active = i === 1 && wardActive;
    const label = locked ? "Asayı kuşan" : active ? "Etkin" : remaining ? remaining + " sn" : "Hazır";
    const status = button.querySelector("small");
    if (status.textContent === label) return;
    status.textContent = label;
    button.dataset.timer = locked ? "Kilitli" : active || !remaining ? "" : remaining;
    button.setAttribute("aria-disabled", locked || active || remaining ? "true" : "false");
    button.classList.toggle("is-active", active);
  });
}

function drawSkillIcons() {
  const chain = document.getElementById("skill-chain").getContext("2d");
  shape(chain, "#642b62", [[2,13],[6,10],[9,12],[9,15],[5,18],[2,16]]);
  shape(chain, "#87417c", [[17,7],[20,4],[24,5],[25,8],[23,11],[19,11]]);
  shape(chain, "#7c214d", [[14,2],[22,2],[16,10],[23,10],[9,24],[10,16],[4,16]]);
  shape(chain, "#d74d7e", [[14,3],[20,3],[14,11],[20,11],[10,22],[12,14],[6,14]]);
  shape(chain, "#ffccd7", [[14,5],[18,5],[12,12],[17,12],[11,19],[13,13],[9,13]]);
  rect(chain, "#f280a4", 3, 9, 3, 1);
  rect(chain, "#f280a4", 20, 17, 4, 1);
  rect(chain, "#ffd5df", 5, 20, 2, 2);

  const ward = document.getElementById("skill-ward").getContext("2d");
  shape(ward, "#b587d7", [[4,6],[12,3],[21,6],[21,14],[18,20],[12,24],[7,20],[4,14]]);
  shape(ward, "#543377", [[6,7],[12,5],[19,7],[19,14],[16,19],[12,21],[9,19],[6,14]]);
  shape(ward, "#f2b7ef", [[7,12],[11,14],[12,9],[15,14],[19,12],[17,17],[12,19],[8,16]]);
  shape(ward, "#fff0fb", [[9,15],[12,11],[15,15],[12,18]]);
  rect(ward, "#fff2fa", 12, 12, 1, 4);
  rect(ward, "#e9c4ff", 20, 4, 3, 1);

  const dash = document.getElementById("skill-dash").getContext("2d");
  shape(dash, "#52819e", [[4,17],[10,15],[11,11],[15,10],[16,6],[20,4],[23,7],[22,11],[18,15],[14,16],[12,20],[7,21],[3,20]]);
  shape(dash, "#bde6ef", [[5,17],[10,16],[12,11],[16,10],[17,6],[20,5],[22,7],[20,11],[15,14],[13,17],[9,20],[5,19]]);
  rect(dash, "#f1fcf4", 17, 7, 4, 2);
  rect(dash, "#d5f7f7", 2, 9, 7, 1);
  rect(dash, "#8cc8de", 3, 12, 5, 1);
  rect(dash, "#8cc8de", 14, 21, 8, 1);
  shape(dash, "#efffff", [[2,17],[6,14],[12,14],[9,16]]);
  rect(dash, "#efffff", 5, 21, 7, 1);
}

function activateSkill(index) {
  if (mode !== "play" || sageGreeting || portalTravel || sideRoom && sideRoom.theme !== "yiling" || lakeEscort?.phase === "talk"
    || skillTimers[index] || hitPause || (index === 1 && wardActive)) return;
  const p = player;
  if (index === 0) {
    if (!equipped.has("guqin")) {
      showNotice("Yıldırım Zinciri için Kırağı Tacı Asası’nı kuşan.", 100, () => player);
      return;
    }
    const targets = combatTargets();
    let x = p.x;
    let y = p.y - 33;
    let count = 0;
    const hit = new Set();
    while (count < 3) {
      const radius = count ? 132 : 180;
      const target = targets.filter(foe => foe.alive && !foe.flinch && !hit.has(foe) && Math.abs(foe.x - x) <= radius)
        .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (!target) break;
      hit.add(target);
      const hitY = ground - target.style.height * .55;
      lightning.push({ x1: x, y1: y, x2: target.x, y2: hitY, seed: time + count * 12, life: 22 });
      magicHit(target, target.x, hitY, Math.sign(target.x - x) || p.face, "chain");
      x = target.x;
      y = hitY;
      count++;
    }
    if (!count) {
      showNotice("Yıldırım Zinciri için bir hedefe yaklaş.", 100, () => player);
      return;
    }
    castPoseFrames = 12;
    castDirection = Math.sign(x - p.x) || p.face;
    nurSkillAt = time;
  } else if (index === 1) {
    wardActive = true;
    wardAge = 0;
    burst(p.x, p.y - 19, "#d3a5ff");
  } else {
    dashFrames = 14;
    p.vy = 0;
    burst(p.x, p.y - 22, "#c6e9ff");
  }
  if (index !== 1) skillTimers[index] = skillDurations[index];
  refreshSkills();
}
function combatTargets() {
  if (sideRoom?.theme === "yiling") return [sideRoom.guardian];
  if (trainingPost) return [trainingPost];
  return boss ? [boss] : enemies;
}
function patrolCanFollow(enemy, actor) {
  return actor && !actor.platform && actor.y > ground - enemy.style.height
    && actor.x > enemy.left - 22 && actor.x < enemy.right + 22;
}
function updateCombat() {
  if (invulnerable > 0) invulnerable--;
  if (castCooldown > 0) castCooldown--;
  if (castPoseFrames > 0) castPoseFrames--;
  if (meleeCooldown > 0) meleeCooldown--;
  const p = player;
  if (trainingPost?.flinch > 0) trainingPost.flinch--;
  if (boss?.flinch > 0) boss.flinch--;
  if (sideRoom?.guardian?.flinch > 0) sideRoom.guardian.flinch--;
  const targets = combatTargets();
  if (meleeCooldown === 0 && (meleeRequested || held("melee"))) swingStaff(p);
  if (meleeCooldown === meleeRecovery - meleeHitFrame) strikeWithStaff(p, targets);
  const wantsShot = castRequested;
  meleeRequested = false;
  castRequested = false;

  const patrols = sideRoom ? [] : enemies;
  for (const enemy of patrols) {
    if (!enemy.alive) {
      enemy.fall = Math.max(0, enemy.fall - 1);
      continue;
    }
    if (enemy.flinch > 0) {
      enemy.flinch--;
      continue;
    }
    if (enemy.x <= enemy.left) enemy.patrol = 1;
    if (enemy.x >= enemy.right) enemy.patrol = -1;
    let target = patrolCanFollow(enemy, p) ? p : null;
    if (patrolCanFollow(enemy, sageEscort)
      && (!target || Math.abs(sageEscort.x - enemy.x) < Math.abs(target.x - enemy.x))) target = sageEscort;
    enemy.ready = !!target && Math.abs(target.x - enemy.x) < 66;
    const direction = target ? Math.sign(target.x - enemy.x) : enemy.patrol;
    if (direction) enemy.face = direction;
    const speed = target ? enemy.style.chase : enemy.style.pace;
    enemy.x = Math.min(enemy.right, Math.max(enemy.left, enemy.x + direction * speed));
  }

  spells = spells.filter(spell => {
    spell.x += spell.vx;
    if (--spell.life <= 0 || !sideRoom && touchesRock(spell.x, spell.y + 2, 3, 4)) return false;
    const target = targets.find(target => {
      if (!target.alive || target.flinch || Math.abs(spell.x - target.x) >= (target === trainingPost ? 16 : target.style.radius + 2)) return false;
      const y = ground;
      return spell.y > y - target.style.height && spell.y < y;
    });
    if (!target) return true;
    magicHit(target, spell.x, spell.y, Math.sign(spell.vx), "magic", spell.frost ? 2 : 1, spell.frost);
    return false;
  });
  particles = particles.filter(particle => --particle.life > 0);
  impacts = impacts.filter(impact => --impact.life > 0);
  lightning = lightning.filter(arc => --arc.life > 0);
  dashTrail = dashTrail.filter(trace => --trace.life > 0);
  for (const particle of particles) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += .055;
  }

  const hit = invulnerable === 0 && patrols.some(enemy => {
    if (!enemy.alive || enemy.flinch || Math.abs(p.x - enemy.x) >= enemy.style.radius + 6) return false;
    const y = ground;
    return p.y > y - enemy.style.height && p.y - 38 < y;
  });
  if (hit) damagePlayer("Wen savaşçıları üç kez hasar verdi.");
  if (mode === "play") {
    releaseShot(p);
    if (wantsShot) castSpell(p);
  }
}
function damagePlayer(reason) {
  if (invulnerable > 0) return;
  const p = player;
  if (wardActive) {
    wardActive = false;
    skillTimers[1] = skillDurations[1];
    refreshSkills();
    invulnerable = 28;
    const perfect = wardAge <= perfectWardFrames;
    wardFlash = { at: time, perfect, face: p.face };
    if (perfect) {
      ammo++;
      refreshAmmo();
      impacts.push({ kind: "qi", x: p.x, y: p.y - 24, life: 18 });
    }
    burst(p.x, p.y - 21, perfect ? "#fff0bd" : "#e2b0ff");
    showNotice(perfect ? "Tam zamanında kalkan · +1 qi mermisi" : "Kalkan darbeyi engelledi.", 95, () => player);
    return;
  }
  health--;
  nurHurtAt = time;
  refreshHealth();
  burst(p.x, p.y - 22, "#f59fb8");
  if (health === 0) endRun(false, reason);
  else invulnerable = 65;
}
function cueBossAttack(pattern, cycle) {
  const delay = pattern.warning;
  boss.casts.push({ age: 0, kind: pattern.kind, warning: delay, face: boss.casts.length ? null : demonTargetFace() });
  if (pattern.kind === "rain") {
    const center = Math.max(243, Math.min(428, player.x));
    for (const offset of [-18, 18]) boss.attacks.push({ kind: "rain", x: center + offset, delay, life: 13, radius: 13 });
  } else if (pattern.kind === "wave") {
    boss.attacks.push({ kind: "wave", x: boss.x - 27, delay, life: 70, radius: 10 });
  } else {
    const lanes = cycle % 2 === 0 ? [251, 363, 435] : [291, 403];
    for (const x of lanes) boss.attacks.push({ kind: "pillars", x, delay, life: 23, radius: 21 });
  }
}
function enableFightSound() {
  if ((!boss && !["spring", "duet", "yiling", "wind"].includes(sideRoom?.theme)) || !window.AudioContext) return;
  fightAudio ??= new window.AudioContext();
  if (fightAudio.state === "suspended") fightAudio.resume().catch(() => {});
}
function playFightCue(high, low) {
  if (fightAudio?.state !== "running") return;
  const source = fightAudio.createOscillator();
  const gain = fightAudio.createGain();
  const now = fightAudio.currentTime;
  source.type = "triangle";
  source.frequency.setValueAtTime(high, now);
  source.frequency.exponentialRampToValueAtTime(low, now + .15);
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(.085, now + .014);
  gain.gain.exponentialRampToValueAtTime(.0001, now + .19);
  source.connect(gain).connect(fightAudio.destination);
  source.start(now);
  source.stop(now + .2);
}
function scheduleBossAttack() {
  if (boss.phaseTwo) {
    const wave = boss.comboStep % 2 === 1;
    const cycle = Math.floor(boss.comboStep / 2);
    const pattern = bossPatterns[wave ? 1 : cycle % 2 === 0 ? 0 : 2];
    cueBossAttack(pattern, cycle);
    playFightCue(wave ? 210 : 455, wave ? 93 : 220);
    showNotice(wave ? "Alev dalgası · Zıpla" : pattern.name + " · İşaretli alandan çık", 90, { x: boss.x, y: ground, lift: 105 });
    boss.comboStep++;
    boss.timer = wave ? 135 : pattern.warning + 27;
    return;
  }
  const pattern = bossPatterns[boss.pattern % bossPatterns.length];
  const volley = boss.volley || 0;
  if (volley === 0) showNotice(pattern.name, pattern.warning + 30, { x: boss.x, y: ground, lift: 105 });
  cueBossAttack(pattern, Math.floor(boss.pattern / bossPatterns.length));
  boss.volley = (volley + 1) % pattern.volleys;
  if (boss.volley) boss.timer = pattern.interval;
  else {
    boss.pattern++;
    boss.timer = pattern.warning + 95;
  }
}
function updateBossAttacks(foe, left, right, reason) {
  for (const attack of foe.attacks) {
    if (attack.delay > 0) {
      attack.delay--;
      continue;
    }
    if (attack.kind === "wave") attack.x += attack.velocity ?? -4.1;
    if (--attack.life >= (attack.kind === "rain" ? 12 : 22) && attack.kind !== "wave") {
      burst(attack.x, ground - 3, "#ffa564");
    }
    const inLane = attack.x >= left && attack.x <= right && Math.abs(player.x - attack.x) <= attack.radius + 4;
    if (inLane && (attack.kind !== "wave" || player.y > ground - 13)) damagePlayer(reason);
  }
  foe.attacks = foe.attacks.filter(attack => attack.life > 0 && attack.x >= left && attack.x <= right);
}
function landDemon() {
  if (!reduceMotion) hitShake = Math.max(hitShake, 13);
  burst(boss.x - 19, ground - 4, "#ffb26a");
  playFightCue(175, 62);
}

function updateDemonCast() {
  const currentCast = boss.casts[0];
  if (!currentCast) return;
  for (const cast of boss.casts) cast.age++;
  if (currentCast.age === currentCast.warning) landDemon();
  // Rain volleys can overlap their warnings. Let the active cast land before drawing the next.
  const recovery = boss.casts.length > 1 ? 7 : 16;
  if (currentCast.age >= currentCast.warning + recovery) {
    boss.casts.shift();
    const next = boss.casts[0];
    if (next) {
      next.startAge = next.age;
      next.face = demonTargetFace();
    }
  }
}

function updateBoss() {
  const p = player;
  if (boss.phase === "waiting") {
    if (p.x >= 348) {
      boss.phase = "active";
      boss.alive = true;
      refreshBossHealth();
      showNotice("Kızıl Gölge uyandı. Alev işaretlerinden kaç ve karşılık ver.", 130);
    }
    return;
  }
  if (boss.phase === "kneeling") {
    if (boss.timer > 0) boss.timer--;
    return;
  }
  if (boss.phase === "burst") {
    if (--boss.timer === 0) {
      boss.phase = "meditating";
      stageVillagers.push(restingSage);
      mountVillagers(stageVillagers);
      talkButton.hidden = false;
      recordMemory("bossCalmed");
      showNotice("Batu meditasyon yapıyor. Yanına git ve onu Lotus Pier’e davet et [Q].", 600);
    }
    return;
  }
  if (boss.phase !== "active") return;

  if (boss.shift > 0) {
    if (--boss.shift === 48) landDemon();
  } else if (--boss.timer <= 0) scheduleBossAttack();
  updateDemonCast();

  updateBossAttacks(boss, 200, current.length, "Kızıl Gölge’nin alevlerine yakalandın.");
  if (ammo === 0 && !boss.reserveX && ++boss.refill >= 65) {
    boss.reserveX = Math.min(418, Math.max(248, p.x + (p.x > 344 ? -58 : 58)));
  }
  if (boss.reserveX && Math.abs(p.x - boss.reserveX) < 13 && p.y > ground - 22) {
    ammo++;
    refreshAmmo();
    impacts.push({ kind: "qi", x: boss.reserveX, y: ground - 16, life: 18 });
    boss.reserveX = 0;
    boss.refill = 0;
  }
}
function updateLakeEscort() {
  const escort = lakeEscort;
  if (!escort) return false;
  if (escort.phase === "return") {
    escort.x -= 2.25;
    if (escort.x < -26) lakeEscort = null;
    return false;
  }
  if (escort.phase === "follow") {
    const gap = player.x - 33 - escort.x;
    escort.walking = Math.abs(gap) > 1;
    escort.face = escort.walking ? Math.sign(gap) : 1;
    escort.x += escort.face * Math.min(3.5, Math.abs(gap));
    if (player.x < 165 || !player.grounded || Math.abs(gap) > 9) return false;
    escort.phase = "talk";
    escort.face = 1;
    escort.walking = false;
    escort.age = 0;
    escort.page = 0;
    escort.remaining = lakeDialogue[0].frames;
    player.face = -1;
    player.moving = false;
    clearPendingShot();
    dashFrames = 0;
    castPoseFrames = 0;
    meleeCooldown = 0;
    clearInput();
    showSpeech(escort, 0);
    return true;
  }
  escort.age++;
  if (--escort.remaining > 0) return true;
  if (++escort.page < lakeDialogue.length) {
    escort.remaining = lakeDialogue[escort.page].frames;
    showSpeech(escort, escort.page);
    return true;
  }
  conversation = null;
  ui.dialogue.hidden = true;
  escort.phase = "return";
  escort.face = -1;
  escort.walking = true;
  player.face = 1;
  rememberStory(1);
  return false;
}
function step(delta = 1) {
  if (ui.reward.open || ui.journal.open || ui["game-settings"].open) return;
  if (portalTravel) {
    stepPortalTravel(delta);
    return;
  }
  chapterAge += delta;
  time += delta;
  if (hitShake > 0) hitShake--;
  if (bossRemark > 0 && --bossRemark === 0 && !sageGreeting) ui.dialogue.hidden = true;
  if (mode === "arrival") {
    updateArrival(delta);
    return;
  }
  if (mode === "end" && sideRoom?.release && sideRoom.release < festivalEndFrame(sideRoom)) {
    sideRoom.release++;
  }
  if (mode !== "play") return;
  if (tutorialTime > 0 && (tutorialTime -= delta) <= 0) hideTutorial();
  if (returnTalk?.choosing) return;
  if (returnTalk && --returnTalk.left <= 0) resetReturnTalk();
  if (sageGreeting) {
    stepSageGreeting();
    return;
  }
  stepCompanion();
  if (sideRoom) stepSageEscort();
  if (noticeTime > 0 && --noticeTime === 0) ui.notice.hidden = true;
  if (sideRoom) {
    stepSideRoom();
    return;
  }
  if (mistTimer > 0) mistTimer--;
  if (hitPause > 0) {
    hitPause--;
    return;
  }
  tickSkills();
  if (updateLakeEscort()) return;
  const p = player;
  carryMovingPlatforms(p);
  if (greetingTime > 0) greetingTime--;
  const direction = Number(held("right")) - Number(held("left"));
  const dashing = dashFrames > 0;
  const approach = petMovement(p, direction || dashing || jumpBuffer || castRequested || meleeRequested);
  const greetingRabbit = petting && petting.left < petFrames;
  if (greetingRabbit) {
    const elapsed = petFrames - petting.left;
    const inOut = Math.min(1, elapsed / 10, petting.left / 9);
    p.pet = inOut * (.8 + Math.sin(elapsed * .45) * .18);
  } else {
    p.pet = Math.max(0, p.pet - .2);
  }
  if (dashing) {
    if (dashFrames % 3 === 2) dashTrail.push({ x: p.x, y: p.y, face: p.face, life: 17 });
    dashFrames--;
  }
  p.moving = direction !== 0 || dashing || approach !== 0;
  if (direction && !dashing) p.face = direction;
  if (p.grounded) p.grace = 6;
  else p.grace--;
  if (dropRequested && p.platform) {
    p.dropPlatform = p.platform;
    p.platform = null;
    p.grounded = false;
    p.grace = 0;
    p.vy = 1.75;
    jumpBuffer = 0;
  }
  dropRequested = false;
  if (jumpBuffer > 0 && p.grace > 0) {
    p.vy = -6.55;
    p.grounded = false;
    p.grace = 0;
    jumpBuffer = 0;
  } else if (jumpBuffer > 0) {
    jumpBuffer--;
  }

  const leftWall = boss?.phase === "active" ? 218 : 11;
  const sealedGate = current.theme === "nightless" && !outerGateOpen() && p.x <= outerGateX;
  const rightWall = sealedGate ? outerGateX - 10
    : boss && ["waiting", "active"].includes(boss.phase) ? boss.x - 28 : current.length - 13;
  p.x = Math.min(rightWall, Math.max(leftWall, p.x + approach + (dashing ? p.face * 6.7 : direction * 2.62)));
  if (sealedGate && p.x >= rightWall && (ui.notice.hidden || !ui.notice.textContent.startsWith("Taş Avlu kapalı"))) {
    const count = outerSeals.filter(seal => memories.has(seal.memory)).length;
    showNotice("Taş Avlu kapalı · " + count + " / 2 mühür etkin.", 150);
  }
  p.vy = dashing && p.vy >= 0 ? .26 : Math.min(9, p.vy + .31);
  const nextY = p.y + p.vy;
  if (touchesRock(p.x, nextY, 6, 39)) {
    p.y = nextY;
    endRun(false, current.theme === "bamboo" ? "Dikenli bambuya değdin." : current.theme === "nightless" ? "Magma kayasına değdin." : "Ölümcül bir taşa değdin.");
    return;
  }
  p.grounded = false;
  const groundSegment = p.y <= ground && nextY >= ground
    && current.ground.find(([x, w]) => p.x + 4 > x && p.x - 4 < x + w);
  let landingY = groundSegment ? ground : Infinity;
  p.platform = null;
  for (const platform of platforms) {
    if (platform === p.dropPlatform) continue;
    const [x, w, y] = platform;
    if (y < landingY && p.y <= y && nextY >= y && p.x + 4 > x && p.x - 4 < x + w) {
      landingY = y;
      p.platform = platform;
    }
  }
  if (mistTimer > 0 && current.theme === "gusu") {
    for (const platform of mistSteps) {
      const [x, w, y] = platform;
      if (platform !== p.dropPlatform && y < landingY && p.y <= y && nextY >= y && p.x + 4 > x && p.x - 4 < x + w) {
        landingY = y;
        p.platform = platform;
      }
    }
  }
  if (landingY !== Infinity) {
    p.y = landingY;
    p.vy = 0;
    p.grounded = true;
    if (current.theme === "cloud" && groundSegment && landingY === ground
      && p.x > groundSegment[0] + 12 && p.x < groundSegment[0] + groundSegment[1] - 16) {
      checkpoint = groundSegment[0] === 1249 ? cloudPavilion.x : groundSegment[0] + 18;
    }
  } else {
    p.y = nextY;
  }
  if (p.dropPlatform && p.y > p.dropPlatform[2] + 5) p.dropPlatform = null;
  if (p.y > height + 38) {
    fallFromMap();
    return;
  }

  stepSageEscort();
  if (mode !== "play") return;
  updateCombat();
  if (mode !== "play") return;
  if (touchesMagmaFlame(p.x, p.y, 6, 39)) damagePlayer("Magma alevi son canını aldı.");
  if (touchesSpiritWave(p.x, p.y, 6, 39)) damagePlayer("Ruh mührünün qi dalgası son canını aldı.");
  if (mode !== "play") return;
  stepDuelWatch();
  if (boss) updateBoss();
  if (mode !== "play") return;

  if (conversation && (Math.abs(p.x - conversation.npc.x) > talkRadius + 12 || p.y < ground - 82)) {
    conversation = null;
    ui.dialogue.hidden = true;
  }
  if (trainingPost && !practicePrompted && p.x >= trainingPost.x - 66) {
    practicePrompted = true;
    showNotice("Asa vuruşunu dene [E]. Ardından iskele boyunca sağa ilerle.", 280, { x: trainingPost.x, y: ground, lift: 76 });
  }
  const launch = current.theme === "gusu" ? 672 : current.theme === "cloud" ? 850 : 0;
  if (launch && !sideRouteHint && p.grounded && p.y <= ground - 44 && Math.abs(p.x - launch) < 24) {
    sideRouteHint = true;
    showNotice("Yukarıdaki Qi için zıpla ve havadayken Bulut Adımı’nı kullan [3].", 240, () => player);
  }
  current.qi.forEach(([x, y], i) => {
    const key = levelIndex + "/" + i;
    const floatingY = crystalY(x, y);
    if (!collected.has(key) && Math.abs(p.x - x) < 13 && floatingY > p.y - 44 && floatingY < p.y + 4) {
      collected.add(key);
      ammo++;
      if (memories.has("bossDefeated") && !memories.has("bossCalmed")) captureSave();
      impacts.push({ kind: "qi", x, y: floatingY, life: 18 });
      refreshQi();
      refreshAmmo();
      if (current.theme === "gusu" && x === 824) showNotice("Soğuk Pınar · Şelalenin ardındaki qi");
      if (current.theme === "cloud" && x === 1025) showNotice("Bulut Seyirliği · Köprünün üstündeki qi");
    }
  });
  if (mistTimer > 0 && current.theme === "gusu" && mistLetterAvailable() && Math.abs(p.x - 704) < 16 && p.y <= 100) {
    if (memories.has("lan-gift")) recordMemory("letter");
    else memories.add("letter");
    claimReward("lan-gift");
    showNotice("Lan Qiren’in mektubunu ve Gece Mührü Kıyafeti’ni buldun.", 270);
  }

}

function tickSkills() {
  for (let i = 0; i < skillTimers.length; i++) {
    if (skillTimers[i] > 0) skillTimers[i]--;
  }
  refreshSkills();
  if (wardActive) wardAge++;
}

ui.stage.tabIndex = -1;
ui["journey-answer-one"].addEventListener("click", () => answerReturnTalk(0));
ui["journey-answer-two"].addEventListener("click", () => answerReturnTalk(1));
flute.addEventListener("timeupdate", () => {
  const remaining = fluteExcerptSeconds - flute.currentTime;
  if (remaining <= 0) flute.pause();
  else if (remaining < .9) flute.volume = .62 * remaining / .9;
});
ui.start.addEventListener("click", startOpeningCinematic);
ui["journal-button"].addEventListener("click", openJournal);
ui["journal-close"].addEventListener("click", () => ui.journal.close());
ui["journal-prev"].addEventListener("click", () => turnJournalPage(-1));
ui["journal-next"].addEventListener("click", () => turnJournalPage(1));
ui["journal-pages"].addEventListener("touchstart", event => {
  const touch = event.touches[0];
  journalSwipe = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
}, { passive: true });
ui["journal-pages"].addEventListener("touchend", event => {
  if (!journalSwipe) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - journalSwipe.x;
  const dy = touch.clientY - journalSwipe.y;
  journalSwipe = null;
  if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.25) turnJournalPage(dx < 0 ? 1 : -1);
}, { passive: true });
ui["journal-pages"].addEventListener("touchcancel", () => { journalSwipe = null; });
ui.journal.addEventListener("close", () => {
  journalSwipe = null;
  pageTurn?.cancel();
  ui.stage.focus({ preventScroll: true });
});
ui.equipment.addEventListener("click", () => {
  if (mode === "play" && !portalTravel && !sageGreeting && !sideRoom?.release) openReward(Object.keys(rewards).find(id => memories.has(id)));
});
document.querySelectorAll("[data-reward]").forEach(button => {
  button.addEventListener("click", () => openReward(button.dataset.reward));
});
ui["reward-equip"].addEventListener("click", equipReward);
ui["reward-close"].addEventListener("click", () => ui.reward.close());
ui.reward.addEventListener("close", () => ui.stage.focus({ preventScroll: true }));
ui["room-action"].addEventListener("click", useRoomEntrance);
ui["room-music"].addEventListener("click", toggleRoomMusic);
ui["room-task"].addEventListener("click", useRoomTask);
ui["guqin-repeat"].addEventListener("click", () => {
  const phase = sideRoom?.puzzle?.phase;
  startGuqin(phase === "demo" || phase === "input");
});
guqinKeys.forEach((button, note) => button.addEventListener("click", () => pickGuqinNote(note)));
document.querySelectorAll("[data-answer]").forEach(button => {
  button.addEventListener("click", () => answerLesson(Number(button.dataset.answer)));
});
guqin.addEventListener("play", () => { ui["room-music"].textContent = "Guqin’i duraklat"; });
guqin.addEventListener("pause", () => { ui["room-music"].textContent = "Guqin’i çal"; });
savedRun = storedValue(saveKey);
if (!validSave(savedRun)) savedRun = null;
ui.continue.hidden = !savedRun;
ui.continue.addEventListener("click", () => { if (savedRun) restoreRun(savedRun); });
ui["tutorial-toggle"].addEventListener("click", () => {
  if (ui["tutorial-toggle"].getAttribute("aria-expanded") === "true") hideTutorial();
  else showTutorial("controls", Infinity);
});
ui["tutorial-dismiss"].addEventListener("click", () => {
  hideTutorial();
  (mode === "play" ? ui.stage : ui["tutorial-toggle"]).focus({ preventScroll: true });
});
ui["settings-button"].addEventListener("click", () => {
  clearInput();
  if (!portalTravel) ui["game-settings"].showModal();
});
ui["game-settings"].addEventListener("close", () => {
  if (mode === "play") ui.stage.focus({ preventScroll: true });
});
assist = storedValue(assistKey) === true;
ui.assist.checked = assist;
ui.assist.addEventListener("change", () => {
  assist = ui.assist.checked;
  refreshPlatforms();
  writeValue(assistKey, assist);
  if (!ui.cover.hidden || ui["game-settings"].open) return;
  ui.stage.focus({ preventScroll: true });
});
ui.replay.addEventListener("click", startOpeningCinematic);
ui.retry.addEventListener("click", retry);
skillButtons.forEach((button, index) => {
  button.addEventListener("click", () => {
    enableFightSound();
    activateSkill(index);
    ui.stage.focus({ preventScroll: true });
  });
});
window.addEventListener("keydown", event => {
  if (ui["game-settings"].open) return;
  if (returnTalk?.choosing) {
    if (event.code === "Digit1" || event.code === "Digit2") {
      event.preventDefault();
      answerReturnTalk(Number(event.code.at(-1)) - 1);
    }
    return;
  }
  if (ui.journal.open) {
    if (["KeyJ", "ArrowLeft", "ArrowRight"].includes(event.code)) {
      event.preventDefault();
      if (event.code === "KeyJ") {
        if (!event.repeat) ui.journal.close();
      } else turnJournalPage(event.code === "ArrowLeft" ? -1 : 1);
    }
    return;
  }
  if (mode !== "play" || portalTravel || ui.reward.open || sideRoom?.release || sageGreeting) return;
  if (sideRoom?.vision) return;
  if (event.code === "KeyJ" && !event.repeat) {
    event.preventDefault();
    openJournal();
    return;
  }
  const skillKey = /^(?:Digit|Numpad)([1-3])$/.exec(event.code);
  const action = keyActions[event.code];
  if (action === "melee" && activeEntrance()) {
    event.preventDefault();
    if (!event.repeat) useRoomEntrance();
    return;
  }
  if (sideRoom) {
    const yiling = sideRoom.theme === "yiling";
    if (sideRoom && !event.repeat && (!yiling && skillKey || action === "talk")) {
      event.preventDefault();
      if (skillKey && sideRoom.theme === "classroom") answerLesson(Number(skillKey[1]) - 1);
      else if (skillKey) pickGuqinNote(Number(skillKey[1]) - 1);
      else useRoomTask();
      return;
    }
    if (action === "jump" && sideRoom?.theme === "escape" && !event.repeat) {
      event.preventDefault();
      jumpBuffer = 7;
      return;
    }
    if (!yiling && action !== "left" && action !== "right") return;
  }
  if (skillKey || keyActions[event.code]) enableFightSound();
  if (lakeEscort?.phase === "talk") {
    if (keyActions[event.code] || skillKey) event.preventDefault();
    return;
  }
  if (skillKey) {
    event.preventDefault();
    if (!event.repeat) activateSkill(Number(skillKey[1]) - 1);
    return;
  }
  if (!keyActions[event.code]) return;
  if (event.code === "Space" && event.target?.closest?.("[data-villager], [data-skill], #tutorial-toggle, #tutorial-dismiss, #settings-button")) return;
  event.preventDefault();
  keys.add(event.code);
  if (keyActions[event.code] === "jump" && !event.repeat) jumpBuffer = 7;
  if (keyActions[event.code] === "cast" && !event.repeat) castRequested = true;
  if (keyActions[event.code] === "melee" && !event.repeat) meleeRequested = true;
  if (keyActions[event.code] === "drop" && !event.repeat) dropRequested = true;
  if (keyActions[event.code] === "talk" && !event.repeat) talkToNearby();
});
window.addEventListener("keyup", event => keys.delete(event.code));
window.addEventListener("blur", clearInput);
document.addEventListener("visibilitychange", () => {
  previous = 0;
  if (document.hidden) clearInput();
  else draw();
});
touchButtons.forEach(button => {
  button.addEventListener("pointerdown", event => {
    if (returnTalk?.choosing || mode !== "play" || portalTravel || ui.reward.open || ui.journal.open || sideRoom?.release || sideRoom?.vision || sageGreeting || lakeEscort?.phase === "talk" || event.button !== 0) return;
    if (button.dataset.action === "melee" && activeEntrance()) {
      event.preventDefault();
      useRoomEntrance();
      return;
    }
    if (sideRoom && !button.hidden && button.dataset.action === "talk") {
      event.preventDefault();
      useRoomTask();
      return;
    }
    if (sideRoom && sideRoom.theme !== "yiling" && button.dataset.action !== "left" && button.dataset.action !== "right"
      && !(sideRoom.theme === "escape" && button.dataset.action === "jump")) return;
    enableFightSound();
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button.dataset.action);
    button.classList.add("is-held");
    if (button.dataset.action === "jump") jumpBuffer = 7;
    if (button.dataset.action === "cast") castRequested = true;
    if (button.dataset.action === "melee") meleeRequested = true;
    if (button.dataset.action === "drop") dropRequested = true;
    if (button.dataset.action === "talk") talkToNearby();
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, event => {
      pointers.delete(event.pointerId);
      button.classList.toggle("is-held", [...pointers.values()].includes(button.dataset.action));
    });
  }
});

new ResizeObserver(() => {
  stageWidth = ui.stage.clientWidth;
  const ratio = ui.stage.clientWidth / ui.stage.clientHeight;
  const width = Math.max(210, Math.min(590, Math.round(height * ratio)));
  if (canvas.width !== width) {
    canvas.width = width;
    ctx.imageSmoothingEnabled = false;
  }
  draw();
}).observe(ui.stage);

function drawSagePortrait() {
  const portrait = sage.getContext("2d");
  portrait.clearRect(0, 0, sage.width, sage.height);
  ellipse(portrait, "#593769", 27, 27, 25, 25);
  ellipse(portrait, "#714c80", 27, 26, 22, 22);
  actor(portrait, 27, 50, { wise: true, meditating: true, armored: memories.has("rescued"), showStaff: false });
}
drawSkillIcons();
overhaulSprites.ready.then(() => {
  for (const [id, name, scale] of [["skill-chain", "lightning_origin", .57], ["skill-ward", "ward_active", .55], ["skill-dash", "dash_trail", .48]]) {
    const icon = document.getElementById(id).getContext("2d");
    const layer = document.createElement("canvas");
    layer.width = layer.height = 26;
    if (!overhaulSprites.draw(layer.getContext("2d"), name, 13, 13, { scale, step: 0 })) continue;
    icon.clearRect(0, 0, 26, 26);
    icon.drawImage(layer, 0, 0);
  }
});

let previous = 0;
let accumulator = 0;
function frame(timestamp) {
  const elapsed = previous ? timestamp - previous : 0;
  previous = timestamp;
  if (document.hidden) {
    accumulator = 0;
    requestAnimationFrame(frame);
    return;
  }
  let redraw = mode === "arrival" || !!portalTravel;
  if (portalTravel) {
    accumulator = 0;
    step(Math.min(elapsed, 250) * 60 / 1000);
  } else if (mode === "arrival") {
    accumulator = 0;
    step(elapsed * 60 / 1000);
  } else if (ui.reward.open || ui.journal.open || ui["game-settings"].open) {
    accumulator = 0;
  } else if (mode === "lost") {
    accumulator = 0;
    const defeatDuration = Math.max(nurDefeatDuration, playerSprites.duration(playerSprites.gearFor(equipped), "defeat"));
    if (nurDefeatFrames > 0 && nurDefeatFrames < defeatDuration) {
      nurDefeatFrames = Math.min(defeatDuration, nurDefeatFrames + Math.min(elapsed, 50) * 60 / 1000);
      draw();
    }
  } else {
    accumulator += Math.min(elapsed, 50);
    while (accumulator + frameTimestampSlack >= physicsFrameMs) {
      redraw = true;
      const previousPlayer = player;
      const wasGrounded = player.grounded;
      step();
      if (player === previousPlayer && !wasGrounded && player.grounded) {
        player.landedAt = time;
        player.landedX = player.x;
      }
      accumulator -= physicsFrameMs;
    }
  }
  if (mode !== "lost" && redraw && openingCinematic.hidden) draw();
  requestAnimationFrame(frame);
}
spawn(checkpoint);
requestAnimationFrame(frame);
