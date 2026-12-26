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

function dibujarEscena(tiempoMs = 0) {
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const sueloY = 128;

    if (juego.nivel <= 2) {
        ctx.fillStyle = "#3b4252";
    } else if (juego.nivel <= 4) {
        ctx.fillStyle = "#2b4c7e";
    } else {
        ctx.fillStyle = "#4a3500";
    }
    ctx.fillRect(0, 0, w, sueloY);

    ctx.fillStyle = juego.nivel >= 4 ? "#ffd166" : "#4c566a";
    for (let x = 30; x < w; x += 110) {
        ctx.fillRect(x, sueloY - 26, 28, 26);
    }

    ctx.fillStyle = juego.nivel >= 3 ? "#3a5a40" : "#5c4d3c";
    ctx.fillRect(0, sueloY, w, h - sueloY);

    if (animPersonaje.caminandoHasta !== null) {
        const diff = animPersonaje.caminandoHasta - animPersonaje.x;
        if (Math.abs(diff) < 4) {
            animPersonaje.caminandoHasta = null;
        } else {
            animPersonaje.dir = diff > 0 ? 1 : -1;
            animPersonaje.x += animPersonaje.dir * 3.5;
        }
    }

    const rebote = Math.abs(Math.sin(tiempoMs / 180)) * 6;
    const px = animPersonaje.x;
    const py = sueloY - 34 - rebote;

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(px + 14, sueloY + 4, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = juego.nivel >= 3 ? "#ffd166" : "#e07a5f";
    ctx.fillRect(px + 6, py, 16, 14);

    ctx.fillStyle = "#111827";
    const ojoX = animPersonaje.dir > 0 ? px + 16 : px + 8;
    ctx.fillRect(ojoX, py + 5, 3, 3);

    ctx.fillStyle = "#3d5a80";
    ctx.fillRect(px + 4, py + 14, 20, 14);

    const paso = animPersonaje.caminandoHasta !== null ? Math.sin(tiempoMs / 70) * 3 : 0;
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(px + 6, py + 28 + paso, 5, 6);
    ctx.fillRect(px + 17, py + 28 - paso, 5, 6);

    if (animPersonaje.destello > 0) {
        ctx.strokeStyle = "#fff3b0";
        ctx.lineWidth = 3;
        ctx.strokeRect(px - 4, py - 6, 36, 44);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(px - 10, py + 4, 5, 5);
        ctx.fillRect(px + 33, py + 10, 5, 5);
        animPersonaje.destello--;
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

cargarJuego();
actualizarPantalla();
requestAnimationFrame(dibujarEscena);
