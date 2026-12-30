const SPRITE_IDLE = [
    "....HHHH....",
    "...HHHHHH...",
    "...HSSSSHH..",
    "...SESEES...",
    "...SSSSSS...",
    "....SSSS....",
    "...TTBBTT...",
    "..TTTTTBTT..",
    "..S.TTTT.S..",
    "..S.TBBT.S..",
    "....PPPP....",
    "....PPPP....",
    "...PP..PP...",
    "...PP..PP...",
    "...FF..FF...",
    "..FFF..FFF.."
];

const SPRITE_WALK = [
    "....HHHH....",
    "...HHHHHH...",
    "...HSSSSHH..",
    "...SESEES...",
    "...SSSSSS...",
    "....SSSS....",
    "..TTTBBTT...",
    ".TTTTTTBTT..",
    "..S.TTTT.S..",
    "....TBBT.S..",
    "....PPPP....",
    "...PP..PP...",
    "..PP....PP..",
    "..FF....FF..",
    ".FFF....FFF.",
    "............"
];

function obtenerPaletaPorNivel(nivel) {
    if (nivel === 1) {
        return { H: "#5c3d2e", S: "#f1c27d", E: "#1f2937", T: "#6b7280", B: "#4b5563", P: "#374151", F: "#2b2118" };
    }
    if (nivel === 2) {
        return { H: "#4a3222", S: "#f1c27d", E: "#111827", T: "#3b82f6", B: "#1d4ed8", P: "#1e293b", F: "#3f2e21" };
    }
    if (nivel === 3) {
        return { H: "#3b2314", S: "#f1c27d", E: "#111827", T: "#10b981", B: "#d97706", P: "#1f2937", F: "#451a03" };
    }
    if (nivel === 4) {
        return { H: "#2c1810", S: "#f1c27d", E: "#111827", T: "#7c3aed", B: "#fbbf24", P: "#111827", F: "#78350f" };
    }
    return { H: "#fbbf24", S: "#f1c27d", E: "#111827", T: "#1e1b4b", B: "#ffd166", P: "#0f172a", F: "#b45309" };
}


function sprite(c, m, x, y, e, pal, izq) {
    m.forEach((fila, f) => [...fila].forEach((l, k) => {
        if (l === ".") return;
        c.fillStyle = pal[l];
        c.fillRect(Math.round(x + (izq ? fila.length - 1 - k : k) * e), Math.round(y + f * e), e, e);
    }));
}

const CLAVE = "progresoJuegoRiqueza";
const LIMITES = [0, 100, 300, 650, 1100];
const RANGOS = ["En la ruina", "Saliendo del bache", "Emprendedor novato", "Comerciante estable", "Magnate"];
const TRABAJOS = [
    // icono, nombre, pago, XP, energía, segundos, nivel
    ["🥫", "Juntar latas", 15, 10, 10, 2, 1],
    ["🚗", "Lavar el carro del vecino", 50, 20, 20, 4, 1],
    ["📦", "Hacer mandados", 120, 40, 25, 5, 2],
    ["🌮", "Vender en el tianguis", 350, 80, 35, 7, 3],
    ["🏪", "Atender tu puesto", 900, 160, 45, 10, 4]
];
const COMPRAS = [
    // id, pestaña, icono, nombre, efecto, costo, incremento, valor
    ["alcancia", "negocios", "🍬", "Revender dulces", "+$2 cada segundo", 200, 1.6, 2],
    ["carrito", "negocios", "🛒", "Carrito de botanas", "+$10 cada segundo", 800, 1.65, 10],
    ["cafe", "mejoras", "☕", "Taza de café", "+30 de energía ahora", 20, 1, 30],
    ["tenis", "mejoras", "👟", "Tenis cómodos", "+20% de pago en trabajos", 100, 1.8, .2],
    ["cama", "mejoras", "🛏️", "Colchón decente", "+25 de energía máxima", 150, 1.7, 25]
];
const nuevo = () => ({ dinero: 0, xp: 0, nivel: 1, misionesCompletadas: 0, energia: 100, energiaMax: 100, ingresoPasivo: 0, multiplicador: 1, mejorasCompradas: {} });
let juego = nuevo();
try {
    juego = { ...juego, ...JSON.parse(localStorage.getItem(CLAVE)) };
} catch (e) {}
if (!Number.isFinite(juego.xp)) juego.xp = 0;

const $ = id => document.getElementById(id);
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(juego)); } catch (e) {} };
const decir = t => $("mensaje").textContent = t;
const costo = c => Math.floor(c[5] * Math.pow(c[6], juego.mejorasCompradas[c[0]] || 0));
const activos = {};
let descanso = 0, personajeX = 150, destinoX = 150;

function fila(padre, icono, nombre, accion) {
    const d = document.createElement("div");
    d.className = "fila";
    d.innerHTML = `<span class="icono">${icono}</span><div><h3>${nombre}</h3><p></p></div><button></button><div class="avance" hidden><i></i></div>`;
    $(padre).appendChild(d);
    const r = { p: d.querySelector("p"), b: d.querySelector("button"), a: d.querySelector(".avance") };
    r.b.onclick = accion;
    return r;
}

// Las filas se crean una sola vez; después solo se actualizan
const filasT = TRABAJOS.map((t, i) => fila("trabajos", t[0], t[1], () => {
    if (activos[i] !== undefined || juego.energia < t[4]) return;
    abrirMinijuego(i);
}));
const filasC = COMPRAS.map(c => fila(c[1], c[2], c[3], () => {
    const precio = costo(c);
    if (juego.dinero < precio) return;
    juego.dinero -= precio;
    if (c[0] === "cafe") juego.energia = Math.min(juego.energiaMax, juego.energia + c[7]);
    else {
        juego.mejorasCompradas[c[0]] = (juego.mejorasCompradas[c[0]] || 0) + 1;
        if (c[1] === "negocios") juego.ingresoPasivo += c[7];
        if (c[0] === "tenis") juego.multiplicador += c[7];
        if (c[0] === "cama") { juego.energiaMax += c[7]; juego.energia += c[7]; }
    }
    decir(`Compraste: ${c[3]}.`);
    guardar();
    pintar();
}));

function pintar() {
    const n = juego.nivel = LIMITES.filter(l => juego.xp >= l).length;
    $("dinero").textContent = Math.floor(juego.dinero);
    $("pasivo").textContent = juego.ingresoPasivo ? `+$${juego.ingresoPasivo}/seg` : "";
    $("t-energia").textContent = `Energía ${Math.floor(juego.energia)} / ${juego.energiaMax}`;
    $("b-energia").style.width = `${juego.energia / juego.energiaMax * 100}%`;
    $("t-xp").textContent = n < 5 ? `Nivel ${n}: ${juego.xp} / ${LIMITES[n]} XP` : "Nivel 5: Magnate";
    $("b-xp").style.width = n < 5 ? `${(juego.xp - LIMITES[n - 1]) / (LIMITES[n] - LIMITES[n - 1]) * 100}%` : "100%";

    TRABAJOS.forEach((t, i) => {
        const r = filasT[i], cerrado = n < t[6], curso = activos[i] !== undefined;
        r.p.textContent = `$${Math.floor(t[2] * juego.multiplicador)}, ${t[3]} XP, ${t[4]} de energía, ${t[5]} s`;
        r.b.textContent = cerrado ? `Nivel ${t[6]}` : curso ? "Trabajando" : juego.energia < t[4] ? "Sin energía" : "Trabajar";
        r.b.disabled = cerrado || curso || juego.energia < t[4];
        r.a.hidden = !curso;
        if (curso) r.a.firstChild.style.width = `${activos[i] / t[5] * 100}%`;
    });
    COMPRAS.forEach((c, i) => {
        const tiene = juego.mejorasCompradas[c[0]] || 0;
        filasC[i].p.textContent = c[4] + (tiene ? `. Tienes ${tiene}` : "");
        filasC[i].b.textContent = `$${costo(c)}`;
        filasC[i].b.disabled = juego.dinero < costo(c);
    });

    const meta = COMPRAS.filter(c => c[0] !== "cafe").sort((a, b) => costo(a) - costo(b))[0];
    const falta = Math.ceil(costo(meta) - juego.dinero);
    $("meta").textContent = falta > 0 ? `Meta: ${meta[3]}. Te faltan $${falta}.` : `Ya te alcanza para: ${meta[3]}.`;
    $("descansar").disabled = descanso > 0 || juego.energia >= juego.energiaMax;
    $("descansar").textContent = descanso > 0 ? `Espera ${Math.ceil(descanso)} s` : "Descansar";
}

$("descansar").onclick = () => {
    juego.energia = Math.min(juego.energiaMax, juego.energia + 20);
    descanso = 15;
    decir("Descansaste y recuperaste 20 de energía.");
    pintar();
};
$("reiniciar").onclick = e => {
    if (e.target.dataset.seguro) {
        try { localStorage.removeItem(CLAVE); } catch (err) {}
        juego = nuevo();
        location.reload();
    } else {
        e.target.dataset.seguro = 1;
        e.target.textContent = "Toca otra vez para borrar todo";
    }
};

// La casa cambia con el nivel
function casa(c, n) {
    const r = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    if (n === 1) { r("#a9773f", 24, 135, 70, 30); r("#8a5d2d", 18, 128, 50, 9); r("#3b2a18", 40, 145, 22, 20); return; }
    const alto = [0, 0, 50, 68, 92, 118][n], ancho = 60 + n * 8, y = 165 - alto;
    r(["", "", "#8d99ae", "#c8553d", "#f2a65a", "#fff1c1"][n], 16, y, ancho, alto);
    r(n === 5 ? "#ffc83d" : "#5b3a55", 10, y - 10, ancho + 12, 12);
    for (let v = y + 12; v < 130; v += 28)
        for (let x = 26; x < ancho; x += 28) r("#2ed3c6", x, v, 14, 14);
    r("#3b2a18", 16 + ancho / 2 - 9, 137, 18, 28);
}

const cc = $("ciudad").getContext("2d");
function dibujarCiudad(ms) {
    const n = juego.nivel;
    cc.fillStyle = ["#57537a", "#5b6fb0", "#4aa8d8", "#ff9e7a", "#3a2d73"][n - 1];
    cc.fillRect(0, 0, 360, 165);
    cc.fillStyle = "#ffc83d";
    cc.fillRect(300, 22, 26, 26);
    cc.fillStyle = n < 3 ? "#6c584c" : "#3f8f5f";
    cc.fillRect(0, 165, 360, 35);
    casa(cc, n);
    const camina = Math.abs(destinoX - personajeX) > 3;
    if (camina) personajeX += Math.sign(destinoX - personajeX) * 2;
    sprite(cc, camina && Math.floor(ms / 130) % 2 ? SPRITE_WALK : SPRITE_IDLE, personajeX, 122, 3, obtenerPaletaPorNivel(n), destinoX < personajeX);
    cc.fillStyle = "#fff8ea";
    cc.font = "16px 'Pixelify Sans', monospace";
    cc.fillText(RANGOS[n - 1], 10, 22);
}

// ---------- Survivor ----------
const bc = $("batalla").getContext("2d");
const teclas = {};
let s = null, arrastre = null;
const PODERES = [
    ["Más daño", () => s.dano += 8],
    ["Disparo más rápido", () => s.cadencia *= .82],
    ["Un proyectil extra", () => s.multi++],
    ["Imán más grande", () => s.iman += 45],
    ["Curarte 40 de salud", () => s.hp = Math.min(100, s.hp + 40)],
    ["Correr más", () => s.vel += .4]
];
function capa(titulo, botones) {
    const d = $("capa");
    d.hidden = false;
    d.innerHTML = `<h3>${titulo}</h3>`;
    botones.forEach(([texto, fn]) => {
        const b = document.createElement("button");
        b.textContent = texto;
        b.onclick = fn;
        d.appendChild(b);
    });
}
function empezar() {
    s = { x: 180, y: 200, hp: 100, vel: 2.6, dano: 16, cadencia: .55, multi: 1, iman: 70, kills: 0, oleada: 1, botin: 0, sale: 0, tiro: 0, pausa: false, malos: [], balas: [], monedas: [] };
    $("capa").hidden = true;
}
capa("Sobrevive y junta monedas para tu negocio", [["Jugar", empezar]]);

function survivor(dt, ms) {
    if (!s) return;
    const paso = dt * 60;
    if (!s.pausa) {
        let dx = (teclas.d || teclas.arrowright ? 1 : 0) - (teclas.a || teclas.arrowleft ? 1 : 0);
        let dy = (teclas.s || teclas.arrowdown ? 1 : 0) - (teclas.w || teclas.arrowup ? 1 : 0);
        if (arrastre) { dx = arrastre.dx; dy = arrastre.dy; }
        const largo = Math.hypot(dx, dy);
        if (largo > (arrastre ? 8 : 0)) {
            s.x = Math.max(18, Math.min(342, s.x + dx / largo * s.vel * paso));
            s.y = Math.max(24, Math.min(376, s.y + dy / largo * s.vel * paso));
        }
        s.sale += dt;
        if (s.sale > Math.max(.4, 1.3 - s.oleada * .08)) {
            s.sale = 0;
            const lado = Math.random() < .5;
            s.malos.push({ x: lado ? (Math.random() < .5 ? -10 : 370) : Math.random() * 360, y: lado ? Math.random() * 400 : (Math.random() < .5 ? -10 : 410), hp: 14 + s.oleada * 10 });
        }
        s.tiro += dt;
        if (s.tiro > s.cadencia && s.malos.length) {
            s.tiro = 0;
            const m = s.malos.reduce((a, b) => Math.hypot(a.x - s.x, a.y - s.y) < Math.hypot(b.x - s.x, b.y - s.y) ? a : b);
            const ang = Math.atan2(m.y - s.y, m.x - s.x);
            for (let i = 0; i < s.multi; i++) {
                const a = ang + (i - (s.multi - 1) / 2) * .18;
                s.balas.push({ x: s.x, y: s.y, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, vida: 1 });
            }
        }
        for (const b of s.balas) {
            b.x += b.vx * paso; b.y += b.vy * paso; b.vida -= dt;
            const m = s.malos.find(m => m.hp > 0 && Math.hypot(m.x - b.x, m.y - b.y) < 16);
            if (!m) continue;
            b.vida = 0;
            m.hp -= s.dano;
            if (m.hp <= 0) { s.kills++; s.monedas.push({ x: m.x, y: m.y, v: 1 + s.oleada }); }
        }
        s.balas = s.balas.filter(b => b.vida > 0);
        s.malos = s.malos.filter(m => m.hp > 0);
        for (const m of s.malos) {
            const a = Math.atan2(s.y - m.y, s.x - m.x), v = (.9 + Math.min(1.4, s.oleada * .08)) * paso;
            m.x += Math.cos(a) * v; m.y += Math.sin(a) * v;
            if (Math.hypot(s.x - m.x, s.y - m.y) < 20) s.hp -= 18 * dt;
        }
        for (const m of s.monedas) {
            const d = Math.hypot(s.x - m.x, s.y - m.y);
            if (d < s.iman) { m.x += (s.x - m.x) / d * 5 * paso; m.y += (s.y - m.y) / d * 5 * paso; }
            if (d < 18) { m.ok = true; s.botin += m.v; juego.dinero += m.v; }
        }
        s.monedas = s.monedas.filter(m => !m.ok);
        const oleada = 1 + Math.floor(s.kills / 10);
        if (s.hp <= 0) {
            s.hp = 0; s.pausa = true; guardar();
            capa(`Te tumbaron en la oleada ${s.oleada}. Te llevas $${s.botin}.`, [["Jugar otra vez", empezar]]);
        } else if (oleada > s.oleada) {
            s.oleada = oleada; s.pausa = true; arrastre = null;
            const tres = [...PODERES].sort(() => Math.random() - .5).slice(0, 3);
            capa(`Oleada ${oleada}. Elige un poder`, tres.map(([t, f]) => [t, () => { f(); s.pausa = false; $("capa").hidden = true; }]));
        }
    }
    bc.clearRect(0, 0, 360, 400);
    const cuadro = (color, o, t) => { bc.fillStyle = color; bc.fillRect(o.x - t / 2, o.y - t / 2, t, t); };
    s.monedas.forEach(m => cuadro("#ffc83d", m, 9));
    s.malos.forEach(m => cuadro("#ff4f8b", m, 18));
    s.balas.forEach(b => cuadro("#2ed3c6", b, 7));
    sprite(bc, Math.floor(ms / 140) % 2 ? SPRITE_WALK : SPRITE_IDLE, s.x - 18, s.y - 24, 3, obtenerPaletaPorNivel(juego.nivel), false);
    $("srv-hud").textContent = `Salud ${Math.ceil(s.hp)}. Oleada ${s.oleada}. Botín $${s.botin}.`;
}

const campo = $("batalla");
campo.onpointerdown = e => { arrastre = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; campo.setPointerCapture(e.pointerId); };
campo.onpointermove = e => { if (arrastre) { arrastre.dx = e.clientX - arrastre.x; arrastre.dy = e.clientY - arrastre.y; } };
campo.onpointerup = campo.onpointercancel = () => arrastre = null;
addEventListener("keydown", e => {
    teclas[e.key.toLowerCase()] = true;
    if (!$("survivor").hidden && e.key.startsWith("Arrow")) e.preventDefault();
});
addEventListener("keyup", e => teclas[e.key.toLowerCase()] = false);
document.querySelectorAll("nav button").forEach(b => b.onclick = () => {
    document.querySelectorAll("nav button").forEach(x => x.classList.toggle("activo", x === b));
    document.querySelectorAll(".vista").forEach(v => v.hidden = v.id !== b.dataset.tab);
});

function pagar(i, puntos) {
    const t = TRABAJOS[i], previo = juego.nivel;
    const pago = Math.floor(t[2] * juego.multiplicador * (1 + puntos));
    juego.dinero += pago; juego.xp += t[3]; juego.misionesCompletadas++;
    pintar();
    decir(juego.nivel > previo ? `¡Nivel ${juego.nivel}! Ahora eres: ${RANGOS[juego.nivel - 1]}. Mira tu casa.` : `Ganaste $${pago} y ${t[3]} XP.`);
    guardar();
}

// ---------- Minijuegos ----------
const MINI = [
    ["Toca las latas antes de que se muevan", 10],
    ["Pasa el dedo sobre las manchas para limpiar el carro", 9],
    ["Entrega los paquetes en orden, del 1 al 9", 9],
    ["Dale a cada cliente lo que pide", 8],
    ["Atiende tu puesto: cobra cada pedido", 10]
];
const azar = lista => [...lista].sort(() => Math.random() - .5);

function abrirMinijuego(i) {
    const t = TRABAJOS[i], d = $("mini");
    let hechos = 0, reloj = 0;
    const meta = MINI[i][1];
    d.innerHTML = `<h3>${t[1]}</h3><p>${MINI[i][0]}</p><p class="marcador"></p><div class="tablero"></div>`;
    const zona = d.querySelector(".tablero"), marcador = d.querySelector(".marcador");
    const boton = (texto, fn) => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = texto; b.onclick = fn;
        return b;
    };
    const cobrar = puntos => {
        clearInterval(reloj);
        d.close();
        juego.energia -= t[4];
        destinoX = 130 + Math.random() * 190;
        if (puntos === null) activos[i] = 0; else pagar(i, puntos);
        pintar();
    };
    const empezar = () => {
        let quedan = 10;
        const texto = () => marcador.textContent = `${hechos} de ${meta}. Quedan ${Math.ceil(quedan)} s.`;
        const terminar = () => {
            clearInterval(reloj);
            const puntos = hechos / meta;
            zona.className = "";
            zona.replaceChildren(boton(`Cobrar (bono +${Math.round(puntos * 100)}%)`, () => cobrar(puntos)));
            d.oncancel = e => { e.preventDefault(); cobrar(puntos); };
        };
        const acierto = () => { hechos++; texto(); if (hechos >= meta) terminar(); };
        d.oncancel = e => { e.preventDefault(); terminar(); };
        zona.className = "tablero";
        zona.replaceChildren();

        if (i === 0) {
            const celdas = Array.from({ length: 9 }, () => boton("", null));
            let lata = -1;
            const mover = () => {
                if (lata >= 0) celdas[lata].textContent = "";
                lata = (lata + 1 + Math.floor(Math.random() * 8)) % 9;
                celdas[lata].textContent = "🥫";
            };
            celdas.forEach((c, k) => c.onpointerdown = () => { if (k === lata) { mover(); acierto(); } });
            zona.append(...celdas);
            mover();
        } else if (i === 1) {
            zona.append(...Array.from({ length: 9 }, () => {
                const c = boton("💩", null);
                const limpiar = () => { if (c.textContent !== "✨") { c.textContent = "✨"; acierto(); } };
                c.onclick = limpiar;
                c.dataset.mancha = 1;
                c.limpiar = limpiar;
                return c;
            }));
            zona.onpointermove = e => document.elementFromPoint(e.clientX, e.clientY)?.limpiar?.();
        } else if (i === 2) {
            zona.append(...azar([1, 2, 3, 4, 5, 6, 7, 8, 9]).map(n => boton(`📦${n}`, e => {
                if (n !== hechos + 1) { quedan -= 1; return; }
                e.target.disabled = true;
                acierto();
            })));
        } else {
            const comida = ["🌮", "🌽", "🥤", "🍉", "🍩", "🌭"].slice(0, i === 3 ? 4 : 6);
            const pedido = document.createElement("p");
            pedido.className = "pedido";
            let quiere;
            const nuevoPedido = () => {
                quiere = azar(comida.filter(c => c !== quiere))[0];
                pedido.textContent = `🙋 quiere ${quiere}`;
                zona.replaceChildren(pedido, ...azar(comida).map(c => boton(c, () => {
                    if (c !== quiere) { quedan -= 1; return; }
                    nuevoPedido();
                    acierto();
                })));
            };
            nuevoPedido();
        }
        texto();
        reloj = setInterval(() => {
            quedan -= .1;
            if (quedan <= 0) { quedan = 0; texto(); terminar(); } else texto();
        }, 100);
    };
    zona.onpointermove = null;
    zona.className = "";
    zona.replaceChildren(boton("Jugar y ganar hasta el doble", empezar), boton(`Solo trabajar (${t[5]} s, pago normal)`, () => cobrar(null)));
    d.oncancel = null;
    d.showModal();
}

let antes = 0, segundo = 0;
function ciclo(ms) {
    const dt = Math.min(.05, (ms - antes) / 1000);
    antes = ms;
    descanso = Math.max(0, descanso - dt);
    for (const i in activos) {
        const t = TRABAJOS[i];
        activos[i] += dt;
        if (activos[i] < t[5]) continue;
        delete activos[i];
        pagar(i, 0);
    }
    segundo += dt;
    if (segundo >= 1) {
        segundo = 0;
        juego.dinero += juego.ingresoPasivo;
        juego.energia = Math.min(juego.energiaMax, juego.energia + 2);
        guardar();
    }
    pintar();
    if (!$("survivor").hidden) survivor(dt, ms);
    dibujarCiudad(ms);
    requestAnimationFrame(ciclo);
}
pintar();
requestAnimationFrame(ciclo);
