import { sec, shot, box } from './kit';

const REF = { ref: 's5_toon', refPink: 's5_two' };

export const step5 = {
  title: 'Cast shadows: facing × seeing',
  html: [
    sec({ mode: 'toon', lv: 42, pink: false, label: 'Step 4: the arm faces the sun, so it is lit, even where the body blocks it', ...REF, ref: 's4_toon', refPink: 's4_two' }, `
      <h2>5.1 Two different questions</h2>
      <p>Whether a point is lit depends on two separate facts:</p>
      <ol>
        <li><b>Facing:</b> does the surface turn toward the light? That's N·L, the dot product from step 3. It depends only on the point itself.</li>
        <li><b>Seeing:</b> is there a clear straight line from the point to the light? That depends on <i>everything else in the scene</i>.</li>
      </ol>
      <p>Our tree only asks question 1. In real life, light arrives only if both answers are yes.
      So the honest way to combine them is a logical AND.
      For values between 0 and 1, AND is <b>multiplication</b>: 1 × 1 = 1, anything × 0 = 0, and in-between values combine sensibly.</p>
      <p>In the 3D view, look at the inside of the arm and the side of the body under it. They face the sun, so they're lit.
      But the arm is in the way. That's what we fix in this step.</p>
    `),
    sec({ mode: 'toon', lv: 51, show: 'vis', pink: false, label: 'Seeing: Shadow Raycast through Map Range (Smooth Step, 0 … 1), white sun. Black = something blocks the light' }, `
      <h2>5.2 Asking \"can I see the light?\": Shadow Raycast</h2>
      <p>The only way to answer question 2 is to look. Shoot a ray from the point toward the light, and check whether it hits anything first.
      EEVEE already does that for every lamp, to draw ordinary shadows.
      Blender 5 gives the answer to node trees through the <b>Shadow Raycast</b> node.
      Like Light Evaluation, it only means something inside Light Accumulation, because \"the light\" is the lamp currently being processed.
      Its <b>Color</b> output is 1 where the light is visible and 0 where it's blocked.
      At the soft edges of a shadow (the penumbra) it gives values in between.</p>
      ${box('do', 'Do this', `<ol>
        <li>Press <kbd>Shift A</kbd>, type <i>Shadow Raycast</i>, and press <kbd>Enter</kbd> to add a <b>Shadow Raycast</b> node.</li>
        <li>Set its <b>Softness</b> to <code>0</code>.</li>
        <li>Press <kbd>Shift A</kbd>, type <i>Map Range</i>, and press <kbd>Enter</kbd> to add a second <b>Map Range</b> node.</li>
        <li>Set its interpolation dropdown to <b>Smooth Step</b>.</li>
        <li>Set <b>From Min</b> to <code>0</code> and <b>From Max</b> to <code>1</code>.</li>
        <li>Wire the Shadow Raycast <b>Color</b> output into this Map Range's <b>Value</b> input.</li>
      </ol>`)}
      ${shot('s5_raycast', 'Shadow Raycast · Color → Map Range (Smooth Step, 0 … 1).')}
      ${box('why', 'Why a smoothstep from 0 to 1? It doesn\'t change the end points', `
        <p>Right: at 0 and at 1 it changes nothing. It only reshapes the penumbra.
        A shadow edge that fades in a straight line gets the same S-curve we gave the shading edge in step 4. So both kinds of edge look alike.
        Unity's code is <code>smoothstep(lerp(0, 0.6, h), lerp(1, 0.6, h), shadow)</code>, with shadow hardness <i>h</i> = 0.
        With <i>h</i> = 0 that is exactly smoothstep(0, 1, ·).
        Raising <i>h</i> would squeeze the range toward 0.6 and make the edge sharper.</p>`)}
      ${box('num', 'Why Softness 0?', `
        <p>Softness adds extra blur on top of the blur that the lamp's own size makes. Unity's shader has no such setting.
        The lamps already have a small radius (step 8), so we let the lamp's own size decide.</p>`)}
    `),
    sec({ mode: 'toon', lv: 51, pink: false, label: 'Step 5 result: cast shadows are back, with the same shadow grey', ...REF }, `
      <h2>5.3 AND them together, before the strength dial</h2>
      ${box('do', 'Do this', `<ol>
        <li>Press <kbd>Shift A</kbd>, type <i>Math</i>, and press <kbd>Enter</kbd> to add a <b>Math</b> node.</li>
        <li>Set its operation dropdown to <b>Multiply</b>.</li>
        <li>Wire the <b>Result</b> output of the Map Range set to 0.518 … 0.662 (from step 4) into the Multiply node's first <b>Value</b> input.</li>
        <li>Wire the <b>Result</b> output of the Map Range set to 0 … 1 (after Shadow Raycast) into its second <b>Value</b> input.</li>
        <li>Wire the Multiply node's <b>Value</b> output into the first <b>Value</b> input of the Math node set to Multiply Add (0.942, 0.058).
          This replaces the wire that came from the 0.518 … 0.662 Map Range.</li>
      </ol>`)}
      ${shot('s5_combine', 'Map Range (0.518 … 0.662) × Map Range (0 … 1) → Math (Multiply Add, 0.942, 0.058). Everything after it is unchanged.')}
      ${box('why', 'Why multiply here, and not at the end?', `
        <p>Same lesson as step 3: <b>where</b> you put the decision is the design.
        We multiply before the Math node set to Multiply Add (0.942, 0.058). So a cast shadow becomes more of the same shadow.
        It goes through the same 0.942 dial and lands on the same 0.363 grey.
        A self-shadow and a cast shadow look identical, which is what a painter would do.
        If you multiplied the final colour instead, cast shadows would go to black.</p>
        <p>This matches <code>shade = lerp(1, cel × shadowTerm, 0.942)</code> in Unity's <code>ToonShadeOneLight</code>, term by term.</p>`)}
      <p>Turn on Compare. The shadow under the arm and on the inner thighs now matches EEVEE.
      The edges differ a little, because the browser computes shadows with a cheaper shadow map than EEVEE's.</p>
      ${shot('s5_viewport', 'Blender\'s viewport at the end of step 5.')}
    `),
  ].join(''),
};
