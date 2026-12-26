# AeroSim 0.9

Airbus A320-ni seçib “Uçuşa başla” düyməsinə bas. Brifinqdə “3D baxış” ilə modeli gün işığında nəzərdən keçir. Siçanı basılı tutub sürüşdürərək kameranı döndər, çarxla və ya +/− ilə məsafəni dəyiş. 360° avtomatik fırlanmanı açıb bağlayır. “Geri” və ya Esc ilə brifinqə qayıt.

Anqarda Cessna 172 və ya Airbus A320 seç. Qafqaz vadisi xəyali məkandır. Sadələşdirilmiş model oyun üçündür və real uçuş təliminə uyğun deyil.

## İşə salmaq

Hazır index.html faylını WebGL 2 dəstəkləyən brauzerdə aç. İnternet tələb olunmur. Saytı yayımlamaq üçün eyni faylı statik hostinqə yerləşdirmək kifayətdir.

## Menyu və ayarlar

- AZ / EN düyməsi interfeysin dilini dəyişir. İdarəetmə və fasilə menyularından səsi, dili, günün vaxtını və uçuş ipuclarını dəyişmək olur. Hər açılışda səs bağlıdır. Anqarda dinamik düyməsi ilə açılır. STALL zamanı səs bağlı olanda da təkrarlanan siqnal eşidilir və bütün vizual elanlar aktiv qalır. Səsli elanlar hər iki dildə ingiliscədir.
- Sol dairədə siçanın sol düyməsini basılı saxlayıb qolu çək. Kursor dairədən kənara çıxsa da idarəetmə davam edir. Düyməni buraxanda qol mərkəzə qayıdır. Barmaqla və WASD ilə də idarə edə bilərsən. Sağda qaz qolunu yuxarı-aşağı sürüşdür. Yerə enəndən sonra qırmızı əyləci basılı saxla.
- Zolağın solunda iki ağ və iki qırmızı işıq hədəf bucağını göstərir. Oyunda qırmızının çoxalması alçaq, ağın çoxalması yüksək yanaşma deməkdir.
- İlk uçuş gecə, dəyişkən küləklə başlayır. Ayarlarda gündüz, axşam və gecə rejimləri, həmçinin sakit hava və dəyişkən külək seçimi var.
- Uçuşöncəsi paneldə təyyarənin sürəti, tarixi, külək və dayanma hədəfi görünür. UÇ düyməsi simulyasiyanı başladır. Hər uçuşun sonunda nəticə, təkrar baxış, yerli sıralama və statistika mövcuddur. Brauzer yaddaşa icazə verirsə, ayarlar və ümumi statistika həmin brauzerdə qalır. Hər model üçün ilk beş yer ayrıca hesablanır. Gündəlik sıralama yerli gecə yarısında yenilənir. Təkrar baxış yalnız son cəhd üçün yaddaşdadır.

## Uçuş

- Cessna 172 ilə 1 200 metrlik zolağa 66 kt sürətlə, Airbus A320 ilə 2 400 metrlik zolağa 138 kt sürətlə yaxınlaşırsan. Başlanğıcda qaz 45%-dir.
- A və D ilə mərkəz xəttinə yönəl. Kiçik düzəlişlər et. Oxu buraxanda qanadlar tədricən üfüqi vəziyyətə qayıdır.
- W burnu qaldırır, S aşağı salır. ↑ və ↓ ilə qazı dəyiş. S yalnız burnu aşağı salır. ↓ düyməsini saxlayanda qaz azalır, yerə toxunandan sonra əyləc işə düşür. Sakit havada ilkin qaz ayarını saxlamaq kifayətdir.
- Yuxarı panel hündürlüyü futla göstərir. Böyük rəqəmlər və səsli elanlar 100 futdan başlayır. Sonrakı hədlər 90, 80, 70, 60, 50, 40, 30, 20, 10, 5 və 0 futdur. Yenidən yüksəlib enəndə keçdiyin hədlər təkrar elan edilir. Sürət həddən çox azalanda STALL xəbərdarlığına üstünlük verilir.
- Cessna ilə son 13 futda W düyməsini basılı saxla. A320 ilə 20 futda burnu bir qədər qaldır. RETARD elanında ↓ ilə qazı minimuma endir. Bu xəbərdarlıq yalnız A320-də qaz açıq qaldıqda səslənir. Təkərlər yerə dəyəndə ↓ və ya Space düyməsini dayanana qədər basılı saxla. Ekrandakı düymələr də eyni funksiyaları yerinə yetirir.
- I sadələşdirilmiş ILS göstəricisini açır. Q və E ilə xarici kameranı döndər. R təkrar uçuş panelinə qaytarır. C kameranı dəyişir, Esc fasilə verir. Fasilə menyusundan başlanğıca qayıtmaq olur.
- Xal zolağın başlanğıcından dayanma nöqtəsinə qədər məsafədən, təkərlərin yerə dəydiyi andakı şaquli sürətdən və mərkəzdən yayınmadan asılıdır. Brauzer yaddaşa icazə verirsə ən yüksək xal həmin brauzerdə saxlanır.

## Mənbə kodu

Node.js 22 və ya 24 ilə arxivi ayrıca qovluğa çıxar və həmin qovluqda aşağıdakı əmrləri işə sal.

```sh
npm ci
npm test
npm run build
```

Nəticə dist/index.html faylıdır. Saytın özü xarici sorğu göndərmir. npm ci yalnız ilkin quraşdırmada paketləri endirir.

- page.html menyu, üslub və göstəriciləri müəyyən edir.
- main.js uçuşun gedişini, idarəetməni, interfeysi və nəticələri yeniləyir.
- flight.mjs hərəkət modelini, eniş şərtlərini, xəbərdarlıqları və xal hesabını saxlayır.
- test.mjs uçuş ssenarilərini yoxlayır.
- flight.css uçuş ekranı və nəticə kartının tərtibatını saxlayır.
- lights.js zolaq, naviqasiya, eniş və qəza effektlərini yaradır.
- world.js ərazini, kameranı və zolağı yaradır.
- plane.js və airbus.js təyyarələrin 3D modellərini və idarəetmə səthlərini yaradır.
- hero.png və airbus.png anqar üçün yaradılmış illüstrasiyalardır.
- audio.js mühərrik, təkər və xəbərdarlıq səslərini idarə edir. assets qovluğunda beep.wav, impact.wav, jet.wav, jetHigh.wav və jetImpact.wav göndərilmiş videolardan kəsilib. Qalan effektlər və ingiliscə səslər Sound vasitəsilə oyun üçün yaradılıb. WAV faylları 24 kHz, mono, 16 bit PCM formatında, 44 baytlıq başlıqla saxlanılır.
- build.cjs kodu, şriftləri, səsləri, təsvirləri və lisenziyaları bir HTML faylına yığır.

Three.js MIT, Manrope və Barlow Condensed isə SIL Open Font License 1.1 lisenziyası ilə paylanır. Lisenziya mətnləri yığılmış HTML faylının sonundadır.


A320-də enişdə spoylerlər açılır. ↓, Space və ya ekrandakı əyləci saxlayanda 60 kt üzərində əks dartı işləyir. Butter Landing üçün STALL olmadan 150 fpm və ya daha az enmə sürəti ilə mərkəzdən ən çox 5 m kənarda en. G yükü sadələşdirilmiş təxmindir. Əyləc məsafəsi əyləcin ilk basıldığı nöqtədən ölçülür.

A/D və ya qolu sağa-sola çəkməklə yatış sürətini dəyiş. Qısa toxunuş kiçik düzəliş edir. Davamlı basanda yatış artır. Əks istiqamətə keçəndə təyyarə əvvəlki hərəkətini tədricən dayandırır. Qolu buraxanda qanadlar düzəlir. Böyük yatışda hündürlük daha sürətlə azalır.
Gündəlik yarış üçün node publish.cjs və node preview.mjs işlət. Lokal sınaq 8482 portunda müvəqqəti SQLite istifadə edir. Onlayn yarış Bakı vaxtı ilə 00:00-da yenilənir. Hər brauzerdə hər təyyarə üzrə bir rekord saxlanır. Server xal üçün idarəetmə qeydlərini yoxlayır. Pilot adı və eniş göstəriciləri açıqdır.
