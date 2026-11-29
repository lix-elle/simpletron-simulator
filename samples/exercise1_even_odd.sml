; Exercise 1: reads a number, outputs 1 if it is even, 0 otherwise
00	1020		; Read N
01	2020		; LoadM N
02	3802		; ModI 02      (acc = N % 2)
03	4206		; JZ 06        (remainder 0 = even)
04	1300		; WriteI 00    (odd: output 0)
05	4300		; Halt
06	1301		; WriteI 01    (even: output 1)
07	4300		; Halt
20	0000		; Variable N
