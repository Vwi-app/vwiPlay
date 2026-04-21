const fs = require('fs');
const path = require('path');

const TARGET_PATHS = ['./src', './App.tsx']; 
const EXTENSIONS = ['.tsx', '.ts', '.js', '.jsx'];

// 1. Patterns to ignore (Symbols, Numbers, Emojis)
const IGNORE_PATTERNS = [
    /^₹\s*$/,                                  // Currency
    /^\d+$/,                                   // Pure numbers
    /^[0-9.,₹%\s]+$/,                          // Mix numbers and symbols
    /^[:\-\/]+$/,                              // Separators
    /(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/ // 📸 Emojis & Icons
];

function shouldIgnore(text) {
    const trimmed = text.trim();
    if (!trimmed) return true;
    
    // Check if it's just emojis
    const isOnlyEmoji = /^(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff]|\s)+$/g.test(trimmed);
    if (isOnlyEmoji) return true;

    // Check if it matches other ignore patterns
    return IGNORE_PATTERNS.some(pattern => pattern.test(trimmed));
}

function scan(target) {
    if (!fs.existsSync(target)) return;
    const stat = fs.statSync(target);
    if (stat.isFile()) {
        checkFile(target);
    } else {
        const files = fs.readdirSync(target);
        files.forEach(file => {
            const filePath = path.join(target, file);
            if (fs.statSync(filePath).isDirectory()) {
                if (!['node_modules', 'android', 'ios'].includes(file)) scan(filePath);
            } else if (EXTENSIONS.includes(path.extname(filePath))) {
                checkFile(filePath);
            }
        });
    }
}

function checkFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Regex for <Text> tags
    const textRegex = /<Text[^>]*>(?!\s*\{)(.*?)<\/Text>/gs;
    
    let match;
    let fileHeaderPrinted = false;

    while ((match = textRegex.exec(content)) !== null) {
        const innerText = match[1].trim();

        // Check if it needs translation
        if (innerText && !innerText.startsWith('{') && !shouldIgnore(innerText)) {
            if (!fileHeaderPrinted) {
                console.log(`\n📂 FILE: ${filePath}`);
                fileHeaderPrinted = true;
            }
            console.log(`   ❌ Missing Translate: <Text>${innerText}</Text>`);
        }
    }
}

console.log("🔍 Scanning vwiPlay (Ignoring Emojis, Symbols, Numbers)...");
TARGET_PATHS.forEach(p => scan(p));
console.log("\n✅ Scan Complete.");