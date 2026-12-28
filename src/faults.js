// When something goes wrong you hear and see a symptom, and have to work out what it is before you can fix it.
const $ = i => document.getElementById(i), pick = a => a[Math.random() * a.length | 0];
const CLUE = {
  tangle: ['Click, click, click from the extruder, about twice a second.', 'The walls are going thin, and the filament is pulled tight as a guitar string.', 'The feeder is pulling hard and very little plastic is coming out.', 'The last two layers look like lace.'],
  blob: ['Something dark is riding along on the nozzle and smearing the top layer.', 'It smells burnt, and there are brown flecks in the last few layers.', 'The nozzle leaves a dark, shiny groove every time it crosses the part.', 'Little brown crumbs are baked into the top surface.'],
  belt: ['A low flapping sound every time the head changes direction.', 'The last few layers have crept a hair to the right.', 'Corners that were sharp ten layers ago are going soft on one side only.', 'Up and down the walls are clean. Left to right they have a step.'],
  lift: ['Tick. The nozzle catches the same corner on every pass.', 'You could slide a sheet of paper under one corner of the part.', 'The base has a shadow under it that was not there before.', 'The part rocks very slightly when the nozzle passes over one end.'],
  ridge: ['Tick, tick, tick, but only while it fills the middle. The walls are silent.', 'The head shudders every time it crosses its own infill lines.', 'There is a small bump wherever two infill lines meet, and the nozzle is clipping them.', 'The walls are perfect. The infill looks rough and torn.'],
};
// for the very first one, said plainly
const SAY1 = { tangle: 'the filament is stuck.', blob: 'the nozzle is dirty.', belt: 'a belt is loose.', lift: 'a corner is coming off the plate.', ridge: 'the infill is going too fast.' };
const DO = { tangle: 'Free the spool', blob: 'Clean the nozzle', belt: 'Tension the belt', lift: 'Glue the corner down', ridge: 'Slow the infill down', fan: 'Turn the fan down', temp: 'Raise the nozzle 10 °C' };
const NO = { tangle: 'The spool spins freely. Not that.', blob: 'The nozzle is shiny. Not that.', belt: 'The belt is tight as a drum. Not that.', lift: 'Every corner is flat on the plate. Not that.', ridge: 'The infill is lying flat. Not that.', fan: 'Nothing changes. Not that.', temp: 'Hotter, and no better. Not that.' };
export const Faults = {
  FIX: { tangle: 'Free the tangle', blob: 'Clean the nozzle', belt: 'Turn the tensioner', lift: 'Glue it down', ridge: 'Slow the infill' },
  diagnose(f) {
    f.limit += this.save.saved ? 7 : 20; this.follow = true; this.rig.min = 36; this.rig.go({ d: this.pr.o ? 210 : 190, a: f.t === 'lift' ? -.75 : -.45, p: .2, f: 30 }); const o = [f.t, ...Object.keys(DO).filter(k => k !== f.t).sort(() => Math.random() - .5).slice(0, 2)].sort(() => Math.random() - .5);
    $('marks').innerHTML = `<div class="diag" role="alertdialog" aria-label="Something is wrong"><p id="dgT"><b>${pick(CLUE[f.t])}</b></p>${this.save.saved ? '' : `<p class="dgh">Something is going wrong. That is normal. Tap what you think will fix it. A wrong guess only costs a little time. <b>Hint: ${SAY1[f.t]}</b></p>`}<div class="bar"><i id="dgB" style="width:100%"></i></div><div class="dgo">${o.map(k => `<button data-a="diag" data-v="${k}">${DO[k]}</button>`).join('')}</div></div>`;
  },
  diagPick(k) {
    const f = this.fault; if (!f || this.mark) return; if (k === f.t) { this.snd.play('set'); $('marks').innerHTML = ''; f.age = Math.min(f.age, f.limit - 5); return this.grip(f); }
    f.age += 4; this.snd.play('bad'); const t = $('dgT'), b = document.querySelector(`.diag [data-v="${k}"]`); if (b) b.disabled = true; if (t && !t.querySelector('span')) t.insertAdjacentHTML('beforeend', '<br><span></span>'); if (t) t.querySelector('span').textContent = NO[k];
  },
};
