# Güvenlik Politikası

## Desteklenen sürümler

En son kararlı `1.1.x` sürümü güvenlik düzeltmesi alır. Daha eski sürümler için destek taahhüdü verilmez.

## Bildirim

Güvenlik açığını herkese açık issue içinde ayrıntılandırmayın. Depo sahibine özel bir
kanaldan ulaşın. Gerçek operatör dökümü, telefon numarası, parola veya kişisel veri
göndermeyin.

Bildirimde şunları belirtin:

- etkilenen paket ve sürüm;
- yeniden üretme adımları (sentetik veriyle);
- beklenen ve gerçek davranış;
- olası etki.

## Kapsam

- Dosya byte'larının tarayıcı dışına gönderilmemesi.
- Parolanın log, URL, storage, manifest veya çıktıya yazılmaması.
- ZIP yol kaçışı, kaynak kotası ve sıkıştırma bombası kontrolleri.
- CSV formül enjeksiyonu ve HTML/script render riskleri.
- Parser'ların güvenilmeyen girdiyle çökmemesi.
- Bağımlılık ve CI izinlerinin en az yetkiyle sınırlandırılması.

## Yerel işleme taahhüdü

Uygulama analitik, telemetri, oturum kaydı, bulut OCR veya bulut depolama kullanmaz.
Dosya yükleme endpoint'i yoktur. Bir değişiklik bu taahhüdü etkiliyorsa yüksek/kritik risk
olarak ele alınır ve depo sahibi kararı gerekir.
