/* QUINTO - moteur de jeu (port JavaScript de game.py) + stockage local des cartes */
(function (root) {
"use strict";
const HAND = 5;
const KEY = "quinto.cards";

// effet : [libellé, jouable ?]
const EFFECTS = {
  collection: ["Carte COLLECTION (passive)", false],
  joker: ["Joker : remplace une carte COLLECTION (passive)", false],
  totem: ["Totem : empêche de gagner (passive)", false],
  gardien: ["Gardien : annule un Pillage, Braquage ou Shifumi (réaction)", false],
  echange: ["Échanger une carte", true],
  pillage: ["Voler une carte au hasard", true],
  shifumi: ["Duel de Shifumi", true],
  mineur: ["Prendre une carte de la défausse", true],
  sacrifice: ["Jeter une carte puis piocher", true],
  voyance: ["Voir la main d'un adversaire", true],
  pioche2: ["Piocher deux cartes", true],
  forteresse: ["Forteresse : intouchable jusqu'à son prochain tour", true],
  detecteur: ["Détecteur : fouiller le haut de la pioche", true],
  ricochet: ["Ricochet : renvoie une attaque (réaction)", false],
  aimant: ["Aimant : cibler une carte à piocher", true],
  braquage: ["Échanger sa main avec un adversaire", true],
  resurrection: ["Récupérer la dernière carte de la défausse", true],
  rebut: ["Un adversaire jette une carte COLLECTION", true],
  none: ["Aucun effet codé (texte seul)", true],
};
const BEATS = { pierre: "ciseaux", feuille: "pierre", ciseaux: "feuille" };

const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clone = (o) => JSON.parse(JSON.stringify(o));
const P = (who, kind, title, options, ok = false) => ({ who, kind, title, options, ok });

/* ---------- Stockage des cartes (sur l'appareil) ---------- */
function storeLoad() {
  try {
    if (typeof localStorage !== "undefined") {
      const v = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(v) && v.length) return v;
    }
  } catch (e) { /* on retombe sur les cartes d'origine */ }
  return clone(DEFAULT_CARDS);
}
function storeSave(cards) {
  const out = [], seen = new Set();
  for (const c of cards) {
    const id = parseInt(c.id, 10);
    if (!Number.isFinite(id) || seen.has(id)) continue;
    seen.add(id);
    const cat = c.category === "COLLECTION" ? "COLLECTION" : "ACTION";
    let eff = c.effect;
    if (!(eff in EFFECTS)) eff = cat === "COLLECTION" ? "collection" : "none";
    out.push({
      id, name: String(c.name ?? "?").slice(0, 40),
      qty: Math.max(0, Math.min(99, parseInt(c.qty, 10) || 0)),
      category: cat, effect: eff,
      icon: Array.from(String(c.icon || "🂠")).slice(0, 4).join(""),
      rule: String(c.rule ?? "").slice(0, 300),
    });
  }
  try { localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) { /* stockage indisponible */ }
  return out;
}

/* ---------- Moteur ---------- */
class Game {
  /* Le joueur 0 est humain, les autres sont des bots.
     Tour : on pioche 1 carte, puis on joue autant de cartes ACTION qu'on veut.
     Aucune défausse en fin de tour (seuls Rebut et Sacrifice défaussent). */
  constructor(n, cards) {
    this.cards = {};
    cards.forEach((c) => (this.cards[c.id] = c));
    this.deck = [];
    cards.forEach((c) => { for (let i = 0; i < c.qty; i++) this.deck.push(c.id); });
    shuffle(this.deck);
    this.discard = []; this.magnets = []; this.log = [];
    this.players = Array.from({ length: n }, (_, i) => ({
      name: i === 0 ? "Joueur 1" : `Bot ${i + 1}`, human: i === 0, hand: [], fort: false }));
    this.cur = 0; this.phase = "start"; this.plays = 0;
    this.gen = null; this.prompt = null; this.winner = null;
    this.playedCard = null; this.toDiscard = true;
    for (let i = 0; i < n; i++) for (let k = 0; k < HAND; k++) this.draw(i);
    this._continue();
  }

  /* ----- utilitaires ----- */
  nm(i) { return this.players[i].name; }
  cn(cid) { return this.cards[cid].name; }
  say(t) { this.log.push(t); }
  isCol(cid) { return this.cards[cid].category === "COLLECTION"; }
  eff(cid) { return this.cards[cid].effect; }
  others(me) { return this.players.map((_, i) => i).filter((i) => i !== me && !this.players[i].fort); }
  playable(cid) {
    const c = this.cards[cid];
    return c.category === "ACTION" && !!(EFFECTS[c.effect] && EFFECTS[c.effect][1]);
  }
  score(cid, hand) {
    const e = this.eff(cid);
    if (e === "totem") return -100;
    if (e === "joker") return 100;
    if (this.isCol(cid)) return 20 + 6 * hand.filter((x) => x === cid).length;
    return 5;
  }
  draw(pi) {
    for (;;) {
      if (!this.deck.length) {
        if (!this.discard.length) return null;
        this.deck = this.discard; this.discard = [];
        shuffle(this.deck);
        this.say("La défausse est remélangée pour refaire la pioche.");
      }
      const c = this.deck.pop();
      const mi = this.magnets.findIndex((m) => m.target === c);
      if (mi >= 0) {
        const m = this.magnets.splice(mi, 1)[0];
        this.players[m.owner].hand.push(c);
        this.discard.push(m.card);
        this.say(`🧲 L'Aimant de ${this.nm(m.owner)} attire ${this.cn(c)} !`);
        continue;
      }
      this.players[pi].hand.push(c);
      return c;
    }
  }
  _wins(hand) {
    if (hand.length < HAND || hand.some((c) => this.eff(c) === "totem")) return false;
    const jokers = hand.filter((c) => this.eff(c) === "joker").length;
    const cols = hand.filter((c) => this.isCol(c));
    if (new Set(cols).size + jokers >= HAND) return true;
    if (!cols.length) return false;
    const cnt = {};
    cols.forEach((c) => (cnt[c] = (cnt[c] || 0) + 1));
    return Math.max(...Object.values(cnt)) + jokers >= HAND;
  }
  _checkWin() {
    if (this.winner !== null) return;
    const n = this.players.length;
    for (let k = 0; k < n; k++) {
      const i = (this.cur + k) % n;
      if (this._wins(this.players[i].hand)) {
        this.winner = i; this.phase = "over";
        this.say(`🏆 ${this.nm(i)} gagne la partie !`);
        return;
      }
    }
  }
  _sort() { this.players.forEach((p) => p.hand.sort((a, b) => a - b)); }

  /* ----- déroulement ----- */
  _startTurn() {
    const p = this.players[this.cur];
    p.fort = false; // la Forteresse prend fin au début du tour de son propriétaire
    this.draw(this.cur);
    this.phase = "play"; this.plays = 0;
    this.say(`— Tour de ${p.name} —`);
    this._checkWin();
  }
  _endTurn() { this.cur = (this.cur + 1) % this.players.length; this.phase = "start"; }
  _play(idx) {
    const p = this.players[this.cur];
    const cid = p.hand.splice(idx, 1)[0];
    this.playedCard = cid; this.toDiscard = true;
    this.say(`${p.name} joue ${this.cn(cid)}.`);
    const f = this["e_" + this.eff(cid)] || this.e_none;
    this.gen = f.call(this, this.cur);
    this._drive(undefined);
  }
  _drive(send) {
    while (this.gen) {
      const r = this.gen.next(send);
      if (r.done) { this.gen = null; this.prompt = null; this._finishEffect(); return; }
      const pr = r.value;
      if (this.players[pr.who].human) { this.prompt = pr; return; }
      send = this.auto(pr);
    }
  }
  _finishEffect() {
    if (this.toDiscard) this.discard.push(this.playedCard);
    this._checkWin();
  }
  _continue() {
    while (this.winner === null && !this.gen) {
      const p = this.players[this.cur];
      if (this.phase === "start") { this._startTurn(); continue; }
      if (p.human) { this._sort(); return; }
      // bot : joue quelques cartes ACTION puis termine son tour
      const options = [];
      p.hand.forEach((c, i) => { if (this.playable(c) && this.eff(c) !== "voyance") options.push(i); });
      if (options.length && this.plays < 6 && Math.random() < 0.6) { this.plays++; this._play(pick(options)); }
      else this._endTurn();
    }
    if (this.winner !== null) this._sort();
  }
  auto(pr) {
    const { who, kind, options: opts } = pr;
    const hand = this.players[who].hand;
    if (kind === "confirm") return true;
    if (kind === "react") {
      const vals = opts.map((o) => o.value);
      return vals.includes("gardien") ? "gardien" : (vals.includes("ricochet") ? "ricochet" : "non");
    }
    if (kind === "shifumi") return pick(Object.keys(BEATS));
    if (kind === "reveal") return null;
    if (kind === "magnet") {
      let cols = Object.keys(this.cards).map(Number).filter((c) => this.isCol(c));
      if (!cols.length) cols = Object.keys(this.cards).map(Number);
      const key = (c) => hand.filter((x) => x === c).length + Math.random() * 0.9;
      return cols.reduce((b, c) => (key(c) > key(b) ? c : b));
    }
    if (kind === "give") return opts.reduce((b, o) => (this.score(o.card, hand) < this.score(b.card, hand) ? o : b)).value;
    if (kind === "take") {
      const key = (o) => this.score(o.card, hand) + Math.random() * 0.9;
      return opts.reduce((b, o) => (key(o) > key(b) ? o : b)).value;
    }
    return pick(opts).value;
  }

  /* ----- actions du joueur humain ----- */
  _canAct() { return this.winner === null && !this.gen && this.cur === 0; }
  actPlay(idx) {
    const hand = this.players[0].hand;
    if (this._canAct() && this.phase === "play" && Number.isInteger(idx) && idx >= 0 && idx < hand.length && this.playable(hand[idx])) {
      this._play(idx); this._continue();
    }
  }
  actEnd() { if (this._canAct() && this.phase === "play") { this._endTurn(); this._continue(); } }
  answer(value) {
    const pr = this.prompt;
    if (!this.gen || !pr) return;
    if (!pr.ok && !pr.options.some((o) => o.value === value)) return;
    this.prompt = null;
    this._drive(value);
    this._continue();
  }
  state() {
    const hand = this.players[0].hand;
    return {
      cur: this.cur, phase: this.phase, winner: this.winner,
      deck: this.deck.length, discard: this.discard.length,
      top: this.discard.length ? this.discard[this.discard.length - 1] : null,
      magnets: this.magnets.map((m) => ({ owner: this.nm(m.owner), target: m.target })),
      players: this.players.map((p) => ({ name: p.name, count: p.hand.length, human: p.human, fort: p.fort })),
      hand: hand.slice(), playable: hand.map((c) => this.playable(c)),
      my_turn: this._canAct(), log: this.log.slice(-14), prompt: this.prompt,
    };
  }

  /* ----- effets des cartes ACTION (générateurs : chaque yield pose une question) ----- */
  *_pick(me, targets, title) {
    if (targets.length === 1) return targets[0];
    return yield P(me, "target", title, targets.map((i) => ({ value: i, label: this.nm(i) })));
  }
  _opts(pairs) { return pairs.map(([k, c]) => ({ value: k, card: c })); }
  _seen(cid, ...who) { return who.includes(0) ? this.cn(cid) : "une carte"; }

  /* Réactions de la cible t : Gardien (annule) ou Ricochet (renvoie l'attaque).
     Retourne [attaquant, cible] définitifs, ou null si l'attaque est annulée. */
  *_defend(me, t, need = null, gardien = true) {
    let a = me;
    const atk = this.cn(this.playedCard);
    for (;;) {
      const hand = this.players[t].hand;
      const g = gardien ? hand.findIndex((c) => this.eff(c) === "gardien") : -1;
      const r = hand.findIndex((c) => this.eff(c) === "ricochet");
      let dests = [];
      if (r >= 0) {
        dests = this.players.map((_, i) => i).filter((i) =>
          i !== t && !this.players[i].fort && (!need || need(this.players[i].hand)));
      }
      const opts = [];
      if (g >= 0) opts.push({ value: "gardien", label: "🛡️ Gardien : annuler l'attaque" });
      if (dests.length) opts.push({ value: "ricochet", label: "↩️ Ricochet : renvoyer l'attaque" });
      if (!opts.length) return [a, t];
      opts.push({ value: "non", label: "Ne rien faire" });
      const choice = yield P(t, "react", `${this.nm(a)} joue ${atk} contre vous. Réagir ?`, opts);
      if (choice === "gardien") {
        this.discard.push(hand.splice(g, 1)[0]);
        this.say(`🛡️ ${this.nm(t)} se protège avec Gardien : ${atk} échoue.`);
        return null;
      }
      if (choice !== "ricochet") return [a, t];
      this.discard.push(hand.splice(r, 1)[0]);
      const d = yield* this._pick(t, dests, "Ricochet : vers quel joueur renvoyez-vous l'attaque ?");
      if (d === a) { // renvoyée à l'attaquant : les rôles s'inversent
        this.say(`↩️ ${this.nm(t)} renvoie ${atk} à ${this.nm(a)} !`);
        [a, t] = [t, a];
      } else {
        this.say(`↩️ ${this.nm(t)} renvoie ${atk} vers ${this.nm(d)} !`);
        t = d;
      }
    }
  }

  *e_none() { this.say("Cette carte n'a pas d'effet codé."); }

  *e_pillage(me) {
    const targets = this.others(me).filter((i) => this.players[i].hand.length);
    if (!targets.length) { this.say("Pillage : aucune cible."); return; }
    const t = yield* this._pick(me, targets, "Pillage : qui voulez-vous voler ?");
    const res = yield* this._defend(me, t, (h) => h.length > 0);
    if (!res) return;
    const [a, v] = res;
    const victim = this.players[v].hand;
    if (!victim.length) { this.say("Pillage : aucune carte à voler."); return; }
    this.players[a].hand.push(victim.splice(rnd(victim.length), 1)[0]);
    this.say(`${this.nm(a)} vole une carte à ${this.nm(v)}.`);
  }

  *e_echange(me) {
    const targets = this.others(me).filter((i) => this.players[i].hand.length);
    if (!this.players[me].hand.length || !targets.length) {
      this.say("Échange : impossible (pas de carte à donner ou pas de cible)."); return;
    }
    const t = yield* this._pick(me, targets, "Échange : avec quel adversaire ?");
    const res = yield* this._defend(me, t, (h) => h.length > 0, false);
    if (!res) return;
    const [a, v] = res;
    const mine = this.players[a].hand, theirs = this.players[v].hand;
    if (!mine.length || !theirs.length) { this.say("Échange : impossible (une main est vide)."); return; }
    const k = yield P(a, "give", "Échange : quelle carte donnez-vous ?", this._opts(mine.map((c, i) => [i, c])));
    // c'est l'adversaire qui choisit, sans que le joueur actif voie sa main
    const j = yield P(v, "give", `${this.nm(a)} vous force à un échange : quelle carte lui donnez-vous ?`,
      this._opts(theirs.map((c, i) => [i, c])));
    [mine[k], theirs[j]] = [theirs[j], mine[k]];
    this.say(`${this.nm(a)} échange une carte avec ${this.nm(v)} (choisie par ${this.nm(v)}).`);
  }

  *e_shifumi(me) {
    const targets = this.others(me).filter((i) => this.players[i].hand.length);
    if (!this.players[me].hand.length || !targets.length) { this.say("Shifumi : impossible."); return; }
    const t = yield* this._pick(me, targets, "Shifumi : contre quel adversaire ?");
    const res = yield* this._defend(me, t, (h) => h.length > 0);
    if (!res) return;
    const [a, v] = res;
    const hand = this.players[a].hand, theirs = this.players[v].hand;
    if (!hand.length || !theirs.length) { this.say("Shifumi : impossible (une main est vide)."); return; }
    const k = yield P(a, "give", "Shifumi : quelle carte de votre main mettez-vous en jeu ?",
      this._opts(hand.map((c, i) => [i, c])));
    const j = rnd(theirs.length); // sa mise est tirée au hasard
    const rps = [{ value: "pierre", label: "✊ Pierre" }, { value: "feuille", label: "✋ Feuille" },
                 { value: "ciseaux", label: "✌️ Ciseaux" }];
    let x, y;
    for (;;) {
      x = yield P(a, "shifumi", `Shifumi contre ${this.nm(v)} : votre choix ?`, rps);
      y = yield P(v, "shifumi", `Shifumi contre ${this.nm(a)} : votre choix ?`, rps);
      this.say(`Shifumi : ${this.nm(a)} ${x} / ${this.nm(v)} ${y}.`);
      if (x !== y) break;
      this.say("Égalité, on recommence.");
    }
    if (BEATS[x] === y) {
      const card = theirs.splice(j, 1)[0];
      hand.push(card);
      this.say(`${this.nm(a)} gagne et prend ${this._seen(card, a, v)} à ${this.nm(v)}.`);
    } else {
      const card = hand.splice(k, 1)[0];
      theirs.push(card);
      this.say(`${this.nm(v)} gagne et prend ${this._seen(card, a, v)} à ${this.nm(a)}.`);
    }
  }

  *e_mineur(me) {
    if (!this.discard.length) { this.say("Mineur : la défausse est vide."); return; }
    const k = yield P(me, "take", "Mineur : quelle carte prenez-vous dans la défausse ?",
      this._opts(this.discard.map((c, i) => [i, c])));
    const card = this.discard.splice(k, 1)[0];
    this.players[me].hand.push(card);
    this.say(`${this.nm(me)} récupère ${this.cn(card)} dans la défausse.`);
  }

  *e_sacrifice(me) {
    const hand = this.players[me].hand;
    if (hand.length) {
      const k = yield P(me, "give", "Sacrifice : quelle carte jetez-vous ?", this._opts(hand.map((c, i) => [i, c])));
      this.discard.push(hand.splice(k, 1)[0]);
    }
    this.draw(me);
    this.say(`${this.nm(me)} sacrifie une carte et en pioche une nouvelle.`);
  }

  *e_voyance(me) {
    const targets = this.others(me).filter((i) => this.players[i].hand.length);
    if (!targets.length) { this.say("Voyance : aucune cible."); return; }
    const t = yield* this._pick(me, targets, "Voyance : la main de quel adversaire ?");
    this.say(`${this.nm(me)} regarde la main de ${this.nm(t)}.`);
    yield P(me, "reveal", `Main de ${this.nm(t)}`, this._opts(this.players[t].hand.map((c, i) => [i, c])), true);
  }

  *e_pioche2(me) {
    this.draw(me); this.draw(me);
    this.say(`${this.nm(me)} pioche deux cartes.`);
  }

  *e_aimant(me) {
    const tgt = yield P(me, "magnet", "Aimant : quelle carte ciblez-vous ?",
      Object.keys(this.cards).map(Number).sort((a, b) => a - b).map((c) => ({ value: c, card: c })));
    this.magnets.push({ owner: me, target: tgt, card: this.playedCard });
    this.toDiscard = false;
    this.say(`🧲 ${this.nm(me)} place un Aimant ciblant ${this.cn(tgt)}.`);
  }

  *e_braquage(me) {
    const targets = this.others(me);
    if (!targets.length) { this.say("Braquage : aucune cible."); return; }
    const t = yield* this._pick(me, targets, "Braquage : la main de quel adversaire ?");
    const res = yield* this._defend(me, t);
    if (!res) return;
    const [a, v] = res;
    const pa = this.players[a], pv = this.players[v];
    [pa.hand, pv.hand] = [pv.hand, pa.hand];
    this.say(`${this.nm(a)} échange sa main avec celle de ${this.nm(v)}.`);
  }

  *e_resurrection(me) {
    if (this.discard.length) {
      const card = this.discard.pop();
      this.players[me].hand.push(card);
      this.say(`${this.nm(me)} ressuscite ${this.cn(card)}.`);
    } else this.say("Résurrection : la défausse est vide.");
  }

  *e_rebut(me) {
    const hasCol = (h) => h.some((c) => this.isCol(c));
    const targets = this.others(me).filter((i) => hasCol(this.players[i].hand));
    if (!targets.length) { this.say("Rebut : aucun adversaire n'a de carte COLLECTION."); return; }
    const t = yield* this._pick(me, targets, "Rebut : quel adversaire doit jeter une carte COLLECTION ?");
    const res = yield* this._defend(me, t, hasCol, false);
    if (!res) return;
    const [a, v] = res;
    const theirs = this.players[v].hand;
    if (!hasCol(theirs)) { this.say("Rebut : aucune carte COLLECTION à jeter."); return; }
    const j = yield P(v, "give", `${this.nm(a)} joue Rebut : quelle carte COLLECTION jetez-vous ?`,
      this._opts(theirs.map((c, i) => [i, c]).filter(([, c]) => this.isCol(c))));
    const card = theirs.splice(j, 1)[0];
    this.discard.push(card);
    this.say(`${this.nm(v)} jette ${this.cn(card)}.`);
  }

  *e_forteresse(me) {
    this.players[me].fort = true;
    this.say(`🏰 ${this.nm(me)} se retranche : intouchable jusqu'à son prochain tour.`);
  }

  *e_detecteur(me) {
    if (this.deck.length < 3 && this.discard.length) { // défausse remélangée glissée sous la pioche
      const d = this.discard; this.discard = [];
      shuffle(d);
      this.deck = d.concat(this.deck);
    }
    const top = [];
    for (let i = Math.min(3, this.deck.length); i > 0; i--) top.push(this.deck.pop()); // top[0] = dessus
    if (!top.length) { this.say("Détecteur : la pioche est vide."); return; }
    const found = top.find((c) => this.isCol(c));
    yield P(me, "reveal", "Détecteur : les 3 premières cartes de la pioche (vous prenez la première carte COLLECTION)",
      top.map((c, i) => ({ value: i, card: c })), true);
    const rest = top.slice();
    if (found !== undefined) {
      rest.splice(rest.indexOf(found), 1);
      this.players[me].hand.push(found);
      this.say(`🔍 ${this.nm(me)} fouille la pioche et prend ${this._seen(found, me)}.`);
    } else this.say(`🔍 ${this.nm(me)} fouille la pioche sans trouver de carte COLLECTION.`);
    this.deck.unshift(...rest); // le reste repart sous la pioche
  }
}

/* ---------- API utilisée par l'interface ---------- */
const QuintoAPI = {
  _game: null,
  async get_cards() { return storeLoad(); },
  async get_effects() { return Object.entries(EFFECTS).map(([key, v]) => ({ key, label: v[0], playable: v[1] })); },
  async save_cards(cards) { return storeSave(cards); },
  async reset_cards() { return storeSave(DEFAULT_CARDS); },
  async new_game(n) {
    n = Math.max(2, Math.min(6, parseInt(n, 10) || 2));
    this._game = new Game(n, storeLoad());
    return this._game.state();
  },
  async play(idx) { this._game.actPlay(idx); return this._game.state(); },
  async end_turn() { this._game.actEnd(); return this._game.state(); },
  async answer(value) { this._game.answer(value); return this._game.state(); },
};

root.QuintoAPI = QuintoAPI;
if (typeof module !== "undefined") module.exports = { Game, EFFECTS, QuintoAPI };
})(typeof window !== "undefined" ? window : globalThis);
