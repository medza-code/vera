const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ACCOUNTS_FILE = path.join(__dirname, 'expert_accounts.json');
const SALT = 'VERA_SECURE_SALT_2026'; // Idéalement dans un .env

function hashPassword(password) {
    return crypto.scryptSync(password, SALT, 64).toString('hex');
}

const accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));

const securedAccounts = accounts.map(acc => {
    // Si déjà hashé (64 octets hex = 128 chars), on ne touche pas
    if (acc.accessKey.length === 128) return acc; 
    
    console.log(`[SECURE] Chiffrement du compte : ${acc.agentId}`);
    return {
        agentId: acc.agentId,
        accessKey: hashPassword(acc.accessKey)
    };
});

fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(securedAccounts, null, 2));
console.log("[SUCCÈS] Tous les comptes experts sont désormais chiffrés.");
