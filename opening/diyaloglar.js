"use strict";

// Ruhani Yolculuk · Düzenlenebilir karakter konuşmaları
// Çift tırnakların içindeki metni değiştir. Mevcut satır sayısı ve sırası sahneyle eşleşir.
// Oyun replikleri burada yazıldığı gibi gösterir.
// Seçimli sahnelerde replies Nur’un seçenekleri, answers Batu’nun aynı sıradaki cevaplarıdır.
// Derslerde correct doğru seçeneğin sırasıdır: ilk seçenek 0, ikinci 1, üçüncü 2.

const diyaloglar = {
  // Lotus Pier · İlk ziyaret ve dönüş görevleri
  lotusPier: {
    // İlk satır Nur’a, ikinci satır Jiang Fengmian’a ait.
    jiangFengmian: [
      "Selam, Reis Jiang. Yolculuğa çıkmadan önce Lotus Pier’e uğradım.",
      "Hoş geldin, Nur. Önce iskelede asanı dene. Hazır olunca doğuya doğru ilerle. Kurtarmak istediğin kişi o tarafta"
    ],
    jiangYanli: [
      "Hoş geldin! Yolun uzunsa bir kâse lotus kökü çorbası yemelisin.",
      "Şu iki ahşap basamağı görüyorsun ya? İlk qi parçası üstteki basamağın üzerinde. Qi parçacıkları senin büyün için gerekli hepsini harcamamaya dikkat et."
    ],
    weiWuxian: [
      "Bu Chenqing. Bir ezgi dinlemek ister misin? Hayranı çoktur. Sonra asanı saman adamda denersin.",
      "Cephaneni saklamak istersen yakında asayı kullan. Ben olsam önce kuklada denerdim."
    ],
    wenNing: [
      "Selam. Ben Wen Ning.",
      "Ablam Wen Qing, Gusu’daki akademi avlusunda olmalı. Yolun düşerse ona selam söyle. Ben de birazdan oralarda olacağım."
    ],
    jiangCheng: [
      "Fenerli Göl’ü geçip Bambu Ormanı’na ulaşabilirsin. Küçük bir uyarı taşlara dikkat et ve kardeşime çok aldırma.",
      "Platformdan aşağı inmek için S’ye bas."
    ],
    suibianIade: "Nur bu Suibian!, onu Xuanwu’dan çıkarıp bana getirdiğine inanamıyorum. Çok teşekkür ederim.",
    suibianDonusteIade: "Batu’yu sağ salim getirdin, üstüne Suibian’ı da buldun! İkinize birden nasıl teşekkür edeceğimi bilemedim.",
    iskeleDostlari: "Batu’yu sağ salim getirdiğinize sevindik! Bu mektubu da bekliyorduk. Ona bir cevap yazdık, sizin için de bu gece bir kayık ayıracağız."
  },
  // Batu kurtarıldıktan sonra · Dönüş yolundaki karşılaşmalar
  donusKarsilamalari: {
    fenerliGolWeiWuxian: "Batu! Ayak sesinizi duyunca birinizin yine başı derde girdi sandım. İkinizi de sapasağlam görmek iyi geldi. Ben de birazdan iskeleye geçerim.",
    akademi: {
      wangji: "Döndünüz. Batu’nun yanınızda olduğunu görmek güzel. İsterseniz avluda biraz soluklanın.",
      qiren: "Batu, ayağa kalktığını görmek beni memnun etti. Nur, iyi iş çıkardın. Şimdi ikiniz de biraz dinlenin.",
      qirenDavet: "Dönmeden önce isterseniz Büyük Akademi’ye uğrayın. Kapımız size açık.",
      xichen: "İkinizi yan yana görünce içim rahatladı. Batu, Nur’un seni ararken yolu ne kadar uzattığını bir gün kendisinden dinle.",
      qing: "Batu, rengin yerine gelmiş. Seni böyle görmek güzel. Nur, ikiniz de yorulduğunuzu itiraf edene kadar burada bekleyecek miyim?",
      qingGorev: "Bir iyilik daha isteyeceğim. Wen Ning hâlâ Yiling’deki tılsımla uğraşıyor. Gücünüz varsa Mezar Tepeleri’nde ona uğrayın.",
      qingTamamlandi: "Wen Ning de güvende, Batu da yanımızda. Bugün duyduğum iki iyi haberi sonunda bir araya getirebildim.",
      huaisang: "Batu! İyi olduğuna öyle sevindim ki yelpazemi nereye koyduğumu unuttum. Nur, bütün avlunun bunu duyması için beş dakika yeter.",
      rabbit: "Tavşan önce Nur’un elini kokluyor, sonra Batu’nun çizmesine sokulup orada kalıyor."
    },
    buyukAkademi: {
      ogrenciler: [
        "Batu’nun döndüğünü görünce bütün sıra ayağa kalktı. Hocamız bu kez kimseyi yerine oturtmadı.",
        "Batu da gelmiş! Lotus Pier’e dönecek iki kişiyi bir arada görmek içimi açtı.",
        "Batu, seni iyi görmek güzel. Nur’un tek başına çıktığı yoldan ikinizin dönmesi bugün duyduğum en iyi haber."
      ],
      ogrenciMektupRica: "Dönüşte iskeleye uğrarsanız dostlarıma şu mektubu verir misiniz?",
      ogrenciMektupHatirlatma: "İskeledeki iki dostuma ikinizden de selam söyleyin. Mektubu onlara emanet edebilirsiniz.",
      ogrenciMektupCevabi: "Cevabı getirmişsiniz! Batu, sen de eve dönüyorsun ya, bugün Gusu’da kalmak biraz daha kolay geldi.",
      lanQirenDersleri: [
        { lecture: "İkinizi de burada görmek güzel. Gece dönen bir yolcu başkalarını uyandırmadan dinlenmeye çekilir.",
          question: "Gece yurda döndüğümüzde ötekilerin uykusuna nasıl saygı gösteririz?",
          options: ["Sessizce odamıza geçeriz", "Arkadaşlarımıza sesleniriz", "Avluda koşarız"], correct: 0,
          recap: "Gece dönenler sessizce dinlenmeye çekilir." },
        { lecture: "Sevinçli bir haber, Gusu’da içki kuralını değiştirmez. Kutlamak için çay da yeter.",
          question: "Bir dönüşü kutlarken Bulut Konakları’nda hangi kural geçerli?",
          options: ["Kutlamada içki içilebilir", "İçkiye izin verilmez", "Yalnız konuklar içebilir"], correct: 1,
          recap: "Kutlamalarda da içki içilmez." },
        { lecture: "Batu, arkadaşlarına kavuşmak için acele etmene gerek yok. Koridorlarda yürüyerek ilerleriz.",
          question: "Birini karşılamaya giderken bile akademi koridorunda nasıl ilerleriz?",
          options: ["Koşarız", "Adımları atlayarak sıçrarız", "Sakin adımlarla yürürüz"], correct: 2,
          recap: "Koridorlarda sakin adımlarla yürürüz." }
      ],
      dersiYenidenDinle: "Dönmeden önce dersi bir kez daha dinleyebilirsiniz.",
      derseDevam: "Geri geldiniz. Biraz önce bıraktığımız yerden sürdürelim.",
      yanlisYanit: "Nur, bu sefer bir kez daha düşün.",
      dogruYanit: "Evet, tam olarak öyle.",
      dersSonu: "Dönüş yolunda ikinize de kolaylık dilerim."
    },
    cati: [
      ["Wei Wuxian", "Batu! Sonunda aynı çatıya sağ salim çıktık. Senin için de bir fincan ayırmıştım."],
      ["Lan Zhan", "Tekrar aramızda olmana sevindim. Biraz burada kalın."],
      ["Wei Wuxian", "Nur, sana güveniyordum. Yine de ikinizi yan yana görünce içtiğim çayın tadı değişti."]
    ],
    sogukPinarVeAyBahcesi: {
      lanYi: "Batu’nun ruhu yeniden sakin. Sizi birlikte görmek güzel. Şimdi beş notayı dinleyin ve ışıkların sırasına dikkat edin.",
      lanZhan: "Batu da yanınızda. Lan Yi’nin bıraktığı beş notayı bu dönüş için birlikte çalalım.",
      weiWuxian: "Bu ezgiyi bu kez iyi bir haberle bitirelim. Hoş geldin, Batu."
    },
    mezarTepeleri: {
      karsilama: "Batu da gelmiş! İkinizi bir arada görmek içimi rahatlattı.",
      bekci: "Kuru ağacın ötesindeki tılsımı bekçi tutuyor. Oraya gidecekseniz birbirinizi gözden ayırmayın.",
      muhurOncesi: "Batu’nun kurtulduğuna hepimiz sevindik. Buradaki tılsımı da birlikte yatıştırabilirsek rahat bir gece geçireceğiz.",
      muhurSonrasi: "Mühür tuttu! İkiniz dönünce bu tepenin havası bile değişti. Can kapasiten +1.",
      ning: "Önce Batu’nun iyi haberini aldık, şimdi de mühür tuttu. Bugün size iki kez teşekkür borçluyum.",
      nine: "Batu, seni ayakta gördüm ya, bu akşam ateşi daha uzun yakacağım. Üşürseniz yanımıza oturun.",
      sifaci: "Dönüşünüze sevindim. İkinize de yol için taze ot ayırdım, kokusu insanın içini açıyor."
    }
  },
  // Fenerli Göl · Wei Wuxian ve bulut düğümü
  fenerliGol: {
    weiWuxianLanZhaniSoruyor: [
      "Nur, bir dakika! Sana bir şey soracaktım.",
      "Gusu’da Lan Zhan’ı görürsen, güvende olup olmadığını bana söyler misin? Biraz kaçıngan bağlandım.",
      "Ben Lotus Pier’e dönüyorum. Yapmam gerekenler var. Senin yolun açık olsun."
    ],
    nurHaberleDonuyor: [
      "Merak etme Lan Zhan güvende. Sana bu bulut düğümünü gönderdi.",
      "Demek iyiymiş. Bunca yolu dönüp haber verdiğin için sağ ol. Umarım başını ağrıtmamışımdır birazdan onu görmeye gideceğim. Düğümü'de yanımda taşıyacağım."
    ],
    nurLanZhanaSoruyor: [
      "Wei Ying senin için çok endişelendi. Güvende olup olmadığını öğrenmem için beni yolladı.",
      "Hmph. Teşekkür ederim Nur. İyiyim kendi başımın çaresine bakabilirim. Bu bulut düğümünü Wei Ying'e ver. İçini biraz rahatlatsın. Eski yoldan, sola dönerek gidebilirsin."
    ]
  },
  // Gusu · Akademi avlusu
  akademiAvlusu: {
    lanZhan: [
      "Bulut Konakları’nda seni görmek çok güzel. Avluda istediğin kadar dinlenebilirsin.",
      "Tavşanların yanına sessizce yaklaşmanı tavsiye ederim. En çok dut ağaçlarının dibinde oyalanırlar."
    ],
    lanQiren: [
      "Hoşgeldin Nur. Ders birazdan başlayacak. İstersen katılabilirsin. Önce zihnini sakinleştir, sonra tekniğini geliştir.",
      "Doğu yolunda Qishan Wen devriyeleri var. Kendini ve kalkanını ilk darbeye hazır tut."
    ],
    lanXichen: [
      "Kardeşim az konuşan biridir. Seni avluya davet ettiyse burada hoş karşılandığını bilmelisin.",
      "Bulut Köprüsü’ne giderken çanları takip et. Hiçbir şeyi gözden kaçırma. Yolun açık olsun."
    ],
    wenQing: [
      "Merhaba Nur, ben Wen Qing. Bu avluda herkes için şifalı otları kurutuyorum.",
      "Wen Ning Yiling’de huzursuz bir tılsım buldu. Benim için ona yardım edebilir misin? Ayrılan patikadan ona ulaşabilirsin.",
      "Wen Ning’i görmene çok sevindim. Wei Wuxian'ın yanında biraz işi vardı."
    ],
    nieHuaisang: [
      "Lan hocanın ciddiyetine bakma. Şu tavşanları görse onun bile yüzü yumuşar.",
      "Ben yelpazemi aldım. Sen de asanı unutma, köprüde rüzgâr çok sert esiyor."
    ],
    tavsanlar: [
      "Elini uzatınca tavşan başını kaldırıp avucuna sokuluyor."
    ],
    wenQingMuhurSonrasi: "Wen Ning’den iyi haber getirdin. Mührü birlikte kapattığınızı bilmek içimi rahatlattı.",
    lanQirenDavet: "Avlunun sonundaki Büyük Akademi’ye gelmelisin."
  },
  // Gusu · Büyük Akademi, öğrenciler ve Lan Qiren’in dersi
  buyukAkademi: {
    // Sırasıyla Gusu öğrencisi, Yunmengli öğrenci ve misafir öğrenci.
    ogrenciler: [
      "Gusu kuralları çok sıkıcı. Hepsini yazarken fırçam bile uyukluyor.",
      "Biz Yunmeng'te agalarla alkol içiyorduk. Ailem beni zorla buraya gönderdi lütfen bana yardım et",
      "Aynı kuralları tekrar tekrar yazıyoruz. En uzun ders de hep bu oluyor."
    ],
    lanQirenDersleri: [
      {
        lecture: "Gusu’da gece sessiz olunur. Başkalarının dinlenmesine saygı gösterilir.",
        question: "Gusu’da gece nasıl davranmalıyız?",
        options: [
          "Sessiz olmalıyız",
          "Sesli konuşmalıyız",
          "Avluda koşmalıyız"
        ],
        correct: 0,
        recap: "Geceleri sessiz oluruz."
      },
      {
        lecture: "Bulut Konakları’nda içki içilmez. Herkes davranışlarından sorumludur.",
        question: "Bulut Konakları’nda içkiyle ilgili kural nedir?",
        options: [
          "Yalnız gece içilir",
          "İçki içilmez",
          "Misafirler için serbesttir"
        ],
        correct: 1,
        recap: "Bulut Konakları’nda içki içilmez."
      },
      {
        lecture: "Koridorlarda koşulmaz. Disiplin, en küçük adımla başlar.",
        question: "Akademinin koridorlarında nasıl ilerlemeliyiz?",
        options: [
          "Koşarak",
          "Zıplayarak",
          "Yürüyerek"
        ],
        correct: 2,
        recap: "Koridorlarda yürürüz."
      }
    ],
    dersiYenidenDinle: "Dersi yeniden dinleyebilirsin.",
    derseDevam: "Kaldığımız yerden devam edelim.",
    yanlisYanit: "Nur, anlattığım kuralları hatırla.",
    dogruYanit: "Doğru,Tebrikler.",
    dersSonu: "Bugünkü dersi tamamladın.",
    ogrenciMektupRica: "Bu mektubu Lotus Pier’de iskelede bekleyen dostlarıma verir misin?",
    ogrenciMektupHatirlatma: "Mektubu iskeledeki iki dosta ver. Adımı söyler söylemez beni hatırlarlar.",
    ogrenciMektupCevabi: "Cevap geldi mi? Sağ ol. Ders bitince Lotus Pier’e birlikte dönelim."
  },
  // Gusu · Soğuk Pınar Mağarası ve Ay Bahçesi
  sogukPinarVeAyBahcesi: {
    lanYi: "Nur, beş notayı dinle ve parlayan telleri sırayla izle.",
    lanZhan: "Nur, Lan Yi’nin beş notasını hatırlıyor musun?",
    weiWuxian: "Bu ezgiyi bir daha çalalım. Bu geceyi defterine yazmalısın, olur mu?"
  },
  // Gusu · Ay ışığında çatı
  cati: {
    konusma: [
      [
        "Wei Wuxian",
        "Gel, sen de otur. Sana da bir fincan pirinç şarabı ayırdık."
      ],
      [
        "Lan Zhan",
        "Bize yardım ettiğin için teşekkür ederiz."
      ],
      [
        "Wei Wuxian",
        "Umarım sen de onu lanetten kurtarabilirsin"
      ]
    ]
  },
  // Yiling · Mezar Tepeleri
  mezarTepeleri: {
    wenNingTesekkur: "Senin sayende mühür tuttu. Teşekkür ederim.",
    wenNineTesekkur: "Bu gece gönül rahatlığıyla uyuyabiliriz. Sağ ol, Nur.",
    wenSifacisiTesekkur: "Artık buraya çekinmeden şifalı ot toplamaya gelebiliriz. Teşekkür ederiz.",
    wenNingKarsilama: "Seni bekliyorduk. Kuru ağacın ötesinde tılsımı koruyan bir bekçi var.",
    wenNingMuhurOncesi: "Wen Ning’le birlikte seni bekliyorduk. Dikkatli ol.",
    wenNingMuhurSonrasi: "Mühür tuttu! Bizi yalnız bırakmadığın için teşekkür ederim. Can kapasiten +1."
  },
  // Nightless City · Taş Avlu
  tasAvlu: {
    nurBossuYenince: "Erkek değil mi abi? Hepsi aynı.",
    nurBatuyaDavet: "Batu, benimle Lotus Pier’e gelir misin?",
    batuSarilma: "Beni o lanetten kurtardığın için teşekkür ederim. İyi ki geldin. Sensiz her şey çok karanlıktı.",
    batuSarilmaDevam: "Biraz daha böyle kalabilir miyiz?, Sonra Lotus Pier’e birlikte döneriz.",
    batuDonusKarari: "Şimdi birlikte Lotus Pier’e dönelim. Dönüş yolundaki tehlikeleri bana bırakabilirsin!"
  },
  // Batu · Dönüş yolu ve seçimli sohbetler
  batuDonusYolu: {
    bambuOrmani: {
      text: "Bambuların sesi beni eskiden yalnız hissettirirdi. Sen yanımdayken burada biraz daha kalmayı sıkıntı etmiyorum.",
      replies: [
        "Birlikte kalalım.",
        "SIÇ SDKJFHASDKJFHSDKJFASDKFSDGFKHAJD."
      ],
      answers: [
        "O zaman acele etmeyelim. Bu anı hep hatırlayacağım.",
        "utandm ondan böyle bi seçenek koydm inş gülmüşsndür btw izliyo olcam."
      ]
    },
    gusuSelalesi: {
      text: "Şelalenin altında sana bir şey söylemek istedim. Seni yeniden gördüğüm an, seni asla bırakmamam gerektiğini anladım. Seni gerçekten çok özlemişim.",
      replies: [
        "Ben de seni bulmak için geldim.",
        "e ztn."
      ],
      answers: [
        "Şimdi omuz omuza, aynı yolda yan yana yürüyoruz önemli olan bu.",
        "Bunu sana her fırsatta yeniden söyleyeceğim."
      ]
    },
    bulutKoprusu: {
      text: "Bir zamanlar yükseklikte gözlerimi kapatırdım. Şimdi korktuğumda sana bakıyorum.",
      replies: [
        "Birlikte geçeriz.",
        "İstersen biraz duralım."
      ],
      answers: [
        "Birlikte geçeriz, Elini bırakmayacağım.",
        "İyi ki durmayı da biliyoruz. Biraz daha yanımda kal."
      ]
    },
    aniyiAnma: "Bu anı hiçbir zaman unutmayacağım, Her zaman aklımda.",
    taciKusaninca: "İşte böyle, O taç en başından beri sana aitti Queen loveyou.",
    muhurdeBekleme: "Ben bu mühürde beklerim, Sen soldaki mührün üstüne çık.",
    muhurdenDonus: "Yeniden yanındayım.",
    xiaoVeXueMektup: "Batu’nun kurtulduğunu duyduk. Nur, onu geri getirdin, bize de kılıçları bırakabileceğimizi hatırlattın. Sizin için teşekkür mektubu yazdık. İçinde senin için bir hediye var.",
    xiaoVeXueTacSonrasi: "Batu’nun sizinle eve döndüğüne sevindik, Nur. Taç sende kalsın. Bugün kılıçlarımızı bıraktığımız günü bize hatırlatsın."
  },
  // Gusu · Ay Sığınağı
  aySiginagi: {
    meditasyonaBaslama: "Biraz burada dinlenelim. Nefesini duyabiliyorum. Üstelik çakralarımız da açılıyor.",
    meditasyonBitisi: "Nefesinin sesine hayatım boyunca aşık kalacağım."
  },
  // Bulut Köprüsü · Rüzgâr Çanları ve Cansu
  ruzgarCanlari: {
    nurKardesiniTaniyor: "Cansu? Benim kayıp kardeşim! Seni her yerde aradım. Nerelerdeydin?",
    cansuKavusma: "Abla! Ben de seni çok özledim. Bir anda ipad'imin içine çekildim ve burda sıkıştım. Üç çanı çalıp beni kurtardığınız için ikinize de teşekkür ederim.",
    cansuSonrakiKarsilasma: "Beni bulduğun için sağ ol, Abla. Lotus Pier’de görüşürüz."
  },
  // Lotus Pier · Fener gecesi
  fenerGecesi: {
    jiangFengmian: "Hoş geldiniz. Batu, seni yeniden bu iskelede görmek beni sevindirdi. Nur, döndüğünüzü görünce fenerleri yakmalarını söyledim.",
    jiangYanli: "İkiniz de geldiniz! Çorba hâlâ sıcak. Bir fener de ayırdım, ama önce kâselerinizi bitirin.",
    weiWuxianDuet: "Batu evine dönmüşken Gusu’nun ezgisini bir daha çalmanın tam sırası. Lan Zhan’la sahildeyiz, ikiniz de gelin.",
    weiWuxian: "İşte geldiniz! Batu, Nur seni getirmeseydi onu aramaya çıkacaktım. Neyse ki bu gece tek yolculuğumuz iskeleye kadar.",
    wenNingYiling: "Mezar Tepeleri’nden beri ikinize teşekkür etmek istiyordum. Batu’yu yanınızda görünce onun için de bir fener hazırladım.",
    wenNing: "Batu’nun kurtulduğuna ablam da çok sevindi. Lotus çiçeklerinin arasına ikiniz için bir fener bıraktım.",
    jiangCheng: "İkiniz de dönmüşsünüz. İyi. Son feneri iskelenin ucundaki terasa koydum. Acele etmeyin, sizi bekler.",
    lanZhan: "Batu, geri dönmene sevindim. Gusu’da çaldığımız ezgiyi bu gece sizin için çalacağız.",
    wenQing: "İskeleye kadar yürüyebildiğine göre iyileşiyorsun, Batu. Nur, bu feneri ikiniz birlikte yakın.",
    batuTerasta: "Gel, Dilek tutmayı unutma. Son feneri birlikte bırakalım.",
    batuKayikta: "Dilek tutmayı unutma!"
  },
  // Bulunan mektuplar
  mektuplar: {
    lanQiren: "Lan Qiren’in mektubu · “Nur, sis yolundaki mektubu bulduğun için teşekkür ederim. Bu giysi yolculuğunda sana eşlik etsin.”",
    baris: "Xiao Xingchen ve Xue Yang’ın mektubu · “Bize barışa giden yolu gösterdiğin için teşekkür ederiz, Nur.” Zarfın içinden yakut işlemeli ince bir gümüş taç çıktı."
  },
  // Final · Doğum günü mesajı ve ek replik
  final: {
    dogumGunuMesaji: "İyyyiiikkiii doğğğdduunnn bebbeggiimmm, iyii kii varsınnnn. İyi ki yanımdasın seni çok seviyorum ve her zaman sevmeye de devam edicem. Ne olursa olsun umarım bütün hayatın boyunca her şey senin için en iyisi ne ise ona göre şekillenir. Tüm bu zamanda da elimden ne gelirse yanında kalıp seni destekleyebilmek için can atıyorum. Umarım oynarken çok keyif almışsındır, çünkü ben yaparken çok eğlendim yaptığım ilk oyunu da sana adamak benim için gerçekten çok önemli umarım beğenmişsindir VE UMARIM İLERİDE DE DÖNÜP OYNAYABİLİCEĞİN Bİ ŞEY YAPABİLMİŞİMDİR.Bu oyundaki her piksel sana hediyem ekranda gördüğün her şey farkettiğin her detay her şeyi senin için yaptım pls eğlenmiş ol. Bütün dünyadaki her şeyi hakediyosun bütün iyilikleri, bütün eğlenceyi, bütün aşkı ve bütünnnn güzel kıyafetleri her şeyi hakediyosun ummarıımm bütün indirimleri de yakalarsın moda ikonum benim ily so mucchhh ♡♡♡♡♡ ♡♡♡ ",
    batuEzgiHatirasi: "Batu gülümsedi. “Nur, Lan Yi’nin ezgisi hâlâ seninle. Onu bu yolculuğun hatırası olarak her zaman sakla.”"
  }
};
