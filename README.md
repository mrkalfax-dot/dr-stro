# TAARRUZ

El hareketleriyle oynanan büyü oyunu. Kamera elini algılar; açık el kalkan, iki el mandala, işaret parmağıyla havaya rün çizilir. Kamerasız da dokunarak oynanır.

Oyna: https://mrkalfax-dot.github.io/dr-stro/

Kamera görüntüsü cihazdan çıkmaz ve ekranda gösterilmez.

## Bu sürüm

Oyun motoru ilk sürümün kendisidir. Üstüne yalnızca menü düzeni konmuştur: beş düğmeli alt çubuk, sekmeli ve alta sığan paneller, tek "Karıştır" düğmesi, alta sığan oyun menüsü. Ad ve logo TAARRUZ'dur.

## Geliştirme

- `python3 tools/audit.py` her kaydırıcıyı, her düğmeyi, her sekmeyi, varsayılana dönüşü ve ayarların kalıcılığını kontrol eder.
- `python3 tools/smoke.py` menüleri, oyun modlarını, büyüleri ve rünleri başsız tarayıcıda oynar.
- `python3 tools/hand-test.py` el takibini sahte el noktalarıyla sürer (kamera modeli gerekmez).
