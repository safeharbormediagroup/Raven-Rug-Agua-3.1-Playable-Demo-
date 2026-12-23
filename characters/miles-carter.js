// Keep the historical ID for existing saves and soundtrack lookup; the character
// occupying this roster slot is Miles Carter, better known around the Grid as PIPELINE.
export const character = {
  id: 'lil-reup', nickname: 'PIPELINE', name: 'Miles Carter', portrait: 'assets/miles-pipeline-portrait.webp', icon: '🔧',
  colors: { primary: '#263f68', secondary: '#171f31', accent: '#d98a4e', glow: '#f2a35c' },
  style: 'Navy work shirt with copper-orange piping, a sturdy tool belt, and a well-used adjustable wrench',
  musicTaste: 'Hip-hop, soul & shop radio',
  backstory: 'Miles Carter is an independent plumber who knows that a small leak can become a whole neighborhood’s problem if nobody checks the line. When a break in the Grid’s water pipes threatened the routes between its three kingdoms, the local crews asked him to trace the fault and help get the flow back. He saved this $100 from repair calls and trusts careful checks more than big promises.',
  intro: '“Miles Carter—most folks just call me PIPELINE. The Grid’s water lines sprang a leak, so I came to help the crews track it down and get the flow moving again. I earned this hundred on repair calls. Let’s check every connection before we make a move.”',
  motivation: 'Repair the Grid’s water lines, reconnect the three kingdoms, and leave the local crews with a reliable route they can maintain.',
  companion: { name: 'BYTE', intro: 'A quick-witted route analyst who keeps the receipts and calls out missing evidence.' },
  voice: {
    idle: ['A clean route starts with checking every connection.', 'If the numbers do not hold pressure, do not force the line.', 'Good work takes patience. So does a sound plan.'],
    buy: ['We opened a position. Check the costs and make sure the line can handle the pressure.', 'Entry is logged. Let’s keep an eye on the whole system, not just one fitting.'],
    sell: ['That position is closed and the result is recorded. No leaks in the ledger.', 'Line is shut off. Check the final numbers before we open another one.'],
    hold: ['We can leave it running for now, but keep checking the gauges.', 'Holding is a choice. Stay ready to adjust if the readings change.'],
    shave: ['Trimmed ten percent and eased the pressure on the rest.', 'Small adjustment made. Keep monitoring the remaining position.'],
    flash: ['Borrowed principal has to go back in the same transaction. Count every fee in the line.', 'Borrow, route, repay. If the figures do not connect cleanly, do not force the pipe.'],
    win: ['That practice run held under its assumptions. Keep checking the joints.', 'Good result in the simulation. Write down what worked before the next repair.'],
    lose: ['That model sprung a leak. Let’s inspect the assumptions and the costs.', 'A rough reading, not a forecast. We can find where the plan lost pressure.'],
    competitor: ['Same route, different crew. I’ll keep my own measurements and plan.', 'That ghost is closing in, but I am not skipping a safety check to rush ahead.'],
    analyze: ['What do the supplied readings tell us, and where is the evidence still missing?', 'A pressure gauge is only useful if you know what it measures. Check the depth and costs.'],
    graduation: '“Three kingdoms back on the line. We checked the connections, watched the pressure, and left the system stronger than we found it.”',
    hunter: ['You got me, Hunter. That chase worked up a thirst—could I get a sip from the water bag?', 'Fair capture. I was watching the route and missed the shot. Mind sharing a little water?'],
  },
};
