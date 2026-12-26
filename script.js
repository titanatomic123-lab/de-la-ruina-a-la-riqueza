let juego = {
    dinero: 0,
    nivel: 1,
    misionesCompletadas: 0,
    energia: 100,
    energiaMax: 100,
    ingresoPasivo: 0,
    multiplicador: 1,
    mejorasCompradas: {}
};

const misiones = [
    { id: 1, nombre: "Juntar y vender latas", ganancia: 15, nivelReq: 1, duracion: 2, costoEnergia: 10 },
    { id: 2, nombre: "Lavar el carro del vecino", ganancia: 50, nivelReq: 1, duracion: 4, costoEnergia: 20 },
    { id: 3, nombre: "Hacer mandados y entregas", ganancia: 120, nivelReq: 2, duracion: 5, costoEnergia: 25 },
    { id: 4, nombre: "Vender comida en el tianguis", ganancia: 350, nivelReq: 3, duracion: 7, costoEnergia: 35 },
    { id: 5, nombre: "Abrir un pequeño puesto", ganancia: 900, nivelReq: 4, duracion: 10, costoEnergia: 45 }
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
    if (juego.dinero >= 3000) juego.nivel = 5;
    else if (juego.dinero >= 1000) juego.nivel = 4;
    else if (juego.dinero >= 400) juego.nivel = 3;
    else if (juego.dinero >= 100) juego.nivel = 2;
    else juego.nivel = 1;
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
        } catch (_) {}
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
    animPersonaje.destello = 25;

    const nivelAnterior = juego.nivel;
    actualizarNivel();

    let texto = `Completaste "${mision.nombre}" y ganaste $${gananciaFinal}.`;
    if (juego.nivel > nivelAnterior) {
        texto += ` ¡Subiste al Nivel ${juego.nivel}: ${obtenerRango(juego.nivel)}!`;
        mostrarAnimacionZelda(`★ ¡NIVEL ${juego.nivel}! +$${gananciaFinal} ★`, true);
    } else {
        mostrarAnimacionZelda(`💎 +$${gananciaFinal}`);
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
}

function actualizarPantalla() {
    actualizarEstado();

    const contenedorMisiones = document.getElementById("lista-misiones");
    contenedorMisiones.innerHTML = "";

    misiones.forEach(mision => {
        const div = document.createElement("div");
        const boton = document.createElement("button");
        const gananciaEst = Math.floor(mision.ganancia * juego.multiplicador);

        if (juego.nivel >= mision.nivelReq) {
            const enCurso = Boolean(misionesActivas[mision.id]);
            boton.textContent = enCurso
                ? `Haciendo: ${mision.nombre}...`
                : `${mision.nombre} (+$${gananciaEst} | -${mision.costoEnergia} energía | ${mision.duracion}s)`;
            boton.disabled = enCurso || juego.energia < mision.costoEnergia;
            boton.onclick = () => iniciarMision(mision.id);

            const barra = document.createElement("progress");
            barra.id = `progreso-${mision.id}`;
            barra.max = 100;
            barra.value = 0;

            const tiempo = document.createElement("span");
            tiempo.id = `tiempo-${mision.id}`;
            tiempo.textContent = enCurso ? `${mision.duracion}s` : "";

            div.appendChild(boton);
            div.appendChild(document.createTextNode(" "));
            div.appendChild(barra);
            div.appendChild(document.createTextNode(" "));
            div.appendChild(tiempo);
        } else {
            boton.textContent = `Bloqueada: ${mision.nombre} (Requiere Nivel ${mision.nivelReq})`;
            boton.disabled = true;
            div.appendChild(boton);
        }

        contenedorMisiones.appendChild(div);
    });

    const contenedorTienda = document.getElementById("lista-tienda");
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
    // Nivel 5: Magnate (traje oscuro + detalles dorados + cabello/corona brillante)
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

    // 1. Cielo según nivel
    if (juego.nivel <= 2) {
        ctx.fillStyle = "#2e3440";
    } else if (juego.nivel <= 4) {
        ctx.fillStyle = "#234e70";
    } else {
        ctx.fillStyle = "#3b2400";
    }
    ctx.fillRect(0, 0, w, sueloY);

    // 2. Nubes / estrellas moviéndose lento
    ctx.fillStyle = juego.nivel >= 5 ? "#fde68a" : "rgba(255,255,255,0.18)";
    for (let i = 0; i < 4; i++) {
        const nubeX = ((i * 180 + tiempoMs * 0.02) % (w + 60)) - 30;
        const nubeY = 28 + (i % 2) * 18;
        ctx.fillRect(nubeX, nubeY, 36, 10);
        ctx.fillRect(nubeX + 8, nubeY - 6, 20, 6);
    }

    // 3. Fondo (edificios/árboles que mejoran con el nivel)
    for (let x = 25; x < w; x += 105) {
        if (juego.nivel <= 2) {
            // Postes/cajas simples en ruina
            ctx.fillStyle = "#434c5e";
            ctx.fillRect(x, sueloY - 24, 24, 24);
        } else if (juego.nivel <= 4) {
            // Árboles pixelados
            ctx.fillStyle = "#5c3d2e";
            ctx.fillRect(x + 10, sueloY - 18, 8, 18);
            ctx.fillStyle = "#2d6a4f";
            ctx.fillRect(x, sueloY - 36, 28, 18);
            ctx.fillRect(x + 4, sueloY - 44, 20, 8);
        } else {
            // Pilares dorados de magnate
            ctx.fillStyle = "#b45309";
            ctx.fillRect(x, sueloY - 42, 22, 42);
            ctx.fillStyle = "#ffd166";
            ctx.fillRect(x - 3, sueloY - 48, 28, 6);
            ctx.fillRect(x + 4, sueloY - 38, 4, 34);
        }
    }

    // 4. Suelo con pasto/borde superior
    ctx.fillStyle = juego.nivel >= 3 ? "#40916c" : "#6c584c";
    ctx.fillRect(0, sueloY, w, 6);
    ctx.fillStyle = juego.nivel >= 3 ? "#2d6a4f" : "#4a3f35";
    ctx.fillRect(0, sueloY + 6, w, h - sueloY - 6);

    // 5. Movimiento del personaje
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

    const escala = 3; // 12x16 píxeles * 3 = 36x48 px
    const respiracion = caminando ? Math.abs(Math.sin(tiempoMs / 90)) * 3 : Math.sin(tiempoMs / 260) * 1.5;
    const px = animPersonaje.x;
    const py = sueloY - (16 * escala) + 4 - respiracion;

    // 6. Sombra suave bajo los pies
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(px + 18, sueloY + 4, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 7. Dibujar sprite pixel-art (alterna frame si camina)
    const usarWalk = caminando && Math.floor(tiempoMs / 130) % 2 === 0;
    const spriteActual = usarWalk ? SPRITE_WALK : SPRITE_IDLE;
    const paleta = obtenerPaletaPorNivel(juego.nivel);
    dibujarSprite(spriteActual, px, py, escala, paleta, animPersonaje.dir < 0);

    // 8. Destello y partículas al completar misión
    if (animPersonaje.destello > 0) {
        if (animPersonaje.destello === 25) {
            crearParticulas(px + 18, py + 16, 16);
        }
        ctx.strokeStyle = "rgba(255, 243, 176, 0.85)";
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 4, py - 4, 12 * escala + 8, 16 * escala + 8);
        animPersonaje.destello--;
    }

    // Actualizar y dibujar partículas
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

    // 9. Etiqueta de escena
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

cargarJuego();
actualizarPantalla();
requestAnimationFrame(dibujarEscena);
