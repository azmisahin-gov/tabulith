# Desteklenen Biçimler

| Girdi                 | Durum          | Test durumu                        |
| --------------------- | -------------- | ---------------------------------- |
| `.csv`                | Destekleniyor  | Altın test ve birim testleri geçti |
| `.xlsx`               | Planlandı      | Uygulanmadı                        |
| `.xls` / BIFF         | Planlandı      | Uygulanmadı                        |
| Metin tabanlı `.pdf`  | Planlandı      | Uygulanmadı                        |
| Taranmış `.pdf` / OCR | Planlandı      | Uygulanmadı                        |
| Şifreli dosyalar      | Desteklenmiyor | Doğrulanmış adaptör yok            |
| `.zip`                | Planlandı      | Uygulanmadı                        |

Bir biçim ancak gerçek örnek dosya, beklenen kayıt ve tarayıcı testi varsa “destekleniyor”
olarak işaretlenir. Uygulama içi destek matrisi bu dosyayla aynı olmalıdır.

## CSV kapsamı

- UTF-8 BOM, katı UTF-8 ve profilde izin verilen Windows-1254 yedeği.
- Virgül, noktalı virgül, sekme ve pipe adayları.
- Tırnaklı alan, kaçışlı tırnak ve hücre içi satır sonu.
- Mantıksal kayıt numarası ile fiziksel satır aralığı ayrımı.
- Baştaki sıfırlar korunur; sayısal dönüşüm yapılmaz.
- Belirsiz ayırıcıda `DELIMITER_AMBIGUOUS` hatası; tahmin yok.

## Tarayıcı uyumluluğu

Henüz otomatik tarayıcı uçtan uca testi yok. Hedef: güncel Chrome, Edge, Firefox ve Safari
ile Android Chrome ve iOS Safari. Ayrıntı: [browser-support.md](browser-support.md).
