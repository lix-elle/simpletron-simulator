; Example 2: reads two numbers and prints the larger value
00	1009		; Read A
01	1010		; Read B
02	2009		; LoadM A
03	3110		; SubM B
04	4107		; Jump if negative to 07
05	1109		; Write A
06	4008		; Jump to 08
07	1110		; Write B
08	4300		; Halt
09	0000		; Variable A
10	0000		; Variable B
