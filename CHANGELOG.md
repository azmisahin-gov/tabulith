# Değişiklik Günlüğü

Bütün önemli değişiklikler bu dosyada tutulur. Sürüm numaraları SemVer 2.0.0 izler.

## 3.10.0 — 2026-12-16

### Eklendi

- **PWA tekrar/benzerlik görünümü.** `parser-core` tarafından üretilen `similarity` olayı
  Web Worker ve `useParserJob` üzerinden arayüze taşınır. Kayıt listesinde kod rozeti,
  kod bazlı filtre, "yalnız işaretli kayıtlar" süzgeci, çift görünümü (eşleşen/farklı
  alanlar, zaman farkı, iki kaydın kaynak konumu) ve Türkçe başlıklı
  "Tekrar/benzerlik tablosu (CSV)" indirmesi vardır. Kayıt listesi sayfalanır.
- `apps/web/src/features/parser/duplicates.ts`: çift üretimi, kod dağılımı, kaynak konumu
  etiketi ve ek tablo CSV üretimi; 12 birim testiyle kapsanır.

### Değişti

- `@tabulith/record-schema` 1.6.0: kullanılmayan `ROW_FRAGMENT_UNCERTAIN` kodu kaldırıldı;
  sayfa sınırı için tek kod `PAGE_BOUNDARY_FRAGMENT`. `SPEC.md` bu kodla hizalandı.
- İç bağımlılık artışına bağlı yama sürümleri: `parser-core` 1.8.1, `adapter-csv` 1.1.2,
  `adapter-xlsx` 1.3.2, `adapter-pdf` 1.4.1, `adapter-zip` 1.2.1, `validation` 1.1.1,
  `worker-protocol` 1.2.1, `export-csv` 1.3.1, `export-jsonl` 1.3.1,
  `profile-turkcell-tr` 1.2.3, `profile-vodafone-tr` 1.1.4.
- Kök ve `apps/web` sürümü birlikte 3.10.0'a yükseltildi.

## 3.9.2 — 2026-12-16

### Düzeltildi

- PWA uygulama sürümü (`apps/web`) 3.9.2'ye hizalandı. 3.9.0/3.9.1 sürümlerinde
  yayımlanan sayfalar hâlâ 3.8.2 gösteriyordu; SDK davranışı değişmedi.

## 3.9.1 — 2026-12-16

### Düzeltildi

- `@tabulith/export-csv` 1.3.0 ve `@tabulith/export-jsonl` 1.3.0: şema 1.3.0'ın
  `tekrar_grubu_id` ve `kaynak.parca_konumlari` alanlarını taşır. CSV çıktısına
  `tekrar_grubu_id` sütunu eklendi. 3.9.0 tarball'larında dışa aktarma paketleri
  1.2.0 sürümüyle yayımlanmıştı; sürüm numarası içerikle hizalandı.

## 3.9.0 — 2026-12-16

### Eklendi

- **Çoklu profil.** `ParserRunOptions.profileResolver` ve `createFormatProfileResolver()`
  ile arşiv üyeleri biçim bazında farklı profillerle işlenebilir. Manifest
  `profil_karmasik` ve `kullanilan_profiller` alanlarını taşır; her kaynak birimi kendi
  profil kimliğini yazar.
- **Tekrar/benzerlik taksonomisi.** `SAME_TIME_DIFFERENT_PARTY`,
  `SAME_TIME_DIFFERENT_DURATION`, `NEAR_DUPLICATE_ROW`, `RAPID_REPEAT`,
  `OVERLAPPING_CALL` ve `PAGE_BOUNDARY_FRAGMENT` kodları eklendi. Her kod için Türkçe
  açıklama, öneri, önem ve engelleyici kararı `SIMILARITY_CATALOG` içinde tanımlıdır.
  `parser-core` çiftleri `similarity` olayıyla bildirir; `analyzeSimilarity()` ve
  `applySimilarityGroups()` dışa açıldı.
- **`tekrar_grubu_id`.** Kayıtlar ve dışa aktarma modeli tekrar grubu kimliği taşır;
  çiftin iki tarafı da gruplanır.
- **PDF sayfa sınırı birleştirmesi.** Tek ve çelişkisiz aday birleştirilir; bütün kaynak
  konumları `kaynak.parca_konumlari` ile korunur, devam satırı muhasebede
  `PAGE_BOUNDARY_MERGED` olarak sayılır. Belirsiz parça `PAGE_BOUNDARY_FRAGMENT` ile
  incelemeye alınır.
- **`scoreHeaderPreview()`.** Başlık önizlemesinden profil uyum puanı üretir.

### Değişti

- Dışa aktarma şeması `1.3.0`, manifest sürümü `1.3.0`. `ExportRecord.tekrar_grubu_id`
  zorunlu (null olabilir); `kaynak.parca_konumlari` isteğe bağlı.
- `ManifestSummary.tekrar_grubu_sayisi` eklendi.
- Paketler: `record-schema` 1.5.0, `parser-core` 1.8.0, `adapter-pdf` 1.4.0,
  `adapter-zip` 1.2.0, `worker-protocol` 1.2.0, `validation` 1.1.0.

## 3.8.2 — 2026-12-16

### Düzeltildi

- PWA manifest indirmede `hatalar[].mesaj` ve `hatalar[].konum` alanlarındaki telefon
  benzeri numaralar da maskelenir.
- Uygulama sürümü 3.8.2.

## 3.8.1 — 2026-12-16

### Düzeltildi

- Profil paket sürümleri ile profillerin iç `version` alanları hizalandı:
  `profile-turkcell-tr` 1.2.2 ve `profile-vodafone-tr` 1.1.3. 3.8.0 tarball’larında
  paket sürümü 1.2.1/1.1.2 iken iç alan 1.2.0/1.1.1 kalmıştı; arayüz yanlış profil
  sürümü gösteriyordu.
- Uygulama sürümü 3.8.1.

## 3.8.0 — 2026-12-16

### Eklendi

- **Manifest kaynak mutabakatı alanları.** `ManifestSummary` artık
  `bildirilen_kayit_sayisi`, `bildirim_kapsami`, `reddedilen_aday_sayisi`,
  `yinelenen_aday_sayisi`, `bilgi_sayisi` ve `engelleyici_uyari_sayisi` alanlarını taşır.
  `MANIFEST_VERSION` 1.2.0 oldu. Böylece tüketiciler “bildirilen satır” ile “ham satır”
  ayrımını yapabilir ve SDK’nın `sayim_mutabakati` sonucunu doğrudan gösterebilir.
- **Tekrar adayı tespiti.** `parser-core` aynı dosya/arşiv üyesi/çalışma sayfası içinde
  kaynak konumundan bağımsız parmak iziyle tekrar eden kayıtları `DUPLICATE_ROW` bilgi
  koduyla işaretler; kayıt silinmez. Sayfa numarası parmak izine dahil edilmediği için
  sayfa sınırında tekrar eden kayıtlar da yakalanır.
- **Kaynak adı maskeleme.** `maskSensitiveText` ve `maskSourceNames` ile dosya, arşiv
  üyesi ve çalışma sayfası adlarındaki telefon benzeri numaralar maskelenir. CSV/JSONL
  çıktılarına `kaynak_adi_maskelendi` alanı eklendi.
- PWA özetinde reddedilen aday, tekrar adayı, bilgi/engelleyici uyarı ve kaynakta
  bildirilen kayıt kartları; kaynak birim tablosunda reddedilen ve kayıt dışı sütunları
  ile toplam satırı.

### Düzeltildi

- PWA kaynak birim tablosundaki “Atlanan” sütunu artık ham satır − kayıt farkını
  (başlık, altbilgi, boş, atlanan ve reddedilen) gösterir; özetle uyuşur.
- İlerleme etiketi “kaynak satırı” yerine “kaynak birim” der.
- PWA “Uyarı” sayacı yalnız engelleyici kodları sayar; bilgi kodları ayrı gösterilir.
- `DUPLICATE_ROW` engelleyici olmayan bilgi kodu olarak sınıflandırıldı; kayıt
  `sorunsuz` kalır ve ayrı sayaç/filtreyle görünür.

### Değişti

- `record-schema` 1.4.0, `parser-core` 1.7.0, `export-csv` 1.2.0, `export-jsonl` 1.2.0;
  adaptör ve profil paketleri yeni iç bağımlılık sürümleriyle yayımlandı.
- Uygulama sürümü 3.8.0.

## 3.7.1 — 2026-12-16

### Düzeltildi

- **Kullanıcı teyitli saat dilimi varsayım sayılmıyor.** `timezoneSource: "user"` için motor artık
  `TIMEZONE_ASSUMED` yerine engelleyici olmayan `TIMEZONE_USER_CONFIRMED` bilgi kodunu üretir.
  Böylece kaynakta saat dilimi satırı olmayan ama kullanıcının açıkça teyit ettiği belgelerde
  doğru sınıflandırılan kayıtlar `sorunsuz` kalır. `timezoneSource: "profile"` davranışı aynıdır
  (`TIMEZONE_ASSUMED`, kayıt `inceleme`); `timezoneSource: "source"` hiç uyarı üretmez.
- `@tabulith/record-schema` 1.3.1: `TIMEZONE_USER_CONFIRMED` kataloğa eklendi ve
  `NON_BLOCKING_WARNING_CODES` içinde yer alıyor.
- `@tabulith/parser-core` 1.6.2: saat dilimi kaynağına göre uyarı seçimi ayrıştırıldı.
- `@tabulith/profile-vodafone-tr` 1.1.1: `01`/`31` kayıtları `sorunsuz`, lejant dışı kodlar
  `inceleme`. Profil notu yeni bilgi kodunu bildiriyor.
- Sürüm 3.7.1; `@tabulith/web` 3.7.1.

## 3.7.0 — 2026-12-16

### Eklendi

- `@tabulith/profile-vodafone-tr` 1.1.0: Vodafone TR XLSX profili **tam doğrulandı**
  (`level: "full"`). TİP kod lejantı sözlüğe eklendi: `01` = VODAFONE ÇIKIŞLI ARAMA (ses,
  giden), `31` = VODAFONE ÇIKIŞLI SMS (SMS, giden). Lejantta olmayan kodlar tür ve yön
  `bilinmiyor` olarak `inceleme` durumuna ayrılır; kod uydurulmaz.
- `footerPatterns`: `vodafone çıkışlı arama` ve `vodafone çıkışlı sms` lejant satırları veri
  sayılmaz.
- Altın testler: `01`/`31` tür-yön eşlemesi, saniye süresi, gün/ay/yıl tarih sırası, lejant
  satırlarının veri sayılmaması, bilinmeyen kod (`99`), boş hücre ve şifreli/şifresiz eşitlik.

### Değişti

- `durationFormat` `null` → `"seconds"`: süre tamsayı saniye olarak okunur, `DURATION_AMBIGUOUS`
  artık üretilmez.
- `timezoneSource` `"profile"` → `"user"`: belgede saat dilimi satırı yoktur, `Europe/Istanbul`
  kullanıcı teyidiyle kullanılır. Kayıtlar `TIMEZONE_ASSUMED` uyarısı taşır.
- `dateFormat`/`timeFormat`/`dateTimeFormat` doğrulandı (`dd/MM/yyyy HH:mm:ss`, gün/ay/yıl).
- `vodafoneTrXlsxVerification.provisional` yalnız `reportedCountLabel` alanını içerir;
  bildirilen toplam satırı olmadığı için sayım mutabakatı karşılaştırılamıyor.
- Sürüm 3.7.0; `@tabulith/web` 3.7.0.

## 3.6.0 — 2026-12-16

### Eklendi

- `@tabulith/profile-vodafone-tr` 1.0.0: Vodafone TR arama dökümü (XLSX) profili. Sütun
  başlıkları ve tarih deseni yapı raporuyla doğrulandı; TİP kod lejantı, süre biçimi, saat
  dilimi satırı ve bildirilen kayıt sayısı satırı gelmediği için profil **yapı düzeyinde**
  (`level: "structure"`) yayımlandı ve geçici alanlar işaretlendi.
- Profil paketinde şifresiz ve OOXML Agile şifreli sentetik XLSX fixture'ları ile altın
  testler; boş hücre, bilinmeyen kod, lejant/toplam satırı ve yanlış/eksik parola senaryoları.
- `scripts/generate-encrypted-xlsx.mjs`: herhangi bir `.xlsx` dosyasını sentetik parolayla
  OOXML Agile biçiminde şifreleyen, operatör bağımsız fixture üreticisi.

### Değişti

- `@tabulith/adapter-xlsx` 1.3.0: BIFF `FILEPASS` şifrelemesi dosya okunmadan algılanıyor ve
  `ENCRYPTION_UNSUPPORTED` ile reddediliyor; doğru parola artık "parola yanlış" gibi
  görünmüyor.
- Geliştirici demosu iki ürün profilini listeler: Turkcell PDF (tam doğrulandı) ve Vodafone TR
  XLSX (yapı doğrulandı).
- `testedFormats` alanının tüketici tarafından nasıl kullanılacağı belgelendi.

## 3.5.1 — 2026-12-16

### Düzeltildi

- `@tabulith/parser-core` manifestteki `ayristirici_surumu` alanı **1.2.0** olarak sabit kalmıştı;
  kurulu paket 1.6.0 olsa da rapor “Tabulith parser 1.2.0” yazıyordu. `PARSER_VERSION` paket
  sürümüne eşitlendi ve bunu doğrulayan test eklendi.
- `@tabulith/parser-core` 1.6.1; sürüm 3.5.1.

## 3.5.0 — 2026-12-16

### Eklendi

- **Uluslararası numara desteği:** `+` veya `00` ile yazılan numaralar E.164 olarak normalize
  edilir (`0017749934532` → `+17749934532`) ve `PHONE_INTERNATIONAL` bilgi koduyla işaretlenir.
  Bu kayıtlar incelemeye alınmaz.
- `PHONE_INTERNATIONAL` kodu `NON_BLOCKING_WARNING_CODES` listesine eklendi.

### Değişti

- Uluslararası biçimde yazılmış Türkiye numarası (`0090 …`) yerel akışa girer; bilgi kodu
  üretilmez.
- E.164 uzunluk sınırı (8–15 hane) dışındaki uluslararası değer `PHONE_INVALID` olur.
- `@tabulith/record-schema` 1.3.0, `@tabulith/parser-core` 1.6.0.
- Altın testler: `00`+ülke kodu satırı kabul edilir; 15 haneli bozuk değer incelemede kalır.
- Sürüm 3.5.0; `@tabulith/web` 3.5.0.

## 3.4.0 — 2026-12-16

### Eklendi

- `PHONE_SERVICE_NUMBER` uyarı kodu: 444/850 servis numaraları artık “geçersiz” değil, bilgi
  olarak raporlanır ve **kaydı incelemeye almaz**.
- `NON_BLOCKING_WARNING_CODES` / `isBlockingWarning`: kayıt durumu yalnız engelleyici kodlara
  göre hesaplanır.

### Değişti

- `PHONE_SHORT_CODE` (kısa kod) da bilgi düzeyine alındı; kayıt `sorunsuz` kalır.
- 444/850 kontrolü uzunluk kuralından önce yapılır (444’lü numaralar 7 hane olabilir).
- `@tabulith/record-schema` 1.2.0, `@tabulith/parser-core` 1.5.0.
- Altın testler: servis numarası ve kısa kod `sorunsuz`; abone planı dışı uzunluk (15 hane)
  `inceleme`.
- Sürüm 3.4.0; `@tabulith/web` 3.4.0.

### Notlar

- `PHONE_INVALID` yalnız gerçek biçim hatalarında (eksik/fazla hane, harf, geçersiz önek)
  üretilir ve kaydı incelemeye alır.

## 3.3.0 — 2026-12-16

### Eklendi

- `@tabulith/profile-turkcell-tr` 1.2.0: TİP `10` (Telefon) ve `90` (SMS) kodlarına **giden**
  yönü eklendi. Gerekçe: bu döküm türünde `ARAYAN` her satırda sorgulanan MSISDN'dir ve belge
  sahibi tüm kayıtların giden olduğunu teyit etmiştir. Eş kodlar `30` ve `80` yönsüz bırakıldı;
  bir dökümde görülürlerse yön bilinmiyor kalır ve kayıt inceleme durumuna ayrılır.

### Değişti

- Profil `notes` ve `turkcellTrPdfVerification.note` alanları yön kararının kaynağını yazıyor.
- Altın testler: `10` artık kabul edilen kayıt; beklenen dağılım 5 kabul / 3 inceleme.
- Sürüm 3.3.0; `@tabulith/web` 3.3.0. Diğer paket sürümleri değişmedi.

## 3.2.1 — 2026-12-15

### Değişti

- Geliştirici demosu (`apps/web`) artık doğrulanmış **Turkcell PDF** profilini de sunuyor.
  Profil listesinde `test-genel` (yayımlanmayan test fixture'ı) ve `turkcell-tr-pdf`
  (tam doğrulanmış ürün profili) birlikte görünür.
- Demo, örnek dosyalarıyla uyumlu `test-genel` profiliyle açılır.
- Sürüm 3.2.1; `@tabulith/web` 3.2.1. Paket sürümleri değişmedi.

## 3.2.0 — 2026-12-15

### Eklendi

- `@tabulith/profile-turkcell-tr` 1.1.0: doğrulama düzeyi `full`.
  - Sütun başlıkları ve görsel sıra belgeyle doğrulandı: TİP, ARAYAN, ARANAN, YÖNLENDİRME,
    TARİH/SAAT, SÜRE.
  - TİP kod lejantı (40 kod) tür ve açıklamasında geçen yön ile eklendi.
  - `timezoneSource: "source"`; `TIMEZONE_ASSUMED` artık üretilmez.
  - `reportedCountLabel` ile kaynakta bildirilen kayıt sayısı okunur.
- `OperatorProfile.reportedCountLabel` ve `reported-count` adaptör olayı.
- PDF adaptörü, bildirilen sayı satırını veri saymaz (`REPORTED_COUNT`) ve manifest sayım
  mutabakatını `eslesti`/`farkli` olarak hesaplar.

### Değişti

- `@tabulith/parser-core` 1.4.0, `@tabulith/adapter-pdf` 1.3.0.
- Altın testler yeni sütun düzeni, kod eşlemesi, boş `YÖNLENDİRME`, metadata/lejant satırları
  ve sayım mutabakatı için güncellendi.
- Sürüm 3.2.0; `@tabulith/web` 3.2.0.

### Notlar

- Yönü açıklamasında belirtilmeyen kodlar `bilinmiyor` kalır ve kayıt `inceleme` durumuna
  ayrılır; bu davranış korunur.
- `@tabulith/test-profile` private kalır ve SDK sürüm tarball'larına dâhil edilmez.

## 3.1.0 — 2026-12-15

### Eklendi

- `@tabulith/profile-turkcell-tr` 1.0.0: Turkcell PDF arama dökümü profili ve sürümlü kod
  sözlüğü.
- `turkcellTrPdfVerification`: doğrulanan ve geçici profil alanlarının makine tarafından
  okunabilir ayrımı (`level: "structure"`).
- Sentetik PDF fixture üreticisi ve altın testler: eksik hücre, tekrarlanan başlık,
  bilinmeyen sayısal kod, tarih aralıklı bilgi satırı ve sayım muhasebesi.

### Değişti

- `pnpm release:sdk` ve paket içerik/yayın hazırlığı kontrolleri yeni profili kapsar.
- README, API, operatör profili belgesi ve sürüm notları güncellendi.
- Sürüm 3.1.0.

### Notlar

- Profilin belge yapısı yapı raporuyla doğrulandı. Sütun başlıkları ve sayısal kod sözlüğü
  yapı raporunda bulunmadığı için geçicidir; sayısal kodlar eşlenmez ve kayıtlar `inceleme`
  durumuna ayrılır.
- `@tabulith/test-profile` private kalır ve SDK sürüm tarball'larına dâhil edilmez.

## 3.0.0 — 2026-12-15

### Kaldırıldı

- Yayımlanan SDK’dan profil paketi tamamen kaldırıldı. `telecom-tr-genel` dâhil hiçbir
  operatör veya genel profil yayımlanmıyor.
- `@tabulith/profile-telecom-tr` yerine yalnız testlerde kullanılan **private**
  `@tabulith/test-profile` fixture’ı eklendi; SDK sürüm tarball’larına dâhil edilmez.

### Değişti

- SDK tüketicisi gerçek kaynak dokümanla doğrulanmış `OperatorProfile` nesnesini kendisi
  sağlar. Profil yoksa adaptörler `COLUMN_MAPPING_MISSING` hatası üretir.
- Geliştirici web demosu yalnız private test profilini kullanır ve bunu açıkça belirtir.
- Adaptör testleri ve altın testler test profiline göre güncellendi.
- Sürüm 3.0.0.

## 2.0.0 — 2026-12-15

### Kaldırıldı

- `@tabulith/profile-telecom-tr`: Operatör adı taşıyan sentetik profiller kaldırıldı:
  `vodafone-tr`, `vodafone-tr-standart`, `turkcell-tr`, `turkcell-tr-pdf` ve
  `turk-telekom-tr`. Bu profiller resmî kaynak dokümanla doğrulanmamış, yalnız sentetik
  fixture ile test edilmişti.
- Operatör profillerine ait fixture'lar ve altın testler kaldırıldı.
- Web uygulaması ve SDK pilotu yalnız genel teknik eşlemeyi kullanır.

### Değişti

- `telecomTrProfiles` artık yalnız `telecom-tr-genel` profilini döndürür.
- XLSX/PDF adaptör testleri, operatör adı taşımayan test-yerel sentetik profiller kullanır.
- Sürüm 2.0.0; `@tabulith/profile-telecom-tr` 2.0.0.

## 1.2.0 — 2026-12-14

### Eklendi

- `@tabulith/record-schema`: isteğe bağlı `veri_miktari` alanı ve `ExportMaskOptions`
  maskeleme modeli eklendi. Dışa aktarma şeması `1.2.0` sürümüne yükseltildi.
- `@tabulith/parser-core`: veri miktarı normalizasyonu, `DATA_VOLUME_UNREADABLE` uyarısı
  ve `preview()` başlık/sütun önizleme API'si eklendi.
- `@tabulith/profile-telecom-tr`: profillere `dataVolume` sütun takma adları eklendi.
- `@tabulith/adapter-csv`, `@tabulith/adapter-xlsx`, `@tabulith/adapter-pdf` ve
  `@tabulith/adapter-zip`: tam ayrıştırma yapmadan başlık hücrelerini, eşleşen alanları ve
  eşleşmeyen sütunları döndüren önizleme desteği eklendi.
- `@tabulith/export-csv` ve `@tabulith/export-jsonl`: `maskParties`, `includeRawData` ve
  `maskedFieldFlag` seçenekleri eklendi. Maskeleme durumu makine tarafından okunabilir
  alanlarla bildirilir.
- Veri miktarı sütunları CSV çıktısına ve JSONL kayıtlarına Türkçe adlarla eklendi.

### Belgeler

- Veri şeması, SDK API referansı, desteklenen biçimler, gizlilik ve ana şartname veri
  miktarı, maskeleme ve başlık önizlemesiyle güncellendi.

## 1.1.6 — 2026-12-13

### Eklendi

- `@tabulith/profile-telecom-tr`: bilirkişi tarafından verilen operatör `Tip` kodu sözlüğü
  eklendi (`01`, `02`, `10`, `14`, `16`, `18`, `31`, `90` ve diğerleri).
- `@tabulith/profile-telecom-tr`: `turkcell-tr-pdf` profili eklendi.
  - `dd/MM/yyyy HH:mm:ss` tarih biçimi ve saniye cinsinden süre.
  - `TİP`, `ARAYAN`, `ARANAN`, `YÖNLENDİRME`, `TARİH/SAAT`, `SÜRE` sütunları.
- `@tabulith/adapter-pdf`: sayfa başlığı sonraki sayfalara taşınıyor.
- `@tabulith/adapter-pdf`: `YÖNLENDİRME` gibi boş sütunlarda eksik hücre, tarih/numara/süre
  içeriğine göre hizalanıyor.
- `@tabulith/adapter-pdf`: bilgi, lejant ve sayfa altbilgisi satırları veri sayılmıyor.
- `@tabulith/parser-core`: yön sütunu boşsa tip kodundan yön çıkarılıyor.
- Sentetik `fixtures/golden/operators/turkcell-tr-pdf.pdf` fixture'ı ve Chromium E2E
  senaryosu eklendi.

### Doğrulama

- Gerçek/anonimleştirilmiş örneklerle yerel doğrulama: Vodafone XLSX 380 kayıt, Turkcell
  PDF 93 kayıt (sayfa 1-3). Gerçek dosyalar repoya eklenmedi; yalnız sentetik fixture
  kullanıldı.

### Değişti

- `@tabulith/adapter-pdf` 1.1.0, `@tabulith/parser-core` 1.2.1,
  `@tabulith/profile-telecom-tr` 1.4.0 ve bağımlı paketler yükseltildi.
- Uygulama sürümü 1.1.6'ya yükseltildi.

## 1.1.5 — 2026-12-13

### Eklendi

- `@tabulith/profile-telecom-tr`: `vodafone-tr-standart` profili eklendi.
  - `Standart_Provisioning` XLSX düzeni: 1-2. satırlar metadata, 3. satır başlık.
  - `dd/MM/yyyy HH:mm:ss` tarih biçimi ve saniye cinsinden süre.
  - `01` (çıkışlı arama) ve `31` (çıkışlı SMS) tip kodları.
  - Lejant satırları altbilgi olarak muhasebeleştirilir.
- Web uygulamasında beş profil seçilebiliyor.
- Sentetik `fixtures/golden/operators/vodafone-tr-standart.xlsx` fixture'ı ve Chromium
  uçtan uca testi eklendi.

### Değişti

- `@tabulith/profile-telecom-tr` 1.3.0 sürümüne yükseltildi.
- Uygulama sürümü 1.1.5'e yükseltildi.

### Belgeler

- PDF sayfa başlığının sonraki sayfalarda tekrarlanmaması durumunda sayfanın
  `NOT_A_TABLE` ile atlandığı belgelendi; Turkcell PDF örnekleri için destek iddiası
  eklenmedi.

## 1.1.4 — 2026-12-13

### Eklendi

- `@tabulith/profile-telecom-tr`: `telecomTrProfiles` dizisi ve `findTelecomTrProfile()`
  kimlik çözümleyicisi dışa aktarıldı.
- Web uygulamasında genel profil ile birlikte `vodafone-tr`, `turkcell-tr` ve
  `turk-telekom-tr` sentetik operatör profilleri de seçilebiliyor.
- Worker, seçilen profil kimliğini kayıt defterinden çözüyor; bilinmeyen kimlik
  `PROFILE_UNKNOWN` hatası üretmeye devam ediyor.
- Chromium uçtan uca testine operatör profili senaryosu eklendi.

### Değişti

- Operatör bazlı profillerin sentetik olduğu ve resmî şartname sayılmadığı arayüzde
  açıkça belirtiliyor.
- `@tabulith/profile-telecom-tr` 1.2.0 sürümüne yükseltildi.
- Uygulama sürümü 1.1.4'e yükseltildi.

## 1.1.3 — 2026-12-13

### Eklendi

- `@tabulith/parser-core`: Fatal hata veya iptal durumunda kısmi kaynak muhasebesini ve
  hataları taşıyan `manifest` olayı eklendi. Başarılı işlerde `complete` olayı değişmeden
  kalır.
- `@tabulith/worker-protocol`: `manifest` yanıt iletisi eklendi.
- Arayüzde başarısız veya iptal edilen işlerin kısmi manifesti indirilebiliyor.

### Düzeltildi

- Bilinmeyen operatör profili artık sessizce yok sayılmıyor; `PROFILE_UNKNOWN` hatasıyla
  açıkça raporlanıyor.
- Fatal hata ve iptal yollarında mevcut kaynak birimi finalize ediliyor; kaynak satırı
  muhasebesi kaybolmuyor.
- `@tabulith/adapter-xlsx` test kapsamı genişletildi (eksik/yinelenen başlık, belirsiz
  başlık satırı, baştaki sıfır kaybı, satır/sütun sınırları, profil yokluğu).
- PDF testleri standart yazı tipi yolunu sağlayarak PDF.js uyarı gürültüsünü kaldırdı.
- `PARSER_VERSION` 1.2.0'a yükseltildi; altın manifestler güncellendi.

### Değişti

- SDK paket sürümleri Changesets ile yükseltildi: `@tabulith/parser-core` 1.2.0,
  `@tabulith/worker-protocol` 1.1.0, `@tabulith/record-schema` 1.0.2 ve bağımlı
  paketler.
- Uygulama sürümü 1.1.3'e yükseltildi.

## 1.1.2 — 2026-12-13

### Düzeltildi

- SDK paket sürümleri Changesets ile yükseltildi; v1.1.1 GitHub Release tarballarında
  görülen eski paket sürümleri düzeltildi.
- Uygulama sürümü 1.1.2'ye yükseltildi.

## 1.1.1 — 2026-12-13

### Düzeltildi

- ZIP içindeki sıkıştırılmamış (store) XLSX ve PDF üyeleri artık ZIP olarak doğru tanınır.
  OOXML algılama, üye içeriğinde metin aramak yerine ZIP merkezi dizinindeki girdi
  adlarını kullanır.
- PDF `sifreli` bayrağı, parola verilmiş olmasına veya ham `/Encrypt` metnine göre değil,
  PDF.js metaverisindeki gerçek `EncryptFilterName` değerine göre üretilir.
- OCR sayfa sınırı, başarılı OCR sayısı yerine OCR denemesi sayısına göre uygulanır.
- OCR varlık URL'leri yalnız aynı origin altındaki göreli yolları kabul eder.
- MIME uyuşmazlığı ve şüpheli dosya adı için `MIME_MISMATCH` ve `SUSPICIOUS_FILE_NAME`
  uyarıları üretilir; indirme dosyası adı sanitize edilir.
- Parola, iş tamamlandığında, başarısız olduğunda veya iptal edildiğinde arayüz
  durumundan temizlenir.
- Şifreli XLSX destek metni düzeltildi; yalnız şifreli XLS desteğinin olmadığı açıkça
  belirtilir.

### Değişti

- Kapsam raporu `index.ts` dosyalarını da ölçer; core/schema/validation için %90, diğer
  paketler için %80 satır eşiği zorunlu hale getirildi.
- CI, Pages ve release iş akışlarına Chromium E2E ve çevrimdışı test adımı eklendi.
- GitHub Actions tam commit SHA'ya sabitlendi.
- npm yayını `changeset publish` ile yalnız yeni sürümleri yayımlayacak biçimde değiştirildi.
- Chromium E2E kapsamı şifreli PDF ve XLSX/PDF üyeleri içeren ZIP arşiviyle genişletildi.

## 1.1.0 — 2026-12-13

### Eklendi

- `@tabulith/adapter-xlsx`: OLE/CFB kapsayıcısındaki şifreli OOXML/XLSX dosyaları için
  Agile (AES-CBC + SHA ailesi) ve Standard (AES-128 + SHA-1) bellek içi şifre çözme.
  Eksik parola, yanlış parola ve desteklenmeyen algoritma ayrı hata kodlarıyla raporlanır.
- `@tabulith/profile-telecom-tr`: `vodafone-tr`, `turkcell-tr` ve `turk-telekom-tr`
  sentetik operatör profilleri ve sürümlü kod sözlükleri.
- `fixtures/golden/operators/`: her operatör profili için CSV fixture ve birebir
  karşılaştırılan `.expected.json` altın seti.
- `fixtures/golden/xlsx/sifreli-agile.xlsx` ve `sifreli-standard.xlsx` sentetik şifreli
  XLSX fixture'ları.
- `pnpm release:sdk` ile SDK tarball artefaktları, `sdk-release.json` ve `SHA256SUMS`.
- `examples/sdk-pilot` ve `pnpm verify:sdk-pilot` ile tarball iç entegrasyon pilotu.

### Değişti

- `@tabulith/adapter-xlsx` 1.1.0, `@tabulith/profile-telecom-tr` 1.1.0 ve bağımlılık
  nedeniyle `@tabulith/adapter-zip` 1.0.1 sürümüne taşındı.
- Şifreli XLSX/XLS satırı destek matrisinde ayrıştırıldı: XLSX Agile/Standard desteklenir,
  XLS `FILEPASS` ve CryptoAPI/RC4 desteklenmez.

### Bilinen sınırlar

- CryptoAPI/RC4 ve BIFF `FILEPASS` şifrelemesi desteklenmez.
- Operatör profilleri sentetiktir; resmî operatör şartnamesi değildir.
- Bu sürümde npm registry'ye gerçek yayın yapılmamıştır.

## 1.0.0 — 2026-12-13

### Eklendi

- `@tabulith/adapter-ocr`: Tesseract.js yerel OCR motoru, LSTM WASM çekirdeği ve
  indirilebilir `tur`/`eng` dil paketleri. Dil paketleri SHA-256 ve boyutla doğrulanır.
- PDF adaptöründe metin katmanı yetersiz sayfalar için OCR yedeği; OCR kayıtları
  `inceleme` durumunda, motor/sürüm/dil bilgisi manifest `calisma_ortami` alanında.
- ZIP adaptörüne `createZipAdapter({ innerAdapters })` fabrikası; arşiv içindeki PDF'ler
  OCR ile işlenebilir.
- Uygulamada OCR dil paketi indirme, ilerleme, çevrimdışı Cache Storage ve model boyutu
  gösterimi.
- `docs/api.md`, `examples/sdk-kullanim`, harici SDK tüketici testi ve CycloneDX SBOM.
- Chromium uçtan uca testinde taranmış PDF OCR ve çevrimdışı OCR akışı.

### Değişti

- Tüm yayımlanabilir paketler `1.0.0` sürümüne taşındı; `publishConfig.provenance` etkin.
- `AdapterEvent` birliğine `environment` olayı, `UnitDescriptor` ve kaynak birimine
  `ocr_kullanildi` alanı eklendi.
- Precache listesi OCR dil/WASM varlıklarını dışarıda bırakır; manifest küçük olduğu için
  precache edilir.

### Bilinen sınırlar

- OCR deneyseldir; düşük tarama kalitesi ve karışan karakterler otomatik kesinleştirilmez.
- Şifreli XLSX/XLS desteklenmez.
- Chrome dışındaki gerçek tarayıcı/cihaz matrisi çalıştırılmadı.

## 0.2.0 — 2026-12-13

### Eklendi

- `@tabulith/adapter-xlsx`: XLSX ve XLS (BIFF8) salt okunur adaptör. Çok sayfa, gizli sayfa,
  formül metni/önbellek ayrımı, birleşik hücre ve baştaki sıfır kaybı uyarısı.
- `@tabulith/adapter-pdf`: PDF.js metin katmanı, kelime koordinatları, satır gruplama,
  başlık doğrulama, sayfa muhasebesi ve şifreli PDF parola akışı.
- `@tabulith/adapter-zip`: Güvenli ZIP açma, yol kaçışı reddi, kota/sıkıştırma oranı,
  iç içe arşiv sınırı, ZipCrypto/AES ve üye adaptör devri.
- Parser-core'da ortak `buildTableRecordDraft()` dönüşümü ve `source-info` olayı.
- PDF.js worker'ı ve standart yazı tipleri aynı origin'den precache edilir.
- Chromium uçtan uca testi CSV, XLSX, XLS, PDF, ZIP ve şifreli ZIP kapsamına genişletildi.
- Service worker sonrası çevrimdışı açılış ve çevrimdışı CSV/PDF işleme testi eklendi.
- Sentetik XLSX, XLS, PDF, ZIP ve şifreli ZIP altın fixture'ları.

### Değişti

- `dosya_bicimi` enum'una `zip` eklendi; ZIP kapsayıcı ve üye alanları belgelendi.
- Uygulama arayüzü parola alanı, genişletilmiş destek matrisi ve yeni biçim seçimi kazandı.

### Bilinen sınırlar

- Taranmış PDF/OCR henüz uygulanmadı.
- Şifreli XLSX/XLS desteklenmiyor.
- Chrome dışındaki gerçek tarayıcı/cihaz matrisi çalıştırılmadı.

## 0.1.0 — 2026-12-13

### Eklendi

- pnpm workspace, TypeScript strict yapılandırması ve temel CI iskeleti.
- `@tabulith/record-schema`: Türkçe kayıt/manifest modeli, uyarı ve hata kataloğu,
  tek dönüşüm katmanı ve doğrulayıcılar.
- `@tabulith/parser-core`: adaptör sözleşmesi, olay akışı, iptal, kaynak satırı muhasebesi,
  kararlı kayıt kimliği ve manifest üretimi.
- `@tabulith/adapter-csv`: BOM/UTF-8/Windows-1254 kodlama, ayırıcı tespiti, tırnaklı alan,
  hücre içi satır sonu, başlık eşlemesi ve altbilgi sınıflandırması.
- `@tabulith/profile-telecom-tr`: genel Türk telekom profili ve sürümlü kod sözlüğü.
- `@tabulith/validation`, `@tabulith/export-jsonl`, `@tabulith/export-csv`,
  `@tabulith/worker-protocol`.
- React + Vite PWA kabuğu: dosya seçimi, profil seçimi, ilerleme, iptal, özet, uyarılar,
  JSONL/CSV/manifest indirme ve service worker güncelleme akışı.
- CSV altın testi ve sentetik fixture seti.
- GitHub Pages üzerinde canlı PWA: https://azmisahin-gov.github.io/tabulith/
- Chromium tabanlı uçtan uca duman testi ve CI/Pages iş akışları.

### Bilinen sınırlar

- XLSX, XLS, PDF, ZIP, şifreli dosyalar ve OCR henüz uygulanmadı.
- Gerçek tarayıcı/cihaz matrisi (Chrome, Edge, Firefox, Safari, Android, iOS) çalıştırılmadı.
- npm yayını, `@tabulith` kapsam sahipliği ve Trusted Publisher yapılandırması tamamlanana kadar yapılmadı.
