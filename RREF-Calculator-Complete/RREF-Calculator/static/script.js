// RREF Calculator - Flower Shop Edition
// Frontend screens are preserved; calculations are handled by Flask + SymPy.

const $ = (id) => document.getElementById(id);

const screens = [
  "startScreen", "calculatorScreen", "loadingScreen",
  "initialMatrixScreen", "stepScreen", "rrefScreen", "deliveringScreen"
];

const startBtn = $("startBtn");
const rowsInput = $("rowsInput");
const colsInput = $("colsInput");
const matrixGrid = $("matrixGrid");
const resetBtn = $("resetBtn");
const computeBtn = $("computeBtn");
const monitorOutput = $("monitorOutput");

const initialMatrixGrid = $("initialMatrixGrid");
const stepMatrixGrid = $("stepMatrixGrid");
const rrefMatrixGrid = $("rrefMatrixGrid");

const initialNextBtn = $("initialNextBtn");
const stepBackBtn = $("stepBackBtn");
const stepNextBtn = $("stepNextBtn");
const rrefBackBtn = $("rrefBackBtn");
const rrefEndBtn = $("rrefEndBtn");
const restartBtn = $("restartBtn");

let calculation = null;
let currentStepIndex = 0;
let loadingTimer = null;

function showScreen(screenId) {
  screens.forEach((id) => $(id)?.classList.add("hidden"));
  $(screenId)?.classList.remove("hidden");
}

function boundedDimension(input) {
  const parsed = Number.parseInt(input.value, 10);
  return Math.min(6, Math.max(1, Number.isFinite(parsed) ? parsed : 1));
}

function buildMatrixInputs(preserveValues = false) {
  if (!matrixGrid) return;

  const oldValues = preserveValues
    ? Array.from(matrixGrid.querySelectorAll(".matrix-cell"), (cell) => cell.value)
    : [];

  const rows = boundedDimension(rowsInput);
  const cols = boundedDimension(colsInput);

  rowsInput.value = rows;
  colsInput.value = cols;
  matrixGrid.innerHTML = "";
  matrixGrid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "decimal";
      input.placeholder = "0";
      input.setAttribute("aria-label", `Row ${r + 1}, column ${c + 1}`);
      input.className = "pill-input matrix-cell";
      input.dataset.row = r;
      input.dataset.col = c;
      input.value = oldValues[r * cols + c] ?? "";
      matrixGrid.appendChild(input);
    }
  }
}

function collectMatrix() {
  const rows = boundedDimension(rowsInput);
  const cols = boundedDimension(colsInput);
  const cells = Array.from(matrixGrid.querySelectorAll(".matrix-cell"));

  if (cells.length !== rows * cols) {
    throw new Error("Please check your matrix dimensions.");
  }

  const values = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const value = cells[r * cols + c].value.trim();
      if (value === "") {
        throw new Error(`Please fill in Row ${r + 1}, Column ${c + 1}.`);
      }
      // Accept integers, decimals, and simple fractions (e.g. -3/4).
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d*)?|\.\d+))?$/.test(value)) {
        throw new Error(`Invalid number at Row ${r + 1}, Column ${c + 1}.`);
      }
      if (value.includes("/") && Number(value.split("/")[1]) === 0) {
        throw new Error("A fraction cannot have zero as its denominator.");
      }
      row.push(value);
    }
    values.push(row);
  }
  return values;
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") return "";
  return String(value);
}

function renderBoardGrid(container, matrix, pivot = null) {
  if (!container) return;
  container.innerHTML = "";

  if (!Array.isArray(matrix) || matrix.length === 0) return;

  const columns = matrix[0].length;
  container.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;

  matrix.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      const cell = document.createElement("div");
      cell.className = "board-pill";
      cell.textContent = formatNumber(value);
      if (pivot && rowIndex === pivot[0] && colIndex === pivot[1]) {
        cell.classList.add("pivot-highlight");
      }
      container.appendChild(cell);
    });
  });
}

function setMonitorMessage(message, isError = false) {
  if (!monitorOutput) return;
  monitorOutput.innerHTML = "";
  const messageBox = document.createElement("div");
  messageBox.className = isError ? "monitor-message error-message" : "monitor-placeholder";
  messageBox.textContent = message;
  monitorOutput.appendChild(messageBox);
}

function renderStepView(index) {
  if (!calculation) return;

  const steps = calculation.steps;
  const step = steps[index];

  if (!step) {
    $("stepTitle").textContent = "NO ROW OPERATIONS";
    $("stepSubtitle").textContent = "THE MATRIX IS ALREADY IN RREF";
    $("stepOp").innerHTML = '<span class="op-symbol">✓</span><span class="op-arrow"> </span>';
    $("stepDescription").textContent = "No row operations were needed. Continue to see the final reduced row echelon form.";
    renderBoardGrid(stepMatrixGrid, calculation.rref);
    stepBackBtn.textContent = "← INITIAL";
    stepNextBtn.innerHTML = "RREF &rarr;";
    return;
  }

  $("stepTitle").textContent = `STEP ${index + 1} OF ${steps.length}`;
  $("stepSubtitle").textContent = step.operation;
  $("stepOp").innerHTML = "";

  const operation = document.createElement("span");
  operation.className = "op-symbol";
  operation.textContent = step.operation;
  const arrow = document.createElement("span");
  arrow.className = "op-arrow";
  arrow.textContent = "↓";
  $("stepOp").append(operation, arrow);

  $("stepDescription").textContent = step.description;
  renderBoardGrid(stepMatrixGrid, step.matrix, step.pivot);
  stepBackBtn.textContent = index === 0 ? "← INITIAL" : "← BACK";
  stepNextBtn.innerHTML = index === steps.length - 1 ? "RREF &rarr;" : "NEXT &rarr;";
}

async function computeRref() {
  let matrix;
  try {
    matrix = collectMatrix();
  } catch (error) {
    setMonitorMessage(error.message, true);
    return;
  }

  computeBtn.disabled = true;
  resetBtn.disabled = true;
  setMonitorMessage("PREPARING YOUR ORDER...");
  showScreen("loadingScreen");

  try {
    const response = await fetch("/api/rref", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ matrix })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Unable to calculate the RREF.");
    }

    calculation = result;
    currentStepIndex = 0;

    // Keep the scissors screen visible briefly as part of the original game flow.
    await new Promise((resolve) => {
      loadingTimer = window.setTimeout(resolve, 1300);
    });

    renderBoardGrid(initialMatrixGrid, calculation.initial);
    showScreen("initialMatrixScreen");
  } catch (error) {
    showScreen("calculatorScreen");
    setMonitorMessage(error.message || "Unable to connect to the calculator.", true);
  } finally {
    computeBtn.disabled = false;
    resetBtn.disabled = false;
  }
}

startBtn?.addEventListener("click", () => showScreen("calculatorScreen"));

rowsInput?.addEventListener("change", () => buildMatrixInputs());
colsInput?.addEventListener("change", () => buildMatrixInputs());

resetBtn?.addEventListener("click", () => {
  matrixGrid.querySelectorAll(".matrix-cell").forEach((cell) => {
    cell.value = "";
  });
  setMonitorMessage("READY FOR MATRIX...");
});

computeBtn?.addEventListener("click", computeRref);

initialNextBtn?.addEventListener("click", () => {
  currentStepIndex = 0;
  renderStepView(currentStepIndex);
  showScreen("stepScreen");
});

stepBackBtn?.addEventListener("click", () => {
  if (currentStepIndex > 0) {
    currentStepIndex--;
    renderStepView(currentStepIndex);
    return;
  }
  showScreen("initialMatrixScreen");
});

stepNextBtn?.addEventListener("click", () => {
  const totalSteps = calculation?.steps?.length ?? 0;
  if (currentStepIndex < totalSteps - 1) {
    currentStepIndex++;
    renderStepView(currentStepIndex);
  } else {
    renderBoardGrid(rrefMatrixGrid, calculation.rref);
    showScreen("rrefScreen");
  }
});

rrefBackBtn?.addEventListener("click", () => {
  if (!calculation) return;
  currentStepIndex = Math.max(0, calculation.steps.length - 1);
  renderStepView(currentStepIndex);
  showScreen("stepScreen");
});

rrefEndBtn?.addEventListener("click", () => showScreen("deliveringScreen"));

restartBtn?.addEventListener("click", () => {
  calculation = null;
  currentStepIndex = 0;
  rowsInput.value = 3;
  colsInput.value = 3;
  buildMatrixInputs();
  setMonitorMessage("READY FOR MATRIX...");
  showScreen("calculatorScreen");
});

// Initial setup
buildMatrixInputs();
