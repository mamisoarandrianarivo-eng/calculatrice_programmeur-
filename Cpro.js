// ============================================================
//  Cpro.js  –  Calculatrice Programmeur
//  Auteur  : L1 Génie Logiciel – INSI
// ============================================================

// ── Constantes ────────────────────────────────────────────────

const HISTORIQUE_MAX = 10;

// Chiffres autorisés selon la base courante
const CHIFFRES_AUTORISES = {
  2:  ["0", "1"],
  8:  ["0","1","2","3","4","5","6","7"],
  10: ["0","1","2","3","4","5","6","7","8","9"],
  16: ["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F"]
};

// Noms lisibles des bases
const NOM_BASE = {
  16: "HEX",
  10: "DEC",
  8:  "OCT",
  2:  "BIN"
};

// ── Variables d'état de la calculatrice ───────────────────────

let operandeCourant    = "0";   // chaîne affichée à l'écran
let operandePrecedent  = "";    // opérande gauche d'une opération binaire
let operateur          = null;  // opérateur en attente (+, -, x, ÷, &, |, ^, %)
let estResultat        = false; // vrai si on vient d'appuyer sur =
let baseActuelle       = 10;   // base numérique courante
let historiqueCalculs  = [];   // tableau des calculs effectués

// ── Récupération des éléments DOM ─────────────────────────────

const elemOperandeCourant   = document.getElementById("operande-courant");
const elemExpressionPrec    = document.getElementById("expression-precedente");
const elemAffichageHex      = document.getElementById("affichage-hex");
const elemAffichageDec      = document.getElementById("affichage-dec");
const elemAffichageOct      = document.getElementById("affichage-oct");
const elemAffichageBin      = document.getElementById("affichage-bin");
const elemListeHistorique   = document.getElementById("liste-historique");
const elemBtnVider          = document.getElementById("btn-vider-historique");

// ── Initialisation ─────────────────────────────────────────────

function initialiser() {
  ajouterEcouteursBoutons();
  ajouterEcouteurClavier();
  mettreAJourTousLesAffichages();
}

// ── Logique principale ─────────────────────────────────────────

/**
 * Remet la calculatrice à zéro.
 */
function effacer() {
  operandeCourant   = "0";
  operandePrecedent = "";
  operateur         = null;
  estResultat       = false;
  mettreAJourTousLesAffichages();
}

/**
 * Supprime le dernier caractère de l'opérande courant.
 */
function supprimer() {
  if (estResultat) {
    effacer();
    return;
  }
  if (operandeCourant === "0") return;

  // Retire le dernier caractère
  const sansLeDernier = operandeCourant.slice(0, -1);
  operandeCourant = (sansLeDernier === "" || sansLeDernier === "-") ? "0" : sansLeDernier;

  mettreAJourTousLesAffichages();
}

/**
 * Ajoute un chiffre (ou lettre hex) à l'opérande courant.
 * @param {string} chiffre - Le chiffre à ajouter (ex: "A", "5")
 */
function ajouterChiffre(chiffre) {
  // Si on repart après un résultat, on remet à zéro
  if (estResultat) {
    operandeCourant = "";
    estResultat = false;
  }

  if (operandeCourant === "0") {
    operandeCourant = chiffre.toString();
  } else {
    operandeCourant = operandeCourant + chiffre.toString();
  }

  mettreAJourTousLesAffichages();
}

/**
 * Enregistre l'opérateur choisi et mémorise l'opérande gauche.
 * @param {string} op - L'opérateur choisi
 */
function choisirOperateur(op) {
  if (operandeCourant === "") return;

  // Si une opération était déjà en cours, on la calcule d'abord
  if (operandePrecedent !== "") {
    calculer();
  }

  operateur         = op;
  operandePrecedent = operandeCourant;
  operandeCourant   = "";
  estResultat       = false;
}

/**
 * Applique l'opérateur NOT bit à bit sur l'opérande courant.
 */
function appliquerNot() {
  const valeur = parseInt(operandeCourant, baseActuelle);
  if (isNaN(valeur)) return;

  const resultat  = ~valeur;
  const resultatStr = resultat.toString(baseActuelle).toUpperCase();

  ajouterAHistorique("NOT(" + operandeCourant + ")", "", "", resultatStr);

  operandeCourant = resultatStr;
  estResultat     = true;
  mettreAJourTousLesAffichages();
}

/**
 * Inverse le signe de l'opérande courant.
 */
function inverserSigne() {
  const valeur = parseInt(operandeCourant, baseActuelle);
  if (isNaN(valeur)) return;

  const resultat  = valeur * -1;
  operandeCourant = resultat.toString(baseActuelle).toUpperCase();

  mettreAJourTousLesAffichages();
}

/**
 * Effectue le calcul entre l'opérande gauche et l'opérande droit.
 */
function calculer() {
  const gauche  = parseInt(operandePrecedent, baseActuelle);
  const droite  = parseInt(operandeCourant, baseActuelle);

  if (isNaN(gauche) || isNaN(droite)) return;

  const resultat = effectuerOperation(operateur, gauche, droite);
  if (resultat === null) return;

  const resultatStr = resultat.toString(baseActuelle).toUpperCase();

  ajouterAHistorique(operandePrecedent, operateur, operandeCourant, resultatStr);

  operandeCourant   = resultatStr;
  operateur         = null;
  operandePrecedent = "";
  estResultat       = true;
  mettreAJourTousLesAffichages();
}

/**
 * Applique l'opération arithmétique ou bit à bit.
 * @param {string} op     - L'opérateur
 * @param {number} gauche - Opérande gauche (entier)
 * @param {number} droite - Opérande droit (entier)
 * @returns {number|null} Le résultat, ou null si l'opérateur est inconnu
 */
function effectuerOperation(op, gauche, droite) {
  switch (op) {
    case "+": return gauche + droite;
    case "-": return gauche - droite;
    case "x": return gauche * droite;
    case "÷": return Math.floor(gauche / droite);
    case "%": return gauche % droite;
    case "&": return gauche & droite;
    case "|": return gauche | droite;
    case "^": return gauche ^ droite;
    default:  return null;
  }
}

/**
 * Change la base numérique d'affichage.
 * @param {number} nouvelleBase - La nouvelle base (2, 8, 10 ou 16)
 */
function changerBase(nouvelleBase) {
  const valeurDecimale = parseInt(operandeCourant, baseActuelle);
  baseActuelle = parseInt(nouvelleBase);

  if (!isNaN(valeurDecimale)) {
    operandeCourant = valeurDecimale.toString(baseActuelle).toUpperCase();
  } else {
    operandeCourant = "0";
  }

  mettreAJourTousLesAffichages();
  mettreAJourEtatTouches();
}

// ── Affichage ──────────────────────────────────────────────────

/**
 * Met à jour l'affichage principal et les 4 conversions.
 */
function mettreAJourTousLesAffichages() {
  // Affichage principal
  elemOperandeCourant.innerText = operandeCourant || "0";

  // Expression précédente (ex: "1A +")
  if (operateur !== null) {
    elemExpressionPrec.innerText = operandePrecedent + " " + operateur;
  } else {
    elemExpressionPrec.innerText = "";
  }

  // Conversions : on part toujours de la valeur décimale
  let valeurDecimale = parseInt(operandeCourant, baseActuelle);
  if (isNaN(valeurDecimale)) valeurDecimale = 0;

  elemAffichageHex.innerText = valeurDecimale.toString(16).toUpperCase();
  elemAffichageDec.innerText = valeurDecimale.toString(10);
  elemAffichageOct.innerText = valeurDecimale.toString(8);
  elemAffichageBin.innerText = valeurDecimale.toString(2);
}

/**
 * Active ou désactive les touches selon la base courante.
 */
function mettreAJourEtatTouches() {
  const toutesLesTouches = document.querySelectorAll(".btn-chiffre");

  toutesLesTouches.forEach(function(touche) {
    const chiffre = touche.dataset.chiffre;
    const autorise = CHIFFRES_AUTORISES[baseActuelle].includes(chiffre);

    touche.disabled = !autorise;
  });
}

// ── Historique ─────────────────────────────────────────────────

/**
 * Ajoute une entrée à l'historique des calculs.
 * @param {string} gauche    - Opérande gauche
 * @param {string} op        - Opérateur
 * @param {string} droite    - Opérande droit
 * @param {string} resultat  - Résultat
 */
function ajouterAHistorique(gauche, op, droite, resultat) {
  const nomBase  = NOM_BASE[baseActuelle] || "";
  const entree   = gauche + " " + op + " " + droite + " = " + resultat
                 + " <small>(" + nomBase + ")</small>";

  historiqueCalculs.unshift(entree);

  // On garde au maximum HISTORIQUE_MAX entrées
  if (historiqueCalculs.length > HISTORIQUE_MAX) {
    historiqueCalculs.pop();
  }

  afficherHistorique();
}

/**
 * Affiche l'historique dans la liste HTML.
 */
function afficherHistorique() {
  elemListeHistorique.innerHTML = "";

  if (historiqueCalculs.length === 0) {
    elemListeHistorique.innerHTML =
      '<li class="historique-vide"><em>Aucun calcul pour l\'instant</em></li>';
    return;
  }

  historiqueCalculs.forEach(function(entree) {
    const li = document.createElement("li");
    li.classList.add("historique-item");
    li.innerHTML = entree;
    elemListeHistorique.appendChild(li);
  });
}

/**
 * Vide tout l'historique.
 */
function viderHistorique() {
  historiqueCalculs = [];
  afficherHistorique();
}

// ── Écouteurs d'événements ─────────────────────────────────────

/**
 * Ajoute les écouteurs sur tous les boutons de la calculatrice.
 */
function ajouterEcouteursBoutons() {

  // Boutons de base (HEX / DEC / OCT / BIN)
  document.querySelectorAll(".btn-base").forEach(function(bouton) {
    bouton.addEventListener("click", function() {
      document.querySelectorAll(".btn-base").forEach(function(b) {
        b.classList.remove("active");
      });
      bouton.classList.add("active");
      changerBase(bouton.dataset.base);
    });
  });

  // Boutons chiffres
  document.querySelectorAll(".btn-chiffre").forEach(function(bouton) {
    bouton.addEventListener("click", function() {
      if (bouton.disabled) return;
      animerFlash(bouton);
      ajouterChiffre(bouton.dataset.chiffre);
    });
  });

  // Boutons opérateurs
  document.querySelectorAll(".btn-operateur").forEach(function(bouton) {
    bouton.addEventListener("click", function() {
      animerFlash(bouton);
      choisirOperateur(bouton.dataset.operateur);
    });
  });

  // Boutons d'action (C, +/−, NOT, ⌫, =)
  document.querySelectorAll("[data-action]").forEach(function(bouton) {
    bouton.addEventListener("click", function() {
      animerFlash(bouton);
      const action = bouton.dataset.action;

      if (action === "effacer")   effacer();
      if (action === "supprimer") supprimer();
      if (action === "calculer")  calculer();
      if (action === "negatif")   inverserSigne();
      if (action === "non-bit")   appliquerNot();
    });
  });

  // Bouton vider l'historique
  elemBtnVider.addEventListener("click", viderHistorique);
}

/**
 * Ajoute l'écouteur pour les raccourcis clavier.
 */
function ajouterEcouteurClavier() {
  document.addEventListener("keydown", function(evenement) {
    const touche = evenement.key.toUpperCase();

    // Chiffres et lettres hex
    if (CHIFFRES_AUTORISES[baseActuelle].includes(touche)) {
      ajouterChiffre(touche);
      return;
    }

    // Opérateurs
    if (touche === "+") choisirOperateur("+");
    if (touche === "-") choisirOperateur("-");
    if (touche === "*") choisirOperateur("x");
    if (touche === "/") {
      evenement.preventDefault();          // évite la recherche dans le navigateur
      choisirOperateur("÷");
    }
    if (touche === "%") choisirOperateur("%");

    // Validation
    if (touche === "ENTER" || touche === "=") {
      evenement.preventDefault();
      calculer();
    }

    // Suppression
    if (touche === "BACKSPACE") supprimer();
    if (touche === "ESCAPE")    effacer();
  });
}

// ── Utilitaires visuels ────────────────────────────────────────

/**
 * Applique un effet flash sur un bouton lors du clic.
 * @param {HTMLElement} bouton - Le bouton à animer
 */
function animerFlash(bouton) {
  bouton.classList.add("flash");
  setTimeout(function() {
    bouton.classList.remove("flash");
  }, 100);
}

// ── Démarrage ─────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", initialiser);