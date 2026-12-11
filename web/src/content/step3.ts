import { sec, shot, box, widget, s } from './kit';

const REF = { ref: 's3_toon', refPink: 's3_two' };

export const step3 = {
  title: 'Do the light math yourself, per light',
  html: [
    sec({ mode: 'toon2', stage: 'final', pink: true, label: 'The problem from step 2: two suns merge into one measurement', ref: 's2_toon', refPink: 's2_two' }, `
      <h2>3.1 The plan</h2>
      <p>In step 2, Blender did the light math and gave us one total.
      Now we do the math ourselves, and we do it <b>once for every light</b>:</p>
      <ol>
        <li>For one light, find how directly this point faces it. That's the same cos(angle) that Lambert's law used.</li>
        <li>Snap that number to lit or shadow with a Color Ramp.</li>
        <li>Tint the result with <b>that light's</b> colour.</li>
        <li>Repeat for every light, and <b>add</b> the results.</li>
      </ol>
      <p>Blender 5 has a node made for exactly this: <b>Light Accumulation</b>.
      You wire something into its <b>Diffuse Light</b> input.
      Blender computes that wiring <b>separately for each lamp</b> and adds up the results.
      Inside that wiring, two more nodes tell you about <i>the lamp that is currently being processed</i>.
      <b>Light Evaluation</b> tells you where the lamp is relative to this point.
      <b>Light Info</b> tells you the lamp's colour.</p>
      ${box('why', 'Why can\'t I copy the tree three times, one per light?', `
        <p>You could, with a separate Shader to RGB for each light.
        But a material can't see one lamp alone. Shader to RGB always sees <i>all</i> of them.
        You'd need tricks like separate render layers.
        Light Accumulation runs your per-light wiring once for each lamp. So if you add a fourth lamp, it works with no extra wiring.</p>`)}
      <p>First we need a way to compute \"how directly does it face the light\" without a BSDF. For that we use a <b>dot product</b>.</p>
    `),
    sec({ mode: 'dot', label: 'Dot Product of Normal and light Direction (white sun). Blue = negative' }, `
      <h2>3.2 \"How much does it face the light?\" as math: the dot product</h2>
      <p>Two arrows describe the situation at every point:</p>
      <ul>
        <li>The <b>normal</b>, called N: an arrow of length 1 that sticks straight out of the surface. It shows which way the surface faces.</li>
        <li>The <b>light direction</b>, called L: an arrow of length 1 that points from the surface toward the light.</li>
      </ul>
      <p>We want one number that says how closely these two arrows point the same way.
      The <b>dot product</b> gives that number. We write it N·L.
      To compute it, multiply the matching parts of the two arrows and add them up: N<sub>x</sub>L<sub>x</sub> + N<sub>y</sub>L<sub>y</sub> + N<sub>z</sub>L<sub>z</sub>.
      For two arrows of length 1, that sum equals the <b>cosine of the angle between them</b>.
      That's the same number Lambert's law gave us in step 1.</p>
      <p>You can picture it as the shadow that L casts onto N.
      When L points along N, that shadow has its full length, 1.
      When L points sideways, the shadow is 0.
      When L points behind the surface, the shadow is negative.</p>
      ${widget('dot')}
      ${box('do', 'Do this (Skin tree fresh again)', `<ol>
        <li>In the Skin material, delete every node except Material Output.</li>
        <li>Add a <b>Geometry</b> node (<kbd>Shift A</kbd>, type <code>Geometry</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Input</b> → <b>Geometry</b>.
          Its <b>Normal</b> ${s('vector')} output is N.</li>
        <li>Add a <b>Light Evaluation</b> node (<kbd>Shift A</kbd>, type <code>Light Evaluation</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Input</b> → <b>Light Evaluation</b>.
          Its <b>Direction</b> ${s('vector')} output is L for the current lamp.</li>
        <li>Leave the Light Evaluation node's dropdown on <i>Diffuse</i>.</li>
        <li>Add a <b>Vector Math</b> node (<kbd>Shift A</kbd>, type <code>Vector Math</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Utilities</b> → <b>Vector</b> → <b>Vector Math</b>.</li>
        <li>Set the Vector Math node's operation to <b>Dot Product</b>.</li>
        <li>Wire the Geometry node's <b>Normal</b> output to the Vector Math node's first <b>Vector</b> input.</li>
        <li>Wire the Light Evaluation node's <b>Direction</b> output to the Vector Math node's second <b>Vector</b> input.</li>
      </ol>`)}
      ${shot('s3_dot', 'Geometry · Normal and Light Evaluation · Direction → Vector Math (Dot Product).')}
      ${box('num', 'Can I see it in Blender?', `
        <p>Not on its own yet. Light Evaluation has a value only <i>inside</i> a Light Accumulation, because \"the current lamp\" exists only there.
        Once you add Light Accumulation (in 3.6), you can look at any per-light number.
        Wire it for a moment into the Light Accumulation node's <b>Diffuse Light</b> input, and set its <b>Diffuse Color</b> to white.
        Negative numbers show as black there, not blue. The 3D view on this page paints negative numbers blue so you can see them.</p>`)}
      <p>The 3D view shows the raw dot product for the white sun.
      It's white where the body faces the sun, and black along the 90° line.
      It's <span style=\"color:var(--blue)\">blue</span> where the body faces away. The values there go down to −1.</p>
    `),
    sec({ mode: 'remap', label: 'Dot product × 0.5 + 0.5: the full range squeezed into 0 to 1' }, `
      <h2>3.3 Make room for the dark side: × 0.5 + 0.5</h2>
      <p>The dot product runs from −1 to 1. But a Color Ramp's Factor covers only 0 to 1.
      Every value below 0 piles up at the left end of the ramp.
      So the whole back half of the body would become one value, and you could never place a stop there.</p>
      <p>The fix is to squeeze the range −1 to 1 into 0 to 1. To do that, <b>multiply by 0.5, then add 0.5</b>.
      −1 becomes 0, 0 becomes 0.5, and 1 stays 1. Nothing is lost.
      The line where the surface is sideways to the light now sits at 0.5, in the middle of the ramp.
      (Game artists call this <i>half Lambert</i>. SakuraRabbit's Unity shader uses it too.)</p>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Math</b> node (<kbd>Shift A</kbd>, type <code>Math</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Utilities</b> → <b>Math</b> → <b>Math</b>.</li>
        <li>Set the Math node's operation to <b>Multiply Add</b>.</li>
        <li>Set its <b>Multiplier</b> to <code>0.5</code>.</li>
        <li>Set its <b>Addend</b> to <code>0.5</code>.</li>
        <li>Wire the Vector Math node's <b>Value</b> output to the Math node's first <b>Value</b> input.</li>
      </ol>`)}
      ${shot('s3_remap', 'Dot Product · Value → Math (Multiply Add, 0.5, 0.5).')}
      <p>Look at the 3D view. The old black line at 90° is now mid-grey.
      The back is now a smooth gradient to black, instead of one flat value.</p>
    `),
    sec({ mode: 'toon3', stage: 'ramp', pink: false, label: 'Math (Multiply Add) → Color Ramp (stop 0.575), white sun only' }, `
      <h2>3.4 Snap it again</h2>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Color Ramp</b> node.</li>
        <li>Set its interpolation to <b>Constant</b>.</li>
        <li>Set the left stop (at position 0) to grey <code>0.363</code>, in the RGB tab as in step 2.</li>
        <li>Set the right stop (white) to <b>Pos</b> <code>0.575</code>.</li>
        <li>Wire the Math node's <b>Value</b> output to the Color Ramp node's <b>Factor</b> input.</li>
      </ol>`)}
      ${shot('s3_ramp', 'Math (Multiply Add) · Value → Color Ramp · Factor (Constant, white stop at 0.575).')}
      ${box('why', 'Why 0.575 now, not 0.15?', `
        <p>We want the <i>same</i> shadow edge as in step 2: the place where cos(angle) = 0.15.
        But we squeezed the scale, so 0.15 moved to a new value: 0.15 × 0.5 + 0.5 = <b>0.575</b>.
        It's the same edge at a new position on the ramp.
        You can check it in the 3D view: the edge sits where it did in step 2.</p>`)}
      <p>Here is one important difference from step 2. The body no longer casts shadows onto itself.
      Look under the arm, or at the inner edges of the sweater.
      Our math asks only \"which way does the surface face?\". It never asks \"can it see the light?\".
      (I checked in EEVEE: a blocker in front of the sun changes nothing in this tree.)
      The floor still shows the shadow, because the floor still uses a Diffuse BSDF.
      Step 5 brings cast shadows back on purpose, with the <i>Shadow Raycast</i> node.</p>
    `),
    sec({ mode: 'toon3', stage: 'tint', pink: false, label: 'Color Ramp × the current light\'s colour' }, `
      <h2>3.5 Each light paints its own colour: Light Info</h2>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Light Info</b> node (<kbd>Shift A</kbd>, type <code>Light Info</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Input</b> → <b>Light Info</b>.</li>
        <li>Add a <b>Mix Color</b> node (its title reads <b>Mix</b>).</li>
        <li>Set the Mix node's blend mode to <b>Multiply</b>.</li>
        <li>Set the Mix node's <b>Factor</b> to <code>1</code>.</li>
        <li>Wire the Color Ramp node's <b>Color</b> output to the Mix node's <b>A</b> input.</li>
        <li>Wire the Light Info node's <b>Color</b> output to the Mix node's <b>B</b> input.</li>
      </ol>`)}
      ${shot('s3_lightcolor', 'Color Ramp → Mix A, Light Info · Color → Mix B (Multiply).')}
      <p><b>Light Info</b>, like Light Evaluation, describes the lamp that is currently being processed.
      Its <b>Color</b> output is that lamp's colour only. It does not include the lamp's strength.
      So for the white sun, this changes nothing. For the pink sun, the bands come out pink.
      The ramp's colours now set the brightness, not the lamp strength.</p>
    `),
    sec({ mode: 'toon3', stage: 'final', pink: false, label: 'Light Accumulation: per-light toon × texture', ...REF }, `
      <h2>3.6 Add up all lights: Light Accumulation</h2>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Light Accumulation</b> node (<kbd>Shift A</kbd>, type <code>Light Accumulation</code>, <kbd>Enter</kbd>). It's also in the menu under <b>Shader</b> → <b>Light Accumulation</b>.</li>
        <li>Wire the Mix node's <b>Result</b> output to the Light Accumulation node's <b>Diffuse Light</b> input. This is the per-light part, and it runs once for each lamp.</li>
        <li>Add an <b>Image Texture</b> node and open <code>body_Color.png</code> in it.</li>
        <li>Wire the Image Texture node's <b>Color</b> output to the Light Accumulation node's <b>Diffuse Color</b> input.</li>
        <li>On the Light Accumulation node, set <b>Glossy Color</b> to black.</li>
        <li>On the Light Accumulation node, set <b>Transmission Color</b> to black.</li>
        <li>Wire the Light Accumulation node's <b>Shader</b> output to the Material Output node's <b>Surface</b> input.</li>
        <li>Build the same tree in the Sweater material.</li>
      </ol>`)}
      ${shot('s3_accumulate', 'The finished step-3 tree. Everything to the left of Light Accumulation\'s Diffuse Light input runs once for each lamp.')}
      <p>Light Accumulation computes our familiar sentence. The per-light part is summed first:</p>
      <p style=\"text-align:center\"><b>pixel = (toon light from lamp 1 + toon light from lamp 2 + …) × Diffuse Color</b></p>
      <p>That's \"light arriving × what the surface keeps\" again.
      The texture is multiplied <i>after</i> the lights are added.
      That's why the texture goes into its own <b>Diffuse Color</b> input, and not into the per-light wiring.</p>
      ${box('why', 'Why set Glossy and Transmission Color to black?', `
        <p>Light Accumulation has two more slots.
        Glossy is for shiny reflections. Transmission is for light that passes through the surface.
        Their Color inputs say how much of each one reaches the pixel.
        Their Light inputs are empty here, so they add nothing anyway. A black Color makes sure of it.
        We want only our diffuse toon light. (Step 10 turns Glossy back on to carry the rim light.)</p>`)}
      ${shot('s3_viewport', 'Blender\'s viewport at the end of step 3.')}
      <p>Turn on <b>Compare with Blender render</b>. The bands match EEVEE.</p>
    `),
    sec({ mode: 'toon3', stage: 'final', pink: true, label: 'Step 3 tree with both suns: each paints its own bands', ...REF }, `
      <h2>3.7 Now try two lights again</h2>
      <p>Switch on the <b>Pink Sun</b> in <code>step3.blend</code>. In the Outliner, click its eye and camera icons.
      In the 3D view on this page, it's already switched on for you.
      Compare it with step 2's picture with two suns:</p>
      <ul>
        <li>The pink sun makes its <b>own</b> lit and shadow bands, in <b>pink</b>, on the side it shines on.</li>
        <li>Where both suns reach, their bands <b>add</b> up. White + pink gives a brighter white with a pink tint.</li>
        <li>Each light's band edges stay sharp, because we snapped each light <i>before</i> adding them.</li>
      </ul>
      ${box('why', 'What you should take away', `
        <p>The order of the operations <i>is</i> the design.
        In step 2, we added the lights, then snapped. That gave one band and lost the colours.
        In step 3, we snap each light, then add. That gives separate coloured bands.
        Almost every later choice asks the same kind of question:
        <b>at which point in the chain do I make the decision?</b></p>
        <p>One problem is already visible. When you add lights, bright areas pile up toward white.
        With three strong spotlights, that washes the image out.
        The Unity original doesn't add its lights. At each pixel, it keeps only the <b>brightest</b> one.
        We'll get there in step 9.</p>`)}
    `),
  ].join(''),
};
