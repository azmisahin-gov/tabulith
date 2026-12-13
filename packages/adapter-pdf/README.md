# @tabulith/adapter-pdf

Metin katmanı bulunan PDF dosyalarını sayfa bazında okur.

- PDF.js kelime/blok koordinatları kullanılır; düz metin sırası doğal okuma sırası sayılmaz.
- Satır gruplama font yüksekliği ve dikey yakınlığa göre yapılır.
- Başlık satırı profil sözcükleriyle doğrulanır; doğrulanamazsa `NOT_A_TABLE` uyarısı üretilir.
- Her sayfa ayrı kaynak birimi olarak muhasebeleştirilir; altbilgi ve sayfa numarası atlanır.
- Sınır kutusu PDF sayfa koordinatlarında `sinir_kutusu_pt` alanına yazılır.
- Parola korumalı PDF'lerde parola işlem anında istenir; parola loglanmaz ve saklanmaz.

Taranmış PDF/OCR bu sürümde desteklenmez; metin katmanı olmayan sayfa `PDF_NO_TEXT_LAYER`
uyarısıyla incelemeye ayrılır.
