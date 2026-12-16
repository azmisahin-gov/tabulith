# TABULITH — Türkçe Ana Ürün, Mimari ve Otonom Geliştirme Şartnamesi

**Belge türü:** Ana talimatname + teknik şartname  
**Belge sürümü:** 1.1.0  
**Tarih:** 13 Aralık 2026  
**Proje adı:** Tabulith _(çalışma adı; marka/tescil uygunluğu ayrıca doğrulanmalıdır)_  
**İlk ürün:** Tabulith Kayıtlar — operatör dökümü dosyalarını cihazda standart kayıtlara dönüştüren PWA  
**Ana slogan:** _Önce yerelde işle. Yeniden kullan. Güvenle geliştir._  
**Temel karar:** Tek bir web/PWA ürün deneyimi, çevrimdışı çalışabilen yerel ayrıştırma motoru ve başka projelerde kullanılabilen bağımsız SDK paketleri.

---

## 0. Bu belgenin amacı ve bağlayıcılığı

Bu belge, Tabulith projesini sıfırdan geliştirecek bir LLM yazılım ajanı veya insan geliştirici için tek ana referanstır. Ürün hedefini, mimariyi, adlandırmayı, veri sözleşmesini, güvenlik kurallarını, testleri, GitHub yayın düzenini ve ajanın çalışma sınırlarını tanımlar.

Belge, önceki **Operatör Döküm Dosyası Okuyucu v2.0** şartnamesinin veri doğruluğu ve ayrıştırma kurallarını korur; bunları PWA, çevrimdışı çalışma ve yeniden kullanılabilir paket mimarisine taşır. Önceki belge tek başına ana mimari şartname değildir. Bu sürümde Türkçe çalışma dili ve Türkçe dışa aktarma alanları zorunlu hale getirilmiştir. Kod içi değişken, fonksiyon, sınıf, paket ve makine arayüzü adları İngilizce kalabilir; geliştirici ve kullanıcıyla yürütülen bütün açıklama, takip ve raporlama Türkçe yapılır.

### 0.1 Gereklilik seviyeleri

Bu belgede yalnızca aşağıdaki Türkçe gereklilik ifadeleri kullanılır:

- **ZORUNLU:** Atlanamaz. Karşılanmıyorsa ilgili özellik yayımlanamaz.
- **YASAK:** Hiçbir koşulda yapılmaz.
- **ÖNERİLEN:** Aksi ancak yazılı teknik gerekçeyle kabul edilebilir.
- **İSTEĞE BAĞLI:** Eklenebilir; eklendiğinde bu şartnamedeki güvenlik ve test koşulları geçerlidir.

### 0.2 Çelişki çözümü

Bir gereklilik belirsizse ajan şu önceliği uygular:

1. Veri güvenliği ve kaynak verinin korunması.
2. Bu şartnamenin ZORUNLU ve YASAK maddeleri.
3. Sürüm kontrollü veri şeması ve API sözleşmeleri.
4. Otomatik testler ve doğrulanmış altın test dosyaları.
5. Uygulama içi profil ve yapılandırma.
6. Gerekçeli teknik varsayılanlar.

Ajan belirsiz veriyi tahmin ederek kesinleştiremez. Güvenli bir varsayılan mümkün değilse ilgili özelliği devre dışı bırakır, nedeni belgeler ve yalnızca gerekli olduğunda kullanıcıdan karar ister.

---

# BÖLÜM A — ÜRÜN KİMLİĞİ VE ADLANDIRMA

## 1. Proje adı ve marka kararı

### 1.1 Ana ad

- **Marka/proje adı:** `Tabulith`
- **Ürün adı:** `Tabulith Kayıtlar`
- **Kısa ad:** `Tabulith`
- **Slogan:** `Önce yerelde işle. Yeniden kullan. Güvenle geliştir.`
- **Türkçe açıklama:** `Dosyaları cihazınızda yapılandırılmış ve doğrulanabilir kayıtlara dönüştürür.`
- **GitHub depo adı önerisi:** `tabulith`
- **Monorepo dizin adı:** `tabulith`
- **npm kapsamı önerisi:** `@tabulith/*` (kapsam gerçekten alınabiliyorsa; alınmış olduğu varsayılmayacaktır.)

Tabulith adı bir çalışma/proje adıdır. Hızlı web taramasında aynı yazımla belirgin bir yazılım ürünü tespit edilmemiştir; bu, marka, şirket unvanı, alan adı, GitHub organizasyonu veya npm kapsamının kullanılabilir olduğuna dair hukuki ya da teknik güvence değildir. İlk genel yayından önce TÜRKPATENT, WIPO Global Brand Database, EUIPO/TMview, ilgili ülke sicilleri, GitHub, npm ve alan adı kayıtları ayrıca kontrol edilmelidir. Uygunluk sorunu bulunursa kod içindeki marka metinleri merkezi yapılandırmadan değiştirilebilir olmalıdır.

Önceki isim önerisi olan **VeriKovanı** kullanılmamalıdır: Türkiye'de “Veri Kovanı” adıyla daha önce kullanılmış bir veri etiketleme platformu ve “KOVAN” adıyla kurumsal yazılım bulunmaktadır. “ParseLoom” adı da belge çıkarma alanında kullanılan mevcut bir ürünle çakışmaktadır. Bu nedenle Tabulith seçilmiştir.

### 1.2 Marka ve teknik adların ayrımı

| Kullanım                      | Sabit ad / biçim                  | Örnek                                                                 |
| ----------------------------- | --------------------------------- | --------------------------------------------------------------------- |
| Görünen marka                 | `Tabulith`                        | Sayfa başlığı                                                         |
| İlk uygulama                  | `Tabulith Kayıtlar`               | Operatör dökümü okuyucu                                               |
| Kod içi uygulama kimliği      | İngilizce, kebab-case             | `tabulith-records`                                                    |
| GitHub deposu                 | küçük harf, kebab-case            | `tabulith`                                                            |
| npm kapsamı                   | küçük harf                        | `@tabulith`                                                           |
| npm paketi                    | kapsam + kebab-case               | `@tabulith/parser-core`                                               |
| TypeScript değişken/fonksiyon | `camelCase`                       | `parseDocument()`                                                     |
| TypeScript sınıf/tip/arayüz   | `PascalCase`                      | `ParserAdapter`                                                       |
| Sabit                         | `UPPER_SNAKE_CASE`                | `MAX_INPUT_BYTES`                                                     |
| Kod dosyası/dizini            | küçük harf, kebab-case            | `parser-core.ts`                                                      |
| Dışa aktarılan JSON alanları  | Türkçe ASCII, `snake_case`        | `kaynak.dosya_adi`                                                    |
| Dışa aktarılan enum değerleri | Türkçe ASCII                      | `gelen`, `bilinmiyor`                                                 |
| Hata/uyarı makine kodu        | `UPPER_SNAKE_CASE`                | `COUNT_MISMATCH`                                                      |
| Kullanıcıya gösterilen hata   | Türkçe açıklama                   | `Kaynakta bildirilen kayıt sayısı ile okunan kayıt sayısı uyuşmuyor.` |
| Profil kimliği                | küçük harf, kebab-case            | `telekom-tr-genel`                                                    |
| Arayüz metin anahtarı         | teknik kimlik, İngilizce olabilir | `file.select`                                                         |

**Kural:** Kod içi değişken, fonksiyon, sınıf, TypeScript tipi, paket adı ve makine tarafından kullanılan sabit hata kodları İngilizce olabilir. Kullanıcıya veya proje sahibine görünen açıklamalar, iş akışları, raporlar, belgeler ve dışa aktarılan kayıt alanları Türkçe olmak zorundadır.

JSON alan adlarında uyumluluk amacıyla Türkçe sözcüklerin ASCII yazımı kullanılır: `kayit_id`, `arayan_ham`, `baslangic_utc`. Böylece Türkçe anlam korunurken farklı programlama dilleri ve araçlarla entegrasyon kolaylaşır. Kod içindeki İngilizce adlar ile dışa aktarılan Türkçe alanlar arasında tek ve test edilen eşleme bulunur.

### 1.3 Organizasyon ve dağıtım adları

Gerçek organizasyon adı kullanıcı tarafından belirlenir; ajan bunu tahmin etmez. Örnek şablonlar:

- GitHub: `https://github.com/<GITHUB_ORG>/tabulith`
- GitHub Pages: `https://<GITHUB_ORG>.github.io/tabulith/`
- npm: `@<NPM_SCOPE>/record-schema` vb.

`<GITHUB_ORG>` ve `<NPM_SCOPE>` yer tutucudur. Kuruluşun mevcut hesabı kullanılacaksa aynı olması zorunlu değildir. npm scope için sahiplik ayrıca doğrulanmalıdır.

## 1.4 Türkçe çalışma, takip ve raporlama standardı

Tabulith projesinde insanlarla yürütülen tüm işler varsayılan olarak Türkçedir. Bu kural yalnızca arayüz için değil, geliştirme ve bakım sürecinin tamamı için geçerlidir.

**Türkçe olmak zorunda olanlar:**

- Ajanın kullanıcıya verdiği yanıtlar, ilerleme bildirimleri ve tamamlanma raporları;
- GitHub Issue başlıkları, açıklamaları, hata bildirimleri ve özellik talepleri;
- Pull Request başlıkları, açıklamaları, test sonuçları ve inceleme notları;
- README, kurulum kılavuzu, mimari açıklamalar, kullanıcı kılavuzları ve güvenlik/gizlilik açıklamaları;
- sürüm notları, değişiklik günlüğü ve bilinen sorunlar;
- arayüz etiketleri, yardım metinleri, doğrulama mesajları, hata ve uyarı açıklamaları;
- otomatik iş akışlarının görünen adları, özel betiklerin durum mesajları ve yayın raporları;
- test senaryolarının açıklamaları ve iş kurallarına ilişkin kod yorumları;
- dışa aktarılan kayıt alan adları ve alan açıklamaları.

**İngilizce kalabilecek teknik öğeler:**

- programlama dili sözdizimi ve kod içi değişken/fonksiyon/sınıf/tip adları;
- npm paket adları, GitHub depo/dizin adları ve standart araç komutları;
- web standartlarının, dosya biçimlerinin, protokollerin ve kütüphanelerin resmi adları;
- değişmez makine hata kodları ve üçüncü taraf API alanları.

Teknik terim ilk geçtiğinde Türkçe karşılığıyla açıklanır. Örneğin: `service worker (hizmet çalışanı)`, `build (derleme/paketleme)`, `release (sürüm yayını)`, `rollback (önceki sürüme geri alma)`.

### 1.4.1 Git ve görev takibi

- Branch adları kısa, küçük harfli ve Türkçe ASCII sözcüklerden oluşur: `ozellik/pdf-satir-ayristirma`, `duzeltme/csv-ayirici`, `belge/kurulum-kilavuzu`.
- Commit mesajları Türkçe olur. Önekler: `ozellik:`, `duzeltme:`, `guvenlik:`, `belge:`, `test:`, `bakim:`.
- Issue ve Pull Request şablonları Türkçe hazırlanır.
- GitHub etiketleri Türkçe olur: `hata`, `ozellik-talebi`, `guvenlik`, `belge`, `inceleme-gerekli`, `ilk-katki`.
- GitHub Actions içindeki `name` ve adım adları Türkçe olur; workflow dosya adları teknik gereklilik nedeniyle İngilizce kalabilir.
- `CHANGELOG.md` başlıkları ve sürüm açıklamaları Türkçe yazılır. SemVer sürüm numarası ve `alpha`, `beta`, `rc` gibi standart ön sürüm etiketleri aynen korunur.

### 1.4.2 Ajanın dil kuralı

Ajan, kullanıcı başka bir dil istemedikçe tüm planlarını, karar gerekçelerini, sorularını, görev notlarını ve raporlarını Türkçe yazar. Kaynak kodun içinde İngilizce tanımlayıcı kullanabilir; ancak bu durum Türkçe dokümantasyon ve Türkçe açıklama zorunluluğunu ortadan kaldırmaz.

## 2. Ürün vizyonu

Tabulith, tek bir dosya okuyucu uygulamasından daha fazlasıdır. Üç katmanlı bir ürün ailesidir:

1. **Tabulith PWA:** Tarayıcıda çalışan, desteklenen platformlarda kurulabilen ve ilk çevrimiçi kurulumdan sonra çevrimdışı kullanılabilen uygulama.
2. **Tabulith SDK:** Ayrıştırma, doğrulama, profil, şema ve dışa aktarma işlevlerini başka projelerde kullanılabilir bağımsız paketler halinde sunar.
3. **Tabulith Software Factory:** Kod geliştirme, test, paketleme, sürümleme ve yayınlama işlerini otomatikleştiren, güvenlik sınırları olan LLM ajanı ve CI/CD düzeni.

Ürün, masaüstü kurulum dosyasına bağımlı olmayacaktır. Electron veya Tauri ilk sürüm kapsamına dahil değildir. İleride özel bir ihtiyaç doğarsa aynı SDK yeniden kullanılabilir; fakat masaüstü kabuğu ayrı bir karar ve ayrı bir sürüm kapsamı olur.

## 3. Ürün hedefleri

- Operatör dökümü dosyalarını yerel cihazda okuyup tek bir standart veri modeline dönüştürmek.
- Dosyalar, numaralar, parolalar ve kayıt içeriği için sunucuya yükleme gerektirmemek.
- İlk başarılı çevrimiçi kurulumdan sonra uygulama kabuğunun ve seçilmiş motorların çevrimdışı açılmasını sağlamak.
- Aynı ayrıştırma motorunu başka web projelerinde ve desteklenen JavaScript/TypeScript çalışma ortamlarında kullanıma açmak.
- Her kayıt için kaynak konumu ve uyarı bilgisi sağlayarak denetlenebilirlik oluşturmak.
- Yanlış kesinleştirmeyi ve sessiz kayıt kaybını sıfıra indirmeyi hedeflemek.
- Geliştirme ve rutin yayın sürecini test kapılarıyla mümkün olduğunca otonom hale getirmek.

## 4. Ürün kapsamı ve kapsam dışı işler

### 4.1 İlk ürün kapsamı

- `.csv`, `.xlsx`, `.xls`, metin tabanlı `.pdf` dosyalarının tanınması ve ayrıştırılması.
- Taranmış PDF için isteğe bağlı, yerel çalışan OCR adaptörü.
- Parola korumalı dosyalar için yalnızca tarayıcıda gerçekten desteklenen şifreleme/biçim kombinasyonları.
- `.zip` kapsayıcısının güvenli incelenmesi ve desteklenen üyelerin işlenmesi.
- Operatör/kurum format profilleri ve sürümlü kod sözlükleri.
- Telefon, tarih-saat, süre, yön ve kayıt türü normalizasyonu.
- JSONL ve CSV dışa aktarma; her işlem için `manifest.json`.
- Sayım mutabakatı, kabul/inceleme/atlanan kayıt ayrımı ve hata raporu.
- Yerel dosya işleme, PWA, çevrimdışı uygulama kabuğu ve güncelleme yönetimi.

### 4.2 İlk ürün kapsamı dışında

Uygulama aşağıdakileri yapmayacaktır:

- Kişinin kimliğini, adresini, kesin konumunu veya hareketlerini çıkarmak/tahmin etmek.
- Sosyal ağ, ilişki, davranış, profil veya iletişim yoğunluğu analizi yapmak.
- Kayıtlardan suç, kusur, niyet, hukuki sonuç veya kişi hakkında değer yargısı üretmek.
- Numara sahibini veya güncel operatörü ön ekten tahmin etmek.
- Operatör sistemlerine bağlanmak veya yetkisiz veri sorgulamak.
- Parola kırmak, brute-force yapmak, erişim kontrolünü aşmak veya DRM/şifreleme korumasını atlatmak.
- Varsayılan olarak dosyaları, parolaları, ham kayıtları veya hash'leri bir sunucuya göndermek.
- Dosya içindeki makro, script, PDF JavaScript'i, harici bağlantı veya gömülü programı çalıştırmak.
- Ham dökümleri bulutta saklamak, merkezi kullanıcı hesabı veya bulut senkronizasyonu sağlamak.
- Otomatik hukuki değerlendirme, raporlama veya grafik/ilişki analizi yapmak.

Araç yalnızca kullanıcının işlemeye yetkili olduğu dosyalarda ve uygun amaçla kullanılmalıdır. Yazılım bu yetkiyi doğrulamaz ve hukuki danışmanlık sunmaz.

---

# BÖLÜM B — TEKNİK MİMARİ

## 5. Mimari kararlar

### 5.1 Ana teknoloji yığını

Aşağıdaki yığın başlangıç standardıdır. Sürümler uygulamaya başlandığı tarihte kararlı ve birbiriyle uyumlu sürümler olarak seçilir; rastgele `latest` bağımlılıkları kullanılmaz.

| Katman                 | Standart tercih                                | Not                                               |
| ---------------------- | ---------------------------------------------- | ------------------------------------------------- |
| Dil                    | TypeScript                                     | `strict: true`; `any` kullanımına istisna gerekir |
| UI                     | React                                          | UI, parser çekirdeğinden ayrı                     |
| Build/dev server       | Vite                                           | Statik çıktı üretir                               |
| PWA                    | `vite-plugin-pwa` + Workbox                    | Manifest, service worker, precache                |
| Monorepo               | pnpm Workspaces                                | Tek repo, çoklu bağımsız paket                    |
| Test                   | Vitest                                         | Birim, sözleşme ve parser testleri                |
| E2E                    | Playwright                                     | Browser iş akışları ve regresyon                  |
| UI test                | React Testing Library                          | Kullanıcı davranışı odaklı                        |
| PDF                    | Mozilla PDF.js (`pdfjs-dist`)                  | Yerel worker ve metin koordinatları               |
| OCR                    | Tesseract.js veya testle doğrulanan eşdeğer    | WASM, yerel worker ve indirilebilir dil verisi    |
| Spreadsheet            | Lisansı ve davranışı doğrulanmış JS/TS okuyucu | XLSX ve BIFF desteği ayrı test edilir             |
| Worker                 | Web Workers                                    | Ağır iş UI thread dışında                         |
| Tercih/profil depolama | IndexedDB                                      | Yalnız kullanıcı kontrollü küçük yapılandırma     |
| Büyük geçici alan      | OPFS, destekleniyorsa                          | Geçici veri; kalıcı arşiv değildir                |
| Yayın                  | GitHub Actions + GitHub Pages                  | Sunucu tarafı kod yok                             |
| Paket yayını           | npm + OIDC Trusted Publishing                  | Uzun ömürlü publish token kullanılmaz             |

Ajan, bu listede bulunan bir kütüphaneyi otomatik olarak ekleyemez. Her bağımlılık için lisans, bakım durumu, güvenlik uyarıları, boyut/performance etkisi, tarayıcı uyumluluğu ve gerçek örnek dosya testi incelenmelidir.

### 5.2 Katmanların sorumlulukları

**`apps/web`** yalnızca kullanıcı arayüzü, dosya seçimi, iş durumu, yerel depolama adaptörleri, PWA kaydı ve çıktı indirme sorumluluğu taşır.

**`packages/parser-core`** dosya formatı seçimi, adaptör orkestrasyonu, olay akışı, iptal, profil çözümleme, satır muhasebesi ve manifest oluşturma işlerini yapar. React, DOM, `window`, `document`, Service Worker veya belirli UI kütüphanesine bağımlı olamaz.

**`packages/record-schema`** public kayıt/manifest tiplerini, şema doğrulayıcılarını ve sürüm kurallarını içerir.

**`packages/adapters/*`** yalnız belirli girdi biçimini okur. Bir adaptör başka bir dosya türünün sorumluluğunu üstlenemez.

**`packages/profiles/*`** operatör/kurum şablonlarını ve sözlükleri taşır. Parser içine operatör adı veya sütun sırası sabit kodlanmaz.

**`packages/export-*`** ortak kayıtları JSONL/CSV gibi çıktılara dönüştürür. Kaynak dosyayı değiştirmez.

**`apps/web` ile SDK arasında bağımlılık yönü yalnızca UI → SDK olmalıdır.** SDK, UI'ya bağımlı olamaz.

## 6. Monorepo dizin yapısı

Aşağıdaki yapı hedef yapıdır. İlk geliştirme aşamasında bütün modüllerin boş paket olarak açılması gerekmez; ihtiyaç sırasına göre eklenir. Ancak paket sınırları ve adları değiştirilmeyecek şekilde tasarlanmalıdır.

```text
tabulith/
├─ AGENTS.md
├─ README.md
├─ LICENSE
├─ SECURITY.md
├─ CONTRIBUTING.md
├─ CODE_OF_CONDUCT.md
├─ CHANGELOG.md
├─ pnpm-workspace.yaml
├─ package.json
├─ pnpm-lock.yaml
├─ tsconfig.base.json
├─ .editorconfig
├─ .gitignore
├─ .npmrc
├─ .changeset/
├─ .github/
│  ├─ CODEOWNERS
│  ├─ dependabot.yml
│  └─ workflows/
│     ├─ ci.yml
│     ├─ deploy-pages.yml
│     ├─ release.yml
│     ├─ publish-packages.yml
│     └─ security.yml
├─ apps/
│  └─ web/
│     ├─ public/
│     │  ├─ icons/
│     │  └─ offline.html
│     ├─ src/
│     │  ├─ app/
│     │  ├─ components/
│     │  ├─ features/
│     │  ├─ i18n/
│     │  ├─ workers/
│     │  ├─ storage/
│     │  └─ pwa/
│     ├─ index.html
│     ├─ manifest.webmanifest
│     ├─ vite.config.ts
│     └─ package.json
├─ packages/
│  ├─ record-schema/
│  ├─ parser-core/
│  ├─ adapter-csv/
│  ├─ adapter-xlsx/
│  ├─ adapter-xls/
│  ├─ adapter-pdf/
│  ├─ adapter-ocr/
│  ├─ adapter-zip/
│  ├─ profile-telecom-tr/
│  ├─ validation/
│  ├─ export-jsonl/
│  ├─ export-csv/
│  ├─ worker-protocol/
│  └─ react-components/          # İhtiyaç doğarsa, çekirdekten bağımsız
├─ fixtures/
│  ├─ synthetic/
│  ├─ golden/
│  └─ README.md
├─ docs/
│  ├─ architecture.md
│  ├─ data-schema.md
│  ├─ supported-formats.md
│  ├─ privacy.md
│  ├─ offline-and-pwa.md
│  ├─ operator-profiles.md
│  ├─ development.md
│  └─ release-process.md
└─ scripts/
   ├─ verify-package-boundaries.ts
   ├─ verify-no-sensitive-fixtures.ts
   └─ check-release-readiness.ts
```

Paket dizini adı `adapter-csv` ise yayımlanan npm adı `@tabulith/adapter-csv` olur. npm scope alınamazsa yalnız scope değişir; paket adlarının geri kalanı korunur.

## 7. Ortak çekirdek ve adaptör sözleşmesi

### 7.1 Adaptör arayüzü

Her adaptör aşağıdaki kavramları uygulamalıdır. Gerçek TypeScript imzaları kodlama sırasında `record-schema` ve `parser-core` ile birlikte oluşturulur; arayüz sözleşmesi PR'da ayrıca test edilir.

- `id`: benzersiz, kebab-case adaptör kimliği.
- `version`: SemVer.
- `supportedFormats`: tanınan gerçek biçim kombinasyonları.
- `probe(input)`: dosya imzası/iç yapı üzerinden destek olasılığını değerlendirir; dosya uzantısına tek başına güvenmez.
- `inspect(input, context)`: sayfa/çalışma sayfası/tablo yapısı ve metadata keşfi yapar.
- `parse(input, context)`: kayıtları akış halinde üretir.
- `capabilities`: parola, OCR, streaming, worker ve browser desteğini makine okunabilir biçimde bildirir.

Bir adaptör, desteklemediği şifreleme veya BIFF sürümünü başarıyla okumuş gibi davranamaz. `probe` sonucunun belirsiz olduğu durumda en yüksek puanlı adaptör seçilip sessizce devam edilmez; açık hata/inceleme durumu oluşur.

### 7.2 Akış tabanlı işleme

Parser, büyük dosyaları tek seferde yüz binlerce nesneye dönüştürmek zorunda kalmamalıdır. Public API mümkün olduğunca `AsyncIterable`/async generator mantığıyla kayıtları üretmelidir.

Önerilen kullanım şekli:

```ts
const run = await parser.createRun({
  input: inputSource,
  profile: telecomTrProfile,
  limits: defaultLimits,
  signal: abortController.signal,
});

for await (const event of run.events()) {
  switch (event.type) {
    case "record":
      // Kayıt akışını dışa aktarıcıya aktar.
      break;
    case "progress":
      // Arayüzde aşama ve ilerleme göster.
      break;
    case "warning":
      // Kayıt veya kaynak birimine bağlı uyarıyı işle.
      break;
    case "complete":
      // Manifest ve sayım özetini al.
      break;
  }
}
```

Bu örnek sözleşme anlatımıdır; ajan gerçek tipi `packages/worker-protocol` ve `packages/parser-core` içerisinde netleştirip test etmelidir.

### 7.3 Worker iletişim protokolü

- Ayrıştırma ana UI thread üzerinde çalıştırılmamalıdır.
- Worker mesajları JSON-uyumlu/structured-clone uyumlu veri taşımalıdır; fonksiyon, DOM düğümü, React nesnesi veya parola log mesajı gönderilmez.
- Büyük `ArrayBuffer` verileri mümkün olduğunda transferable olarak aktarılmalıdır; gereksiz kopya yaratılmamalıdır.
- Her işlem `jobId` ile ilişkilendirilmelidir.
- İptal mesajı desteklenmelidir. İptal edildiğinde worker temizliği ve geçici verilerin silinmesi yapılmalıdır.
- UI kapanırsa veya worker hata verirse iş kontrollü olarak başarısız sayılmalı; yarım dosya başarılı çıktı gibi sunulmamalıdır.
- Worker mesajlarında `progress`, `record`, `warning`, `error`, `complete`, `cancel` olayları standartlaştırılmalıdır.

### 7.4 Ortamdan bağımsız çekirdek

`parser-core`, `record-schema`, doğrulama ve dışa aktarma paketleri tarayıcıya özgü `window`, `document`, `FileSystemHandle`, React veya Service Worker API'lerine doğrudan bağımlı olamaz.

Girdi, ortamdan bağımsız bir `InputSource` soyutlaması ile verilmelidir. Tarayıcı `File` adaptörü ayrı paket/katmanda bulunur. İleride Node.js, Deno veya başka bir web uygulaması bağlayıcı adaptör yazabilir.

---

# BÖLÜM C — PWA, ÇEVRİMDIŞI ÇALIŞMA VE KULLANICI DENEYİMİ

## 8. PWA gereklilikleri

### 8.1 Temel ilke

Tabulith'in birincil dağıtımı web/PWA'dır. Aynı uygulama masaüstü ve mobil tarayıcıda çalışır; PWA kurulum özelliği yalnız destekleyen tarayıcı ve işletim sistemlerinde sunulur.

**“Her cihazda aynı kurulum/özellik garantisi” verilmeyecektir.** Browser installability, ana ekrana ekleme, dosya sistemi API'leri ve çevrimdışı depolama platforma göre değişir. Uygulama önce standart web yetenekleriyle çalışmalı; gelişmiş özellikler feature detection ile açılmalıdır.

### 8.2 PWA manifest

- `manifest.webmanifest` zorunludur.
- `name`: `Tabulith Kayıtlar`.
- `short_name`: `Tabulith`.
- `description`: Türkçe ve İngilizce karşılığı.
- `start_url`, `scope`, `id` GitHub Pages alt yolunu hesaba katmalıdır.
- `display: standalone` tercih edilir; desteklenmeyen durumlarda normal web açılışı sürer.
- Uygun 192×192 ve 512×512 ikonlar, maskable ikon ve tema renkleri sağlanmalıdır.
- PWA HTTPS üzerinden yayınlanmalıdır.
- Uygulama adı ve ikon için marka varlıkları `apps/web/public/icons` altında tutulmalıdır.

### 8.3 Çevrimdışı garanti sınırı

Çevrimdışı mod şu şekilde tanımlanır:

1. Kullanıcı uygulamayı en az bir kez internet bağlantısıyla başarıyla açmış olmalıdır.
2. Service worker kurulmuş ve gerekli uygulama kabuğu dosyalarını önbelleğe almış olmalıdır.
3. İlgili ayrıştırma adaptörü ve bağımlılıkları önceden uygulama paketine dahil edilmiş veya kullanıcı tarafından önceden indirilmiş olmalıdır.
4. OCR kullanılacaksa gerekli WASM dosyaları ve ilgili dil modeli indirilmiş/önbelleğe alınmış olmalıdır.
5. Tarayıcı uygulama verisini/önbelleği kullanıcı tarafından silmemiş ve depolama alanı tarayıcı tarafından tahliye edilmemiş olmalıdır.

İlk ziyaretin internetsiz yapılabileceği veya tarayıcı önbelleğinin sonsuza kadar saklanacağı iddia edilemez.

### 8.4 Service worker ve cache politikası

- `vite-plugin-pwa` + Workbox başlangıç tercihidir.
- Uygulama shell'i, kendi origin'inde barındırılan hash'li JS/CSS, ikonlar ve zorunlu statik varlıklar precache edilmelidir.
- Runtime CDN bağımlılığı kullanılmamalıdır. Font, JS, WASM, OCR ve PDF worker dosyaları üretim build'ine dahil edilmeli veya kontrollü aynı-origin indirme/önbellek akışından geçmelidir.
- Seçilen kullanıcı dosyaları, ham kayıtlar, parolalar, indirilen JSONL/CSV çıktıları service worker cache'ine konulamaz.
- Kullanıcı dosyası istekleri hiçbir zaman service worker üzerinden sunucuya upload olarak yönlendirilmez.
- Cache adları/sürümleri uygulama build'iyle ilişkilendirilmelidir. Eski cache temizliği kontrollü yapılmalıdır.
- Önceki uygulama sürümü devam eden iş varken aniden devre dışı bırakılamaz.
- Güncelleme arka planda indirilebilir; uygulama işlem sürerken reload/activation yapmamalıdır. Yeni sürüm, aktif işler tamamlandığında güvenli biçimde uygulanır.
- Kullanıcıya `offlineReady`, `updateAvailable`, `updateApplied` ve `offlineAssetsMissing` durumları gösterilmelidir.
- Güncelleme hatası eski çalışan sürümü bozmayacak şekilde geri alınabilir olmalıdır.

### 8.5 Çevrimdışı OCR paketleri

- OCR dil modelleri büyük olabileceği için ana uygulama kabuğuna tüm diller eklenmez.
- Kullanıcı OCR özelliğini ilk kez etkinleştirdiğinde dil paketi boyutu ve dili gösterilir.
- Türkçe temel dil paketi `tur`; gerekiyorsa ayrıca `eng` paketi sunulur.
- İndirme tamamlandığında hash/ bütünlük kontrolü yapılır ve aynı origin depolamasına alınır.
- Modelin kaynak lisansı ve dağıtım koşulları dokümante edilir.
- CDN üzerinden çalışma zamanı model indirme varsayılan değildir. İnternet yoksa eksik model açık biçimde bildirilir.

## 9. Tarayıcı ve cihaz uyumluluğu

- Temel uygulama güncel Chrome, Edge, Firefox ve Safari sürümlerinde test edilmelidir.
- Mobil temel çalışma testileri Android Chrome ve iOS Safari üzerinde yapılmalıdır.
- İlk kararlı sürümde “son iki kararlı ana sürüm” test hedefidir; her yayınla test edilen gerçek sürümler `docs/browser-support.md` içinde güncellenir.
- PWA kurulumu desteklenmiyorsa standart web uygulaması yine çalışmalıdır.
- Dosya seçimi temel yol olarak standart `<input type="file">` ve drag/drop üzerinden yapılır.
- File System Access API gibi gelişmiş API'ler yalnız feature detection ile ek kolaylık sağlayabilir. Temel işlev bu API'lere bağımlı olamaz.
- UI dar ekranlarda ve dokunmatik kullanımda erişilebilir olmalıdır.
- Büyük dosyaların mobil cihazda işlenmesi bellek sınırlarına bağlıdır; test edilmemiş boyutlar destekleniyor diye duyurulamaz.

## 10. Yerel depolama politikası

- Kullanıcı dosyası ve çıkarılmış iletişim kayıtları varsayılan olarak kalıcı depoya yazılmaz.
- `IndexedDB` yalnızca tercih, dil, uygulama ayarı, kullanıcı profili ve indirilmiş doğrulanmış statik dil paketleri gibi açıkça belirlenmiş verileri tutabilir.
- Kullanıcının açıkça “bu işi kaydet” demediği durumda ayrıştırılmış kayıtlar sayfa yenilenince veya iş tamamlanınca kalıcı saklanmaz.
- OPFS destekleniyorsa büyük geçici veriler için kullanılabilir; işlem sonu temizlik yapılmalıdır.
- `navigator.storage.estimate()` ile depolama durumu kontrol edilebilir. `navigator.storage.persist()` yalnız isteğe bağlıdır; başarılı olacağı varsayılmaz.
- Kullanıcıya yerel veriyi temizleme seçeneği sağlanmalıdır.
- Tarayıcı depolamasının silinebileceği ve tek kopya olarak kullanılmaması gerektiği açıklanmalıdır.
- `localStorage` içine parola, dosya içeriği, telefon numarası veya kayıt çıktısı konulamaz.

## 11. PWA kullanıcı arayüzü

İlk sürüm arayüzünde aşağıdaki işlevler bulunmalıdır:

1. Dosya seçme ve sürükle-bırak alanı.
2. Dosya adı, boyutu, tespit edilen format ve destek durumu.
3. Gerekirse parola isteme alanı; parola görünürlüğünü aç/kapat seçeneği.
4. Profil seçimi; bilinmeyen profile otomatik kesin eşleme yapılmaz.
5. İşleme aşaması, ilerleme, iptal ve hata bilgisi.
6. Kabul edilen, incelemeye ayrılan ve atlanan kayıt sayıları.
7. Sayfa/çalışma sayfası sayım tablosu.
8. Uyarı/hata kodlarının Türkçe açıklamaları.
9. JSONL, CSV ve manifest indirme.
10. Uygulama sürümü, şema sürümü, çevrimdışı hazır olma ve güncelleme durumu.
11. Veri yerel işleniyor açıklaması ve açık gizlilik politikası.

Araç analiz/raporlama ürünü değildir. Özet ekranı yalnızca işleme ve doğrulama muhasebesi sunar; kişi veya iletişim davranışı hakkında yorum yapmaz.

---

# BÖLÜM D — DOSYA OKUMA VE VERİ DOĞRULUĞU

## 12. Girdi dosyası destek matrisi

| Girdi                | Hedef düzey              | Kurallar                                                          |
| -------------------- | ------------------------ | ----------------------------------------------------------------- |
| `.csv`               | İlk sürümde tam hedef    | Kodlama, delimiter, quote ve mantıksal satır tespiti              |
| `.xlsx`              | İlk sürümde tam hedef    | Çok sayfa, gizli sayfa, birleştirilmiş hücre, formül/cache ayrımı |
| Metin tabanlı `.pdf` | İlk sürümde tam hedef    | Kelime/blok koordinatları ve sayfa bazlı satır/sütun analizi      |
| `.xls` / BIFF        | Kısıtlı/iteratif         | Gerçek BIFF sürümü ve özellik testine bağlı                       |
| Taranmış `.pdf`      | İsteğe bağlı OCR         | Her sayfa için ayrı OCR; OCR kayıtları inceleme statüsü           |
| Şifreli `.xlsx`      | Adaptör yeteneğine bağlı | Agile/Standard/CryptoAPI ayrı test edilir                         |
| Şifreli `.xls`       | Deneyselden başlayabilir | FILEPASS/XOR/RC4 yöntemleri ayrı test edilir                      |
| Şifreli `.pdf`       | Adaptör yeteneğine bağlı | Kütüphane desteği doğrulanır; parola kullanıcıdan alınır          |
| Şifreli `.zip`       | Adaptör yeteneğine bağlı | ZipCrypto/AES ayrı test edilir; güvenli kota zorunlu              |

Bir biçim veya şifreleme kombinasyonu için test örneği, doğrulanmış beklenen kayıt ve tarayıcı uyumluluk testi yoksa “tam destek” yazılamaz. Uygulama destek matrisi dinamik olarak adaptör `capabilities` bilgisinden üretilmelidir.

## 13. Dosya tanıma ve güvenli alım

- Dosya uzantısı tek başına biçim kanıtı değildir.
- Dosya imzası ve kapsayıcı yapısı incelenmelidir.
- Uzantı/içerik uyuşmazlığı `EXTENSION_MISMATCH` uyarısıdır.
- OLE/CFB imzası tek başına şifreli XLSX anlamına gelmez; içerideki akışlar incelenmelidir.
- ZIP imzası tek başına üyelerin şifresiz olduğu anlamına gelmez; üye başlıkları ayrıca değerlendirilmelidir.
- PDF'de `/Encrypt` gibi bir metnin ham dosya içinde aranması tek başına yeterli şifre tespit mekanizması değildir; PDF okuyucunun gerçek güvenlik durumu kullanılmalıdır.
- Dosya adı güvenilir veri değildir; uzunluk ve tehlikeli karakterler kontrol edilmelidir.
- MIME türü kullanıcı tarafından sağlanabileceği için güvenlik doğrulamasının tek dayanağı olamaz.
- Bozuk, kesilmiş veya biçimi belirsiz dosya için kontrollü hata üretilmelidir.

## 14. Kaynak kotaları ve performans sınırları

Uygulama sınırsız bellek, işlem süresi veya disk kullanamaz. Aşağıdaki sınırlar tek bir merkezi `ProcessingLimits` yapılandırmasında tanımlanmalıdır:

- tek dosya azami boyutu;
- bir işteki dosya sayısı ve toplam boyut;
- arşiv üye sayısı;
- tek üye ve toplam açılmış arşiv boyutu;
- sıkıştırma oranı eşiği;
- arşiv iç içe geçme derinliği;
- PDF sayfa sayısı ve sayfa geometrisi sınırları;
- Excel sayfa/satır/sütun sınırları;
- azami kayıt sayısı;
- tek iş için zaman aşımı;
- OCR sayfa ve piksel sınırları.

Bu limitler `MAX_*` sabitlerine dağılmamalı; tek yerde tanımlanmalı ve UI'da kullanıcıya etkisi açıklanmalıdır. Başlangıç limitleri gerçek düşük/orta seviye cihaz performans testlerinden sonra sabitlenir. Ölçüm yapılmadan “250 MB dosyaları tüm cihazlarda işler” gibi iddialar kullanılmaz.

Sınır aşımı `RESOURCE_LIMIT_EXCEEDED` veya ilgili özel hata ile işlemeyi kontrollü durdurur. Uygulama belleği tüketip sekmeyi çökertmek kabul edilemez.

## 15. CSV kuralları

- Kodlama tespitinde sırasıyla BOM, katı UTF-8 ve izin verilen yerel kodlama adayları değerlendirilir.
- Türkçe Windows-1254 gibi kodlamalar yalnız doğrulanan örnek ve yapılandırma ile kullanılmalıdır.
- Bozuk byte dizileri sessizce `�` karakterine dönüştürülerek doğruymuş gibi sunulamaz.
- Ayırıcı adayları virgül, noktalı virgül, sekme ve pipe (`|`) olmalıdır.
- Sniffer/heuristic çıktısı tek başına kesin karar değildir. Birden çok ayırıcı benzer derecede olasıysa `DELIMITER_AMBIGUOUS` oluşur.
- Tırnaklı ayırıcı, escape, hücre içi satır sonu ve BOM test edilmelidir.
- Çoklu boşlukla sütun ayırımı CSV varsayımı değildir; sabit genişlikli metin ayrı adapter/profil olmalıdır.
- Mantıksal CSV kayıt numarası ile fiziksel dosya satır aralığı ayrı tutulmalıdır.
- Baştaki sıfırlar korunur; numeric cast yapılmaz.

## 16. Excel kuralları

### 16.1 XLSX

- Salt okunur açılır.
- Varsayılan olarak tüm worksheet'ler incelenir. Gizli sayfalardan kayıt alınırsa `SHEET_HIDDEN` uyarısı verilir. Hariç tutulan sayfalar manifest'te listelenir.
- Chart sheet veya tablo dışı nesneler kayıt tablosu sayılmaz.
- Birleştirilmiş hücrelerde yalnız sol üst hücre gerçek değer kabul edilir; diğer hücreler otomatik doldurulmaz.
- Formüller çalıştırılmaz, yeniden hesaplanmaz ve dış bağlantı takip edilmez.
- Formül metni ve varsa dosyada kayıtlı cached value birbirinden ayrı tutulur.
- Cached value yoksa değer `null` olur ve `FORMULA_CACHE_MISSING` üretilir.
- Makrolar ve gömülü scriptler çalıştırılmaz.
- Excel sayısal hücrelerinde baştaki sıfır kaybolmuşsa yalnız biçim açıkça ve tek anlamlı şekilde geri kazandırıyorsa görüntülenen değer türetilebilir; ham değer ve biçim korunur. Belirsiz durumda `POSSIBLE_LEADING_ZERO_LOSS` verilir.

### 16.2 XLS / BIFF

- BIFF sürümü ve desteklenen kayıt türleri tespit edilir.
- Desteklenmeyen hücre/şifreleme yapısı sessizce atlanmaz.
- Şifreli XLS'de `FILEPASS` ve gerçek şifreleme yöntemi incelenir.
- XOR eski obfuscation yöntemi olarak tanımlanır; güçlü şifreleme gibi sunulmaz.
- BIFF için her desteklenen sürüm/özellik kombinasyonu test matrisinde belirtilir.

### 16.3 Excel kaynak konumu

- `sheetIndex` ve `rowNumber` 1 tabanlı kaynak konumudur.
- `sheetName` kaynak sayfa adıdır.
- Tamamen boş satır kayıt olmaz ancak muhasebe sayımına boş satır kategorisiyle dahil edilebilir.

## 17. PDF kuralları

- PDF her sayfa için ayrı değerlendirilir; aynı PDF içinde text, scan ve karma sayfa bulunabilir.
- Önce PDF text layer'dan kelime/blok ve koordinat verisi alınır.
- Düz metin sırası doğal okuma sırası kabul edilmez.
- Satır gruplama, font/yazı yüksekliği, koordinat, sayfa ölçeği ve yakın satır geometrisine göre yapılır; tek sabit piksel toleransı yeterli değildir.
- Sayfa rotation/crop box dikkate alınır.
- Önce gerçek başlık satırı ve profil; bulunmuyorsa birden fazla tutarlı veri satırının koordinat örüntüsü kullanılır. “En çok hücreli satır” otomatik doğru başlık sayılmaz.
- Boş yönlendirme hücresi diğer sütunları kaydırmamalıdır.
- Sağa yaslı süre sütunu yalnız hücre merkeziyle değil kenar, içerik biçimi ve komşu satır örüntüsüyle değerlendirilmelidir.
- Aynı yatay çizgide iki kayıt bulunuyorsa kayıtlar yalnız kelime sayısına bakılarak bölünemez.
- Sayfa sonunda bölünmüş kayıt yalnız tek ve çelişkisiz bir birleştirme adayı varsa birleştirilir. Birden fazla aday varsa `PAGE_BOUNDARY_FRAGMENT` oluşur ve kayıt incelemeye alınır.
- Başlık yalnız gerçek başlık doğrulandıysa atılır.
- Altbilgi, sayfa numarası, sorgu kriteri, tarih aralığı, toplam ve lejant kayıt değildir; atlama sınıfı manifest'e eklenir.
- Türkçe/ASCII karşılıkları eşleştirmede kullanılabilir; ham çıkarılan metin değiştirilmez.
- `kaynak.sinir_kutusu_pt` PDF sayfa koordinatlarında tutulur.

## 18. OCR kuralları

- OCR son çaredir; yalnız text layer yetersiz olan sayfalarda çalıştırılır.
- Dil modeli dosyaya göre seçilir; Türkçe `tur`, gerekirse `eng`.
- Motor, motor sürümü, WASM sürümü, dil modeli sürümü/hash'i ve ayarları manifest'te bulunur.
- OCR confidence değeri saha testiyle kalibre edilmedikçe gerçek doğruluk olasılığı olarak sunulamaz.
- OCR ile üretilmiş kayıtların varsayılan `kalite.durum` değeri `inceleme` olur.
- OCR sonucu 0/O, 1/I, 5/S, 8/B gibi karakterleri kesinleştirmek için tahmin yapılmaz; ham OCR metni korunur, uyarı eklenir.
- OCR sınırları, sayım eşitliği ve örnekli doğrulama zorunludur.
- OCR dosyası veya sayfa verisi bulut OCR servisine gönderilemez.

## 19. Şifreli dosyalar

### 19.1 Genel parola davranışı

- Parola kullanıcıdan işlem anında alınır; log, URL, localStorage, IndexedDB, manifest ve çıktı içine yazılmaz.
- Parola otomatik tekrar kullanılmak üzere saklanmaz.
- Brute-force, parola listesi, parola kırma veya koruma atlatma yoktur.
- Yanlış parola, desteklenmeyen şifreleme ve bozuk dosya ayrı hata kodlarıdır.
- Şifre çözme desteklenen adaptörde ve mümkün olduğunca bellek içinde yapılır.
- Tarayıcı kitaplığı düz kopyayı diske yazmak zorundaysa işlem varsayılan olarak reddedilir; bu davranış ayrıca güvenlik değerlendirmesine tabidir.

### 19.2 OOXML / XLSX

- Şifreli OOXML dosyası OLE/CFB kapsayıcı içinde olabilir.
- `EncryptionInfo` ve `EncryptedPackage` yapıları birlikte kontrol edilir.
- Agile, Standard ve CryptoAPI algoritmaları sabit varsayımla değil dosyanın parametrelerinden okunur.
- Agile her dosyada AES-256 + SHA-512 varsayımıyla işlenmez.
- Kullanılan şifre çözme kitaplığı, lisansı, algoritma desteği ve gerçek dosya testleri açıkça belgelenmelidir.

### 19.3 BIFF / XLS

- `Workbook`/`Book` akışı ve `FILEPASS` kaydı incelenir.
- XOR, RC4 ve RC4 CryptoAPI ayrı destek seviyeleridir.
- Desteklenmeyen kombinasyon `ENCRYPTION_UNSUPPORTED` üretir.

### 19.4 PDF

- PDF kütüphanesinin parola doğrulama ve güvenlik handler desteği esas alınır.
- Kullanıcı parolasıyla metin okuyabilen belgeler yalnızca kitaplık ve test desteği varsa işlenir.

### 19.5 ZIP

- ZipCrypto ve WinZip AES ayrı değerlendirilir.
- `../`, mutlak path, sürücü harfi, sembolik link ve yol kaçışı içeren üyeler reddedilir.
- Arşiv açma kota, derinlik ve sıkıştırma oranı sınırına tabidir.
- Desteklenmeyen bir üye varsa iş “tamamlandı” değil “kısmi başarı” veya “inceleme gerekli” sayılmalıdır.

**Önemli:** Bu bölümün gereklilikleri ürün hedefidir; her dosya/algoritma kombinasyonunun modern tarayıcıda çalıştığı peşinen varsayılmaz. Çalışmayan kombinasyon için sunucuya dosya gönderme geçici çözümü yapılamaz. Adaptör destek matrisi açıkça güncellenir.

---

# BÖLÜM E — VERİ MODELİ, ALAN ADLARI VE DIŞA AKTARMA

## 20. Tek ve kanonik veri sözleşmesi

### 20.1 Dil ve katman ayrımı

Tabulith iki ayrı adlandırma katmanı kullanır:

1. **Kod ve SDK katmanı:** TypeScript değişkenleri, fonksiyonları, sınıfları, tipleri ve SDK iç nesneleri İngilizce `camelCase` kullanabilir. Örnek: `recordId`, `startedAtUtc`, `createParser()`.
2. **Kullanıcıya verilen veri katmanı:** JSONL kayıtları, CSV sütun başlıkları, manifest alanları, alan açıklamaları ve arayüz metinleri Türkçe olur. JSON alanları Türkçe sözcüklerin ASCII yazımıyla `snake_case` biçiminde yazılır. Örnek: `kayit_id`, `baslangic_utc`, `arayan_ham`.

JSON anahtarlarında Türkçe karakter yerine ASCII yazımı kullanılması bilinçli bir uyumluluk kararıdır. Örneğin `kayıt_id` yerine `kayit_id`, `başlangıç_zamanı` yerine `baslangic_zamani` kullanılır. Anlam Türkçedir; yazım programlama dilleri ve veri araçlarıyla daha uyumludur.

SDK iç nesnesi ile Türkçe dışa aktarma nesnesi arasında tek bir eşleme katmanı bulunur. Bu eşleme elle farklı modüllerde tekrarlanamaz; şema testleriyle doğrulanır. Kullanıcıya sunulan varsayılan JSONL ve CSV çıktısı Türkçedir. İngilizce dışa aktarma varsayılan olarak sunulmaz; ileride eklenirse ayrı ve açık kullanıcı seçeneği olur.

### 20.2 Türkçe kayıt veri modeli

Her JSONL satırı aşağıdaki yapıda tek bir kayıt nesnesi taşır. Ana alanlar her kayıtta bulunur. Bilinmeyen veya uygulanamayan değerler `null`, boş uyarı listesi `[]` olur. `undefined`, `NaN`, `Infinity` veya bilinmeyen değer yerine boş metin kullanmak yasaktır.

```json
{
  "sema_surumu": "1.2.0",
  "kayit_id": "sha256-tabanli-kararli-kimlik",
  "kaynak": {
    "dosya_adi": "sentetik-ornek.pdf",
    "dosya_sha256": "<64-hex-sha256>",
    "dosya_bicimi": "pdf",
    "kapsayici_bicim": null,
    "arsiv_uyesi_adi": null,
    "arsiv_uyesi_bicimi": null,
    "arsiv_uyesi_sha256": null,
    "sayfa_no": 1,
    "sayfa_satir_no": 1,
    "sayfa_adi": null,
    "sayfa_sirasi": null,
    "satir_no": null,
    "mantiksal_kayit_no": null,
    "fiziksel_satir_baslangici": null,
    "fiziksel_satir_bitisi": null,
    "sinir_kutusu_pt": {
      "x0": 42.0,
      "y0": 120.0,
      "x1": 550.0,
      "y1": 136.0
    }
  },
  "siniflandirma": {
    "ham_tip_kodu": "<ham-kod>",
    "kayit_turu": "bilinmiyor",
    "ham_yon_kodu": null,
    "yon": "bilinmiyor",
    "sozluk_kimligi": null,
    "sozluk_surumu": null
  },
  "taraflar": {
    "arayan_ham": "<ham-numara-a>",
    "aranan_ham": "<ham-numara-b>",
    "arayan_e164": null,
    "aranan_e164": null
  },
  "zaman": {
    "baslangic_ham": "<ham-tarih-saat>",
    "baslangic_yerel": null,
    "baslangic_utc": null,
    "saat_dilimi": null,
    "saat_dilimi_kaynagi": "bilinmiyor"
  },
  "sure": {
    "ham": null,
    "saniye": null
  },
  "veri_miktari": {
    "ham": "<ham-veri-miktari>",
    "bayt": null,
    "birim": null,
    "okunamadi": false
  },
  "ham_veri": {
    "cikarilan_satir": "<okunan-ham-satir>",
    "hucreler": null
  },
  "kalite": {
    "durum": "inceleme",
    "uyari_kodlari": ["TYPE_CODE_UNKNOWN", "PHONE_REGION_UNKNOWN", "TIMEZONE_UNKNOWN"]
  }
}
```

### 20.3 Alan tanımları ve izin verilen değerler

#### Ana alanlar

| Türkçe alan     | Tür    | Kural                                                |
| --------------- | ------ | ---------------------------------------------------- |
| `sema_surumu`   | string | Dışa aktarma kayıt şemasının SemVer sürümü           |
| `kayit_id`      | string | Aynı girdi ve aynı kaynak konumu için kararlı kimlik |
| `kaynak`        | object | Dosya ve kaynak konumu                               |
| `siniflandirma` | object | Ham tip/yön kodu ve sınıflandırma                    |
| `taraflar`      | object | Ham ve doğrulanmış iletişim numaraları               |
| `zaman`         | object | Ham/yerel/UTC zaman ve saat dilimi kaynağı           |
| `sure`          | object | Ham süre ve saniye karşılığı                         |
| `veri_miktari`  | object | Veri oturumu miktarı; uygulanamazsa alan yoktur      |
| `ham_veri`      | object | Kaynaktan çıkarılan ham metin/hücreler               |
| `kalite`        | object | Kabul/inceleme durumu ve uyarılar                    |

#### `kaynak`

| Alan                        | Tür          | Anlam                                                                    |
| --------------------------- | ------------ | ------------------------------------------------------------------------ |
| `dosya_adi`                 | string       | Kaynak dosyanın görünen adı                                              |
| `dosya_sha256`              | string       | Kaynak dosyanın SHA-256 özeti                                            |
| `dosya_bicimi`              | enum         | `csv`, `xlsx`, `xls`, `pdf`                                              |
| `kapsayici_bicim`           | enum/null    | Kapsayıcı biçim; örneğin `zip`                                           |
| `arsiv_uyesi_adi`           | string/null  | ZIP içindeki üye yolu                                                    |
| `arsiv_uyesi_bicimi`        | enum/null    | ZIP üyesinin gerçek biçimi                                               |
| `arsiv_uyesi_sha256`        | string/null  | Açılmış üye baytlarının SHA-256 özeti                                    |
| `sayfa_no`                  | integer/null | PDF sayfa numarası; 1 tabanlı                                            |
| `sayfa_satir_no`            | integer/null | PDF sayfa içi satır sırası; 1 tabanlı                                    |
| `sayfa_adi`                 | string/null  | Excel sayfa adı                                                          |
| `sayfa_sirasi`              | integer/null | Excel sayfa sırası; 1 tabanlı                                            |
| `satir_no`                  | integer/null | Excel kaynak satır numarası                                              |
| `mantiksal_kayit_no`        | integer/null | CSV mantıksal kayıt sırası                                               |
| `fiziksel_satir_baslangici` | integer/null | CSV fiziksel satır başlangıcı                                            |
| `fiziksel_satir_bitisi`     | integer/null | CSV fiziksel satır bitişi                                                |
| `sinir_kutusu_pt`           | object/null  | PDF sayfa koordinatlarında `{x0,y0,x1,y1}` sınır kutusu; point biriminde |

`sinir_kutusu_pt`, PDF dışındaki biçimlerde `null` olur.

#### `siniflandirma`

| Alan             | Tür         | İzin verilen değerler / anlam                                  |
| ---------------- | ----------- | -------------------------------------------------------------- |
| `ham_tip_kodu`   | string/null | Kaynakta aynen görülen tip kodu                                |
| `kayit_turu`     | enum        | `sesli`, `sms`, `mms`, `veri`, `diger`, `bilinmiyor`           |
| `ham_yon_kodu`   | string/null | Kaynakta görülen MO/MT veya diğer yön kodu                     |
| `yon`            | enum        | `gelen`, `giden`, `yonlendirilen`, `bilinmiyor`, `uygulanamaz` |
| `sozluk_kimligi` | string/null | Eşlemede kullanılan sözlük kimliği                             |
| `sozluk_surumu`  | string/null | Sözlük sürümü                                                  |

#### `taraflar`

| Alan          | Tür         | Anlam                                                    |
| ------------- | ----------- | -------------------------------------------------------- |
| `arayan_ham`  | string/null | Kaynaktan okunan arayan değeri                           |
| `aranan_ham`  | string/null | Kaynaktan okunan aranan değeri                           |
| `arayan_e164` | string/null | Doğrulanmış E.164 arayan numarası; doğrulanamazsa `null` |
| `aranan_e164` | string/null | Doğrulanmış E.164 aranan numarası; doğrulanamazsa `null` |

#### `zaman`

| Alan                  | Tür         | İzin verilen değerler / anlam                            |
| --------------------- | ----------- | -------------------------------------------------------- |
| `baslangic_ham`       | string/null | Kaynaktaki özgün tarih/saat gösterimi                    |
| `baslangic_yerel`     | string/null | ISO 8601 yerel tarih-saat; kaynak/offset bilgisi korunur |
| `baslangic_utc`       | string/null | UTC karşılığı; saat dilimi kesin değilse `null`          |
| `saat_dilimi`         | string/null | IANA saat dilimi adı; örneğin `Europe/Istanbul`          |
| `saat_dilimi_kaynagi` | enum        | `kaynak`, `profil`, `kullanici`, `bilinmiyor`            |

#### `sure`

| Alan     | Tür          | Anlam                                           |
| -------- | ------------ | ----------------------------------------------- |
| `ham`    | string/null  | Kaynaktaki özgün süre                           |
| `saniye` | integer/null | Saniye; açık sıfır `0`, eksik/bilinmeyen `null` |

#### `veri_miktari`

| Alan        | Tür          | Anlam                                                          |
| ----------- | ------------ | -------------------------------------------------------------- |
| `ham`       | string/null  | Kaynaktaki özgün veri miktarı                                  |
| `bayt`      | integer/null | Birimden bağımsız normalize bayt değeri                        |
| `birim`     | string/null  | Tanınan birim (`bayt`, `kb`, `mb`, `gb`, `tb`, `kib`, `mib` …) |
| `okunamadi` | boolean      | Ham değer bayt değerine dönüştürülemediyse `true`              |

`veri_miktari` yalnız veri oturumlarında veya kaynakta veri miktarı sütunu bulunduğunda yazılır. Diğer kayıtlarda alan hiç bulunmaz; bu "uygulanamaz" anlamına gelir. Boş hücre `ham: null`, `bayt: null`, `okunamadi: false` üretir. Kaynakta açık `0` değeri `bayt: 0` olur. Okunamayan değer `0` yapılmaz; `bayt: null`, `okunamadi: true` ve `DATA_VOLUME_UNREADABLE` uyarısı üretilir. Birim belirtilmemiş sayısal değer bayt kabul edilir. Türkçe yazımda nokta binlik, virgül ondalık ayırıcıdır; `kb`/`mb`/`gb`/`tb` ondalık (1000), `kib`/`mib`/`gib`/`tib` ikili (1024) çarpan kullanır.

#### `ham_veri`

| Alan              | Tür         | Anlam                                                                  |
| ----------------- | ----------- | ---------------------------------------------------------------------- |
| `cikarilan_satir` | string/null | CSV/PDF'den çıkarılan satır metni; Excel için genellikle `null`        |
| `hucreler`        | array/null  | Excel/CSV kaynak hücrelerinin sıralı temsili; PDF için `null` olabilir |

Her `hucreler[]` öğesi şu Türkçe alanları içerir: `indeks`, `adres`, `ham_deger`, `deger_turu`, `formul`, `hesaplanmis_deger`, `sayi_bicimi`. Kaynak türünün sağlamadığı alan `null` olur. Kaynak hücre sırası korunur.

#### `kalite`

| Alan            | Tür      | İzin verilen değerler / anlam                                       |
| --------------- | -------- | ------------------------------------------------------------------- |
| `durum`         | enum     | `kabul` veya `inceleme`                                             |
| `uyari_kodlari` | string[] | Sabit makine kodları; kullanıcıya gösterilen açıklamaları Türkçedir |

Uyarı kodları makineyle kararlı eşleşme amacıyla İngilizce `UPPER_SNAKE_CASE` kalabilir. Kodun açıklaması, çözüm önerisi ve arayüzde gösterilecek metin Türkçe olmak zorundadır.

### 20.4 `kayit_id` üretimi

`kayit_id` rastgele sıra numarası olmamalıdır. Aynı dosya aynı biçimde işlendiğinde kaynak konumu aynı olan kayıt kararlı kimlik almalıdır.

Kimlik girdisi en az şu öğelerden türetilmelidir:

- kaynak dosyanın SHA-256 özeti;
- ZIP üyesi varsa normalize üye yolu ve üye özeti;
- PDF sayfa + sayfa satırı/sınır kutusu;
- Excel sayfa sırası + satır numarası;
- CSV mantıksal kayıt numarası + fiziksel satır aralığı;
- kaynağa özgü yinelenen kayıt örnek sırası.

Bu bileşenlerden oluşturulan normalleştirilmiş kimlik girdisi SHA-256 ile özetlenir. Ham telefon numarası, abone adı veya diğer kişisel veri `kayit_id` içine doğrudan yazılamaz. Kimlik, kaynak dosyanın doğruluğunu veya hukuki geçerliliğini ispatlamaz.

### 20.5 Örnek değer kuralları

- Bilinmeyen kayıt türü `bilinmiyor`; bilinmeyen yön `bilinmiyor` olur.
- Bir kayda yön uygulanamıyorsa `uygulanamaz` yalnız profil bunu açıkça belirtiyorsa kullanılır.
- Bilinmeyen süre `null`; kaynakta açıkça sıfır ise `0` olur.
- Telefon numarası doğrulanamıyorsa E.164 alanı `null` olur; ham alan korunur.
- `baslangic_utc`, saat dilimi kesin değilse tahmin edilmez.
- OCR ile elde edilen kayıt `inceleme` durumunda olur.
- Belirsiz sütun/başlık/kod eşlemesi `inceleme` durumunda olur.

## 21. JSONL, CSV ve manifest çıktısı

### 21.1 JSONL

- UTF-8, BOM olmadan yazılır.
- Her fiziksel satır tam bir Türkçe alan adlarına sahip JSON nesnesidir.
- JSON array içine sarılmaz.
- Kayıt sırası kaynak sırasıdır.
- Kısmi yazma/iş iptalinde dosya tamamlandı olarak sunulmaz; geçici çıktı temizlenir veya açıkça `kismi` statüsüyle kullanıcıya gösterilir.
- `null` ve `0` ayrımı korunur.
- Alan adları Bölüm 20'deki Türkçe ASCII yazımıyla aynen kullanılır.

### 21.2 CSV

- CSV dışa aktarma JSONL ile aynı Türkçe alan eşlemesine dayanır.
- Sütun başlıkları Türkçedir; iç içe alanlar için noktalı yol veya açıkça belgelenmiş düzleştirilmiş ad kullanılır.
- UTF-8 BOM seçeneği elektronik tablo uyumluluğu için sunulabilir; varsayılan UTF-8'dir.
- Ayırıcı açıkça `,` veya kullanıcının seçtiği değer olur.
- Hücrelerde formül enjeksiyonuna yol açabilecek `=`, `+`, `-`, `@` başlangıçlı içerik güvenli dışa aktarma politikasına göre kaçışlanmalı/korunmalıdır. Ham değer değiştirilmeden JSONL'de tutulur; CSV'deki güvenli görüntüleme dönüşümü ayrı belgelenir.
- Kullanıcıya gösterilen kolon adları Türkçe olur. Programlama amacıyla SDK üzerinden alınan iç nesne alanları İngilizce kalabilir.
- Dışa aktarma isteğe bağlı maskeleme sunmalıdır: `maskParties` taraf ham/E.164 alanlarını maskeler; `includeRawData` verilmezse `maskParties` açıkken ham satır/hücreler de çıkarılır. Ham veriyi açıkça isteyen kullanıcı `includeRawData: true` vermelidir. Maskeleme durumu `numara_maskelendi` ve `ham_veri_dahil_edildi` alanlarıyla makine tarafından okunabilir olmalıdır.
- Maskeleme varsayılan olarak kapalıdır; ham veri içeren çıktı için kullanıcıya açık uyarı gösterilir.

### 21.3 `manifest.json`

Her dosya/iş için ayrı manifest oluşturulur. Manifest alan adları da Türkçe ASCII yazımıyla verilir. En az şu bilgileri içerir:

```json
{
  "bildirim_surumu": "1.1.0",
  "is_kimligi": "<uuid>",
  "uygulama_surumu": "<semver>",
  "ayristirici_surumu": "<semver>",
  "sema_surumu": "1.2.0",
  "olusturulma_zamani_utc": "<ISO-8601-UTC>",
  "disa_aktarim_dili": "tr-TR",
  "kaynak_dosya": {
    "dosya_adi": "<yerel-dosya-adi>",
    "dosya_boyutu_bayt": 0,
    "dosya_sha256": "<64-hex-sha256>",
    "dosya_bicimi": "pdf",
    "sifreli": false,
    "sifreleme_yontemi": null
  },
  "profil": {
    "profil_kimligi": null,
    "profil_surumu": null
  },
  "calisma_ortami": {
    "isleme_yontemi": "yerel_tarayici",
    "ocr_motoru": null,
    "ocr_motor_surumu": null,
    "ocr_dilleri": [],
    "saat_dilimi_veritabani_surumu": null,
    "telefon_metadata_surumu": null
  },
  "ozet": {
    "aday_kayit_sayisi": 0,
    "kabul_edilen_kayit_sayisi": 0,
    "inceleme_gerektiren_kayit_sayisi": 0,
    "atlanan_satir_sayisi": 0,
    "hata_sayisi": 0,
    "uyari_sayisi": 0,
    "sayim_mutabakati": "karsilastirilamiyor"
  },
  "kaynak_birimleri": [],
  "atlanan_ogeler": [],
  "hatalar": [],
  "uyari_kodlari": []
}
```

Manifest içinde abone numarası, kullanıcı adı, arama kriteri gibi kaynak üstverisi varsayılan olarak saklanmaz. Yalnız teknik işleme/izlenebilirlik bilgileri tutulur. Atlanan satırın ham metni kişisel veri içerebileceği için `atlanan_ogeler` varsayılan olarak konum + sınıf + neden kodu taşır; ham metin içeriğini eklemek için ayrı, açık kullanıcı tercihi gerekir.

### 21.4 Başlık ve sütun önizlemesi

Ayrıştırıcı, tam kayıt üretmeden kaynak birimlerinin başlık bilgisini döndürebilmelidir. CSV, XLSX/XLS, PDF ve ZIP için ortak tipli önizleme API'si sunulur. Her kaynak birimi için en az şunlar döner:

- kaynak birim türü ve adı (dosya, çalışma sayfası, PDF sayfası, arşiv üyesi);
- başlık satırı sırası; bulunamazsa `null`;
- başlık hücreleri;
- eşleşen profil alanları, belirsiz alanlar ve eşleşmeyen sütunlar.

Önizleme `maxUnits`, `maxRows` ve `maxColumns` ile sınırlandırılır ve kısaltıldığını `truncated` ile bildirir. Başlık bulunamazsa `HEADER_NOT_FOUND`, belirsizse `HEADER_AMBIGUOUS` uyarı kodu korunur. Önizleme kayıt muhasebesi, manifest veya dışa aktarma dosyası üretmez; kaynak veriyi değiştirmez ve hiçbir uzak servise göndermez.

# BÖLÜM F — NUMARA, ZAMAN, KOD SÖZLÜĞÜ VE KAYIT MANTIĞI

## 22. Telefon numarası normalizasyonu

- Ham değer dışa aktarılan kayıtta `taraflar.arayan_ham` / `taraflar.aranan_ham` alanlarında aynen korunur.
- Temizleme yalnız normalize kopya üzerinde yapılır.
- Ülke/bölge bağlamı kaynak metadata'sından, seçilmiş profilden veya kullanıcı tercihinden gelmelidir.
- Yalnız telefon numarasının görünümüne, dosya diline veya ön ekine bakarak ülke tahmin edilmez.
- `libphonenumber` ailesi gibi yerel çalışan bir kütüphane tercih edilebilir; kullanılan kütüphane ve metadata sürümü manifest'te belirtilmelidir.
- E.164 yalnız doğrulama başarılıysa üretilir; mümkün olma/uzunluk testi geçerlilik kanıtı değildir.
- E.164 uluslararası numara 15 rakamı aşamaz; `+` işareti biçimlendirme işaretidir.
- Kısa numara, servis kodu, dahili numara, maskeleme veya eksik hane normal telefon numarası yapılmaz.
- Türkiye için `+90`, ulusal anlamlı numara ve yerel `0` ayrımı sabit uzunluk kuralıyla değil kaynak profili ve numara planıyla yapılır.
- Tarihsel dökümlerde güncel numara metadata'sı olay tarihinde numaranın tahsisli/aktif olduğunu ispatlamaz.

### 22.1 Operatör bilgisi

- Numara ön eki yalnız numara planındaki tahsis aralığı hakkında bilgi sağlayabilir.
- Numara taşınabilirliği nedeniyle ön ekten güncel operatör çıkarılamaz.
- Temel kayıt şemasında `currentOperator` veya `operatorOfRecord` alanı bulunmaz.
- İleride resmi ve yetkili bir sorgu entegrasyonu eklenirse ayrı modül, ayrı izin, tarihli kaynak ve açık kullanıcı seçimi gerekir; temel parser varsayılanı olamaz.

## 23. Yön ve iletişim türü

- Kaynak kod sözlüğü birinci önceliktir.
- Sonra kurum/operatör profilinin sürümlü sözlüğü kullanılır.
- Sonra kurum tarafından onaylanmış yerel sözlük.
- Bunların hiçbiri yoksa `siniflandirma.kayit_turu: "bilinmiyor"` ve `siniflandirma.yon: "bilinmiyor"` olur.
- Kaynakta `MO`/`MT` görülmesi tek başına belirli tarafın abone hattı olduğunu kanıtlamaz.
- Gelen/giden eşlemesi kaynak dokümantasyonu veya profil ile doğrulanmalıdır.
- Yönlendirme, dolaşım, konferans veya sistem kayıtları arayan/aranan anlamını değiştirebilir; kod sözlüğü yoksa ham değer korunur.

## 24. Kod sözlüğü ve operatör profili

Her sözlük kaydı en az şunları taşımalıdır:

- `dictionaryId`
- `organizationId` veya kaynak etiketi
- `version`
- `validFrom` / `validTo` (varsa)
- `sourceReference`
- `rawCode`
- `communicationType`
- `direction`
- `description`

Her profil en az şunları tanımlar:

- profil kimliği ve SemVer sürümü;
- kaynak kurum/operatör etiketi (gerektiği kadar; marka iddiası değildir);
- geçerlilik tarih aralığı ve test edilen dosya biçimleri;
- kolon başlık eşlemeleri ve alternatif başlıklar;
- sayfa/çalışma sayfası düzeni;
- ülke/bölge bağlamı;
- tarih-saat formatı ve saat dilimi kaynağı;
- süre formatı ve birimi;
- kod sözlüğü;
- bildirilen kayıt sayısının hangi satır kümesini kapsadığı;
- profile ait altın test test örneği kimlikleri.

Profil değişikliği sürüm artışıyla yayımlanır. Daha önce üretilen manifest'ten kullanılan profil ve sözlük sürümleri bulunabilmelidir.

## 25. Tarih, saat ve saat dilimi

- Ham gösterim `zaman.baslangic_ham` alanında korunur.
- Tarih formatı kaynak başlığı, profil veya kullanıcı seçimiyle belirlenir.
- `03/04/2026` gibi belirsiz tarih otomatik yorumlanmaz.
- Saat dilimi kaynakta varsa önceliklidir; yoksa yalnız açık profil veya kullanıcı ayarı kullanılabilir.
- Türkiye yerel saat varsayılacaksa `Europe/Istanbul` profil/ayar olarak açıkça seçilmelidir; sadece Türkçe karakter veya +90 numarasıyla atanmaz.
- IANA timezone verisi kullanılır; sabit `+03:00` ile bütün geçmiş tarihlerin çözülebileceği varsayılmaz.
- Saat dilimi bilinmiyorsa `zaman.baslangic_utc=null`, `zaman.saat_dilimi=null`, `zaman.saat_dilimi_kaynagi="bilinmiyor"`.
- Profil varsayımı kullanıldıysa kaynak bilgisi ve `TIMEZONE_ASSUMED` uyarısı eklenir; kayıt
  `inceleme` durumuna ayrılır.
- Kullanıcı teyidi (`timezoneSource="user"`) varsayım sayılmaz: `TIMEZONE_USER_CONFIRMED` bilgi
  kodu eklenir ve kayıt `inceleme` durumuna alınmaz. Kaynakta saat dilimi olmadığı bilgisi kodda
  korunur; teyit gizlenmez.
- Sadece tarih veya yalnız saat varsa eksik parça üretilmez.
- Tarihler kaynak sırasına göre korunur; kronolojik değilse sıralama yapılmaz, istenirse `SOURCE_ORDER_NOT_CHRONOLOGICAL` uyarısı verilir.

## 26. Süre

- `sure.ham` kaynak metnidir.
- `sure.saniye` tam sayıdır.
- Açık `0`, `00:00`, `00:00:00` gibi sıfır değerleri `0` olur.
- Boş/eksik değer `null` olur.
- `MM:SS`, `HH:MM:SS` veya sayı biçimi profil tarafından tanımlanır.
- Belirsiz süre biçimi otomatik yorumlanmaz.
- Negatif, bozuk veya sınır dışı değer `null` + uyarı üretir.
- SMS/veri kaydı sırf türü nedeniyle sıfır süreye çevrilmez.

## 27. Tekrar, kayıt birleştirme ve satır muhasebesi

- Birebir aynı ham satırlar silinmez.
- Aynı dosyada tekrar eden kayıtlar işaretlenebilir; her örnek ayrı kayıt olarak korunur.
- Farklı dosyalar arasında tekrar temizliği yapılmaz.
- Benzer telefon/tarih/süreye göre kayıt birleştirilmez.
- PDF sayfa bölünmesi dışında kayıt birleştirme varsayılan olarak kapalıdır.
- PDF parça birleştirme yalnız tek ve çelişkisiz aday varsa yapılır; birleştirilen parçaların bütün kaynak konumları izlenebilir olmalıdır (`kaynak.parca_konumlari`).
- Birleştirilen parçanın devam satırı kaynak muhasebesinde `PAGE_BOUNDARY_MERGED` nedeniyle atlanan satır olarak sayılır; sessiz kayıp oluşmaz.
- Birleştirme için tek ve çelişkisiz aday yoksa kayıt birleştirilmez ve `PAGE_BOUNDARY_FRAGMENT` ile incelemeye alınır.

### 27.1 Tekrar/benzerlik taksonomisi

Aynı dosya içindeki kayıtlar için aşağıdaki kodlar üretilir. Her kod bir çifti (A/B) işaret eder;
kayıtlar silinmez. Kodlar `tekrar_grubu_id` ile gruplanır ve çiftin iki tarafı da aynı gruba girer.

| Kod                            | Anlam                                                             | Önem  | Engelleyici |
| ------------------------------ | ----------------------------------------------------------------- | ----- | ----------- |
| `DUPLICATE_ROW`                | Tür, yön, taraflar, zaman, süre ve veri miktarı birebir aynı      | bilgi | hayır       |
| `SAME_TIME_DIFFERENT_PARTY`    | Aynı zaman, tür ve yön; taraflardan biri farklı                   | bilgi | hayır       |
| `SAME_TIME_DIFFERENT_DURATION` | Aynı zaman, tür, yön ve taraflar; süre veya veri miktarı farklı   | uyarı | hayır       |
| `NEAR_DUPLICATE_ROW`           | Zaman toleransı (varsayılan 60 sn) içinde aynı taraf ve süre      | uyarı | hayır       |
| `RAPID_REPEAT`                 | Aynı taraflarla kısa aralıkla (varsayılan 60 sn) yineleme         | bilgi | hayır       |
| `OVERLAPPING_CALL`             | İki sesli aramanın süre aralıkları çakışıyor                      | bilgi | hayır       |
| `PAGE_BOUNDARY_FRAGMENT`       | Sayfa/çalışma sayfası sınırında bölünmüş, birleştirilemeyen parça | uyarı | evet        |

- Kodların hiçbiri kaydı silmez veya birleştirmez; yalnız işaretler.
- `PAGE_BOUNDARY_FRAGMENT` dışındaki kodlar kaydı `inceleme` durumuna taşımaz. Bu ayrım,
  akış tabanlı işlemede manifest sayımlarının kayıtlarla tutarlı kalmasını sağlar.
- Benzerlik çiftleri `complete` olayından önce `similarity` olayıyla bildirilir; her grupta
  eşleşen ve farklı alanlar ile zaman farkı yer alır.
- Farklı dosyalar ve farklı çalışma sayfaları arasında benzerlik karşılaştırması yapılmaz.

### 27.2 Dosya bazında profil

- Bir işte birden fazla dosya varsa her dosya kendi profiliyle işlenir (`ExamFile.profil_id`).
- Seçili profilin biçimini desteklemediği dosya tüm işi durdurmaz; yalnız o dosya işlenmez ve
  manifestte dosya düzeyinde hata olarak raporlanır.
- Arşiv (ZIP) içindeki üyeler biçim bazlı profil çözümüyle ayrı ayrı eşlenebilir. Aynı dosyada
  birden fazla profil kullanıldıysa manifest `profil_karmasik: true` ve `kullanilan_profiller`
  listesini taşır; her kaynak birimi kendi profil kimliğini yazar.
- Manifestler dosya bazında üretilip tek manifestte birleştirilir; kaynak dosya listesi tüm
  dosyaları içerir.

Her kaynak birimi (CSV dosyası, Excel sheet, PDF page, archive member) için şu sınıflar sayılır:

- `ham_satir_sayisi`
- `aday_satir_sayisi`
- `kabul_edilen_kayit_sayisi`
- `inceleme_gerektiren_kayit_sayisi`
- `baslik_satiri_sayisi`
- `altbilgi_ve_aciklama_satiri_sayisi`
- `bos_satir_sayisi`
- `atlanan_satir_sayisi`
- `reddedilen_aday_sayisi`

Eşitlikler:

```text
ham_satir_sayisi = aday_satir_sayisi + baslik_satiri_sayisi + altbilgi_ve_aciklama_satiri_sayisi + bos_satir_sayisi + atlanan_satir_sayisi
aday_satir_sayisi = kabul_edilen_kayit_sayisi + inceleme_gerektiren_kayit_sayisi + reddedilen_aday_sayisi
```

Her kaynak satırı bir kategoriye atanmalıdır. Açıklanamayan sessiz kayıp sayısı sıfır olmalıdır.

## 28. Dosya ve sayfa sayım mutabakatı

- Kaynakta bildirilen kayıt sayısı varsa ham değer korunur.
- Kaynak sayısının hangi kayıt tiplerini kapsadığı bilinmiyorsa kesin eşitlik iddiası yapılmaz.
- `kabul_edilen_kayit_sayisi + inceleme_gerektiren_kayit_sayisi` kaynak bildirimiyle karşılaştırılır; kapsam belirsizse `karsilastirilamiyor` olarak işaretlenir.
- Fark varsa `COUNT_MISMATCH` oluşur. Farkı gidermek için yapay kayıt eklenmez veya gerçek kayıt silinmez.
- PDF için sayfa tablosu zorunludur: sayfa numarası, sayfa sınıfı, ham satır sayısı, aday sayısı, kabul edilen kayıt, inceleme gerektiren kayıt, atlanan satır, OCR kullanımı ve ilk/son ayrıştırılan zaman.
- Ara sayfaların eşit sayıda kayıt içermesi yalnız aynı şablonlu belgede anomali sinyalidir; genel kural değildir.

---

# BÖLÜM G — GÜVENLİK, GİZLİLİK VE AÇIK KAYNAK

## 29. Yerel-öncelikli gizlilik taahhüdü

- Dosya byte'ları tarayıcı dışına gönderilmez.
- Parola hiçbir ağ isteğine, loga, analitik olaya, crash raporuna veya storage alanına konulmaz.
- Ham kayıtlar, telefon numaraları ve dosya hash'leri varsayılan analitik verisi değildir; telemetri kapalıdır.
- Üçüncü taraf analytics, reklam, heatmap, session replay veya remote error tracking ilk sürümde kullanılmaz.
- Uygulama runtime sırasında harici CDN'den JS/WASM/font indirmemelidir. Gerekli kaynaklar aynı origin paketlenir veya kullanıcı tarafından açıkça seçilen ön indirme adımından geçer.
- Network tabanlı dosya upload endpoint'i bulunmaz. CI'da bu varsayım test edilir.
- Çıktı dosyaları telefon numarası/iletişim verisi içerebilir; indirmeden önce yerel hassas veri uyarısı gösterilir.
- Hash bütünlük denetimidir; dosyanın kaynağını, değiştirilmediğini tarih boyunca veya hukuki geçerliliğini tek başına ispatlamaz.

## 30. Güvenlik kontrolleri

- İzin verilen dosya türleri allowlist ile sınırlanır.
- Uzantı, MIME ve dosya imzası birlikte kontrol edilir; hiçbiri tek başına yeterli sayılmaz.
- Arşiv yol kaçışı ve ZIP bombası riskleri kota/derinlik/sıkıştırma sınırıyla ele alınır.
- Parser'lar untrusted input işler; parse hatası uygulama çökmesine dönüşmemelidir.
- Makrolar, scriptler, harici bağlantılar ve gömülü programlar çalıştırılmaz.
- UI'da kaynaktan gelen metin HTML olarak render edilmez; text olarak escape edilir.
- CSV dışa aktarmada formula injection kontrolü vardır.
- Dosya adları sanitize edilir; çıktı dosyası adları kaynakta kontrolsüz path içermemelidir.
- Bağımlılıklar kilit dosyasıyla sabitlenir; güvenlik advisory taraması yapılır.
- GitHub Actions izinleri iş bazında en az yetkili seviyede tanımlanır.
- Üçüncü taraf GitHub Actions tam commit SHA ile sabitlenir veya GitHub'ın uygun workflow dependency lock mekanizması kullanılır.
- Secret'lar PR kaynak koduna, loga veya build artefact'ına yazılmaz.

## 31. Hassas dosya ve test verisi

- Gerçek operatör dökümleri herkese açık depository'ye, issue'lara, PR'lara, CI artefact'larına veya genel test sistemine konulamaz.
- Altın test örneği'lar sentetik veya geri döndürülemeyecek şekilde anonimleştirilmiş ve kullanım izni doğrulanmış örneklerden oluşur.
- Sentetik numara/tarih/kimlik örnekleri gerçek kişiye aitmiş gibi gösterilmez.
- Test dosyaları tümüyle kurgusal olmalıdır.
- Gerçek dosya ile manuel doğrulama gerekirse yalnız yetkili, erişimi kısıtlı yerel/kurumsal ortamda yapılır; dosya herkese açık depo dışındadır.

## 32. Açık kaynak lisansı

Önerilen tek repo ve tüm Tabulith paketleri için lisans: **Apache License 2.0**.

Gerekçe: SDK'nın başka projelerde kullanılabilmesi, değiştirilmesi ve dağıtılması açıkça mümkün olur; lisans patent hükümleri içerir. Lisans metni `LICENSE` dosyasında eksiksiz bulunmalıdır. Üçüncü taraf bağımlılıkların lisansları ayrıca kontrol edilir. Apache-2.0 kullanımı, başka bir markanın ticari markasını kullanma hakkı vermez.

Lisans değişikliği ajan tarafından tek başına yapılamaz; organizasyon sahibinin açık kararı gerekir.

---

# BÖLÜM H — VERSİYONLAMA, GITHUB, NPM VE CANLI YAYIN

## 33. Versiyonlama politikası

SemVer 2.0.0 uygulanır:

- `MAJOR`: Geriye uyumsuz dışa açık API veya kayıt şeması değişikliği.
- `MINOR`: Geriye uyumlu yeni özellik.
- `PATCH`: Geriye uyumlu hata/güvenlik düzeltmesi.
- Ön sürümler: `alpha`, `beta`, `rc` etiketleri.

Örnek: `1.2.3`, `1.3.0`, `2.0.0`, `1.3.0-beta.1`.

Paketler mümkün olduğunda bağımsız SemVer alır. Uyumlu paket kümeleri monorepo release aracıyla birlikte güncellenebilir. Yayımlanmış sürümün içeriği sonradan değiştirilmez; düzeltme yeni sürümle yapılır.

`schemaVersion`, `manifestVersion`, her npm package version ve web app version birbirinden ayrı kavramlardır. Birbirleriyle karıştırılmaz.

## 34. Git akışı

- `main`: canlı/kararlı kaynak dalı.
- `ozellik/<kisa-ad>` veya `duzeltme/<kisa-ad>`: geliştirme dalları.
- İsteğe bağlı `beta`: beta kanalına ayrılmış dal.
- `main` branch'ine doğrudan push yasaktır.
- Her geliştirme PR üzerinden birleştirilir.
- Force-push ve koruma kurallarının silinmesi yasaktır.
- PR başlığı ve commit mesajları anlaşılır, kısa ve tek amaçlı olmalıdır.
- Her PR ilgili issue/iş tanımını, testleri, değişen paketleri ve kullanıcı etkisini belirtmelidir.

## 35. Otomatik CI/CD

### 35.1 Pull Request CI

Her PR'da en az:

1. `pnpm install --frozen-lockfile`.
2. TypeScript typecheck.
3. Lint/format kontrolü.
4. Unit test.
5. Package sözleşme testi.
6. Parser altın test örneği test.
7. Production build.
8. PWA manifest/service worker kontrolü.
9. Dependency/security scan.
10. Paket sınırı ve forbidden import kontrolü.
11. Gizli veri/fixture kontrolü.
12. Gerekli browser E2E temel çalışma testileri.

Zorunlu kontrollerden biri başarısızsa PR birleştirilemez.

### 35.2 Pages deploy

- GitHub Pages statik çıktı sunar; backend, veritabanı veya server-side parser burada çalıştırılmaz.
- Pages kaynağı GitHub Actions olarak yapılandırılır.
- Deployment yalnız `main` üzerine kabul edilmiş ve tüm CI testleri geçmiş commit üzerinden yapılır.
- Vite `base` ayarı repo alt yolu (`/<repo>/`) dikkate alınarak build edilir.
- Router deep-link fallback ihtiyacı GitHub Pages'in statik davranışına göre çözülür; uygulama doğrudan sayfa URL'siyle açıldığında 404 üretmemelidir. Gerektiğinde HashRouter veya doğrulanmış SPA fallback yaklaşımı seçilir.
- Build artifact deploy edilir; Pages'e kaynak repo klasörü doğrudan kopyalanmaz.
- Deployment sonucu ve commit SHA görünür bir status olarak kaydedilir.

### 35.3 npm yayın

- Paket değişikliği `.changeset` kaydı gerektirir.
- CI paketlerin build, typecheck, test ve `npm pack` doğrulamasını yapar.
- Yalnız izin verilen kararlı sürüm etiketi / release koşulu sağlandığında npm yayını yapılır.
- Tercih edilen kimlik doğrulama npm Trusted Publishing / OIDC'dir; uzun ömürlü npm write token saklanmaz.
- OIDC için publish job'a gerekli `id-token: write` en dar kapsamda verilir; diğer job'lara verilmez.
- npm Trusted Publisher yapılandırması bir kez hesap sahibi tarafından yapılır; repository, workflow adı ve environment adı tam eşleşmelidir.
- Yayınlanan yayımlanan paketlerde provenance etkin tutulur.
- `publishConfig.access` public olmalıdır (paket public yayımlanacaksa).
- `repository.url`, gerçek GitHub deposuyla eşleşmelidir.
- npm CLI ve Node sürümleri npm Trusted Publishing'in güncel resmi gereksinimleriyle uyumlu tutulmalıdır.

### 35.4 Release artefact'ları

Her kararlı sürüm yayını:

- Git tag;
- GitHub Release;
- changelog/sürüm notları;
- PWA build sürüm etiketi;
- değişen npm paketlerinin versiyonları;
- SBOM veya dependency inventory;
- test özeti ve destek matrisi;
- geri alma (rollback) notu

içermelidir.

## 36. Beta ve stable kanalları

- `development`: ajan branch ve PR'larında.
- `beta`: açıkça beta olarak işaretlenmiş, test amaçlı dağıtım.
- `stable`: `main` ve SemVer kararlı sürüm etiketi.

Beta kodu kararlı sürüm kullanıcılarıya varsayılan olarak sunulmaz. Beta npm dist-tag'i `beta`; stable dist-tag'i `latest` olur.

Ana branch'e merge sonrası Pages otomatik deploy edilebilir. Ancak public kararlı sürüm yayını etiketi yalnız tüm required checks ve release policy sağlandığında oluşturulur. Her commit için kontrolsüz npm paketi yayımlanmaz.

## 37. Güncelleme ve geri alma

- PWA yeni build'i tespit eder, indirir ve cache'e alır.
- Devam eden iş varken otomatik refresh olmaz.
- Güvenli durum oluştuğunda yeni service worker etkinleşir.
- Eski cache, yeni uygulama başarıyla açılmadan silinmemelidir.
- Hatalı deploy'da önceki başarılı build tekrar yayınlanabilir olmalıdır.
- npm'de yayımlanan kötü sürüm silinmeye çalışılmaz; yeni patch veya uygun `deprecated` uyarısı ile düzeltilir.
- Schema breaking change varsa eski sürümler için migration/compatibility guide hazırlanır.

---

# BÖLÜM I — OTONOM LLM AJANI VE YETKİ MODELİ

## 38. Ajanın rolü

Ajan, Tabulith'in ana geliştiricisi ve bakım otomasyonudur. İşleri:

- kod tabanını incelemek;
- issue/bug raporunu anlamak;
- plan çıkarmak;
- ilgili pakete kod değişikliği yapmak;
- regresyon testi yazmak;
- dokümantasyonu güncellemek;
- changelog/changeset oluşturmak;
- branch ve PR oluşturmak;
- CI sonucunu izlemek;
- başarısız testi düzeltmek;
- onaylı kurallara uyuyorsa PR'ı otomatik birleştirmek;
- Pages ve npm yayın hatlarını tetiklemek;
- release notlarını ve bilinen sorunları güncellemek.

Ajan yalnızca kod yazan bir sohbet botu gibi değil, repo üzerinde görev tamamlayan bir yazılım ajanı gibi çalışmalıdır. Ancak her adım kayıt altına alınabilir olmalıdır.

## 39. Ajanın otonom yapabileceği işler

Aşağıdaki işler, mevcut politika ve CI kuralları dahilinde kullanıcıya tek tek soru sorulmadan yapılabilir:

- bug fix;
- küçük/orta özellik geliştirme;
- test ekleme ve test düzeltme;
- refactor (public contract değiştirmiyorsa);
- dokümantasyon ve çeviri güncelleme;
- bağımlılık patch/minor güncellemesi (test ve güvenlik kontrolü geçerse);
- issue oluşturma/güncelleme ve branch/PR hazırlama;
- changeset/changelog oluşturma;
- CI başarısızlığını inceleyip düzeltme;
- gerekli kontrolleri geçen değişikliği otomatik birleştirme (repo policy izin veriyorsa).

## 40. Ajanın tek başına yapamayacağı işler

Ajan aşağıdakileri yapamaz; kullanıcı veya repo sahibi kararı/işlemi gerekir:

- GitHub organizasyon sahipliğini devralmak veya organizasyon genelinde admin yetkisi istemek;
- organizasyon/repo koruma kurallarını kaldırmak veya zayıflatmak;
- secret, private signing key, npm owner credential veya kişisel access token görüntülemek;
- geniş kapsamlı PAT/owner token oluşturmak veya saklamak;
- yeni dış collaborator eklemek, erişim seviyelerini değiştirmek;
- lisansı değiştirmek veya telif/marka sahipliği iddiası oluşturmak;
- geri döndürülemez veri silme, repo silme veya history rewrite;
- kullanıcı verisini üçüncü tarafa aktarmak;
- telemetry/analytics eklemek;
- kimlik/konum/iletişim analizi gibi kapsam dışı özellik eklemek;
- güvenlik testlerini atlatmak veya başarısız CI'ı yeşil göstermek.

Ajan günlük geliştirme için gereksiz yere kullanıcıdan onay istememelidir. Ancak yukarıdaki işlemler veya güvenli varsayılanı bulunmayan kararlar için durmalı, kısa bir karar talebi oluşturmalıdır.

## 41. Yetki ve token modeli

- Ajan yalnız `tabulith` reposuna sınırlı erişim almalıdır.
- Organizasyon owner/admin yetkisi verilmez.
- Ajanın PR oluşturma ve branch push yetkisi olabilir; `main` korumasını aşamaz.
- GitHub Actions `GITHUB_TOKEN` izinleri her job için en az yetkili şekilde tanımlanır.
- PR test job'ı ile deploy/publish job'ı ayrılır.
- Fork veya güvenilmeyen PR üzerinde secret içeren job çalıştırılmaz.
- npm Trusted Publishing kullanılır; write token yedek olarak bile gereksiz yere saklanmaz.
- PWA signing/private key ilk sürümde yoktur; ileride gerekirse ajan erişimi dışında tutulur.

## 42. Ajanın değişiklik prosedürü

Her görevde ajan:

1. `AGENTS.md` ve ana şartnameyi okur.
2. İlgili görev/hata bildirimini ve paket sınırlarını inceler.
3. Değişikliğin dışa açık API, veri şeması, güvenlik, gizlilik veya yayın hattına etkisini sınıflandırır.
4. Uygun geliştirme dalını oluşturur.
5. En küçük güvenli değişikliği yapar.
6. Değişikliğe karşılık gelen testleri ekler.
7. Tüm zorunlu otomatik bütünleştirme kontrollerini çalıştırır.
8. Belgeleri, değişiklik kaydını ve sürüm notlarını günceller.
9. Türkçe açıklamalı Pull Request açar ve kullanıcı etkisini açıklar.
10. Yalnızca zorunlu kontroller başarılıysa ve risk sınıfı otomatik birleştirmeye uygunsa birleştirir.
11. Dağıtım ve sürüm yayını sonucunu doğrular.
12. Başarısızlık varsa önceki sürüme geri dönüş yolunu uygular veya yayını durdurur.

## 43. Değişiklik risk sınıfları

| Risk   | Örnek                                                                           | Kural                                                                         |
| ------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Düşük  | Arayüz metni, yazım düzeltmesi, belge                                           | Otomatik kontroller ve birleştirme mümkün                                     |
| Orta   | Yeni ayrıştırma kuralı, adaptör hata düzeltmesi                                 | Altın test örneği + sözleşme testi + otomatik kontroller zorunlu              |
| Yüksek | `record-schema`, numara/tarih anlamı, şifre çözme, güvenlik, worker protocol    | Otomatik kontroller yanında CODEOWNERS/sorumlu geliştirici incelemesi gerekir |
| Kritik | Lisans, gizli anahtar, depo politikası, veri gönderimi, geri döndürülemez işlem | Ajan yapamaz; depo sahibi karar verir                                         |

Ajan risk sınıfını düşürmek için değişikliği küçük PR'lara bölebilir; ancak bu, gerekli incelemeyi atlama yolu olarak kullanılamaz.

## 44. Ajanın kullanıcıya Türkçe raporlama biçimi

Her tamamlanan görev, Pull Request veya sürüm açıklaması Türkçe hazırlanır ve şu başlıkları içerir:

- **Özet:** Ne değişti ve neden yapıldı?
- **Etkilenen bileşenler:** Hangi paketler, ekranlar veya iş akışları etkilendi?
- **Test sonuçları:** Hangi testler çalıştı ve sonucu ne oldu?
- **Çalıştırılamayan testler:** Hangileri çalışmadı ve neden?
- **Veri/API etkisi:** Veri şeması veya başka projelerin entegrasyonu etkilendi mi?
- **Güvenlik ve gizlilik:** Dosya işleme, yerel depolama veya ağ davranışı değişti mi?
- **Sürüm/yayın durumu:** Yalnızca doğrulanmış yayın durumu yazılır.
- **Bilinen sınırlamalar:** Kullanıcının bilmesi gereken eksikler nelerdir?

Başarısız test, doğrulanmamış özellik veya bilinen sınırlama saklanamaz. Ajan “yayınlandı”, “güncellendi” veya “başarıyla dağıtıldı” ifadesini yalnız platform başarıyı doğruladığında kullanabilir.

# BÖLÜM J — TEST, KALİTE VE KABUL KRİTERLERİ

## 45. Test veri ilkeleri

- Sentetik veri ilk tercihtir.
- Sentetik testin geçmesi gerçek operatör dosyalarının doğru okunacağını tek başına kanıtlamaz.
- Gerçek döküm yalnız yetkili ve korumalı ortamda manuel doğrulamada kullanılabilir; herkese açık test örneği olamaz.
- Altın test örneği her biri için beklenen kayıt, alan değeri, kaynak konumu, uyarı ve sayım bilgisi içerir.
- Tüm örnek numaralar ve tarihler kurgusaldır.

## 46. Zorunlu test senaryoları

### CSV

- UTF-8 BOM, UTF-8, izin verilen Windows-1254 örnekleri;
- comma, semicolon, tab, pipe;
- quote içindeki delimiter ve satır sonu;
- belirsiz delimiter;
- boş alan, baştaki sıfır, bozuk quote;
- başlık bloğu ve bitiş açıklaması.

### XLSX/XLS

- birden çok sayfa, gizli sayfa;
- birleştirilmiş hücre;
- formula + cached value ve cached value yok;
- sayı formatında baştaki sıfır;
- boş satır/sütun ve lejant;
- bozuk dosya;
- desteklenen ve desteklenmeyen BIFF;
- yanlış parola ve desteklenmeyen encryption.

### PDF

- başlık yalnız ilk sayfada;
- başlıksız devam sayfası;
- tekrar eden başlık;
- boş yönlendirme hücresi;
- sağa yaslı, farklı uzunlukta süre;
- sayfa sonunda bölünmüş kayıt;
- aynı yatay hizada iki kayıt;
- tarih/saat ayrı hücre ve aynı hücre;
- footer, page number, lejant;
- döndürülmüş/kırpılmış sayfa;
- text, scan ve mixed page;
- OCR karakter karışıklığı ve düşük güven.

### ZIP/şifreleme

- doğru/yanlış parola;
- desteklenen/desteklenmiyor algorithm;
- ZipCrypto ve AES;
- path traversal;
- aşırı üye, aşırı boyut, compression ratio;
- nested archive;
- bozuk veya kesilmiş dosya.

### Veri anlamı

- `0` süre ile `null` süre;
- bilinmeyen kod/yön;
- farklı ülke numarası, Türkiye numarası, short code;
- ülke bağlamı yok;
- timezone bilinen/bilinmeyen ve tarihsel geçişler;
- aynı satır tekrarı;
- tarihlerin kaynak sırasında artmaması.

### PWA ve tarayıcı

- ilk online açılış;
- offline ready sonrası internet kapalı açılış;
- offline iken dosya seçme ve parse;
- eksik OCR modeli;
- cache quota/eviction hatası;
- update available sırasında aktif iş;
- güncelleme sonrası eski cache temizliği;
- iOS/Android/desktop temel çalışma testi;
- file input fallback ve gelişmiş File System API yokluğu.

### Güvenlik ve gizlilik

- network loglarında dosya/telefon/parola gönderimi olmaması;
- parola hiçbir log/manifest/storage içinde olmaması;
- CSV formula injection;
- HTML/script metni render edilmemesi;
- ZIP path traversal;
- resource limits;
- untrusted file ile UI/worker crash yönetimi;
- herkese açık depo/CI içinde gerçek PII bulunmaması.

## 47. Otomatik kalite eşikleri

- Core/schema/validation için line coverage hedefi en az %90; her kritik kural için branch/edge testleri gerekir.
- Diğer paketler için başlangıç hedefi en az %80; yeni dışa açık API testsiz yayımlanamaz.
- Coverage sayısı doğruluğun yerine geçmez.
- Altın test örneği sonuçları beklenen değerlerle birebir eşleşmelidir.
- Kaynak birimleri için açıklanamayan kayıp satır sayısı `0` olmalıdır.
- Yanlış kesinleştirilen belirsiz numara/tarih/yön/tip sayısı `0` olmalıdır.
- Ham ve normalize değerler birbirini ezmemelidir.
- Hash işlem öncesi/sonrası aynı olmalıdır.
- Tüm başarısızlıklar açık hata/uyarı ve manifest statüsüyle görünmelidir.
- PWA çevrimdışı uçtan uca testleri release kapısında geçmelidir.

## 48. Yayın öncesi kabul kapısı

Bir release ancak aşağıdakilerin hepsi sağlanırsa yayımlanabilir:

1. Build başarılı.
2. Typecheck ve lint başarılı.
3. Zorunlu unit/contract/golden/e2e testleri başarılı.
4. Güvenlik taramasında çözülmemiş critical/high bulgu yok veya resmi risk kabulü mevcut.
5. Destek matrisi güncel.
6. README, kullanıcı kılavuzu, privacy ve changelog güncel.
7. Yayımlanan paketlerin lisans/metadata/export bilgileri doğru.
8. `npm pack` içerik kontrolü başarılı.
9. Service worker ve offline testleri başarılı.
10. Release geri alma yöntemi doğrulanmış.
11. Özellik yalnız test edilmiş kapsamıyla duyurulmuş.

---

# BÖLÜM K — AŞAMALI GELİŞTİRME PLANI

## 49. Uygulama aşamaları

### Faz 0 — Repo ve geliştirme altyapısı

- `tabulith` repo iskeleti;
- `AGENTS.md`, README, LICENSE, SECURITY, CONTRIBUTING;
- pnpm workspace;
- TypeScript strict config;
- CI workflow;
- branch protection/CODEOWNERS önerileri;
- temel React/Vite PWA kabuğu;
- GitHub Pages staging yayın testi.

**Çıkış koşulu:** Temiz checkout'tan install, typecheck, test, build ve Pages deploy tekrarlanabilir.

### Faz 1 — Şema ve core

- `@tabulith/record-schema`;
- `@tabulith/parser-core`;
- worker protocol;
- deterministic record ID;
- warning/error catalog;
- manifest ve row accounting.

**Çıkış koşulu:** Sahte input fixture ile kayıt ve manifest sözleşme testleri geçer.

### Faz 2 — CSV ve XLSX

- CSV adapter;
- XLSX adapter;
- başlık, sütun, ham hücre ve formula/cache davranışı;
- JSONL/CSV export.

**Çıkış koşulu:** Altın test örneği testleri ve browser worker performans testi geçer.

### Faz 3 — PDF metin

- PDF.js adaptörü;
- koordinatlı kelime/blok çıkarımı;
- sayfa bazlı düzen ve satır gruplama;
- PDF sayfa muhasebesi.

**Çıkış koşulu:** Her PDF altın test örneği'da kaynak satır muhasebesi sağlanır; belirsiz kayıtlar inceleme durumuna alınır.

### Faz 4 — PWA offline ve kullanıcı deneyimi

- manifest;
- service worker precache;
- offline shell;
- güvenli update akışı;
- local file handling;
- işlem iptali ve progress;
- tarayıcı/cihaz temel çalışma testileri.

**Çıkış koşulu:** İlk online kurulum sonrası test edilmiş browser'larda uçtan uca offline parse yapılır.

### Faz 5 — XLS, şifreleme ve ZIP

- BIFF adapter;
- OOXML encryption desteği (yalnız kanıtlanmış kombinasyonlar);
- PDF encryption;
- ZIP adapter ve kota/güvenlik testleri.

**Çıkış koşulu:** Her şifreleme/format eşleşmesi ayrı test edilip destek matrisi yazılır. Test edilmemiş yöntem UI'da desteklenmiyor olur.

### Faz 6 — OCR ve Türkçe telekom profili

- OCR browser worker;
- `tur`/`eng` offline model indirme;
- `telecom-tr-generic` profil;
- tip/yön sözlüğü ve numara/time normalization.

**Çıkış koşulu:** OCR kayıtları inceleme durumunda olur; telefon/time/direction alanları yalnız profille kesinleşir.

### Faz 7 — Public SDK ve stable yayın

- npm paket metadata'sı;
- Trusted Publishing;
- API docs ve örnek uygulama;
- changelog, release notes, SBOM;
- lisans/marka son kontrol;
- kararlı PWA Pages ve npm release.

**Çıkış koşulu:** Yeni proje yalnız npm paketleriyle örnek entegrasyonu tamamlayıp çalıştırabilir.

## 50. Öncelik sırası

Ajan bütün formatları aynı anda geliştirmeye çalışmamalıdır. Doğruluk ve test önce gelir. Öncelik:

1. Şema/core/CSV;
2. XLSX;
3. PDF metin;
4. PWA offline;
5. ZIP/şifreli kombinasyonlar;
6. OCR;
7. Genişletilmiş profiller ve ek export formatları.

Web arayüzü erken aşamada temel kullanım sağlayabilir; ancak UI'da henüz tamamlanmamış özellikler `planlandi`, `deneysel` veya `desteklenmiyor` olarak işaretlenmelidir.

---

# BÖLÜM L — DOKÜMANTASYON VE DIŞ ENTEGRASYON

## 51. Zorunlu dokümanlar

- `README.md`: ürün tanımı, demo bağlantısı, gizlilik özeti ve hızlı başlangıç; içeriği Türkçe.
- `AGENTS.md`: ajanın çalışma kuralları ve şartnameye uyum.
- `docs/architecture.md`: katmanlar, paket bağımlılıkları ve veri akışı; belgenin içeriği Türkçe.
- `docs/data-schema.md`: Türkçe dışa aktarma şeması, SDK iç modeli, örnekler ve sürümleme; belgenin içeriği Türkçe.
- `docs/supported-formats.md`: dosya biçimi, şifreleme ve tarayıcı destek matrisi; belgenin içeriği Türkçe.
- `docs/offline-and-pwa.md`: çevrimdışı koşullar, önbellek ve güncelleme; belgenin içeriği Türkçe.
- `docs/operator-profiles.md`: profil biçimi ve sözlük kuralları; belgenin içeriği Türkçe.
- `docs/privacy.md`: yerel işleme, depolama ve ağ davranışı; belgenin içeriği Türkçe.
- `docs/development.md`: kurulum, test ve derleme; belgenin içeriği Türkçe.
- `docs/release-process.md`: etiket, değişiklik kaydı, npm ve Pages; belgenin içeriği Türkçe.
- Her yayımlanan pakette kullanım örneği ve API referansı.

## 52. Başka projelerde kullanım

Yayımlanan paketler başka projelerden bağımsız kullanılabilmelidir. Örnek:

```bash
pnpm add @tabulith/record-schema @tabulith/parser-core @tabulith/adapter-csv
```

Örnek API:

```ts
import { createParser } from "@tabulith/parser-core";
import { csvAdapter } from "@tabulith/adapter-csv";
import { recordSchema } from "@tabulith/record-schema";

const parser = createParser({ adapters: [csvAdapter] });

// InputSource, profile, limits ve signal uygulama tarafından sağlanır.
// Ayrıştırma AsyncIterable event/record akışıyla yürütülür.
```

Bu örnek dışa açık API'nin son imzası değildir; isimlendirme ve kullanım yönünü gösterir. Ajan gerçek API'yi oluşturduğunda bu örneği gerçek compile-time test ile doğrulamalıdır.

### 52.1 Paket kalite koşulları

Her npm paketi:

- doğru `name`, `version`, `description`, `license`, `repository`, `homepage` metadata'sı;
- ESM giriş noktası;
- TypeScript `.d.ts` dosyaları;
- kontrollü `exports` map;
- `files` allowlist;
- doğru `sideEffects` işareti;
- dışa açık API testleri;
- README ve sürüm notu;
- doğrudan bağımlılık/lisans listesi

içermelidir.

Core paketlerine UI/framework bağımlılığı eklenmez. Browser adapter'ları Node-only API'lere bağımlı olamaz. Node adaptörü gerekiyorsa ayrı paket açılır.

## 53. Paket isim kataloğu

Başlangıç için önerilen paketler:

| Paket                          | Görev                                          | Öncelik |
| ------------------------------ | ---------------------------------------------- | ------- |
| `@tabulith/record-schema`      | Kayıt/manifest tipleri ve doğrulama şeması     | P0      |
| `@tabulith/parser-core`        | Adapter registry, orchestration, event stream  | P0      |
| `@tabulith/worker-protocol`    | UI ↔ worker mesaj sözleşmesi                   | P0      |
| `@tabulith/adapter-csv`        | CSV parsing                                    | P0      |
| `@tabulith/adapter-xlsx`       | XLSX parsing                                   | P1      |
| `@tabulith/adapter-pdf`        | PDF text and geometry                          | P1      |
| `@tabulith/validation`         | Kayıt ve sayım doğrulama                       | P0      |
| `@tabulith/export-jsonl`       | JSONL export                                   | P0      |
| `@tabulith/export-csv`         | CSV export                                     | P1      |
| `@tabulith/adapter-xls`        | Legacy BIFF                                    | P2      |
| `@tabulith/adapter-zip`        | ZIP container                                  | P2      |
| `@tabulith/adapter-ocr`        | OCR / WASM / language pack                     | P2      |
| `@tabulith/profile-telecom-tr` | Türkçe telekom genel profili ve sürümlü sözlük | P2      |
| `@tabulith/react-components`   | Tekrar kullanılabilir UI bileşenleri           | P3      |

`P0` önce, `P1` sonraki, `P2` gelişmiş, `P3` ihtiyaç olduğunda. İlk commit'te tüm paketleri yayımlamak zorunlu değildir.

---

# BÖLÜM M — V2.0'DAN YENİ ŞEMAYA GEÇİŞ

## 54. Önceki v2.0 alanlarının yeni Türkçe dışa aktarma alanlarına karşılıkları

Önceki operatör dökümü okuyucu taslağındaki alanlar, yeni dışa aktarma şemasında aşağıdaki Türkçe adlarla temsil edilir. Kod içindeki SDK alanları İngilizce kalabilir; bu tablo dosyaya verilecek JSONL/CSV alanlarını gösterir.

| Eski v2.0 alanı    | Yeni Türkçe dışa aktarma alanı                      | Not                                              |
| ------------------ | --------------------------------------------------- | ------------------------------------------------ |
| `schema_version`   | `sema_surumu`                                       | Şema sürümü                                      |
| `kayit_id`         | `kayit_id`                                          | Kaynak konumundan kararlı üretilir               |
| `kaynak_dosya`     | `kaynak.dosya_adi`                                  | Görünen dosya adı                                |
| `kaynak_sha256`    | `kaynak.dosya_sha256`                               | Bütünlük özeti                                   |
| `kaynak_bicim`     | `kaynak.dosya_bicimi`                               | Gerçek dosya biçimi                              |
| `sayfa_no`         | `kaynak.sayfa_no`                                   | PDF sayfa numarası                               |
| `sayfa_adi`        | `kaynak.sayfa_adi`                                  | Excel sayfa adı                                  |
| `satir_no`         | `kaynak.satir_no` veya `kaynak.sayfa_satir_no`      | Biçime göre ayrılır                              |
| `kaynak_bolge_pt`  | `kaynak.sinir_kutusu_pt`                            | PDF koordinat kutusu                             |
| `tip_kodu_raw`     | `siniflandirma.ham_tip_kodu`                        | Ham kod                                          |
| `tur`              | `siniflandirma.kayit_turu`                          | Türkçe enum: sesli/sms/mms/veri/diger/bilinmiyor |
| `yon`              | `siniflandirma.yon` ve `siniflandirma.ham_yon_kodu` | Ham kod ayrıca korunur                           |
| `arayan_raw`       | `taraflar.arayan_ham`                               | Ham değer                                        |
| `aranan_raw`       | `taraflar.aranan_ham`                               | Ham değer                                        |
| `arayan`           | `taraflar.arayan_e164`                              | Yalnız doğrulanmışsa                             |
| `aranan`           | `taraflar.aranan_e164`                              | Yalnız doğrulanmışsa                             |
| `baslangic_raw`    | `zaman.baslangic_ham`                               | Ham tarih/saat                                   |
| `baslangic_local`  | `zaman.baslangic_yerel`                             | ISO yerel tarih-saat gösterimi                   |
| `baslangic_utc`    | `zaman.baslangic_utc`                               | Saat dilimi kesin değilse null                   |
| `timezone`         | `zaman.saat_dilimi`                                 | IANA adı                                         |
| `timezone_kaynagi` | `zaman.saat_dilimi_kaynagi`                         | kaynak/profil/kullanici/bilinmiyor               |
| `sure_raw`         | `sure.ham`                                          | Ham süre                                         |
| `sure_sn`          | `sure.saniye`                                       | null ile 0 ayrılır                               |
| `ham_satir`        | `ham_veri.cikarilan_satir`                          | Excel için ham hücreler daha doğru olabilir      |
| `ham_hucreler`     | `ham_veri.hucreler`                                 | Yapısal hücre listesi                            |
| `kayit_durumu`     | `kalite.durum`                                      | kabul/inceleme                                   |
| `uyari`            | `kalite.uyari_kodlari`                              | Makine kodları sabit, açıklamalar Türkçe         |

SDK içindeki İngilizce modelden Türkçe JSON/CSV dışa aktarmasına dönüşüm tek bir paket içinde uygulanır. Başka paketler veya uygulamalar alan adlarını kendi başına çeviremez. Şema sürümü değişmeden mevcut Türkçe alan adlarının anlamı değiştirilemez.

# BÖLÜM N — TAMAMLANMA TANIMI VE SON KURALLAR

## 55. İlk genel beta için minimum kabul

İlk genel beta aşağıdakilerin tümünü sağlamalıdır:

- PWA HTTPS üzerinden açılır ve desteklenen tarayıcıda kurulabilirlik koşullarını karşılar.
- Uygulama ilk online kullanım sonrasında çevrimdışı uygulama kabuğuyla açılır.
- Dosyalar tarayıcı dışına gönderilmez.
- CSV ve XLSX en az bir gerçekçi sentetik altın test örneği setini eksiksiz işler.
- JSONL ve manifest doğru üretilir.
- Kaynak satırlarının tümü sınıflandırılır; açıklanamayan kayıp sıfırdır.
- Hatalı/ belirsiz veri `inceleme` veya açık hata olur.
- Aktif iş esnasında PWA update reload gerçekleşmez.
- UI gerçek destek matrisini gösterir; deneysel özellikleri tam destek diye sunmaz.
- `AGENTS.md`, README, privacy, format support ve development guide günceldir.
- CI ve Pages deploy otomatik çalışır.

PDF, XLS, encryption ve OCR modülleri beta için hazır değilse UI'da `planlandi` veya `deneysel` olarak gösterilebilir; uygulamanın geri kalanını bloke etmez. Ancak destekleniyor gibi gösterilmesi yasaktır.

## 56. Kararlı v1.0.0 için minimum kabul

- CSV, XLSX ve metin tabanlı PDF adaptörleri altın testleri geçer.
- Her desteklenen tarayıcıda işlem akışı ve offline temel çalışma testii geçer.
- OCR, şifreli dosyalar ve XLS yalnız doğrulanmış kombinasyonlarda destek olarak listelenir.
- Destek matrisinin her satırı test örneği ve sonuçla desteklenir.
- Kayıt şeması, manifest ve SDK dışa açık API belgelenir.
- En az bir örnek harici proje yalnız npm paketlerini kullanarak parser entegrasyonu yapabilir.
- npm Trusted Publishing, provenance ve SemVer release süreci çalışır.
- Güvenlik/privacy testleri geçer.
- Önceki stable sürüme rollback tatbikatı yapılmıştır.
- Bilinen sınırlamalar açıkça yayınlanmıştır.

## 57. Ajan için kesin son talimatlar

0. Kullanıcıyla ve proje ekibiyle yürütülen bütün açıklama, görev takibi, Issue, Pull Request, dokümantasyon, sürüm notu ve raporlamayı Türkçe yap. Kod tanımlayıcıları ve teknik paket adları İngilizce kalabilir. JSONL/CSV/manifest dışa aktarma alanları varsayılan olarak Türkçe ASCII alan adları kullanır.
1. Bu şartnameyi ana kaynak kabul et; kendi kendine kapsam genişletme.
2. Önce monorepo, şema, core ve CI iskeletini kur; her şeyi tek devasa commit'te yazma.
3. Yayımlanan paketleri UI'dan bağımsız tasarla.
4. Kod alan adlarını ve JSON şemasını bu belgede tanımlanan adlandırma standardına göre uygula.
5. Ham veri ile normalize veriyi asla birbirinin üzerine yazma.
6. Belirsiz değeri tahmin etme.
7. Kaynak satırlarını sessizce atlama veya tekrarları silme.
8. Dosyaları, parolaları, telefon numaralarını veya hash'leri harici servise gönderme.
9. Test edilmemiş format/şifreleme/browser kombinasyonunu destekleniyor diye işaretleme.
10. Her özellik için test, dokümantasyon ve release etkisini birlikte ele al.
11. CI başarısızsa deploy/publish yapma.
12. `main` ve release korumalarını kaldırma.
13. Gizli anahtarları veya owner yetkisini isteme/kullanma.
14. Rutin, geri alınabilir geliştirme kararlarını kendin ver; kritik ve geri döndürülemez kararlarda dur.
15. Kullanıcıya her tamamlanan işte ne değiştiğini, testleri ve kalan sınırları bildir.

---

# EK A — Teknik referanslar

Bu bağlantılar resmi/kurumsal dokümantasyon veya projenin kendi dokümantasyonudur. Kullanılan sürümler ve davranışlar geliştirme tarihinde yeniden kontrol edilmelidir.

## PWA, offline ve browser storage

1. MDN — Progressive Web Apps: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps
2. MDN — Making PWAs installable: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
3. MDN — Offline and background operation: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation
4. MDN — Service Worker API: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
5. Workbox — Precaching: https://developer.chrome.com/docs/workbox/modules/workbox-precaching
6. Vite PWA — Automatic updates: https://vite-pwa-org.netlify.app/guide/auto-update
7. MDN — Storage quotas and eviction: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
8. MDN — Origin Private File System: https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system
9. MDN — File System Access API: https://developer.mozilla.org/en-US/docs/Web/API/File_System_API
10. MDN — Web Workers: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API

## Monorepo, paket ve sürüm

11. pnpm — Workspaces: https://pnpm.io/workspaces
12. npm — Trusted Publishing: https://docs.npmjs.com/trusted-publishers/
13. Semantic Versioning 2.0.0: https://semver.org/spec/v2.0.0.html
14. Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0.html

## GitHub yayın ve güvenlik

15. GitHub Docs — Configuring a publishing source for GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
16. GitHub Docs — Deploying with GitHub Actions: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
17. GitHub Docs — Secure use reference: https://docs.github.com/en/actions/reference/security/secure-use
18. OWASP — File Upload Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html

## Dosya okuma ve OCR

19. Mozilla PDF.js: https://github.com/mozilla/pdf.js
20. PDF.js website setup: https://github.com/mozilla/pdf.js/wiki/Setup-pdf.js-in-a-website
21. SheetJS Community Edition docs — Reading files: https://docs.sheetjs.com/docs/api/parse-options/
22. Tesseract.js: https://github.com/naptha/tesseract.js
23. Tesseract.js — Local installation: https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md

## Telefon ve zaman verisi

24. Google libphonenumber: https://github.com/google/libphonenumber
25. ITU-T E.164: https://www.itu.int/rec/T-REC-E.164
26. IANA Time Zone Database: https://www.iana.org/time-zones
27. BTK — Genel Numaralandırma Planı: https://www.btk.gov.tr/genel-numaralandirma-plani
28. BTK — Taşınmış Numara Sorgulama: https://www.btk.gov.tr/tasinmis-numara-sorgulama

---

**Belge sonu — Tabulith Türkçe Ana Şartnamesi 1.1.0**
