
/* =====================================================
   CONTROL S&V - SISTEMA COMPLETO
   FASE DE SUSPENSO: 6 NÚMEROS A UN CÍRCULO
===================================================== */

const TOTAL_CUADROS = 30;
const TOTAL_CIRCULOS = 5;
const TOTAL_MARCAS = 150;
const NUMEROS_SUSPENSO = 6;
const STORAGE_KEY = "sv_cartillas_v5";

const montosIniciales = [
    30,50,40,30,50,
    40,30,30,50,30,
    30,40,50,30,40,
    50,30,40,50,30,
    30,40,30,50,40,
    40,30,50,30,30
];

let sorteoAutomatico = false;
let temporizadorSorteo = null;
let vozSeleccionada = null;

/* =====================================================
   VOZ
===================================================== */

function cargarVozJoven(){

    if(!("speechSynthesis" in window)) return;

    const voces = window.speechSynthesis.getVoices();

    const preferencias = [
        /sabina/i,
        /helena/i,
        /elena/i,
        /laura/i,
        /female/i,
        /mujer/i,
        /monica/i,
        /paulina/i,
        /google.*español/i
    ];

    for(const patron of preferencias){

        vozSeleccionada = voces.find(voz =>
            patron.test(voz.name) &&
            /^es([-_]|$)/i.test(voz.lang)
        );

        if(vozSeleccionada) return;

    }

    vozSeleccionada = voces.find(voz =>
        /^es([-_]|$)/i.test(voz.lang)
    ) || null;

}

if("speechSynthesis" in window){

    cargarVozJoven();

    window.speechSynthesis.onvoiceschanged = cargarVozJoven;

}

function decirNumero(numero){

    if(!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const mensaje = new SpeechSynthesisUtterance(
        "Número " + numero
    );

    if(vozSeleccionada){
        mensaje.voice = vozSeleccionada;
    }

    mensaje.lang = vozSeleccionada
        ? vozSeleccionada.lang
        : "es-PE";

    mensaje.rate = 0.95;
    mensaje.pitch = 1.35;
    mensaje.volume = 1;

    window.speechSynthesis.speak(mensaje);

}

/* =====================================================
   DATOS
===================================================== */

function datosVacios(){

    return montosIniciales.map(monto => ({

        monto,

        personas:[
            {nombre:"", confirmado:false},
            {nombre:"", confirmado:false}
        ],

        circulos:Array(5).fill(false)

    }));

}

function nuevaCartilla(nombre){

    return {

        id:Date.now().toString()+
            Math.random().toString(16).slice(2),

        titulo:nombre,

        datos:datosVacios(),

        sorteo:[],

        numerosSuspenso:[],

        creada:new Date().toLocaleString()

    };

}

/* =====================================================
   CARGAR Y GUARDAR
===================================================== */

function cargarDatos(){

    try{

        const guardado=JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        if(
            guardado &&
            Array.isArray(guardado.cartillas) &&
            guardado.cartillas.length
        ){

            return guardado;

        }

    }catch(e){

        console.warn(e);

    }

    return {
        cartillas:[nuevaCartilla("Cartilla 1")],
        actual:null
    };

}

let app=cargarDatos();

app.cartillas.forEach(cartilla=>{

    if(!cartilla.id){
        cartilla.id=Date.now().toString()+
            Math.random().toString(16).slice(2);
    }

    if(!cartilla.titulo){
        cartilla.titulo="Cartilla";
    }

    if(!Array.isArray(cartilla.datos) ||
        cartilla.datos.length!==30){

        cartilla.datos=datosVacios();

    }

    if(!Array.isArray(cartilla.sorteo)){
        cartilla.sorteo=[];
    }

    if(!Array.isArray(cartilla.numerosSuspenso)){
        cartilla.numerosSuspenso=[];
    }

    cartilla.datos.forEach((dato,i)=>{

        dato.monto=Number(dato.monto);

        if(!Number.isFinite(dato.monto) || dato.monto<0){
            dato.monto=montosIniciales[i];
        }

        dato.personas=Array.isArray(dato.personas)
            ?dato.personas.slice(0,2)
            :[];

        while(dato.personas.length<2){
            dato.personas.push({
                nombre:"",
                confirmado:false
            });
        }

        dato.personas=dato.personas.map(persona=>({

            nombre:String(persona.nombre||""),

            confirmado:!!persona.confirmado

        }));

        dato.circulos=Array.from(
            {length:5},
            (_,j)=>!!dato.circulos?.[j]
        );

    });

});

if(
    !app.actual ||
    !app.cartillas.some(c=>c.id===app.actual)
){
    app.actual=app.cartillas[0].id;
}

function guardar(){

    try{

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(app)
        );

    }catch(e){

        alert("No se pudieron guardar los datos.");

    }

}

function actual(){

    return app.cartillas.find(c=>c.id===app.actual);

}

function historialActual(){

    return actual().sorteo;

}

function escapar(texto){

    return String(texto).replace(/[&<>"']/g,c=>({

        "&":"&amp;",
        "<":"&lt;",
        ">":"&gt;",
        '"':"&quot;",
        "'":"&#39;"

    }[c]));

}

/* =====================================================
   CARTILLAS
===================================================== */

function llenarSelector(){

    const selector=document.getElementById("selectorCartilla");

    selector.innerHTML="";

    app.cartillas.forEach(c=>{

        const opcion=document.createElement("option");

        opcion.value=c.id;
        opcion.textContent=c.titulo;

        selector.appendChild(opcion);

    });

    selector.value=app.actual;

    document.getElementById("tituloCartilla").value=
        actual().titulo;

}

function cambiarCartilla(id){

    detenerAutomatico(false);

    app.actual=id;

    guardar();

    iniciar();

}

function cambiarTitulo(titulo){

    actual().titulo=titulo.trim()||"Cartilla sin nombre";

    guardar();

    iniciar();

}

function crearCartilla(){

    detenerAutomatico(false);

    const cartilla=nuevaCartilla(
        "Cartilla "+(app.cartillas.length+1)
    );

    app.cartillas.push(cartilla);

    app.actual=cartilla.id;

    guardar();

    iniciar();

}

function eliminarActual(){

    if(app.cartillas.length===1){

        alert("Debes conservar una cartilla.");

        return;

    }

    if(!confirm("¿Eliminar esta cartilla y su historial?")) return;

    detenerAutomatico(false);

    app.cartillas=app.cartillas.filter(
        c=>c.id!==app.actual
    );

    app.actual=app.cartillas[0].id;

    guardar();

    iniciar();

}

/* =====================================================
   COLORES DE LOS CUADROS
===================================================== */

function aplicarColorCuadro(cuadro,cantidad){

    cuadro.classList.remove(
        "casi-completo",
        "completo"
    );

    cuadro.style.backgroundColor="";
    cuadro.style.borderColor="";
    cuadro.style.boxShadow="";

    // LE FALTA UN CÍRCULO: VERDE CLARITO.
    if(cantidad===4){

        cuadro.classList.add("casi-completo");

        cuadro.style.backgroundColor="#dcfce7";
        cuadro.style.borderColor="#22a45a";
        cuadro.style.boxShadow="0 0 10px #22a45a55";

    }

    // GANADOR: ROJO.
    if(cantidad===5){

        cuadro.classList.add("completo");

        cuadro.style.backgroundColor="#ffd9dd";
        cuadro.style.borderColor="#e32636";
        cuadro.style.boxShadow="0 0 14px #e3263655";

    }

}

/* =====================================================
   MOSTRAR CARTILLA
===================================================== */

function mostrarCuadros(){

    const contenedor=document.getElementById("cuadros");

    contenedor.innerHTML="";

    actual().datos.forEach((dato,i)=>{

        const cantidad=dato.circulos.filter(Boolean).length;

        const cuadro=document.createElement("div");

        cuadro.className="cuadro";

        aplicarColorCuadro(cuadro,cantidad);

        const cabecera=document.createElement("div");
        cabecera.className="cabecera-cuadro";

        const numero=document.createElement("span");
        numero.className="numero";
        numero.textContent=i+1;

        const monto=document.createElement("input");

        monto.type="number";
        monto.min="0";
        monto.className="monto";
        monto.value=dato.monto;

        monto.addEventListener("change",()=>{

            const valor=Number(monto.value);

            if(!Number.isFinite(valor)||valor<0){

                monto.value=dato.monto;

                return;

            }

            dato.monto=valor;

            guardar();

            mostrarContador();

        });

        cabecera.append(numero,monto);

        cuadro.appendChild(cabecera);

        dato.personas.forEach((persona,k)=>{

            const fila=document.createElement("div");

            fila.className="persona";

            const nombre=document.createElement("input");

            nombre.type="text";
            nombre.className="nombre";
            nombre.placeholder="Participante "+(k+1);
            nombre.value=persona.nombre;

            if(persona.confirmado){
                nombre.classList.add("confirmado");
            }

            nombre.addEventListener("input",()=>{

                persona.nombre=nombre.value;

                if(!persona.nombre.trim()){
                    persona.confirmado=false;
                }

                nombre.classList.toggle(
                    "confirmado",
                    persona.confirmado
                );

                guardar();

                mostrarContador();

            });

            const confirmar=document.createElement("button");

            confirmar.type="button";
            confirmar.className="confirmar";
            confirmar.textContent=persona.confirmado?"✓":"OK";

            if(persona.confirmado){
                confirmar.classList.add("on");
            }

            confirmar.onclick=()=>{

                if(!persona.nombre.trim()){

                    alert("Escribe un nombre primero.");

                    return;

                }

                persona.confirmado=!persona.confirmado;

                guardar();

                mostrarCuadros();

                mostrarContador();

            };

            fila.append(nombre,confirmar);

            cuadro.appendChild(fila);

        });

        const circulos=document.createElement("div");

        circulos.className="circulos";

        dato.circulos.forEach((activo,j)=>{

            const boton=document.createElement("button");

            boton.type="button";
            boton.className="circulo";

            if(activo){
                boton.classList.add("activo");
            }

            boton.onclick=()=>{

                dato.circulos[j]=!dato.circulos[j];

                guardar();

                mostrarCuadros();

                mostrarContador();

                mostrarHistorialCartillas();

                comprobarFinishManual();

            };

            circulos.appendChild(boton);

        });

        cuadro.appendChild(circulos);

        const progreso=document.createElement("div");

        progreso.className="progreso";
        progreso.textContent=cantidad+" / 5";

        cuadro.appendChild(progreso);

        if(cantidad===4){

            const aviso=document.createElement("div");

            aviso.className="etiqueta-casi";
            aviso.textContent="🟢 ¡FALTA 1!";

            cuadro.appendChild(aviso);

        }

        if(cantidad===5){

            const finish=document.createElement("div");

            finish.className="etiqueta-finish";
            finish.textContent="🏆 GANADOR";

            cuadro.appendChild(finish);

        }

        contenedor.appendChild(cuadro);

    });

}

/* =====================================================
   CONTADOR DE PARTICIPANTES
===================================================== */

function resumenNombres(){

    const cantidades={};

    app.cartillas.forEach(cartilla=>{

        cartilla.datos.forEach(dato=>{

            dato.personas.forEach(persona=>{

                const nombre=persona.nombre.trim();

                if(!nombre) return;

                const clave=nombre.toLocaleLowerCase("es");

                if(!cantidades[clave]){

                    cantidades[clave]={

                        nombre,
                        total:0,
                        confirmados:0

                    };

                }

                cantidades[clave].total++;

                if(persona.confirmado){
                    cantidades[clave].confirmados++;
                }

            });

        });

    });

    return Object.values(cantidades).sort(
        (a,b)=>a.nombre.localeCompare(b.nombre,"es")
    );

}

function mostrarContador(){

    const contenedor=document.getElementById("contador");

    contenedor.innerHTML="";

    const personas=resumenNombres();

    if(!personas.length){

        contenedor.innerHTML=
            '<p class="vacio">Todavía no hay participantes.</p>';

        return;

    }

    personas.forEach(persona=>{

        const elemento=document.createElement("div");

        elemento.className="persona-count";

        elemento.innerHTML=
            "<strong>"+escapar(persona.nombre)+"</strong>"+
            "<div>"+persona.total+" participaciones</div>"+
            '<div class="sub">Confirmadas: '+
            persona.confirmados+"</div>";

        contenedor.appendChild(elemento);

    });

}

/* =====================================================
   HISTORIAL DE CARTILLAS
===================================================== */

function mostrarHistorialCartillas(){

    const contenedor=document.getElementById("historialCartillas");

    contenedor.innerHTML="";

    app.cartillas.forEach(cartilla=>{

        let registros=0;
        let confirmados=0;
        let marcados=0;

        cartilla.datos.forEach(dato=>{

            dato.personas.forEach(persona=>{

                if(persona.nombre.trim()){

                    registros++;

                    if(persona.confirmado){
                        confirmados++;
                    }

                }

            });

            marcados+=dato.circulos.filter(Boolean).length;

        });

        const item=document.createElement("div");

        item.className="hist-item";

        const info=document.createElement("div");

        info.innerHTML=
            '<div class="hname">'+escapar(cartilla.titulo)+'</div>'+
            '<div class="hist-detalle">'+
            registros+" registros · "+
            confirmados+" confirmados · "+
            marcados+"/150 círculos · "+
            cartilla.sorteo.length+" sorteos</div>";

        const acciones=document.createElement("div");

        acciones.className="hist-actions";

        const abrir=document.createElement("button");

        abrir.textContent="Abrir";

        abrir.onclick=()=>cambiarCartilla(cartilla.id);

        const renombrar=document.createElement("button");

        renombrar.textContent="Renombrar";

        renombrar.onclick=()=>{

            const nuevo=prompt("Nuevo nombre:",cartilla.titulo);

            if(nuevo&&nuevo.trim()){

                cartilla.titulo=nuevo.trim();

                guardar();

                iniciar();

            }

        };

        const eliminar=document.createElement("button");

        eliminar.textContent="Eliminar";

        eliminar.onclick=()=>{

            if(cartilla.id===app.actual){

                eliminarActual();

                return;

            }

            if(app.cartillas.length===1){

                alert("Debes conservar una cartilla.");

                return;

            }

            if(!confirm("¿Eliminar esta cartilla?")) return;

            app.cartillas=app.cartillas.filter(
                c=>c.id!==cartilla.id
            );

            guardar();

            iniciar();

        };

        acciones.append(abrir,renombrar,eliminar);

        item.append(info,acciones);

        contenedor.appendChild(item);

    });

}

/* =====================================================
   BOLILLERO
===================================================== */

function contarSalidas(numero){

    return historialActual().filter(
        r=>Number(r.numero)===numero
    ).length;

}

function numerosDisponibles(){

    const disponibles=[];

    for(let numero=1;numero<=30;numero++){

        const dato=actual().datos[numero-1];

        const cantidad=dato.circulos.filter(Boolean).length;

        const libre=dato.circulos.some(c=>!c);

        if(cantidad<5 && libre){

            disponibles.push(numero);

        }

    }

    return disponibles;

}

/* =====================================================
   FUNCIONES PARA LA FASE DE SUSPENSO
===================================================== */

// Mezclar una lista al azar.
function mezclarLista(lista){

    const copia=[...lista];

    for(let i=copia.length-1;i>0;i--){

        const j=Math.floor(Math.random()*(i+1));

        [copia[i],copia[j]]=[copia[j],copia[i]];

    }

    return copia;

}

// Saber cuántos números diferentes ya aparecieron.
function obtenerNumerosQueYaSalieron(){

    return [...new Set(
        historialActual().map(r=>Number(r.numero))
    )];

}

// Preparar los seis números de suspenso.
function prepararNumerosSuspenso(){

    const cartilla=actual();

    if(
        Array.isArray(cartilla.numerosSuspenso) &&
        cartilla.numerosSuspenso.length===NUMEROS_SUSPENSO
    ){

        return;

    }

    const posibles=[];

    for(let numero=1;numero<=30;numero++){

        const cantidad=cartilla.datos[numero-1]
            .circulos.filter(Boolean).length;

        if(cantidad<4){

            posibles.push(numero);

        }

    }

    cartilla.numerosSuspenso=mezclarLista(posibles)
        .slice(0,NUMEROS_SUSPENSO);

    guardar();

}

// Contar cuántos de los seis están a un círculo.
function contarNumerosCasiGanadores(){

    const seleccionados=actual().numerosSuspenso||[];

    return seleccionados.filter(numero=>{

        const cantidad=actual().datos[numero-1]
            .circulos.filter(Boolean).length;

        return cantidad===4;

    }).length;

}

// Elegir el número que recibirá su quinto círculo.
function elegirFinalista(){

    const seleccionados=actual().numerosSuspenso||[];

    const finalistas=seleccionados.filter(numero=>{

        const cantidad=actual().datos[numero-1]
            .circulos.filter(Boolean).length;

        return cantidad===4;

    });

    if(!finalistas.length) return null;

    return finalistas[
        Math.floor(Math.random()*finalistas.length)
    ];

}

/* =====================================================
   BOTÓN AUTOMÁTICO
===================================================== */

function alternarAutomatico(){

    if(sorteoAutomatico){

        detenerAutomatico(true);

        return;

    }

    const ganador=buscarGanador();

    if(ganador!==-1){

        finalizarSorteo(ganador+1);

        return;

    }

    if(numerosDisponibles().length===0){

        alert("No quedan números disponibles.");

        return;

    }

    sorteoAutomatico=true;

    document.getElementById("btnSortear").disabled=false;

    document.getElementById("btnSortear").textContent=
        "⏸ PAUSAR BOLILLERO";

    document.getElementById("maquina").classList.add("girando");

    document.getElementById("estadoSorteo").textContent=
        "🎱 ¡Preparando bolillero!";

    temporizadorSorteo=setTimeout(sorteoPaso,1200);

}

function detenerAutomatico(mostrarMensaje=true){

    sorteoAutomatico=false;

    clearTimeout(temporizadorSorteo);

    temporizadorSorteo=null;

    document.getElementById("maquina")
        .classList.remove("girando");

    const boton=document.getElementById("btnSortear");

    boton.disabled=false;

    boton.textContent="▶ CONTINUAR BOLILLERO";

    if(mostrarMensaje){

        document.getElementById("estadoSorteo").textContent=
            "Sorteo pausado.";

    }

}

/* =====================================================
   LANZAMIENTO DE NÚMEROS
===================================================== */

function sorteoPaso(){

    if(!sorteoAutomatico) return;

    const ganador=buscarGanador();

    if(ganador!==-1){

        finalizarSorteo(ganador+1);

        return;

    }

    const disponibles=numerosDisponibles();

    if(!disponibles.length){

        detenerAutomatico(false);

        document.getElementById("estadoSorteo").textContent=
            "No quedan números disponibles.";

        return;

    }

    let candidatos=[];

    const numerosQueYaSalieron=
        obtenerNumerosQueYaSalieron();

    /* -----------------------------------------------
       ETAPA 1:
       TODOS LOS NÚMEROS DEL 1 AL 30 DEBEN APARECER.
    ------------------------------------------------ */

    const numerosSinSalir=disponibles.filter(numero=>
        !numerosQueYaSalieron.includes(numero)
    );

    if(numerosSinSalir.length>0){

        candidatos=numerosSinSalir;

    }else{

        /* -------------------------------------------
           ETAPA 2:
           PREPARAR SEIS NÚMEROS PARA EL SUSPENSO.
        -------------------------------------------- */

        prepararNumerosSuspenso();

        const seleccionados=actual().numerosSuspenso||[];

        const casiGanadores=seleccionados.filter(numero=>{

            const cantidad=actual().datos[numero-1]
                .circulos.filter(Boolean).length;

            return cantidad===4;

        });

        /* -------------------------------------------
           ETAPA 3:
           SI YA HAY SEIS CON 4/5, ELEGIR GANADOR.
        -------------------------------------------- */

        if(casiGanadores.length>=NUMEROS_SUSPENSO){

            const finalista=elegirFinalista();

            candidatos=finalista?[finalista]:[];

        }else{

            /* ---------------------------------------
               ETAPA 4:
               LLEVAR LOS SEIS NÚMEROS HASTA 4/5.
               NINGUNO PUEDE COMPLETARSE TODAVÍA.
            ---------------------------------------- */

            candidatos=seleccionados.filter(numero=>{

                const cantidad=actual().datos[numero-1]
                    .circulos.filter(Boolean).length;

                return cantidad<4;

            });

        }

    }

    if(!candidatos.length){

        detenerAutomatico(false);

        document.getElementById("estadoSorteo").textContent=
            "No se encontraron números disponibles.";

        return;

    }

    const numero=candidatos[
        Math.floor(Math.random()*candidatos.length)
    ];

    const dato=actual().datos[numero-1];

    const cantidadAntes=dato.circulos.filter(Boolean).length;

    const circuloLibre=dato.circulos.findIndex(c=>!c);

    if(circuloLibre===-1){

        temporizadorSorteo=setTimeout(sorteoPaso,3000);

        return;

    }

    // Marcar un círculo.
    dato.circulos[circuloLibre]=true;

    // Registrar el número.
    historialActual().push({

        numero,

        orden:historialActual().length+1,

        fecha:new Date().toLocaleString()

    });

    guardar();

    // Mostrar número.
    document.getElementById("numeroSorteado").textContent=numero;

    // Animar bola.
    const bola=document.getElementById("bolaActual");

    bola.classList.remove("animar");

    void bola.offsetWidth;

    bola.classList.add("animar");

    // Anunciar número.
    document.getElementById("estadoSorteo").textContent=
        "🔊 NÚMERO "+numero;

    decirNumero(numero);

    // Actualizar pantalla.
    mostrarCuadros();

    mostrarContador();

    mostrarHistorialCartillas();

    mostrarHistorialSorteo();

    const cantidadNueva=dato.circulos.filter(Boolean).length;

    /* -----------------------------------------------
       SI LLEGÓ A 5, ES EL GANADOR.
    ------------------------------------------------ */

    if(cantidadNueva===5){

        finalizarSorteo(numero);

        return;

    }

    /* -----------------------------------------------
       MENSAJE DE SUSPENSO CUANDO HAY SEIS.
    ------------------------------------------------ */

    if(
        actual().numerosSuspenso?.length===NUMEROS_SUSPENSO &&
        contarNumerosCasiGanadores()>=NUMEROS_SUSPENSO
    ){

        document.getElementById("estadoSorteo").textContent=
            "🔥 ¡HAY 6 NÚMEROS A UNO DE GANAR!";

    }

    // Esperar tres segundos para el siguiente número.
    temporizadorSorteo=setTimeout(()=>{

        if(sorteoAutomatico){

            sorteoPaso();

        }

    },3000);

}

/* =====================================================
   GANADOR
===================================================== */

function buscarGanador(){

    return actual().datos.findIndex(
        dato=>dato.circulos.filter(Boolean).length===5
    );

}

function comprobarFinishManual(){

    const ganador=buscarGanador();

    if(ganador!==-1){

        finalizarSorteo(ganador+1);

    }

}

function finalizarSorteo(numero){

    detenerAutomatico(false);

    const boton=document.getElementById("btnSortear");

    boton.textContent="🏆 ¡FINISH!";

    boton.disabled=true;

    const estado=document.getElementById("estadoSorteo");

    estado.classList.add("finish");

    estado.textContent=
        "🏆 ¡FINISH! ¡Ganó el número "+numero+"!";

    if("speechSynthesis" in window){

        window.speechSynthesis.cancel();

        const mensaje=new SpeechSynthesisUtterance(
            "Finish. Ganó el número "+numero
        );

        if(vozSeleccionada){

            mensaje.voice=vozSeleccionada;

        }

        mensaje.lang=vozSeleccionada
            ?vozSeleccionada.lang
            :"es-PE";

        mensaje.rate=.95;

        mensaje.pitch=1.35;

        window.speechSynthesis.speak(mensaje);

    }

    guardar();

    mostrarCuadros();

    mostrarHistorialSorteo();

    mostrarContador();

    mostrarHistorialCartillas();

}

/* =====================================================
   HISTORIAL DE NÚMEROS
===================================================== */

function mostrarHistorialSorteo(){

    const historial=historialActual();

    const contenedor=document.getElementById("historialSorteo");

    contenedor.innerHTML="";

    document.getElementById("cantidadHistorial").textContent=
        historial.length;

    document.getElementById("totalSorteados").textContent=
        historial.length;

    const porcentaje=Math.min(
        100,
        historial.length/TOTAL_MARCAS*100
    );

    document.getElementById("barraProgreso").style.width=
        porcentaje+"%";

    if(!historial.length){

        contenedor.innerHTML=
            '<p class="vacio">Todavía no hay números sorteados.</p>';

        document.getElementById("numeroSorteado").textContent="?";

        return;

    }

    historial.forEach((registro,i)=>{

        const bolilla=document.createElement("button");

        bolilla.type="button";

        bolilla.className="bolilla-historial";

        bolilla.textContent=registro.numero;

        bolilla.title=
            "Sorteo #"+(i+1)+
            " · Número "+registro.numero+
            " · "+registro.fecha;

        if(contarSalidas(Number(registro.numero))===5){

            bolilla.classList.add("finish");

        }

        bolilla.onclick=()=>{

            alert(
                "SORTEO #"+(i+1)+
                "\nNúmero: "+registro.numero+
                "\nFecha: "+registro.fecha+
                "\nVeces que salió: "+
                contarSalidas(Number(registro.numero))
            );

        };

        contenedor.appendChild(bolilla);

    });

    document.getElementById("numeroSorteado").textContent=
        historial[historial.length-1].numero;

}

/* =====================================================
   REINICIAR
===================================================== */

function reiniciarCirculos(){

    if(!confirm(
        "¿Reiniciar círculos e historial? Se conservarán los nombres."
    )) return;

    detenerAutomatico(false);

    actual().datos.forEach(dato=>{

        dato.circulos=Array(5).fill(false);

    });

    actual().sorteo=[];

    actual().numerosSuspenso=[];

    guardar();

    iniciar();

}

function reiniciarSorteo(){

    if(!confirm(
        "¿Reiniciar bolillero, historial y círculos de esta cartilla?"
    )) return;

    detenerAutomatico(false);

    actual().sorteo=[];

    actual().numerosSuspenso=[];

    actual().datos.forEach(dato=>{

        dato.circulos=Array(5).fill(false);

    });

    guardar();

    iniciar();

}

/* =====================================================
   ESTADO DEL BOLILLERO
===================================================== */

function actualizarEstadoBolillero(){

    const ganador=buscarGanador();

    const boton=document.getElementById("btnSortear");

    const estado=document.getElementById("estadoSorteo");

    if(ganador!==-1){

        finalizarSorteo(ganador+1);

        return;

    }

    const disponibles=numerosDisponibles();

    boton.disabled=disponibles.length===0;

    if(disponibles.length===0){

        estado.textContent="No quedan números disponibles.";

    }else if(!sorteoAutomatico){

        boton.textContent="🎱 INICIAR BOLILLERO";

        estado.textContent="¡Lista para comenzar!";

    }

}

/* =====================================================
   INICIAR
===================================================== */

function iniciar(){

    detenerAutomatico(false);

    llenarSelector();

    mostrarCuadros();

    mostrarContador();

    mostrarHistorialCartillas();

    mostrarHistorialSorteo();

    actualizarEstadoBolillero();

}

guardar();

iniciar();
