// ===========================================
// script.js - SIMPLETRON Simulator
//
// Sections:
//   1. Memory and registers
//   2. Display
//   3. Program loader
//   4. Instructions
//   5. Fetch-decode-execute
//   6. Run, Step, Pause, Reset
//   7. Explanations
//
// To add a new instruction: write its function in section 4 and
// add one line to instructionTable (also in section 4).
// ===========================================


// ===========================================
// 1. MEMORY AND REGISTERS
// ===========================================

// The Simpletron has 100 memory locations (00 to 99).
// Instructions and data are stored in the SAME array.
const MEMORY_SIZE = 100;
let memory = [];

// isLoaded[address] is true if that location was part of the program.
// Used ONLY to color the memory grid (instruction / data / unused).
let isLoaded = [];

// The five registers of the Simpletron
let accumulator = 0;          // holds the value being worked on
let programCounter = 0;       // address of the NEXT instruction to execute
let instructionRegister = 0;  // the instruction being executed
let operationCode = 0;        // first 2 digits of the instruction
let operand = 0;              // last 2 digits of the instruction

// Extra information for the display (not part of the real machine)
let status = "Not loaded";    // Not loaded, Ready, Running, Paused, Halted, Error
let accessedAddress = -1;     // memory used by the last instruction (-1 = none)

// A word is a signed four-digit number: -9999 to +9999
const MIN_WORD = -9999;
const MAX_WORD = 9999;


// Sets all 100 memory locations to +0000.
function clearMemory() {
    for (let address = 0; address < MEMORY_SIZE; address++) {
        memory[address] = 0;
        isLoaded[address] = false;
    }
}

// Sets all registers back to 0.
function resetRegisters() {
    accumulator = 0;
    programCounter = 0;
    instructionRegister = 0;
    operationCode = 0;
    operand = 0;
    accessedAddress = -1;
}

// Returns true if the value fits in one Simpletron word (-9999 to +9999).
function isValidWord(value) {
    return Number.isInteger(value) && value >= MIN_WORD && value <= MAX_WORD;
}

// Turns a number into a signed four-digit word.
// Examples: 25 -> "+0025",  -1 -> "-0001",  0 -> "+0000"
function formatWord(value) {
    let sign = "+";
    if (value < 0) {
        sign = "-";
    }
    let digits = String(Math.abs(value)).padStart(4, "0");
    return sign + digits;
}

// Turns a number into two digits.  Example: 7 -> "07"
function formatTwoDigits(value) {
    return String(value).padStart(2, "0");
}


// ===========================================
// 2. DISPLAY
// These functions copy the values from the
// variables above onto the web page.
// ===========================================

// Shows the five registers (same format as the professor's dump).
function displayRegisters() {
    document.getElementById("accumulator").textContent = formatWord(accumulator);
    document.getElementById("programCounter").textContent = formatTwoDigits(programCounter);
    document.getElementById("instructionRegister").textContent = formatWord(instructionRegister);
    document.getElementById("operationCode").textContent = formatTwoDigits(operationCode);
    document.getElementById("operand").textContent = formatTwoDigits(operand);
}

// Decides the background color of a memory cell.
// This is ONLY A GUESS for the display (see Readme, decision D6):
// the real Simpletron cannot tell instructions from data.
function getCellType(address) {
    if (isLoaded[address] == false) {
        return "unused";
    }
    let word = memory[address];
    let opcode = Math.floor(word / 100);
    if (word >= 0 && instructionTable[opcode] != undefined) {
        return "instruction";   // first 2 digits are a valid operation code
    }
    return "data";
}

// Draws the memory grid: 10 rows (00, 10, ... 90) x 10 columns (0 to 9),
// the same layout as the professor's memory dump.
function displayMemory() {
    // Header row with the column numbers 0 to 9
    let html = "<tr><th></th>";
    for (let column = 0; column < 10; column++) {
        html += "<th>" + column + "</th>";
    }
    html += "</tr>";

    // One row for every 10 memory locations
    for (let row = 0; row < 10; row++) {
        html += "<tr><th>" + formatTwoDigits(row * 10) + "</th>";

        for (let column = 0; column < 10; column++) {
            let address = row * 10 + column;
            let cellClass = getCellType(address);

            // Blue box: where the Program Counter points (next instruction)
            let programIsActive = (status == "Ready" || status == "Running" || status == "Paused");
            if (programIsActive && address == programCounter) {
                cellClass += " current";
            }
            // Orange box: memory read or written by the last instruction
            if (address == accessedAddress) {
                cellClass += " accessed";
            }

            html += "<td class='" + cellClass + "'>" + formatWord(memory[address]) + "</td>";
        }
        html += "</tr>";
    }

    document.getElementById("memory").innerHTML = html;
}

// Shows the status text (Ready, Running, Halted, ...).
function displayStatus() {
    document.getElementById("status").textContent = status;
}

// Updates everything on the screen at once.
function updateDisplay() {
    displayRegisters();
    displayMemory();
    displayStatus();
}

// Adds one line to the Output console.
// If isError is true, the line is shown in red.
function printToConsole(message, isError) {
    let line = document.createElement("div");
    line.textContent = message;
    if (isError == true) {
        line.className = "error";
    }
    let consoleBox = document.getElementById("console");
    consoleBox.appendChild(line);
    consoleBox.scrollTop = consoleBox.scrollHeight;   // scroll to the newest line
}

// Removes all lines from the Output console.
function clearConsole() {
    document.getElementById("console").innerHTML = "";
}


// ===========================================
// 3. PROGRAM LOADER
// ===========================================

// Called when the user chooses a file with the "Open .sml file" button.
// It only copies the file's text into the Program box. The user can
// still edit it, then press "Load Program" (same as a typed program).
function openFile(fileInput) {
    let file = fileInput.files[0];
    if (file == undefined) {
        return;   // the user cancelled
    }

    let reader = new FileReader();

    // This runs when the browser has finished reading the file
    reader.onload = function () {
        document.getElementById("editor").value = reader.result;
        printToConsole("Opened file: " + file.name + ". Press Load Program to load it.");
    };

    reader.readAsText(file);

    // Clear the chooser so the same file can be opened again later
    fileInput.value = "";
}


// Called by the "Load Program" button.
// Reads the Program box line by line and puts each word into memory.
//
// Each line looks like:   00  1007  ; Read A
//   - first number  = memory address (00 to 99)
//   - second number = the word, a signed four-digit number (1007, +1007, -0001)
//   - anything after ";" is a comment
//
// The program is checked FIRST. Memory is only changed if there are
// no errors, so a bad program is never half-loaded.
function loadProgram() {
    stopRunTimer();   // if a program is running, stop it first

    let programText = document.getElementById("editor").value;
    let lines = programText.split("\n");

    let addresses = [];   // addresses found in the program
    let words = [];       // the word for each address (same position)
    let errors = [];      // error messages

    for (let i = 0; i < lines.length; i++) {
        let lineNumber = i + 1;
        let line = lines[i];

        // 1. Remove the comment (everything after ";")
        let commentStart = line.indexOf(";");
        if (commentStart != -1) {
            line = line.substring(0, commentStart);
        }

        // 2. Remove spaces/tabs at the start and end. Skip empty lines.
        line = line.trim();
        if (line == "") {
            continue;
        }

        // 3. Split the line into parts wherever there are spaces or tabs.
        //    /\s+/ means "one or more spaces or tabs".
        let parts = line.split(/\s+/);
        if (parts.length != 2) {
            errors.push("Line " + lineNumber + ": expected an address and a word, like  00 1007");
            continue;
        }
        let addressText = parts[0];
        let wordText = parts[1];

        // 4. Check the address: digits only, from 00 to 99
        //    /^\d+$/ means "only digits from start to end".
        if (/^\d+$/.test(addressText) == false) {
            errors.push("Line " + lineNumber + ": invalid address '" + addressText + "'");
            continue;
        }
        let address = Number(addressText);
        if (address < 0 || address >= MEMORY_SIZE) {
            errors.push("Line " + lineNumber + ": address " + addressText + " is outside memory (00-99)");
            continue;
        }

        // 5. Check the word: optional + or - sign, then exactly 4 digits
        //    /^[+-]?\d{4}$/ means "maybe a + or -, then 4 digits, nothing else".
        if (/^[+-]?\d{4}$/.test(wordText) == false) {
            errors.push("Line " + lineNumber + ": invalid word '" + wordText +
                        "' (must be a signed four-digit number, like 1007 or -0001)");
            continue;
        }
        let word = Number(wordText);

        // 6. The same address must not be used twice
        if (addresses.includes(address)) {
            errors.push("Line " + lineNumber + ": address " + formatTwoDigits(address) + " is used more than once");
            continue;
        }

        addresses.push(address);
        words.push(word);
    }

    if (errors.length == 0 && addresses.length == 0) {
        errors.push("The program is empty.");
    }

    clearConsole();

    // If there were errors: show them all and do NOT load the program
    if (errors.length > 0) {
        for (let i = 0; i < errors.length; i++) {
            printToConsole(errors[i], true);
        }
        printToConsole("Program NOT loaded. Fix the errors and press Load Program again.", true);
        clearMemory();
        resetRegisters();
        status = "Not loaded";
        updateDisplay();
        return false;
    }

    // No errors: start with clean memory and registers, then load the words.
    // Locations that are not in the program stay +0000.
    clearMemory();
    resetRegisters();
    for (let i = 0; i < addresses.length; i++) {
        memory[addresses[i]] = words[i];
        isLoaded[addresses[i]] = true;
    }

    // Execution always starts at location 00 (resetRegisters set PC to 0)
    status = "Ready";
    printToConsole("*** Welcome to Simpletron ***");
    printToConsole("*** Program loaded successfully ***");
    document.getElementById("explanation").textContent =
        "Program loaded. Press Run to run it, or Step to run one instruction at a time.";
    updateDisplay();
    return true;
}


// ===========================================
// 4. INSTRUCTIONS
// One function for each SML instruction.
// "operand" is the last 2 digits of the instruction (dd).
// ===========================================

// ----- Helper functions used by the instructions -----

// Stops the program and shows an error message in red.
function stopWithError(message) {
    status = "Error";
    printToConsole("ERROR: " + message, true);
    printToConsole("Program terminated with an error.", true);
}

// Puts a new value into the accumulator, but only if it fits in a word.
// If it does not fit (-9999 to +9999), the program stops (decision D2).
function setAccumulator(value) {
    if (isValidWord(value) == false) {
        stopWithError("Accumulator overflow. The result " + value +
                      " is outside the range -9999 to +9999.");
        return;
    }
    accumulator = value;
}

// Integer division that rounds toward zero (decision D4).
// Example: 7 / 2 = 3,  -7 / 2 = -3
function divide(number, divisor) {
    return Math.trunc(number / divisor);
}

// Remainder with the same sign as the number (decision D4).
// JavaScript's % operator already works this way.
// Example: 7 % 2 = 1,  -7 % 2 = -1
function modulo(number, divisor) {
    return number % divisor;
}

// Asks the user for a number with a popup box (decision D3).
// Keeps asking until the input is a whole number from -9999 to +9999.
// Returns the number, or null if the user pressed Cancel.
function askForNumber() {
    let message = "Enter a number (-9999 to +9999):";
    while (true) {
        let text = prompt(message);
        if (text == null) {
            return null;   // the user pressed Cancel
        }
        text = text.trim();
        // Optional + or - sign, then one or more digits
        if (/^[+-]?\d+$/.test(text) && isValidWord(Number(text))) {
            return Number(text);
        }
        printToConsole("Invalid input '" + text + "'. Please enter a whole number from -9999 to +9999.", true);
        message = "Invalid input. Enter a whole number from -9999 to +9999:";
    }
}


// ----- Input/Output operations -----

// 10dd  READ: [dd] <-- keyboard
function executeRead() {
    let value = askForNumber();
    if (value == null) {
        // Cancel: pause the program and go back to this READ instruction,
        // so it asks again when the user presses Run or Step.
        programCounter = programCounter - 1;
        status = "Paused";
        printToConsole("Input cancelled. Program paused.");
        return;
    }
    printToConsole("? " + value);
    memory[operand] = value;
    accessedAddress = operand;
}

// 11dd  WRITE: [dd] --> screen
function executeWrite() {
    printToConsole("> " + memory[operand]);
    accessedAddress = operand;
}

// 1200  WRITEA: accumulator --> screen  (from the instruction guide)
function executeWriteAccumulator() {
    printToConsole("> " + accumulator);
}

// 13dd  WRITEI: dd --> screen  (from the instruction guide)
function executeWriteImmediate() {
    printToConsole("> " + operand);
}


// ----- Load/Store operations -----

// 20dd  LOADM: accumulator <-- [dd]
function executeLoadM() {
    setAccumulator(memory[operand]);
    accessedAddress = operand;
}

// 21dd  STORE: accumulator --> [dd]
function executeStore() {
    memory[operand] = accumulator;
    isLoaded[operand] = true;   // this location is now used (for the colors)
    accessedAddress = operand;
}

// 22dd  LOADI: accumulator <-- dd
function executeLoadI() {
    setAccumulator(operand);
}


// ----- Arithmetic operations: the value comes from memory [dd] -----

// 30dd  ADDM: accumulator <-- accumulator + [dd]
function executeAddM() {
    setAccumulator(accumulator + memory[operand]);
    accessedAddress = operand;
}

// 31dd  SUBM: accumulator <-- accumulator - [dd]
function executeSubM() {
    setAccumulator(accumulator - memory[operand]);
    accessedAddress = operand;
}

// 32dd  DIVM: accumulator <-- accumulator / [dd]
function executeDivM() {
    accessedAddress = operand;
    if (memory[operand] == 0) {
        stopWithError("Division by zero. Memory location " + formatTwoDigits(operand) + " contains 0.");
        return;
    }
    setAccumulator(divide(accumulator, memory[operand]));
}

// 33dd  MODM: accumulator <-- accumulator % [dd]
function executeModM() {
    accessedAddress = operand;
    if (memory[operand] == 0) {
        stopWithError("Division by zero (modulo). Memory location " + formatTwoDigits(operand) + " contains 0.");
        return;
    }
    setAccumulator(modulo(accumulator, memory[operand]));
}

// 34dd  MULM: accumulator <-- accumulator * [dd]
function executeMulM() {
    setAccumulator(accumulator * memory[operand]);
    accessedAddress = operand;
}


// ----- Arithmetic operations: the value is the operand dd itself -----

// 35dd  ADDI: accumulator <-- accumulator + dd
function executeAddI() {
    setAccumulator(accumulator + operand);
}

// 36dd  SUBI: accumulator <-- accumulator - dd
function executeSubI() {
    setAccumulator(accumulator - operand);
}

// 37dd  DIVI: accumulator <-- accumulator / dd
function executeDivI() {
    if (operand == 0) {
        stopWithError("Division by zero. The immediate value is 00.");
        return;
    }
    setAccumulator(divide(accumulator, operand));
}

// 38dd  MODI: accumulator <-- accumulator % dd
function executeModI() {
    if (operand == 0) {
        stopWithError("Division by zero (modulo). The immediate value is 00.");
        return;
    }
    setAccumulator(modulo(accumulator, operand));
}

// 39dd  MULI: accumulator <-- accumulator * dd
function executeMulI() {
    setAccumulator(accumulator * operand);
}


// ----- Transfer of control operations -----

// 40dd  JMP: jump to location dd
function executeJmp() {
    programCounter = operand;
}

// 41dd  JN: jump to location dd if the accumulator is negative
function executeJn() {
    if (accumulator < 0) {
        programCounter = operand;
    }
}

// 42dd  JZ: jump to location dd if the accumulator is zero
function executeJz() {
    if (accumulator == 0) {
        programCounter = operand;
    }
}

// 4300  HALT: stop the program
function executeHalt() {
    status = "Halted";
    printToConsole("Program terminated normally...");
}


// ----- The instruction table -----
// Connects each operation code to its name, its function, and a
// beginner-friendly description ({dd} is replaced by the operand).
// TO ADD A NEW INSTRUCTION: write its function above, then add one line here.
const instructionTable = {
    10: { name: "READ",   execute: executeRead,             description: "reads a number from the keyboard and stores it in memory location {dd}." },
    11: { name: "WRITE",  execute: executeWrite,            description: "displays the value stored in memory location {dd} on the screen." },
    12: { name: "WRITEA", execute: executeWriteAccumulator, description: "displays the value of the accumulator on the screen." },
    13: { name: "WRITEI", execute: executeWriteImmediate,   description: "displays the number {dd} on the screen." },
    20: { name: "LOADM",  execute: executeLoadM,            description: "copies the value stored in memory location {dd} into the accumulator." },
    21: { name: "STORE",  execute: executeStore,            description: "copies the value of the accumulator into memory location {dd}." },
    22: { name: "LOADI",  execute: executeLoadI,            description: "puts the number {dd} itself into the accumulator." },
    30: { name: "ADDM",   execute: executeAddM,             description: "adds the value stored in memory location {dd} to the accumulator." },
    31: { name: "SUBM",   execute: executeSubM,             description: "subtracts the value stored in memory location {dd} from the accumulator." },
    32: { name: "DIVM",   execute: executeDivM,             description: "divides the accumulator by the value stored in memory location {dd} (the decimal part is dropped)." },
    33: { name: "MODM",   execute: executeModM,             description: "divides the accumulator by the value stored in memory location {dd} and keeps the remainder." },
    34: { name: "MULM",   execute: executeMulM,             description: "multiplies the accumulator by the value stored in memory location {dd}." },
    35: { name: "ADDI",   execute: executeAddI,             description: "adds the number {dd} to the accumulator." },
    36: { name: "SUBI",   execute: executeSubI,             description: "subtracts the number {dd} from the accumulator." },
    37: { name: "DIVI",   execute: executeDivI,             description: "divides the accumulator by the number {dd} (the decimal part is dropped)." },
    38: { name: "MODI",   execute: executeModI,             description: "divides the accumulator by the number {dd} and keeps the remainder." },
    39: { name: "MULI",   execute: executeMulI,             description: "multiplies the accumulator by the number {dd}." },
    40: { name: "JMP",    execute: executeJmp,              description: "jumps to memory location {dd}. The next instruction will come from there." },
    41: { name: "JN",     execute: executeJn,               description: "jumps to memory location {dd} if the accumulator is negative. Otherwise it continues with the next instruction." },
    42: { name: "JZ",     execute: executeJz,               description: "jumps to memory location {dd} if the accumulator is zero. Otherwise it continues with the next instruction." },
    43: { name: "HALT",   execute: executeHalt,             description: "stops the program." }
};


// ===========================================
// 5. FETCH-DECODE-EXECUTE
// ===========================================

// Address of the instruction that was executed last (used by the
// explanation). -1 means nothing has been executed yet.
let lastInstructionAddress = -1;

// Executes exactly ONE instruction, following the professor's steps.
function executeOneInstruction() {
    accessedAddress = -1;   // nothing accessed yet by this instruction

    // The Program Counter must point inside memory (00 to 99)
    if (programCounter < 0 || programCounter >= MEMORY_SIZE) {
        stopWithError("Execution beyond memory boundaries. The Program Counter is " +
                      programCounter + ", but memory ends at 99.");
        document.getElementById("explanation").textContent =
            "The Program Counter is " + programCounter + ", but memory only goes up to 99.\n" +
            "The program ran past the end of memory without a HALT instruction.";
        updateDisplay();
        return;
    }

    // ---- FETCH ----
    // 1. Copy the instruction at the Program Counter into the Instruction Register
    lastInstructionAddress = programCounter;
    instructionRegister = memory[programCounter];

    // 2. Increment the Program Counter so it points to the next instruction
    programCounter = programCounter + 1;

    // ---- DECODE ----
    // 3. First 2 digits = operation code, last 2 digits = operand
    //    Example: 3008 -> 3008 / 100 = 30 (opcode),  3008 % 100 = 08 (operand)
    let digits = Math.abs(instructionRegister);
    operationCode = Math.floor(digits / 100);
    operand = digits % 100;

    // 4. Find the instruction in the table. A negative word or an unknown
    //    operation code is not a valid instruction (decision D5).
    let instruction = instructionTable[operationCode];
    if (instructionRegister < 0 || instruction == undefined) {
        stopWithError("Invalid operation code. The word " + formatWord(instructionRegister) +
                      " at location " + formatTwoDigits(lastInstructionAddress) +
                      " is not a valid instruction.");
        showExplanation();
        updateDisplay();
        return;
    }

    // ---- EXECUTE ----
    // 5. Run the function for this instruction
    instruction.execute();

    // 6. Show the explanation, the new registers and memory on the screen
    showExplanation();
    updateDisplay();
}


// ===========================================
// 6. RUN, STEP, PAUSE, RESET
// ===========================================

// Run executes one instruction every RUN_DELAY milliseconds, so you can
// watch the blue box move through memory. setInterval calls the function
// again and again until clearInterval stops it.
const RUN_DELAY = 150;
let runTimer = null;      // the timer used by Run (null = not running)

// Stops the Run timer (if it is running).
function stopRunTimer() {
    if (runTimer != null) {
        clearInterval(runTimer);
        runTimer = null;
    }
}

// Returns true if the program can execute another instruction.
// If it cannot, a message in the console explains why.
function canExecute() {
    if (status == "Not loaded") {
        printToConsole("Load a program first (press Load Program).");
        return false;
    }
    if (status == "Halted" || status == "Error") {
        printToConsole("The program has ended. Press Reset to run it again.");
        return false;
    }
    return true;   // Ready or Paused
}

// RUN button: executes the program until HALT, an error, or Pause.
function runProgram() {
    if (status == "Running") {
        return;   // already running
    }
    if (canExecute() == false) {
        return;
    }
    status = "Running";
    displayStatus();
    runTimer = setInterval(runNextInstruction, RUN_DELAY);
}

// Called by the timer during Run: one instruction each time.
function runNextInstruction() {
    executeOneInstruction();
    // HALT, an error, or Cancel on input changes the status: stop the timer
    if (status != "Running") {
        stopRunTimer();
    }
}

// STEP button: executes exactly ONE instruction.
function stepProgram() {
    if (status == "Running") {
        printToConsole("The program is running. Press Pause first.");
        return;
    }
    if (canExecute() == false) {
        return;
    }
    status = "Paused";   // between steps the program waits for the next Step
    executeOneInstruction();
}

// PAUSE button: stops a Run. Run or Step continues from the same place.
function pauseProgram() {
    if (status != "Running") {
        printToConsole("Nothing to pause. The program is not running.");
        return;
    }
    stopRunTimer();
    status = "Paused";
    printToConsole("Program paused. Press Run to continue, or Step to go one instruction at a time.");
    updateDisplay();
}

// RESET button: stops the program and loads it again from the Program box,
// so memory and registers go back to the start (PC = 00).
function resetProgram() {
    stopRunTimer();
    loadProgram();
}


// ===========================================
// 7. EXPLANATIONS
// Shows what the last instruction did, in simple words.
// ===========================================

function showExplanation() {
    let text = "Instruction: " + formatWord(instructionRegister) +
               "   (from memory location " + formatTwoDigits(lastInstructionAddress) + ")\n";
    text += "Opcode: " + formatTwoDigits(operationCode);

    let instruction = instructionTable[operationCode];

    // Not a valid instruction (decision D5)
    if (instructionRegister < 0 || instruction == undefined) {
        text += "   (not a valid operation code)\n";
        text += "Operand: " + formatTwoDigits(operand) + "\n\n";
        text += "Explanation:\n";
        text += "This word is not a valid instruction, so the Simpletron stops with an error.";
        document.getElementById("explanation").textContent = text;
        return;
    }

    text += "   (" + instruction.name + ")\n";
    text += "Operand: " + formatTwoDigits(operand) + "\n\n";

    // The description from the instruction table, with {dd} replaced by the operand
    text += "Explanation:\n";
    text += "The Simpletron " + instruction.description.replaceAll("{dd}", formatTwoDigits(operand)) + "\n\n";

    // What changed
    text += "Result:\n";
    if (status == "Error") {
        text += "The program stopped with an error. See the Output box.";
    } else {
        if (accessedAddress != -1) {
            text += "Memory location " + formatTwoDigits(accessedAddress) + " = " +
                    formatWord(memory[accessedAddress]) + "\n";
        }
        text += "Accumulator = " + formatWord(accumulator) + "\n";
        if (status == "Halted") {
            text += "The program has stopped.";
        } else {
            text += "Next instruction: memory location " + formatTwoDigits(programCounter);
        }
    }

    document.getElementById("explanation").textContent = text;
}


// ===========================================
// START: when the page opens, show an empty
// machine (like the professor's first dump)
// ===========================================
clearMemory();
resetRegisters();
updateDisplay();
