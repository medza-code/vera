const http = require('http');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const PORT = process.env.PORT || 3000;
const LEADS_FILE = path.join(__dirname, 'leads.json');
const ACCOUNTS_FILE = path.join(__dirname, 'expert_accounts.json');

// --- IMPORT DU MOTEUR VERA CORE ---
const VeraCore = require('./vera_core.js');
const engine = new VeraCore(
    path.join(__dirname, process.env.TEMPLATE_PATH || './templates/report_template.html'),
    path.join(__dirname, process.env.OUTPUT_DIR || '../outputs')
);

// --- CONFIGURATION SÉCURITÉ ---
const rateLimit = {};
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_REQUESTS = 10; // 10 requêtes par minute par IP

function checkRateLimit(ip) {
    const now = Date.now();
    if (!rateLimit[ip]) {
        rateLimit[ip] = { count: 1, firstRequest: now };
        return true;
    }
    if (now - rateLimit[ip].firstRequest > RATE_LIMIT_WINDOW) {
        rateLimit[ip] = { count: 1, firstRequest: now };
        return true;
    }
    rateLimit[ip].count++;
    return rateLimit[ip].count <= MAX_REQUESTS;
}

const crypto = require('crypto');
const SALT = process.env.SALT || 'VERA_SECURE_SALT_2026'; 

function hashPassword(password) {
    return crypto.scryptSync(password, SALT, 64).toString('hex');
}

function sanitize(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/<[^>]*>?/gm, ''); // Supprime les tags HTML (Anti-XSS)
}

const server = http.createServer((req, res) => {
    const clientIp = req.socket.remoteAddress;

    // Protection Rate Limit
    if (!checkRateLimit(clientIp)) {
        console.warn(`[SÉCURITÉ] Rate limit atteint pour l'IP : ${clientIp}`);
        res.writeHead(429, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'error', message: 'Trop de requêtes. Réessayez dans une minute.' }));
        return;
    }
    // CORS Headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    // --- ENDPOINT : CAPTURE DE LEADS ---
    if (req.method === 'POST' && req.url === '/api/audit-request') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            try {
                const rawLead = JSON.parse(body);
                const newLead = {
                    brandName: sanitize(rawLead.brandName),
                    email: sanitize(rawLead.email),
                    productDesc: sanitize(rawLead.productDesc),
                    timestamp: new Date().toISOString(),
                    id: Date.now()
                };
                let leads = JSON.parse(fs.readFileSync(LEADS_FILE, 'utf8') || '[]');
                leads.push(newLead);
                fs.writeFileSync(LEADS_FILE, JSON.stringify(leads, null, 2));
                console.log(`[VERA] Nouveau Lead reçu : ${newLead.brandName}`);
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'success' }));
            } catch (e) { res.writeHead(400); res.end(); }
        });
    } 
    
    // --- ENDPOINT : CONNEXION EXPERT ---
    else if (req.method === 'POST' && req.url === '/api/expert-login') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            try {
                const creds = JSON.parse(body);
                const accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8') || '[]');
                
                const providedHash = hashPassword(creds.accessKey);
                const expert = accounts.find(a => a.agentId === creds.agentId && a.accessKey === providedHash);
                
                if (expert) {
                    console.log(`[VERA] Accès Expert validé pour : ${expert.agentId}`);
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ status: 'success', agent: expert.agentId }));
                } else {
                    console.warn(`[VERA] Tentative d'accès échouée pour : ${creds.agentId}`);
                    res.writeHead(401, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ status: 'error', message: 'Identifiants invalides' }));
                }
            } catch (e) { res.writeHead(400); res.end(); }
        });
    }
    
    // --- ENDPOINT : SIMULATION DE PAIEMENT & GÉNÉRATION AUTO ---
    else if (req.method === 'POST' && req.url === '/api/simulate-payment') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            try {
                const rawPayment = JSON.parse(body);
                const paymentData = {
                    brandName: sanitize(rawPayment.brandName),
                    productDesc: sanitize(rawPayment.productDesc)
                };
                console.log(`[PAIEMENT] Signal sécurisé reçu pour : ${paymentData.brandName}`);
                
                // DÉCLENCHEMENT AUTOMATIQUE DU MOTEUR
                const reportPath = engine.createReport(paymentData.brandName, paymentData.productDesc);
                
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ 
                    status: 'success', 
                    message: 'Pack VERA généré et archivé automatiquement',
                    report: path.basename(reportPath)
                }));
            } catch (e) { 
                console.error("[VERA] Erreur lors de la génération automatique:", e);
                res.writeHead(400); res.end(); 
            }
        });
    }
    
    else {
        res.writeHead(404);
        res.end();
    }
});

server.listen(PORT, () => {
    console.log(`--- SERVEUR VERA CORE LANCÉ ---`);
    console.log(`Collecteur de leads écoute sur http://localhost:${PORT}`);
    console.log(`Base de données locale : ${LEADS_FILE}`);
});
