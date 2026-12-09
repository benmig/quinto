/* Cartes d'origine de QUINTO (générées depuis cards.json) */
const DEFAULT_CARDS = [
 {
  "id": 1,
  "name": "Objet 1",
  "qty": 5,
  "category": "COLLECTION",
  "effect": "collection",
  "icon": "🔑",
  "rule": "Rassembler chacune des 5 cartes COLLECTION ou 5 fois la même carte COLLECTION pour gagner la partie"
 },
 {
  "id": 2,
  "name": "Objet 2",
  "qty": 5,
  "category": "COLLECTION",
  "effect": "collection",
  "icon": "🕯️",
  "rule": "Rassembler chacune des 5 cartes COLLECTION ou 5 fois la même carte COLLECTION pour gagner la partie"
 },
 {
  "id": 3,
  "name": "Objet 3",
  "qty": 5,
  "category": "COLLECTION",
  "effect": "collection",
  "icon": "📜",
  "rule": "Rassembler chacune des 5 cartes COLLECTION ou 5 fois la même carte COLLECTION pour gagner la partie"
 },
 {
  "id": 4,
  "name": "Objet 4",
  "qty": 5,
  "category": "COLLECTION",
  "effect": "collection",
  "icon": "💎",
  "rule": "Rassembler chacune des 5 cartes COLLECTION ou 5 fois la même carte COLLECTION pour gagner la partie"
 },
 {
  "id": 5,
  "name": "Objet 5",
  "qty": 5,
  "category": "COLLECTION",
  "effect": "collection",
  "icon": "🧭",
  "rule": "Rassembler chacune des 5 cartes COLLECTION ou 5 fois la même carte COLLECTION pour gagner la partie"
 },
 {
  "id": 6,
  "name": "Joker",
  "qty": 2,
  "category": "ACTION",
  "effect": "joker",
  "icon": "🃏",
  "rule": "Remplacer cette carte par n'importe quelle carte COLLECTION"
 },
 {
  "id": 7,
  "name": "Échange",
  "qty": 4,
  "category": "ACTION",
  "effect": "echange",
  "icon": "🔄",
  "rule": "Échanger une carte de votre main contre une carte que l'adversaire choisit lui-même dans sa main, sans que vous la voyiez"
 },
 {
  "id": 8,
  "name": "Pillage",
  "qty": 8,
  "category": "ACTION",
  "effect": "pillage",
  "icon": "🏴‍☠️",
  "rule": "Voler une carte au hasard de l'un de vos adversaires"
 },
 {
  "id": 9,
  "name": "Shifumi",
  "qty": 8,
  "category": "ACTION",
  "effect": "shifumi",
  "icon": "✊",
  "rule": "Jouer une carte de votre main contre une carte d'un de vos adversaires au Shifumi"
 },
 {
  "id": 10,
  "name": "Mineur",
  "qty": 6,
  "category": "ACTION",
  "effect": "mineur",
  "icon": "⛏️",
  "rule": "Prendre une carte de votre choix dans la pile de défausse"
 },
 {
  "id": 11,
  "name": "Gardien",
  "qty": 8,
  "category": "ACTION",
  "effect": "gardien",
  "icon": "🛡️",
  "rule": "Protégez-vous des cartes Pillage, Braquage et Shifumi"
 },
 {
  "id": 12,
  "name": "Sacrifice",
  "qty": 8,
  "category": "ACTION",
  "effect": "sacrifice",
  "icon": "🔥",
  "rule": "Jeter une de vos cartes et piocher une nouvelle carte"
 },
 {
  "id": 13,
  "name": "Voyance",
  "qty": 10,
  "category": "ACTION",
  "effect": "voyance",
  "icon": "👁️",
  "rule": "Regarder l'ensemble de la main d'un de vos adversaires"
 },
 {
  "id": 14,
  "name": "Totem",
  "qty": 1,
  "category": "ACTION",
  "effect": "totem",
  "icon": "🗿",
  "rule": "Avec cette carte dans votre main, vous ne pouvez pas terminer la partie"
 },
 {
  "id": 15,
  "name": "Pioche x2",
  "qty": 8,
  "category": "ACTION",
  "effect": "pioche2",
  "icon": "🎴",
  "rule": "Piochez deux cartes supplémentaires"
 },
 {
  "id": 16,
  "name": "Aimant",
  "qty": 2,
  "category": "ACTION",
  "effect": "aimant",
  "icon": "🧲",
  "rule": "Placer cette carte à côté de la pioche et annoncer une carte cible. La prochaine carte piochée correspondant à votre cible vous revient."
 },
 {
  "id": 17,
  "name": "Braquage",
  "qty": 2,
  "category": "ACTION",
  "effect": "braquage",
  "icon": "🕶️",
  "rule": "Échanger votre main contre celle de l'adversaire de votre choix"
 },
 {
  "id": 18,
  "name": "Résurrection",
  "qty": 4,
  "category": "ACTION",
  "effect": "resurrection",
  "icon": "✨",
  "rule": "Récupérer la dernière carte de la pile de défausse"
 },
 {
  "id": 19,
  "name": "Rebut",
  "qty": 4,
  "category": "ACTION",
  "effect": "rebut",
  "icon": "🗑️",
  "rule": "Un adversaire de votre choix jette une carte COLLECTION de son choix dans la pile de défausse"
 },
 {
  "id": 20,
  "name": "Forteresse",
  "qty": 2,
  "category": "ACTION",
  "effect": "forteresse",
  "icon": "🏰",
  "rule": "Jusqu'à votre prochain tour, aucun adversaire ne peut vous cibler"
 },
 {
  "id": 21,
  "name": "Détecteur",
  "qty": 4,
  "category": "ACTION",
  "effect": "detecteur",
  "icon": "🔍",
  "rule": "Regardez les 3 premières cartes de la pioche, prenez la première carte COLLECTION si elle existe, remettez le reste sous la pioche"
 },
 {
  "id": 22,
  "name": "Ricochet",
  "qty": 2,
  "category": "ACTION",
  "effect": "ricochet",
  "icon": "↩️",
  "rule": "Quand un adversaire vous prend pour cible d'une attaque, renvoyez-la vers un autre joueur de votre choix"
 }
];
