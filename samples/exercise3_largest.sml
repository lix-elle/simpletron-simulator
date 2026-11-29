; Exercise 3: reads 10 numbers (using a loop) and outputs the largest
; Note: MAX - X must fit in a word, so very large differences
; (for example 9999 and -9999) stop with an overflow error.
00	2209		; LoadI 09
01	2131		; Store COUNT  (9 numbers left after the first)
02	1032		; Read MAX     (the first number is the largest so far)
03	1030		; LOOP: Read X
04	2032		; LoadM MAX
05	3130		; SubM X       (acc = MAX - X)
06	4108		; JN 08        (negative: X is larger)
07	4010		; Jmp 10       (not larger: skip)
08	2030		; LoadM X
09	2132		; Store MAX    (MAX = X)
10	2031		; NEXT: LoadM COUNT
11	3601		; SubI 01
12	2131		; Store COUNT  (COUNT = COUNT - 1)
13	4215		; JZ 15        (COUNT = 0: done)
14	4003		; Jmp 03       (back to LOOP)
15	1132		; Write MAX
16	4300		; Halt
30	0000		; Variable X
31	0000		; Variable COUNT
32	0000		; Variable MAX
