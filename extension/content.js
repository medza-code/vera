// Content Script VERA
// Ce script injecte le badge sur la page actuelle

function injectVeraBadge() {
    // Vérifier si le badge existe déjà
    if (document.getElementById('vera-scanner-root')) return;

    const root = document.createElement('div');
    root.id = 'vera-scanner-root';
    root.className = 'vera-badge-injected';

    root.innerHTML = `
        <div class="vera-badge-inner">
            <div class="vera-face vera-face-front">
                <div class="vera-v">V</div>
                <div class="vera-label">VÉRIFIÉ</div>
            </div>
            <div class="vera-face vera-face-back">
                <div class="vera-label">SCORE</div>
                <div class="vera-score">94%</div>
                <div class="vera-label">RÉALITÉ OK</div>
            </div>
        </div>
    `;

    document.body.appendChild(root);

    root.addEventListener('click', () => {
        // Simulation de l'ouverture du rapport détaillé
        window.open('https://vera-audit.io/report/001-2026', '_blank');
    });
}

// Lancer l'injection après un court délai pour simuler l'analyse IA
setTimeout(injectVeraBadge, 1500);
