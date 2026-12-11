import { sec, shot, box } from './kit';

export const step9 = {
  title: 'Brightest light wins: cap, max, saturation',
  html: [
    sec({ mode: 'toon', lv: 81, label: 'Step 8: lights summed, the violet lamp burns the skin', ref: 's8_sum' }, `
      <h2>9.1 Two problems left from step 8</h2>
      <ol>
        <li><b>One lamp is far stronger than the others.</b> Spot (2) delivers 0.67 × (16.3, 7.9, 26.5) = (10.9, 5.3, 17.8).
          Color Power scales the skin down, but this lamp still pushes the lit skin past 1.
          There it clips: the screen can't show values above 1, so they are cut off.</li>
        <li><b>Overlapping lamps add.</b> Where the violet lamp and the white lamp both reach, their colours add up: violet + white.
          The result is brighter and paler than either lamp. A painter would paint the stronger light, not the sum of both.</li>
      </ol>
      <p>Unity's shader solves these with two rules, one per problem.
      First, it puts a <b>cap</b> (an upper limit) on each lamp's lit colour.
      Second, it combines lamps with <b>max</b> (keep the brighter one) instead of + (add them).</p>
    `),
    sec({ mode: 'toon', lv: 90, label: 'Each lamp\'s lit colour capped so its brightest channel is at most 7', ref: 's9_cap' }, `
      <h2>9.2 The cap: limit the peak, keep the hue</h2>
      <p>Unity does this in a function called <code>ToonLitLightColor</code>. It looks at the brightest channel of the light colour.
      If that channel is above 7, it scales the <b>whole colour</b> down, so that this channel becomes exactly 7.</p>
      <p style="text-align:center"><b>lit colour = lc × min(7 / max(r, g, b), 1)</b></p>
      <p>Here lc is the light colour, and max(r, g, b) is its brightest channel.
      If that channel is 7 or less, 7 / max(r, g, b) is 1 or more, and min(…, 1) leaves the colour as it is.</p>
      <p>Why scale all three channels by one number? Why not clamp each channel at 7 on its own?
      Because clamping changes the <b>ratios</b> between r, g and b, and those ratios are the hue.
      Clamped per channel, (10.9, 5.3, 17.8) becomes (7, 5.3, 7). That is a different, washed-out colour.
      Scaled, it becomes (4.3, 2.1, 7.0). That is the same violet, only dimmer.</p>
      <p>Only Spot (2) is above the limit. Its cap factor is 7 / 17.8 = <b>0.394</b>.
      The other two lamps peak at 5.1, so their cap factor is 1 and nothing changes.</p>
      ${box('do', 'Do this (Skin and Sweater)', `<ol>
        <li>Add a <b>Separate Color</b> node: press <kbd>Shift A</kbd>, type the name in the search, and press <kbd>Enter</kbd>. Add every new node in this step the same way.</li>
        <li>Wire the <b>Vector</b> output of the <b>Vector Math</b> node set to <b>Scale</b> that computes hd_color × 0.67 (from step 8) into the Separate Color <b>Color</b> input.</li>
        <li>Add a <b>Math</b> node set to <b>Maximum</b>. Wire Separate Color <b>Red</b> into its first input.</li>
        <li>Wire Separate Color <b>Green</b> into the Maximum's second input.</li>
        <li>Add a second <b>Math</b> node set to <b>Maximum</b>. Wire the first Maximum's <b>Value</b> output into its first input.</li>
        <li>Wire Separate Color <b>Blue</b> into the second Maximum's second input. Its output is now the brightest channel.</li>
        <li>Add a <b>Math</b> node set to <b>Divide</b>. Type <code>7</code> into its first input.</li>
        <li>Wire the second Maximum's <b>Value</b> output into the Divide's second input.</li>
        <li>Add a <b>Math</b> node set to <b>Minimum</b>. Wire the Divide's <b>Value</b> output into its first input.</li>
        <li>Type <code>1</code> into the Minimum's second input.</li>
        <li>Wire the Minimum's <b>Value</b> output into the <b>B</b> input of the <b>Mix</b> node set to <b>Float</b> (the shadow tone from step 4). B was 1.0 until now.</li>
      </ol>`)}
      ${shot('s9_cap', 'Bottom row: Vector Math (Scale, hd_color × 0.67) → Separate Color → Math (Maximum) → Math (Maximum) → Math (Divide, 7 ÷ brightest channel) → Math (Minimum, with 1) → B of the Mix (Float) node.')}
      ${box('why', 'Why put the cap into B of the Mix (Float) node, and not after the whole Mix?', `
        <p>Unity caps only the <b>lit</b> side. The shadow side is shadow tone × the uncapped light.</p>
        <p>The Mix node set to Float computes the shadow tone as lerp(0.363, B, shade).
        lerp means linear interpolation: lerp(a, b, t) gives a at t = 0, b at t = 1, and a straight blend in between.
        The result is then multiplied by lc.
        So with the cap in B, the lit side is cap × lc and the shadow side is 0.363 × lc. That is exactly what Unity does.</p>
        <p>See what that does to the violet lamp. Lit is 0.394 × lc and shadow is 0.363 × lc. <b>They are almost equally bright.</b>
        So under the strongest lamp the toon bands nearly vanish, and the shape comes from the other two lamps.
        This is a side effect of the rule, and it is part of the look.</p>`)}
    `),
    sec({ mode: 'toon', lv: 90, show: 'weights', label: 'The packed weights: each lamp\'s scalar weight in its own channel (R = Spot 2, G = Spot 1, B = Spot 3)' }, `
      <h2>9.3 The material can't take a max, so we pack</h2>
      <p>Unity's light loop runs <code>lighting = max(lighting, thisLight)</code>, because <code>_UseMaxLightBlend</code> is on.
      In words: for each light, keep whichever is brighter, the result so far or this light.</p>
      <p>Light Accumulation can only <b>add</b> lights. The material never sees the three lamps side by side.
      It sees one lamp at a time, and then only the sum at the end.
      So the max has to happen <b>after</b> rendering, in the compositor.
      The compositor is Blender's node editor for the finished images (9.5 opens it). It sees whole images, not one lamp at a time.</p>
      <p>But there is a problem: the render only gives us the sum. How do we get three separate numbers out of one sum?</p>
      <p>Look at what changes from lamp to lamp. In Unity's formula, each lamp's colour at a pixel is:</p>
      <p style="text-align:center"><b>light<sub>i</sub> = albedo × hd<sub>i</sub> × w<sub>i</sub></b>, &nbsp; w<sub>i</sub> = 0.67 × lerp(0.363, cap<sub>i</sub>, shade<sub>i</sub>) × falloff<sub>i</sub></p>
      <p>albedo (the surface colour) is the same for every lamp. hd<sub>i</sub> is a constant per lamp, known in advance.
      So only one thing changes per pixel and per lamp: a single number, the <b>scalar</b> w<sub>i</sub>.</p>
      <p>Three lamps give three scalars, and a colour has three channels.
      So lamp <i>i</i> writes w<sub>i</sub> into channel <i>i</i>, and zero into the other two.
      When the lamps are added, (w<sub>1</sub>, 0, 0) + (0, w<sub>2</sub>, 0) + (0, 0, w<sub>3</sub>) loses nothing.
      The sum <i>is</i> the vector (w<sub>1</sub>, w<sub>2</sub>, w<sub>3</sub>).
      It is the same idea as packing three bytes into one int.</p>
      ${box('do', 'Do this (Skin and Sweater)', `<ol>
        <li>Delete the <b>Mix</b> node set to <b>Multiply</b> that multiplies by the light colour.</li>
        <li>Delete the <b>Vector Math</b> node set to <b>Scale</b> that multiplies by Toon Falloff.</li>
        <li>Add a <b>Math</b> node set to <b>Multiply</b> (<kbd>Shift A</kbd>, type the name, <kbd>Enter</kbd>). Wire the <b>Result</b> of the Mix node set to Float (the shadow tone) into its first input.</li>
        <li>Type <code>0.67</code> into the Multiply's second input.</li>
        <li>Add a second <b>Math</b> node set to <b>Multiply</b>. Wire the first Multiply's <b>Value</b> output into its first input.</li>
        <li>Wire the <b>Toon Falloff</b> output of the HDRP Spot Falloff group node into the second Multiply's second input. Its output is w.</li>
        <li>Add an <b>Attribute</b> node. Set its type to <b>Light</b> and its name to <code>channel</code>.</li>
        <li>Add a <b>Vector Math</b> node set to <b>Scale</b>. Wire the Attribute <b>Vector</b> output into its <b>Vector</b> input.</li>
        <li>Wire the second Multiply's <b>Value</b> output into the Scale node's <b>Scale</b> input.</li>
        <li>Wire the Scale node's <b>Vector</b> output into Light Accumulation <b>Diffuse Light</b>.</li>
      </ol>`)}
      ${shot('s9_pack', 'Math (Multiply, shadow tone × 0.67) → Math (Multiply, × Toon Falloff) → Vector Math (Scale, channel × w) → Diffuse Light.')}
      <p>The lamp's own colour has now left the material completely. The compositor will multiply it back in.
      That is why the lamps have carried <code>channel</code> since step 8.</p>
      ${box('warn', 'The price', `<p>This works for at most three lamps that matter at once, one per channel. A fourth would need a second render pass or a second view layer.</p>`)}
    `),
    sec({ mode: 'toon', lv: 90, show: 'weights', label: 'The packed weights (what the Diffuse Direct pass will contain)' }, `
      <h2>9.4 Getting the numbers out: passes and AOVs</h2>
      <p>A render can save more than the final picture. Each extra image it saves is called a <b>render pass</b>, or pass.
      One of them is <b>Diffuse Direct</b>. It holds the light that arrived in Light Accumulation's Diffuse Light input, <i>before</i> it is multiplied by Diffuse Color.
      That is exactly our packed (w<sub>1</sub>, w<sub>2</sub>, w<sub>3</sub>).</p>
      <p>We also need a few per-pixel values that are not light.
      An <b>AOV</b> (\"arbitrary output value\") is a pass that you name and fill yourself.
      The <b>AOV Output</b> node writes any colour or number into the AOV you name in it:</p>
      <ul>
        <li><code>toon_albedo</code>: albedo × Color Power. This is the part every lamp shares.</li>
        <li><code>toon_mask</code>: 1 on the character. The floor doesn't write it, so it is 0 there. It tells the compositor which pixels to rebuild.</li>
        <li><code>toon_sat</code>: the material's saturation (Skin 1.939, Sweater 1.46). It is used in 9.6.</li>
      </ul>
      ${box('do', 'Do this', `<ol>
        <li>In both materials, add three <b>AOV Output</b> nodes (<kbd>Shift A</kbd>, type the name, <kbd>Enter</kbd>).</li>
        <li>In their name fields, type <code>toon_albedo</code>, <code>toon_mask</code> and <code>toon_sat</code>, one name per node.</li>
        <li>Wire the <b>Vector</b> output of the <b>Vector Math</b> node set to <b>Scale</b> that applies Color Power (from step 8) into the toon_albedo node's <b>Color</b> input.</li>
        <li>On the toon_mask node, type <code>1</code> into <b>Value</b>.</li>
        <li>On the toon_sat node, type the material's saturation into <b>Value</b>.</li>
        <li>Remove the link from that same Vector Math node set to Scale into Light Accumulation <b>Diffuse Color</b>.</li>
        <li>Set Light Accumulation <b>Diffuse Color</b> to <code>0.0001</code> in all three channels. 9.5 explains why.</li>
        <li>Open <b>View Layer</b> properties → <b>Passes</b>. Tick <b>Light → Diffuse → Light</b>. This gives the Diffuse Direct pass.</li>
        <li>Under <b>Shader AOV</b>, add <code>toon_albedo</code> with type Color.</li>
        <li>Add <code>toon_mask</code> and <code>toon_sat</code> with type Value.</li>
      </ol>`)}
      ${shot('s9_aov', 'The three AOV Outputs. Diffuse Color is now a near-black constant.')}
      ${shot('s9_passes', 'View Layer → Passes: Diffuse Light on.', 'narrow')}
      ${shot('s9_aovs', 'View Layer → Shader AOV: toon_albedo (Color), toon_mask and toon_sat (Value).', 'narrow')}
    `),
    sec({ mode: 'toon', lv: 91, label: 'In the compositor: light i = albedo × hd_i × W_i, then max', ref: 's9_max' }, `
      <h2>9.5 The compositor: per-pixel math on whole images</h2>
      <p>The <b>compositor</b> is a node editor that runs <b>after</b> rendering. Its wires carry whole images instead of single values.
      Even so, a Math node there does exactly what it does in a material: the same operation, on every pixel.
      To open it, click the <b>Compositing</b> workspace tab, or switch any editor to <b>Compositor</b>. Then press <b>New</b>.</p>
      ${box('do', 'Do this', `<ol>
        <li>Open Output properties → <b>Post Processing</b> and tick <b>Compositing</b>. It is off in <code>step8.blend</code>. Without it, F12 skips the compositor.</li>
        <li>Find the <b>Render Layers</b> node. It has one output for every pass.</li>
        <li>Add a <b>Separate Color</b> node (<kbd>Shift A</kbd>, type the name, <kbd>Enter</kbd>). Wire Render Layers <b>Diffuse Direct</b> into its input.
          Its <b>Red</b>, <b>Green</b> and <b>Blue</b> outputs are now the weights w<sub>1</sub>, w<sub>2</sub> and w<sub>3</sub>.</li>
        <li>For each of the three lamps, add three nodes:
          <ol>
            <li>An <b>RGB</b> node. Set it to the lamp's hd_color.</li>
            <li>A <b>Vector Math</b> node set to <b>Multiply</b>. Wire Render Layers <b>toon_albedo</b> into its first input and the RGB node's output into its second input. This gives toon_albedo × hd.</li>
            <li>A <b>Vector Math</b> node set to <b>Scale</b>. Wire the Multiply's <b>Vector</b> output into its <b>Vector</b> input.
              Wire that lamp's Separate Color output (Red, Green or Blue) into its <b>Scale</b> input. Its output is light<sub>i</sub>.</li>
          </ol></li>
        <li>Add a <b>Vector Math</b> node set to <b>Maximum</b>. Wire light 1 into its first input and light 2 into its second input.</li>
        <li>Add a second <b>Vector Math</b> node set to <b>Maximum</b>. Wire the first Maximum's <b>Vector</b> output into its first input and light 3 into its second input.</li>
        <li>Wire the second Maximum's <b>Vector</b> output into the <b>Group Output</b>.</li>
      </ol>`)}
      ${shot('s9_rebuild', 'Render Layers → Separate Color (Diffuse Direct split into w1, w2, w3). Each lamp: Vector Math (Multiply, albedo × hd_color) → Vector Math (Scale, by that lamp\'s w channel).')}
      ${shot('s9_max', 'Vector Math (Maximum) of light 1 and light 2, then a second Vector Math (Maximum) with light 3.')}
      ${box('num', 'Keeping hd_color in one place', `<p>The RGB nodes in <code>step9.blend</code> have drivers.
      A <b>driver</b> sets a value automatically from another value.
      Here each driver reads one channel of a lamp's <code>hd_color</code>, so editing a lamp also updates the compositor.
      You need one driver per channel, so nine in all. To make one:</p>
      <ol>
        <li>Right-click one element of the lamp's <code>hd_color</code> and choose <b>Copy as New Driver</b>.</li>
        <li>Right-click the same channel of the RGB node's value and choose <b>Paste Driver</b>.</li>
        <li>Repeat for R, G and B.</li>
      </ol>
      <p>The RGB node's colour wheel can't show values above 1. To see its numbers, open the sidebar (<kbd>N</kbd>) and look under Node.</p>`)}
      <p>The rebuilt image is only valid on the character. Everywhere else we keep Blender's normal render, which shows the floor.
      The obvious way to combine the two is a Mix by toon_mask. But that gives jagged, coloured edges.
      The reason is anti-aliasing, the smoothing of edges:</p>
      <ul>
        <li>EEVEE renders each pixel many times with tiny shifts, and <b>averages</b> every pass.
          Take an edge pixel that is 40 % character. There toon_mask is 0.4, and toon_albedo is 0.4 × the albedo.</li>
        <li>Diffuse Direct is <i>not</i> scaled that way. Only samples that hit the character write it, so it keeps the full weight W.</li>
        <li>So albedo × W comes out 0.4 × too dark. A Mix by 0.4 then scales it down again. The result is a dark step along every edge.</li>
        <li>Also, while Diffuse Color was the albedo, the Image pass held the character too, packed weights and all. That leaked in as a coloured fringe.</li>
      </ul>
      <p>The fix is the one compositing has always used for edges: <b>premultiplied colour</b>.
      Premultiplied means a colour that is already multiplied by how much of the pixel it covers. Here it works in four steps:</p>
      <ol>
        <li>Treat toon_mask as the <b>coverage</b>: the fraction of the pixel that the character covers.</li>
        <li>Divide the averaged AOVs by the coverage. This gives back the real albedo.</li>
        <li>Rebuild the toon colour from it.</li>
        <li><b>Add</b> coverage × colour to an Image that holds only the floor.</li>
      </ol>
      <p>That is why Diffuse Color is now 0.0001. The character adds almost nothing to Image.
      But the diffuse lobe (the diffuse part of Light Accumulation) stays alive.
      EEVEE skips a black lobe, and its pass with it.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add a <b>Math</b> node set to <b>Maximum</b>. Wire Render Layers <b>toon_mask</b> into its first input.</li>
        <li>Type <code>0.001</code> into the Maximum's second input. The 0.001 avoids dividing by 0 on the floor.</li>
        <li>Add a <b>Math</b> node set to <b>Divide</b>. Type <code>1</code> into its first input.</li>
        <li>Wire the Maximum's <b>Value</b> output into the Divide's second input. The Divide's output is 1 ÷ coverage.</li>
        <li>Add a <b>Vector Math</b> node set to <b>Scale</b>. Wire Render Layers <b>toon_albedo</b> into its <b>Vector</b> input.</li>
        <li>Wire the Divide's <b>Value</b> output into the Scale node's <b>Scale</b> input.</li>
        <li>Wire the Scale node's <b>Vector</b> output into the first input of all three Vector Math nodes set to Multiply (toon_albedo × hd). It replaces toon_albedo there.</li>
        <li>Add a <b>Mix Color</b> node and set its blend mode to <b>Add</b>.</li>
        <li>Wire Render Layers <b>toon_mask</b> into its <b>Factor</b> input.</li>
        <li>Wire Render Layers <b>Image</b> into its <b>A</b> input.</li>
        <li>Wire the second Vector Math node set to Maximum into its <b>B</b> input.</li>
        <li>Wire its <b>Result</b> output into the <b>Group Output</b>.</li>
        <li>In the 3D viewport, open the Viewport Shading popover and set <b>Compositor</b> to <b>Always</b>. Now the Rendered view shows the compositor result live.</li>
      </ol>`)}
      ${box('warn', 'From here on, the compositor must stay on', `<p>In the raw render (the Combined pass) the character is now almost black. Only the compositor paints it.
      So leave <b>Compositing</b> ticked, keep the viewport compositor on <b>Always</b>, and look in <b>Rendered</b> mode.</p>
      <p>In <b>Material Preview</b> the character goes black. That mode uses its own HDRI lights, and they have none of our custom properties.
      If you want Material Preview anyway, tick <b>Scene Lights</b> and <b>Scene World</b> in its shading popover. <code>step9.blend</code> has them ticked.</p>`)}
      ${shot('s9_mask', 'toon_albedo ÷ coverage feeds the rebuild. Then a Mix Color node set to Add: Image + toon_mask × toon colour.')}
      ${box('why', 'Why max is the right look', `
        <p>max picks one lamp per pixel: the one that paints it brightest. So each region of the body belongs to one lamp.
        It takes that lamp's colour cleanly, with a visible border where the owning lamp changes.
        That is how a painter divides a figure into light zones. A sum blends every zone into a muddier, paler average.</p>`)}
    `),
    sec({ mode: 'toon', lv: 92, label: 'Step 9 result: saturation 1.939 (skin) and 1.46 (sweater)', ref: 's9_sat' }, `
      <h2>9.6 Saturation past 1</h2>
      <p>Unity's last lighting step is <code>lerp(luma, colour, saturation)</code>, a linear interpolation as in 9.2.
      Think of a colour as a point in RGB space. The grey of the same brightness, (L, L, L), is the nearest point on the grey axis.
      At 0 the lerp lands on the grey. At 1 it lands on the colour.
      Above 1 it <b>continues past the colour</b>, away from grey. Hue and brightness stay the same. Only the distance from grey grows.</p>
      <p>L is the <b>luma</b>: brightness as the eye weights it. It is 0.2127 R + 0.7152 G + 0.0722 B.
      Green counts most because our eyes are most sensitive to it.</p>
      ${box('do', 'Do this', `<ol>
        <li>In the compositor, add a <b>Vector Math</b> node set to <b>Dot Product</b> (<kbd>Shift A</kbd>, type the name, <kbd>Enter</kbd>).</li>
        <li>Wire the second Vector Math node set to Maximum into the Dot Product's first input.</li>
        <li>Type <code>(0.2127, 0.7152, 0.0722)</code> into its second input. Its <b>Value</b> output is L.</li>
        <li>Add a <b>Math</b> node set to <b>Multiply</b>. Wire Render Layers <b>toon_sat</b> into its first input.</li>
        <li>Wire the Math node set to Divide (1 ÷ coverage) into the Multiply's second input. toon_sat is an AOV, so it is averaged at the edges too.</li>
        <li>Add a <b>Mix Color</b> node with blend mode <b>Mix</b>, and turn <b>Clamp Factor</b> off.</li>
        <li>Wire the Multiply's <b>Value</b> output into its <b>Factor</b> input.</li>
        <li>Wire the Dot Product's <b>Value</b> output (L) into its <b>A</b> input.</li>
        <li>Wire the second Vector Math node set to Maximum into its <b>B</b> input.</li>
        <li>Wire its <b>Result</b> into <b>B</b> of the Mix Color node set to Add, in place of the Maximum.</li>
      </ol>`)}
      ${shot('s9_saturation', 'A Vector Math (Dot Product) node gives the luma. A Mix Color (Mix) node then computes lerp(luma, colour, toon_sat ÷ coverage), before the Add.')}
      ${box('why', 'Why Clamp Factor off?', `<p>With Clamp Factor on, a factor of 1.939 becomes 1 and nothing happens. Going past 1 (extrapolation) is the whole point.</p>`)}
      <p>Compare: the skin colour zones are now vivid and distinct. This is the look of the Unity original. Rim light and the camera finish are still missing.</p>
      ${shot('s9_viewport', 'Blender\'s viewport at the end of step 9, with the viewport compositor on.')}
    `),
  ].join(''),
};
