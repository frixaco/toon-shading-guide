import { sec, shot, box, s } from './kit';

export const step3 = {
  title: 'One lamp, one job',
  html: [
    sec({ at: 'merged', knobs: ['edgeSun'], label: 'A second white sun: its light lands in the Key\'s ramp', ref: 's3_merged' }, `
      <h2>3.1 A second sun gets mixed in</h2>
      <p>ToonRain has a cool light from behind that draws a bright edge on the arm. Add a sun for it.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add a sun (<kbd>Shift A</kbd> → <b>Light</b> → <b>Sun</b>) and name it <code>Edge</code>.</li>
        <li>Set its Rotation to X <code>87</code>, Y <code>0</code>, Z <code>138</code>: from behind, on the right of the picture, almost level.</li>
      </ol>`)}
      ${shot('s3_second', 'Object tab of the Edge sun: Rotation 87°, 0°, 138°.', 'narrow')}
      <p><b>Result:</b> the back of the arm turns peach, the colour for "lit by the Key". But the Key does not reach it.</p>
      <p>Shader to RGB adds up all the light at a point. The Key's ramp gets that sum, so it cannot tell which sun lit the point.
      We need one measurement per sun.</p>
    `),
    sec({ at: 'key', label: 'Key red, Edge green: the ramp reads the Key alone again', ref: 's3_key' }, `
      <h2>3.2 Give each sun its own channel</h2>
      <p>Every colour is three numbers: red, green and blue. A white sun adds the same amount to all three.
      A pure red sun adds light to the red channel only. Shader to RGB measures the three channels separately.
      So if the Key is red and the Edge is green, the red number says "how much Key light" and the green number says "how much Edge light".</p>
      ${box('do', 'Do this', `<ol>
        <li>In both materials, add a <b>Separate Color</b> node. It splits a colour into its three numbers.</li>
        <li>Wire Vector Math's <b>Vector</b> → Separate Color's <b>Color</b> input.</li>
        <li>Wire Separate Color's <b>Red</b> ${s('float')} output → the Color Ramp's <b>Factor</b>.</li>
      </ol>`)}
      ${shot('s3_separate', 'Vector Math → Separate Color. Red → Color Ramp, Factor.')}
      ${box('do', 'Then', `<ol>
        <li>Select the Key sun. In the <b>Light</b> tab (green bulb), set <b>Color</b> to <code>FF0000</code>.</li>
        <li>Select the Edge sun and set its Color to <code>00FF00</code>.</li>
      </ol>`)}
      ${shot('s3_channels', 'Light tab of the Key sun: Color FF0000.', 'narrow')}
      <p><b>Result:</b> the back of the arm is plum again. The ramp reads the Key alone.</p>
      ${box('why', 'You never see the lamp colours', `
        <p>Every pixel is paint from your ramps, and the lamps only feed the measurement.
        A lamp's colour is just an address: it says which number the lamp writes to.
        Each channel still measures 1 where the surface faces its own sun, because each sun gives 1 in its own channel.</p>
        <p>Three channels means one material can tell three suns apart. That is enough for this look.</p>`)}
    `),
    sec({ at: 'key', rgb: true, label: 'The measurement itself: red = Key, green = Edge, yellow = both' }, `
      <h2>3.3 See the two measurements</h2>
      <p>The 3D view now shows the measurement as a colour, before the ramp: red where the Key reaches, green where the Edge reaches,
      yellow where both do, black where neither does. The Separate Color node hands each of these on as its own number.
      Orbit the view to see where the Edge sun reaches.</p>
    `),
    sec({ at: 'edge', knobs: ['edgeSun', 'edge'], label: 'The Edge layer: pale blue where the Edge sun reaches', ref: 's3_edge' }, `
      <h2>3.4 Paint the Edge as a layer</h2>
      <p>A <b>layer</b> is a colour, plus how much it covers the colours below it.
      A Color Ramp stop holds both: a colour and an <b>Alpha</b>. Alpha 0 covers nothing, 1 covers fully.
      So a second ramp turns "how much Edge light" into "how much blue".</p>
      ${box('do', 'Do this (Skin, then Sweater)', `<ol>
        <li>Add a second <b>Color Ramp</b> and set it to <b>Ease</b>.</li>
        <li>Wire Separate Color's <b>Green</b> → its <b>Factor</b>.</li>
        <li>Click the left stop. Set Pos <code>0.25</code>. Open its colour, type Hex <code>A6E1FF</code>, and set <b>A</b> (Alpha) to <code>0</code>.</li>
        <li>Click the right stop. Set Pos <code>0.45</code>, colour <code>A6E1FF</code>, A <code>0.9</code>.
          (Sweater: <code>B8E6FF</code> for both stops.)</li>
        <li>Add a <b>Mix Color</b> node. Wire the Key's Color Ramp <b>Color</b> → Mix's <b>A</b>.</li>
        <li>Wire the new ramp's <b>Color</b> → Mix's <b>B</b>, and its <b>Alpha</b> → Mix's <b>Factor</b>.</li>
        <li>Wire Mix's <b>Result</b> → Emission's <b>Color</b>.</li>
      </ol>`)}
      ${shot('s3_edge', 'The Edge ramp (Green → Factor; Alpha → Mix, Factor; Color → Mix, B). The Key ramp → Mix, A. Mix → Emission.')}
      <p><b>Result:</b> a pale blue edge on the back of the arm, where the Edge sun reaches.</p>
      <p><b>Mix Color</b> lays B over A: Factor 0 shows A, 1 shows B, 0.5 half of each.
      Its Factor here is the ramp's Alpha, so the blue covers exactly as much as the ramp says.</p>
      ${box('num', 'Your numbers', `
        <ul>
          <li><b>0.25</b>: the blue starts where a point is turned 75° from the Edge sun.</li>
          <li><b>0.45</b>: from 63° and closer it is at full cover.</li>
          <li><b>Alpha 0.9</b>: full cover is 90% blue, so 10% of the colour below still shows.</li>
        </ul>
        <p>Drag <i>Edge starts</i> and <i>Edge full</i> under the 3D view. The edge grows and shrinks. The Key's colours do not change.</p>`)}
    `),
    sec({ at: 'layers', label: 'The Side layer: a magenta tint from the left', ref: 's3_layers' }, `
      <h2>3.5 A third sun for the side</h2>
      ${box('do', 'Do this', `<ol>
        <li>Add a sun named <code>Side</code>: Rotation X <code>70</code>, Y <code>0</code>, Z <code>-98</code>, Color <code>0000FF</code>.</li>
      </ol>`)}
      ${shot('s3_third', 'Object tab of the Side sun: Rotation 70°, 0°, -98°.', 'narrow')}
      ${box('do', 'Then (Skin, then Sweater)', `<ol>
        <li>Add a third Color Ramp (Ease). Wire Separate Color's <b>Blue</b> → its Factor.</li>
        <li>Left stop: Pos <code>0</code>, colour <code>D63BB8</code>, A <code>0</code>.
          Right stop: Pos <code>0.5</code>, colour <code>D63BB8</code>, A <code>0.45</code>. (Sweater: <code>9A4CC0</code>.)</li>
        <li>Add a second Mix Color. Wire the first Mix's <b>Result</b> → its <b>A</b>, the new ramp's Color → its <b>B</b>,
          and the new ramp's Alpha → its <b>Factor</b>.</li>
        <li>Wire the second Mix's Result → Emission's Color.</li>
      </ol>`)}
      ${shot('s3_side', 'All three ramps. Each Mix lays one more layer on top of the one before.')}
      <p><b>Result:</b> a magenta tint on the left side of the body.</p>
      ${box('num', 'Your numbers', `
        <p>The Side sun comes from the left of the picture, slightly behind, 20° above level. That is where ToonRain's magenta lamp stands.</p>
        <p>The layer starts at 0, so wherever the Side sun reaches at all, the tint begins. At 0.5 (60°) it is at full cover.
        <b>Alpha 0.45</b> makes it a tint, not a coat: under half magenta.</p>`)}
      <p>The chain of Mix nodes is the paint order: each one lays its colour on top of everything to its left.</p>
    `),
    sec({ at: 'layers', knobs: ['key', 'edgeSun', 'edge', 'colors'], label: 'The end of step 3: try your own decisions', ref: 's3_layers' }, `
      <h2>3.6 Check yourself</h2>
      <ul>
        <li><b>Turn the Edge sun.</b> Only the blue moves. The plum and peach stay where they were.</li>
        <li><b>Change the Skin's shadow colour.</b> The blue edge stays as it is.</li>
        <li><b>Turn the Key.</b> The shadow shapes move. The blue edge does not.</li>
      </ul>
      <p>Each sun owns one job, and each job has its own controls.</p>
    `),
  ].join(''),
};
