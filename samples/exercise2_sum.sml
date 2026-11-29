; Exercise 2: reads 10 numbers (using a loop) and outputs their sum
00	2210		; LoadI 10
01	2131		; Store COUNT  (numbers left to read)
02	2200		; LoadI 00
03	2132		; Store SUM    (SUM = 0)
04	1030		; LOOP: Read X
05	2032		; LoadM SUM
06	3030		; AddM X
07	2132		; Store SUM    (SUM = SUM + X)
08	2031		; LoadM COUNT
09	3601		; SubI 01
10	2131		; Store COUNT  (COUNT = COUNT - 1)
11	4213		; JZ 13        (COUNT = 0: done)
12	4004		; Jmp 04       (back to LOOP)
13	1132		; Write SUM
14	4300		; Halt
30	0000		; Variable X
31	0000		; Variable COUNT
32	0000		; Variable SUM
