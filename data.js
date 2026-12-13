// Materi belajar. Aman diubah: tambah/kurangi item sesuai kebutuhan.
(function () {
  const item = (char, word, emoji, extra) => Object.assign({ char, word, emoji }, extra);

  const NAMA = ["Nol","Satu","Dua","Tiga","Empat","Lima","Enam","Tujuh","Delapan","Sembilan","Sepuluh","Sebelas"];
  function terbilang(n) {
    if (n < 12) return NAMA[n];
    if (n < 20) return NAMA[n - 10] + " Belas";
    const s = n % 10;
    return NAMA[Math.floor(n / 10)] + " Puluh" + (s ? " " + NAMA[s] : "");
  }
  const BENDA = ["🍎","🎈","🐟","⭐","🌸","🐥","🍓","⚽","🍪","🦋"];
  const angka = (max) => Array.from({ length: max }, (_, i) => {
    const n = i + 1, b = BENDA[i % BENDA.length];
    return item(String(n), terbilang(n), n <= 10 ? b.repeat(n) : "🔟" + b.repeat(n - 10));
  });

  const hitung = (a, op, b, emoji) => {
    const hasil = op === "+" ? a + b : op === "−" ? a - b : a * b;
    const kata = op === "+" ? "tambah" : op === "−" ? "kurang" : "kali";
    return item(`${a} ${op} ${b}`, String(hasil), emoji, {
      say: `${a} ${kata} ${b} sama dengan ${hasil}`,
      ask: `${a} ${kata} ${b}`,
      parts: [String(a), op, String(b), "=", String(hasil)]
    });
  };

  const huruf = [
    ["A","Apel","🍎"],["B","Bola","⚽"],["C","Ceri","🍒"],["D","Dadu","🎲"],["E","Elang","🦅"],
    ["F","Foto","📷"],["G","Gajah","🐘"],["H","Hati","❤️"],["I","Ikan","🐟"],["J","Jeruk","🍊"],
    ["K","Kucing","🐱"],["L","Lampu","💡"],["M","Mobil","🚗"],["N","Nanas","🍍"],["O","Obor","🔥"],
    ["P","Pisang","🍌"],["Q","Quran","📖"],["R","Rumah","🏠"],["S","Sapi","🐮"],["T","Topi","🧢"],
    ["U","Ular","🐍"],["V","Vas","🏺"],["W","Wortel","🥕"],["X","Xilofon","🎼"],["Y","Yoyo","🪀"],["Z","Zebra","🦓"]
  ].map(([c, w, e]) => item(c, w, e, { say: `${c}. ${w}`, parts: w.toUpperCase().split("") }));

  const suku = [
    ["BA","Baju","👕"],["BI","Biru","🔵"],["BU","Buku","📘"],["CA","Cabai","🌶️"],["DA","Daun","🍃"],
    ["GU","Gula","🍬"],["KA","Kaki","🦶"],["KU","Kuda","🐴"],["MA","Mata","👀"],["MI","Mie","🍜"],
    ["NA","Nasi","🍚"],["PA","Payung","☂️"],["RO","Roti","🍞"],["SA","Sapu","🧹"],["SU","Susu","🥛"],["TO","Tomat","🍅"]
  ].map(([c, w, e]) => item(c, w, e, { say: `${c.toLowerCase()}. ${w}` }));
  const sukuParts = { Baju:["BA","JU"], Biru:["BI","RU"], Buku:["BU","KU"], Cabai:["CA","BAI"], Daun:["DA","UN"],
    Gula:["GU","LA"], Kaki:["KA","KI"], Kuda:["KU","DA"], Mata:["MA","TA"], Mie:["MI","E"], Nasi:["NA","SI"],
    Payung:["PA","YUNG"], Roti:["RO","TI"], Sapu:["SA","PU"], Susu:["SU","SU"], Tomat:["TO","MAT"] };
  suku.forEach((s) => (s.parts = sukuParts[s.word]));

  const kata = [
    ["BOLA","⚽","BO LA"],["BUKU","📘","BU KU"],["SAPI","🐮","SA PI"],["MEJA","🪑","ME JA","Meja belajar"],
    ["ROTI","🍞","RO TI"],["IKAN","🐟","I KAN"],["AYAM","🐔","A YAM"],["KUDA","🐴","KU DA"],
    ["SEPATU","👟","SE PA TU"],["RUMAH","🏠","RU MAH"],["BEBEK","🦆","BE BEK"],["KERETA","🚂","KE RE TA"],
    ["BONEKA","🧸","BO NE KA"],["PISANG","🍌","PI SANG"],["KELINCI","🐰","KE LIN CI"],["SEMANGKA","🍉","SE MANG KA"]
  ].map(([w, e, p]) => item(w, p.split(" ").join(" - "), e, { say: w.toLowerCase(), parts: p.split(" ") }));

  const kalimat = [
    ["Ibu memasak nasi.","👩‍🍳"],["Ayah membaca koran.","📰"],["Adik minum susu.","🥛"],["Kakak naik sepeda.","🚲"],
    ["Budi bermain bola.","⚽"],["Kucing tidur di kursi.","🐱"],["Ani menyiram bunga.","🌷"],["Ikan berenang di kolam.","🐠"],
    ["Burung terbang tinggi.","🐦"],["Saya pergi ke sekolah.","🏫"],["Nenek membuat kue.","🍰"],["Matahari bersinar terang.","☀️"]
  ].map(([k, e]) => item(k, "", e, { say: k, parts: k.replace(".", "").split(" ") }));

  const hitung56 = [[1,"+",1],[2,"+",1],[2,"+",3],[4,"+",2],[3,"+",4],[5,"+",3],[6,"+",3],[5,"+",5],
    [3,"−",1],[5,"−",2],[6,"−",3],[7,"−",5],[8,"−",4],[9,"−",2],[10,"−",5],[10,"−",1]]
    .map(([a, o, b]) => hitung(a, o, b, o === "+" ? "➕" : "➖"));

  const kali = [];
  for (let a = 1; a <= 5; a++) for (let b = 1; b <= 5; b++) kali.push(hitung(a, "×", b, "✖️"));

  window.DATA = {
    "3-4": { letters: huruf, numbers: angka(10) },
    "4-5": { letters: suku, numbers: angka(20) },
    "5-6": { letters: kata, numbers: hitung56 },
    "6-7": { letters: kalimat, numbers: kali }
  };
})();
