
juego = {
    dinero: 0,
    xp: 0,
    nivel: 1,
    misionesCompletadas: 0,
    energia: 100,
    energiaMax: 100,
    ingresoPasivo: 0,
    multiplicador: 1,
    mejorasCompradas: {}
};

const misiones = [
    {
        id: 1,
        nombre: "Juntar y vender latas",
        descripcion: "Recorre las calles del barrio y recolecta latas para venderlas.",
        icono: "🥫",
        dificultad: "Fácil",
        ganancia: 15,
        nivelReq: 1,
        duracion: 2,
        costoEnergia: 10
    },
    {
        id: 2,
        nombre: "Lavar el carro del vecino",
        descripcion: "Limpia un automóvil y gana dinero ayudando a tus vecinos.",
        icono: "🚗",
        dificultad: "Fácil",
        ganancia: 50,
        nivelReq: 1,
        duracion: 4,
        costoEnergia: 20
    },
    {
        id: 3,
        nombre: "Hacer mandados y entregas",
        descripcion: "Realiza encargos y entrega productos por diferentes lugares.",
        icono: "📦",
        dificultad: "Media",
        ganancia: 120,
        nivelReq: 2,
        duracion: 5,
        costoEnergia: 25
    },
    {
        id: 4,
        nombre: "Vender comida en el tianguis",
        descripcion: "Prepara tu puesto y vende comida para conseguir mejores ganancias.",
        icono: "🌮",
        dificultad: "Difícil",
        ganancia: 350,
        nivelReq: 3,
        duracion: 7,
        costoEnergia: 35
    },
    {
        id: 5,
        nombre: "Abrir un pequeño puesto",
        descripcion: "Administra tu propio puesto y da un paso hacia tu independencia económica.",
        icono: "🏪",
        dificultad: "Experto",
        ganancia: 900,
        nivelReq: 4,
        duracion: 10,
        costoEnergia: 45
    }
];


const tienda = [
    { id: "cafe", nombre: "Taza de café (+30 energía ahora)", costoBase: 20, tipo: "consumible", valor: 30, incremento: 1 },
    { id: "tenis", nombre: "Tenis cómodos (+20% ganancia en misiones)", costoBase: 100, tipo: "multiplicador", valor: 0.2, incremento: 1.8 },
    { id: "cama", nombre: "Colchón decente (+25 energía máxima)", costoBase: 150, tipo: "energiaMax", valor: 25, incremento: 1.7 },
    { id: "alcancia", nombre: "Revender dulces ($2/seg automático)", costoBase: 200, tipo: "pasivo", valor: 2, incremento: 1.6 },
    { id: "carrito", nombre: "Carrito de botanas ($10/seg automático)", costoBase: 800, tipo: "pasivo", valor: 10, incremento: 1.65 }
];

const misionesActivas = {};

const canvas = document.getElementById("escena-juego");
const ctx = canvas ? canvas.getContext("2d") : null;

let animPersonaje = {
    x: 80,
    dir: 1,
    caminandoHasta: null,
    destello: 0
};

function obtenerRango(nivel) {
    if (nivel === 1) return "En la ruina";
    if (nivel === 2) return "Saliendo del bache";
    if (nivel === 3) return "Emprendedor novato";
    if (nivel === 4) return "Comerciante estable";
    return "Magnate";
}

function actualizarNivel() {
    if (juego.xp >= 1100) juego.nivel = 5;
    else if (juego.xp >= 650) juego.nivel = 4;
    else if (juego.xp >= 300) juego.nivel = 3;
    else if (juego.xp >= 100) juego.nivel = 2;
    else juego.nivel = 1;
}

function obtenerXPProximoNivel() {
    const limites = [0, 100, 300, 650, 1100];

    if (juego.nivel >= 5) return 1100;

    return limites[juego.nivel];
}

function obtenerProgresoXP() {
    const limites = [0, 100, 300, 650, 1100];

    if (juego.nivel >= 5) return 100;

    const inicio = limites[juego.nivel - 1];
    const final = limites[juego.nivel];

    return Math.floor(
        ((juego.xp - inicio) / (final - inicio)) * 100
    );
}   

function obtenerCostoMejora(mejora) {
    const cantidad = juego.mejorasCompradas[mejora.id] || 0;
    return Math.floor(mejora.costoBase * Math.pow(mejora.incremento, cantidad));
}

function mostrarMensaje(texto) {
    const el = document.getElementById("mensaje");
    if (el) el.textContent = texto;
}

function mostrarAnimacionZelda(texto, esNivel = false) {
    const aviso = document.createElement("div");
    aviso.className = "recompensa-flotante";
    aviso.textContent = texto;
    document.body.appendChild(aviso);
    setTimeout(() => aviso.remove(), 1200);

    if (esNivel) {
        document.body.classList.remove("destello-nivel");
        void document.body.offsetWidth;
        document.body.classList.add("destello-nivel");
    }
}

function cargarJuego() {
    const guardado = localStorage.getItem("progresoJuegoRiqueza");

    if (guardado) {
        try {
            const datos = JSON.parse(guardado);
            juego = { ...juego, ...datos };

            if (typeof juego.xp !== "number" || !Number.isFinite(juego.xp)) {
                juego.xp = 0;
            }

            if (!juego.mejorasCompradas) {
                juego.mejorasCompradas = {};
            }

            actualizarNivel();

        } catch (error) {
            console.error("Error al cargar la partida:", error);
        }
    }
}

function guardarJuego() {
    localStorage.setItem("progresoJuegoRiqueza", JSON.stringify(juego));
}

function iniciarMision(id) {
    const mision = misiones.find(m => m.id === id);
    if (!mision || misionesActivas[id]) return;

    if (juego.energia < mision.costoEnergia) {
        mostrarMensaje(`No tienes suficiente energía para "${mision.nombre}".`);
        return;
    }

    juego.energia -= mision.costoEnergia;
    misionesActivas[id] = true;
    animPersonaje.caminandoHasta = Math.random() * 520 + 60;
    actualizarPantalla();

    const barra = document.getElementById(`progreso-${id}`);
    const tiempoTexto = document.getElementById(`tiempo-${id}`);
    const pasos = mision.duracion * 10;
    let pasoActual = 0;

    const intervalo = setInterval(() => {
        pasoActual++;
        if (barra) barra.value = (pasoActual / pasos) * 100;
        if (tiempoTexto) {
            const restante = Math.max(0, mision.duracion - pasoActual / 10).toFixed(1);
            tiempoTexto.textContent = `${restante}s`;
        }

        if (pasoActual >= pasos) {
            clearInterval(intervalo);
            delete misionesActivas[id];
            completarMision(mision);
        }
    }, 100);
}

function completarMision(mision) {
    const gananciaFinal = Math.floor(mision.ganancia * juego.multiplicador);
    juego.dinero += gananciaFinal;
    juego.misionesCompletadas += 1;
    juego.xp += mision.experiencia;
    animPersonaje.destello = 25;

    const nivelAnterior = juego.nivel;
    actualizarNivel();

    let texto = `Completaste "${mision.nombre}" y ganaste $${gananciaFinal} y ${mision.experiencia} XP.`;
    if (juego.nivel > nivelAnterior) {
        texto += ` ¡Subiste al Nivel ${juego.nivel}: ${obtenerRango(juego.nivel)}!`;
        mostrarAnimacionZelda(`★ ¡NIVEL ${juego.nivel}! +$${gananciaFinal} ★`, true);
    } else {
        mostrarAnimacionZelda(`💎 +$${gananciaFinal} | +${mision.experiencia} XP`);
    }

    mostrarMensaje(texto);
    guardarJuego();
    actualizarPantalla();
}

function comprarMejora(id) {
    const mejora = tienda.find(t => t.id === id);
    if (!mejora) return;

    const costo = obtenerCostoMejora(mejora);
    if (juego.dinero < costo) {
        mostrarMensaje(`Te faltan $${costo - juego.dinero} para comprar "${mejora.nombre}".`);
        return;
    }

    juego.dinero -= costo;

    if (mejora.tipo === "consumible") {
        juego.energia = Math.min(juego.energiaMax, juego.energia + mejora.valor);
        mostrarMensaje(`Tomaste "${mejora.nombre}".`);
    } else {
        juego.mejorasCompradas[id] = (juego.mejorasCompradas[id] || 0) + 1;
        if (mejora.tipo === "multiplicador") {
            juego.multiplicador = Number((juego.multiplicador + mejora.valor).toFixed(2));
        } else if (mejora.tipo === "energiaMax") {
            juego.energiaMax += mejora.valor;
            juego.energia += mejora.valor;
        } else if (mejora.tipo === "pasivo") {
            juego.ingresoPasivo += mejora.valor;
        }
        mostrarMensaje(`Compraste "${mejora.nombre}" por $${costo}.`);
    }

    actualizarNivel();
    guardarJuego();
    actualizarPantalla();
}

function actualizarEstado() {
    document.getElementById("dinero").textContent = Math.floor(juego.dinero);
    document.getElementById("pasivo").textContent = juego.ingresoPasivo;
    document.getElementById("nivel").textContent = juego.nivel;
    document.getElementById("rango").textContent = obtenerRango(juego.nivel);
    document.getElementById("energia").textContent = Math.floor(juego.energia);
    document.getElementById("energia-max").textContent = juego.energiaMax;
    document.getElementById("misiones-completadas").textContent = juego.misionesCompletadas;

    const barraEnergia = document.getElementById("barra-energia");
    barraEnergia.max = juego.energiaMax;
    barraEnergia.value = Math.floor(juego.energia);

    const experiencia = document.getElementById("experiencia");
const experienciaSiguiente = document.getElementById("experiencia-siguiente");
const barraXP = document.getElementById("barra-experiencia");
const porcentajeXP = document.getElementById("porcentaje-experiencia");

if (experiencia) {
    experiencia.textContent = `${juego.xp} XP`;
}

if (experienciaSiguiente) {
    experienciaSiguiente.textContent =
        juego.nivel >= 5
        ? "¡Nivel máximo alcanzado!"
        : `${obtenerXPProximoNivel() - juego.xp} XP para nivel ${juego.nivel + 1}`;
}

if (barraXP) {
    barraXP.value = obtenerProgresoXP();
}

if (porcentajeXP) {
    porcentajeXP.textContent = `${obtenerProgresoXP()}%`;
}
}

function actualizarPantalla() {
    actualizarEstado();

    
const contenedorMisiones = document.getElementById("lista-misiones");
const contenedorTienda = document.getElementById("lista-tienda");
contenedorMisiones.innerHTML = "";

misiones.forEach(mision => {

    const disponible = juego.nivel >= mision.nivelReq;
    const enCurso = Boolean(misionesActivas[mision.id]);
    const gananciaEst = Math.floor(
        mision.ganancia * juego.multiplicador
    );

    const tarjeta = document.createElement("article");
    tarjeta.className = `tarjeta-mision ${disponible ? "" : "mision-bloqueada"}`;

    tarjeta.innerHTML = `
        <div class="mision-icono">${mision.icono}</div>

        <div class="mision-contenido">

            <div class="mision-encabezado">
                <h3>${mision.nombre}</h3>
                <span class="dificultad dificultad-${mision.dificultad.toLowerCase()}">
                    ${mision.dificultad}
                </span>
            </div>

            <p class="mision-descripcion">
                ${mision.descripcion}
            </p>

            <div class="mision-recompensas">
    <span>💰 $${gananciaEst}</span>
    <span>⭐ ${mision.experiencia} XP</span>
    <span>⚡ ${mision.costoEnergia} energía</span>
    <span>⏱️ ${mision.duracion} segundos</span>
</div>

            <div class="mision-progreso ${enCurso ? "progreso-visible" : ""}">
                <progress
                    id="progreso-${mision.id}"
                    max="100"
                    value="0">
                </progress>

                <span id="tiempo-${mision.id}">
                    ${enCurso ? "En curso..." : ""}
                </span>
            </div>

            <button
                type="button"
                class="btn-mision"
                ${!disponible || enCurso || juego.energia < mision.costoEnergia ? "disabled" : ""}>
                ${
                    !disponible
                    ? `🔒 Desbloquea en nivel ${mision.nivelReq}`
                    : enCurso
                    ? "⏳ Misión en curso"
                    : juego.energia < mision.costoEnergia
                    ? "⚡ Energía insuficiente"
                    : "Comenzar misión →"
                }
            </button>

        </div>
    `;

    const boton = tarjeta.querySelector(".btn-mision");

    if (disponible && !enCurso && juego.energia >= mision.costoEnergia) {
        boton.addEventListener("click", () => iniciarMision(mision.id));
    }

    contenedorMisiones.appendChild(tarjeta);
});

    contenedorTienda.innerHTML = "";

    tienda.forEach(mejora => {
        const div = document.createElement("div");
        const boton = document.createElement("button");
        const costo = obtenerCostoMejora(mejora);
        const cantidad = juego.mejorasCompradas[mejora.id] || 0;
        const etiquetaCantidad = mejora.tipo === "consumible" ? "" : ` [Tienes: ${cantidad}]`;

        boton.textContent = `${mejora.nombre} - $${costo}${etiquetaCantidad}`;
        boton.disabled = juego.dinero < costo;
        boton.onclick = () => comprarMejora(mejora.id);

        div.appendChild(boton);
        contenedorTienda.appendChild(div);
    });
}

// Matrices pixel-art (12x16) para animación de caminar y reposo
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

// Partículas de monedas/estrellas al completar misión
let particulas = [];

function crearParticulas(x, y, cantidad = 14) {
    for (let i = 0; i < cantidad; i++) {
        particulas.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 4.5,
            vy: -Math.random() * 4 - 1.5,
            vida: 35 + Math.floor(Math.random() * 20),
            color: Math.random() > 0.4 ? "#ffd166" : "#fff3b0",
            tam: Math.random() > 0.5 ? 4 : 3
        });
    }
}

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

function dibujarSprite(matriz, x, y, escala, paleta, mirarIzquierda) {
    for (let fila = 0; fila < matriz.length; fila++) {
        for (let col = 0; col < matriz[fila].length; col++) {
            const letra = matriz[fila][col];
            if (letra === ".") continue;
            ctx.fillStyle = paleta[letra] || "#ffffff";
            const drawCol = mirarIzquierda ? matriz[fila].length - 1 - col : col;
            ctx.fillRect(
                Math.round(x + drawCol * escala),
                Math.round(y + fila * escala),
                escala,
                escala
            );
        }
    }
}

function dibujarEscena(tiempoMs = 0) {
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const sueloY = 128;

    if (juego.nivel <= 2) {
        ctx.fillStyle = "#2e3440";
    } else if (juego.nivel <= 4) {
        ctx.fillStyle = "#234e70";
    } else {
        ctx.fillStyle = "#3b2400";
    }
    ctx.fillRect(0, 0, w, sueloY);

    ctx.fillStyle = juego.nivel >= 5 ? "#fde68a" : "rgba(255,255,255,0.18)";
    for (let i = 0; i < 4; i++) {
        const nubeX = ((i * 180 + tiempoMs * 0.02) % (w + 60)) - 30;
        const nubeY = 28 + (i % 2) * 18;
        ctx.fillRect(nubeX, nubeY, 36, 10);
        ctx.fillRect(nubeX + 8, nubeY - 6, 20, 6);
    }

    for (let x = 25; x < w; x += 105) {
        if (juego.nivel <= 2) {
            ctx.fillStyle = "#434c5e";
            ctx.fillRect(x, sueloY - 24, 24, 24);
        } else if (juego.nivel <= 4) {
            ctx.fillStyle = "#5c3d2e";
            ctx.fillRect(x + 10, sueloY - 18, 8, 18);
            ctx.fillStyle = "#2d6a4f";
            ctx.fillRect(x, sueloY - 36, 28, 18);
            ctx.fillRect(x + 4, sueloY - 44, 20, 8);
        } else {
            ctx.fillStyle = "#b45309";
            ctx.fillRect(x, sueloY - 42, 22, 42);
            ctx.fillStyle = "#ffd166";
            ctx.fillRect(x - 3, sueloY - 48, 28, 6);
            ctx.fillRect(x + 4, sueloY - 38, 4, 34);
        }
    }

    ctx.fillStyle = juego.nivel >= 3 ? "#40916c" : "#6c584c";
    ctx.fillRect(0, sueloY, w, 6);
    ctx.fillStyle = juego.nivel >= 3 ? "#2d6a4f" : "#4a3f35";
    ctx.fillRect(0, sueloY + 6, w, h - sueloY - 6);

    const caminando = animPersonaje.caminandoHasta !== null;
    if (caminando) {
        const diff = animPersonaje.caminandoHasta - animPersonaje.x;
        if (Math.abs(diff) < 4) {
            animPersonaje.caminandoHasta = null;
        } else {
            animPersonaje.dir = diff > 0 ? 1 : -1;
            animPersonaje.x += animPersonaje.dir * 3.5;
        }
    }

    const escala = 3;
    const respiracion = caminando ? Math.abs(Math.sin(tiempoMs / 90)) * 3 : Math.sin(tiempoMs / 260) * 1.5;
    const px = animPersonaje.x;
    const py = sueloY - (16 * escala) + 4 - respiracion;

    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(px + 18, sueloY + 4, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const usarWalk = caminando && Math.floor(tiempoMs / 130) % 2 === 0;
    const spriteActual = usarWalk ? SPRITE_WALK : SPRITE_IDLE;
    const paleta = obtenerPaletaPorNivel(juego.nivel);
    dibujarSprite(spriteActual, px, py, escala, paleta, animPersonaje.dir < 0);

    if (animPersonaje.destello > 0) {
        if (animPersonaje.destello === 25) {
            crearParticulas(px + 18, py + 16, 16);
        }
        ctx.strokeStyle = "rgba(255, 243, 176, 0.85)";
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 4, py - 4, 12 * escala + 8, 16 * escala + 8);
        animPersonaje.destello--;
    }

    for (let i = particulas.length - 1; i >= 0; i--) {
        const p = particulas[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.18;
        p.vida--;

        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.tam, p.tam);

        if (p.vida <= 0) particulas.splice(i, 1);
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px Courier New";
    ctx.fillText(`Zona: ${obtenerRango(juego.nivel)} | Nivel ${juego.nivel}`, 12, 22);

    requestAnimationFrame(dibujarEscena);
}

document.getElementById("btn-descansar").addEventListener("click", () => {
    if (juego.energia >= juego.energiaMax) {
        mostrarMensaje("Ya tienes la energía al máximo.");
        return;
    }
    juego.energia = Math.min(juego.energiaMax, juego.energia + 20);
    mostrarMensaje("Descansaste un momento y recuperaste +20 de energía.");
    guardarJuego();
    actualizarPantalla();
});

document.getElementById("btn-reiniciar").addEventListener("click", () => {
    if (confirm("¿Seguro que quieres volver a empezar en $0?")) {
        juego = {
            dinero: 0,
            nivel: 1,
            misionesCompletadas: 0,
            energia: 100,
            energiaMax: 100,
            ingresoPasivo: 0,
            multiplicador: 1,
            mejorasCompradas: {}
        };
        localStorage.removeItem("progresoJuegoRiqueza");
        mostrarMensaje("Progreso reiniciado. ¡A empezar de nuevo!");
        actualizarPantalla();
    }
});

setInterval(() => {
    let cambio = false;
    if (juego.ingresoPasivo > 0) {
        juego.dinero += juego.ingresoPasivo;
        actualizarNivel();
        cambio = true;
    }
    if (juego.energia < juego.energiaMax) {
        juego.energia = Math.min(juego.energiaMax, juego.energia + 2);
        cambio = true;
    }
    if (cambio) {
        guardarJuego();
        actualizarEstado();
    }
}, 1000);

// --- MODO SURVIVOR INTEGRADO ---
const panelMisiones = document.getElementById("panel-misiones");
const panelSurvivor = document.getElementById("panel-survivor");
const btnModoMisiones = document.getElementById("modo-misiones");
const btnModoSurvivor = document.getElementById("modo-survivor");
const canvasSrv = document.getElementById("canvas-survivor");
const ctxSrv = canvasSrv ? canvasSrv.getContext("2d") : null;

const teclas = {};
window.addEventListener("keydown", (e) => { teclas[e.key.toLowerCase()] = true; });
window.addEventListener("keyup", (e) => { teclas[e.key.toLowerCase()] = false; });

const mejorasSrv = [
    { id: "dano", nombre: "Arma mejor (+8 daño)", base: 25, inc: 1.55 },
    { id: "cadencia", nombre: "Disparo rápido (-12% cd)", base: 35, inc: 1.6 },
    { id: "multi", nombre: "Proyectil extra", base: 90, inc: 2.1 },
    { id: "iman", nombre: "Imán de monedas", base: 30, inc: 1.5 },
    { id: "curar", nombre: "Curar +35 HP", base: 20, inc: 1.35 }
];

let srv = {
    activo: false,
    pausado: false,
    dinero: 0,
    oleada: 1,
    kills: 0,
    spawnTimer: 0,
    shootTimer: 0,
    jugador: { x: 380, y: 210, hp: 100, hpMax: 100, vel: 3.1, dano: 16, cooldown: 550, multi: 1, iman: 75, dir: 1 },
    nivelesMejora: {},
    enemigos: [],
    balas: [],
    monedas: []
};

let srvLoopId = null;

function calcularRangoSurvivor(dinero) {
    if (dinero >= 2500) return 5;
    if (dinero >= 1000) return 4;
    if (dinero >= 350) return 3;
    if (dinero >= 100) return 2;
    return 1;
}

function costoSrv(m) {
    const n = srv.nivelesMejora[m.id] || 0;
    return Math.floor(m.base * Math.pow(m.inc, n));
}

function renderTiendaSrv() {
    const cont = document.getElementById("srv-lista-mejoras");
    if (!cont) return;
    cont.innerHTML = "";
    mejorasSrv.forEach((m) => {
        const costo = costoSrv(m);
        const btn = document.createElement("button");
        btn.type = "button";
        const lv = srv.nivelesMejora[m.id] || 0;
        btn.textContent = `${m.nombre} — $${costo} (Nv.${lv})`;
        btn.disabled = srv.dinero < costo;
        btn.onclick = () => {
            if (srv.dinero < costo) return;
            srv.dinero -= costo;
            srv.nivelesMejora[m.id] = lv + 1;
            if (m.id === "dano") srv.jugador.dano += 8;
            if (m.id === "cadencia") srv.jugador.cooldown = Math.max(150, Math.floor(srv.jugador.cooldown * 0.88));
            if (m.id === "multi") srv.jugador.multi = Math.min(5, srv.jugador.multi + 1);
            if (m.id === "iman") srv.jugador.iman += 45;
            if (m.id === "curar") srv.jugador.hp = Math.min(srv.jugador.hpMax, srv.jugador.hp + 35);
            renderTiendaSrv();
        };
        cont.appendChild(btn);
    });
}

function spawnEnemigoSrv() {
    if (!canvasSrv) return;
    const borde = Math.floor(Math.random() * 4);
    let x = 0, y = 0;
    if (borde === 0) { x = Math.random() * canvasSrv.width; y = -16; }
    if (borde === 1) { x = canvasSrv.width + 16; y = Math.random() * canvasSrv.height; }
    if (borde === 2) { x = Math.random() * canvasSrv.width; y = canvasSrv.height + 16; }
    if (borde === 3) { x = -16; y = Math.random() * canvasSrv.height; }

    srv.enemigos.push({
        x, y,
        hp: 24 + srv.oleada * 10,
        vel: 1.05 + Math.min(1.6, srv.oleada * 0.08),
        valor: 8 + srv.oleada * 4
    });
}

function actualizarHudSrv() {
    const rangoNum = calcularRangoSurvivor(srv.dinero);
    document.getElementById("srv-dinero").textContent = srv.dinero;
    document.getElementById("srv-hp").textContent = `${Math.max(0, Math.ceil(srv.jugador.hp))}/${srv.jugador.hpMax}`;
    document.getElementById("srv-oleada").textContent = srv.oleada;
    document.getElementById("srv-rango").textContent = `${rangoNum} - ${obtenerRango(rangoNum)}`;
}

function dibujarSpriteEnContexto(targetCtx, matriz, x, y, escala, paleta, mirarIzquierda) {
    for (let fila = 0; fila < matriz.length; fila++) {
        for (let col = 0; col < matriz[fila].length; col++) {
            const letra = matriz[fila][col];
            if (letra === ".") continue;
            targetCtx.fillStyle = paleta[letra] || "#ffffff";
            const drawCol = mirarIzquierda ? matriz[fila].length - 1 - col : col;
            targetCtx.fillRect(Math.round(x + drawCol * escala), Math.round(y + fila * escala), escala, escala);
        }
    }
}

function loopSurvivor(dtMs) {
    if (!srv.activo || !ctxSrv) {
        srvLoopId = null;
        return;
    }

    if (!srv.pausado) {
        const j = srv.jugador;
        let dx = 0, dy = 0;
        if (teclas["w"] || teclas["arrowup"]) dy -= 1;
        if (teclas["s"] || teclas["arrowdown"]) dy += 1;
        if (teclas["a"] || teclas["arrowleft"]) dx -= 1;
        if (teclas["d"] || teclas["arrowright"]) dx += 1;

        if (dx !== 0 || dy !== 0) {
            const len = Math.hypot(dx, dy);
            j.x = Math.max(24, Math.min(canvasSrv.width - 24, j.x + (dx / len) * j.vel));
            j.y = Math.max(24, Math.min(canvasSrv.height - 24, j.y + (dy / len) * j.vel));
            if (dx !== 0) j.dir = dx < 0 ? -1 : 1;
        }

        srv.spawnTimer += 16;
        if (srv.spawnTimer >= Math.max(420, 1300 - srv.oleada * 70)) {
            srv.spawnTimer = 0;
            spawnEnemigoSrv();
        }

        srv.shootTimer += 16;
        if (srv.shootTimer >= j.cooldown && srv.enemigos.length > 0) {
            srv.shootTimer = 0;
            let cercano = srv.enemigos[0];
            let mejorDist = Math.hypot(cercano.x - j.x, cercano.y - j.y);
            for (const e of srv.enemigos) {
                const d = Math.hypot(e.x - j.x, e.y - j.y);
                if (d < mejorDist) { mejorDist = d; cercano = e; }
            }
            const baseAng = Math.atan2(cercano.y - j.y, cercano.x - j.x);
            for (let i = 0; i < j.multi; i++) {
                const offset = (i - (j.multi - 1) / 2) * 0.16;
                srv.balas.push({
                    x: j.x, y: j.y,
                    vx: Math.cos(baseAng + offset) * 6.5,
                    vy: Math.sin(baseAng + offset) * 6.5,
                    vida: 65
                });
            }
        }

        for (let i = srv.balas.length - 1; i >= 0; i--) {
            const b = srv.balas[i];
            b.x += b.vx; b.y += b.vy; b.vida--;
            let golpeo = false;
            for (let k = srv.enemigos.length - 1; k >= 0; k--) {
                const e = srv.enemigos[k];
                if (Math.hypot(e.x - b.x, e.y - b.y) < 18) {
                    e.hp -= j.dano;
                    golpeo = true;
                    if (e.hp <= 0) {
                        srv.monedas.push({ x: e.x, y: e.y, valor: e.valor });
                        srv.enemigos.splice(k, 1);
                        srv.kills++;
                        srv.oleada = 1 + Math.floor(srv.kills / 10);
                    }
                    break;
                }
            }
            if (golpeo || b.vida <= 0) srv.balas.splice(i, 1);
        }

        for (let i = srv.enemigos.length - 1; i >= 0; i--) {
            const e = srv.enemigos[i];
            const ang = Math.atan2(j.y - e.y, j.x - e.x);
            e.x += Math.cos(ang) * e.vel;
            e.y += Math.sin(ang) * e.vel;
            if (Math.hypot(j.x - e.x, j.y - e.y) < 22) {
                j.hp -= 0.35;
                if (j.hp <= 0) {
                    j.hp = j.hpMax;
                    j.x = canvasSrv.width / 2;
                    j.y = canvasSrv.height / 2;
                    srv.enemigos = [];
                    mostrarMensaje("Te tumbaron en el Modo Survivor. ¡Reagrupaste en el centro!");
                }
            }
        }

        for (let i = srv.monedas.length - 1; i >= 0; i--) {
            const m = srv.monedas[i];
            const dist = Math.hypot(j.x - m.x, j.y - m.y);
            if (dist < j.iman) {
                const ang = Math.atan2(j.y - m.y, j.x - m.x);
                m.x += Math.cos(ang) * 5.2;
                m.y += Math.sin(ang) * 5.2;
            }
            if (dist < 20) {
                srv.dinero += m.valor;
                srv.monedas.splice(i, 1);
                renderTiendaSrv();
            }
        }
    }

    ctxSrv.fillStyle = "#18202c";
    ctxSrv.fillRect(0, 0, canvasSrv.width, canvasSrv.height);

    for (const m of srv.monedas) {
        ctxSrv.fillStyle = "#ffd166";
        ctxSrv.fillRect(m.x - 5, m.y - 5, 10, 10);
    }

    for (const e of srv.enemigos) {
        ctxSrv.fillStyle = "#e63946";
        ctxSrv.fillRect(e.x - 10, e.y - 10, 20, 20);
    }

    ctxSrv.fillStyle = "#90e0ef";
    for (const b of srv.balas) {
        ctxSrv.fillRect(b.x - 4, b.y - 4, 8, 8);
    }

    const rangoVisual = calcularRangoSurvivor(srv.dinero);
    const paletaSrv = obtenerPaletaPorNivel(rangoVisual);
    const moviendo = teclas["w"] || teclas["a"] || teclas["s"] || teclas["d"] ||
        teclas["arrowup"] || teclas["arrowdown"] || teclas["arrowleft"] || teclas["arrowright"];
    const frameSrv = moviendo && Math.floor(dtMs / 140) % 2 === 0 ? SPRITE_WALK : SPRITE_IDLE;

    dibujarSpriteEnContexto(ctxSrv, frameSrv, srv.jugador.x - 18, srv.jugador.y - 24, 3, paletaSrv, srv.jugador.dir < 0);

    actualizarHudSrv();
    srvLoopId = requestAnimationFrame(loopSurvivor);
}

btnModoMisiones?.addEventListener("click", () => {
    srv.activo = false;
    if (srvLoopId !== null) {
        cancelAnimationFrame(srvLoopId);
        srvLoopId = null;
    }
    panelSurvivor?.classList.add("oculto");
    panelMisiones?.classList.remove("oculto");
    btnModoMisiones.classList.add("activo");
    btnModoSurvivor?.classList.remove("activo");
});

btnModoSurvivor?.addEventListener("click", () => {
    srv.activo = true;
    panelMisiones?.classList.add("oculto");
    panelSurvivor?.classList.remove("oculto");
    btnModoSurvivor.classList.add("activo");
    btnModoMisiones?.classList.remove("activo");
    renderTiendaSrv();
    if (srvLoopId === null) {
        srvLoopId = requestAnimationFrame(loopSurvivor);
    }
});

document.getElementById("srv-pausa")?.addEventListener("click", () => {
    srv.pausado = !srv.pausado;
    mostrarMensaje(srv.pausado ? "Modo Survivor en pausa." : "Modo Survivor reanudado.");
});

cargarJuego();
actualizarPantalla();
requestAnimationFrame(dibujarEscena);
