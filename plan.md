# CS465 Ödev 3 — Süperkuadrik Yüzeyler: İki Kişilik Paralel Çalışma Planı

## 0. Verilen Kararlar

| Konu | Karar | Neden |
|---|---|---|
| Nesneler | **Süperkuadrik Elipsoid** + **Süperkuadrik Toroid** | Formülleri en net olanlar (Barr 1981, Jaklič Bölüm 2.2), UV parametreleri doğal |
| Gerçekçi teknik | **Parametrik Doku Eşleme (Texture Mapping)** | (η, ω) parametreleri doğrudan (u, v) olur; 30 puanı en güvenli alan yol. Zaman kalırsa ek olarak Bump Mapping |
| API | **WebGL2** (`#version 300 es`) | 32-bit indeks desteği hazır, GLSL daha temiz |
| Kütüphane | Yok. Matris/vektör fonksiyonları `math.js` içinde kendimiz yazıyoruz | "DO NOT use third-party wrappers" kuralı |
| Kod dili | **İngilizce** (değişken/fonksiyon adları, yorumlar, commit mesajları, README) | |
| Çalıştırma | `python3 -m http.server` ile `index.html` | Doku resmi yüklemek için yerel sunucu gerekir |

---

## 1. Görev Paylaşımı

İş, **dosya sahipliğine** göre ikiye bölünür. Herkes sadece kendi dosyalarına yazar; bu sayede git'te çakışma olmaz.

### Kişi A — Geometri ve Arayüz (Puanlar: 30 + 15 = 45 + entegrasyon)
| Dosya | İçerik |
|---|---|
| `js/superquadric.js` | Elipsoid ve toroid üretimi: pozisyonlar, normaller, UV'ler, üçgen indeksleri, kenar (çizgi) indeksleri |
| `js/ui.js` | Boyut (bounding box) ve şekil (e1, e2, α, çözünürlük) kontrolleri, nesne / gölgeleme / doku seçimleri |
| `index.html`, `css/style.css` | Sayfa düzeni, kontrol paneli |
| `main.js` (ortak, bkz. §3) | Parçaları birbirine bağlama, render döngüsü |

### Kişi B — Render, Kamera, Doku (Puanlar: 15 + 10 + 30 = 55)
| Dosya | İçerik |
|---|---|
| `js/gl-utils.js` | Shader derleme, program bağlama, buffer/VAO oluşturma |
| `js/shaders.js` | Wireframe, Gouraud (aydınlatma vertex shader'da), Phong (aydınlatma fragment shader'da) shader'ları |
| `js/renderer.js` | Mesh'i GPU'ya yükleme, moda göre çizim, uniform ayarlama |
| `js/camera.js` | Fare ile döndürme (orbit), orta tuş veya Shift + sol tuş ile kaydırma (pan), tekerlek ile yakınlaştırma (zoom) |
| `js/texture.js` | Doku yükleme, prosedürel dama tahtası dokusu, mipmap/wrap ayarları |
| `textures/` | Kullanılacak resimler |

### Ortak — `js/math.js`
Faz 0'da birlikte yazılır, sonra sadece eklenir (değişiklik yapılmaz): `mat4` (identity, multiply, perspective, lookAt, inverse, transpose, normalMatrix), `vec3` (add, sub, scale, cross, dot, normalize).

---

## 2. Arayüz Sözleşmesi (paralel çalışmanın anahtarı)

Bu sözleşme Faz 0'da kesinleşir. İki taraf da buna göre kod yazar; diğerinin işini beklemek gerekmez.

### 2.1 Mesh formatı (A üretir → B tüketir)
```js
/**
 * @typedef {Object} Mesh
 * @property {Float32Array} positions   // 3 * N  (x, y, z)
 * @property {Float32Array} normals     // 3 * N  (birim vektör)
 * @property {Float32Array} uvs         // 2 * N  ([0,1] aralığında)
 * @property {Uint32Array}  triIndices  // gl.TRIANGLES için
 * @property {Uint32Array}  lineIndices // gl.LINES için (wireframe)
 */
generateEllipsoid({ a1, a2, a3, e1, e2, uSegments, vSegments }) → Mesh
generateToroid   ({ a1, a2, a3, e1, e2, alpha, uSegments, vSegments }) → Mesh
buildMesh(state) → Mesh   // bounding box → a1,a2,a3 dönüşümü burada; main.js sadece bunu çağırır
```

### 2.2 Renderer (B sağlar → main.js kullanır)
```js
const renderer = createRenderer(gl);
renderer.setMesh(mesh);           // parametre değişince yeniden çağrılır
renderer.draw({
  mode: 'wireframe' | 'gouraud' | 'phong',
  useTexture: boolean, texture: string, textureRepeat: number,
  view: mat4, projection: mat4, model: mat4,
  light:    { position: [x,y,z] /* dünya uzayı */, ambient: [r,g,b], diffuse: [r,g,b], specular: [r,g,b] },
  material: { ambient: [r,g,b], diffuse: [r,g,b], specular: [r,g,b], shininess: number },
});
```

### 2.3 Kamera (B sağlar)
```js
const camera = createCamera(canvas);   // fare olaylarını kendisi dinler
camera.getViewMatrix() → mat4
camera.getProjectionMatrix(aspect) → mat4
camera.reset()
```

### 2.4 UI durumu (A sağlar)
`state` nesnesinin tamamı ve varsayılan değerleri `js/main.js` içinde tanımlı (nesne, boyut, şekil, çözünürlük, mod, doku, ışık, malzeme).
```js
initUI(state, container, onChange);   // onChange(geometryChanged: boolean)
```

### 2.5 Ortak kararlar
- **Eksen:** Mesh nesne uzayında **+z yukarı** üretilir (formüllerle birebir). `main.js` içindeki model matrisi (x etrafında −90°) nesneyi **+y yukarı** dünyaya çevirir. Kamera standart `up = (0,1,0)` kullanır.
- **Ölçek:** Varsayılan bounding box 2×2×2, nesne orijinde. Başlangıç kamerası ~5 birim uzakta.
- **Işık konumu:** dünya uzayında.
- **UI sahibi:** Bütün kontroller `ui.js`'de (A). B yeni bir ayara ihtiyaç duyarsa alanı `main.js`'teki `state`'e ekler ve A'dan kontrolü ister.
- **Matrisler:** `Float32Array(16)`, sütun-öncelikli (column-major); `gl.uniformMatrix4fv(loc, false, m)` ile doğrudan gönderilir.
- **Kod stili:** ES modules, dosya adları kebab-case, fonksiyonlar camelCase. Her dosyanın başında `OWNER: A/B` yazar.
- **Geçici mesh:** `superquadric.js` şimdilik düz bir elipsoid döndürüyor (doğru normal + UV ile); B gerçek geometriyi beklemeden bununla çalışabilir.

---

## 3. Dosya Yapısı

```
parametric-surfaces/
├── index.html
├── css/style.css
├── js/
│   ├── main.js           # ortak (iskeleti Faz 0'da yazılır, entegrasyonu A yapar)
│   ├── math.js           # ortak
│   ├── superquadric.js   # A
│   ├── ui.js             # A
│   ├── gl-utils.js       # B
│   ├── shaders.js        # B
│   ├── renderer.js       # B
│   ├── camera.js         # B
│   └── texture.js        # B
├── textures/             # B
├── screenshots/          # en az 2 doku eşleme görüntüsü
├── plan.md
└── README.md
```

---

## 4. Teknik Notlar

### 4.1 İşaretli üs fonksiyonu (A)
Süperkuadriklerde negatif tabanın üssü alınamaz, işareti korumak gerekir:
```js
const spow = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
```

### 4.2 Elipsoid (A)
η ∈ [−π/2, π/2], ω ∈ [−π, π]
```
x = a1 · spow(cos η, e1) · spow(cos ω, e2)
y = a2 · spow(cos η, e1) · spow(sin ω, e2)
z = a3 · spow(sin η, e1)
```
Normal (Barr):
```
n = ( spow(cos η, 2−e1) · spow(cos ω, 2−e2) / a1,
      spow(cos η, 2−e1) · spow(sin ω, 2−e2) / a2,
      spow(sin η, 2−e1) / a3 )   → normalize
```
Bounding box: `a1 = size.x/2, a2 = size.y/2, a3 = size.z/2`

### 4.3 Toroid (A)
η, ω ∈ [−π, π], α > 1 (iç yarıçap oranı)
```
x = a1 · (α + spow(cos η, e1)) · spow(cos ω, e2)
y = a2 · (α + spow(cos η, e1)) · spow(sin ω, e2)
z = a3 · spow(sin η, e1)
```
Normal formülü elipsoidle aynı biçimdedir.
Bounding box: x genişliği `2·a1·(α+1)` olduğu için `a1 = size.x / (2(α+1))`, `a2 = size.y / (2(α+1))`, `a3 = size.z / 2`.

### 4.4 Dikkat edilecek tuzaklar (A)
- **e > 2 iken** normal formülündeki üs negatif olur, cos = 0 noktalarında sonsuza gider. Çözüm: normali analitik türevlerin vektörel çarpımıyla (∂P/∂η × ∂P/∂ω) ya da komşu üçgen normallerinin ortalamasıyla hesaplayın. Hesaplananı `NaN/Infinity` kontrolünden geçirin.
- **Kutuplar ve dikiş yeri:** ω = −π ile ω = π aynı noktadır ama UV farklıdır → dikişte köşeleri **çoğaltın** (u yönünde `uSegments + 1` köşe). Aksi hâlde doku dikişte bozulur.
- **UV:** `u = (ω + π) / 2π`, `v = (η − ηmin) / (ηmax − ηmin)`.
- **Wireframe:** `lineIndices`'i sadece ızgara kenarlarından üretin (üçgen köşegenleri olmadan daha temiz görünür).

### 4.5 Gölgeleme (B)
- **Gouraud:** Phong aydınlatma modeli (ambient + diffuse + specular) **vertex shader'da** hesaplanır, renk `out vec3 vColor` ile aradeğerlenir.
- **Phong:** vertex shader sadece normal ve pozisyonu (göz uzayında) aktarır; aydınlatma **fragment shader'da** her pikselde yapılır.
- Normal dönüşümü için `normalMatrix = transpose(inverse(modelView))` kullanın (ölçekleme eksenlere göre farklı olduğu için gerekli).
- Demo'da farkı göstermek için: düşük çözünürlük + yüksek shininess → Gouraud'da parlama noktası bozulur, Phong'da düzgün kalır.

### 4.6 Doku eşleme (B)
- Hem Gouraud hem Phong modunda çalışmalı: doku rengi diffuse bileşeni ile çarpılır.
  - Phong: `texture(uTex, vUV)` fragment shader'da.
  - Gouraud: ışık terimleri vertex'te, doku fragment'te: `color = ambient·tex + diffuse·tex + specular`.
- En az 2 doku: prosedürel dama tahtası (kodla üretilen) + bir resim (ör. tuğla, dünya haritası).
- `gl.REPEAT`, `gl.LINEAR_MIPMAP_LINEAR`, `gl.generateMipmap`. Resim boyutlarını 2'nin kuvveti seçin.
- UI'da doku tekrar sayısı (tiling) kontrolü eklemek hoş olur.

### 4.7 Kamera (B) — tam puan için fare şart
- Sol tık sürükle → orbit (yaw/pitch, pitch'i ±89° ile sınırla)
- Orta tuş veya Shift + sol tuş ile sürükle → pan (hedef noktayı kameranın sağ/yukarı vektörlerinde kaydır)
- Tekerlek → zoom (yarıçapı çarpanla değiştir, min/max sınırı)
- Klavye kısayolları ek olarak eklenebilir; **sadece slider/klavye olursa 5 puan**.

---

## 5. Zaman Çizelgesi

### Faz 0 — Birlikte (~1–2 saat, aynı masada / görüntülü)
- [ ] Repo yapısını ve `plan.md` / `README.md` dosyalarını oluştur
- [ ] `math.js` yazımı (birlikte, testlerle)
- [ ] `index.html` iskeleti: canvas + boş kontrol paneli
- [ ] `main.js` iskeleti: §2'deki fonksiyonları çağıran ama henüz boş (stub) olan dosyalar
- [ ] §2 arayüz sözleşmesini kesinleştir
- [ ] Branch'leri aç: `feature/geometry` (A), `feature/rendering` (B)

### Faz 1 — Paralel, temel işlevsellik
| Kişi A | Kişi B |
|---|---|
| `generateEllipsoid` (önce e1 = e2 = 1 → küre ile test et) | `gl-utils.js`, `renderer.js` iskeleti |
| İlk iş: elipsoidi hızlıca main'e merge et → B gerçek mesh ile çalışsın | Bu arada geçici bir UV-küre mock mesh ile test et |
| `lineIndices` üretimi | Wireframe shader |
| Normaller + UV'ler | Gouraud shader |
| | Phong shader |

**Kontrol noktası 1:** Elipsoid her üç modda da görünüyor → `main`'e merge.

### Faz 2 — Paralel, özellikler
| Kişi A | Kişi B |
|---|---|
| `generateToroid` | `camera.js` (orbit, pan, zoom) |
| e > 2 normal sorunu, dikiş/kutup düzeltmeleri | `texture.js` + doku shader'ları |
| `ui.js`: boyut, e1, e2, α, çözünürlük slider'ları + değer göstergeleri | Işık/malzeme ayarları (isteğe bağlı UI'ı A ile birlikte) |
| Nesne/mod/doku seçicileri | |

**Kontrol noktası 2:** Tüm özellikler `main`'de birleşik çalışıyor.

### Faz 3 — Birlikte, cilalama ve teslim
- [ ] Hata ayıklama: uç değerler (e1, e2 → 0.1 ve 4; α → 1.01), boyut sınırları
- [ ] Hazır şekil ayarları (preset): küre, küp, silindir, oktahedron, yıldız; yuvarlak/kare toroid
- [ ] `screenshots/` içine **en az 2 doku eşleme görüntüsü** (her nesneden bir tane)
- [ ] Kaynak gösterme: dışarıdan uyarlanan her kod parçasının başına kaynak + nasıl değiştirildiği yazılmalı (ödev kuralı)
- [ ] `README.md`: çalıştırma talimatı, kontroller, kim ne yaptı
- [ ] Zip → Moodle (teslim günü 23:55'e kadar)

---

## 6. Git Çalışma Akışı
- `main` her zaman çalışır durumda tutulur.
- Herkes kendi branch'inde çalışır, küçük ve sık commit'ler atar.
- Bir parça bitince PR/merge → diğeri `git pull origin main` ile alır.
- Ortak dosyalarda (`main.js`, `math.js`, `index.html`) değişiklik yapmadan önce diğerine haber verin.

---

## 7. Demo Hazırlığı (demo bir sınav!)
Her öğrenciye kendi katkısıyla ilgili sorular sorulacak ama karşı tarafın kısmını da bilmek gerekir. Faz 3'te her biriniz diğerinin koduna **15–20 dakikalık bir anlatım** yapın.

Muhtemel sorular:
- `spow` neden gerekli? e1 ve e2 şekli nasıl değiştiriyor? (e < 1 → kare/köşeli, e = 1 → yuvarlak, e = 2 → keskin/oktahedron, e > 2 → içe çökük/yıldız)
- Normal nasıl hesaplanıyor, e > 2'de ne oluyor?
- Gouraud ile Phong arasındaki fark ne, kodda nerede ayrışıyor? Speküler parlama neden Gouraud'da bozuluyor?
- Normal matrisi neden `transpose(inverse(MV))`?
- UV koordinatları nasıl üretiliyor, dikişte neden köşe çoğaltılıyor?
- Pan/zoom/orbit matematiksel olarak nasıl çalışıyor (`lookAt`)?
- Mipmapping nedir, neden kullanıldı?

### Demo kontrol listesi
- [ ] İki nesne de üç modda gösteriliyor
- [ ] Boyut ve şekil slider'ları canlı güncelleniyor
- [ ] Doku açık/kapalı, iki farklı doku
- [ ] Fare ile orbit / pan / zoom
- [ ] Gouraud vs Phong farkını gösteren hazır ayar
- [ ] Sınıf bilgisayarında / kendi laptopumuzda önceden test edildi

---

## 8. Güncel Durum ve Kalan İşler (15.12.2026)

### 8.1 Puan tablosuna göre durum
| Madde | Puan | Yazan | Durum |
|---|---:|---|---|
| Elipsoid + toroid | 30 | A | ✅ |
| Wireframe / Gouraud / Phong | 15 | B | ✅ |
| Boyut ve şekil kontrolleri (`ui.js`) | 15 | B | ✅ |
| Doku eşleme (checker + brick, tekrar sayısı) + 2 görüntü | 30 | B | ✅ `screenshots/` |
| Kamera (orbit, pan, zoom, reset) | 10 | B | ✅ |
| README | — | B | ✅ |

Bütün puanlı maddeler kodda var. Kalanlar doğrulama, demo hazırlığı ve teslim.

**Yapılan temizlik:** Ödev PDF'i ve `CS465-Assignment3.zip` git takibinden çıkarıldı (dosyalar yerelde duruyor), `.gitignore` eklendi. `feature/geometry` dalındaki kullanılmayan doku kontrolleri commit'i (`a5858fe`) kaldırıldı.

### 8.2 Kişi A
- [ ] **B'nin kodunu öğren** (demoda sorulabilir): `ui.js` (planda A'nın işiydi!), `renderer.js` (VAO'lar, uniform'lar, normal matrisi, ışığın göz uzayına dönüşümü), `shaders.js` (Gouraud ve Phong farkı, doku rengi `(ambient + diffuse) * doku + specular`), `camera.js` (yaw/pitch/distance, pan, zoom), `texture.js` (mipmap, `REPEAT`, `UNPACK_FLIP_Y`).
- [ ] **Tarayıcıda kendin dene:** 2 nesne × 3 mod × doku kapalı/checker/brick; uç değerler (e1, e2 = 0.1 ve 4; α = 1.01). Demoda ne göstereceğini bilmek için.
- [ ] *(İsteğe bağlı)* Hazır şekil düğmeleri: küre, küp, silindir, oktahedron, yıldız; yuvarlak ve kare toroid.
- [ ] *(İsteğe bağlı)* Elipsoidde u yönü 2π, v yönü π aralığını kapsadığı için dama kareleri yatayda ~2 kat uzun. İstenirse u yönündeki tekrar 2 katına çıkarılabilir.

### 8.3 Kişi B
- [ ] **A'nın kodunu öğren** (demoda sorulabilir): `superquadric.js` (`spow` neden gerekli, e1/e2'nin şekle etkisi, Barr normali ve e > 2'deki tekillik, dikişte köşe çoğaltma, toroidin bounding box hesabı), `math.js` (`lookAt`, `perspective`, normal matrisi), `main.js` (model matrisinin +z → +y dönüşümü).
- [ ] README'deki `python -m http.server` komutu macOS'ta `python3` gerektirebilir; iki komutu da yaz.

### 8.4 Birlikte
- [ ] **Teslim tarihini teyit edin:** PDF'teki 22/11/2026 geçmişte kalıyor; demo günü ve Moodle saatini ders duyurusundan kontrol edin.
- [ ] **Yapay zekâ kuralı:** Kodun bir kısmı yapay zekâ yardımıyla yazıldı. Ödev, dışarıdan alınan kodun başında kaynak belirtmeyi istiyor; dersin bu konudaki kuralına bakın ve gerekiyorsa README'de ve dosya başlarında belirtin.
- [ ] **Teslim zip'ini yeniden oluşturun:** Yerel zip `974087f` anındaki dosyalardan yapıldı. Son `main`'den yeniden üretin; içinde `index.html`, `README.md`, `css/`, `js/`, `textures/`, `screenshots/` olsun; `plan*.md`, `CLAUDE.md`, PDF olmasın. Ayrı bir klasöre açıp `python3 -m http.server` ile çalıştırın, konsolda hata olmamalı.
- [ ] **Demo provası** (demo yapılacak bilgisayarda): §7'deki kontrol listesi. Özellikle düşük çözünürlükte (16 × 8, shininess 96) Gouraud/Phong farkı ve iki nesnede doku değişimi.
- [ ] **Karşılıklı anlatım:** Her biriniz kendi kodunu diğerine 15–20 dakikada anlatsın; §7'deki soruları birbirinize sorun.
- [ ] Moodle'a kimin yükleyeceğine karar verin; ikiniz de demoda olmalısınız.
