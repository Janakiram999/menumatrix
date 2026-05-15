import { useState, useEffect, useRef, useCallback } from "react";

const VEG = "veg";
const NONVEG = "nonveg";
const DB_USERS_KEY = "menumatrix_users";
const DB_ORDERS_KEY = "menumatrix_orders";
const DB_SESSION_KEY = "menumatrix_session";
const DB_FAVS_KEY = "menumatrix_favourites";

// ─── STORAGE HELPERS ──────────────────────────────────────────────────────────
async function dbGet(key) {
  try {
    const r = await window.storage.get(key);
    return r ? JSON.parse(r.value) : null;
  } catch { return null; }
}
async function dbSet(key, val) {
  try { await window.storage.set(key, JSON.stringify(val)); return true; } catch { return false; }
}
async function dbDel(key) {
  try { await window.storage.delete(key); } catch {}
}

async function dbGetUsers() { return (await dbGet(DB_USERS_KEY)) || []; }
async function dbSaveUsers(u) { return dbSet(DB_USERS_KEY, u); }
async function dbGetOrders() { return (await dbGet(DB_ORDERS_KEY)) || []; }
async function dbSaveOrders(o) { return dbSet(DB_ORDERS_KEY, o); }
async function dbGetSession() { return dbGet(DB_SESSION_KEY); }
async function dbSaveSession(u) { return dbSet(DB_SESSION_KEY, u); }
async function dbClearSession() { return dbDel(DB_SESSION_KEY); }
async function dbGetFavs(userId) {
  const all = (await dbGet(DB_FAVS_KEY)) || {};
  return all[userId] || [];
}
async function dbSaveFavs(userId, favs) {
  const all = (await dbGet(DB_FAVS_KEY)) || {};
  all[userId] = favs;
  return dbSet(DB_FAVS_KEY, all);
}

// ─── BUG FIX: robust seed that always works ───────────────────────────────────
async function dbSeedIfEmpty() {
  try {
    const users = await dbGetUsers();
    if (!Array.isArray(users) || users.length === 0) {
      const seed = [
        { id:"u1", name:"Admin User",  email:"admin@menumatrix.com", password:"admin123", avatar:"A", createdAt: new Date().toISOString() },
        { id:"u2", name:"Food Lover",  email:"user@menumatrix.com",  password:"user123",  avatar:"F", createdAt: new Date().toISOString() },
        { id:"u3", name:"Demo Guest",  email:"demo@demo.com",         password:"demo",     avatar:"D", createdAt: new Date().toISOString() },
      ];
      await dbSaveUsers(seed);
      return seed;
    }
    return users;
  } catch(e) {
    // If storage completely fails, return seed in memory so app still works
    return [
      { id:"u1", name:"Admin User",  email:"admin@menumatrix.com", password:"admin123", avatar:"A", createdAt: new Date().toISOString() },
      { id:"u2", name:"Food Lover",  email:"user@menumatrix.com",  password:"user123",  avatar:"F", createdAt: new Date().toISOString() },
      { id:"u3", name:"Demo Guest",  email:"demo@demo.com",         password:"demo",     avatar:"D", createdAt: new Date().toISOString() },
    ];
  }
}

// ─── SYMBOLS ──────────────────────────────────────────────────────────────────
const VegSymbol = () => (
  <span style={{ display:"inline-flex",alignItems:"center",justifyContent:"center",width:18,height:18,border:"2px solid #22c55e",borderRadius:3,flexShrink:0 }}>
    <span style={{ width:8,height:8,borderRadius:"50%",background:"#22c55e",display:"block" }} />
  </span>
);
const NonVegSymbol = () => (
  <span style={{ display:"inline-flex",alignItems:"center",justifyContent:"center",width:18,height:18,border:"2px solid #ef4444",borderRadius:3,flexShrink:0 }}>
    <span style={{ width:8,height:8,borderRadius:"50%",background:"#ef4444",display:"block" }} />
  </span>
);

// ─── MENU DATA ────────────────────────────────────────────────────────────────
const categories = ["All","Starters","Biryani & Rice","Main Course","Breads","Chinese","Burgers","Pizza","Pasta","Soups","Salads","Desserts","Beverages","Healthy Bowls"];
const menuItems = [
  { id:1,  name:"Paneer Tikka",           category:"Starters",       type:VEG,    price:249, calories:320, rating:4.5, desc:"Marinated cottage cheese grilled in tandoor with spices",          popular:true,  image:"🧀" },
  { id:2,  name:"Chicken 65",             category:"Starters",       type:NONVEG, price:289, calories:410, rating:4.7, desc:"Crispy deep-fried chicken with curry leaves and chilies",           popular:true,  image:"🍗" },
  { id:3,  name:"Veg Spring Rolls",       category:"Starters",       type:VEG,    price:169, calories:240, rating:4.2, desc:"Crispy rolls stuffed with seasoned vegetables",                     popular:false, image:"🥢" },
  { id:4,  name:"Fish Amritsari",         category:"Starters",       type:NONVEG, price:319, calories:380, rating:4.6, desc:"Batter-fried fish marinated in ajwain and spices",                 popular:true,  image:"🐟" },
  { id:5,  name:"Hara Bhara Kabab",       category:"Starters",       type:VEG,    price:199, calories:210, rating:4.3, desc:"Spinach and peas patties flavored with green herbs",               popular:false, image:"🥗" },
  { id:6,  name:"Mutton Seekh Kebab",     category:"Starters",       type:NONVEG, price:349, calories:450, rating:4.8, desc:"Minced mutton mixed with spices on skewers",                       popular:true,  image:"🍖" },
  { id:7,  name:"Aloo Tikki Chaat",       category:"Starters",       type:VEG,    price:149, calories:280, rating:4.4, desc:"Crispy potato patties with tangy chutneys",                       popular:false, image:"🥔" },
  { id:8,  name:"Prawn Koliwada",         category:"Starters",       type:NONVEG, price:399, calories:360, rating:4.5, desc:"Mumbai-style spicy fried prawns with lemon",                      popular:true,  image:"🦐" },
  { id:9,  name:"Hyderabadi Chicken Biryani", category:"Biryani & Rice", type:NONVEG, price:399, calories:680, rating:4.9, desc:"Aromatic long-grain rice with slow-cooked chicken dum",       popular:true,  image:"🍚" },
  { id:10, name:"Veg Biryani",            category:"Biryani & Rice", type:VEG,    price:299, calories:520, rating:4.4, desc:"Fragrant basmati rice with mixed vegetables and saffron",         popular:false, image:"🌾" },
  { id:11, name:"Mutton Biryani",         category:"Biryani & Rice", type:NONVEG, price:499, calories:750, rating:4.8, desc:"Tender mutton pieces layered with spiced basmati rice",           popular:true,  image:"🍚" },
  { id:12, name:"Egg Biryani",            category:"Biryani & Rice", type:NONVEG, price:279, calories:580, rating:4.3, desc:"Classic biryani with boiled eggs and aromatic spices",            popular:false, image:"🥚" },
  { id:13, name:"Jeera Rice",             category:"Biryani & Rice", type:VEG,    price:149, calories:310, rating:4.1, desc:"Basmati rice tempered with cumin seeds and ghee",                 popular:false, image:"🌿" },
  { id:14, name:"Prawn Biryani",          category:"Biryani & Rice", type:NONVEG, price:549, calories:640, rating:4.7, desc:"Succulent prawns slow-cooked with fragrant basmati rice",         popular:true,  image:"🍤" },
  { id:15, name:"Butter Chicken",         category:"Main Course",    type:NONVEG, price:349, calories:560, rating:4.8, desc:"Tender chicken in rich, creamy tomato-based sauce",               popular:true,  image:"🍛" },
  { id:16, name:"Paneer Butter Masala",   category:"Main Course",    type:VEG,    price:299, calories:490, rating:4.6, desc:"Cottage cheese cubes in velvety butter-tomato gravy",             popular:true,  image:"🧀" },
  { id:17, name:"Dal Makhani",            category:"Main Course",    type:VEG,    price:249, calories:420, rating:4.7, desc:"Black lentils slow-cooked overnight with cream and butter",       popular:true,  image:"🫘" },
  { id:18, name:"Rogan Josh",             category:"Main Course",    type:NONVEG, price:449, calories:610, rating:4.6, desc:"Kashmiri lamb curry with aromatic whole spices",                  popular:false, image:"🍖" },
  { id:19, name:"Palak Paneer",           category:"Main Course",    type:VEG,    price:279, calories:380, rating:4.4, desc:"Cottage cheese in smooth spiced spinach sauce",                  popular:false, image:"🥬" },
  { id:20, name:"Chicken Chettinad",      category:"Main Course",    type:NONVEG, price:379, calories:520, rating:4.7, desc:"Fiery South Indian chicken with aromatic spices",                popular:true,  image:"🍗" },
  { id:21, name:"Kadai Mushroom",         category:"Main Course",    type:VEG,    price:269, calories:310, rating:4.3, desc:"Button mushrooms tossed in kadai spices and peppers",            popular:false, image:"🍄" },
  { id:22, name:"Fish Curry",             category:"Main Course",    type:NONVEG, price:389, calories:430, rating:4.5, desc:"Coastal fish curry with coconut milk and curry leaves",           popular:false, image:"🐟" },
  { id:23, name:"Butter Naan",            category:"Breads",         type:VEG,    price:59,  calories:180, rating:4.5, desc:"Soft leavened bread baked in tandoor with butter",               popular:true,  image:"🫓" },
  { id:24, name:"Garlic Naan",            category:"Breads",         type:VEG,    price:69,  calories:195, rating:4.6, desc:"Naan topped with garlic and fresh coriander",                    popular:true,  image:"🧄" },
  { id:25, name:"Lachha Paratha",         category:"Breads",         type:VEG,    price:79,  calories:210, rating:4.4, desc:"Multi-layered whole wheat flatbread on tawa",                    popular:false, image:"🫓" },
  { id:26, name:"Keema Naan",             category:"Breads",         type:NONVEG, price:129, calories:310, rating:4.5, desc:"Naan stuffed with spiced minced meat",                          popular:false, image:"🫓" },
  { id:27, name:"Veg Hakka Noodles",      category:"Chinese",        type:VEG,    price:199, calories:420, rating:4.2, desc:"Stir-fried noodles with vegetables in Indo-Chinese style",       popular:false, image:"🍜" },
  { id:28, name:"Chicken Fried Rice",     category:"Chinese",        type:NONVEG, price:249, calories:480, rating:4.4, desc:"Wok-tossed rice with chicken and eggs",                         popular:true,  image:"🍳" },
  { id:29, name:"Manchurian Gravy",       category:"Chinese",        type:VEG,    price:219, calories:350, rating:4.3, desc:"Crispy veggie balls in spicy Manchurian sauce",                 popular:true,  image:"🥡" },
  { id:30, name:"Chilli Chicken",         category:"Chinese",        type:NONVEG, price:279, calories:410, rating:4.6, desc:"Juicy chicken tossed with peppers in hot sauce",                popular:true,  image:"🌶️" },
  { id:31, name:"Kung Pao Paneer",        category:"Chinese",        type:VEG,    price:259, calories:380, rating:4.2, desc:"Spicy stir-fried paneer with peanuts and chilies",              popular:false, image:"🥜" },
  { id:32, name:"Classic Veg Burger",     category:"Burgers",        type:VEG,    price:179, calories:440, rating:4.1, desc:"Aloo tikki patty with lettuce, tomato and mayo",                popular:false, image:"🍔" },
  { id:33, name:"Crispy Chicken Burger",  category:"Burgers",        type:NONVEG, price:229, calories:520, rating:4.5, desc:"Buttermilk-fried chicken with coleslaw and pickles",            popular:true,  image:"🍗" },
  { id:34, name:"Mushroom Swiss Burger",  category:"Burgers",        type:VEG,    price:259, calories:480, rating:4.3, desc:"Sautéed mushrooms with Swiss cheese on brioche bun",            popular:false, image:"🍄" },
  { id:35, name:"Smoky BBQ Beef Burger",  category:"Burgers",        type:NONVEG, price:349, calories:680, rating:4.7, desc:"100g beef patty, BBQ sauce, crispy onions",                     popular:true,  image:"🥩" },
  { id:36, name:"Margherita Pizza",       category:"Pizza",          type:VEG,    price:299, calories:640, rating:4.4, desc:"Classic tomato base, fresh mozzarella, basil leaves",           popular:true,  image:"🍕" },
  { id:37, name:"BBQ Chicken Pizza",      category:"Pizza",          type:NONVEG, price:399, calories:780, rating:4.6, desc:"Smoky BBQ sauce, grilled chicken, red onions",                  popular:true,  image:"🍕" },
  { id:38, name:"Pesto Veggie Pizza",     category:"Pizza",          type:VEG,    price:349, calories:690, rating:4.3, desc:"Basil pesto base with zucchini, bell peppers, olives",          popular:false, image:"🍕" },
  { id:39, name:"Pepperoni Pizza",        category:"Pizza",          type:NONVEG, price:429, calories:820, rating:4.7, desc:"Loaded with pepperoni slices and melted mozzarella",            popular:true,  image:"🍕" },
  { id:40, name:"Penne Arrabbiata",       category:"Pasta",          type:VEG,    price:269, calories:510, rating:4.2, desc:"Penne in spicy tomato-garlic sauce with fresh basil",           popular:false, image:"🍝" },
  { id:41, name:"Chicken Alfredo",        category:"Pasta",          type:NONVEG, price:329, calories:680, rating:4.5, desc:"Fettuccine with grilled chicken in creamy Alfredo sauce",       popular:true,  image:"🍝" },
  { id:42, name:"Mushroom Risotto",       category:"Pasta",          type:VEG,    price:319, calories:560, rating:4.4, desc:"Arborio rice with wild mushrooms and parmesan",                 popular:false, image:"🍚" },
  { id:43, name:"Tomato Basil Soup",      category:"Soups",          type:VEG,    price:149, calories:180, rating:4.3, desc:"Velvety roasted tomato soup with fresh basil cream",            popular:false, image:"🍅" },
  { id:44, name:"Sweet Corn Chicken Soup",category:"Soups",          type:NONVEG, price:179, calories:220, rating:4.4, desc:"Classic Indo-Chinese sweet corn soup with chicken",             popular:true,  image:"🌽" },
  { id:45, name:"Hot & Sour Soup",        category:"Soups",          type:VEG,    price:159, calories:195, rating:4.2, desc:"Tangy spicy soup with mushrooms and tofu",                      popular:false, image:"🍲" },
  { id:46, name:"Caesar Salad",           category:"Salads",         type:VEG,    price:229, calories:290, rating:4.3, desc:"Romaine lettuce, croutons, parmesan in Caesar dressing",        popular:false, image:"🥗" },
  { id:47, name:"Grilled Chicken Salad",  category:"Salads",         type:NONVEG, price:279, calories:340, rating:4.5, desc:"Grilled chicken breast over mixed greens with vinaigrette",    popular:true,  image:"🥙" },
  { id:48, name:"Greek Salad",            category:"Salads",         type:VEG,    price:199, calories:210, rating:4.1, desc:"Cucumber, tomato, feta, olives with lemon-herb dressing",      popular:false, image:"🫒" },
  { id:49, name:"Gulab Jamun",            category:"Desserts",       type:VEG,    price:99,  calories:320, rating:4.7, desc:"Milk-solid dumplings soaked in rose-cardamom syrup",           popular:true,  image:"🟤" },
  { id:50, name:"Chocolate Lava Cake",    category:"Desserts",       type:VEG,    price:199, calories:480, rating:4.8, desc:"Warm chocolate cake with molten center and ice cream",         popular:true,  image:"🍫" },
  { id:51, name:"Mango Kulfi",            category:"Desserts",       type:VEG,    price:129, calories:270, rating:4.5, desc:"Traditional Indian ice cream with real mango pulp",            popular:false, image:"🥭" },
  { id:52, name:"Rasmalai",               category:"Desserts",       type:VEG,    price:149, calories:290, rating:4.6, desc:"Soft cottage cheese patties in saffron milk syrup",            popular:true,  image:"🍮" },
  { id:53, name:"Mango Lassi",            category:"Beverages",      type:VEG,    price:99,  calories:210, rating:4.6, desc:"Chilled yogurt-based drink with Alphonso mango",               popular:true,  image:"🥭" },
  { id:54, name:"Masala Chaas",           category:"Beverages",      type:VEG,    price:69,  calories:90,  rating:4.3, desc:"Spiced buttermilk with cumin and fresh mint",                  popular:false, image:"🥛" },
  { id:55, name:"Cold Coffee",            category:"Beverages",      type:VEG,    price:129, calories:180, rating:4.4, desc:"Creamy blended coffee with ice cream and chocolate",           popular:true,  image:"☕" },
  { id:56, name:"Fresh Lime Soda",        category:"Beverages",      type:VEG,    price:79,  calories:50,  rating:4.2, desc:"Refreshing lime juice with soda and mint leaves",              popular:false, image:"🍋" },
  { id:57, name:"Quinoa Power Bowl",      category:"Healthy Bowls",  type:VEG,    price:299, calories:380, rating:4.4, desc:"Quinoa with roasted veggies, chickpeas, tahini drizzle",       popular:false, image:"🥣" },
  { id:58, name:"Grilled Salmon Bowl",    category:"Healthy Bowls",  type:NONVEG, price:449, calories:420, rating:4.7, desc:"Omega-rich grilled salmon over brown rice with greens",        popular:true,  image:"🐟" },
  { id:59, name:"Acai Berry Bowl",        category:"Healthy Bowls",  type:VEG,    price:259, calories:310, rating:4.5, desc:"Blended acai with granola, banana, honey and berries",         popular:true,  image:"🫐" },
  { id:60, name:"Spicy Sriracha Chicken Burger", category:"Burgers", type:NONVEG, price:279, calories:550, rating:4.4, desc:"Grilled chicken with sriracha mayo and jalapeños",             popular:false, image:"🌶️" },
];

// ─── PAYMENT PAGE ─────────────────────────────────────────────────────────────
function PaymentPage({ user, cartItems, cartTotal, onSuccess, onBack }) {
  const delivery = 49;
  const taxes = Math.round(cartTotal * 0.05);
  const grandTotal = cartTotal + delivery + taxes;
  const [step, setStep] = useState(1);
  const [payMethod, setPayMethod] = useState("upi");
  const [upiId, setUpiId] = useState("");
  const [card, setCard] = useState({ num:"", expiry:"", cvv:"", name:"" });
  const [address, setAddress] = useState({ line1:"", city:"", state:"", pin:"", phone:"" });
  const [addrErrors, setAddrErrors] = useState({});
  const [payErrors, setPayErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [orderId] = useState("MM" + Date.now().toString().slice(-8));
  const [eta] = useState(Math.floor(Math.random() * 15) + 25);
  const totalKcal = cartItems.reduce((s,i) => s + i.calories * i.qty, 0);

  const fmtCard = v => v.replace(/\D/g,"").slice(0,16).replace(/(.{4})/g,"$1 ").trim();
  const fmtExpiry = v => { const d = v.replace(/\D/g,"").slice(0,4); return d.length >= 3 ? d.slice(0,2)+"/"+d.slice(2) : d; };

  const validateAddress = () => {
    const e = {};
    if (!address.line1.trim()) e.line1 = "Address is required";
    if (!address.city.trim()) e.city = "City is required";
    if (!address.state.trim()) e.state = "State is required";
    if (!/^\d{6}$/.test(address.pin)) e.pin = "Valid 6-digit PIN required";
    if (!/^\d{10}$/.test(address.phone)) e.phone = "Valid 10-digit phone required";
    setAddrErrors(e);
    return Object.keys(e).length === 0;
  };

  const validatePayment = () => {
    const e = {};
    if (payMethod === "upi") {
      if (!upiId.trim() || !upiId.includes("@")) e.upi = "Enter valid UPI ID (e.g. name@upi)";
    } else if (payMethod === "card") {
      if (card.num.replace(/\s/g,"").length < 16) e.cardNum = "Enter 16-digit card number";
      if (!/^\d{2}\/\d{2}$/.test(card.expiry)) e.expiry = "Enter valid expiry (MM/YY)";
      if (card.cvv.length < 3) e.cvv = "Enter 3-digit CVV";
      if (!card.name.trim()) e.cardName = "Enter cardholder name";
    }
    setPayErrors(e);
    return Object.keys(e).length === 0;
  };

  const placeOrder = async () => {
    if (!validatePayment()) return;
    setPlacing(true);
    await new Promise(r => setTimeout(r, 1800));
    // BUG FIX: use consistent userId — always prefer user.id, fallback email
    const userId = user.id || user.email;
    const order = {
      id: orderId,
      userId,
      userName: user.name,
      items: cartItems.map(i => ({ id:i.id, name:i.name, qty:i.qty, price:i.price, type:i.type })),
      subtotal: cartTotal, delivery, taxes, total: grandTotal,
      payMethod, address, status:"confirmed", eta,
      placedAt: new Date().toISOString(),
    };
    const existing = await dbGetOrders();
    await dbSaveOrders([...existing, order]);
    setPlacing(false);
    setStep(3);
    setTimeout(() => onSuccess(order), 0);
  };

  const S = {
    page: { background:"#0f0e13", minHeight:"100vh", color:"#f0edf6", fontFamily:"'Sora','Nunito',sans-serif" },
    header: { background:"linear-gradient(135deg,#1a0533,#0f0e13)", borderBottom:"1px solid #2d2640", padding:"0 20px", position:"sticky", top:0, zIndex:50 },
    headerInner: { maxWidth:900, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between", height:60 },
    back: { background:"rgba(255,255,255,0.06)", border:"1px solid #2d2640", borderRadius:10, padding:"8px 16px", color:"#f0edf6", cursor:"pointer", fontFamily:"'Sora',sans-serif", fontSize:13, fontWeight:600 },
    card: { background:"#1a1825", border:"1px solid #2d2640", borderRadius:16, padding:24 },
    sectionTitle: { fontSize:16, fontWeight:800, marginBottom:18, color:"#f0edf6", display:"flex", alignItems:"center", gap:8 },
    label: { fontSize:11, color:"rgba(255,255,255,0.45)", fontWeight:700, display:"block", marginBottom:6, letterSpacing:0.5 },
    input: { width:"100%", background:"rgba(255,255,255,0.04)", border:"1.5px solid rgba(255,255,255,0.1)", borderRadius:10, padding:"12px 14px", color:"#f0edf6", fontFamily:"'Sora',sans-serif", fontSize:13, outline:"none" },
    inputErr: { borderColor:"#ef4444" },
    error: { fontSize:11, color:"#fca5a5", marginTop:4 },
    row: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 },
    primaryBtn: { width:"100%", background:"linear-gradient(135deg,#fb7185,#f43f5e)", border:"none", borderRadius:12, padding:16, color:"white", fontSize:15, fontWeight:800, cursor:"pointer", fontFamily:"'Sora',sans-serif" },
    stepDot: (active, done) => ({ width:32, height:32, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:800, background: done ? "#22c55e" : active ? "linear-gradient(135deg,#fb7185,#f43f5e)" : "#2d2640", color:(done||active)?"white":"#6b7280", flexShrink:0 }),
    payOpt: (a) => ({ border:`2px solid ${a?"#fb7185":"#2d2640"}`, borderRadius:12, padding:"14px 18px", cursor:"pointer", display:"flex", alignItems:"center", gap:12, background:a?"rgba(251,113,133,0.08)":"transparent" }),
  };

  if (step === 3) return (
    <div style={{ ...S.page, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <style>{`@keyframes popIn{0%{transform:scale(0.5);opacity:0}70%{transform:scale(1.1)}100%{transform:scale(1);opacity:1}}`}</style>
      <div style={{ textAlign:"center", padding:"40px 24px", maxWidth:460 }}>
        <div style={{ fontSize:72, animation:"popIn 0.6s cubic-bezier(0.175,0.885,0.32,1.275) both" }}>🎉</div>
        <h1 style={{ fontSize:28, fontWeight:800, marginTop:20, background:"linear-gradient(90deg,#fb7185,#f43f5e)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Order Placed!</h1>
        <p style={{ color:"#9ca3af", marginTop:8, fontSize:14 }}>Your delicious food is being prepared</p>
        <div style={{ background:"#1a1825", border:"1px solid #2d2640", borderRadius:16, padding:24, marginTop:24, textAlign:"left" }}>
          {[["Order ID", `#${orderId}`, "#fb7185"], ["Estimated Delivery", `⏱️ ${eta}–${eta+5} mins`, "#f0edf6"], ["Amount Paid", `₹${grandTotal}`, "#22c55e"], ["Delivering to", `${address.line1}, ${address.city}`, "#f0edf6"]].map(([l,v,c]) => (
            <div key={l} style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
              <span style={{ color:"#6b7280", fontSize:13 }}>{l}</span>
              <span style={{ fontWeight:700, fontSize:13, color:c, maxWidth:200, textAlign:"right" }}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{ background:"rgba(34,197,94,0.08)", border:"1px solid rgba(34,197,94,0.2)", borderRadius:12, padding:"14px 18px", marginTop:16, fontSize:13, color:"#86efac" }}>
          📲 Track your order in <strong>My Orders</strong>
        </div>
        <button style={{ ...S.primaryBtn, marginTop:24 }} onClick={() => onSuccess(null)}>🏠 Back to Menu</button>
      </div>
    </div>
  );

  return (
    <div style={S.page}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        .pi:focus{border-color:#fb7185!important;background:rgba(251,113,133,0.06)!important;}
        .pi::placeholder{color:rgba(255,255,255,0.25);}
        @media(max-width:700px){.pb{grid-template-columns:1fr!important;}.pr{grid-template-columns:1fr!important;}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
      `}</style>
      <div style={S.header}>
        <div style={S.headerInner}>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <button style={S.back} onClick={onBack}>← Cart</button>
            <div>
              <div style={{ fontSize:16, fontWeight:800, background:"linear-gradient(90deg,#fb7185,#f43f5e)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Checkout</div>
              <div style={{ fontSize:10, color:"#6b7280", letterSpacing:2, fontWeight:600 }}>SECURE PAYMENT</div>
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            {[{n:1,l:"Address"},{n:2,l:"Payment"}].map(({n,l},i) => (
              <div key={n} style={{ display:"flex", alignItems:"center", gap:8 }}>
                {i>0 && <div style={{ width:28, height:2, background:step>n-1?"#fb7185":"#2d2640", borderRadius:2 }} />}
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <div style={S.stepDot(step===n, step>n)}>{step>n?"✓":n}</div>
                  <span style={{ fontSize:12, fontWeight:600, color:step>=n?"#f0edf6":"#6b7280" }}>{l}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ fontSize:13, color:"#6b7280" }}>🔒 SSL Secured</div>
        </div>
      </div>

      <div style={{ maxWidth:900, margin:"0 auto", padding:"24px 20px", display:"grid", gridTemplateColumns:"1fr 340px", gap:24 }} className="pb">
        <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
          {/* Address */}
          <div style={{ ...S.card, opacity:step===2?0.6:1 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
              <div style={S.sectionTitle}><div style={S.stepDot(step===1,step>1)}>{step>1?"✓":"1"}</div> 📍 Delivery Address</div>
              {step===2 && <button onClick={()=>setStep(1)} style={{ background:"none", border:"1px solid #fb7185", borderRadius:8, padding:"5px 12px", color:"#fb7185", cursor:"pointer", fontSize:12, fontWeight:700 }}>CHANGE</button>}
            </div>
            {step===1 && (
              <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
                <div>
                  <label style={S.label}>FULL ADDRESS</label>
                  <input className="pi" style={{ ...S.input, ...(addrErrors.line1?S.inputErr:{}) }} placeholder="House / Flat no., Street, Area" value={address.line1} onChange={e=>setAddress({...address,line1:e.target.value})} />
                  {addrErrors.line1 && <div style={S.error}>⚠ {addrErrors.line1}</div>}
                </div>
                <div style={S.row} className="pr">
                  <div>
                    <label style={S.label}>CITY</label>
                    <input className="pi" style={{ ...S.input, ...(addrErrors.city?S.inputErr:{}) }} placeholder="City" value={address.city} onChange={e=>setAddress({...address,city:e.target.value})} />
                    {addrErrors.city && <div style={S.error}>⚠ {addrErrors.city}</div>}
                  </div>
                  <div>
                    <label style={S.label}>STATE</label>
                    <input className="pi" style={{ ...S.input, ...(addrErrors.state?S.inputErr:{}) }} placeholder="State" value={address.state} onChange={e=>setAddress({...address,state:e.target.value})} />
                    {addrErrors.state && <div style={S.error}>⚠ {addrErrors.state}</div>}
                  </div>
                </div>
                <div style={S.row} className="pr">
                  <div>
                    <label style={S.label}>PIN CODE</label>
                    <input className="pi" style={{ ...S.input, ...(addrErrors.pin?S.inputErr:{}) }} placeholder="6-digit PIN" value={address.pin} maxLength={6} onChange={e=>setAddress({...address,pin:e.target.value.replace(/\D/g,"")})} />
                    {addrErrors.pin && <div style={S.error}>⚠ {addrErrors.pin}</div>}
                  </div>
                  <div>
                    <label style={S.label}>MOBILE</label>
                    <input className="pi" style={{ ...S.input, ...(addrErrors.phone?S.inputErr:{}) }} placeholder="10-digit mobile" value={address.phone} maxLength={10} onChange={e=>setAddress({...address,phone:e.target.value.replace(/\D/g,"")})} />
                    {addrErrors.phone && <div style={S.error}>⚠ {addrErrors.phone}</div>}
                  </div>
                </div>
                <button style={S.primaryBtn} onClick={()=>{ if(validateAddress()) setStep(2); }}>Proceed to Payment →</button>
              </div>
            )}
            {step===2 && (
              <div style={{ background:"rgba(34,197,94,0.06)", border:"1px solid rgba(34,197,94,0.15)", borderRadius:10, padding:"12px 16px", fontSize:13, color:"#86efac" }}>
                📍 {address.line1}, {address.city}, {address.state} – {address.pin} | 📱 {address.phone}
              </div>
            )}
          </div>

          {/* Payment */}
          {step===2 && (
            <div style={S.card}>
              <div style={S.sectionTitle}><div style={S.stepDot(true,false)}>2</div> 💳 Payment Method</div>
              <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:20 }}>
                {[{id:"upi",icon:"📱",label:"UPI / GPay / PhonePe",sub:"Instant, no charges",badge:"RECOMMENDED"},{id:"card",icon:"💳",label:"Credit / Debit Card",sub:"Visa, Mastercard, RuPay"},{id:"cod",icon:"💵",label:"Cash on Delivery",sub:"Pay when order arrives"},{id:"wallet",icon:"👜",label:"Paytm / Mobikwik",sub:"Wallet balance"}].map(m => (
                  <div key={m.id} style={S.payOpt(payMethod===m.id)} onClick={()=>{setPayMethod(m.id);setPayErrors({});}}>
                    <div style={{ width:22,height:22,borderRadius:"50%",border:`2px solid ${payMethod===m.id?"#fb7185":"#4b5563"}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                      {payMethod===m.id && <div style={{ width:10,height:10,borderRadius:"50%",background:"#fb7185" }} />}
                    </div>
                    <span style={{ fontSize:18 }}>{m.icon}</span>
                    <div>
                      <div style={{ fontSize:14,fontWeight:700 }}>{m.label}</div>
                      <div style={{ fontSize:11,color:"#6b7280",marginTop:1 }}>{m.sub}</div>
                    </div>
                    {m.badge && <span style={{ marginLeft:"auto",background:"rgba(34,197,94,0.15)",border:"1px solid rgba(34,197,94,0.3)",borderRadius:6,padding:"3px 8px",fontSize:10,color:"#86efac",fontWeight:700 }}>{m.badge}</span>}
                  </div>
                ))}
              </div>
              {payMethod==="upi" && (
                <div style={{ background:"#0f0e13",borderRadius:12,padding:16,border:"1px solid #2d2640" }}>
                  <label style={S.label}>ENTER UPI ID</label>
                  <input className="pi" style={{ ...S.input,...(payErrors.upi?S.inputErr:{}) }} placeholder="yourname@upi" value={upiId} onChange={e=>setUpiId(e.target.value)} />
                  {payErrors.upi && <div style={S.error}>⚠ {payErrors.upi}</div>}
                  <div style={{ fontSize:11,color:"#6b7280",marginTop:8 }}>💡 Supported: Google Pay, PhonePe, BHIM, Paytm UPI</div>
                </div>
              )}
              {payMethod==="card" && (
                <div style={{ background:"#0f0e13",borderRadius:12,padding:16,border:"1px solid #2d2640",display:"flex",flexDirection:"column",gap:14 }}>
                  <div>
                    <label style={S.label}>CARD NUMBER</label>
                    <input className="pi" style={{ ...S.input,...(payErrors.cardNum?S.inputErr:{}),letterSpacing:2 }} placeholder="1234 5678 9012 3456" value={card.num} maxLength={19} onChange={e=>setCard({...card,num:fmtCard(e.target.value)})} />
                    {payErrors.cardNum && <div style={S.error}>⚠ {payErrors.cardNum}</div>}
                  </div>
                  <div>
                    <label style={S.label}>CARDHOLDER NAME</label>
                    <input className="pi" style={{ ...S.input,...(payErrors.cardName?S.inputErr:{}) }} placeholder="Name on card" value={card.name} onChange={e=>setCard({...card,name:e.target.value})} />
                    {payErrors.cardName && <div style={S.error}>⚠ {payErrors.cardName}</div>}
                  </div>
                  <div style={S.row} className="pr">
                    <div>
                      <label style={S.label}>EXPIRY</label>
                      <input className="pi" style={{ ...S.input,...(payErrors.expiry?S.inputErr:{}) }} placeholder="MM/YY" value={card.expiry} maxLength={5} onChange={e=>setCard({...card,expiry:fmtExpiry(e.target.value)})} />
                      {payErrors.expiry && <div style={S.error}>⚠ {payErrors.expiry}</div>}
                    </div>
                    <div>
                      <label style={S.label}>CVV</label>
                      <input className="pi" type="password" style={{ ...S.input,...(payErrors.cvv?S.inputErr:{}) }} placeholder="•••" value={card.cvv} maxLength={3} onChange={e=>setCard({...card,cvv:e.target.value.replace(/\D/g,"")})} />
                      {payErrors.cvv && <div style={S.error}>⚠ {payErrors.cvv}</div>}
                    </div>
                  </div>
                </div>
              )}
              {payMethod==="wallet" && <div style={{ background:"rgba(251,191,36,0.06)",border:"1px solid rgba(251,191,36,0.2)",borderRadius:12,padding:16,fontSize:13,color:"#fcd34d" }}>👜 You'll be redirected to your wallet app to complete payment securely.</div>}
              {payMethod==="cod" && <div style={{ background:"rgba(34,197,94,0.06)",border:"1px solid rgba(34,197,94,0.15)",borderRadius:12,padding:16,fontSize:13,color:"#86efac" }}>💵 Keep exact change ready. Pay ₹{grandTotal} when your order arrives.</div>}
              <button style={{ ...S.primaryBtn, marginTop:20, display:"flex", alignItems:"center", justifyContent:"center", gap:10 }} onClick={placeOrder} disabled={placing}>
                {placing ? <><span style={{ animation:"spin 1s linear infinite",display:"inline-block" }}>⏳</span> Processing Payment...</> : <>🔒 Pay ₹{grandTotal} & Place Order</>}
              </button>
              <p style={{ textAlign:"center",fontSize:11,color:"#6b7280",marginTop:10 }}>🛡️ 256-bit SSL encryption. Your payment info is safe.</p>
            </div>
          )}
        </div>

        {/* Order Summary */}
        <div>
          <div style={S.card}>
            <div style={S.sectionTitle}>🧾 Order Summary</div>
            <div style={{ display:"flex",flexDirection:"column",gap:10,marginBottom:18,maxHeight:240,overflowY:"auto" }}>
              {cartItems.map(item => (
                <div key={item.id} style={{ display:"flex",alignItems:"center",gap:10 }}>
                  <span style={{ fontSize:20 }}>{item.image}</span>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ fontSize:13,fontWeight:600,color:"#f0edf6",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis" }}>{item.name}</div>
                    <div style={{ fontSize:11,color:"#6b7280" }}>×{item.qty} · {item.calories*item.qty} kcal</div>
                  </div>
                  <span style={{ fontWeight:800,color:"#fb7185",fontSize:13,flexShrink:0 }}>₹{item.price*item.qty}</span>
                </div>
              ))}
            </div>
            <div style={{ borderTop:"1px solid #2d2640",paddingTop:14,display:"flex",flexDirection:"column",gap:8 }}>
              {[["Item Total",`₹${cartTotal}`],["Delivery Fee",`₹${delivery}`],["Taxes & Charges (5%)",`₹${taxes}`]].map(([l,v]) => (
                <div key={l} style={{ display:"flex",justifyContent:"space-between",fontSize:13,color:"#9ca3af" }}><span>{l}</span><span>{v}</span></div>
              ))}
              <div style={{ borderTop:"1px solid #2d2640",paddingTop:10,display:"flex",justifyContent:"space-between",fontWeight:800,fontSize:17 }}>
                <span>Grand Total</span><span style={{ color:"#fb7185" }}>₹{grandTotal}</span>
              </div>
              <div style={{ textAlign:"center",fontSize:11,color:"#22c55e",marginTop:4 }}>🔥 Total calories: {totalKcal} kcal</div>
            </div>
          </div>
          <div style={{ ...S.card, marginTop:16 }}>
            <div style={{ display:"flex",gap:14,alignItems:"center" }}>
              <div style={{ fontSize:32 }}>🛵</div>
              <div>
                <div style={{ fontWeight:700,fontSize:14 }}>Estimated Delivery</div>
                <div style={{ fontSize:22,fontWeight:800,color:"#fb7185",marginTop:2 }}>{eta}–{eta+5} mins</div>
                <div style={{ fontSize:11,color:"#6b7280",marginTop:2 }}>Fast delivery by MenuMatrix Express</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── ORDERS PAGE ──────────────────────────────────────────────────────────────
function OrdersPage({ user, onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      // BUG FIX: consistent userId matching
      const userId = user.id || user.email;
      const all = await dbGetOrders();
      // Match by userId OR by userName as fallback for legacy orders
      const mine = all.filter(o => o.userId === userId || o.userId === user.email || o.userId === user.id);
      setOrders(mine.reverse());
      setLoading(false);
    })();
  }, [user]);

  const statusColors = { confirmed:"#fb7185", preparing:"#f59e0b", "out-for-delivery":"#3b82f6", delivered:"#22c55e" };
  const statusIcons = { confirmed:"✅", preparing:"👨‍🍳", "out-for-delivery":"🛵", delivered:"🎉" };

  return (
    <div style={{ background:"#0f0e13",minHeight:"100vh",color:"#f0edf6",fontFamily:"'Sora','Nunito',sans-serif" }}>
      <div style={{ background:"linear-gradient(135deg,#1a0533,#0f0e13)",borderBottom:"1px solid #2d2640",padding:"0 20px" }}>
        <div style={{ maxWidth:700,margin:"0 auto",height:60,display:"flex",alignItems:"center",gap:14 }}>
          <button onClick={onBack} style={{ background:"rgba(255,255,255,0.06)",border:"1px solid #2d2640",borderRadius:10,padding:"8px 16px",color:"#f0edf6",cursor:"pointer",fontFamily:"'Sora',sans-serif",fontSize:13,fontWeight:600 }}>← Back</button>
          <div style={{ fontSize:16,fontWeight:800 }}>📦 My Orders</div>
          {!loading && <span style={{ marginLeft:"auto",fontSize:12,color:"#6b7280",fontWeight:600 }}>{orders.length} order{orders.length!==1?"s":""}</span>}
        </div>
      </div>
      <div style={{ maxWidth:700,margin:"0 auto",padding:"24px 20px" }}>
        {loading ? (
          <div style={{ textAlign:"center",padding:60,color:"#6b7280" }}>
            <div style={{ fontSize:32,marginBottom:12 }}>⏳</div>
            <div>Loading your orders...</div>
          </div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign:"center",padding:80,color:"#6b7280" }}>
            <div style={{ fontSize:56,marginBottom:16 }}>📦</div>
            <div style={{ fontWeight:700,fontSize:18,color:"#f0edf6" }}>No orders yet</div>
            <div style={{ fontSize:14,marginTop:8 }}>Order something delicious and it'll show up here!</div>
            <button onClick={onBack} style={{ marginTop:24,background:"linear-gradient(135deg,#fb7185,#f43f5e)",border:"none",borderRadius:12,padding:"12px 28px",color:"white",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"'Sora',sans-serif" }}>Browse Menu</button>
          </div>
        ) : orders.map(o => (
          <div key={o.id} style={{ background:"#1a1825",border:"1px solid #2d2640",borderRadius:16,padding:20,marginBottom:16 }}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14 }}>
              <div>
                <div style={{ fontWeight:800,fontSize:15,color:"#fb7185" }}>#{o.id}</div>
                <div style={{ fontSize:11,color:"#6b7280",marginTop:3 }}>{new Date(o.placedAt).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</div>
              </div>
              <span style={{ background:`${statusColors[o.status] || "#6b7280"}22`,border:`1px solid ${statusColors[o.status] || "#6b7280"}44`,color:statusColors[o.status]||"#6b7280",borderRadius:20,padding:"5px 14px",fontSize:11,fontWeight:700,textTransform:"uppercase",display:"flex",alignItems:"center",gap:5 }}>
                {statusIcons[o.status]||"📦"} {o.status}
              </span>
            </div>
            <div style={{ display:"flex",flexDirection:"column",gap:8,marginBottom:14 }}>
              {o.items.map(i => (
                <div key={i.id} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:13 }}>
                  <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                    {i.type===VEG?<VegSymbol/>:<NonVegSymbol/>}
                    <span style={{ color:"#d1d5db" }}>{i.name}</span>
                    <span style={{ color:"#6b7280" }}>×{i.qty}</span>
                  </div>
                  <span style={{ color:"#fb7185",fontWeight:600 }}>₹{i.price*i.qty}</span>
                </div>
              ))}
            </div>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",borderTop:"1px solid #2d2640",paddingTop:12 }}>
              <div style={{ fontSize:13,color:"#6b7280" }}>{o.items.reduce((s,i)=>s+i.qty,0)} items · {o.payMethod.toUpperCase()} · 📍 {o.address?.city||"N/A"}</div>
              <div style={{ fontWeight:800,color:"#fb7185",fontSize:17 }}>₹{o.total}</div>
            </div>
            {o.status==="delivered" && (
              <div style={{ marginTop:12,background:"rgba(34,197,94,0.06)",border:"1px solid rgba(34,197,94,0.15)",borderRadius:10,padding:"10px 14px",fontSize:12,color:"#86efac",textAlign:"center" }}>
                🌟 Delivered! Hope you enjoyed your meal.
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── FAVOURITES PAGE ─────────────────────────────────────────────────────────
function FavouritesPage({ user, onBack, onAddToCart }) {
  const [favIds, setFavIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState({});
  const [toast, setToast] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2000); };

  useEffect(() => {
    (async () => {
      const favs = await dbGetFavs(user.id||user.email);
      setFavIds(favs);
      setLoading(false);
    })();
  }, [user]);

  const favItems = menuItems.filter(i => favIds.includes(i.id));

  const removeFav = async (id) => {
    const updated = favIds.filter(f => f !== id);
    setFavIds(updated);
    await dbSaveFavs(user.id||user.email, updated);
    showToast("Removed from favourites");
  };

  const addToCart = (id, name) => {
    setCart(c => ({...c,[id]:(c[id]||0)+1}));
    onAddToCart(id);
    showToast(`Added ${name} to cart`);
  };

  return (
    <div style={{ background:"#0f0e13",minHeight:"100vh",color:"#f0edf6",fontFamily:"'Sora','Nunito',sans-serif" }}>
      <style>{`@keyframes toastIn{0%{opacity:0;transform:translateY(20px)}20%{opacity:1;transform:translateY(0)}80%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}`}</style>
      {toast && <div style={{ position:"fixed",bottom:90,left:"50%",transform:"translateX(-50%)",background:"linear-gradient(135deg,#fb7185,#f43f5e)",borderRadius:30,padding:"10px 20px",fontSize:13,fontWeight:700,zIndex:500,whiteSpace:"nowrap",animation:"toastIn 2s ease forwards" }}>✓ {toast}</div>}
      <div style={{ background:"linear-gradient(135deg,#1a0533,#0f0e13)",borderBottom:"1px solid #2d2640",padding:"0 20px" }}>
        <div style={{ maxWidth:900,margin:"0 auto",height:60,display:"flex",alignItems:"center",gap:14 }}>
          <button onClick={onBack} style={{ background:"rgba(255,255,255,0.06)",border:"1px solid #2d2640",borderRadius:10,padding:"8px 16px",color:"#f0edf6",cursor:"pointer",fontFamily:"'Sora',sans-serif",fontSize:13,fontWeight:600 }}>← Back</button>
          <div style={{ fontSize:16,fontWeight:800 }}>❤️ My Favourites</div>
          {!loading && <span style={{ marginLeft:"auto",fontSize:12,color:"#6b7280",fontWeight:600 }}>{favItems.length} saved</span>}
        </div>
      </div>
      <div style={{ maxWidth:900,margin:"0 auto",padding:"24px 20px" }}>
        {loading ? (
          <div style={{ textAlign:"center",padding:60,color:"#6b7280" }}>Loading favourites...</div>
        ) : favItems.length===0 ? (
          <div style={{ textAlign:"center",padding:80,color:"#6b7280" }}>
            <div style={{ fontSize:56,marginBottom:16 }}>❤️</div>
            <div style={{ fontWeight:700,fontSize:18,color:"#f0edf6" }}>No favourites yet</div>
            <div style={{ fontSize:14,marginTop:8 }}>Tap the heart on any dish to save it here</div>
            <button onClick={onBack} style={{ marginTop:24,background:"linear-gradient(135deg,#fb7185,#f43f5e)",border:"none",borderRadius:12,padding:"12px 28px",color:"white",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"'Sora',sans-serif" }}>Browse Menu</button>
          </div>
        ) : (
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:16 }}>
            {favItems.map(item => (
              <div key={item.id} style={{ background:"#1a1825",borderRadius:16,padding:18,border:"1px solid #2d2640",position:"relative" }}>
                <button onClick={()=>removeFav(item.id)} style={{ position:"absolute",top:12,right:12,background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,padding:"5px 10px",color:"#ef4444",cursor:"pointer",fontSize:12,fontWeight:700 }}>✕ Remove</button>
                <div style={{ display:"flex",gap:14,marginBottom:14 }}>
                  <div style={{ width:64,height:64,borderRadius:12,background:"linear-gradient(135deg,#2d1b69,#1e1b4b)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,flexShrink:0 }}>{item.image}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex",alignItems:"center",gap:6,marginBottom:4 }}>
                      {item.type===VEG?<VegSymbol/>:<NonVegSymbol/>}
                      {item.popular && <span style={{ background:"linear-gradient(90deg,#f59e0b,#ef4444)",color:"white",fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:20 }}>BESTSELLER</span>}
                    </div>
                    <div style={{ fontWeight:700,fontSize:14,color:"#f0edf6",marginBottom:3 }}>{item.name}</div>
                    <div style={{ fontSize:11,color:"#6b7280",lineHeight:1.4 }}>{item.desc}</div>
                  </div>
                </div>
                <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",borderTop:"1px solid #2d2640",paddingTop:12 }}>
                  <div>
                    <div style={{ fontSize:17,fontWeight:800,color:"#fb7185" }}>₹{item.price}</div>
                    <div style={{ fontSize:11,color:"#6b7280" }}>🔥 {item.calories} kcal · ★ {item.rating}</div>
                  </div>
                  <button onClick={()=>addToCart(item.id,item.name)} style={{ background:"linear-gradient(135deg,#fb7185,#f43f5e)",color:"white",border:"none",borderRadius:8,padding:"8px 18px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"'Sora',sans-serif" }}>
                    {cart[item.id] ? `In Cart (${cart[item.id]})` : "+ Add to Cart"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [tab, setTab] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const floatingItems = ["🍕","🍔","🌮","🍜","🍣","🥗","🍛","🍰","🥘","🍱","🍗","🥙"];

  const handleLogin = async () => {
    setError("");
    if (!email.trim() || !password) { setError("Please fill in all fields."); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    // BUG FIX: always re-seed before login attempt to ensure users exist
    const users = await dbSeedIfEmpty();
    const found = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
    if (found) {
      await dbSaveSession(found);
      onLogin(found);
    } else {
      setError("Incorrect email or password. Try a demo account below.");
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    setError("");
    if (!name.trim() || !email.trim() || !password) { setError("Please fill in all fields."); return; }
    if (password.length < 4) { setError("Password must be at least 4 characters."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Please enter a valid email address."); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    const users = await dbSeedIfEmpty();
    if (users.find(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
      setError("An account with this email already exists. Try signing in.");
      setLoading(false);
      return;
    }
    const newUser = { id:"u"+Date.now(), name:name.trim(), email:email.trim().toLowerCase(), password, avatar:name.trim().charAt(0).toUpperCase(), createdAt:new Date().toISOString() };
    const saved = await dbSaveUsers([...users, newUser]);
    if (!saved) {
      // Storage failed — still allow login in-memory for this session
    }
    await dbSaveSession(newUser);
    onLogin(newUser);
  };

  const handleDemo = async (demoEmail, demoPass) => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 400));
    const users = await dbSeedIfEmpty();
    const guest = users.find(u => u.email === demoEmail);
    if (guest) {
      await dbSaveSession(guest);
      onLogin(guest);
    } else {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight:"100vh",background:"#0a0a0f",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Sora','Nunito',sans-serif",position:"relative",overflow:"hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        @keyframes floatFood{0%{transform:translateY(110vh) rotate(0deg);opacity:0}10%{opacity:0.15}90%{opacity:0.15}100%{transform:translateY(-10vh) rotate(360deg);opacity:0}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}
        .li{width:100%;background:rgba(255,255,255,0.04);border:1.5px solid rgba(255,255,255,0.1);border-radius:12px;padding:14px 16px;color:#f0edf6;font-family:'Sora',sans-serif;font-size:14px;outline:none;transition:all 0.2s;}
        .li:focus{border-color:#fb7185;background:rgba(251,113,133,0.06);}
        .li::placeholder{color:rgba(255,255,255,0.3);}
        .tb{flex:1;padding:12px;border:none;border-radius:10px;font-family:'Sora',sans-serif;font-size:13px;font-weight:700;cursor:pointer;transition:all 0.25s;}
        .lb{width:100%;padding:15px;border:none;border-radius:12px;font-family:'Sora',sans-serif;font-size:15px;font-weight:800;cursor:pointer;transition:all 0.2s;letter-spacing:0.5px;}
        .lb:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 8px 24px rgba(251,113,133,0.4);}
        .lb:disabled{opacity:0.7;cursor:not-allowed;}
        .dp{background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:6px 14px;font-family:'Sora',sans-serif;font-size:12px;color:rgba(255,255,255,0.5);cursor:pointer;transition:all 0.2s;}
        .dp:hover{background:rgba(255,255,255,0.1);color:white;border-color:rgba(255,255,255,0.25);}
      `}</style>
      {floatingItems.map((item,i) => (
        <div key={i} style={{ position:"absolute",fontSize:20+(i%3)*8,left:`${(i*8.3)%100}%`,animation:`floatFood ${10+i*1.5}s linear ${i*0.8}s infinite`,pointerEvents:"none",userSelect:"none",zIndex:0 }}>{item}</div>
      ))}
      <div style={{ position:"absolute",width:400,height:400,borderRadius:"50%",background:"radial-gradient(circle,rgba(251,113,133,0.12) 0%,transparent 70%)",top:"10%",left:"5%",pointerEvents:"none" }} />
      <div style={{ position:"absolute",width:300,height:300,borderRadius:"50%",background:"radial-gradient(circle,rgba(124,58,237,0.12) 0%,transparent 70%)",bottom:"10%",right:"8%",pointerEvents:"none" }} />

      <div style={{ position:"relative",zIndex:10,width:"100%",maxWidth:420,margin:"0 20px",animation:"fadeUp 0.6s ease both" }}>
        <div style={{ textAlign:"center",marginBottom:28 }}>
          <div style={{ fontSize:40,marginBottom:8 }}>🍽️</div>
          <div style={{ fontSize:28,fontWeight:800,background:"linear-gradient(135deg,#fb7185,#f43f5e)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent" }}>MenuMatrix</div>
          <div style={{ fontSize:11,color:"rgba(255,255,255,0.35)",letterSpacing:3,fontWeight:600,marginTop:2 }}>FOOD & FLAVOURS</div>
        </div>
        <div style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:24,padding:32,backdropFilter:"blur(20px)" }}>
          <div style={{ display:"flex",gap:6,background:"rgba(255,255,255,0.05)",borderRadius:12,padding:5,marginBottom:28 }}>
            {["login","signup"].map(t => (
              <button key={t} className="tb" onClick={()=>{setTab(t);setError("");}} style={{ background:tab===t?"linear-gradient(135deg,#fb7185,#f43f5e)":"transparent",color:tab===t?"white":"rgba(255,255,255,0.4)" }}>
                {t==="login"?"Sign In":"Sign Up"}
              </button>
            ))}
          </div>

          {tab==="login" ? (
            <div style={{ display:"flex",flexDirection:"column",gap:14 }}>
              <div>
                <label style={{ fontSize:12,color:"rgba(255,255,255,0.45)",fontWeight:600,display:"block",marginBottom:6,letterSpacing:0.5 }}>EMAIL ADDRESS</label>
                <input className="li" type="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()} />
              </div>
              <div>
                <label style={{ fontSize:12,color:"rgba(255,255,255,0.45)",fontWeight:600,display:"block",marginBottom:6,letterSpacing:0.5 }}>PASSWORD</label>
                <div style={{ position:"relative" }}>
                  <input className="li" type={showPass?"text":"password"} placeholder="Enter password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()} style={{ paddingRight:48 }} />
                  <button onClick={()=>setShowPass(!showPass)} style={{ position:"absolute",right:14,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"rgba(255,255,255,0.4)",fontSize:16 }}>{showPass?"🙈":"👁️"}</button>
                </div>
              </div>
              {error && <div style={{ background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:10,padding:"10px 14px",fontSize:12,color:"#fca5a5" }}>⚠️ {error}</div>}
              <button className="lb" onClick={handleLogin} disabled={loading} style={{ background:"linear-gradient(135deg,#fb7185,#f43f5e)",color:"white",marginTop:4 }}>
                {loading?"Signing in...":"Sign In →"}
              </button>
            </div>
          ) : (
            <div style={{ display:"flex",flexDirection:"column",gap:14 }}>
              <div>
                <label style={{ fontSize:12,color:"rgba(255,255,255,0.45)",fontWeight:600,display:"block",marginBottom:6,letterSpacing:0.5 }}>YOUR NAME</label>
                <input className="li" type="text" placeholder="John Doe" value={name} onChange={e=>setName(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize:12,color:"rgba(255,255,255,0.45)",fontWeight:600,display:"block",marginBottom:6,letterSpacing:0.5 }}>EMAIL ADDRESS</label>
                <input className="li" type="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize:12,color:"rgba(255,255,255,0.45)",fontWeight:600,display:"block",marginBottom:6,letterSpacing:0.5 }}>PASSWORD</label>
                <div style={{ position:"relative" }}>
                  <input className="li" type={showPass?"text":"password"} placeholder="Min 4 characters" value={password} onChange={e=>setPassword(e.target.value)} style={{ paddingRight:48 }} />
                  <button onClick={()=>setShowPass(!showPass)} style={{ position:"absolute",right:14,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"rgba(255,255,255,0.4)",fontSize:16 }}>{showPass?"🙈":"👁️"}</button>
                </div>
              </div>
              {error && <div style={{ background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:10,padding:"10px 14px",fontSize:12,color:"#fca5a5" }}>⚠️ {error}</div>}
              <button className="lb" onClick={handleSignup} disabled={loading} style={{ background:"linear-gradient(135deg,#fb7185,#f43f5e)",color:"white",marginTop:4 }}>
                {loading?"Creating account...":"Create Account →"}
              </button>
            </div>
          )}

          <div style={{ display:"flex",alignItems:"center",gap:12,margin:"20px 0" }}>
            <div style={{ flex:1,height:1,background:"rgba(255,255,255,0.08)" }} />
            <span style={{ fontSize:11,color:"rgba(255,255,255,0.25)",fontWeight:600 }}>OR</span>
            <div style={{ flex:1,height:1,background:"rgba(255,255,255,0.08)" }} />
          </div>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:11,color:"rgba(255,255,255,0.3)",marginBottom:10,fontWeight:600,letterSpacing:0.5 }}>QUICK DEMO ACCESS</div>
            <div style={{ display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap",marginBottom:10 }}>
              {[{email:"admin@menumatrix.com",password:"admin123",label:"👑 Admin"},{email:"user@menumatrix.com",password:"user123",label:"🍴 Food Lover"},{email:"demo@demo.com",password:"demo",label:"🚀 Demo"}].map(u => (
                <button key={u.email} className="dp" onClick={()=>handleDemo(u.email,u.password)} disabled={loading}>
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN MENU APP ────────────────────────────────────────────────────────────
function MenuApp({ user, onLogout, onViewOrders, onViewFavourites }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [cart, setCart] = useState({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [sortBy, setSortBy] = useState("default");
  const [showCart, setShowCart] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [toast, setToast] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [favIds, setFavIds] = useState([]);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState(null);

  const COUPONS = { "WELCOME10":10, "SAVE20":20, "FIRSTORDER":15 };

  useEffect(() => {
    dbGetFavs(user.id||user.email).then(setFavIds);
  }, [user]);

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2000); };

  const toggleFav = async (id, name) => {
    const userId = user.id||user.email;
    const isFav = favIds.includes(id);
    const updated = isFav ? favIds.filter(f=>f!==id) : [...favIds, id];
    setFavIds(updated);
    await dbSaveFavs(userId, updated);
    showToast(isFav ? `Removed ${name} from favourites` : `❤️ Added ${name} to favourites`);
  };

  const applyCoupon = () => {
    const code = coupon.trim().toUpperCase();
    if (COUPONS[code]) {
      setDiscount(COUPONS[code]);
      setCouponMsg({ type:"success", msg:`🎉 ${code} applied! ${COUPONS[code]}% off` });
    } else {
      setDiscount(0);
      setCouponMsg({ type:"error", msg:"Invalid coupon code" });
    }
  };

  let filtered = menuItems.filter(item => {
    const matchCat = activeCategory==="All" || item.category===activeCategory;
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase()) || item.desc.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter==="All" || (filter==="Veg"?item.type===VEG:item.type===NONVEG);
    return matchCat && matchSearch && matchFilter;
  });
  if (sortBy==="price-asc") filtered = [...filtered].sort((a,b)=>a.price-b.price);
  if (sortBy==="price-desc") filtered = [...filtered].sort((a,b)=>b.price-a.price);
  if (sortBy==="rating") filtered = [...filtered].sort((a,b)=>b.rating-a.rating);
  if (sortBy==="popular") filtered = filtered.filter(i=>i.popular);

  const addToCart = (id, name) => { setCart(c=>({...c,[id]:(c[id]||0)+1})); showToast(`Added ${name}`); };
  const removeFromCart = (id) => setCart(c=>{ const u={...c}; if(u[id]>1) u[id]--; else delete u[id]; return u; });
  const addToCartFromFav = (id) => { setCart(c=>({...c,[id]:(c[id]||0)+1})); };

  const cartItems = Object.entries(cart).map(([id,qty]) => ({ ...menuItems.find(i=>i.id===parseInt(id)), qty }));
  const cartTotal = cartItems.reduce((s,i)=>s+i.price*i.qty,0);
  const cartCount = cartItems.reduce((s,i)=>s+i.qty,0);
  const discountAmt = Math.round(cartTotal * discount / 100);
  const finalTotal = cartTotal - discountAmt + 49 + Math.round(cartTotal*0.05);

  const grouped = {};
  filtered.forEach(item => { if(!grouped[item.category]) grouped[item.category]=[]; grouped[item.category].push(item); });

  if (showPayment) return (
    <PaymentPage user={user} cartItems={cartItems} cartTotal={cartTotal - discountAmt}
      onBack={()=>setShowPayment(false)}
      onSuccess={(order)=>{ setCart({}); setShowPayment(false); setShowCart(false); setDiscount(0); setCoupon(""); setCouponMsg(null); }} />
  );

  return (
    <div style={{ fontFamily:"'Sora','Nunito',sans-serif",background:"#0f0e13",minHeight:"100vh",color:"#f0edf6" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:5px;height:5px;}
        ::-webkit-scrollbar-track{background:#1a1825;}
        ::-webkit-scrollbar-thumb{background:#7c3aed;border-radius:3px;}
        @keyframes slideIn{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:translateX(0)}}
        @keyframes toastIn{0%{opacity:0;transform:translateY(20px)}20%{opacity:1;transform:translateY(0)}80%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-10px)}}
        @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
        .cat-btn{white-space:nowrap;padding:8px 18px;border-radius:25px;border:none;cursor:pointer;font-family:'Sora',sans-serif;font-size:13px;font-weight:600;transition:all 0.2s;}
        .add-btn{background:linear-gradient(135deg,#fb7185,#f43f5e);color:white;border:none;border-radius:8px;padding:7px 18px;font-size:13px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif;transition:all 0.2s;}
        .add-btn:hover{transform:scale(1.05);box-shadow:0 4px 16px rgba(251,113,133,0.5);}
        .qty-btn{background:#2d1b69;color:#a78bfa;border:none;width:28px;height:28px;border-radius:6px;font-size:16px;cursor:pointer;font-weight:700;display:flex;align-items:center;justify-content:center;transition:background 0.2s;}
        .qty-btn:hover{background:#4c1d95;}
        .menu-card{background:#1a1825;border-radius:16px;padding:18px;border:1px solid #2d2640;transition:all 0.25s;}
        .menu-card:hover{border-color:#fb718555;transform:translateY(-2px);box-shadow:0 8px 32px rgba(251,113,133,0.12);}
        .fav-btn{background:none;border:none;cursor:pointer;font-size:18px;padding:4px;transition:transform 0.2s;line-height:1;}
        .fav-btn:hover{transform:scale(1.3);}
        .um{position:absolute;top:52px;right:0;background:#1a1825;border:1px solid #2d2640;border-radius:14px;padding:8px;min-width:210px;z-index:300;animation:slideIn 0.2s ease;}
        .umi{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;transition:background 0.15s;font-size:14px;color:#f0edf6;border:none;background:none;font-family:'Sora',sans-serif;width:100%;text-align:left;}
        .umi:hover{background:rgba(255,255,255,0.06);}
        .cart-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:200;display:flex;justify-content:flex-end;}
        .cart-panel{background:#1a1825;width:380px;height:100vh;overflow-y:auto;padding:24px;border-left:1px solid #2d2640;animation:slideIn 0.3s ease;}
        @media(max-width:600px){.cart-panel{width:100vw;}}
      `}</style>

      {toast && <div style={{ position:"fixed",bottom:90,left:"50%",transform:"translateX(-50%)",background:"linear-gradient(135deg,#fb7185,#f43f5e)",borderRadius:30,padding:"10px 20px",fontSize:13,fontWeight:700,zIndex:500,whiteSpace:"nowrap",animation:"toastIn 2s ease forwards" }}>✓ {toast}</div>}

      {/* Header */}
      <header style={{ background:"linear-gradient(135deg,#1a0533 0%,#0f0e13 60%)",borderBottom:"1px solid #2d2640",position:"sticky",top:0,zIndex:100,padding:"0 20px" }}>
        <div style={{ maxWidth:1100,margin:"0 auto",display:"flex",alignItems:"center",justifyContent:"space-between",height:64 }}>
          <div style={{ display:"flex",alignItems:"center",gap:10 }}>
            <span style={{ fontSize:26 }}>🍽️</span>
            <div>
              <div style={{ fontSize:18,fontWeight:800,background:"linear-gradient(90deg,#fb7185,#f43f5e)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent" }}>MenuMatrix</div>
              <div style={{ fontSize:9,color:"#6b7280",letterSpacing:2,fontWeight:600 }}>FOOD & FLAVOURS</div>
            </div>
          </div>
          <div style={{ flex:1,maxWidth:360,margin:"0 16px" }}>
            <div style={{ display:"flex",alignItems:"center",background:"#0f0e13",border:"1px solid #2d2640",borderRadius:12,padding:"8px 14px",gap:8 }}>
              <span style={{ fontSize:15 }}>🔍</span>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search dishes or descriptions..."
                style={{ background:"none",border:"none",outline:"none",color:"#f0edf6",flex:1,fontFamily:"'Sora',sans-serif",fontSize:13 }} />
              {search && <button onClick={()=>setSearch("")} style={{ background:"none",border:"none",color:"#6b7280",cursor:"pointer",fontSize:14 }}>✕</button>}
            </div>
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:10 }}>
            {/* Favourites badge */}
            <button onClick={onViewFavourites} style={{ position:"relative",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:12,padding:"9px 13px",color:"white",cursor:"pointer",fontSize:18,display:"flex",alignItems:"center" }}>
              ❤️
              {favIds.length>0 && <span style={{ position:"absolute",top:-5,right:-5,background:"#ef4444",borderRadius:"50%",width:18,height:18,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800 }}>{favIds.length}</span>}
            </button>
            <button onClick={()=>setShowCart(true)} style={{ background:"linear-gradient(135deg,#fb7185,#f43f5e)",border:"none",borderRadius:12,padding:"9px 16px",color:"white",cursor:"pointer",display:"flex",alignItems:"center",gap:7,fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:13 }}>
              🛒
              {cartCount>0 && <span style={{ background:"rgba(255,255,255,0.25)",borderRadius:"50%",width:20,height:20,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800 }}>{cartCount}</span>}
            </button>
            <div style={{ position:"relative" }}>
              <button onClick={()=>setShowUserMenu(!showUserMenu)} style={{ background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:12,padding:"8px 14px",color:"white",cursor:"pointer",display:"flex",alignItems:"center",gap:8,fontFamily:"'Sora',sans-serif",fontWeight:600,fontSize:13 }}>
                <span style={{ width:28,height:28,borderRadius:"50%",background:"linear-gradient(135deg,#fb7185,#f43f5e)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:800,flexShrink:0 }}>{user.name.charAt(0).toUpperCase()}</span>
                <span style={{ maxWidth:80,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{user.name.split(" ")[0]}</span>
                <span style={{ fontSize:10,opacity:0.5 }}>▼</span>
              </button>
              {showUserMenu && (
                <div className="um">
                  <div style={{ padding:"8px 14px 10px",borderBottom:"1px solid #2d2640",marginBottom:4 }}>
                    <div style={{ fontWeight:700,fontSize:14 }}>{user.name}</div>
                    <div style={{ fontSize:11,color:"#6b7280",marginTop:2 }}>{user.email}</div>
                  </div>
                  <button className="umi"><span>👤</span> My Profile</button>
                  <button className="umi" onClick={()=>{setShowUserMenu(false);onViewOrders();}}><span>📦</span> My Orders</button>
                  <button className="umi" onClick={()=>{setShowUserMenu(false);onViewFavourites();}}><span>❤️</span> Favourites {favIds.length>0&&<span style={{ marginLeft:"auto",background:"rgba(239,68,68,0.2)",color:"#ef4444",borderRadius:10,padding:"2px 8px",fontSize:11,fontWeight:700 }}>{favIds.length}</span>}</button>
                  <div style={{ height:1,background:"#2d2640",margin:"4px 0" }} />
                  <button className="umi" onClick={onLogout} style={{ color:"#fb7185" }}><span>🚪</span> Sign Out</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {showUserMenu && <div style={{ position:"fixed",inset:0,zIndex:99 }} onClick={()=>setShowUserMenu(false)} />}

      {/* Filters */}
      <div style={{ background:"linear-gradient(135deg,#1a0533,#0d0b1e)",padding:"16px 20px 14px",borderBottom:"1px solid #2d2640" }}>
        <div style={{ maxWidth:1100,margin:"0 auto" }}>
          <div style={{ marginBottom:12,fontSize:13,color:"rgba(255,255,255,0.4)" }}>
            👋 Welcome back, <strong style={{ color:"#fb7185" }}>{user.name}</strong>! What are you craving today?
          </div>
          <div style={{ display:"flex",gap:10,marginBottom:12,flexWrap:"wrap",alignItems:"center" }}>
            {["All","Veg","Non-Veg"].map(f => (
              <button key={f} onClick={()=>setFilter(f)} style={{ border:`1.5px solid ${filter===f?(f==="Veg"?"#22c55e":f==="Non-Veg"?"#ef4444":"#fb7185"):"#2d2640"}`,borderRadius:20,padding:"6px 16px",fontSize:12,fontWeight:700,cursor:"pointer",background:filter===f?(f==="Veg"?"#052e1622":f==="Non-Veg"?"#450a0a22":"#2d1b6922"):"transparent",color:filter===f?(f==="Veg"?"#22c55e":f==="Non-Veg"?"#ef4444":"#fb7185"):"#6b7280",fontFamily:"'Sora',sans-serif" }}>
                {f==="Veg"?"🟢 Veg Only":f==="Non-Veg"?"🔴 Non-Veg":"✨ All Items"}
              </button>
            ))}
            {/* Sort */}
            <select value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{ background:"#1a1825",border:"1px solid #2d2640",borderRadius:20,padding:"6px 14px",fontSize:12,fontWeight:600,color:"#9ca3af",fontFamily:"'Sora',sans-serif",cursor:"pointer",outline:"none" }}>
              <option value="default">Sort: Default</option>
              <option value="rating">★ Top Rated</option>
              <option value="popular">🔥 Bestsellers</option>
              <option value="price-asc">₹ Price: Low to High</option>
              <option value="price-desc">₹ Price: High to Low</option>
            </select>
            <div style={{ marginLeft:"auto",color:"#6b7280",fontSize:13,display:"flex",alignItems:"center" }}>
              <span style={{ color:"#fb7185",fontWeight:700 }}>{filtered.length}</span>&nbsp;items
            </div>
          </div>
          <div style={{ display:"flex",gap:8,overflowX:"auto",paddingBottom:2 }}>
            {categories.map(cat => (
              <button key={cat} className="cat-btn" onClick={()=>setActiveCategory(cat)} style={{ background:activeCategory===cat?"linear-gradient(135deg,#fb7185,#f43f5e)":"#1a1825",color:activeCategory===cat?"white":"#9ca3af",border:activeCategory===cat?"none":"1px solid #2d2640" }}>
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Grid */}
      <main style={{ maxWidth:1100,margin:"0 auto",padding:"24px 20px" }}>
        {Object.keys(grouped).length===0 ? (
          <div style={{ textAlign:"center",padding:"80px 20px",color:"#6b7280" }}>
            <div style={{ fontSize:48,marginBottom:16 }}>🍽️</div>
            <div style={{ fontSize:18,fontWeight:600 }}>No dishes found</div>
            <div style={{ fontSize:14,marginTop:8 }}>Try adjusting your search or filters</div>
          </div>
        ) : Object.entries(grouped).map(([category,items]) => (
          <section key={category} style={{ marginBottom:40 }}>
            <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:18 }}>
              <h2 style={{ fontSize:20,fontWeight:800,color:"#f0edf6" }}>{category}</h2>
              <div style={{ flex:1,height:1,background:"linear-gradient(90deg,#2d2640,transparent)" }} />
              <span style={{ fontSize:12,color:"#6b7280",fontWeight:600 }}>{items.length} items</span>
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:16 }}>
              {items.map(item => (
                <div key={item.id} className="menu-card">
                  <div style={{ display:"flex",gap:14 }}>
                    <div style={{ width:76,height:76,borderRadius:12,background:"linear-gradient(135deg,#2d1b69,#1e1b4b)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:34,flexShrink:0 }}>{item.image}</div>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ display:"flex",alignItems:"flex-start",gap:6,marginBottom:4 }}>
                        {item.type===VEG?<VegSymbol/>:<NonVegSymbol/>}
                        {item.popular&&<span style={{ background:"linear-gradient(90deg,#f59e0b,#ef4444)",color:"white",fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:20,letterSpacing:0.5 }}>BESTSELLER</span>}
                        {/* Fav button */}
                        <button className="fav-btn" style={{ marginLeft:"auto" }} onClick={()=>toggleFav(item.id,item.name)} title={favIds.includes(item.id)?"Remove from favourites":"Add to favourites"}>
                          {favIds.includes(item.id)?"❤️":"🤍"}
                        </button>
                      </div>
                      <div style={{ fontWeight:700,fontSize:14,color:"#f0edf6",marginBottom:3,lineHeight:1.3 }}>{item.name}</div>
                      <div style={{ fontSize:11,color:"#6b7280",lineHeight:1.4,marginBottom:7,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden" }}>{item.desc}</div>
                      <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                        <span style={{ color:"#f59e0b",fontWeight:700,fontSize:12 }}>★ {item.rating}</span>
                        <span style={{ fontSize:11,color:"#6b7280" }}>🔥 <span style={{ color:"#f59e0b",fontWeight:600 }}>{item.calories}</span> kcal</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:14,paddingTop:12,borderTop:"1px solid #2d2640" }}>
                    <div style={{ fontSize:17,fontWeight:800,color:"#fb7185" }}>₹{item.price}</div>
                    {cart[item.id] ? (
                      <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                        <button className="qty-btn" onClick={()=>removeFromCart(item.id)}>−</button>
                        <span style={{ fontWeight:700,fontSize:15,minWidth:20,textAlign:"center" }}>{cart[item.id]}</span>
                        <button className="qty-btn" onClick={()=>addToCart(item.id,item.name)}>+</button>
                      </div>
                    ) : (
                      <button className="add-btn" onClick={()=>addToCart(item.id,item.name)}>+ ADD</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>

      {/* Floating cart bar */}
      {cartCount>0 && !showCart && (
        <div onClick={()=>setShowCart(true)} style={{ position:"fixed",bottom:24,left:"50%",transform:"translateX(-50%)",background:"linear-gradient(135deg,#fb7185,#f43f5e)",borderRadius:16,padding:"14px 28px",display:"flex",alignItems:"center",gap:16,cursor:"pointer",zIndex:150,boxShadow:"0 8px 32px rgba(251,113,133,0.5)",minWidth:300,animation:"pulse 2s ease infinite" }}>
          <span style={{ background:"rgba(255,255,255,0.2)",borderRadius:8,padding:"4px 10px",fontWeight:800,fontSize:14 }}>{cartCount} items</span>
          <span style={{ flex:1,fontWeight:700,fontSize:15 }}>View Cart</span>
          <span style={{ fontWeight:800,fontSize:16 }}>₹{cartTotal}</span>
          <span>→</span>
        </div>
      )}

      {/* Cart Panel */}
      {showCart && (
        <div className="cart-overlay" onClick={()=>setShowCart(false)}>
          <div className="cart-panel" onClick={e=>e.stopPropagation()}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24 }}>
              <h2 style={{ fontSize:20,fontWeight:800 }}>🛒 Your Cart</h2>
              <button onClick={()=>setShowCart(false)} style={{ background:"#2d2640",border:"none",color:"#f0edf6",width:32,height:32,borderRadius:8,cursor:"pointer",fontSize:16 }}>✕</button>
            </div>
            {cartItems.length===0 ? (
              <div style={{ textAlign:"center",padding:"60px 0",color:"#6b7280" }}>
                <div style={{ fontSize:48,marginBottom:12 }}>🛒</div>
                <div style={{ fontWeight:600 }}>Your cart is empty</div>
                <div style={{ fontSize:13,marginTop:8 }}>Add some delicious items!</div>
              </div>
            ) : (
              <>
                <div style={{ display:"flex",flexDirection:"column",gap:12,marginBottom:20 }}>
                  {cartItems.map(item => (
                    <div key={item.id} style={{ background:"#0f0e13",borderRadius:12,padding:14,border:"1px solid #2d2640" }}>
                      <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:8 }}>
                        {item.type===VEG?<VegSymbol/>:<NonVegSymbol/>}
                        <span style={{ fontWeight:700,fontSize:13,flex:1 }}>{item.name}</span>
                        <span style={{ color:"#fb7185",fontWeight:800 }}>₹{item.price*item.qty}</span>
                      </div>
                      <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between" }}>
                        <span style={{ fontSize:11,color:"#6b7280" }}>🔥 {item.calories*item.qty} kcal</span>
                        <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                          <button className="qty-btn" onClick={()=>removeFromCart(item.id)}>−</button>
                          <span style={{ fontWeight:700,minWidth:16,textAlign:"center" }}>{item.qty}</span>
                          <button className="qty-btn" onClick={()=>addToCart(item.id,item.name)}>+</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coupon */}
                <div style={{ background:"#0f0e13",borderRadius:12,padding:14,border:"1px solid #2d2640",marginBottom:16 }}>
                  <div style={{ fontSize:12,color:"#fb7185",fontWeight:700,marginBottom:8 }}>🎁 Apply Coupon</div>
                  <div style={{ display:"flex",gap:8 }}>
                    <input value={coupon} onChange={e=>setCoupon(e.target.value.toUpperCase())} onKeyDown={e=>e.key==="Enter"&&applyCoupon()} placeholder="WELCOME10" style={{ flex:1,background:"rgba(255,255,255,0.04)",border:"1px solid #2d2640",borderRadius:8,padding:"9px 12px",color:"#f0edf6",fontFamily:"'Sora',sans-serif",fontSize:12,outline:"none" }} />
                    <button onClick={applyCoupon} style={{ background:"linear-gradient(135deg,#fb7185,#f43f5e)",border:"none",borderRadius:8,padding:"9px 14px",color:"white",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Sora',sans-serif",whiteSpace:"nowrap" }}>Apply</button>
                  </div>
                  {couponMsg && <div style={{ marginTop:8,fontSize:11,color:couponMsg.type==="success"?"#86efac":"#fca5a5" }}>{couponMsg.msg}</div>}
                  {!couponMsg && <div style={{ marginTop:6,fontSize:10,color:"#6b7280" }}>Try: WELCOME10 · SAVE20 · FIRSTORDER</div>}
                </div>

                {/* Bill */}
                <div style={{ background:"#0f0e13",borderRadius:12,padding:16,border:"1px solid #2d2640",marginBottom:20 }}>
                  <div style={{ fontWeight:700,marginBottom:12,color:"#fb7185" }}>Bill Details</div>
                  {[["Item Total",`₹${cartTotal}`],discountAmt>0?["Discount",`−₹${discountAmt}`]:null,["Delivery Fee","₹49"],["Taxes & Charges",`₹${Math.round(cartTotal*0.05)}`]].filter(Boolean).map(([l,v])=>(
                    <div key={l} style={{ display:"flex",justifyContent:"space-between",fontSize:13,color:l==="Discount"?"#86efac":"#9ca3af",marginBottom:8 }}>
                      <span>{l}</span><span>{v}</span>
                    </div>
                  ))}
                  <div style={{ borderTop:"1px solid #2d2640",marginTop:10,paddingTop:10,display:"flex",justifyContent:"space-between",fontWeight:800,fontSize:16 }}>
                    <span>Total</span><span style={{ color:"#fb7185" }}>₹{finalTotal}</span>
                  </div>
                  <div style={{ textAlign:"center",fontSize:11,color:"#22c55e",marginTop:8 }}>
                    🔥 {cartItems.reduce((s,i)=>s+i.calories*i.qty,0)} total calories
                  </div>
                </div>
                <button style={{ width:"100%",background:"linear-gradient(135deg,#fb7185,#f43f5e)",border:"none",borderRadius:12,padding:16,color:"white",fontSize:15,fontWeight:800,cursor:"pointer",fontFamily:"'Sora',sans-serif" }} onClick={()=>{ setShowCart(false); setShowPayment(true); }}>
                  Proceed to Checkout →
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("menu");
  const [booted, setBooted] = useState(false);
  const [cartAddQueue, setCartAddQueue] = useState([]);

  useEffect(() => {
    (async () => {
      await dbSeedIfEmpty();
      const session = await dbGetSession();
      if (session) setUser(session);
      setBooted(false);
      setBooted(true);
    })();
  }, []);

  const handleLogin = (u) => { setUser(u); setPage("menu"); };
  const handleLogout = async () => { await dbClearSession(); setUser(null); setPage("menu"); };

  if (!booted) return (
    <div style={{ minHeight:"100vh",background:"#0a0a0f",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif",color:"#fb7185" }}>
      <div style={{ fontSize:40,marginBottom:12 }}>🍽️</div>
      <div style={{ fontSize:18,fontWeight:700 }}>Loading MenuMatrix...</div>
      <div style={{ fontSize:12,color:"#6b7280",marginTop:8 }}>Preparing your flavours</div>
    </div>
  );

  if (!user) return <LoginPage onLogin={handleLogin} />;
  if (page==="orders") return <OrdersPage user={user} onBack={()=>setPage("menu")} />;
  if (page==="favourites") return <FavouritesPage user={user} onBack={()=>setPage("menu")} onAddToCart={()=>{}} />;
  return <MenuApp user={user} onLogout={handleLogout} onViewOrders={()=>setPage("orders")} onViewFavourites={()=>setPage("favourites")} />;
}
