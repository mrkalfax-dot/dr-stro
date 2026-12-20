# TAARRUZ

El hareketleriyle oynanan büyü oyunu. Kamera elini algılar; açık el kalkan, iki el mandala, işaret parmağıyla havaya rün çizilir. Kamerasız da dokunarak oynanır.

Oyna: https://mrkalfax-dot.github.io/dr-stro/

Kamera görüntüsü cihazdan çıkmaz ve ekranda gösterilmez.

## Geliştirme

- Kod `js/` klasöründe, sırayla yüklenen 11 parçada (çekirdek, el takibi, çizim, ses, büyü katmanı, oyun, rünler, hareketler, arayüz, ekler, açılış).
- `python3 tools/smoke.py` oyunu başsız Chrome'da açar; bütün menüleri, oyun modlarını, büyüleri, rünleri ve sesleri dener, 3D çizimin çalıştığını ve hiç hata çıkmadığını kontrol eder. Her yüklemeden önce çalıştırılır.
- Ayar → Tanı raporunu kopyala: telefondaki kare hızı, el takibi süresi, ses durumu ve hataları tek mesajda verir.
- `python3 tools/hand-test.py` el takibini sahte el noktalarıyla sürer (kamera modeli gerekmez): kalkan, yumruk ve işaret parmağının okunduğunu, kılıçların eli aynalı biçimde izlediğini ve küçük bir el hareketinin ekran dışına taşmadığını telefon ve bilgisayar boyutlarında kontrol eder.
- `python3 tools/audit.py` her ayarı ve her düğmeyi tek tek çalıştırır: 13 kaydırıcının ayarı değiştirip kaydettiğini, 20 düğmenin iş yaptığını, dört panelin açıldığını, varsayılana dönüşü, ayarların yeniden yüklemede kalmasını, klavye kontrollerini ve ekranda gerçekten bir şey çizildiğini kontrol eder.
- El takibi `js/worker-hands.js` içinde, sayfadan ayrı bir iş parçacığında çalışır; başarısız olursa sayfanın kendi iş parçacığına döner. `tools/fake-vision/` bu yolu modelsiz test etmek içindir.
