# Desteklenen Biçimler

| Girdi                      | Durum          | Test durumu                                     |
| -------------------------- | -------------- | ----------------------------------------------- |
| `.csv`                     | Destekleniyor  | Altın test ve birim testleri geçti              |
| `.txt` / pipe-delimited    | Deneysel       | Turkcell hackathon biçimi sentetik testte geçti |
| `.zip` (CSV üyesi)         | Deneysel       | Sentetik ZIP testleri geçti                     |
| Şifreli `.zip` (CSV üyesi) | Deneysel       | ZipCrypto ve AES sentetik testleri geçti        |
| `.xlsx`                    | Planlandı      | Uygulanmadı                                     |
| `.xls` / BIFF              | Planlandı      | Uygulanmadı                                     |
| Metin tabanlı `.pdf`       | Planlandı      | Uygulanmadı                                     |
| Taranmış `.pdf` / OCR      | Planlandı      | Uygulanmadı                                     |
| Şifreli XLSX / PDF         | Desteklenmiyor | Bu sürümde adaptör yok                          |

Bir biçim ancak gerçek örnek dosya, beklenen kayıt ve tarayıcı testi varsa “destekleniyor”
olarak işaretlenir. Uygulama içi destek matrisi bu dosyayla aynı olmalıdır.

## CSV kapsamı

- UTF-8 BOM, katı UTF-8 ve profilde izin verilen Windows-1254 yedeği.
- Virgül, noktalı virgül, sekme ve pipe adayları.
- Tırnaklı alan, kaçışlı tırnak ve hücre içi satır sonu.
- Mantıksal kayıt numarası ile fiziksel satır aralığı ayrımı.
- Baştaki sıfırlar korunur; sayısal dönüşüm yapılmaz.
- Belirsiz ayırıcıda `DELIMITER_AMBIGUOUS` hatası; tahmin yok.

## ZIP kapsamı

- Yol kaçışı, mutlak yol, sürücü harfi ve sembolik link reddedilir.
- Üye sayısı, açılmış boyut, toplam boyut ve sıkıştırma oranı kotaları uygulanır.
- ZipCrypto ve AES parolaları işlem anında kullanılır; loglanmaz ve saklanmaz.
- Bu sürümde yalnız CSV üyeleri ayrıştırılır; XLSX/PDF üyeleri açık uyarıyla atlanır.
- Şifreli XLSX/PDF ayrı adaptör gerektirir ve henüz desteklenmiyor.

## Tarayıcı uyumluluğu

Henüz otomatik tarayıcı uçtan uca testi yok. Hedef: güncel Chrome, Edge, Firefox ve Safari
ile Android Chrome ve iOS Safari. Ayrıntı: [browser-support.md](browser-support.md).
