=====================================================================
  SIMPLETRON SIMULATOR (The Bare Machine) - Web Version
  Programming Project 1
=====================================================================

1. WHAT THIS IS
---------------------------------------------------------------------
A web page that simulates the Simpletron computer. It loads a program
written in Simpletron Machine Language (SML), runs it, and shows the
registers and the 100-word memory while it runs.

Made with HTML, CSS and plain JavaScript only.


2. FILES
---------------------------------------------------------------------
  index.html   The page (editor, buttons, registers, memory, output,
               explanation)
  style.css    Colors and layout
  script.js    The simulator itself, in 7 sections:
                 1. Memory and registers
                 2. Display
                 3. Program loader
                 4. Instructions (one function per instruction, plus
                    the instruction table)
                 5. Fetch-decode-execute cycle
                 6. Run, Step, Pause, Reset
                 7. Explanations
  Readme.txt   This file

  samples/     Example programs (open them with "Open .sml file"):
    sample1.sml             Professor's Example 1 (adds two numbers)
    sample2.sml             Professor's Example 2 (larger of two numbers)
    exercise1_even_odd.sml  Exercise 1: outputs 1 if even, 0 if odd
    exercise2_sum.sml       Exercise 2: sum of 10 numbers (loop)
    exercise3_largest.sml   Exercise 3: largest of 10 numbers (loop)


3. HOW TO USE
---------------------------------------------------------------------
  1. Open index.html in a web browser (double-click it).
  2. Put an SML program in the Program box, in one of two ways:
       - press "Open .sml file" and choose a file (its text is copied
         into the box, and you can still edit it), or
       - type or paste the program directly into the box.
  3. Press "Load Program" to put the program into memory.
  4. Press "Run" to run the whole program, or "Step" to run one
     instruction at a time.
  5. When the program needs a number (READ), a popup box asks for it.
  6. "Pause" stops a Run. Press Run to continue, or Step to continue
     one instruction at a time.
  7. "Reset" stops the program and loads it again from the Program box
     (memory and registers go back to the start, PC = 00).

  The Explanation box shows what the last instruction did: the
  instruction, its opcode and operand, a simple explanation, and the
  result (memory used, accumulator, next instruction).

  During Run, one instruction is executed every 0.15 seconds so you can
  watch the blue box move through memory.

  The professor's command-line version vs. this web version:
    simpletron sample1.sml      ->  Open .sml file, Load Program, Run
    simpletron sample1.sml -s   ->  Open .sml file, Load Program, Step
                                    (registers and memory are shown
                                    after every instruction)


4. SML PROGRAM FORMAT
---------------------------------------------------------------------
  00  1007   ; Read A
  01  1008   ; Read B

  - First number:  memory address (00-99)
  - Second number: the SML word, a signed four-digit number. The sign
    is optional, but there must be exactly 4 digits
    (1007, +1007 and -0001 are valid; 25 must be written as 0025).
  - Spaces or tabs can separate the columns, and a line may start
    with spaces.
  - Anything after a semicolon (;) is a comment and is ignored.
  - Memory locations not in the program are set to +0000.
  - Execution always starts at location 00.


5. INSTRUCTIONS
---------------------------------------------------------------------
  10dd  READ    [dd] <-- keyboard
  11dd  WRITE   [dd] --> screen
  1200  WRITEA  acc  --> screen        (from the instruction guide)
  13dd  WRITEI  dd   --> screen        (from the instruction guide)
  20dd  LOADM   acc <-- [dd]
  21dd  STORE   acc --> [dd]
  22dd  LOADI   acc <-- dd
  30dd  ADDM    acc <-- acc + [dd]
  31dd  SUBM    acc <-- acc - [dd]
  32dd  DIVM    acc <-- acc / [dd]
  33dd  MODM    acc <-- acc % [dd]
  34dd  MULM    acc <-- acc * [dd]
  35dd  ADDI    acc <-- acc + dd
  36dd  SUBI    acc <-- acc - dd
  37dd  DIVI    acc <-- acc / dd
  38dd  MODI    acc <-- acc % dd
  39dd  MULI    acc <-- acc * dd
  40dd  JMP     pc <-- dd
  41dd  JN      if acc < 0 then pc <-- dd
  42dd  JZ      if acc = 0 then pc <-- dd
  4300  HALT    stop the program

  acc  = accumulator
  [dd] = the number stored in memory location dd
  dd   = the 2-digit operand itself


6. IMPLEMENTATION DECISIONS
---------------------------------------------------------------------
 D1. Instructions 12 and 13
     The professor's instruction guide also lists 1200 (write the
     accumulator) and 13dd (write the number dd). Both are included.
     For instructions that don't need an operand (12 and 43), the
     operand digits are ignored.

 D2. Accumulator overflow
     A word can only be from -9999 to +9999. If a result goes outside
     this range, the program STOPS with an "Accumulator overflow" error.

 D3. Invalid input
     If the user types something that is not a whole number from
     -9999 to +9999, the popup asks again. The program does not stop.
     If the user presses Cancel, the program pauses and the Program
     Counter goes back to the READ instruction, so it asks again when
     Run or Step is pressed.

 D4. Division and modulo
     Division drops the decimal part (rounds toward zero), like
     integer division in C and Java:
          7 / 2 = 3        -7 / 2 = -3
     The remainder has the same sign as the accumulator:
          7 % 2 = 1        -7 % 2 = -1
     Modulo is acc % operand, as in the instruction guide.
     Dividing (or modulo) by zero stops the program with an error.

 D5. Instructions are checked when they run
     Memory holds both instructions and data, so the loader cannot
     know which is which (0025 is fine as data). The loader only
     checks that each line has a valid address and a valid number.
     An unknown operation code is reported when the Simpletron tries
     to execute it. A negative word (for example -1007) is never a
     valid instruction.

 D6. Memory colors are only a guess
     The real Simpletron cannot tell instructions from data. The page
     colors a word blue if its first two digits are a valid operation
     code, and yellow otherwise. This is only to help you read the
     program; it can be wrong (for example, the data value 2007 would
     be colored blue). The colors do not affect execution.

 Also following the professor's handout:
  - The Program Counter goes up by 1 when an instruction is fetched,
    before it runs. So after HALT at location 06, the Program Counter
    shows 07, just like the professor's sample dump.
  - Running past location 99 stops the program with an error.


7. HOW TO ADD A NEW INSTRUCTION
---------------------------------------------------------------------
  1. In script.js, section 4, write a function for it, for example:
         // 44dd  NEG: accumulator <-- -accumulator
         function executeNeg() {
             setAccumulator(-accumulator);
         }
  2. Add one line to instructionTable:
         44: { name: "NEG", execute: executeNeg,
               description: "changes the sign of the accumulator." },
  The CPU, the error checking, the memory colors and the explanations
  all use the table, so nothing else needs to change.


8. ERRORS THAT ARE CHECKED
---------------------------------------------------------------------
  When loading: wrong line format, address outside 00-99, invalid
                word (not a signed four-digit number), same address
                used twice, empty program.
                All errors are listed with their line numbers, and
                the program is NOT loaded until they are fixed.
  When running: unknown operation code, division by zero,
                accumulator overflow, invalid input (asks again),
                running past the end of memory.
