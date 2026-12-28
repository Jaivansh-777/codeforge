export interface Sample { name: string; language: string; code: string; output: string }

/** Short programs shown on sticky notes. Each output is what the program really prints. */
export const SAMPLES: Sample[] = [
  { name: 'Diamond', language: 'python', output: '   *\n  * *\n * * *\n* * * *\n * * *\n  * *\n   *',
    code: `size = 4
rows = list(range(1, size + 1)) + list(range(size - 1, 0, -1))

for stars in rows:
    print(" " * (size - stars) + " ".join("*" * stars))
` },
  { name: 'Times table', language: 'javascript', output: '7 x 1 = 7\n7 x 2 = 14\n7 x 3 = 21\n7 x 4 = 28\n7 x 5 = 35\n7 x 6 = 42\n7 x 7 = 49',
    code: `const table = 7;

for (let i = 1; i <= 7; i++) {
  console.log(\`\${table} x \${i} = \${table * i}\`);
}
` },
  { name: 'FizzBuzz', language: 'php', output: '9 Fizz\n10 Buzz\n11\n12 Fizz\n13\n14\n15 FizzBuzz',
    code: `<?php
for ($n = 9; $n <= 15; $n++) {
    $word = "";
    if ($n % 3 == 0) $word .= "Fizz";
    if ($n % 5 == 0) $word .= "Buzz";
    echo trim("$n $word") . "\\n";
}
` },
  { name: 'Factorials', language: 'java', output: '1! = 1\n2! = 2\n3! = 6\n4! = 24\n5! = 120\n6! = 720\n7! = 5040',
    code: `public class Main {
    public static void main(String[] args) {
        int total = 1;
        for (int n = 1; n <= 7; n++) {
            total *= n;
            System.out.println(n + "! = " + total);
        }
    }
}
` },
];
