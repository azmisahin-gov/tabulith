# Test verileri

Bu dizindeki bütün dosyalar sentetiktir. Gerçek operatör dökümü, gerçek telefon numarası
veya kişisel veri içermez. Altın test dosyaları beklenen kayıt ve sayım sonuçlarıyla
birlikte kullanılır.

- `golden/csv/`: CSV altın test girdileri ve beklenen JSON.
- `golden/xlsx/`: XLSX altın test girdisi.
- `golden/xls/`: BIFF8 XLS altın test girdisi.
- `golden/pdf/`: Metin katmanlı PDF ve parola korumalı sentetik PDF.
- `golden/zip/`: CSV üyesi içeren ZIP ve AES şifreli ZIP.
- `synthetic/`: Ek sentetik senaryolar.

Şifreli PDF ve ZIP örneklerinin parolası testlerde açıkça tanımlıdır; parola dosya
içeriğinde veya manifestte saklanmaz.
