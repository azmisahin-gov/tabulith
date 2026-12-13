# Tabulith — Ajan Çalışma Talimatları

Bu depo Tabulith monoreposudur. Ürün ve mühendislik gerekliliklerinin tek ana kaynağı `SPEC.md` (Tabulith Ana Şartnamesi 1.1.0) dosyasıdır. Mimariyi, dışa açık API'leri, veri şemasını, güvenliği, PWA davranışını, yayın akışını veya paket sınırlarını değiştirmeden önce bu belgeyi oku.

## 1. Görev ve ürün hedefi

Tabulith'i şu üç parçadan oluşan bir ürün olarak geliştir ve sürdür:

1. Desteklenen tarayıcılarda çalışan, gerekli dosyaları önbelleğe alındıktan sonra çevrimdışı kullanılabilen yerel-öncelikli PWA.
2. Başka projelere eklenebilen, birbirinden bağımsız TypeScript SDK paketleri.
3. Geliştirme, test, paketleme, sürümleme ve yayın süreçlerini otomatikleştiren; ancak güvenlik sınırları bulunan yazılım geliştirme ajanı ve CI/CD düzeni.

İlk uygulama **Tabulith Kayıtlar**'dır. Operatör dökümü dosyalarını cihazda ayrıştırır ve Türkçe alan adlarıyla standart kayıt dosyaları üretir.

## 2. Dil politikası — pazarlık konusu değildir

İnsanlarla yürütülen bütün süreçler Türkçe olacaktır.

**Türkçe yazılması zorunlu olanlar:**

- Kullanıcıya verilen tüm yanıtlar, ilerleme bildirimleri ve tamamlanma raporları.
- GitHub Issue, Pull Request, hata bildirimi, özellik talebi ve inceleme açıklamaları.
- README, kullanım kılavuzu, mimari belge, kurulum ve geliştirme rehberleri.
- Sürüm notları, değişiklik günlüğü, bilinen sorunlar ve destek matrisi.
- Kullanıcı arayüzü, hata/uyarı mesajları ve yardım metinleri.
- CI işlerinin görünen adları, özel betiklerin durum mesajları ve yayın raporları.
- İş kurallarını açıklayan kod yorumları ve test senaryosu açıklamaları.
- JSONL/CSV/manifest dosyalarının varsayılan alan adları ve alan açıklamaları.

**İngilizce kalabilecekler:** kod içi değişken/fonksiyon/sınıf/tip adları, npm paket adları, dosya/dizin ve depo kimlikleri, standart komutlar, protokol/format/kütüphane adları ve sabit makine hata kodları.

İngilizce teknik terim ilk geçtiğinde Türkçe olarak açıkla. Ajan kullanıcıya İngilizce rapor veremez; kullanıcı açıkça başka dil istemedikçe Türkçe devam et.

## 3. Değişmez ürün ilkeleri

- Kaynak veriyi koru. Ham değerleri hiçbir zaman normalize edilmiş değerle ezme.
- Eksik veya belirsiz veriyi tahmin etme. `null`, bilinmiyor, inceleme veya açık hata kullan.
- Kaynak satırını sessizce atlama. Her kaynak birimi manifest içinde muhasebeleştirilmelidir.
- Tekrarlanan kayıtları silme. Koru ve gerekiyorsa işaretle.
- Kullanıcı dosyalarını, telefon numaralarını, parolaları, dosya özetlerini, çıkarılmış kayıtları veya OCR içeriğini hiçbir uzak servise gönderme.
- Parolaları veya ham kişisel/iletişim verilerini günlüklere yazma.
- Belirli dosya, şifreleme, OCR ve tarayıcı birleşimi testlerden geçmeden desteklendiğini iddia etme.
- Makro, betik, PDF JavaScript'i, gömülü uygulama veya harici çalışma kitabı bağlantısı çalıştırma.
- Analitik, telemetri, reklam izleme, oturum kaydı, bulut OCR veya bulut depolama ekleme.
- Ayrıştırıcı/şema/dışa aktarma paketlerini React, DOM ve PWA kabuğundan bağımsız tut.
- SDK içindeki kod tanımlayıcıları İngilizce olabilir; kullanıcıya sunulan JSONL, CSV ve manifest alanları varsayılan olarak Türkçe ASCII `snake_case` olmalıdır.
- npm paket adlarının küçük harfli `kebab-case` biçimini ve tanımlanmış kapsamı kullan. `@tabulith` kapsamının kullanılabilir olduğunu doğrulamadan varsayma.

## 4. Adlandırma standardı

- Marka: `Tabulith`
- İlk uygulama: `Tabulith Kayıtlar`
- Depo: `tabulith`
- Önerilen npm paketi: `@tabulith/parser-core` vb.
- Değişken/fonksiyon: `camelCase`
- Tip/sınıf/arayüz: `PascalCase`
- Sabit: `UPPER_SNAKE_CASE`
- Kod dosyası/dizin/paket: küçük harfli `kebab-case`
- Hata/uyarı makine kodu: `UPPER_SNAKE_CASE`; kullanıcı açıklaması Türkçe
- Kullanıcıya verilen JSON alanları: Türkçe ASCII `snake_case` (`kayit_id`, `arayan_ham`, `baslangic_utc`)
- Dışa aktarılan enum değerleri: Türkçe ASCII (`gelen`, `giden`, `bilinmiyor`, `inceleme`)
- Profil kimliği: küçük harfli `kebab-case` (`telekom-tr-genel`)

Kod içi İngilizce nesne modeli ile Türkçe dışa aktarma modeli tek ve test edilen eşleme katmanında dönüştürülür. Her paket kendi alan çevirisini yapamaz.

## 5. Mimari kurallar

- TypeScript strict mode, React + Vite web uygulaması, pnpm workspaces ve ayrıştırma için Web Workers kullan.
- Ayrıştırıcı çekirdeği çalışma ortamından bağımsız olmalıdır. Tarayıcıya özgü dosya API'leri browser adaptörlerinde kalır.
- Uygun yerlerde asenkron/akış tabanlı olay ve kayıt üret. İptal ve ilerleme bildirimi destekle.
- Service worker yalnızca uygulama dosyalarını ve açıkça seçilmiş sabit çevrimdışı kaynakları önbelleğe alır. Kullanıcı dosyası, parola, kayıt ve dışa aktarma dosyası asla önbelleğe alınmaz.
- PWA güncellemesi, aktif ayrıştırma işi yokken uygulanır. Kullanıcının işi sürerken sayfayı yenileme.
- GitHub Pages yalnızca statik barındırmadır. Sunucu tarafı kod bekleyen mimari kurma.
- Çalışma anında dış CDN bağımlılığı ekleme. Gerekli JavaScript, worker, WASM ve stilleri yerel paketle veya doğrulanmış açık indirme akışı sun.
- İsteğe bağlı tarayıcı API'lerini özellik tespitiyle kullan. Standart dosya seçimi her zaman yedek yol olarak kalmalıdır.

## 6. Her görev için çalışma akışı

1. Bu dosyayı ve ana şartnamenin ilgili bölümünü oku.
2. Mevcut paket sınırlarını, testleri, desteklenen biçim matrisini ve yayın durumunu incele.
3. Değişikliğin riskini düşük, orta, yüksek veya kritik olarak sınıflandır.
4. Türkçe ASCII adlandırmaya uygun, odaklı bir branch oluştur. `main` üzerine doğrudan yazma.
5. En küçük güvenli değişikliği yap ve test ekle/güncelle.
6. Gerektiğinde Türkçe dokümantasyonu, destek matrisini, değişiklik kaydını ve sürüm notlarını güncelle.
7. Biçim denetimi, lint, typecheck, birim/sözleşme/altın veri testleri, üretim derlemesi ve ilgili uçtan uca testleri çalıştır.
8. Türkçe açıklamalı Pull Request aç. Özet, etkilenen paketler, test sonuçları, API/şema etkisi, gizlilik/güvenlik etkisi ve bilinen sınırlamalar yer alsın.
9. Zorunlu kontroller başarısızsa birleştirme.
10. Ana şartnamedeki yayın kapısı geçilmeden dağıtım veya paket yayını yapma.

## 7. Otonomi ve durma koşulları

Rutin ve geri alınabilir kodlama kararlarında depo sahibine soru sorma. En güvenli ve geriye uyumlu seçeneği uygula, varsayımlarını Türkçe belgeleyerek devam et.

Yalnızca şu durumlarda depo sahibinin eylemini/kararını bekle:

- organizasyon sahibi/yönetici yetkisi veya yeni dış işbirlikçi gerektiren işler;
- dal korumalarını veya güvenlik politikasını değiştirmek;
- gizli bilgiler, özel imza anahtarları, npm sahip yetkileri veya geniş kişisel erişim anahtarları;
- lisans, marka veya mülkiyet değişikliği;
- yıkıcı depo/geçmiş/veri işlemleri;
- kullanıcı verisini harici servise gönderme ihtimali;
- ana şartnameye göre insan incelemesi zorunlu yüksek/kritik riskli değişiklik.

Organizasyon sahibi kimlik bilgilerini hiçbir zaman isteme. En az yetkili depo kapsamlı izinleri ve GitHub Actions token'larını kullan.

## 8. CI/CD ve yayın

- `main` korumalıdır. Değişiklikler Pull Request üzerinden gelir.
- SemVer kullan. Paket değişikliklerini Changesets veya onaylı monorepo sürümleme aracıyla takip et.
- Uygun olduğunda npm Trusted Publishing (OIDC) kullan; uzun ömürlü yayın anahtarlarını depoda tutma.
- `id-token: write` iznini yalnız gerçekten ihtiyaç duyan paket yayın işine ver.
- GitHub Actions eylemlerini doğrulanmış tam commit SHA ile sabitle veya onaylı bağımlılık kilitleme mekanizmasını kullan.
- Pages yalnız testlerden geçmiş `main` commit'inden dağıtılsın.
- Kararlı ve beta yayınlarını birbirinden ayır.
- Geri alma olanağını koru. Daha önce yayımlanmış bir paket sürümünün içeriğini değiştirme.
- Yayın notlarını Türkçe yaz. `alpha`, `beta`, `rc` gibi teknik ön sürüm etiketlerini değiştirme.

## 9. Görev tamamlanma ölçütü

Bir görev yalnızca kod derlendi diye tamamlanmış sayılmaz. Tamamlanmış olması için:

- ilgili testler geçmeli;
- kaynak satırı muhasebesi ve şema davranışı doğru kalmalı;
- gizlilik/güvenlik koşulları korunmalı;
- dokümantasyon ve destek matrisi gerçek davranışla eşleşmeli;
- test edilmemiş özellik destekleniyor diye duyurulmamalı;
- dağıtım sonucu doğru biçimde doğrulanmalı.

Tamamlanma raporunu Türkçe yaz ve şu bilgileri ver: ne değişti, hangi paketler etkilendi, hangi testler çalıştı, hangileri çalışmadı, yayın/dağıtım durumu ve kalan sınırlamalar. Platform başarı bildirmeden dağıtımın başarılı olduğunu söyleme.
