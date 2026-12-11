import { sec, shot, box, widget, s } from './kit';

const REF = { ref: 's4_toon', refPink: 's4_two' };

export const step4 = {
  title: 'A soft edge, and shadow as a dial',
  html: [
    sec({ mode: 'toon3', stage: 'final', pink: false, label: 'Where step 3 ended: a Constant ramp, a hard edge', ref: 's3_toon', refPink: 's3_two' }, `
      <h2>4.1 What's wrong with a perfectly hard edge</h2>
      <p>Zoom the 3D view in on the shadow line on the arm or the thigh. Two things are wrong with it:</p>
      <ul>
        <li><b>It's brittle.</b> A Constant ramp is a step function: it jumps from 0 to 1 at one exact input value.
          So the edge sits exactly where N·L (the facing value from step 3) crosses that one number.
          Blender interpolates the normal across each triangle, which means it blends it smoothly from corner to corner.
          Any small wobble in that normal moves the crossing point. On a hard edge, every wobble shows as a wiggle in the line.
          When the light or the model moves, the line jumps from one triangle to the next.</li>
        <li><b>It looks like a cut-out, not like paint.</b> A painter's shadow edge has a <i>width</i>.
          It is a narrow band where one tone turns into the other. Unity's shader has exactly that band.
          One number controls its width: <b>hardness</b>.</li>
      </ul>
      <p>So we replace the step with a function that rises from 0 to 1 over a short range, not all at once.
      The question is <i>which</i> function.</p>
    `),
    sec({ mode: 'toon', lv: 42, show: 'cel', knob: 'hard', pink: false, label: 'The edge on its own: Map Range (Smooth Step) of the remapped dot product, white sun' }, `
      <h2>4.2 The shape of the edge: smoothstep</h2>
      <p>Call the input <i>x</i>. It is our remapped N·L from step 3, so it runs from 0 to 1.
      Say the change from shadow to light should happen between two values, <i>a</i> and <i>b</i>.
      First, rescale so that this range becomes 0 … 1: <i>t</i> = clamp((<i>x</i> − <i>a</i>) / (<i>b</i> − <i>a</i>), 0, 1).
      (Clamp cuts off anything below 0 or above 1.)
      Now we need a curve <i>f</i>(<i>t</i>) that passes two tests:</p>
      <ul>
        <li>It starts at 0 and ends at 1: <i>f</i>(0) = 0 and <i>f</i>(1) = 1. So it meets the flat shadow and the flat lit tone.</li>
        <li>It is flat at both ends: <i>f</i>′(0) = 0 and <i>f</i>′(1) = 0, where <i>f</i>′ is the slope. So it meets them <b>without a corner</b>.</li>
      </ul>
      <p>The straight line <i>f</i>(<i>t</i>) = <i>t</i> passes the first test but fails the second. It has a kink at both ends.
      Your eyes are very good at finding edges. They see a kink in brightness as an extra faint line, called a Mach band.
      A cubic curve has four coefficients, so these four conditions fix it exactly. Solving them gives</p>
      <p style="text-align:center;font-size:18px"><b><i>f</i>(<i>t</i>) = 3<i>t</i>² − 2<i>t</i>³</b></p>
      <p>That curve is called <b>smoothstep</b>. It starts flat, rises in an S shape, and ends flat.
      It's the cheapest curve that joins two flat regions with no visible seam. That's why every shader language has it built in.
      Unity's toon shader uses it for the shadow edge. In Blender, the <b>Map Range</b> node can do it.</p>
      ${widget('smooth')}
      ${box('do', 'Do this (Skin, then the same in Sweater)', `<ol>
        <li>Click the <b>Color Ramp</b> node and press <kbd>X</kbd> to delete it.</li>
        <li>Press <kbd>Shift A</kbd>, type <i>Map Range</i>, and press <kbd>Enter</kbd> to add a <b>Map Range</b> node.</li>
        <li>Set its interpolation dropdown to <b>Smooth Step</b>. Leave <b>Clamp</b> on.</li>
        <li>Set <b>From Min</b> to <code>0.518</code> and <b>From Max</b> to <code>0.662</code>.</li>
        <li>Leave <b>To Min</b> at 0 and <b>To Max</b> at 1.</li>
        <li>Wire the <b>Value</b> output of the Math node set to Multiply Add (0.5, 0.5) into the Map Range <b>Value</b> input.</li>
      </ol>`)}
      ${shot('s4_edge', 'Math (Multiply Add, 0.5, 0.5) · Value → Map Range · Value (Smooth Step, 0.518 … 0.662).')}
      ${box('num', 'Where 0.518 and 0.662 come from', `
        <p>Unity's material stores two settings an artist can tweak: <b>threshold 0.95</b> and <b>hardness 0.688</b>.
        Its code (<code>ToonCelShade</code>) turns them into an edge in three lines.
        Here lerp(<i>A</i>, <i>B</i>, <i>t</i>) is a linear blend from <i>A</i> to <i>B</i>: <i>A</i> + (<i>B</i> − <i>A</i>)·<i>t</i>.</p>
        <p style="text-align:center">scale = lerp(7, <i>m</i>, <i>m</i>) with <i>m</i> = 2·0.95 − 1 = 0.9 → scale = 1.51<br>
        edge = lerp(0.3, 1, 0.688) = 0.7816<br>
        cel = smoothstep(0.7816, 1, <i>x</i> × 1.51)</p>
        <p>Multiplying <i>x</i> by 1.51 and then asking for the range 0.7816 … 1 gives the same result as asking <i>x</i> for 0.7816/1.51 … 1/1.51.
        That is <b>0.518 … 0.662</b>. We do this division once, by hand, so the shader doesn't have to multiply in every pixel.</p>
        <p>The same numbers as angles: <i>x</i> = 0.518 means N·L = 0.035, which is 88° away from the light.
        <i>x</i> = 0.662 means N·L = 0.32, which is 71°.
        So the edge sits <b>slightly before the true terminator</b>, the 90° line where the surface turns away from the light.
        The soft change happens over about 17° of surface turn.
        Hardness only moves the 88° end. At hardness 1 both ends meet, and you get a hard step again.</p>`)}
      <p>The 3D view shows the Map Range output for the white sun. Drag the <b>Hardness</b> slider under it. Watch the band get wider or collapse.</p>
    `),
    sec({ mode: 'toon', lv: 42, show: 'shade', knob: 'hard', pink: false, label: 'shade = edge × 0.942 + 0.058: the dark side never reaches 0' }, `
      <h2>4.3 How dark is dark? Shadow strength</h2>
      <p>The Map Range output (call it edge) is 0 in shadow and 1 in light. Unity doesn't use it directly.
      First it applies a setting called <b>self-shadow intensity</b>, which is 0.942:</p>
      <p style="text-align:center"><b>shade = lerp(1, edge, 0.942) = edge × 0.942 + 0.058</b></p>
      <p>Read lerp(1, edge, <i>k</i>) as \"how much of the shadow to believe\". At <i>k</i> = 1, the shadow is full shadow.
      At <i>k</i> = 0, the shadow is switched off. 0.942 means \"believe it 94.2%\".
      So even the deepest shadow keeps 5.8% of the lit look.</p>
      ${box('do', 'Do this', `<ol>
        <li>Press <kbd>Shift A</kbd>, type <i>Math</i>, and press <kbd>Enter</kbd> to add a <b>Math</b> node.</li>
        <li>Set its operation dropdown to <b>Multiply Add</b>.</li>
        <li>Set <b>Multiplier</b> to <code>0.942</code> and <b>Addend</b> to <code>0.058</code>.</li>
        <li>Wire the Map Range <b>Result</b> output into the Math node's first <b>Value</b> input.</li>
      </ol>`)}
      ${shot('s4_strength', 'Map Range → Math (Multiply Add, 0.942, 0.058).')}
      <p>Why add a separate setting, when you could lighten the shadow colour instead? Because this one acts <i>before</i> the colour step.
      So it also weakens <b>cast shadows</b> (step 5) and the <b>rim light</b> mask (step 10) by the same amount.
      One dial changes every place that uses shade.</p>
    `),
    sec({ mode: 'toon', lv: 42, knob: 'hard', pink: false, label: 'Step 4 result: smooth edge, shade blended from 0.363 to white', ...REF }, `
      <h2>4.4 From a 0…1 dial to a colour: Mix</h2>
      <p>The Color Ramp used to do two jobs at once. It decided lit or shadow, <i>and</i> it picked the two tones.
      Now the decision is a smooth number, shade, which runs from 0.058 to 1.
      We need a straight-line map from it to a brightness: 0 gives the shadow grey, and 1 gives full light.
      That map is a <b>linear interpolation</b> (lerp): lerp(<i>A</i>, <i>B</i>, <i>f</i>) = <i>A</i> + (<i>B</i> − <i>A</i>)·<i>f</i>.
      In Blender, the <b>Mix</b> node does it.</p>
      ${box('do', 'Do this', `<ol>
        <li>Press <kbd>Shift A</kbd>, type <i>Mix</i>, and press <kbd>Enter</kbd> to add a <b>Mix</b> node.</li>
        <li>Set its data type dropdown to <b>Float</b>.</li>
        <li>Set <b>A</b> to <code>0.363</code> and <b>B</b> to <code>1</code>.</li>
        <li>Wire the <b>Value</b> output of the Math node set to Multiply Add (0.942, 0.058) into the Mix <b>Factor</b> input.</li>
        <li>Wire the Mix <b>Result</b> ${s('float')} output into the <b>A</b> input of the Mix Color node set to Multiply.
          That is the node whose <b>B</b> input comes from Light Info <b>Color</b>.
          A grey number fed into a colour socket becomes that shade of grey.</li>
      </ol>`)}
      ${shot('s4_tone', 'Math (Multiply Add, 0.942, 0.058) → Mix (Float, A 0.363, B 1) → Mix Color (Multiply) with the light colour. The rest of the step-3 tree is unchanged.')}
      ${box('num', 'The actual darkest value', `
        <p>The deepest shadow has shade = 0.058. So the darkest tone is 0.363 + (1 − 0.363) × 0.058 = <b>0.400</b>, not 0.363.
        That's the 5.8% leak from 4.3, as a number.</p>`)}
      ${box('why', 'Why some creases look shaded even in full light', `
        <p>Look at the armpits, the inner elbows and under the chest. They are a little darker and pinker, even where the sun hits them.
        Our shader doesn't do that. It's painted into <code>body_Color.png</code>. The artist painted soft crease shading straight into the skin colour.</p>
        <p>Remember: pixel = light × surface. The texture is the surface part, so the painted shading is multiplied into every lighting condition.
        It's shading that <b>doesn't move with the light</b>. That's a deliberate toon trick.
        The moving lights draw the big shapes, and the painted detail stays as the artist drew it.</p>`)}
      <p>Turn on <b>Compare with Blender render</b>. The edge in the 3D view now matches the EEVEE render, including its softness.
      Try the pink sun too. Each sun still gets its own soft-edged band.</p>
      ${shot('s4_viewport', 'Blender\'s viewport at the end of step 4.')}
    `),
  ].join(''),
};
