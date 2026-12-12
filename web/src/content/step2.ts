import { sec, shot, box, widget, s } from './kit';

export const step2 = {
  title: 'Two colours from one number',
  html: [
    sec({ at: 'measure', label: 'A default Color Ramp: black at 0, white at 1, so nothing changes', ref: 's1_pi' }, `
      <h2>2.1 A Color Ramp</h2>
      <p>A <b>Color Ramp</b> is a lookup bar. You give it a number from 0 to 1 at its <b>Factor</b> input.
      It finds that spot on its bar and outputs the colour there.
      The small markers under the bar are <b>stops</b>. Each stop holds a position and a colour.</p>
      ${box('do', 'Do this (Skin, then Sweater)', `<ol>
        <li>Add a <b>Color Ramp</b> node.</li>
        <li>Wire Vector Math's <b>Vector</b> output → Color Ramp's <b>Factor</b> ${s('float')} input.</li>
        <li>Wire Color Ramp's <b>Color</b> output → Emission's <b>Color</b>.</li>
      </ol>`)}
      ${shot('s2_ramp', 'Vector Math → Color Ramp, Factor. Color Ramp, Color → Emission.')}
      <p><b>Result:</b> nothing changes. That is the check that the wiring is right:
      the default bar goes from black at 0 to white at 1, so each number comes out as the grey of the same value.</p>
    `),
    sec({ at: 'hard', knobs: ['stops'], label: 'Constant ramp: black below the lit stop, white from there up', ref: 's2_hard' }, `
      <h2>2.2 Decide where the shadow starts</h2>
      ${box('do', 'Do this (Skin, then Sweater)', `<ol>
        <li>On the Color Ramp, change the menu that says <b>Linear</b> to <b>Constant</b>.</li>
        <li>Click the white stop at the right end of the bar. Set <b>Pos</b> to <code>0.12</code>.</li>
      </ol>`)}
      ${shot('s2_hard', 'Color Ramp, Constant. The white stop at Pos 0.120.')}
      <p><b>Result:</b> hard black and white. White where the measurement is 0.12 or more.</p>
      <p><b>Constant</b> holds each stop's colour until the next stop. So every point below 0.12 gets the black stop,
      and every point from 0.12 up gets the white stop. <b>The stop's position is the shadow edge.</b></p>
      ${box('num', 'Your number: the shadow edge', `
        <p>On a surface with a clear view of the sun, 0.12 puts the edge about 83° from the Key.
        That leaves a narrow strip in shadow before the surface turns away at 90°.
        Drag <i>Lit stop</i> to 0.50. Only points within 60° of the Key stay white. Raise the stop to grow the shadow, or lower it to shrink the shadow.
        Turn <i>Compare</i> on and off to restore the starting values.</p>`)}
      <p>Black and white are temporary. They show the shape alone. Next you pick the colours.</p>
    `),
    sec({ at: 'two', knobs: ['stops', 'colors'], label: 'Constant ramp: two colours with a hard edge', ref: 's2_colors' }, `
      <h2>2.3 Pick the two colours</h2>
      ${box('do', 'Do this', `<ol>
        <li>Click the black stop. Click the colour field under <b>Pos</b> and type Hex <code>A9577A</code> (plum).</li>
        <li>Click the white stop and type <code>FAC4A6</code> (peach).</li>
        <li>In the Sweater material: <code>5D5279</code> and <code>C9C9D2</code>.</li>
      </ol>`)}
      ${shot('s2_colors', 'The two stops: A9577A at Pos 0, FAC4A6 at Pos 0.12.')}
      <p><b>Result:</b> peach in the light, plum in the shadow, with a hard edge.</p>
      <p>This is the heart of a toon shader. <b>The light picks between colours you chose.</b>
      The stop position decides where. The stop colours decide what. You can change one and keep the other.
      Drag the slider here to follow one point's measurement into a colour:</p>
      ${widget('ramp2')}
      ${box('why', 'Why not multiply the lit colour by a tint?', `
        <p>A common shortcut makes the shadow = lit colour × a tint. If the tint's red, green and blue values are between 0 and 1,
        each channel can only stay the same or get darker. A channel at 0 stays 0.
        So some pairs are impossible. A yellow lit colour (<code>FFFF00</code>) can never get a purple shadow (<code>800080</code>):
        yellow has no blue to multiply. With a ramp you type both colours, so every pair works.</p>`)}
    `),
    sec({ at: 'soft', knobs: ['stops'], label: 'Ease ramp: the colours blend between the stops', ref: 's2_soft' }, `
      <h2>2.4 Soften the edge</h2>
      ${box('do', 'Do this (Skin, then Sweater)', `<ol>
        <li>Change <b>Constant</b> to <b>Ease</b>.</li>
        <li>Set the shadow stop's Pos to <code>0.04</code> and the lit stop's Pos to <code>0.30</code>.</li>
      </ol>`)}
      ${shot('s2_soft', 'Ease. Shadow stop at 0.04, lit stop at 0.30.')}
      <p><b>Result:</b> the hard edge becomes a short blend.</p>
      <p><b>Ease</b> blends from one stop's colour to the next along an S-curve.
      It leaves the first colour slowly and arrives at the second slowly, so the blend has no visible corner at either end.</p>
      ${box('num', 'Your numbers: where the blend starts and ends', `
        <p>0.04 is a point turned 88° from the sun, 0.30 one turned 73°. Between them the colour blends.
        Stops close together give a crisp edge. Stops far apart give a soft one.</p>`)}
    `),
    sec({ at: 'band', knobs: ['stops', 'colors'], label: 'Three stops: shadow, a red band, lit', ref: 's2_band' }, `
      <h2>2.5 A glow on the edge</h2>
      <p>ToonRain's skin glows red where light turns into shadow, like light that scatters under the skin.
      A third stop between the other two gives that.</p>
      ${box('do', 'Do this', `<ol>
        <li>Click the <b>+</b> button on the Color Ramp. A new stop appears.</li>
        <li>With the new stop selected, set Pos to <code>0.12</code> and its colour to <code>E2475C</code>.</li>
        <li>In the Sweater material, use <code>7E6C9A</code>.</li>
      </ol>`)}
      ${shot('s2_band', 'Three stops: A9577A at 0.04, E2475C at 0.12, FAC4A6 at 0.30.')}
      <p><b>Result:</b> a thin red line where light meets shadow.
      On its way from plum to peach, the colour now passes through red.</p>
      ${widget('ramp3')}
      ${box('num', 'Your numbers', `
        <p>The band's position (0.12) sets where the red is strongest. The outer two stops set how far it spreads.
        Its colour is a separate choice. A pale band reads as a soft glow. A saturated one reads as an ink line.</p>`)}
    `),
    sec({ at: 'band', knobs: ['key', 'stops', 'colors'], label: 'The end of step 2: try your own decisions', ref: 's2_band' }, `
      <h2>2.6 Check yourself</h2>
      <p>Use the sliders and colour fields under the 3D view. Predict the result first, then try it.</p>
      <ul>
        <li><b>Make the skin lighter without changing the sweater.</b> Change the Skin's lit colour. The Sweater has its own ramp, so it stays.</li>
        <li><b>Move the shadow edge without changing a colour.</b> Drag a stop. Only the shapes move.</li>
        <li><b>Move the light.</b> Turn the Key. Every shadow moves. Every colour stays.</li>
      </ul>
      <p>If each prediction held, you control the two halves of the look separately:
      <b>positions decide shapes, colours decide colours</b>.</p>
    `),
  ].join(''),
};
