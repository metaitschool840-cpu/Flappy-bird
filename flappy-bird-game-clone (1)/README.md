# Flappy Bird

Original 2013 **Flappy Bird** o'yini — grafikasi, fizikasi, animatsiyalari va ovozlari bilan.

## VS Code da ishga tushirish

### 1-usul (eng oson — Node.js va `npm` kerak emas)
- **`flappy-bird.html`** faylini ikki marta bosing (brauzerda ochiladi) **yoki** VS Code da o'ng tugma → **Open with Live Server** ni bosing.
- `index.html` faylini ham to'g'ridan-to'g'ri Live Server orqali yoki ikki marta bosib ochsangiz ishlaydi (`public/flappy-standalone.js` avtomatik yuklanadi).
- Agar faqat **bitta fayl** ko'chirib olmoqchi bo'lsangiz — faqat `flappy-bird.html` ni oling, u mustaqil ishlaydi.

### 2-usul (React + Vite bilan dasturlash rejimi)
VS Code terminalini oching (`Ctrl + ~`) va quyidagi buyruqlarni yozing (Node.js 20.19+ yoki 22.12+ kerak):

```bash
npm install
npm run dev
```

Keyin terminalda chiqqan `http://localhost:5173` havolasini oching.

### Tayyor bitta HTML faylni qayta yig'ish
Agar `src/game/` ichidagi kodlarni o'zgartirsangiz, `flappy-bird.html` va `public/flappy-standalone.js` ni yangilash uchun:

```bash
node scripts/build-standalone.mjs
```

## Boshqaruv
- **Uchish**: Ekranga bosish / sichqoncha / `Space` / `↑` / `W`
- **Boshlash / Qayta o'ynash**: Play tugmasi yoki `Space` / `Enter`
- **Pauza**: Chap yuqoridagi tugma yoki `P` / `Esc`
- **Ovozni o'chirish/yoqish**: O'ng yuqoridagi tugma yoki `M`
