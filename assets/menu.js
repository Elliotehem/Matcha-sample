// ============================================================
// MENU DATA — shared by the website (index.html) and the POS (pos.html).
// Edit this one file to change products, prices and links everywhere.
// ============================================================
window.BRAND = {
  name: "Midori Matcha Co.",
  tagline: "Stone-ground ceremonial matcha, whisked to order.",
  currency: "₱",
  address: "123 Sample St., Your City",
  hours: "Daily 8:00 AM – 9:00 PM",
  phone: "+63 900 000 0000",
  // Replace with your real store links once you have them:
  grabUrl: "https://food.grab.com/",
  foodpandaUrl: "https://www.foodpanda.com/",
  instagram: "https://instagram.com/",
};

window.MENU = [
  { id: "m1", cat: "Matcha Lattes", name: "Classic Matcha Latte", price: 160, emoji: "🍵", desc: "Ceremonial matcha with fresh milk." },
  { id: "m2", cat: "Matcha Lattes", name: "Strawberry Matcha", price: 185, emoji: "🍓", desc: "House strawberry purée, milk, matcha float." },
  { id: "m3", cat: "Matcha Lattes", name: "Oat Matcha Latte", price: 180, emoji: "🌾", desc: "Creamy oat milk, lightly sweet." },
  { id: "m4", cat: "Matcha Lattes", name: "Sea Salt Cream Matcha", price: 190, emoji: "🧂", desc: "Salted cream cap over iced matcha." },
  { id: "p1", cat: "Pure Matcha", name: "Usucha (Hot)", price: 140, emoji: "🫖", desc: "Traditional thin matcha, whisked." },
  { id: "p2", cat: "Pure Matcha", name: "Matcha Tonic", price: 170, emoji: "🫧", desc: "Matcha over tonic water and citrus." },
  { id: "d1", cat: "Desserts", name: "Matcha Cheesecake", price: 175, emoji: "🍰", desc: "Baked, dusted with ceremonial matcha." },
  { id: "d2", cat: "Desserts", name: "Matcha Soft Serve", price: 120, emoji: "🍦", desc: "Rich and not too sweet." },
  { id: "d3", cat: "Desserts", name: "Matcha Cookie", price: 85, emoji: "🍪", desc: "White chocolate chunks." },
  { id: "r1", cat: "Retail", name: "Ceremonial Matcha Tin 30g", price: 650, emoji: "🥫", desc: "Take the café home." },
  { id: "r2", cat: "Retail", name: "Bamboo Whisk (Chasen)", price: 450, emoji: "🎋", desc: "100-prong handmade whisk." },
];

window.ADDONS = [
  { id: "a1", name: "Extra shot matcha", price: 40 },
  { id: "a2", name: "Oat milk", price: 25 },
  { id: "a3", name: "Less sweet", price: 0 },
];

window.fmt = (n) => window.BRAND.currency + Number(n).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
