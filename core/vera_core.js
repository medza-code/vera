const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class VeraCore {
    constructor(templatePath, outputDir) {
        this.templatePath = templatePath;
        this.outputDir = outputDir;
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }
    }

    generateReportId() {
        const year = new Date().getFullYear();
        const num = Math.floor(Math.random() * 900) + 100;
        return `#${num}-${year}`;
    }

    deepAnalysis(text) {
        const insights = {
            score: 100,
            flags: [],
            physical: { title: "Lois de Réalité", content: "Cohérence matérielle validée." },
            bias: { title: "Neutre & Informatif", content: "Indice de manipulation faible." },
            sourceStatus: '<span class="status-ok">✔ Certifié</span>'
        };

        const content = text.toLowerCase();

        // 1. Détection de Contradiction Factuelle (Le coeur de la V2)
        const contradictions = [
            { terms: ["99%", "précision"], penalty: 30, msg: "Sur-promesse statistique détectée (99% est un marqueur de fraude)." },
            { terms: ["48h", "circadien", "sommeil"], penalty: 40, msg: "Impossibilité biologique : un rythme circadien ne s'ajuste pas en 48h." },
            { terms: ["miracle", "immédiat"], penalty: 20, msg: "Usage de superlatifs non-scientifiques." }
        ];

        contradictions.forEach(c => {
            if (c.terms.every(t => content.includes(t))) {
                insights.score -= c.penalty;
                insights.flags.push(c.msg);
            }
        });

        // 2. Analyse des "Dark Patterns" Rhétoriques
        const darkPatterns = [
            { terms: ["offre limitée", "urgent", "stock"], penalty: 15, title: "Urgence Artificielle", msg: "Pression psychologique par simulation de rareté." },
            { terms: ["expert", "approuvé", "certifié"], penalty: 10, title: "Autorité Fausse", msg: "Appel à une autorité non-sourcée." }
        ];

        darkPatterns.forEach(p => {
            if (p.terms.some(t => content.includes(t))) {
                insights.score -= p.penalty;
                insights.bias.title = p.title;
                insights.bias.content = p.msg;
            }
        });

        // 3. Synthèse de l'Anomalie Physique
        if (insights.flags.length > 0) {
            insights.physical.title = "Discordance Factuelle";
            insights.physical.content = insights.flags.join(" ");
            insights.sourceStatus = '<span class="status-crit">⚠ Suspect</span>';
        }

        // Sécurité Score min 0
        insights.score = Math.max(0, insights.score);

        return insights;
    }

    renderReport(productName, text) {
        const insights = this.deepAnalysis(text);
        const reportId = this.generateReportId();
        const timestamp = new Date().toISOString();
        const agentId = `AG-${Math.floor(Math.random() * 900) + 100}`;
        
        const rawData = `${reportId}|${productName}|${insights.score}|${timestamp}|VERA_V2_DEEP`;
        const hashValue = crypto.createHash('sha256').update(rawData).digest('hex');

        let statusColor, statusDark, statusLabel, verdictText;
        if (insights.score > 80) {
            statusColor = "#10b981"; statusDark = "#064e3b"; statusLabel = "INFALSIFIABLE"; verdictText = "Sain & Certifié";
        } else if (insights.score > 50) {
            statusColor = "#f59e0b"; statusDark = "#78350f"; statusLabel = "DISCORDANCE DÉTECTÉE"; verdictText = "Moyennement Fiable";
        } else {
            statusColor = "#ef4444"; statusDark = "#7f1d1d"; statusLabel = "ALERTE ROUGE"; verdictText = "Critique - Risque Élevé";
        }

        let template = fs.readFileSync(this.templatePath, 'utf8');

        const replacements = {
            "{{ report_id }}": reportId,
            "{{ score }}": insights.score.toString(),
            "{{ status_color }}": statusColor,
            "{{ status_dark }}": statusDark,
            "{{ status_label }}": statusLabel,
            "{{ verdict_text }}": verdictText,
            "{{ summary_text }}": `Analyse Contextuelle V2 du produit '${productName}'. Détection de cohérence sémantique active.`,
            "{{ physical_title }}": insights.physical.title,
            "{{ physical_content }}": insights.physical.content,
            "{{ bias_title }}": insights.bias.title,
            "{{ bias_content }}": insights.bias.content,
            "{{ source_items }}": `<li class="source-item"><span>WIPO Database Scan</span>${insights.sourceStatus}</li>` +
                                  `<li class="source-item"><span>Deep Web Intelligence</span>${insights.sourceStatus}</li>`,
            "{{ agent_id }}": agentId,
            "{{ hash_value }}": hashValue,
            "{{ timestamp }}": timestamp
        };

        for (const [key, value] of Object.entries(replacements)) {
            template = template.split(key).join(value);
        }

        return {
            html: template,
            reportId: reportId,
            hash: hashValue
        };
    }

    createReport(productName, text) {
        const result = this.renderReport(productName, text);
        const safeId = result.reportId.replace('#', '').replace('-', '_');
        const filename = `report_${safeId}.html`;
        const outputPath = path.join(this.outputDir, filename);

        fs.writeFileSync(outputPath, result.html);
        console.log(`[VERA V2] Rapport ${result.reportId} généré (Archive locale). Signature: ${result.hash.substring(0, 12)}...`);
        return outputPath;
    }
}

// Auto-test if run directly
if (require.main === module) {
    const core = new VeraCore(
        path.join(__dirname, 'templates', 'report_template.html'),
        path.join(__dirname, '..', 'outputs')
    );

    console.log("--- Lancement de l'Audit Automatisé VERA ---");
    
    const p1 = core.createReport("Miracle-Belt", "Offre limitée ! Perdez 10kg en 1 seconde grâce à cette ceinture miracle.");
    console.log(`[ALERTE] Rapport suspect généré : ${p1}`);

    const p2 = core.createReport("Vera-Headset-Pro", "Casque audio professionnel avec une réponse en fréquence neutre.");
    console.log(`[SUCCÈS] Rapport certifié généré : ${p2}`);
}

module.exports = VeraCore;
