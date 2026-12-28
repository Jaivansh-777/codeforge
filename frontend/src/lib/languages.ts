export interface Example {
  name: string;
  code: string;
  input?: string;
}

export interface LanguageInfo {
  id: string;
  name: string;
  ext: string;
  file: string;
  monaco: string;
  examples: Example[];
}

// The first example in every language prints the same staircase, so the landing
// page can show one expected output for all seven.
export const STAIRCASE_OUTPUT = '#\n##\n###\n####\n#####';

export const LANGUAGES: LanguageInfo[] = [
  {
    id: 'python', name: 'Python', ext: 'py', file: 'main.py', monaco: 'python',
    examples: [
      { name: 'Staircase', code: `steps = 5

for i in range(1, steps + 1):
    print("#" * i)
` },
      { name: 'Read input', input: 'Asha\n7', code: `name = input()
n = int(input())

print(f"Hi {name}, {n} squared is {n * n}")
` },
    ],
  },
  {
    id: 'javascript', name: 'JavaScript', ext: 'js', file: 'main.js', monaco: 'javascript',
    examples: [
      { name: 'Staircase', code: `const steps = 5;

for (let i = 1; i <= steps; i++) {
  console.log("#".repeat(i));
}
` },
      { name: 'Read input', input: 'Asha\n7', code: `const fs = require("fs");
const [name, n] = fs.readFileSync(0, "utf8").trim().split("\\n");

console.log(\`Hi \${name}, \${n} squared is \${n * n}\`);
` },
    ],
  },
  {
    id: 'cpp', name: 'C++', ext: 'cpp', file: 'main.cpp', monaco: 'cpp',
    examples: [
      { name: 'Staircase', code: `#include <iostream>
#include <string>

int main() {
    const int steps = 5;
    for (int i = 1; i <= steps; i++)
        std::cout << std::string(i, '#') << "\\n";
}
` },
      { name: 'Read input', input: 'Asha\n7', code: `#include <iostream>
#include <string>

int main() {
    std::string name;
    int n;
    std::cin >> name >> n;
    std::cout << "Hi " << name << ", " << n
              << " squared is " << n * n << "\\n";
}
` },
    ],
  },
  {
    id: 'c', name: 'C', ext: 'c', file: 'main.c', monaco: 'c',
    examples: [
      { name: 'Staircase', code: `#include <stdio.h>

int main(void) {
    for (int i = 1; i <= 5; i++) {
        for (int j = 0; j < i; j++) putchar('#');
        putchar('\\n');
    }
    return 0;
}
` },
      { name: 'Read input', input: 'Asha\n7', code: `#include <stdio.h>

int main(void) {
    char name[64];
    int n;
    if (scanf("%63s %d", name, &n) != 2) return 1;
    printf("Hi %s, %d squared is %d\\n", name, n, n * n);
    return 0;
}
` },
    ],
  },
  {
    id: 'java', name: 'Java', ext: 'java', file: 'Main.java', monaco: 'java',
    examples: [
      { name: 'Staircase', code: `public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 5; i++) {
            System.out.println("#".repeat(i));
        }
    }
}
` },
      { name: 'Read input', input: 'Asha\n7', code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        String name = in.next();
        int n = in.nextInt();
        System.out.println("Hi " + name + ", " + n + " squared is " + n * n);
    }
}
` },
    ],
  },
  {
    id: 'php', name: 'PHP', ext: 'php', file: 'main.php', monaco: 'php',
    examples: [
      { name: 'Staircase', code: `<?php
$steps = 5;

for ($i = 1; $i <= $steps; $i++) {
    echo str_repeat("#", $i), "\\n";
}
` },
      { name: 'Read input', input: 'Asha\n7', code: `<?php
$name = trim(fgets(STDIN));
$n = (int) fgets(STDIN);

echo "Hi $name, $n squared is ", $n * $n, "\\n";
` },
    ],
  },
  {
    id: 'assembly', name: 'Assembly', ext: 'asm', file: 'main.asm', monaco: 'nasm',
    examples: [
      { name: 'Staircase', code: `section .data
    row db '#####', 10

section .text
    global _start

_start:
    mov r12, 1            ; steps in this row
.next:
    lea rsi, [rel row+5]
    sub rsi, r12          ; start r12 before the newline
    lea rdx, [r12+1]
    mov rax, 1            ; write
    mov rdi, 1
    syscall
    inc r12
    cmp r12, 5
    jle .next

    mov rax, 60           ; exit
    xor rdi, rdi
    syscall
` },
      { name: 'Hello, world', code: `section .data
    msg db 'Hello, world', 10
    len equ $ - msg

section .text
    global _start

_start:
    mov rax, 1
    mov rdi, 1
    mov rsi, msg
    mov rdx, len
    syscall

    mov rax, 60
    xor rdi, rdi
    syscall
` },
    ],
  },
];

export const getLanguage = (id: string): LanguageInfo =>
  LANGUAGES.find(l => l.id === id) ?? LANGUAGES[0];

export const starterCode = (id: string) => getLanguage(id).examples[0].code;
