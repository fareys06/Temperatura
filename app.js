
const input = document.getElementById("celsiusInput");
const range = document.getElementById("temperatureRange");

const fahrenheit = document.getElementById("fahrenheitResult");
const waterResult = document.getElementById("waterResult");

const waterIcon = document.getElementById("waterIcon");
const waterState = document.getElementById("waterState");
const waterDescription = document.getElementById("waterDescription");

const formulaOperation = document.getElementById("formulaOperation");
const rangeNumber = document.getElementById("rangeNumber");

const graph = document.getElementById("waterGraph");
const dragPath = document.getElementById("dragPath");

const point = document.getElementById("waterPoint");
const guide = document.getElementById("pointGuide");
const pointText = document.getElementById("pointText");

const graphStatus = document.getElementById("graphStatus");

let currentTemperature = 25;
let dragging = false;


// FORMATO DE NÚMEROS

function formatNumber(value) {
    return Number(value.toFixed(1)).toLocaleString("es-GT", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
    });
}


// IDENTIFICAR ESTADO DEL AGUA

function identifyState(celsius) {

    if (celsius > 100) {
        return {
            state: "gas",
            name: "GASEOSO",
            icon: "☁",
            number: "01",
            description:
                "El agua se encuentra en forma de vapor. Sus partículas se mueven libremente y están muy separadas."
        };
    }

    if (celsius === 100) {
        return {
            state: "transition",
            name: "CONDENSACIÓN",
            icon: "〰",
            number: "01",
            description:
                "A 100 °C se encuentra el punto de cambio entre vapor y líquido. En el enfriamiento, el vapor se condensa."
        };
    }

    if (celsius > 0) {
        return {
            state: "liquid",
            name: "LÍQUIDO",
            icon: "◉",
            number: "02",
            description:
                "El agua fluye, mantiene su volumen y adopta la forma del recipiente que la contiene."
        };
    }

    if (celsius === 0) {
        return {
            state: "transition",
            name: "SOLIDIFICACIÓN",
            icon: "❄",
            number: "03",
            description:
                "A 0 °C ocurre el punto de solidificación. El agua líquida comienza a convertirse en hielo."
        };
    }

    return {
        state: "solid",
        name: "SÓLIDO",
        icon: "❄",
        number: "03",
        description:
            "El agua se encuentra congelada. El hielo tiene una forma y un volumen definidos."
    };
}


// OBTENER POSICIÓN DEL PUNTO SEGÚN CELSIUS

function getGraphPosition(celsius) {

    if (celsius > 100) {

        let p = (120 - celsius) / 20;

        return {
            x: 100 + p * 75,
            y: 55 + p * 35
        };
    }

    if (celsius === 100) {
        return {
            x: 175,
            y: 90
        };
    }

    if (celsius > 0) {

        let p = (100 - celsius) / 100;

        return {
            x: 305 + p * 95,
            y: 90 + p * 145
        };
    }

    if (celsius === 0) {
        return {
            x: 400,
            y: 235
        };
    }

    let p = Math.abs(celsius) / 20;

    return {
        x: 515 + p * 70,
        y: 235 + p * 70
    };
}


// ACTUALIZAR LA POSICIÓN VISUAL

function moveGraphPoint(celsius) {

    let position = getGraphPosition(celsius);

    point.setAttribute("cx", position.x);
    point.setAttribute("cy", position.y);

    guide.setAttribute("x1", position.x);
    guide.setAttribute("x2", position.x);

    guide.setAttribute("y1", position.y + 12);
    guide.setAttribute("y2", 330);

    let labelX = position.x + 15;
    let labelY = position.y - 15;

    if (labelX > 620) {
        labelX = position.x - 85;
    }

    if (labelY < 35) {
        labelY = position.y + 25;
    }

    pointText.setAttribute("x", labelX);
    pointText.setAttribute("y", labelY);

    pointText.textContent = `${formatNumber(celsius)} °C`;

    point.setAttribute("aria-valuenow", celsius);
}


// ACTUALIZAR TODOS LOS RESULTADOS

function calculate(celsius) {

    if (!Number.isFinite(celsius) || celsius < -273.15) {
        return false;
    }

    currentTemperature = celsius;

    // Conversión

    let result = (celsius * 9 / 5) + 32;

    // Estado del agua

    let state = identifyState(celsius);

    // Mostrar Fahrenheit

    fahrenheit.textContent = formatNumber(result);

    // Mostrar información del estado

    waterResult.dataset.state = state.state;

    waterIcon.textContent = state.icon;

    waterState.textContent = state.name;

    waterDescription.textContent = state.description;

    document.getElementById("stateNumber").textContent = state.number;

    // Mostrar fórmula

    formulaOperation.textContent =
        `(${formatNumber(celsius)} × 9/5) + 32 = ${formatNumber(result)} °F`;

    // Sincronizar controles

    input.value = celsius;

    range.value = Math.max(-20, Math.min(120, celsius));

    rangeNumber.textContent = `${formatNumber(celsius)} °C`;

    // Mover punto

    moveGraphPoint(celsius);

    // Actualizar información de la gráfica

    graphStatus.textContent =
        `TEMPERATURA ACTUAL: ${formatNumber(celsius)} °C`;

    return true;
}


// CONVERTIR COORDENADAS DEL MOUSE A COORDENADAS SVG

function getSVGCoordinates(event) {

    let svgPoint = graph.createSVGPoint();

    svgPoint.x = event.clientX;
    svgPoint.y = event.clientY;

    let screenMatrix = graph.getScreenCTM();

    if (!screenMatrix) {
        return null;
    }

    return svgPoint.matrixTransform(screenMatrix.inverse());
}


// ENCONTRAR EL PUNTO MÁS CERCANO A LA CURVA

function findNearestPoint(mouseX, mouseY) {

    const segments = [
        {
            x1: 100, y1: 55,
            x2: 175, y2: 90,
            t1: 120, t2: 100
        },
        {
            x1: 175, y1: 90,
            x2: 305, y2: 90,
            t1: 100, t2: 100
        },
        {
            x1: 305, y1: 90,
            x2: 400, y2: 235,
            t1: 100, t2: 0
        },
        {
            x1: 400, y1: 235,
            x2: 515, y2: 235,
            t1: 0, t2: 0
        },
        {
            x1: 515, y1: 235,
            x2: 585, y2: 305,
            t1: 0, t2: -20
        }
    ];

    let bestDistance = Infinity;
    let bestPoint = null;

    segments.forEach(segment => {

        let dx = segment.x2 - segment.x1;
        let dy = segment.y2 - segment.y1;

        let lengthSquared = dx * dx + dy * dy;

        let projection =
            ((mouseX - segment.x1) * dx +
             (mouseY - segment.y1) * dy) / lengthSquared;

        // Limitar el punto al segmento

        projection = Math.max(0, Math.min(1, projection));

        let x = segment.x1 + projection * dx;
        let y = segment.y1 + projection * dy;

        let distance =
            Math.pow(mouseX - x, 2) +
            Math.pow(mouseY - y, 2);

        if (distance < bestDistance) {

            bestDistance = distance;

            bestPoint = {
                x: x,
                y: y,
                temperature:
                    segment.t1 +
                    projection * (segment.t2 - segment.t1)
            };
        }

    });

    return bestPoint;
}


// INTERACCIÓN DIRECTA CON LA GRÁFICA

function startDragging(event) {

    dragging = true;

    graph.setPointerCapture(event.pointerId);

    dragPath.style.cursor = "grabbing";

    updateFromGraph(event);
}


function updateFromGraph(event) {

    if (!dragging) {
        return;
    }

    let coordinates = getSVGCoordinates(event);

    if (!coordinates) {
        return;
    }

    let nearest = findNearestPoint(
        coordinates.x,
        coordinates.y
    );

    if (nearest) {

        let newTemperature = Number(
            nearest.temperature.toFixed(1)
        );

        calculate(newTemperature);
    }
}


function stopDragging(event) {

    if (!dragging) {
        return;
    }

    dragging = false;

    dragPath.style.cursor = "grab";

    if (graph.hasPointerCapture(event.pointerId)) {
        graph.releasePointerCapture(event.pointerId);
    }
}


// EVENTOS PARA MOVER EL PUNTO

dragPath.addEventListener("pointerdown", startDragging);

point.addEventListener("pointerdown", startDragging);

graph.addEventListener("pointermove", updateFromGraph);

graph.addEventListener("pointerup", stopDragging);

graph.addEventListener("pointercancel", stopDragging);


// NAVEGACIÓN DEL PUNTO CON EL TECLADO

point.addEventListener("keydown", event => {

    if (event.key === "ArrowRight" || event.key === "ArrowUp") {

        event.preventDefault();

        calculate(
            Math.min(120, currentTemperature + 1)
        );
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {

        event.preventDefault();

        calculate(
            Math.max(-20, currentTemperature - 1)
        );
    }

});


// BOTÓN ANALIZAR

document.getElementById("calculateButton")
    .addEventListener("click", () => {

        const value = input.value.trim();

        const celsius = Number(value);

        if (
            value === "" ||
            !Number.isFinite(celsius) ||
            celsius < -273.15
        ) {

            input.setCustomValidity(
                "Ingresa una temperatura válida. El mínimo es -273.15 °C."
            );

            input.reportValidity();

            return;
        }

        input.setCustomValidity("");

        calculate(celsius);
    });


// ACTUALIZACIÓN AL PRESIONAR ENTER

input.addEventListener("keydown", event => {

    if (event.key === "Enter") {

        document.getElementById("calculateButton").click();

    }

});


// CONTROL DESLIZANTE

range.addEventListener("input", () => {

    calculate(Number(range.value));

});


// BOTONES DE TEMPERATURA

document.querySelectorAll("[data-value]").forEach(button => {

    button.addEventListener("click", () => {

        calculate(Number(button.dataset.value));

    });

});


// REINICIAR

document.getElementById("resetButton")
    .addEventListener("click", () => {

        calculate(25);

    });


// INICIAR CON TEMPERATURA DE 25 °C

calculate(25);
