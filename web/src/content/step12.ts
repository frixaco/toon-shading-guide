import { sec, shot, box, img } from './kit';

export const step12 = {
  title: 'Finishing: AO tint, vignette, grade, ACES',
  html: [
    sec({ mode: 'toon', lv: 120, cam: 'shot', label: 'AO tint: occluded creases pulled toward a warm red (Compare to see it)', ref: 's12_ao' }, `
      <h2>12.1 Ambient occlusion, used as a colour</h2>
      <p><b>Ambient occlusion</b> (AO) is the fraction of directions around a point that are <i>open</i>: 1 on an exposed surface, smaller in creases, armpits, where the sweater meets the skin.
      EEVEE estimates it on screen, looking up to a set distance from each point (0.25 m here), and writes it to the AO pass.</p>
      <p>Unity doesn't darken with it. It <b>tints</b>: <code>lighting × lerp(SSAO colour, white, AO)</code>, with the colour (0.78, 0.43, 0.43), a warm red.
      Creases get redder rather than greyer, like light bouncing inside skin. It's the same \"shadow has a colour\" idea as the 0.363 shadow tone, applied to contact shadows.</p>
      ${box('do', 'Do this', `<ol>
        <li>View Layer → Passes → Light: tick <b>Ambient Occlusion</b>, and set <b>Occlusion Distance</b> below it to <code>0.25 m</code>.</li>
        <li>Compositor: Math Power AO² → Mix Color (Mix) with Factor = that, A = <code>(0.776, 0.427, 0.427)</code>, B = white.</li>
        <li>Mix Color (Multiply), Factor 1, A = the saturation result, B = the tint. Insert it between the saturation Mix and the toon_mask Add, so only the character is tinted.</li>
      </ol>`)}
      ${shot('s12_aopass', 'View Layer → Passes → Light: Ambient Occlusion on, Occlusion Distance 0.25 m.', 'narrow')}
      ${shot('s12_ao', 'AO² → lerp(SSAO colour, white) → multiplied into the toon colour, before the Add.')}
      ${box('num', 'Why AO²', `<p>EEVEE's AO and HDRP's SSAO estimate the same thing in different ways and come out at different strengths. Squaring makes EEVEE's crease values darker
      (0.8 → 0.64) and matches the strength of the Unity render; it doesn't change where the occlusion is.</p>`)}
    `),
    sec({ mode: 'toon', lv: 121, cam: 'shot', label: 'Vignette: corners darkened, centre untouched' }, `
      <h2>12.2 Vignette: steer the eye to the centre</h2>
      <p>Darkening the edges of the frame is the oldest trick for pulling attention inward. HDRP's version is a function of the pixel's distance from the centre, per axis:</p>
      <p style="text-align:center"><b>d = clamp(|uv − 0.5| × 1.5, 0, 1)<sup>4.75</sup>, &nbsp; vignette = clamp(1 − d<sub>x</sub>² − d<sub>y</sub>², 0, 1)<sup>5</sup></b></p>
      <p>The power 4.75 keeps <i>d</i> near zero over most of the frame and lets it rise only near the borders, so the centre is untouched.
      The outer power 5 makes the fall-off steep once it starts. The power 4.75 (Unity's Roundness 0.25) is also what gives the shape:
      a curve |x|<sup>9.5</sup> + |y|<sup>9.5</sup> = const is a rounded <i>rectangle</i>, not a circle. And because uv runs 0 … 1 on each axis,
      with no correction for the frame's aspect ratio, that rectangle stretches to the frame.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add the <code>HDRP Vignette</code> group (Append from <code>step12.blend</code>) after the Bokeh Blur. Inside, <b>Image Coordinates → Normalized</b> gives each pixel's uv (0 … 1).</li>
      </ol>`)}
      ${shot('s12_vignette', 'The vignette group after depth of field.')}
    `),
    sec({ mode: 'toon', lv: 122, cam: 'shot', label: 'Colour adjustments: +0.3 EV, contrast −10, saturation +3', ref: 's12_grade' }, `
      <h2>12.3 The grade, done in the space Unity does it in</h2>
      <p>HDRP's <b>Color Adjustments</b> are three small edits, and their math is worth seeing, because each one is \"the obvious operation in the right space\":</p>
      <ul>
        <li><b>Post exposure +0.3 EV</b>: an EV is a doubling of light, so +0.3 EV = × 2<sup>0.3</sup> = × 1.23.</li>
        <li><b>Contrast −10</b>: brightness perception is roughly logarithmic, so contrast is a <i>scale in log space</i> around middle grey (0.18):
          log x → (log x − log 0.18) × c + log 0.18. Undo the log and that's <b>x = 0.18 · (x / 0.18)<sup>c</sup></b>, with c = 0.9. Middle grey stays put, darks rise, brights fall.</li>
        <li><b>Saturation +3</b>: lerp(luma, colour, 1.03), the same extrapolation as step 9.</li>
      </ul>
      <p>Unity does these in <b>ACES</b> colour spaces (wider-gamut RGB primaries: AP0 for contrast, AP1 for saturation, with AP1's own luma weights;
      exposure is a plain multiply, which gives the same result in any linear space).
      A colour space is just a different basis for RGB, so converting is a 3×3 matrix. The group is: matrix → edit → matrix → edit → matrix back to Blender's sRGB primaries.</p>
      ${box('do', 'Do this', `<ol>
        <li>Add the <code>HDRP Color Adjustments</code> group after the vignette.</li>
      </ol>`)}
      ${shot('s12_grade', 'The colour adjustments group, last in the compositor.')}
      ${shot('s12_grade_group', 'Inside: × 2^0.3 → sRGB→AP0 → contrast power around 0.18 → AP0→AP1 → saturation → AP1→sRGB.')}
    `),
    sec({ mode: 'toon', lv: 123, cam: 'shot', label: 'Final: ACES 1.3 view transform', ref: 's12_final' }, `
      <h2>12.4 ACES: now we want the film look</h2>
      <p>In step 1 we switched to <b>Standard</b> so we could design exact values. The design is done, and Unity ends with the <b>ACES</b> tone mapper, so we switch to it.
      A tone mapper is a curve from scene light (0 … ∞) to display (0 … 1). ACES's curve is an S: a gentle toe in the shadows, a long shoulder that compresses highlights instead of clipping them,
      and highlights that drift toward white as they get very bright, as film does.</p>
      ${box('do', 'Do this', `<ol>
        <li>Render → Color Management → <b>View: ACES 1.3</b>.</li>
      </ol>`)}
      ${shot('s12_aces', 'Color Management → View: ACES 1.3.', 'narrow')}
      ${box('do', 'Render the final image', `<ol>
        <li>Render properties → <b>Sampling</b> → Render: <code>64</code>, Viewport: <code>64</code>. (16 was enough for test renders.) EEVEE averages that many slightly shifted renders per pixel; the viewport does the same once the view stops moving.</li>
        <li>Render properties → <b>Film</b> → <b>Filter Size</b>: <code>1.50 px</code>, Blender's default. It sets how wide each sample spreads into its neighbours.
          At <b>0</b> every sample lands in exactly one pixel, so edges stay jagged and the image looks pixelated at <i>any</i> sample count.</li>
        <li>Output properties: <code>1469 × 985</code>, 100 %, File Format <b>PNG</b>, RGB, 8-bit, so the ACES view is baked into the file. <b>Post Processing → Compositing</b> stays on.</li>
        <li><kbd>F12</kbd>, then <b>Image → Save As</b>.</li>
      </ol>`)}
      ${shot('s12_samples', 'Render → Sampling: Viewport 64, Render 64.', 'narrow')}
      ${shot('s12_filter', 'Render → Film: Filter Size 1.50 px.', 'narrow')}
      ${box('num', 'Comparing with Unity pixel by pixel', `<p>Unity's camera here has no anti-aliasing. For a pixel comparison, render with Filter Size 0, 1 sample and shadow Jitter off (12.5), so both images have the same hard edges.
      For the picture you keep, use 64 and 1.5.</p>`)}
      <p>Turn on Compare and wipe across. This is the final Blender render; below is Unity's.</p>
      ${img('/goal/unity_final.png', 'The target: the Unity original.')}
      ${shot('s12_viewport', 'Blender\'s viewport at the end: the whole chain, live, with the viewport compositor on.')}
    `),
    sec({ mode: 'toon', lv: 123, cam: 'shot', label: 'Final: ACES 1.3 view transform', ref: 's12_final' }, `
      <h2>12.5 Clean edges at any zoom</h2>
      <p>Zoom into a render and edges can show stair steps. Each cause has its own fix, so more samples alone often do nothing:</p>
      <ul>
        <li><b>Filter Size 0</b>: no sample spreads into a neighbour pixel. Fixed in 12.4 (1.5 px).</li>
        <li><b>Mixing passes by a mask</b>: the compositor puts the steps back after anti-aliasing. Fixed in 9.5 by dividing by coverage and adding.</li>
        <li><b>The shadow map</b>: the toon shadow edge is hard, so the shadow map's texels show as steps. Every sample sees the same map, so samples can't average them away.</li>
        <li><b>Texture resolution</b>: when one texel covers several pixels (4K renders, close-ups), painted lines show the texel grid.</li>
      </ul>
      ${box('do', 'Do this', `<ol>
        <li>Each spot lamp → Light properties → <b>Shadow</b>: tick <b>Jitter</b>, and set <b>Resolution Limit</b> to <code>0.0005 m</code>. Jitter moves the shadow map a little for every sample, so the samples average the steps into a smooth edge. The smaller limit gives a finer map to start from.</li>
        <li>Render properties → <b>Performance</b> → Viewport: <b>Pixel Size 1×</b>. Automatic renders the viewport at half resolution on high-DPI screens.</li>
        <li>Optional, per computer: Edit → Preferences → <b>Viewport</b> → Quality: <b>Anti-Aliasing</b> 32 samples, for the solid and overlay drawing.</li>
      </ol>`)}
      ${shot('s12_jitter', 'Spot lamp → Shadow: Jitter on, Resolution Limit 0.0005 m.', 'narrow')}
      ${shot('s12_pixelsize', 'Render → Performance → Viewport: Pixel Size 1×.', 'narrow')}
      ${box('do', 'For close-ups: upscale the textures', `<p>For a close-up at 4K, a 2048 px texture is too coarse. Upscale it 2× (4× for small maps) with an upscaler trained on drawn art:
      for example Upscayl's <b>Digital Art</b> model. Check that the upscaled copy keeps the alpha channel. Point each Image Texture at the copy, and keep the originals.</p>`)}
      ${box('num', 'What you can not fix', `<p>A PNG or a video frame is a grid of pixels. Past 100 % zoom, every viewer shows them as squares.
      The aim is that edges are smooth at 100 %: a 1 to 3 pixel soft transition, not a staircase. With the steps above, a render at 100 % comes out within 2 levels on average of the same frame rendered at 4× size and scaled down.
      Rendering at 200 % and scaling down still helps a little more, at 4× the render time.</p>`)}
      ${box('num', 'Comparing with Unity', `<p>Jitter changes the shadow a little per sample. For the 1-sample comparison in 12.4, turn Jitter off again.</p>`)}
    `),
    sec({ mode: 'toon', lv: 123, cam: 'shot', label: 'Final: ACES 1.3 view transform', ref: 's12_final' }, `
      <h2>12.6 Making it reusable</h2>
      <p>The tree is now built for two materials, and every dial is a number typed into some node in the middle of it. To use the look on another character, a prop or a set, pack it the way you would pack code into a function:</p>
      ${box('do', 'Do this', `<ol>
        <li>In the Skin material, select every node except the Image Texture and the Material Output, and press <kbd>Ctrl G</kbd>. Blender moves them into a <b>node group</b>; the wires that crossed the selection become the group's inputs and outputs. <kbd>Tab</kbd> enters and leaves the group.</li>
        <li>Inside, in the sidebar (<kbd>N</kbd> → <b>Group</b>), add an input for each dial you want to change per material: Shadow Threshold and Hardness (step 4), the shadow tone (step 4), Matcap strength (step 6), Saturation (step 9), the rim colour and shape (step 10). Wire each one to the node that held the number.</li>
        <li>In the Sweater material, delete the same nodes and add the group instead (<kbd>Shift A</kbd> → <b>Group</b>). Set its inputs to the Sweater's values.</li>
        <li>Do the same in the compositor: group the toon rebuild (9.5 to 10) so another scene gets it in one node.</li>
        <li>Right-click the group in the Outliner (Blender File view) or in the Asset Browser → <b>Mark as Asset</b>. Save the file in a folder you add under Preferences → File Paths → <b>Asset Libraries</b>. Now you can drag it into any file.</li>
      </ol>`)}
      <p>A node group works like a shared function: every material that uses it runs the same nodes. Fix a bug inside once and every material gets the fix.
      The outline group from step 7 is already built this way.</p>
      ${box('warn', 'What comes along with the material', `<ul>
        <li><b>Three lamps.</b> The weights are packed into R, G and B (9.3). Only lamps with the custom properties of 8.1 light toon surfaces; a plain Blender lamp does nothing there.
          Copy the lamps into the new scene with the material, then place them for the new character. Rotate them freely: the drivers keep <code>fwd</code> in step. Do not parent them; the drivers read the lamp's own rotation.</li>
        <li><b>The passes, the AOVs and the compositor</b> (9.4 to 12.3). The material alone shows black. The View Layer passes and Shader AOVs are per view layer, so add them in the new scene too.</li>
        <li><b>Hard cutouts only.</b> For hair cards or lace, cut the surface where the texture's alpha is below 0.5 (Math Greater Than → the Factor of a Mix Shader between a Transparent BSDF and the toon shader).
          Partial alpha would scale the light passes but not the AOVs. A material set to <b>Blended</b> (Material → Settings → Render Method) writes no AOVs, so it leaves the surface below it as it is.</li>
      </ul>`)}
    `),
    sec({ mode: 'toon', lv: 123, cam: 'shot', label: 'Final: ACES 1.3 view transform', ref: 's12_final' }, `
      <h2>12.7 The whole design, as decisions</h2>
      <p>Every node in the final tree is the answer to one question. If you can ask the questions, you can rebuild it, or design a different look:</p>
      <table>
        <tr><th>Question</th><th>Answer here</th><th>Step</th></tr>
        <tr><td>How does brightness depend on facing the light?</td><td>half-Lambert N·L × 0.5 + 0.5</td><td>3</td></tr>
        <tr><td>Where's the shadow edge, how wide?</td><td>smoothstep 0.518 … 0.662</td><td>4</td></tr>
        <tr><td>How dark, which tone?</td><td>× 0.942 + 0.058, lerp(0.363, lit)</td><td>4</td></tr>
        <tr><td>Do occluders count, and as what?</td><td>× smoothstep(shadow), before the strength dial: same tone as self-shadow</td><td>5</td></tr>
        <tr><td>Anything that doesn't follow the lights?</td><td>painted crease shading in the texture; matcap × albedo</td><td>4, 6</td></tr>
        <tr><td>How is the silhouette drawn?</td><td>inverted hull, width from a painted mask</td><td>7</td></tr>
        <tr><td>Does distance matter?</td><td>only as a mask: falloff clamped to 1, smoothstepped</td><td>8</td></tr>
        <tr><td>How bright overall?</td><td>Color Power 0.15 on the surface; cap each lamp at peak 7</td><td>8, 9</td></tr>
        <tr><td>How do lights combine?</td><td>max, not sum: one lamp owns each pixel</td><td>9</td></tr>
        <tr><td>How vivid?</td><td>saturation 1.94 skin / 1.46 sweater</td><td>9</td></tr>
        <tr><td>Edges?</td><td>rim from 1 − N·V, only on the lit side</td><td>10</td></tr>
        <tr><td>Contact shadows?</td><td>AO as a red tint, not darkening</td><td>12</td></tr>
        <tr><td>Clean edges?</td><td>premultiplied compositing, Filter 1.5, shadow jitter, enough texels</td><td>9, 12</td></tr>
        <tr><td>The photograph?</td><td>long lens, faint fog, far-only DOF, vignette, grade, ACES</td><td>11, 12</td></tr>
      </table>
      <p>Two principles cover almost all of it. <b>Order is the design</b>: snap before or after adding, multiply before or after the strength dial.
      And <b>if Blender can't do it in the material, pack numbers into passes and finish it in the compositor</b>, as with max blending and the rim.</p>
    `),
  ].join(''),
};
