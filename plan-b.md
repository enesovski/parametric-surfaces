# Kişi B · Render, kamera ve parametrik doku eşleme

**Dal** `rendering` · **İskelet** `483eae7` · **Hedef** 100 puanlık ödevin 55 puanına karşılık gelen özellikler

| Adım | Çalışır çıktı | Puan | Tahmini aktif süre |
|---|---|---:|---:|
| 1 | Aynı yüzeyi gösteren üç çizim modu | 3 + 6 + 6 | 4–6 saat |
| 2 | Fareyle kontrol edilen kamera | 10 | 1–2 saat |
| 3 | İki yüzeyde doku eşleme, iki görüntü ve demo | 30 | 4–6 saat |

Süreler A'nın kodunu bekleme süresini içermez. Her adımı ayrı bir commit olarak doğrula. [Ortak planın](plan.md) 2. bölümündeki arayüzleri koru. Saf WebGL2 ve mevcut matematik modülünü kullan. Kod, yorum ve commit mesajlarını İngilizce yaz. Uyarlanan kodun başında kaynağı ve yaptığın değişiklikleri belirt.

**Başlangıç durumu.** [main.js](js/main.js) zaten WebGL2 bağlamını, pencere boyutunu, çizim döngüsünü ve `meshDirty` kontrolünü yönetiyor. İkinci döngü kurma. [superquadric.js](js/superquadric.js) iki nesne için de geçici elipsoid üretiyor. [ui.js](js/ui.js) henüz boş. A'nın dosyalarına dokunmadan test etmek için `python -m http.server 8000` ile [uygulamayı aç](http://localhost:8000). Tarayıcıda Sources → `main.js` → `renderer.draw` satırında duraklat, konsoldan örneğin `state.mode = 'gouraud'` ata ve devam et. Geometri değişirse aynı kapsamda `meshDirty = true` da ata.

## 1. Mesh'i GPU'ya yükle ve üç çizim modunu tamamla

**Dosyalar** · [gl-utils.js](js/gl-utils.js) · [shaders.js](js/shaders.js) · [renderer.js](js/renderer.js)

- [x] `createShader` ve `createProgram` içinde derleme ve bağlama durumlarını kontrol et. Hatalarda ilgili bilgi günlüğünü göster. GLSL ES 3.00 programlarını ve uniform konumlarını bir kez hazırla. İlk denemede yalnızca wireframe programını derle. Boş shader kaynaklarını derlemeye çalışma. Adım bittiğinde varsayılan `phong` modu doğrudan açılmalı.
- [x] `setMesh` içinde pozisyon, normal ve UV için sabit attribute konumları belirle. Üçgen ve çizgi indeksleri için iki ayrı VAO kullan, vertex buffer'larını paylaş. Her VAO kendi indeks buffer'ını saklasın. Yeni mesh geldiğinde buffer içeriklerini ve çizim sayılarını güncelle. Her karede kaynak oluşturma.
- [x] **Wireframe (3)** için `lineIndices` ile `gl.LINES`, dolu modlarda `triIndices` ile `gl.TRIANGLES` çiz. Her ikisinde de `gl.drawElements` için indeks sayısını ve `gl.UNSIGNED_INT` kullan. Mevcut derinlik testini ve her karede renk/derinlik temizliğini koru.
- [x] [math.js](js/math.js) ile `MV = mat4.multiply(view, model)` ve `mat3.normalFromMat4(MV)` hesapla. Modelin −90° dönüşü zaten var. Göz uzayında aydınlatma için dünya ışığını yalnızca `view * vec4(light.position, 1)` ile dönüştür. Projeksiyonu en son uygula.
- [x] **Gouraud (6)** için ambient, diffuse ve specular terimlerini vertex shader'da hesapla. Doku adımına hazırlık olarak ambient + diffuse ile specular değerlerini ayrı ayrı fragment shader'a aktar.
- [x] **Phong (6)** için göz uzayındaki konum ve normali aktar. Fragment shader'da normali tekrar normalize edip aynı ışık ve malzeme parametreleriyle aydınlatmayı hesapla. Her iki modda da ışığa ters bakan yüzde speküler parlamayı kapat.

**Bittiğini nasıl anlarsın?** Geçici 64 × 32 mesh'te doğrulanan değerler 2.145 köşe, 12.288 üçgen indeksi ve 8.192 çizgi indeksi. Bunları koda sabitleme. Wireframe'de köşegen olmamalı. Çözünürlüğü 16 × 8, `shininess` değerini 96 yapıp aynı açıdan Gouraud ve Phong'u karşılaştır. Parlama Phong'da daha düzgün görünmeli. Boyutları 3 × 1 × 2 yapıp tekrar değiştir. Eski mesh kalmamalı ve konsolda WebGL hatası olmamalı.

**Commit** · `Implement indexed wireframe, Gouraud and Phong rendering`

## 2. Sabit kamerayı fareyle yönetilebilir hale getir

**Dosya** · [camera.js](js/camera.js)

- [x] `createCamera(canvas)` içinde hedef, yaw, pitch ve uzaklığı sakla. Başlangıçta mevcut `eye = [0, 1.5, 5]` ve orijindeki hedefi koru. `reset()` ve canvas üzerinde çift tıklama bunları geri yüklesin. `getViewMatrix()` için `mat4.lookAt`, projeksiyon için mevcut 45° görüş açısı ve güncel en-boy oranını kullan.
- [x] Sol sürüklemeyle hedef çevresinde döndür. Pitch'i ±89° ile sınırla. Sağ veya Shift + sol sürüklemede hedefi kameranın sağ ve yukarı vektörleri boyunca kaydır. Kaydırma hızını uzaklık ve canvas'ın CSS yüksekliğine göre ayarla.
- [x] Tekerlekle uzaklığı çarpanla değiştir ve sınırla. Başlangıç için 1,5–30 aralığını dene. Canvas üzerinde sağ tık menüsünü ve tekerlekle sayfa kaymasını önle. Pointer capture kullan, bırakma ve iptal olaylarında sürüklemeyi bitir.

**Bittiğini nasıl anlarsın?** Önce kaydır, sonra döndür. Kamera yeni hedef etrafında dönmeli. Uç açılarda görüntü ters dönmemeli. Canvas dışında bırakınca sürükleme durmalı. Yakınlaşma, uzaklaşma ve pencere boyutu değişimi üç modda da çalışmalı. `camera.reset()` başlangıç görünümünü geri getirmeli. Dünya ışığı kamera ile taşınmamalı. `setMesh` üzerine konan kesme noktası kamera hareketinde tetiklenmemeli.

**Commit** · `Add mouse orbit, pan, zoom and camera reset`

## 3. Parametrik dokuyu bağla ve teslimi doğrula

**Dosyalar** · [texture.js](js/texture.js) · [shaders.js](js/shaders.js) · [renderer.js](js/renderer.js) · `textures/` · `screenshots/`

- [ ] A ile doku anahtarlarını netleştir. Mevcut `checker` ve önerilen `brick` için seçim, `useTexture` için aç/kapat ve `textureRepeat` için tam sayı kontrolü iste. Bu kontroller ve mod değişimi `onChange(false)` kullanmalı. UI ve gerçek mesh A'da kalır.
- [ ] `createCheckerTexture` ile 512 × 512 dama tahtası üret. `loadImageTexture` ile yerel, tekrar edilebilir bir görsel yükle. Kaynağını kaydet. Yükleme sırasında ve hatada dama tahtasını göster. Dokuları bir kez yükle, seçim değiştiğinde hazır dokuyu bağla. Her iki eksende `REPEAT`, küçültmede `LINEAR_MIPMAP_LINEAR`, büyütmede `LINEAR` kullan ve yüklemeden sonra mipmap üret.
- [ ] Mesh'ten gelen UV'yi iki dolu modda da fragment shader'a aktar. `texture(uTex, vUV * uRepeat)` ile örnekle. Son renk `(ambient + diffuse) * texRGB + specular` olsun. Doku kapalıyken çarpan beyaz olmalı. Gouraud'da ışık hesabı vertex shader'da kalmalı. Wireframe sade çizgilerle devam etmeli.
- [ ] A'nın gerçek geometrisi gelince elipsoidin U dikişini ve kutuplarını, toroidin hem U hem V dikişlerini ve iç yüzünü kontrol et. Dikişte aynı konumun 0 ve 1 UV uçları için ayrı köşeleri olmalı. Sorun varsa önce A ile UV ve normal verilerini doğrula. Ardından filtrelemeyi ve görselin tekrara uygunluğunu kontrol et.

**Son kontrol**

| Deneme | Kabul ölçütü |
|---|---|
| 2 gerçek nesne × 3 mod | Altı görünüm de doğru. Toroidin deliği ve iç yüzü görünür. |
| 2 nesne × 2 dolu mod × kapalı / checker / brick | 12 kombinasyonda aydınlatma korunur. Tekrar 1 ve 4 arasında değişince doku yüzeye bağlı kalır. |
| Şekil, boyut ve kamera | A'nın izin verdiği uçlarda, özellikle üsler 0,1 ve 4 civarında, toroid α değeri 1'e yaklaşırken bozuk yüzey veya beklenmeyen siyah alan yok. |
| Temiz açılış | ZIP ayrı klasöre açılıp HTTP üzerinden çalışıyor. Yerel görsel pakette. Demo bilgisayarında konsol hatası yok. |

- [ ] **En az iki dokulu çıktı görüntüsü** kaydet. Önerilen dosyalar `screenshots/ellipsoid-checker.png` ve `screenshots/toroid-brick.png`. Ödev iki görüntü istiyor. İki farklı doku kullanmak ekibin planındaki tercih. Bump mapping ek puan olarak belirtilmemiş.
- [ ] A'ya İngilizce README için kontrolleri, çalıştırma yöntemini, kaynakları ve B'nin katkısını ilet. Birlikte ZIP içeriğini kontrol et. İkiniz de demoya katılın. Düşük çözünürlükte Gouraud/Phong farkını göster, kamerayı hareket ettir, iki yüzeyde doku değiştir. A ile normal matrisi, UV dikişleri ve mipmap seçimini karşılıklı açıklayın.

**Commit** · `Add parametric texture mapping and capture both surfaces`

**Takvim uyarısı.** Ödev belgesinde 22/11/2026 Salı yazıyor. Bu tarih pazar gününe denk geliyor ve geçmişte kalmış. Demo gününü ve aynı gün 23.55 olarak belirtilen Moodle teslim saatini güncel ders duyurusundan teyit edin.
