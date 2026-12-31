// What each coach says. Quips are flavour only: the chess explanation is always written by explain.js.
// To add a coach: draw it in art.js (SKIN and SKINS) and add an entry here with every event in EVENTS.
export const EVENTS = ['home', 'homeDone', 'homeBack', 'start', 'returning', 'good', 'great', 'win', 'fast', 'scrappy', 'mate',
  'mistake', 'ok', 'hint', 'answer', 'trophy', 'unlock', 'goal'];

export const COACHES = {
  classic: {
    trait: 'Calm and fair. A steady old-school teacher.',
    lines: {
      home: ['Ready when you are.', 'The board is set.', 'One good move at a time.'],
      homeDone: ['Goal met. Well played.', 'A solid day’s work.', 'You have earned a rest, or one more.'],
      homeBack: ['Some old positions are waiting.', 'Let’s settle an old score.', 'A second look pays off.'],
      start: ['Look before you move.', 'Checks, captures, threats.', 'Take your time with this one.'],
      returning: ['We have met this one before.', 'You know more than last time.', 'Try it with fresh eyes.'],
      good: ['That’s the idea.', 'Keep going.', 'Well seen.'],
      great: ['Now that is a fine move.', 'Beautifully found.', 'I could not have done better.'],
      win: ['Cleanly done.', 'Very nice work.', 'That is how it’s played.'],
      fast: ['Quick and correct.', 'You saw that early.', 'Sharp today.'],
      scrappy: ['You got there. That counts.', 'Stumbled, then solved.', 'Now you’ll remember it.'],
      mate: ['Checkmate. Splendid.', 'The king has nowhere to go.', 'A tidy finish.'],
      mistake: ['Not quite. Let’s see why.', 'A useful mistake, if we read it.', 'Hold on. Look at their reply.'],
      ok: ['Not bad, but there is better.', 'Playable. Look again.', 'Close. Search a bit more.'],
      hint: ['A little nudge.', 'No shame in asking.', 'Here is a thread to pull.'],
      answer: ['Let’s study it together.', 'Watch how it works.', 'Learn it now, find it next time.'],
      trophy: ['That belongs on your shelf.', 'Well earned.', 'A mark of real progress.'],
      unlock: ['Something new for you.', 'Your path pays off.', 'Go and try it on.'],
      goal: ['Daily goal reached.', 'That’s today done.', 'You kept your word.'],
    },
  },
  cute: {
    trait: 'Bubbly and endlessly encouraging.',
    lines: {
      home: ['Hi hi! Puzzle time?', 'I saved you a seat!', 'You showed up! Yay!'],
      homeDone: ['Goal done! Happy dance!', 'You’re a star today!', 'Look at you go!'],
      homeBack: ['Old friends came to visit!', 'Rematch time! I believe in you.', 'Let’s fix these together!'],
      start: ['Ooh, this one looks fun!', 'You’ve got this!', 'Deep breath, then go!'],
      returning: ['This one again! You can do it.', 'Round two, let’s go!', 'You’re ready for it now!'],
      good: ['Yes yes yes!', 'Ooh, nice one!', 'Keep hopping!'],
      great: ['WOW! Did you see that?!', 'That was magical!', 'My mane is standing up!'],
      win: ['You did it!', 'Perfect! I’m so proud!', 'Gold star for you!'],
      fast: ['So speedy!', 'Zoom! I blinked and missed it.', 'Fast little genius!'],
      scrappy: ['You didn’t give up! Love that.', 'Bumpy, but you made it!', 'Every try helps!'],
      mate: ['Checkmate! Confetti!', 'Bye bye, king!', 'You trapped him!'],
      mistake: ['Oopsie! It happens.', 'Uh-oh, look what they can do.', 'That’s okay, let’s peek.'],
      ok: ['Almost! So close!', 'Good try, there’s a better one!', 'Warm! Warmer!'],
      hint: ['Psst, here’s a secret!', 'I’ll help a tiny bit!', 'Follow my nose!'],
      answer: ['We’ll learn it together!', 'No worries, watch this!', 'Next time it’s yours!'],
      trophy: ['A shiny! You got a shiny!', 'Trophy hug!', 'Put it somewhere pretty!'],
      unlock: ['A present for you!', 'New stuff! New stuff!', 'Ooh, can we try it?'],
      goal: ['Goal reached! Wheee!', 'All done for today! Unless…?', 'You kept the promise!'],
    },
  },
  warlord: {
    trait: 'A battle commander. Loud, proud, respects courage.',
    lines: {
      home: ['The army waits.', 'To the field, soldier.', 'Sharpen your blade.'],
      homeDone: ['The day is won.', 'Objective taken. Stand proud.', 'A fine campaign today.'],
      homeBack: ['Old enemies have regrouped.', 'You retreated once. Not today.', 'Take back that ground.'],
      start: ['Find the weak flank.', 'Strike where it hurts.', 'Count their defenders.'],
      returning: ['This foe beat you before.', 'Revenge is on the table.', 'Same battlefield. Better soldier.'],
      good: ['Advance.', 'Good strike.', 'Press on!'],
      great: ['A general’s move!', 'They never saw the charge.', 'Glorious.'],
      win: ['Victory!', 'The field is yours.', 'Flawless campaign.'],
      fast: ['A lightning raid!', 'Swift and merciless.', 'No time to flee.'],
      scrappy: ['A hard-won fight still counts.', 'Scarred, but standing.', 'You rallied. Good.'],
      mate: ['Their king has fallen!', 'Crown seized.', 'The war is over.'],
      mistake: ['Your flank is open!', 'That was an ambush, and you walked in.', 'Regroup and read the field.'],
      ok: ['A skirmish won, not the war.', 'Too cautious. Hit harder.', 'There is a stronger blow.'],
      hint: ['Listen to your commander.', 'Scout report incoming.', 'Very well. Orders follow.'],
      answer: ['Study the tactic, soldier.', 'This is how it’s done.', 'Remember this formation.'],
      trophy: ['A medal for valour.', 'Wear it with pride.', 'The ranks will talk of this.'],
      unlock: ['Spoils of war.', 'New equipment for the campaign.', 'You’ve earned the armoury.'],
      goal: ['Daily objective secured.', 'Mission complete.', 'Hold the line tomorrow too.'],
    },
  },
  revenant: {
    trait: 'Grim and patient. Has seen a thousand games end.',
    lines: {
      home: ['You return to the dark board.', 'The pieces stir.', 'I have been waiting.'],
      homeDone: ['Enough kings for one day.', 'The candle burns a while longer.', 'You may rest. I never do.'],
      homeBack: ['Your dead mistakes have risen.', 'What you buried has come back.', 'The past knocks.'],
      start: ['Somewhere here, a king is doomed.', 'Listen. The position whispers.', 'Choose as if it were your last.'],
      returning: ['This ghost knows your name.', 'It haunted you once.', 'Lay it to rest.'],
      good: ['The noose tightens.', 'Yes. Deeper.', 'They feel it now.'],
      great: ['Even the grave is impressed.', 'A move from beyond.', 'Cold. Beautiful.'],
      win: ['It is finished.', 'Silence falls. Well done.', 'Not one wasted breath.'],
      fast: ['Swift as a reaper.', 'They did not have time to pray.', 'Quick deaths are a mercy.'],
      scrappy: ['You crawled back. I respect that.', 'What fell can rise.', 'A wound, not an end.'],
      mate: ['Another crown for the crypt.', 'Rest now, little king.', 'Death comes for every king.'],
      mistake: ['I smell your own doom.', 'You opened the door to them.', 'That path ends in a grave.'],
      ok: ['It lives. It should not.', 'You let them breathe.', 'A kinder move than required.'],
      hint: ['A whisper, then.', 'The dead share one secret.', 'Look where the shadow falls.'],
      answer: ['Watch, and remember.', 'I will show you the end.', 'Knowledge, taken from the tomb.'],
      trophy: ['A relic for your collection.', 'This will outlast you.', 'Carved in stone.'],
      unlock: ['Something stirs in the vault.', 'A gift from the depths.', 'The crypt opens.'],
      goal: ['Today’s debt is paid.', 'The toll is complete.', 'You keep your oaths. Good.'],
    },
  },
  engine: {
    trait: 'Cold analysis. Cares about accuracy and efficiency.',
    lines: {
      home: ['System ready.', 'Awaiting input.', 'Calibration recommended: one puzzle.'],
      homeDone: ['Daily quota: satisfied.', 'Output nominal.', 'Further solving is optional.'],
      homeBack: ['Unresolved errors in queue.', 'Retest scheduled positions.', 'Known weaknesses detected.'],
      start: ['Evaluate forcing moves first.', 'Position loaded.', 'Calculate before committing.'],
      returning: ['Previous attempt: failed. Retry.', 'Pattern on record.', 'Measuring improvement.'],
      good: ['Accurate.', 'Line confirmed.', 'Proceed.'],
      great: ['Exceptional. Rare choice detected.', 'Precision: maximal.', 'That exceeded projections.'],
      win: ['Solved. Zero errors.', 'Optimal sequence.', 'Efficiency: excellent.'],
      fast: ['Response time well below average.', 'Fast and accurate. Unusual.', 'Latency: minimal.'],
      scrappy: ['Solved, with corrections.', 'Result achieved. Method inefficient.', 'Error logged. Lesson stored.'],
      mate: ['Mate verified.', 'No legal replies. Terminating.', 'Target neutralised.'],
      mistake: ['Deviation detected.', 'Evaluation dropped.', 'Refutation found.'],
      ok: ['Suboptimal.', 'Playable. Not best.', 'A superior move exists.'],
      hint: ['Releasing partial data.', 'Assistance engaged.', 'Narrowing the search.'],
      answer: ['Displaying solution.', 'Full line disclosed.', 'Study and store.'],
      trophy: ['Milestone registered.', 'Performance threshold passed.', 'Record updated.'],
      unlock: ['New module available.', 'Access granted.', 'Inventory expanded.'],
      goal: ['Target reached.', 'Daily protocol complete.', 'Consistency improves results.'],
    },
  },
  onyx: {
    trait: 'Unimpressed. Dry, sure of himself, hard to please.',
    lines: {
      home: ['Oh. You again.', 'Impress me.', 'I’ve cleared my schedule. Barely.'],
      homeDone: ['You hit your goal. Shall I clap?', 'Adequate day.', 'Don’t let it go to your head.'],
      homeBack: ['Your greatest hits are back.', 'Remember these? I do.', 'Unfinished business. Awkward.'],
      start: ['This one is easy. Allegedly.', 'No pressure. Some pressure.', 'Go on, then.'],
      returning: ['This one again. Riveting.', 'Second time’s the charm, supposedly.', 'I kept the receipt.'],
      good: ['Fine.', 'Acceptable.', 'You may continue.'],
      great: ['…Huh. That was actually good.', 'Fine. I saw that too.', 'Who taught you that? Not me.'],
      win: ['Not terrible.', 'Look at that. Competence.', 'I’ll allow it.'],
      fast: ['In a hurry? It worked.', 'Quick. Suspiciously quick.', 'Show-off.'],
      scrappy: ['We’ll call that a win.', 'Graceful as a falling rook.', 'Got there eventually.'],
      mate: ['He had it coming.', 'Checkmate. Try to act surprised.', 'Well. That’s him gone.'],
      mistake: ['Bold. Wrong, but bold.', 'Did you mean to do that?', 'Your opponent says thanks.'],
      ok: ['Meh.', 'You can do better. Probably.', 'Half marks for effort.'],
      hint: ['Help? Already?', 'Fine, one clue.', 'I’ll draw you a map.'],
      answer: ['Allow me.', 'Watch the professional.', 'You’re welcome.'],
      trophy: ['A trophy. For you. Sure.', 'Shiny. Dust it often.', 'I have dozens.'],
      unlock: ['New toys. Try not to break them.', 'You unlocked something. Cute.', 'Finally.'],
      goal: ['Goal reached. Somehow.', 'Done for today. I’m relieved.', 'Consistency. Who knew.'],
    },
  },
};

// Each coach and event deals its lines like a shuffled deck, so nothing repeats back to back.
const decks = {};
export function say(coach, event, random = Math.random) {
  const lines = (COACHES[coach] || COACHES.classic).lines[event];
  if (!lines) return '';
  const id = coach + ':' + event, deck = (decks[id] ||= { left: [], last: '' });
  if (!deck.left.length) {
    deck.left = [...lines].sort(() => random() - 0.5);
    if (deck.left.at(-1) === deck.last) deck.left.unshift(deck.left.pop());
  }
  return (deck.last = deck.left.pop());
}
