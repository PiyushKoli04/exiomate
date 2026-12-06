import { tokenizeProgram } from "./core/interpreter.js";
const code = `def valid_parentheses(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []`;
for (const t of tokenizeProgram(code)) console.log(t.type, JSON.stringify(t.value), t.line);
console.log("--- binary ---");
const code2 = `def binary_search(nums, target):
    low = 0
    high = len(nums) - 1
    while low <= high:
        mid = low + (high - low) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`;
for (const t of tokenizeProgram(code2)) console.log(t.type, JSON.stringify(t.value), t.line);
