const RIVAL_RUNICS = {
  0: {
    rook: ['Lumen', 'brilliant, humble chart-reader', 'humble'], mira: ['Margin', 'analytical fee-auditor', 'analyst'], spark: ['Zip', 'loud competitive spark', 'loud'], wolf: ['Velvet', 'sneaky opportunity-spinner', 'sneaky'], 'rook-copy': ['Prism', 'funny, occasionally-wrong optimist', 'funny'], cobalt: ['Ledger', 'careful risk-checker who respects good calls', 'respectful'], nori: ['Pip', 'curious bargain-hunter', 'playful'],
  },
  1: {
    rook: ['Pearlbyte', 'brilliant, humble depth-reader', 'humble'], mira: ['Current', 'analytical, sarcastic route-checker', 'analyst'], spark: ['Bubbles', 'loud competitive tactician', 'loud'], wolf: ['Slick', 'sneaky quote-spinner', 'sneaky'], 'rook-copy': ['Glimmer', 'funny, occasionally-wrong optimist', 'funny'], pearl: ['Abyss', 'patient researcher who respects a good read', 'respectful'], kelp: ['Compass', 'quietly precise strategist', 'calm'],
  },
  2: {
    rook: ['Dawnbyte', 'brilliant, humble strategist', 'humble'], mira: ['Basis', 'analytical, sarcastic accountant', 'analyst'], spark: ['Voltage', 'loud competitive caller', 'loud'], wolf: ['Velvet 2.0', 'sneaky deal-spinner', 'sneaky'], 'rook-copy': ['Glitch', 'funny, occasionally-wrong forecaster', 'funny'], cinder: ['Copperline', 'practical risk-checker who respects good calls', 'respectful'], vex: ['Nightcalc', 'patient, theatrical analyst', 'calm'],
  },
};

const BANKS = {
  upPlayer: [
    (a) => `The modeled path is up ${a.move.toFixed(2)}%, but the all-in estimate is ${a.netLabel} after modeled costs. Green is not the same as guaranteed.`,
    (a) => `Okay, the study path shows +${a.move.toFixed(2)}%. The modeled net is ${a.netLabel} on this $${a.budgetLabel} practice size—not a promise for another position.`,
    (a) => `We have upward movement in this recorded example: +${a.move.toFixed(2)}%. Check the ${a.feesLabel} in modeled costs before calling the exit a win.`,
    (a) => `The chart math has motion: +${a.move.toFixed(2)}% in this study. After the modeled costs, this size's result is ${a.netLabel}. Keep those two facts together.`,
  ],
  downPlayer: [
    (a) => `This study path is down ${Math.abs(a.move).toFixed(2)}%; its modeled full-exit net is ${a.netLabel}. Patience is a plan, not a reason to ignore the numbers.`,
    (a) => `Red on the supplied path: ${a.move.toFixed(2)}%. The modeled net after costs is ${a.netLabel}; no bounce is supplied or guaranteed.`,
    (a) => `The scenario moves ${Math.abs(a.move).toFixed(2)}% against the entry. Before any victory speech, note the modeled net is ${a.netLabel}.`,
    (a) => `This is a losing modeled path so far: ${a.move.toFixed(2)}%, with ${a.netLabel} estimated after costs for this size. Don't let a confident prediction replace the data.`,
  ],
  feePlayer: [
    (a) => `That looks green, but modeled entry and exit costs total ${a.feesLabel}; the full-exit net is ${a.netLabel}. Fees changed the read.`,
    (a) => `The gross move is not the bag. With ${a.feesLabel} in modeled entry/exit costs, this case nets ${a.netLabel}. If net is negative, passing is a valid move.`,
    (a) => `Hold up—the study's price path is +${a.move.toFixed(2)}%, but after its modeled fees the net is ${a.netLabel}. That's why we do the math first.`,
    (a) => `The fee line is part of the trade, not decoration: ${a.feesLabel} modeled costs and ${a.netLabel} modeled net for this position.`,
  ],
  flatPlayer: [
    (a) => `The supplied path is ${a.move.toFixed(2)}%; after the modeled costs, this position's full-exit net is ${a.netLabel}. Small moves still have a bill.`,
    (a) => `Not much movement in this example: ${a.move.toFixed(2)}%. Its modeled net is ${a.netLabel}; we don't have a guaranteed next candle.`,
    (a) => `The recorded move is modest at ${a.move.toFixed(2)}%, and the cost-aware result is ${a.netLabel}. Size and fees still count.`,
  ],
  flashGood: [
    (a) => `Borrowed ${a.loanLabel} goes back. This screen's estimated net is ${a.netLabel} after its modeled costs—that net, not principal, is the only possible practice surplus.`,
    (a) => `The loan is ${a.loanLabel}, not our money. The supplied screen estimates ${a.netLabel} net after modeled costs; success is still hypothetical.`,
    (a) => `Borrow, route, repay ${a.loanLabel}; only the screen's ${a.netLabel} estimated net could count in this practice. Principal is not profit.`,
    (a) => `The spreadsheet says ${a.netLabel} modeled net on a ${a.loanLabel} loan. Principal gets repaid, and this indicative estimate is not an executable result.`,
  ],
  flashBad: [
    (a) => `The displayed spread doesn't survive the supplied cost assumptions: modeled net ${a.netLabel} on loan ${a.loanLabel}. Declining can be the cleanest call.`,
    (a) => `That loan principal is still ${a.loanLabel} to repay, while the source math estimates ${a.netLabel} net. Negative net is not an easy bag.`,
    (a) => `We have the actual modeled net: ${a.netLabel} after the stated costs. If the estimate is negative, no hype can make the arithmetic positive.`,
    (a) => `The costs beat the spread here: the supplied equation returns ${a.netLabel} net, not a guaranteed upside. Passing is a real strategy.`,
  ],
  fakePlayer: [
    (a) => `The display says ${a.netLabel}, but the source flags ${a.liquidity}. A quote without usable depth is not a fill.`,
    (a) => `A pretty estimate is not bag money. The supplied evidence is ${a.liquidity}; we cannot assume that quote executes.`,
    (a) => `Before trusting that number, check the source: ${a.liquidity}. The displayed ${a.netLabel} remains an unverified estimate.`,
  ],
  neutralPlayer: [
    (a) => `This card provides ${a.available}. I won't invent a momentum, volatility, liquidity, or timing read that isn't in the data.`,
    (a) => `Our evidence is limited to ${a.available}. No supplied momentum/volatility measure means no fake chart prophecy from me.`,
    (a) => `We can explain what the card actually gives us—${a.available}—and leave unsupplied metrics unknown. That's the honest read.`,
  ],
  holdPlayer: [
    (r) => `You held the position: no units sold and no sale P/L was realized by that choice. Current unrealized P/L is ${r.unrealizedLabel}.`,
    (r) => `Holding keeps the inventory exposed. This choice realized $0.00 from a sale; the ledger's unrealized P/L is ${r.unrealizedLabel}.`,
    (r) => `No exit happened on HOLD. Your current unrealized P/L reads ${r.unrealizedLabel}; it can change with later simulated ticks.`,
  ],
  shavePlayer: [
    (r) => `A 10% slice is secured: ${r.unitsLabel} units sold, ${r.proceedsLabel} recovered after ${r.feeLabel} exit costs, and ${r.realizedLabel} realized on that slice.`,
    (r) => `That was a measured trim: 10% of the original position sold. The slice realized ${r.realizedLabel}; ${r.proceedsLabel} returned to simulated cash.`,
    (r) => `You shaved 10% rather than exiting everything. Actual slice P/L: ${r.realizedLabel}; after-fee proceeds: ${r.proceedsLabel}.`,
  ],
  sellPlayer: [
    (r) => `Full exit recorded: ${r.unitsLabel} units sold, ${r.proceedsLabel} recovered after ${r.feeLabel} exit costs, realized P/L ${r.realizedLabel}.`,
    (r) => `You closed the position. The slice-by-slice ledger shows ${r.realizedLabel} realized after the modeled exit costs; no forecast needed.`,
    (r) => `The full position is out. Actual after-fee proceeds were ${r.proceedsLabel}, with ${r.realizedLabel} realized P/L.`,
  ],
  goodTiming: [
    (a) => `The supplied timing field labels this ${a.timing}. The recorded result is ${a.netLabel}; that's a review of this scenario, not a rule for the next one.`,
    (a) => `Timing note: ${a.timing}, according to the scenario. We can report its ${a.netLabel} modeled result, not guarantee a repeat.`,
  ],
};

const RIVAL_BANKS = {
  up: [
    (a) => `This recorded path is up ${a.move.toFixed(2)}%, and the cost-aware net is ${a.netLabel}. I like the read, with the assumptions attached.`,
    (a) => `Green on the supplied study, ${a.move.toFixed(2)}%; modeled net ${a.netLabel}. I can celebrate the math, not promise the future.`,
    (a) => `Okay, the example has upward motion. ${a.netLabel} after modeled costs is the useful number—not just the color.`,
  ],
  down: [
    (a) => `The supplied path is down ${Math.abs(a.move).toFixed(2)}%. I don't see evidence for a guaranteed bounce; the modeled net is ${a.netLabel}.`,
    (a) => `Red means red in this study: ${a.move.toFixed(2)}%, net ${a.netLabel} after costs. I withdraw the victory speech.`,
    (a) => `I was ready to hype it, but the data says ${a.move.toFixed(2)}% and ${a.netLabel} modeled net. Your call should follow the evidence.`,
  ],
  flat: [
    (a) => `The supplied path is flat at ${a.move.toFixed(2)}%; the modeled net after costs is ${a.netLabel}. No next move is provided.`,
    (a) => `No meaningful move in this example: ${a.move.toFixed(2)}%, with ${a.netLabel} modeled net. I can't infer what comes next.`,
  ],
  bait: [
    (a) => `An easy bag! ...Wait, the supplied after-cost estimate is ${a.netLabel}. I may have skipped a line in the spreadsheet.`,
    (a) => `Take it—unless those ${a.feesLabel} costs are real in this model. Okay, fine, the net says ${a.netLabel}; I got ahead of myself.`,
    (a) => `The gross move looked cute. The cost-aware net is ${a.netLabel}. I was confidently reading the wrong column.`,
  ],
  flashGood: [
    (a) => `Principal ${a.loanLabel} goes back; the screen's estimated ${a.netLabel} is the only possible surplus. Clean distinction, Rookie RUNIC.`,
    (a) => `I respect that read: ${a.loanLabel} is borrowed principal, and ${a.netLabel} is the source's modeled net—not a payout promise.`,
    (a) => `Good catch: repay ${a.loanLabel}; don't call it profit. The screen only estimates ${a.netLabel} after its assumptions.`,
  ],
  flashBad: [
    (a) => `I wanted the spread to work, but the modeled net is ${a.netLabel} on ${a.loanLabel} principal. Declining is defensible.`,
    (a) => `That estimate lands at ${a.netLabel} net after the given costs. Okay, Runic, you caught the fee trap.`,
    (a) => `No easy bag in this equation: loan ${a.loanLabel}, modeled net ${a.netLabel}. The numbers beat my sales pitch.`,
  ],
  fake: [
    (a) => `That displayed ${a.netLabel} is tempting, but ${a.liquidity} is a real warning. I can't call a quote a fill.`,
    (a) => `I almost chased it. The source says ${a.liquidity}; the shiny estimate still needs executable depth.`,
    (a) => `Your RUNIC has a point: ${a.liquidity}. The shown net is not confirmed money.`,
  ],
  generic: [
    (a) => `We only have ${a.available} on this card. I won't pretend the missing metrics are secretly bullish.`,
    (a) => `That's the supplied evidence: ${a.available}. If momentum, liquidity, or volatility is absent, we should say so.`,
    (a) => `I can argue the interpretation, not add data: ${a.available}.`,
  ],
  hold: [
    (r) => `HOLD means exposure stays open; this choice sold nothing. Unrealized P/L is ${r.unrealizedLabel}, not realized cash.`,
    (r) => `No sale, no realized sale P/L on this click. The ledger says ${r.unrealizedLabel} unrealized—keep watching the position.`,
  ],
  shave: [
    (r) => `Okay, I see you: 10% trimmed, ${r.proceedsLabel} recovered after the fee, and the slice realized ${r.realizedLabel}.`,
    (r) => `Respect. A small exit, not an all-or-nothing call: ${r.realizedLabel} realized on the 10% slice.`,
  ],
  sell: [
    (r) => `Full exit, actual ledger result: ${r.realizedLabel} realized after ${r.feeLabel} in modeled exit costs.`,
    (r) => `You closed it; ${r.proceedsLabel} came back after costs and the recorded realized P/L is ${r.realizedLabel}.`,
  ],
};

const money = (value) => `${value < 0 ? '−' : ''}$${Math.abs(value).toFixed(2)}`;
const finite = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
};
const suppliedText = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : null;
  if (typeof value !== 'string') return null;
  const clean = value.trim();
  return clean ? clean : null;
};
const moneyIfSupplied = (value) => {
  const amount = finite(value);
  return amount === null ? 'not supplied' : money(amount);
};
const choose = (lines, pick) => pick ? pick(lines) : lines[0];

export function rivalFor(worldIndex, npcId) {
  const [name, personality, style] = RIVAL_RUNICS[worldIndex]?.[npcId] || ['Rune', 'curious market companion', 'analyst'];
  return { name, personality, style };
}

export function analyzeMarket(scenario = {}, feeRate = 0.006) {
  const budget = finite(scenario.budget);
  const loan = finite(scenario.loan) ?? (scenario.kind === 'flash' ? budget : null);
  const move = finite(scenario.move);
  const suppliedNet = finite(scenario.net);
  const referenceNet = finite(scenario.referenceFull);
  const spread = finite(scenario.spreadPercent);
  const percentageCost = finite(scenario.percentageCost);
  const fixedGas = finite(scenario.fixedGas);
  let net = suppliedNet;
  let fees = null;
  let grossExit = null;
  let proceeds = null;
  let entryFee = null;
  let exitFee = null;

  if (scenario.kind === 'flash' && loan !== null && spread !== null && percentageCost !== null && fixedGas !== null) {
    net = Math.round((loan * (spread - percentageCost) / 100 - fixedGas) * 100) / 100;
    fees = loan * percentageCost / 100 + fixedGas;
  } else if (budget !== null && move !== null) {
    const entryValue = budget / (1 + feeRate);
    entryFee = budget - entryValue;
    grossExit = entryValue * (1 + move / 100);
    exitFee = grossExit * feeRate;
    proceeds = grossExit - exitFee;
    fees = entryFee + exitFee;
    const modeledNet = Math.round((proceeds - budget) * 100) / 100;
    net = referenceNet !== null ? referenceNet : modeledNet;
  }

  const netLabel = net === null ? 'not supplied' : money(net);
  const budgetLabel = budget === null ? 'unknown' : budget.toFixed(2);
  const feesLabel = fees === null ? 'not supplied' : money(fees);
  const loanLabel = loan === null ? (budget === null ? 'not supplied' : money(budget)) : money(loan);
  let liquidity = '';
  if (scenario.family === 'ORE') liquidity = 'the source reported zero daily volume';
  else if (scenario.family === 'ELSA') liquidity = 'the source described the selling pool as thin';
  else liquidity = suppliedText(scenario.liquidityEvidence) || '';

  const metrics = [];
  if (budget !== null && scenario.kind !== 'flash') metrics.push(`Practice size ${money(budget)}`);
  if (move !== null) metrics.push(`Modeled path ${move >= 0 ? '+' : ''}${move.toFixed(2)}%`);
  if (loan !== null) metrics.push(`Borrowed principal ${money(loan)} (repayment required)`);
  const check = suppliedText(scenario.check);
  if (check !== null) metrics.push(`Source screen check ${check}`);
  if (spread !== null) metrics.push(`Spread ${spread.toFixed(2)}%`);
  if (percentageCost !== null) metrics.push(`Percentage costs ${percentageCost.toFixed(2)}%`);
  if (fixedGas !== null) metrics.push(`Fixed cost ${money(fixedGas)}`);
  if (fees !== null) metrics.push(`Modeled costs ${money(fees)}`);
  for (const [label, value] of [
    ['Entry price', scenario.entryPrice], ['Exit price', scenario.exitPrice], ['Slippage', scenario.slippage],
    ['Momentum', scenario.momentum], ['Volatility', scenario.volatility], ['Liquidity', scenario.liquidity],
    ['Timing', scenario.timingStatus ?? scenario.timing], ['Repayment', scenario.repayment], ['Net result', scenario.netResult],
  ]) {
    const display = suppliedText(value);
    if (display !== null) metrics.push(`${label} ${display}`);
  }
  if (net !== null) metrics.push(`Modeled net ${money(net)}`);
  const realizedPL = finite(scenario.realizedPL);
  const unrealizedPL = finite(scenario.unrealizedPL);
  if (realizedPL !== null) metrics.push(`Realized P/L ${money(realizedPL)}`);
  if (unrealizedPL !== null) metrics.push(`Unrealized P/L ${money(unrealizedPL)}`);

  const timing = suppliedText(scenario.timingStatus) ?? suppliedText(scenario.timing) ?? '';
  const liquidityKnown = Boolean(liquidity || suppliedText(scenario.liquidity));
  const unknownMetrics = [
    suppliedText(scenario.momentum) === null ? 'momentum' : null,
    suppliedText(scenario.volatility) === null ? 'volatility' : null,
    !liquidityKnown ? 'liquidity' : null,
    !timing ? 'timing' : null,
  ].filter(Boolean);
  const available = metrics.length ? metrics.slice(0, 4).join('; ') : 'no numerical price, fee, or outcome fields';
  return {
    budget, budgetLabel, loan, loanLabel, move, net, netLabel, fees, feesLabel, grossExit, proceeds, entryFee, exitFee,
    liquidity, metrics, available, timing, unknownMetrics,
    hasPriceRead: move !== null || finite(scenario.entryPrice) !== null || finite(scenario.exitPrice) !== null,
    scenario,
  };
}

export function buildRunicDialogue({ npc, scenario = {}, worldIndex = 0, stage = 'analysis', result = null, pick = null }) {
  const rival = rivalFor(worldIndex, npc?.id);
  const analysis = analyzeMarket(scenario);
  const a = analysis;
  let player;
  let rivalLine;

  if (stage === 'outcome' && result) {
    const r = {
      unitsLabel: finite(result.soldQuantity) === null ? 'not supplied' : finite(result.soldQuantity).toFixed(3),
      proceedsLabel: moneyIfSupplied(result.proceeds), feeLabel: moneyIfSupplied(result.exitFee),
      realizedLabel: moneyIfSupplied(result.realized), unrealizedLabel: moneyIfSupplied(result.unrealizedPL),
    };
    if (result.choice === 'flashSuccess') {
      const applied = finite(result.applied);
      player = applied === null
        ? `The flash practice was marked successful, but the applied simulated net was not supplied. Borrowed ${a.loanLabel} was repaid; principal never became profit.`
        : `Borrowed ${a.loanLabel} was repaid; the successful practice recorded ${money(applied)} modeled net in simulated cash. Principal never became profit.`;
      rivalLine = applied === null
        ? `The source screen estimate is ${a.netLabel}; the actual applied practice amount was not supplied, so I won't treat the estimate as a booked result.`
        : `The ledger records ${money(applied)} applied in practice. The source screen estimate is ${a.netLabel}; neither is a promise about a real trade.`;
    } else if (result.choice === 'decline') {
      player = `You declined before borrowing. No practice cash movement was booked; the screen estimate remains ${a.netLabel}, not a guaranteed missed profit.`;
      rivalLine = `No principal moved and no practice outcome was booked. We kept the screen's ${a.netLabel} estimate in the hypothetical column.`;
    } else if (result.choice === 'hold') {
      player = choose(BANKS.holdPlayer, pick)(r);
      rivalLine = choose(RIVAL_BANKS.hold, pick)(r);
    } else if (result.choice === 'shave') {
      player = choose(BANKS.shavePlayer, pick)(r);
      rivalLine = choose(RIVAL_BANKS.shave, pick)(r);
    } else if (result.choice === 'sell') {
      player = choose(BANKS.sellPlayer, pick)(r);
      rivalLine = choose(RIVAL_BANKS.sell, pick)(r);
    } else {
      const change = moneyIfSupplied(result.change);
      player = change === 'not supplied'
        ? 'The outcome was selected, but this call supplied no numerical equity change. The ledger—not a prediction—decides what changed.'
        : `The selected result is ${change} in simulated equity. The ledger—not a prediction—decides what changed.`;
      rivalLine = change === 'not supplied'
        ? 'No numerical result was supplied for this outcome, so I will not fill in a number.'
        : `I checked the actual result: ${change} simulated equity change. No extra outcome is implied.`;
    }
  } else if (scenario.family === 'ORE' || scenario.family === 'ELSA' || a.liquidity) {
    player = choose(BANKS.fakePlayer, pick)(a);
    rivalLine = choose(RIVAL_BANKS.fake, pick)(a);
  } else if (scenario.kind === 'flash' || a.loan !== null) {
    if (a.net === null) {
      player = choose(BANKS.neutralPlayer, pick)(a);
      rivalLine = choose(RIVAL_BANKS.generic, pick)(a);
    } else if (a.net > 0) {
      player = choose(BANKS.flashGood, pick)(a);
      rivalLine = choose(RIVAL_BANKS.flashGood, pick)(a);
    } else {
      player = choose(BANKS.flashBad, pick)(a);
      rivalLine = rival.style === 'sneaky' || rival.style === 'loud'
        ? choose(RIVAL_BANKS.bait, pick)(a)
        : choose(RIVAL_BANKS.flashBad, pick)(a);
    }
  } else if (a.move !== null && a.move > 0 && a.net !== null && a.net <= 0) {
    player = choose(BANKS.feePlayer, pick)(a);
    rivalLine = choose(RIVAL_BANKS.bait, pick)(a);
  } else if (a.move !== null && a.move > 0) {
    player = choose(BANKS.upPlayer, pick)(a);
    rivalLine = choose(RIVAL_BANKS.up, pick)(a);
  } else if (a.move !== null && a.move < 0) {
    player = choose(BANKS.downPlayer, pick)(a);
    rivalLine = choose(RIVAL_BANKS.down, pick)(a);
  } else if (a.move !== null) {
    player = choose(BANKS.flatPlayer, pick)(a);
    rivalLine = choose(RIVAL_BANKS.flat, pick)(a);
  } else {
    player = choose(BANKS.neutralPlayer, pick)(a);
    rivalLine = choose(RIVAL_BANKS.generic, pick)(a);
  }

  if (a.timing && stage !== 'outcome') {
    player = `${player} ${choose(BANKS.goodTiming, pick)(a)}`;
  }
  if (stage !== 'outcome' && a.unknownMetrics.length) {
    player = `${player} Missing data: ${a.unknownMetrics.join(', ')} not supplied; I won't infer any of them.`;
  }
  return { player, rival: rivalLine, rivalName: rival.name, personality: rival.personality, metrics: a.metrics.slice(0, 5), analysis: a };
}
